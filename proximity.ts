import OBR from "@owlbear-rodeo/sdk";
import type { Item, Vector2 } from "@owlbear-rodeo/sdk";

const EXT_ID = "com.rosaalvesfabricio.cicatrizes";
export const PRIMARY_SHEETS_KEY = `${EXT_ID}/primary-player-sheets`;
const SHEET_KEY = `${EXT_ID}/sheet`;
const EDIT_ACCESS_KEY = `${EXT_ID}/edit-access-player-ids`;

/** Células de tolerância para considerar um token adjacente a um baú. */
export const ADJACENCY_RANGE_CELLS = 1.5;

const normalizeName = (value: unknown) => String(value ?? "")
  .trim()
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLocaleLowerCase("pt-BR");

/**
 * Resolve o token principal do jogador.
 * 1) Usa o vínculo salvo em `primary-player-sheets` (por id do jogador).
 * 2) Compatibilidade: se não houver vínculo (ou o token vinculado não estiver
 *    mais na cena), aceita um único token de personagem controlado pelo jogador.
 */
export function resolvePrimaryCharacterToken(
  tokens: Item[],
  mapping: Record<string, string> | null | undefined,
  playerId: string,
  playerName = ""
): Item | null {
  const characters = tokens.filter(token => token.layer === "CHARACTER");
  const pid = String(playerId || "").trim();
  const map = mapping && typeof mapping === "object" ? mapping : {};
  let primaryId = pid ? String(map[pid] || "").trim() : "";
  if (!primaryId && pid) {
    const key = Object.keys(map).find(candidate => candidate.toLocaleLowerCase("pt-BR") === pid.toLocaleLowerCase("pt-BR"));
    if (key) primaryId = String(map[key] || "").trim();
  }
  if (primaryId) {
    const assigned = characters.find(token => token.id === primaryId);
    if (assigned) return assigned;
  }
  if (!pid && !normalizeName(playerName)) return null;
  const normalizedPlayer = normalizeName(playerName);
  const owned = characters.filter(token => {
    const sheet = token.metadata?.[SHEET_KEY] as { player?: string } | undefined;
    if (!sheet) return false;
    const createdBy = String(token.createdUserId || "");
    if (pid && createdBy === pid) return true;
    if (normalizedPlayer && normalizeName(sheet.player) === normalizedPlayer) return true;
    const access = token.metadata?.[EDIT_ACCESS_KEY];
    return Boolean(pid) && Array.isArray(access) && access.includes(pid);
  });
  return owned.length === 1 ? owned[0] : null;
}

/** Distância entre dois centros em células, dado o DPI da grade. */
export function cellDistanceFromDpi(a: Vector2, b: Vector2, dpi: number): number {
  const safeDpi = Number(dpi) || 0;
  if (!(safeDpi > 0)) return Number.POSITIVE_INFINITY;
  return Math.hypot(Number(a.x) - Number(b.x), Number(a.y) - Number(b.y)) / safeDpi;
}

/** Regra pura de adjacência para grades quadradas (usada também nos testes). */
export function isAdjacentByDpi(a: Vector2, b: Vector2, dpi: number, maxCells = ADJACENCY_RANGE_CELLS): boolean {
  return cellDistanceFromDpi(a, b, dpi) <= maxCells + 1e-6;
}

/**
 * Considera dois tokens adjacentes quando a distância entre seus centros é de
 * até 1,5 célula da grade. Usa a API de grade do Owlbear (respeitando o tipo de
 * medição da cena) e recorre ao DPI quando necessário.
 */
export async function tokensAreAdjacent(
  token: { position?: Vector2 } | null | undefined,
  target: { position?: Vector2 } | null | undefined,
  maxCells = ADJACENCY_RANGE_CELLS
): Promise<boolean> {
  if (!token?.position || !target?.position) return false;
  try {
    const distance = Number(await OBR.scene.grid.getDistance(token.position, target.position));
    if (Number.isFinite(distance)) return distance <= maxCells + 1e-6;
  } catch {
    /* tenta pelo DPI */
  }
  try {
    const dpi = Number(await OBR.scene.grid.getDpi());
    if (Number.isFinite(dpi) && dpi > 0) return isAdjacentByDpi(token.position, target.position, dpi, maxCells);
  } catch {
    /* sem grade disponível */
  }
  return false;
}
