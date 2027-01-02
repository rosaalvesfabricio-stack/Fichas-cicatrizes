import express from "express";
import crypto from "node:crypto";
import dns from "node:dns/promises";
import path from "node:path";
import fs from "node:fs/promises";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || 3000;
const DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL || "";
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || "";
const GITHUB_REPOSITORY = process.env.GITHUB_REPOSITORY || "rosaalvesfabricio-stack/Fichas-cicatrizes";
const BESTIARY_UPLOAD_KEY = process.env.BESTIARY_UPLOAD_KEY || "";
const BESTIARY_PATH = "public/fichas/inimigos";
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || "https://rosaalvesfabricio-stack.github.io")
  .split(",").map((value) => value.trim()).filter(Boolean);

const OWLBEAR_ORIGINS = new Set(["https://www.owlbear.rodeo", "https://owlbear.rodeo"]);
app.use(cors((req, callback) => {
  const origin = req.header("Origin") || "";
  // Imagens do bestiário/proxy são carregadas pela página do Owlbear Rodeo
  // (origem diferente da extensão) e precisam de CORS liberado.
  const imageRoute = req.path === "/api/image-proxy" || /^\/api\/bestiary\/[^/]+\/portrait-image$/.test(req.path);
  if (!origin || imageRoute || ALLOWED_ORIGINS.includes("*") || ALLOWED_ORIGINS.includes(origin) || OWLBEAR_ORIGINS.has(origin)) {
    return callback(null, { origin: imageRoute ? "*" : true });
  }
  return callback(new Error("Origem não permitida pelo CORS"));
}));
app.use(express.json({ limit: "8mb" }));

// /api/roll não aplica limite por IP: cada rolagem já foi registrada e sincronizada
// pela extensão. O Discord possui limites próprios, tratados pela fila abaixo.

function cleanText(value, fallback, maxLength = 180) {
  return String(value ?? fallback).replace(/[\u0000-\u001f\u007f]/g, "").slice(0, maxLength);
}


app.get("/health", (_req, res) => {
  res.json({ status: "ok", discordConfigured: Boolean(DISCORD_WEBHOOK_URL), bestiaryConfigured: Boolean(GITHUB_TOKEN && BESTIARY_UPLOAD_KEY) });
});

function githubHeaders() {
  return {
    "Accept": "application/vnd.github+json",
    "Authorization": "Bearer " + GITHUB_TOKEN,
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json"
  };
}

function safeBestiaryId(value) {
  return String(value || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

function hasValidUploadKey(req) {
  const supplied = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  const suppliedBuffer = Buffer.from(supplied);
  const expectedBuffer = Buffer.from(BESTIARY_UPLOAD_KEY);
  if (!BESTIARY_UPLOAD_KEY || !supplied || suppliedBuffer.length !== expectedBuffer.length) return false;
  return crypto.timingSafeEqual(suppliedBuffer, expectedBuffer);
}

app.get("/api/bestiary", async (_req, res) => {
  try {
    const url = "https://api.github.com/repos/" + GITHUB_REPOSITORY + "/contents/" + BESTIARY_PATH;
    const response = await fetch(url, { headers: GITHUB_TOKEN ? githubHeaders() : { "Accept": "application/vnd.github+json" } });
    if (!response.ok) return res.status(502).json({ error: "Não foi possível consultar a pasta do bestiário no GitHub." });
    const entries = await response.json();
    const files = Array.isArray(entries) ? entries.filter(item => item.type === "file" && item.name.endsWith(".json"))
      .map(item => ({ id: item.name.replace(/\.json$/i, ""), name: item.name.replace(/\.json$/i, "").replace(/[-_]/g, " "), path: item.path })) : [];
    return res.json({ files });
  } catch {
    return res.status(502).json({ error: "Falha ao consultar o bestiário no GitHub." });
  }
});

app.get("/api/bestiary/:id", async (req, res) => {
  const id = safeBestiaryId(req.params.id);
  if (!id || id !== req.params.id) return res.status(400).json({ error: "Identificador de ficha inválido." });
  try {
    const baseUrl = "https://api.github.com/repos/" + GITHUB_REPOSITORY + "/contents/" + BESTIARY_PATH + "/";
    let response = await fetch(baseUrl + id + ".json", { headers: GITHUB_TOKEN ? githubHeaders() : { "Accept": "application/vnd.github+json" } });
    if (response.status === 404) {
      response = await fetch(baseUrl + "catalogo-extra.json", { headers: GITHUB_TOKEN ? githubHeaders() : { "Accept": "application/vnd.github+json" } });
      if (response.ok) {
        const catalogFile = await response.json();
        const catalog = JSON.parse(Buffer.from(catalogFile.content || "", "base64").toString("utf8"));
        const entry = Array.isArray(catalog.entries) ? catalog.entries.find(item => item?.enemy?.id === id) : null;
        if (entry) return res.json(entry);
        return res.status(404).json({ error: "Ficha não encontrada no bestiário." });
      }
    }
    if (!response.ok) return res.status(response.status === 404 ? 404 : 502).json({ error: "Ficha não encontrada no bestiário." });
    const file = await response.json();
    const content = Buffer.from(file.content || "", "base64").toString("utf8");
    return res.type("application/json").send(content);
  } catch {
    return res.status(502).json({ error: "Falha ao carregar a ficha do bestiário." });
  }
});

app.put("/api/bestiary/:id/portrait", async (req, res) => {
  if (!GITHUB_TOKEN || !BESTIARY_UPLOAD_KEY) return res.status(503).json({ error: "Integração do GitHub não configurada no backend." });
  if (!hasValidUploadKey(req)) return res.status(403).json({ error: "Chave de autorização inválida." });
  const id = safeBestiaryId(req.params.id);
  if (!id || id !== req.params.id) return res.status(400).json({ error: "Identificador de ficha inválido." });
  const portraitImage = typeof req.body?.portraitImage === "string" ? req.body.portraitImage : null;
  if (portraitImage === null || portraitImage.length > 1200000 ||
      (portraitImage !== "" && !/^https:\/\//i.test(portraitImage) && !/^data:image\/(?:jpeg|png|webp|gif);base64,/i.test(portraitImage))) {
    return res.status(400).json({ error: "Imagem inválida. Use HTTPS ou um arquivo PNG/JPEG/WebP/GIF com até 900 KB." });
  }
  try {
    const api = "https://api.github.com/repos/" + GITHUB_REPOSITORY + "/contents/";
    let path = BESTIARY_PATH + "/" + id + ".json";
    let fileResponse = await fetch(api + path, { headers: githubHeaders() });
    let isCatalog = false;
    if (fileResponse.status === 404) {
      path = BESTIARY_PATH + "/catalogo-extra.json";
      fileResponse = await fetch(api + path, { headers: githubHeaders() });
      isCatalog = true;
    }
    if (!fileResponse.ok) return res.status(fileResponse.status === 404 ? 404 : 502).json({ error: "Ficha não encontrada no bestiário do GitHub." });
    const file = await fileResponse.json();
    const document = JSON.parse(Buffer.from(file.content || "", "base64").toString("utf8"));
    let changed = false;
    const updateEnemy = (enemy) => {
      if (!enemy || enemy.id !== id) return false;
      enemy.portraitImage = portraitImage;
      changed = true;
      return true;
    };
    if (isCatalog) {
      if (!Array.isArray(document.entries)) return res.status(502).json({ error: "Catálogo ampliado inválido." });
      const entry = document.entries.find(item => item?.enemy?.id === id);
      if (!entry) return res.status(404).json({ error: "Criatura não encontrada no catálogo ampliado." });
      updateEnemy(entry.enemy);
      if (entry.character && typeof entry.character === "object") {
        entry.character.notes = { ...(entry.character.notes || {}), portraitImage };
      }
    } else {
      if (!updateEnemy(document.enemy)) return res.status(400).json({ error: "O arquivo não corresponde à criatura solicitada." });
      if (document.character && typeof document.character === "object") {
        document.character.notes = { ...(document.character.notes || {}), portraitImage };
      }
    }
    document.updatedAt = new Date().toISOString();
    const response = await fetch(api + path, {
      method: "PUT",
      headers: githubHeaders(),
      body: JSON.stringify({
        message: "Atualizar retrato de " + id + " no bestiário",
        sha: file.sha,
        content: Buffer.from(JSON.stringify(document, null, 2)).toString("base64")
      })
    });
    if (!response.ok) {
      const detail = await response.json().catch(() => ({}));
      return res.status(502).json({ error: detail.message || "O GitHub recusou a atualização do retrato." });
    }
    return res.json({ ok: true, id, path, portraitUpdated: true });
  } catch (error) {
    console.error("[Cicatrizes] Falha ao atualizar retrato do bestiário:", error);
    return res.status(502).json({ error: "Não foi possível atualizar o retrato no GitHub." });
  }
});

app.post("/api/bestiary", async (req, res) => {
  if (!GITHUB_TOKEN || !BESTIARY_UPLOAD_KEY) {
    return res.status(503).json({ error: "Integração do GitHub não configurada no backend. Configure GITHUB_TOKEN e BESTIARY_UPLOAD_KEY no Render." });
  }
  if (!hasValidUploadKey(req)) return res.status(403).json({ error: "Chave de autorização inválida." });
  const body = req.body || {};
  const character = body.character;
  const tokenName = cleanText(body.tokenName, "Inimigo", 120);
  if (!character || typeof character !== "object" || character.characterType !== "NPC" || !character.attributes || !Array.isArray(character.feats)) {
    return res.status(400).json({ error: "A ficha precisa ser de um NPC e conter os dados válidos do personagem." });
  }
  const baseId = safeBestiaryId(character.name || tokenName);
  if (!baseId) return res.status(400).json({ error: "O nome do NPC não pode gerar um identificador válido." });

  try {
    let id = baseId;
    let suffix = 2;
    while (true) {
      const checkUrl = "https://api.github.com/repos/" + GITHUB_REPOSITORY + "/contents/" + BESTIARY_PATH + "/" + id + ".json";
      const check = await fetch(checkUrl, { headers: githubHeaders() });
      if (check.status === 404) break;
      if (!check.ok) return res.status(502).json({ error: "Não foi possível verificar nomes já existentes no bestiário." });
      id = baseId + "-" + suffix++;
      if (suffix > 100) return res.status(409).json({ error: "Muitas fichas com o mesmo nome. Renomeie o NPC antes de salvar." });
    }

    const stats = body.stats && typeof body.stats === "object" ? body.stats : {};
    const rawPortrait = typeof character.notes?.portraitImage === "string" ? character.notes.portraitImage.trim() : "";
    const portraitImage = rawPortrait.length <= 1200000 && /^(https:\/\/|data:image\/(?:jpeg|png|webp|gif);base64,)/i.test(rawPortrait) ? rawPortrait : "";
    const enemy = {
      id,
      name: cleanText(character.name || tokenName, tokenName, 120),
      classification: cleanText(character.origin, "Personalizada", 100),
      defense: Number(stats.defesaTotal) || 0,
      hp: Number(stats.hpMax) || Number(character.hpCurrent) || 1,
      move: String(stats.movimento ?? 0) + " m",
      rd: Number(character.armorRD) || 0,
      size: cleanText(stats.porte, "Médio", 30),
      calamity: cleanText(body.calamity, "Não especificada", 60),
      portraitImage,
      attributes: character.attributes,
      skills: Object.fromEntries((Array.isArray(character.skills) ? character.skills : []).map(skill => [String(skill.name), Number(body.skillTotals?.[skill.id] ?? skill.base) || 0])),
      crafts: (Array.isArray(character.crafts) ? character.crafts : []).map(craft => [String(craft.name), Number(body.craftTotals?.[craft.id] ?? craft.points) || 0]),
      passives: character.feats.filter(feat => /passiva/i.test(String(feat.prereq || feat.category))).map(feat => [String(feat.name), String(feat.effect)]),
      actions: character.feats.filter(feat => /ação/i.test(String(feat.prereq || feat.category)) && !/reação/i.test(String(feat.prereq || feat.category))).map(feat => [String(feat.name), String(feat.effect)]),
      reactions: character.feats.filter(feat => /reaç/i.test(String(feat.prereq || feat.category))).map(feat => [String(feat.name), String(feat.effect)])
    };
    const document = {
      schemaVersion: 1,
      source: "Ficha exportada de token — Cicatrizes",
      enemy,
      character,
      sourceTokenName: tokenName,
      savedAt: new Date().toISOString()
    };
    const path = BESTIARY_PATH + "/" + id + ".json";
    const url = "https://api.github.com/repos/" + GITHUB_REPOSITORY + "/contents/" + path;
    const response = await fetch(url, {
      method: "PUT",
      headers: githubHeaders(),
      body: JSON.stringify({ message: "Adicionar " + enemy.name + " ao bestiário", content: Buffer.from(JSON.stringify(document, null, 2)).toString("base64") })
    });
    if (!response.ok) {
      const detail = await response.json().catch(() => ({}));
      return res.status(502).json({ error: detail.message || "O GitHub recusou a gravação do arquivo." });
    }
    const result = await response.json();
    return res.status(201).json({ ok: true, id, name: enemy.name, path, url: result.content?.html_url || "" });
  } catch {
    return res.status(502).json({ error: "Falha ao gravar a ficha no GitHub." });
  }
});

const IMAGE_PROXY_MAX_BYTES = 5 * 1024 * 1024;
const IMAGE_PROXY_MIME = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

function isPrivateIpv4(ip) {
  const parts = String(ip || "").split(".").map(Number);
  if (parts.length !== 4 || parts.some(value => !Number.isInteger(value) || value < 0 || value > 255)) return true;
  const [first, second] = parts;
  return first === 0 || first === 10 || first === 127 || first >= 224
    || (first === 169 && second === 254)
    || (first === 172 && second >= 16 && second <= 31)
    || (first === 192 && second === 168)
    || (first === 100 && second >= 64 && second <= 127);
}

function isPrivateIp(address) {
  const ip = String(address || "").toLowerCase();
  if (ip.includes(":")) {
    const mapped = ip.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateIpv4(mapped[1]);
    if (ip === "::" || ip === "::1") return true;
    if (/^f[cd]/.test(ip) || /^fe[89ab]/.test(ip)) return true;
    return false;
  }
  return isPrivateIpv4(ip);
}

function isPrivateImageHost(hostname) {
  const host = String(hostname || "").toLowerCase().replace(/^\[|\]$/g, "");
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return true;
  if (host.includes(":")) return isPrivateIp(host);
  if (/^\d+(?:\.\d+){3}$/.test(host)) return isPrivateIpv4(host);
  return false;
}

async function assertPublicImageUrl(rawUrl) {
  let parsed;
  try { parsed = new URL(rawUrl); } catch { throw new Error("URL de imagem inválida."); }
  if (!/^https?:$/i.test(parsed.protocol)) throw new Error("Use uma URL http(s) para a imagem.");
  if (isPrivateImageHost(parsed.hostname)) throw new Error("Host de imagem não permitido.");
  let addresses = [];
  try { addresses = await dns.lookup(parsed.hostname, { all: true, verbatim: false }); } catch { throw new Error("Não foi possível resolver o host da imagem."); }
  if (!addresses.length || addresses.some(entry => isPrivateIp(entry.address))) throw new Error("Host de imagem não permitido.");
  return parsed;
}

function detectImageMime(buffer) {
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return "image/png";
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (buffer.length >= 6 && buffer.subarray(0, 4).toString("ascii") === "GIF8") return "image/gif";
  if (buffer.length >= 12 && buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  return "";
}

async function downloadPublicImage(rawUrl) {
  let url = rawUrl;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    for (let hop = 0; hop < 5; hop++) {
      const parsed = await assertPublicImageUrl(url);
      const response = await fetch(parsed.toString(), {
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
          "Accept": "image/webp,image/apng,image/png,image/jpeg,image/gif,image/*;q=0.8,*/*;q=0.5",
          "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
          "Referer": parsed.origin + "/"
        }
      });
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get("location");
        if (!location) throw new Error("Redirecionamento de imagem inválido.");
        url = new URL(location, parsed).toString();
        continue;
      }
      if (!response.ok) throw new Error("O site da imagem recusou o download.");
      const contentLength = Number(response.headers.get("content-length") || 0);
      if (contentLength > IMAGE_PROXY_MAX_BYTES) throw new Error("Imagem muito grande para o proxy.");
      const reader = response.body?.getReader();
      if (!reader) throw new Error("Resposta de imagem vazia.");
      const chunks = [];
      let total = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > IMAGE_PROXY_MAX_BYTES) {
          await reader.cancel().catch(() => {});
          throw new Error("Imagem muito grande para o proxy.");
        }
        chunks.push(Buffer.from(value));
      }
      const buffer = Buffer.concat(chunks, total);
      if (!buffer.length) throw new Error("Imagem vazia.");
      const headerMime = String(response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase().replace("image/jpg", "image/jpeg");
      const detectedMime = detectImageMime(buffer);
      const mime = IMAGE_PROXY_MIME.has(detectedMime) ? detectedMime : (IMAGE_PROXY_MIME.has(headerMime) ? headerMime : "");
      if (!mime) throw new Error("O link não aponta para uma imagem PNG, JPEG, WebP ou GIF válida.");
      return { buffer, mime };
    }
    throw new Error("Muitos redirecionamentos ao buscar a imagem.");
  } finally {
    clearTimeout(timer);
  }
}

app.post("/api/image-proxy", async (req, res) => {
  const raw = typeof req.body?.url === "string" ? req.body.url.trim() : "";
  if (!raw || raw.length > 2048) return res.status(400).json({ error: "Informe uma URL de imagem válida." });
  try {
    const { buffer, mime } = await downloadPublicImage(raw);
    return res.json({ ok: true, mime, bytes: buffer.length, dataUrl: `data:${mime};base64,${buffer.toString("base64")}` });
  } catch (error) {
    return res.status(502).json({ error: error instanceof Error ? error.message : "Não foi possível baixar a imagem externa." });
  }
});

app.get("/api/image-proxy", async (req, res) => {
  const raw = typeof req.query?.url === "string" ? req.query.url.trim() : "";
  if (!raw || raw.length > 2048) return res.status(400).json({ error: "Informe uma URL de imagem válida." });
  try {
    const { buffer, mime } = await downloadPublicImage(raw);
    res.setHeader("Content-Type", mime);
    res.setHeader("Content-Length", String(buffer.length));
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.send(buffer);
  } catch (error) {
    return res.status(502).json({ error: error instanceof Error ? error.message : "Não foi possível baixar a imagem externa." });
  }
});

app.get("/api/bestiary/:id/portrait-image", async (req, res) => {
  const id = safeBestiaryId(req.params.id);
  if (!id || id !== req.params.id) return res.status(400).json({ error: "Identificador de ficha inválido." });
  try {
    const baseUrl = "https://api.github.com/repos/" + GITHUB_REPOSITORY + "/contents/" + BESTIARY_PATH + "/";
    const headers = GITHUB_TOKEN ? githubHeaders() : { "Accept": "application/vnd.github+json" };
    let document = null;
    let response = await fetch(baseUrl + id + ".json", { headers });
    if (response.status === 404) {
      response = await fetch(baseUrl + "catalogo-extra.json", { headers });
      if (response.ok) {
        const catalogFile = await response.json();
        const catalog = JSON.parse(Buffer.from(catalogFile.content || "", "base64").toString("utf8"));
        const entry = Array.isArray(catalog.entries) ? catalog.entries.find(item => item?.enemy?.id === id) : null;
        if (entry) document = entry;
      }
    } else if (response.ok) {
      const file = await response.json();
      document = JSON.parse(Buffer.from(file.content || "", "base64").toString("utf8"));
    }
    if (!document) return res.status(404).json({ error: "Retrato da criatura não encontrado." });
    const portrait = String(document.portraitImage || document.enemy?.portraitImage || document.character?.notes?.portraitImage || "").trim();
    const match = portrait.match(/^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/i);
    if (!match) return res.status(404).json({ error: "A criatura não possui retrato embutido para servir." });
    const buffer = Buffer.from(match[2].replace(/\s+/g, ""), "base64");
    if (!buffer.length || buffer.length > IMAGE_PROXY_MAX_BYTES) return res.status(404).json({ error: "Retrato inválido." });
    const mime = detectImageMime(buffer) || match[1].toLowerCase();
    if (!IMAGE_PROXY_MIME.has(mime)) return res.status(404).json({ error: "Formato de retrato não suportado." });
    res.setHeader("Content-Type", mime);
    res.setHeader("Content-Length", String(buffer.length));
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.setHeader("Cache-Control", "public, max-age=300");
    return res.send(buffer);
  } catch {
    return res.status(502).json({ error: "Falha ao carregar o retrato do bestiário." });
  }
});

const sheetBackupBuckets = new Map();
app.use("/api/sheet-backup", (req, res, next) => {
  const now = Date.now(); const ip = req.ip || req.socket.remoteAddress || "unknown";
  const bucket = sheetBackupBuckets.get(ip) || { count: 0, resetAt: now + 60000 };
  if (now > bucket.resetAt) { bucket.count = 0; bucket.resetAt = now + 60000; }
  bucket.count += 1; sheetBackupBuckets.set(ip, bucket);
  if (bucket.count > 20) return res.status(429).json({ error: "Muitos backups em pouco tempo. Aguarde um minuto." });
  if (sheetBackupBuckets.size > 2000) for (const [key, value] of sheetBackupBuckets) if (now > value.resetAt) sheetBackupBuckets.delete(key);
  next();
});
function safeSheetBackupId(value) { const id = String(value || ""); return /^[a-zA-Z0-9_-]{1,100}$/.test(id) ? id : ""; }
function sheetBackupFingerprint(character) {
  const value = JSON.stringify(character || {});
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
  return (hash >>> 0).toString(16);
}
const groupBackupBuckets = new Map();
app.use("/api/group-backup", (req, res, next) => {
  const now = Date.now(); const ip = req.ip || req.socket.remoteAddress || "unknown";
  const bucket = groupBackupBuckets.get(ip) || { count: 0, resetAt: now + 60000 };
  if (now > bucket.resetAt) { bucket.count = 0; bucket.resetAt = now + 60000; }
  bucket.count += 1; groupBackupBuckets.set(ip, bucket);
  if (bucket.count > 10) return res.status(429).json({ error: "Muitos backups de grupo em pouco tempo. Aguarde um minuto." });
  if (groupBackupBuckets.size > 2000) for (const [key, value] of groupBackupBuckets) if (now > value.resetAt) groupBackupBuckets.delete(key);
  next();
});
const groupMemberBackupBuckets = new Map();
app.use("/api/group-member-backup", (req, res, next) => {
  const now = Date.now(); const ip = req.ip || req.socket.remoteAddress || "unknown";
  const bucket = groupMemberBackupBuckets.get(ip) || { count: 0, resetAt: now + 60000 };
  if (now > bucket.resetAt) { bucket.count = 0; bucket.resetAt = now + 60000; }
  bucket.count += 1; groupMemberBackupBuckets.set(ip, bucket);
  if (bucket.count > 20) return res.status(429).json({ error: "Muitos backups em pouco tempo. Aguarde um minuto." });
  if (groupMemberBackupBuckets.size > 2000) for (const [key, value] of groupMemberBackupBuckets) if (now > value.resetAt) groupMemberBackupBuckets.delete(key);
  next();
});
function safeGroupPathPart(value, fallback) {
  const normalized = String(value || fallback).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 55);
  return normalized || fallback;
}
const GROUP_MEMBER_FILE_PATTERN = /^backups\/grupos\/[a-z0-9_-]+\/personagens\/[a-z0-9_.-]+\.json$/;
function isValidGroupMemberPayload(member) {
  return Boolean(member && typeof member === "object" && safeSheetBackupId(member.memberId) && member.token && typeof member.token === "object" && member.sheet && typeof member.sheet === "object" && member.sheet.name);
}
function buildGroupMemberFilePath(root, member) {
  const characterSlug = safeGroupPathPart(member.characterName || member.sheet?.name || member.tokenName, "personagem");
  const playerSlug = safeGroupPathPart(member.playerName || "sem-jogador", "sem-jogador");
  return root + "/personagens/" + characterSlug + "-" + playerSlug + "-" + safeSheetBackupId(member.memberId) + ".json";
}
function buildGroupMemberDocument(member, groupId, groupName) {
  return {
    schemaVersion: 1,
    groupId,
    groupName: cleanText(groupName, "Grupo", 100),
    memberId: member.memberId,
    tokenId: cleanText(member.tokenId, "", 100),
    tokenName: cleanText(member.tokenName, "Personagem", 120),
    playerName: cleanText(member.playerName, "Sem jogador", 100),
    characterName: cleanText(member.characterName || member.sheet.name, "Personagem", 120),
    characterType: cleanText(member.characterType, "UNKNOWN", 30),
    savedAt: new Date().toISOString(),
    sheet: member.sheet,
    token: member.token
  };
}
function buildGroupMemberIndexEntry(member, filePath, document) {
  return { memberId: member.memberId, characterName: document.characterName, playerName: document.playerName, tokenName: document.tokenName, characterType: document.characterType, file: filePath };
}
async function readGithubJsonFile(api, headers, path, ref) {
  const response = await fetch(api + "/contents/" + path.split("/").map(encodeURIComponent).join("/") + "?ref=" + encodeURIComponent(ref), { headers });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Não foi possível ler " + path + " do GitHub.");
  const file = await response.json();
  if (!file.content || file.encoding !== "base64") throw new Error("Conteúdo inválido em " + path);
  try {
    return JSON.parse(Buffer.from(file.content, "base64").toString("utf8"));
  } catch {
    throw new Error("JSON inválido em " + path);
  }
}
/**
 * Cria um commit com os arquivos informados, tentando novamente quando a
 * branch muda entre a leitura da árvore e o PATCH da referência (corridas
 * entre o Mestre e jogadores salvando quase ao mesmo tempo).
 */
async function commitGithubEntries(buildEntries, message, maxAttempts = 3) {
  const api = "https://api.github.com/repos/" + GITHUB_REPOSITORY;
  const branch = process.env.GITHUB_BRANCH || "main";
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const headers = githubHeaders();
    const refResponse = await fetch(api + "/git/ref/heads/" + encodeURIComponent(branch), { headers });
    if (!refResponse.ok) return { ok: false, status: 502, error: "Não foi possível localizar a branch de backup no GitHub." };
    const refData = await refResponse.json();
    const parentSha = refData.object.sha;
    const commitResponse = await fetch(api + "/git/commits/" + parentSha, { headers });
    if (!commitResponse.ok) return { ok: false, status: 502, error: "Não foi possível ler a árvore atual do GitHub." };
    const parentCommit = await commitResponse.json();
    const entries = await buildEntries({ api, headers, branch, parentSha });
    const treeEntries = [];
    for (const entry of entries) {
      const blobResponse = await fetch(api + "/git/blobs", { method: "POST", headers, body: JSON.stringify({ content: entry.content, encoding: "utf-8" }) });
      if (!blobResponse.ok) return { ok: false, status: 502, error: "Falha ao preparar o arquivo " + entry.path + " no GitHub." };
      const blob = await blobResponse.json();
      treeEntries.push({ path: entry.path, mode: "100644", type: "blob", sha: blob.sha });
    }
    const treeResponse = await fetch(api + "/git/trees", { method: "POST", headers, body: JSON.stringify({ base_tree: parentCommit.tree.sha, tree: treeEntries }) });
    if (!treeResponse.ok) return { ok: false, status: 502, error: "Falha ao montar os arquivos do backup no GitHub." };
    const tree = await treeResponse.json();
    const newCommitResponse = await fetch(api + "/git/commits", { method: "POST", headers, body: JSON.stringify({ message, tree: tree.sha, parents: [parentSha] }) });
    if (!newCommitResponse.ok) return { ok: false, status: 502, error: "Falha ao criar o commit do backup." };
    const newCommit = await newCommitResponse.json();
    const updateRef = await fetch(api + "/git/refs/heads/" + encodeURIComponent(branch), { method: "PATCH", headers, body: JSON.stringify({ sha: newCommit.sha, force: false }) });
    if (updateRef.ok) return { ok: true, commit: newCommit.sha, branch, files: entries.length };
    if (attempt >= maxAttempts) return { ok: false, status: 409, error: "A branch do GitHub mudou durante o backup. Salve novamente para tentar outra vez." };
    await new Promise((resolve) => setTimeout(resolve, 180 * attempt + Math.floor(Math.random() * 220)));
  }
  return { ok: false, status: 409, error: "A branch do GitHub mudou durante o backup. Salve novamente para tentar outra vez." };
}
app.get("/api/group-backups", async (_req, res) => {
  if (!GITHUB_TOKEN) return res.status(503).json({ error: "Consulta de grupos do GitHub indisponível. Configure GITHUB_TOKEN no Render." });
  try {
    const api = "https://api.github.com/repos/" + GITHUB_REPOSITORY;
    const headers = githubHeaders();
    const refResponse = await fetch(api + "/git/ref/heads/" + encodeURIComponent(process.env.GITHUB_BRANCH || "main"), { headers });
    if (!refResponse.ok) return res.status(502).json({ error: "Não foi possível localizar a branch de backups no GitHub." });
    const refData = await refResponse.json();
    const commitResponse = await fetch(api + "/git/commits/" + refData.object.sha, { headers });
    if (!commitResponse.ok) return res.status(502).json({ error: "Não foi possível ler o commit atual dos backups no GitHub." });
    const commitData = await commitResponse.json();
    const treeResponse = await fetch(api + "/git/trees/" + commitData.tree.sha + "?recursive=1", { headers });
    if (!treeResponse.ok) return res.status(502).json({ error: "Não foi possível listar os backups de grupos no GitHub." });
    const treeData = await treeResponse.json();
    if (treeData.truncated) return res.status(502).json({ error: "A árvore de backups do GitHub excedeu o limite de consulta." });
    const manifests = (treeData.tree || []).filter(entry => entry.type === "blob" && /^backups\/grupos\/[^/]+\/grupo\.json$/.test(entry.path)).slice(0, 100);
    const readJson = async (path) => {
      const response = await fetch(api + "/contents/" + path.split("/").map(encodeURIComponent).join("/") + "?ref=" + encodeURIComponent(process.env.GITHUB_BRANCH || "main"), { headers });
      if (!response.ok) throw new Error("Não foi possível ler " + path);
      const file = await response.json();
      if (!file.content || file.encoding !== "base64") throw new Error("Conteúdo inválido em " + path);
      return JSON.parse(Buffer.from(file.content, "base64").toString("utf8"));
    };
    const groups = [];
    for (let offset = 0; offset < manifests.length; offset += 5) {
      const batch = await Promise.all(manifests.slice(offset, offset + 5).map(async entry => {
        const manifest = await readJson(entry.path);
        const groupInfo = manifest.group || {};
        const members = [];
        for (let memberOffset = 0; memberOffset < (manifest.members || []).length; memberOffset += 10) {
          const memberBatch = await Promise.all(manifest.members.slice(memberOffset, memberOffset + 10).map(async memberRef => {
            const document = await readJson(memberRef.file);
            const token = document.token;
            if (!token || typeof token !== "object" || !document.sheet || typeof document.sheet !== "object") return null;
            token.metadata = token.metadata && typeof token.metadata === "object" ? token.metadata : {};
            token.metadata["com.rosaalvesfabricio.cicatrizes/saved-group-member-id"] = String(document.memberId || memberRef.memberId);
            token.metadata["com.rosaalvesfabricio.cicatrizes/sheet"] = document.sheet;
            return token;
          }));
          members.push(...memberBatch.filter(Boolean));
        }
        return { id: String(groupInfo.id || ""), name: String(groupInfo.name || "Grupo recuperado"), createdAt: Number(groupInfo.createdAt) || Date.parse(manifest.savedAt || "") || Date.now(), updatedAt: Date.parse(manifest.savedAt || "") || Number(groupInfo.updatedAt) || Date.now(), members };
      }));
      groups.push(...batch.filter(group => group.id && group.members.length));
    }
    return res.json({ ok: true, groups });
  } catch (error) {
    console.error("[Cicatrizes] Erro ao consultar backups de grupos:", error);
    return res.status(502).json({ error: "Falha ao recuperar os grupos salvos no GitHub." });
  }
});

app.post("/api/group-backup", async (req, res) => {
  if (!GITHUB_TOKEN) return res.status(503).json({ error: "Backup do GitHub não configurado. Configure GITHUB_TOKEN no Render." });
  const body = req.body || {}; const group = body.group || {}; const members = body.members;
  const groupId = safeSheetBackupId(group.id);
  if (!groupId || !String(group.name || "").trim() || !Array.isArray(members) || members.length < 1 || members.length > 50) return res.status(400).json({ error: "Grupo inválido. Informe nome e de 1 a 50 personagens." });
  if (Buffer.byteLength(JSON.stringify(body), "utf8") > 7 * 1024 * 1024) return res.status(413).json({ error: "O grupo ultrapassa o limite de 7 MB para backup. Reduza imagens incorporadas aos dados." });
  for (const member of members) if (!isValidGroupMemberPayload(member)) return res.status(400).json({ error: "Um integrante do grupo está sem ficha, nome ou identificador válido." });
  try {
    const root = "backups/grupos/" + safeGroupPathPart(group.name, "grupo") + "-" + groupId;
    const entries = []; const memberIndex = [];
    for (const member of members) {
      const filePath = buildGroupMemberFilePath(root, member);
      const document = buildGroupMemberDocument(member, groupId, group.name);
      entries.push({ path: filePath, content: JSON.stringify(document, null, 2) });
      memberIndex.push(buildGroupMemberIndexEntry(member, filePath, document));
    }
    const manifestPath = root + "/grupo.json";
    const manifest = { schemaVersion: 1, source: "Backup automático de grupo — Cicatrizes", group: { id: groupId, name: cleanText(group.name, "Grupo", 100), createdAt: group.createdAt || null, updatedAt: group.updatedAt || null }, memberCount: memberIndex.length, members: memberIndex, savedAt: new Date().toISOString() };
    entries.push({ path: manifestPath, content: JSON.stringify(manifest, null, 2) });
    const result = await commitGithubEntries(() => entries, "Backup do grupo " + cleanText(group.name, "Grupo", 100) + " (" + members.length + " integrantes)");
    if (!result.ok) return res.status(result.status || 502).json({ error: result.error || "Falha ao gravar o grupo no GitHub." });
    return res.json({ ok: true, path: manifestPath, files: entries.length, commit: result.commit, url: "https://github.com/" + GITHUB_REPOSITORY + "/blob/" + result.branch + "/" + manifestPath });
  } catch (error) { console.error("[Cicatrizes] Erro no backup de grupo:", error); return res.status(502).json({ error: "Falha ao gravar o grupo no GitHub." }); }
});
/**
 * Atualização incremental de um único integrante do grupo (jogador sem token).
 * Lê o manifesto atual no GitHub, faz merge apenas daquele memberId e grava o
 * arquivo do integrante + manifesto no mesmo commit. Se o manifesto ainda não
 * existir, monta o backup inicial do grupo com base em fallbackMembers.
 */
app.post("/api/group-member-backup", async (req, res) => {
  if (!GITHUB_TOKEN) return res.status(503).json({ error: "Backup do GitHub não configurado. Configure GITHUB_TOKEN no Render." });
  const body = req.body || {}; const group = body.group || {}; const member = body.member;
  const fallbackMembers = Array.isArray(body.fallbackMembers) ? body.fallbackMembers : [];
  const groupId = safeSheetBackupId(group.id);
  if (!groupId || !String(group.name || "").trim() || !isValidGroupMemberPayload(member)) {
    return res.status(400).json({ error: "Grupo ou integrante inválido para backup." });
  }
  if (fallbackMembers.length > 50) return res.status(400).json({ error: "O grupo informou integrantes demais para o backup." });
  for (const entry of fallbackMembers) {
    if (!isValidGroupMemberPayload(entry)) return res.status(400).json({ error: "Um integrante de apoio do grupo está sem ficha, nome ou identificador válido." });
  }
  if (Buffer.byteLength(JSON.stringify(body), "utf8") > 7 * 1024 * 1024) return res.status(413).json({ error: "O grupo ultrapassa o limite de 7 MB para backup. Reduza imagens incorporadas aos dados." });
  try {
    const root = "backups/grupos/" + safeGroupPathPart(group.name, "grupo") + "-" + groupId;
    const manifestPath = root + "/grupo.json";
    let manifestMissing = false;
    const result = await commitGithubEntries(async ({ api, headers, parentSha }) => {
      manifestMissing = false;
      const existing = await readGithubJsonFile(api, headers, manifestPath, parentSha);
      const entries = [];
      let manifest;
      let existingMemberRef = null;
      if (existing && typeof existing === "object") {
        manifest = existing;
        manifest.schemaVersion = 1;
        manifest.group = {
          ...(manifest.group && typeof manifest.group === "object" ? manifest.group : {}),
          id: groupId,
          name: cleanText(group.name || manifest.group?.name, "Grupo", 100),
          createdAt: group.createdAt || manifest.group?.createdAt || null,
          updatedAt: group.updatedAt || Date.now()
        };
        manifest.members = Array.isArray(manifest.members) ? manifest.members : [];
        existingMemberRef = manifest.members.find((ref) => String(ref?.memberId) === String(member.memberId)) || null;
      } else {
        manifestMissing = true;
        if (!fallbackMembers.length) {
          throw Object.assign(new Error("O backup do grupo ainda não existe no GitHub e o Mestre não enviou os demais integrantes."), { status: 404 });
        }
        manifest = {
          schemaVersion: 1,
          source: "Backup automático de grupo — Cicatrizes",
          group: { id: groupId, name: cleanText(group.name, "Grupo", 100), createdAt: group.createdAt || null, updatedAt: group.updatedAt || Date.now() },
          members: []
        };
        const others = fallbackMembers.filter((entry) => String(entry.memberId) !== String(member.memberId));
        const allMembers = [...others, member];
        for (const entry of allMembers) {
          const filePath = buildGroupMemberFilePath(root, entry);
          const document = buildGroupMemberDocument(entry, groupId, manifest.group.name);
          entries.push({ path: filePath, content: JSON.stringify(document, null, 2) });
          manifest.members.push(buildGroupMemberIndexEntry(entry, filePath, document));
        }
      }
      if (!manifestMissing) {
        const filePath = existingMemberRef && GROUP_MEMBER_FILE_PATTERN.test(String(existingMemberRef.file || ""))
          ? String(existingMemberRef.file)
          : buildGroupMemberFilePath(root, member);
        const document = buildGroupMemberDocument(member, groupId, manifest.group.name);
        entries.push({ path: filePath, content: JSON.stringify(document, null, 2) });
        const indexEntry = buildGroupMemberIndexEntry(member, filePath, document);
        if (existingMemberRef) Object.assign(existingMemberRef, indexEntry);
        else manifest.members.push(indexEntry);
      }
      manifest.memberCount = manifest.members.length;
      manifest.savedAt = new Date().toISOString();
      entries.push({ path: manifestPath, content: JSON.stringify(manifest, null, 2) });
      return entries;
    }, "Backup do grupo " + cleanText(group.name, "Grupo", 100) + " — atualizar " + cleanText(member.characterName || member.sheet?.name, "Personagem", 120));
    if (!result.ok) {
      if (result.status === 404) return res.status(404).json({ error: "O backup do grupo ainda não existe no GitHub. Peça ao Mestre para salvar o grupo uma vez." });
      return res.status(result.status || 502).json({ error: result.error || "Falha ao atualizar o integrante no GitHub." });
    }
    return res.json({ ok: true, path: manifestPath, created: manifestMissing, files: result.files, commit: result.commit, url: "https://github.com/" + GITHUB_REPOSITORY + "/blob/" + result.branch + "/" + manifestPath });
  } catch (error) {
    if (error && error.status === 404) return res.status(404).json({ error: error.message });
    console.error("[Cicatrizes] Erro no backup incremental de integrante:", error);
    return res.status(502).json({ error: "Falha ao atualizar o integrante do grupo no GitHub." });
  }
});
app.get("/api/sheet-backup/:memberId", async (req, res) => {
  if (!GITHUB_TOKEN) return res.status(503).json({ error: "Consulta do GitHub não configurada. Configure GITHUB_TOKEN no Render." });
  const memberId = safeSheetBackupId(req.params.memberId);
  if (!memberId) return res.status(400).json({ error: "Identificador de ficha inválido." });
  try {
    const path = "backups/fichas-jogadores/" + memberId + ".json";
    const url = "https://api.github.com/repos/" + GITHUB_REPOSITORY + "/contents/" + path;
    const response = await fetch(url, { headers: githubHeaders() });
    if (response.status === 404) return res.json({ ok: true, saved: false, path });
    if (!response.ok) return res.status(502).json({ error: "Não foi possível consultar o backup no GitHub." });
    const file = await response.json();
    if (!file.content || file.encoding !== "base64") return res.status(502).json({ error: "O arquivo de backup retornado pelo GitHub está inválido." });
    const document = JSON.parse(Buffer.from(file.content, "base64").toString("utf8"));
    return res.json({ ok: true, saved: true, path, savedAt: document.savedAt || null, fingerprint: sheetBackupFingerprint(document.character) });
  } catch (error) {
    console.error("[Cicatrizes] Erro ao consultar backup de ficha:", error);
    return res.status(502).json({ error: "Falha ao consultar o backup da ficha no GitHub." });
  }
});
app.post("/api/sheet-backup", async (req, res) => {
  if (!GITHUB_TOKEN) return res.status(503).json({ error: "Backup do GitHub não configurado. Configure GITHUB_TOKEN no Render." });
  const body = req.body || {}; const memberId = safeSheetBackupId(body.memberId); const character = body.character;
  if (!memberId || !character || typeof character !== "object" || character.characterType !== "PLAYER" || !character.attributes || !Array.isArray(character.skills) || !Array.isArray(character.feats)) return res.status(400).json({ error: "Ficha de jogador inválida para backup." });
  try {
    const path = "backups/fichas-jogadores/" + memberId + ".json";
    const url = "https://api.github.com/repos/" + GITHUB_REPOSITORY + "/contents/" + path;
    const existing = await fetch(url, { headers: githubHeaders() }); let sha;
    if (existing.ok) sha = (await existing.json()).sha;
    else if (existing.status !== 404) return res.status(502).json({ error: "Não foi possível consultar a versão anterior do backup no GitHub." });
    const document = { schemaVersion: 1, source: "Backup automático — Ficha de jogador Cicatrizes", memberId, playerName: cleanText(body.playerName || character.player, "Jogador", 100), character, savedAt: new Date().toISOString() };
    const payload = { message: "Backup de ficha de jogador: " + cleanText(character.name, "Personagem", 100), content: Buffer.from(JSON.stringify(document, null, 2)).toString("base64"), ...(sha ? { sha } : {}) };
    const response = await fetch(url, { method: "PUT", headers: githubHeaders(), body: JSON.stringify(payload) });
    if (!response.ok) { const detail = await response.json().catch(() => ({})); return res.status(502).json({ error: detail.message || "O GitHub recusou o backup da ficha." }); }
    const result = await response.json(); return res.json({ ok: true, path, url: result.content?.html_url || "", commit: result.commit?.sha || "" });
  } catch (error) { console.error("[Cicatrizes] Erro no backup de ficha:", error); return res.status(502).json({ error: "Falha ao gravar o backup da ficha no GitHub." }); }
});
// Entrega assíncrona ao Discord. A fila é persistida em disco antes de confirmar
// o recebimento, para sobreviver a reinicializações quando DISCORD_QUEUE_FILE
// aponta para um disco persistente montado no Render.
const DISCORD_QUEUE_FILE = process.env.DISCORD_QUEUE_FILE || path.join(process.cwd(), "data", "discord-roll-queue.json");
const discordRollQueue = [];
let discordQueueWrite = Promise.resolve();

async function persistDiscordQueue() {
  const snapshot = JSON.stringify({ version: 1, savedAt: new Date().toISOString(), items: discordRollQueue });
  discordQueueWrite = discordQueueWrite.catch(() => {}).then(async () => {
    await fs.mkdir(path.dirname(DISCORD_QUEUE_FILE), { recursive: true });
    const temporaryFile = DISCORD_QUEUE_FILE + ".tmp";
    await fs.writeFile(temporaryFile, snapshot, { encoding: "utf8", mode: 0o600 });
    await fs.rename(temporaryFile, DISCORD_QUEUE_FILE);
  });
  return discordQueueWrite;
}

async function loadDiscordQueue() {
  try {
    const raw = await fs.readFile(DISCORD_QUEUE_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (parsed?.version !== 1 || !Array.isArray(parsed.items)) throw new Error("Formato de fila inválido");
    const validItems = parsed.items.filter(item =>
      item && item.embed && typeof item.embed === "object" && Number.isFinite(Number(item.attempts))
    );
    discordRollQueue.push(...validItems.slice(0, DISCORD_QUEUE_LIMIT));
    if (discordRollQueue.length) console.log("[Cicatrizes] " + discordRollQueue.length + " envio(s) do Discord recuperado(s) da fila persistida.");
  } catch (error) {
    if (error.code !== "ENOENT") console.error("[Cicatrizes] Não foi possível recuperar a fila persistida do Discord:", error);
  }
}
const DISCORD_QUEUE_LIMIT = 500;
let discordWorkerRunning = false;
let discordNextAttemptAt = 0;

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

function buildDiscordEmbed(body) {
  const total = Number(body.total);
  const rolls = body.rolls.map(Number);
  const outcome = cleanText(body.outcome, "", 40);
  let color = 0xd97724;
  if (outcome === "CRÍTICO") color = 0x22c55e;
  else if (outcome === "ÓTIMO") color = 0x3b82f6;
  else if (outcome === "FALHA" || outcome === "ERRO CRÍTICO") color = 0xef4444;
  return {
    title: cleanText(body.characterName, "Mercenário", 180) + " — " + cleanText(body.label, "Rolagem", 120),
    color,
    fields: [
      { name: "Jogador", value: "**" + cleanText(body.playerName, "Jogador", 100) + "**", inline: true },
      { name: "Resultado", value: "**" + total + "**", inline: true },
      { name: "Fórmula", value: cleanText(body.formula, "1d100", 100), inline: true },
      ...(outcome ? [{ name: "Grau", value: "**" + outcome + "**", inline: true }] : []),
      ...(rolls.length ? [{ name: "Dados", value: "[" + rolls.join(", ") + "]", inline: false }] : [])
    ],
    footer: { text: "Cicatrizes v0.9" },
    timestamp: new Date().toISOString()
  };
}

async function deliverDiscordRoll(item) {
  const response = await fetch(DISCORD_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ embeds: [item.embed], allowed_mentions: { parse: [] } })
  });
  if (response.ok) return { delivered: true };

  const raw = await response.text().catch(() => "");
  let retryAfter = Number(response.headers.get("retry-after") || 0);
  let detail = "";
  try {
    const parsed = JSON.parse(raw);
    if (Number.isFinite(Number(parsed.retry_after))) retryAfter = Number(parsed.retry_after);
    detail = cleanText(parsed.message || parsed.code || "", "", 180);
  } catch { /* intermediários podem responder HTML */ }

  if (response.status === 429) {
    const delayMs = Math.max(1000, Math.ceil((retryAfter || 5) * 1000));
    console.warn("[Cicatrizes] Discord limitou o webhook; próxima tentativa em " + delayMs + "ms.");
    return { retry: true, delayMs };
  }
  if (response.status >= 500 || response.status === 408) {
    return { retry: true, delayMs: 3000 };
  }

  // Erros permanentes (webhook revogado, payload inválido etc.) não devem
  // bloquear indefinidamente as rolagens seguintes.
  console.error("[Cicatrizes] Rolagem descartada pelo Discord HTTP " + response.status + (detail ? ": " + detail : ""));
  return { delivered: false };
}

async function processDiscordRollQueue() {
  if (discordWorkerRunning) return;
  discordWorkerRunning = true;
  try {
    while (discordRollQueue.length) {
      const wait = discordNextAttemptAt - Date.now();
      if (wait > 0) await sleep(wait);
      const item = discordRollQueue[0];
      try {
        const result = await deliverDiscordRoll(item);
        if (result.retry) {
          discordNextAttemptAt = Date.now() + result.delayMs;
          continue;
        }
        discordRollQueue.shift();
        await persistDiscordQueue();
        discordNextAttemptAt = 0;
      } catch (error) {
        item.attempts += 1;
        const backoff = Math.min(60000, 2000 * (2 ** Math.min(item.attempts, 5)));
        discordNextAttemptAt = Date.now() + backoff;
        await persistDiscordQueue().catch(persistError => console.error("[Cicatrizes] Falha ao persistir tentativas da fila:", persistError));
        console.error("[Cicatrizes] Falha temporária no envio ao Discord; mantendo na fila. Tentativa " + item.attempts + ".", error);
      }
    }
  } finally {
    discordWorkerRunning = false;
    // Evita perder itens adicionados entre a última verificação e o encerramento.
    if (discordRollQueue.length) void processDiscordRollQueue();
  }
}

app.post("/api/roll", async (req, res) => {
  if (!DISCORD_WEBHOOK_URL) {
    // A rolagem continua válida e sincronizada na mesa; apenas o espelho no Discord
    // fica indisponível até a configuração do webhook.
    return res.status(202).json({ ok: true, queued: false, discord: "not_configured" });
  }
  let webhook;
  try { webhook = new URL(DISCORD_WEBHOOK_URL); }
  catch { return res.status(202).json({ ok: true, queued: false, discord: "invalid_configuration" }); }
  if (webhook.protocol !== "https:" || webhook.hostname !== "discord.com" || !webhook.pathname.startsWith("/api/webhooks/")) {
    return res.status(202).json({ ok: true, queued: false, discord: "invalid_configuration" });
  }

  const body = req.body || {};
  const total = Number(body.total);
  if (!Number.isFinite(total) || !Array.isArray(body.rolls) || body.rolls.length > 30) {
    return res.status(400).json({ error: "Dados da rolagem inválidos." });
  }
  const rolls = body.rolls.map(Number);
  if (rolls.some(value => !Number.isFinite(value) || value < 0 || value > 1000000)) {
    return res.status(400).json({ error: "Valores dos dados inválidos." });
  }
  if (discordRollQueue.length >= DISCORD_QUEUE_LIMIT) {
    // Não repassar erro de Discord para a mecânica de jogo: a rolagem já ocorreu.
    console.error("[Cicatrizes] Fila do Discord cheia; espelho desta rolagem não foi enfileirado.");
    return res.status(202).json({ ok: true, queued: false, discord: "queue_full" });
  }

  discordRollQueue.push({ embed: buildDiscordEmbed({ ...body, total, rolls }), attempts: 0 });
  try {
    await persistDiscordQueue();
  } catch (error) {
    discordRollQueue.pop();
    console.error("[Cicatrizes] Não foi possível persistir a rolagem para o Discord:", error);
    // O envio ao Discord falha de forma isolada; a rolagem do Owlbear já ocorreu.
    return res.status(202).json({ ok: true, queued: false, discord: "queue_storage_unavailable" });
  }
  res.status(202).json({ ok: true, queued: true, queueLength: discordRollQueue.length });
  void processDiscordRollQueue();
});
// Sincronização ao vivo de fichas por sala (v0.23.0).
// Mantém somente conexões SSE em memória: sem persistência de dados de ficha
// no servidor; o papel do backend é retransmitir edições entre dispositivos.
const liveRooms = new Map();
function normalizeLiveRoom(value) {
  return String(value || "sala")
    .replace(/[^a-zA-Z0-9_.:-]/g, "_")
    .slice(0, 120) || "sala";
}

app.get("/api/live/:room/events", (req, res) => {
  const room = normalizeLiveRoom(req.params.room);
  res.set({
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    "Connection": "keep-alive",
    "X-Accel-Buffering": "no"
  });
  if (typeof res.flushHeaders === "function") res.flushHeaders();
  res.write("event: ready\ndata: {\"ok\":true}\n\n");
  let clients = liveRooms.get(room);
  if (!clients) {
    clients = new Set();
    liveRooms.set(room, clients);
  }
  clients.add(res);
  const keepAlive = setInterval(() => {
    try { res.write(": ping\n\n"); } catch { /* conexão encerrada */ }
  }, 25000);
  req.on("close", () => {
    clearInterval(keepAlive);
    const roomClients = liveRooms.get(room);
    if (roomClients) {
      roomClients.delete(res);
      if (!roomClients.size) liveRooms.delete(room);
    }
  });
});

app.post("/api/live/:room/publish", (req, res) => {
  const room = normalizeLiveRoom(req.params.room);
  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body)
    || (typeof body.tokenId !== "string" && typeof body.memberId !== "string")
    || typeof body.timestamp !== "number" || !body.sheet || typeof body.sheet !== "object") {
    return res.status(400).json({ error: "Mensagem de sincronização inválida." });
  }
  const message = JSON.stringify(body);
  const clients = liveRooms.get(room);
  let delivered = 0;
  if (clients) {
    for (const client of clients) {
      try {
        client.write("data: " + message + "\n\n");
        delivered += 1;
      } catch { /* conexão encerrada */ }
    }
  }
  res.status(202).json({ ok: true, delivered });
});

await loadDiscordQueue();
app.listen(PORT, () => {
  console.log("Servidor Cicatrizes rodando na porta " + PORT);
  if (DISCORD_QUEUE_FILE.startsWith("/var/data/")) console.log("[Cicatrizes] Fila do Discord configurada no disco persistente: " + DISCORD_QUEUE_FILE);
  else console.warn("[Cicatrizes] DISCORD_QUEUE_FILE não aponta para /var/data; a persistência pode não sobreviver a reinicializações/deploys do Render.");
  void processDiscordRollQueue();
});
