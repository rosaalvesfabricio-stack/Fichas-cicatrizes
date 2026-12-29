import express from "express";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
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
const MEDIA_STORAGE_DIR = process.env.MEDIA_STORAGE_DIR || "";
const BESTIARY_PATH = "public/fichas/inimigos";
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || "https://rosaalvesfabricio-stack.github.io")
  .split(",").map((value) => value.trim()).filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || ALLOWED_ORIGINS.includes("*") || ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
    return callback(new Error("Origem não permitida pelo CORS"));
  }
}));
app.use(express.json({ limit: "8mb" }));

const requestBuckets = new Map();
app.use("/api/roll", (req, res, next) => {
  const now = Date.now();
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  const bucket = requestBuckets.get(ip) || { count: 0, resetAt: now + 60000 };
  if (now > bucket.resetAt) { bucket.count = 0; bucket.resetAt = now + 60000; }
  bucket.count += 1;
  requestBuckets.set(ip, bucket);
  if (bucket.count > 30) return res.status(429).json({ error: "Muitas rolagens em pouco tempo. Aguarde um minuto." });
  if (requestBuckets.size > 2000) {
    for (const [key, value] of requestBuckets) if (now > value.resetAt) requestBuckets.delete(key);
  }
  next();
});

function cleanText(value, fallback, maxLength = 180) {
  return String(value ?? fallback).replace(/[\u0000-\u001f\u007f]/g, "").slice(0, maxLength);
}


// Imported session media is stored only on a configured persistent volume.
const MEDIA_MAX_BYTES = 200 * 1024 * 1024;
const MEDIA_MIME_TYPES = new Set([
  "image/jpeg", "image/png", "image/gif", "image/webp", "image/avif",
  "audio/mpeg", "audio/mp4", "audio/ogg", "audio/wav", "audio/webm",
  "video/mp4", "video/webm", "video/ogg", "video/quicktime"
]);
const mediaUploadBuckets = new Map();
app.post("/api/media", express.raw({ type: "application/octet-stream", limit: "200mb" }), async (req, res) => {
  // Acesso sem chave: a biblioteca da sala precisa permitir upload pelo Mestre
  // sem expor um segredo no navegador. Limitação por IP reduz abuso básico.
  const now = Date.now();
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  const bucket = mediaUploadBuckets.get(ip) || { count: 0, resetAt: now + 60 * 60 * 1000 };
  if (now > bucket.resetAt) { bucket.count = 0; bucket.resetAt = now + 60 * 60 * 1000; }
  bucket.count += 1;
  mediaUploadBuckets.set(ip, bucket);
  if (bucket.count > 20) return res.status(429).json({ error: "Limite de 20 arquivos por hora atingido para este endereço." });
  if (!MEDIA_STORAGE_DIR) return res.status(503).json({ error: "Armazenamento persistente não configurado no backend (MEDIA_STORAGE_DIR)." });
  if (!Buffer.isBuffer(req.body) || req.body.length === 0) return res.status(400).json({ error: "Arquivo vazio." });
  if (req.body.length > MEDIA_MAX_BYTES) return res.status(413).json({ error: "Arquivo acima de 200 MB." });
  const mime = String(req.headers["x-media-type"] || "").toLowerCase().split(";")[0].trim();
  if (!MEDIA_MIME_TYPES.has(mime)) return res.status(415).json({ error: "Formato de mídia não permitido." });
  try {
    await fs.mkdir(MEDIA_STORAGE_DIR, { recursive: true });
    const id = crypto.randomBytes(24).toString("hex");
    const extByMime = { "image/jpeg":".jpg", "image/png":".png", "image/gif":".gif", "image/webp":".webp", "image/avif":".avif", "audio/mpeg":".mp3", "audio/mp4":".m4a", "audio/ogg":".ogg", "audio/wav":".wav", "audio/webm":".weba", "video/mp4":".mp4", "video/webm":".webm", "video/ogg":".ogv", "video/quicktime":".mov" };
    const filename = id + (extByMime[mime] || "");
    await fs.writeFile(path.join(MEDIA_STORAGE_DIR, filename), req.body, { flag: "wx" });
    return res.status(201).json({ id, url: "/api/media/" + id, mime, size: req.body.length });
  } catch (error) {
    console.error("[media] upload failed", error);
    return res.status(500).json({ error: "Não foi possível armazenar a mídia." });
  }
});
function mediaSignature(id, expires) {
  return crypto.createHmac("sha256", BESTIARY_UPLOAD_KEY).update(id + "." + expires).digest("hex");
}
app.post("/api/media/:id/present", (req, res) => {
  if (!MEDIA_STORAGE_DIR || !/^[a-f0-9]{48}$/.test(req.params.id)) return res.sendStatus(404);
  // O ID aleatório de 192 bits funciona como referência não enumerável.
  return res.json({ url: "/api/media/" + req.params.id });
});
app.get("/api/media/:id", async (req, res) => {
  if (!MEDIA_STORAGE_DIR || !/^[a-f0-9]{48}$/.test(req.params.id)) return res.sendStatus(404);
  const hasSignedAccess = req.query.expires !== undefined || req.query.sig !== undefined;
  if (hasSignedAccess) {
    const expires = Number(req.query.expires);
    const signature = String(req.query.sig || "");
    const expected = mediaSignature(req.params.id, expires);
    const suppliedBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expected);
    if (!Number.isFinite(expires) || expires < Math.floor(Date.now() / 1000) || suppliedBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(suppliedBuffer, expectedBuffer)) return res.sendStatus(403);
  }
  try {
    const entries = await fs.readdir(MEDIA_STORAGE_DIR);
    const filename = entries.find(name => name.startsWith(req.params.id + "."));
    if (!filename) return res.sendStatus(404);
    const fullPath = path.join(MEDIA_STORAGE_DIR, filename);
    const stat = await fs.stat(fullPath);
    const range = req.headers.range;
    const mime = filename.endsWith(".jpg") ? "image/jpeg" : filename.endsWith(".png") ? "image/png" : filename.endsWith(".gif") ? "image/gif" : filename.endsWith(".webp") ? "image/webp" : filename.endsWith(".avif") ? "image/avif" : filename.endsWith(".mp3") ? "audio/mpeg" : filename.endsWith(".m4a") ? "audio/mp4" : filename.endsWith(".ogg") ? "application/ogg" : filename.endsWith(".wav") ? "audio/wav" : filename.endsWith(".weba") ? "audio/webm" : filename.endsWith(".mp4") ? "video/mp4" : filename.endsWith(".webm") ? "video/webm" : filename.endsWith(".ogv") ? "video/ogg" : "video/quicktime";
    res.setHeader("Content-Type", mime);
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Cache-Control", "private, max-age=3600");
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match) return res.status(416).end();
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
      if (start > end || start >= stat.size) return res.status(416).end();
      res.status(206).setHeader("Content-Range", `bytes ${start}-${end}/${stat.size}`);
      res.setHeader("Content-Length", end - start + 1);
      return res.send(await fs.readFile(fullPath).then(buffer => buffer.subarray(start, end + 1)));
    }
    res.setHeader("Content-Length", stat.size);
    return res.sendFile(fullPath);
  } catch { return res.sendStatus(404); }
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", discordConfigured: Boolean(DISCORD_WEBHOOK_URL), bestiaryConfigured: Boolean(GITHUB_TOKEN && BESTIARY_UPLOAD_KEY), mediaConfigured: Boolean(MEDIA_STORAGE_DIR && BESTIARY_UPLOAD_KEY) });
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
function safeGroupPathPart(value, fallback) {
  const normalized = String(value || fallback).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 55);
  return normalized || fallback;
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
  for (const member of members) if (!safeSheetBackupId(member.memberId) || !member.token || typeof member.token !== "object" || !member.sheet || typeof member.sheet !== "object" || !member.sheet.name) return res.status(400).json({ error: "Um integrante do grupo está sem ficha, nome ou identificador válido." });
  try {
    const root = "backups/grupos/" + safeGroupPathPart(group.name, "grupo") + "-" + groupId;
    const entries = []; const memberIndex = [];
    for (const member of members) {
      const characterSlug = safeGroupPathPart(member.characterName || member.tokenName, "personagem");
      const playerSlug = safeGroupPathPart(member.playerName || "sem-jogador", "sem-jogador");
      const filePath = root + "/personagens/" + characterSlug + "-" + playerSlug + "-" + safeSheetBackupId(member.memberId) + ".json";
      const document = { schemaVersion: 1, groupId, groupName: cleanText(group.name, "Grupo", 100), memberId: member.memberId, tokenId: cleanText(member.tokenId, "", 100), tokenName: cleanText(member.tokenName, "Personagem", 120), playerName: cleanText(member.playerName, "Sem jogador", 100), characterName: cleanText(member.characterName || member.sheet.name, "Personagem", 120), characterType: cleanText(member.characterType, "UNKNOWN", 30), savedAt: new Date().toISOString(), sheet: member.sheet, token: member.token };
      entries.push({ path: filePath, content: JSON.stringify(document, null, 2) });
      memberIndex.push({ memberId: member.memberId, characterName: document.characterName, playerName: document.playerName, tokenName: document.tokenName, characterType: document.characterType, file: filePath });
    }
    const manifestPath = root + "/grupo.json";
    const manifest = { schemaVersion: 1, source: "Backup automático de grupo — Cicatrizes", group: { id: groupId, name: cleanText(group.name, "Grupo", 100), createdAt: group.createdAt || null, updatedAt: group.updatedAt || null }, memberCount: memberIndex.length, members: memberIndex, savedAt: new Date().toISOString() };
    entries.push({ path: manifestPath, content: JSON.stringify(manifest, null, 2) });
    const api = "https://api.github.com/repos/" + GITHUB_REPOSITORY; const branch = process.env.GITHUB_BRANCH || "main";
    const refResponse = await fetch(api + "/git/ref/heads/" + encodeURIComponent(branch), { headers: githubHeaders() });
    if (!refResponse.ok) return res.status(502).json({ error: "Não foi possível localizar a branch de backup no GitHub." });
    const refData = await refResponse.json(); const parentSha = refData.object.sha;
    const commitResponse = await fetch(api + "/git/commits/" + parentSha, { headers: githubHeaders() });
    if (!commitResponse.ok) return res.status(502).json({ error: "Não foi possível ler a árvore atual do GitHub." });
    const parentCommit = await commitResponse.json(); const treeEntries = [];
    for (const entry of entries) {
      const blobResponse = await fetch(api + "/git/blobs", { method: "POST", headers: githubHeaders(), body: JSON.stringify({ content: entry.content, encoding: "utf-8" }) });
      if (!blobResponse.ok) return res.status(502).json({ error: "Falha ao preparar o arquivo " + entry.path + " no GitHub." });
      const blob = await blobResponse.json(); treeEntries.push({ path: entry.path, mode: "100644", type: "blob", sha: blob.sha });
    }
    const treeResponse = await fetch(api + "/git/trees", { method: "POST", headers: githubHeaders(), body: JSON.stringify({ base_tree: parentCommit.tree.sha, tree: treeEntries }) });
    if (!treeResponse.ok) return res.status(502).json({ error: "Falha ao montar os arquivos do grupo no GitHub." });
    const tree = await treeResponse.json();
    const newCommitResponse = await fetch(api + "/git/commits", { method: "POST", headers: githubHeaders(), body: JSON.stringify({ message: "Backup do grupo " + cleanText(group.name, "Grupo", 100) + " (" + members.length + " integrantes)", tree: tree.sha, parents: [parentSha] }) });
    if (!newCommitResponse.ok) return res.status(502).json({ error: "Falha ao criar o commit do backup do grupo." });
    const newCommit = await newCommitResponse.json();
    const updateRef = await fetch(api + "/git/refs/heads/" + encodeURIComponent(branch), { method: "PATCH", headers: githubHeaders(), body: JSON.stringify({ sha: newCommit.sha, force: false }) });
    if (!updateRef.ok) return res.status(409).json({ error: "A branch do GitHub mudou durante o backup. Salve novamente para tentar outra vez." });
    return res.json({ ok: true, path: manifestPath, files: entries.length, commit: newCommit.sha, url: "https://github.com/" + GITHUB_REPOSITORY + "/blob/" + branch + "/" + manifestPath });
  } catch (error) { console.error("[Cicatrizes] Erro no backup de grupo:", error); return res.status(502).json({ error: "Falha ao gravar o grupo no GitHub." }); }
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
// Bloqueio global temporário: evita continuar chamando o webhook enquanto o Discord
// ou uma camada intermediária informa um rate limit.
let discordBlockedUntil = 0;

app.post("/api/roll", async (req, res) => {
  const now = Date.now();
  if (now < discordBlockedUntil) {
    const retryAfter = Math.ceil((discordBlockedUntil - now) / 1000);
    res.set("Retry-After", String(retryAfter));
    return res.status(429).json({
      error: "O envio ao Discord está em pausa por limite temporário. Aguarde aproximadamente " + retryAfter + " segundo(s)."
    });
  }
  if (!DISCORD_WEBHOOK_URL) return res.status(503).json({ error: "Webhook do Discord não configurado no servidor." });
  let webhook;
  try { webhook = new URL(DISCORD_WEBHOOK_URL); }
  catch { return res.status(500).json({ error: "URL do webhook inválida na configuração do servidor." }); }
  if (webhook.protocol !== "https:" || webhook.hostname !== "discord.com" || !webhook.pathname.startsWith("/api/webhooks/")) {
    return res.status(500).json({ error: "A configuração do webhook do Discord é inválida." });
  }

  const body = req.body || {};
  const total = Number(body.total);
  if (!Number.isFinite(total) || !Array.isArray(body.rolls) || body.rolls.length > 30) {
    return res.status(400).json({ error: "Dados da rolagem inválidos." });
  }
  const rolls = body.rolls.map(Number);
  if (rolls.some((value) => !Number.isFinite(value) || value < 0 || value > 1000000)) {
    return res.status(400).json({ error: "Valores dos dados inválidos." });
  }

  const outcome = cleanText(body.outcome, "", 40);
  let color = 0xd97724;
  if (outcome === "CRÍTICO") color = 0x22c55e;
  else if (outcome === "ÓTIMO") color = 0x3b82f6;
  else if (outcome === "FALHA" || outcome === "ERRO CRÍTICO") color = 0xef4444;
  const embed = {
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

  try {
    const response = await fetch(webhook.toString(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ embeds: [embed], allowed_mentions: { parse: [] } })
    });
    if (!response.ok) {
      const discordBody = await response.text().catch(() => "");
      let discordDetail = "";
      let retryAfter = Number(response.headers.get("retry-after") || 0);
      try {
        const parsed = JSON.parse(discordBody);
        if (response.status === 429 && Number.isFinite(Number(parsed.retry_after))) {
          retryAfter = Number(parsed.retry_after);
        } else {
          discordDetail = cleanText(parsed.message || parsed.code || "", "", 180);
        }
      } catch {
        // Alguns intermediários devolvem HTML em vez do JSON da API.
        // Não encaminha a página inteira para a interface.
        discordDetail = "";
      }
      const explanations = {
        400: "O Discord considerou o conteúdo da mensagem inválido.",
        401: "O webhook é inválido ou foi revogado.",
        403: "O Discord proibiu o uso deste webhook.",
        404: "O webhook não existe mais. Confira se a URL foi copiada por inteiro.",
        429: "O Discord ou a camada de proteção limitou temporariamente o envio."
      };
      const explanation = explanations[response.status] || "O Discord recusou a solicitação.";
      if (response.status === 429) {
        // Discord costuma informar retry_after em segundos. Se a resposta vier
        // de uma camada intermediária sem esse campo, aplica pausa conservadora.
        const cooldownSeconds = Math.max(1, Math.ceil(retryAfter || 60));
        discordBlockedUntil = Date.now() + cooldownSeconds * 1000;
        res.set("Retry-After", String(cooldownSeconds));
      }
      const waitMessage = response.status === 429
        ? " Aguarde aproximadamente " + Math.max(1, Math.ceil(retryAfter || 60)) + " segundo(s) antes de tentar novamente."
        : "";
      console.error("[Cicatrizes] Discord webhook HTTP " + response.status + (discordDetail ? ": " + discordDetail : ""));
      return res.status(response.status === 429 ? 429 : 502).json({
        error: explanation + " (HTTP " + response.status + ")." + waitMessage
      });
    }
    return res.json({ ok: true });
  } catch (error) {
    console.error("[Cicatrizes] Falha ao encaminhar rolagem ao Discord:", error);
    return res.status(502).json({ error: "Falha de rede ao encaminhar a rolagem ao Discord." });
  }
});

app.listen(PORT, () => console.log("Servidor Cicatrizes rodando na porta " + PORT));
