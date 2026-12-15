import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || 3000;
const DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL || "";
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || "https://rosaalvesfabricio-stack.github.io")
  .split(",").map((value) => value.trim()).filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || ALLOWED_ORIGINS.includes("*") || ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
    return callback(new Error("Origem não permitida pelo CORS"));
  }
}));
app.use(express.json({ limit: "16kb" }));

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

app.get("/health", (_req, res) => {
  res.json({ status: "ok", discordConfigured: Boolean(DISCORD_WEBHOOK_URL) });
});

app.post("/api/roll", async (req, res) => {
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
    if (!response.ok) return res.status(502).json({ error: "O Discord recusou a mensagem. Verifique o webhook e os limites de envio." });
    return res.json({ ok: true });
  } catch {
    return res.status(502).json({ error: "Falha ao encaminhar a rolagem ao Discord." });
  }
});

app.listen(PORT, () => console.log("Servidor Cicatrizes rodando na porta " + PORT));
