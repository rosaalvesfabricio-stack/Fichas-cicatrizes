import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const DISCORD_BOT_TOKEN = process.env.DISCORD_BOT_TOKEN || "";
const DISCORD_CHANNEL_ID = process.env.DISCORD_CHANNEL_ID || "";
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || "*")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || ALLOWED_ORIGINS.includes("*") || ALLOWED_ORIGINS.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Origem não permitida pelo CORS"));
      }
    }
  })
);
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    discordConfigured: Boolean(DISCORD_BOT_TOKEN && DISCORD_CHANNEL_ID)
  });
});

app.post("/api/roll", async (req, res) => {
  const { characterName, playerName, label, formula, total, rolls, outcome } = req.body || {};

  if (!DISCORD_BOT_TOKEN || !DISCORD_CHANNEL_ID) {
    return res.status(503).json({ error: "Discord não configurado no servidor." });
  }

  let color = 0xd97724;
  if (outcome === "CRÍTICO") color = 0x22c55e;
  else if (outcome === "ÓTIMO") color = 0x3b82f6;
  else if (outcome === "FALHA" || outcome === "ERRO CRÍTICO") color = 0xef4444;

  const embed = {
    title: `${characterName || "Mercenário"} — ${label || "Rolagem"}`,
    color,
    fields: [
      { name: "Resultado", value: `**${total}**`, inline: true },
      { name: "Fórmula", value: String(formula || "1d100"), inline: true },
      ...(outcome ? [{ name: "Grau", value: `**${outcome}**`, inline: true }] : []),
      ...(Array.isArray(rolls) && rolls.length
        ? [{ name: "Dados", value: `[${rolls.join(", ")}]`, inline: false }]
        : [])
    ],
    footer: {
      text: `Cicatrizes v0.9 • Jogador: ${playerName || "Mesa"}`
    },
    timestamp: new Date().toISOString()
  };

  try {
    const response = await fetch(`https://discord.com/api/v10/channels/${DISCORD_CHANNEL_ID}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bot ${DISCORD_BOT_TOKEN}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ embeds: [embed] })
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(502).json({ error: "Erro ao enviar ao Discord", details: errText });
    }

    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: "Falha interna ao comunicar com Discord" });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor Cicatrizes rodando na porta ${PORT}`);
});
