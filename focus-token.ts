import OBR, { type Item } from "@owlbear-rodeo/sdk";

const EXT_ID = "com.rosaalvesfabricio.cicatrizes";
const TOKEN_META_KEY = `${EXT_ID}/sheet`;
const EDIT_ACCESS_KEY = `${EXT_ID}/edit-access-player-ids`;
const ROOM_PRIMARY_SHEETS_KEY = `${EXT_ID}/primary-player-sheets`;

type PlayerSheetAccess = {
  characterType?: string;
  player?: string;
};

export type FocusOwnTokenFailure = "no-scene" | "no-token" | "error";

export type FocusOwnTokenResult =
  | { ok: true; tokenName: string }
  | { ok: false; reason: FocusOwnTokenFailure };

function normalizePlayerName(value: string | undefined | null): string {
  return (value || "").trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

function canAccessPlayerCharacter(
  sheet: PlayerSheetAccess | undefined,
  ownerId: string | undefined,
  grantedPlayerIds: string[],
  playerId: string,
  playerName: string
): boolean {
  if (!sheet || sheet.characterType !== "PLAYER") return false;
  if (playerId && grantedPlayerIds.includes(playerId)) return true;
  const isNativeOwner = Boolean(playerId && ownerId && ownerId === playerId);
  const isNamedOwner = normalizePlayerName(sheet.player) !== ""
    && normalizePlayerName(sheet.player) === normalizePlayerName(playerName);
  return isNativeOwner || isNamedOwner;
}

async function animateViewportToWorldPoint(point: { x: number; y: number }): Promise<boolean> {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return false;
  const [scaleRaw, widthRaw, heightRaw] = await Promise.all([
    OBR.viewport.getScale().catch(() => 1),
    OBR.viewport.getWidth().catch(() => 0),
    OBR.viewport.getHeight().catch(() => 0)
  ]);
  const scale = Number(scaleRaw) > 0 ? Number(scaleRaw) : 1;
  let width = Number(widthRaw);
  let height = Number(heightRaw);
  if (!width || !height) {
    width = Number(window.innerWidth) || 0;
    height = Number(window.innerHeight) || 0;
  }
  if (!width || !height) return false;
  // Transformação do viewport do Owlbear 2: tela = mundo × escala + posição.
  const position = {
    x: -point.x * scale + width / 2,
    y: -point.y * scale + height / 2
  };
  try {
    await OBR.viewport.animateTo({ position, scale });
  } catch {
    await OBR.viewport.setPosition(position);
  }
  return true;
}

/**
 * Centraliza a visão no token do próprio usuário.
 *
 * Funciona tanto no painel da ficha quanto na página de fundo (background_url),
 * por isso busca no SDK os dados de jogador, sala e cena em vez de depender dos
 * estados locais da ficha. Quando `activeTokenId` é informado (painel aberto),
 * ele tem prioridade para jogadores e fica atrás apenas da seleção para o Mestre.
 */
export async function focusOwnTokenFromOwlbear(options: { activeTokenId?: string | null } = {}): Promise<FocusOwnTokenResult> {
  try {
    const ready = await OBR.scene.isReady();
    if (!ready) return { ok: false, reason: "no-scene" };

    const tokens = await OBR.scene.items.getItems(item => item.layer === "CHARACTER");
    if (!tokens.length) return { ok: false, reason: "no-token" };

    const [role, playerIdRaw, playerNameRaw, roomMetadata] = await Promise.all([
      OBR.player.getRole().catch(() => "PLAYER" as const),
      OBR.player.getId().catch(() => ""),
      OBR.player.getName().catch(() => ""),
      OBR.room.getMetadata().catch(() => ({} as Record<string, unknown>))
    ]);
    const playerId = playerIdRaw || (OBR.player as unknown as { id?: string }).id || "";
    const playerName = playerNameRaw || "";
    const primaryAssignments = ((roomMetadata?.[ROOM_PRIMARY_SHEETS_KEY] || {}) as Record<string, string>);
    const byId = (id?: string | null) => (id ? tokens.find(token => token.id === id) : undefined);

    const isAccessiblePlayerToken = (token: Item) => {
      const sheet = token.metadata[TOKEN_META_KEY] as PlayerSheetAccess | undefined;
      const grants = Array.isArray(token.metadata[EDIT_ACCESS_KEY])
        ? token.metadata[EDIT_ACCESS_KEY] as string[]
        : [];
      return canAccessPlayerCharacter(sheet, token.createdUserId, grants, playerId, playerName);
    };

    let target: Item | undefined;
    if (role !== "GM") {
      const active = byId(options.activeTokenId);
      if (active && isAccessiblePlayerToken(active)) {
        target = active;
      } else {
        const eligible = tokens.filter(isAccessiblePlayerToken);
        const assignedId = primaryAssignments[playerId] || "";
        target = eligible.find(token => token.id === assignedId)
          || eligible.find(token => token.createdUserId === playerId)
          || eligible[0];
      }
    } else {
      const selection = await OBR.player.getSelection().catch(() => [] as string[]);
      const selectedId = selection && selection.length === 1 ? selection[0] : "";
      target = byId(selectedId)
        || byId(options.activeTokenId)
        || byId(primaryAssignments[playerId] || "")
        || tokens.find(token => token.createdUserId === playerId);
    }

    if (!target) return { ok: false, reason: "no-token" };
    const moved = await animateViewportToWorldPoint(target.position);
    if (!moved) return { ok: false, reason: "error" };
    return { ok: true, tokenName: target.name || "Personagem" };
  } catch (error) {
    console.warn("[Cicatrizes] Não foi possível focar seu token com a barra de espaço:", error);
    return { ok: false, reason: "error" };
  }
}
