const DEFAULT_ALLOWED_ORIGINS = "https://rosaalvesfabricio-stack.github.io";

function getAllowedOrigins(env) {
  return (env.ALLOWED_ORIGINS || DEFAULT_ALLOWED_ORIGINS)
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = getAllowedOrigins(env);
  const headers = {
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
  if (allowed.includes("*") || allowed.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = allowed.includes("*") ? "*" : origin;
  }
  return headers;
}

function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers }
  });
}

function cleanText(value, fallback, maxLength = 180) {
  return String(value ?? fallback).replace(/[\u0000-\u001f\u007f]/g, "").slice(0, maxLength);
}

export default {
  async fetch(request, env) {
    const headers = corsHeaders(request, env);
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      if (!headers["Access-Control-Allow-Origin"]) {
        return new Response(null, { status: 403 });
      }
      return new Response(null, { status: 204, headers });
    }

    if (request.headers.has("Origin") && !headers["Access-Control-Allow-Origin"]) {
      return json({ error: "Origem não permitida." }, 403, headers);
    }

    if (request.method === "GET" && url.pathname === "/health") {
      return json({ status: "ok", discordConfigured: Boolean(env.DISCORD_WEBHOOK_URL) }, 200, headers);
    }

    if (request.method !== "POST" || url.pathname !== "/api/roll") {
      return json({ error: "Rota não encontrada." }, 404, headers);
    }

    if (!env.DISCORD_WEBHOOK_URL) {
      return json({ error: "Webhook do Discord não configurado no Worker." }, 503, headers);
    }

    const webhookUrl = new URL(env.DISCORD_WEBHOOK_URL);
    if (
      webhookUrl.protocol !== "https:" ||
      webhookUrl.hostname !== "discord.com" ||
      !webhookUrl.pathname.startsWith("/api/webhooks/")
    ) {
      return json({ error: "A configuração do webhook do Discord é inválida." }, 500, headers);
    }

    const contentLength = Number(request.headers.get("Content-Length") || 0);
    if (contentLength > 16000) {
      return json({ error: "Dados da rolagem excedem o limite permitido." }, 413, headers);
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return json({ error: "Corpo JSON inválido." }, 400, headers);
    }

    const total = Number(payload?.total);
    if (!Number.isFinite(total) || !Array.isArray(payload?.rolls) || payload.rolls.length > 30) {
      return json({ error: "Dados da rolagem inválidos." }, 400, headers);
    }

    const rolls = payload.rolls.map(Number);
    if (rolls.some((value) => !Number.isFinite(value) || value < 0 || value > 1000000)) {
      return json({ error: "Valores dos dados inválidos." }, 400, headers);
    }

    const outcome = cleanText(payload.outcome, "", 40);
    let color = 0xd97724;
    if (outcome === "CRÍTICO") color = 0x22c55e;
    else if (outcome === "ÓTIMO") color = 0x3b82f6;
    else if (outcome === "FALHA" || outcome === "ERRO CRÍTICO") color = 0xef4444;

    const embed = {
      title: cleanText(payload.characterName, "Mercenário", 180) + " — " + cleanText(payload.label, "Rolagem", 120),
      color,
      fields: [
        { name: "Resultado", value: "**" + total + "**", inline: true },
        { name: "Fórmula", value: cleanText(payload.formula, "1d100", 100), inline: true },
        ...(outcome ? [{ name: "Grau", value: "**" + outcome + "**", inline: true }] : []),
        ...(rolls.length ? [{ name: "Dados", value: "[" + rolls.join(", ") + "]", inline: false }] : [])
      ],
      footer: { text: "Cicatrizes v0.9 • Jogador: " + cleanText(payload.playerName, "Mesa", 100) },
      timestamp: new Date().toISOString()
    };

    try {
      const discordResponse = await fetch(webhookUrl.toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ embeds: [embed], allowed_mentions: { parse: [] } })
      });

      if (!discordResponse.ok) {
        return json({ error: "O Discord recusou a mensagem. Verifique o webhook e os limites de envio." }, 502, headers);
      }
      return json({ ok: true }, 200, headers);
    } catch {
      return json({ error: "Falha ao encaminhar a rolagem ao Discord." }, 502, headers);
    }
  }
};
