/**
 * Sincronização ao vivo da ficha entre dispositivos (v0.23.0).
 *
 * Estratégia combinada:
 * 1. Broadcast do Owlbear Rodeo (canal SHEET_LIVE_CHANNEL) para entrega
 *    instantânea entre clientes da mesma sala.
 * 2. SSE no backend (opcional, quando configurado) como transporte durável
 *    entre dispositivos que não compartilham o mesmo canal de broadcast.
 *
 * Este módulo contém apenas funções puras de validação/deduplicação.
 */

export interface LiveSheetMessage {
  kind: "sheet-live-edit";
  /** Identificador da instância que originou a edição (evita eco). */
  instanceId: string;
  /** Token ativo cuja ficha foi editada. */
  tokenId: string;
  /** Integrante/grupo salvo, quando aplicável (cópias na cena). */
  memberId?: string;
  /** Nome do jogador que editou (para aviso discreto). */
  actorName?: string;
  /** Timestamp da edição (ms). */
  timestamp: number;
  /** Ficha completa já hidratada/serializável. */
  sheet: unknown;
}

export function buildLiveSheetMessage(input: {
  instanceId: string;
  tokenId: string;
  sheet: unknown;
  memberId?: string;
  actorName?: string;
  timestamp?: number;
}): LiveSheetMessage {
  return {
    kind: "sheet-live-edit",
    instanceId: String(input.instanceId || ""),
    tokenId: String(input.tokenId || ""),
    memberId: input.memberId ? String(input.memberId) : undefined,
    actorName: input.actorName ? String(input.actorName) : undefined,
    timestamp: Number(input.timestamp) || Date.now(),
    sheet: input.sheet
  };
}

export function isLiveSheetMessage(raw: unknown): raw is LiveSheetMessage {
  if (!raw || typeof raw !== "object") return false;
  const value = raw as Record<string, unknown>;
  return value.kind === "sheet-live-edit"
    && typeof value.instanceId === "string" && value.instanceId.length > 0
    && typeof value.tokenId === "string" && value.tokenId.length > 0
    && typeof value.timestamp === "number" && Number.isFinite(value.timestamp)
    && value.sheet !== null && typeof value.sheet === "object";
}

/** Ignora mensagens originadas nesta mesma instância. */
export function shouldIgnoreLiveMessage(message: LiveSheetMessage, ownInstanceId: string): boolean {
  return !ownInstanceId || message.instanceId === ownInstanceId;
}

/** A mensagem é mais nova do que a revisão local? */
export function isNewerLiveMessage(message: LiveSheetMessage, lastAppliedTimestamp: number): boolean {
  return Number(message.timestamp) > (Number(lastAppliedTimestamp) || 0);
}

/** URL do endpoint SSE do backend para a sala. */
export function liveBackendEventsUrl(backendUrl: string, roomId: string): string {
  const base = String(backendUrl || "").trim().replace(/\/+$/, "");
  if (!base || !roomId) return "";
  return `${base}/api/live/${encodeURIComponent(roomId)}/events`;
}

export function liveBackendPublishUrl(backendUrl: string, roomId: string): string {
  const base = String(backendUrl || "").trim().replace(/\/+$/, "");
  if (!base || !roomId) return "";
  return `${base}/api/live/${encodeURIComponent(roomId)}/publish`;
}

/** Assinatura curta e estável para evitar re-renderizações desnecessárias. */
export function sheetLiveSignature(sheet: unknown): string {
  try {
    return JSON.stringify(sheet ?? null);
  } catch {
    return "";
  }
}
