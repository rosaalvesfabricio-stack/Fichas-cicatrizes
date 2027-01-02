/**
 * Regras puras de iniciativa e turnos (v0.23.0).
 *
 * - Jogadores consecutivos na ordem de iniciativa compartilham o mesmo grupo
 *   de turno ("podem agir entre si caso não haja inimigos no meio").
 * - Inimigos (NPCs) sempre formam grupos próprios, interrompendo a sequência.
 * - Durante o combate, apenas tokens do grupo ativo podem ser movidos; o Mestre
 *   também não move tokens fora do turno. Jogadores só movem tokens acessíveis,
 *   não-NPC, do grupo ativo e não imobilizados.
 */

export interface InitiativeMember {
  id: string;
  name: string;
  initiative: number;
  npc: boolean;
  ownerId?: string;
  editAccessIds?: string[];
}

export type InitiativeRole = "GM" | "PLAYER";

export interface TurnStateLike {
  active: boolean;
  round: number;
  groupIndex: number;
  groups: string[][];
}

export interface InitiativeGroup {
  /** Índice do grupo dentro da rodada (0-based). */
  index: number;
  /** Tokens do grupo na ordem de iniciativa. */
  ids: string[];
  names: string[];
  /** Iniciativa de referência (maior valor do grupo). */
  initiative: number;
  /** Grupo formado apenas por inimigos/NPCs. */
  enemyGroup: boolean;
  /** Verdadeiro quando é o grupo em ação. */
  active: boolean;
}

/** Ordena por iniciativa (maior primeiro) e agrupa jogadores consecutivos. */
export function buildInitiativeGroups(members: InitiativeMember[]): string[][] {
  const ordered = members
    .filter(member => member && typeof member.id === "string" && member.id)
    .slice()
    .sort((a, b) => (Number(b.initiative) || 0) - (Number(a.initiative) || 0) || a.id.localeCompare(b.id));
  const groups: string[][] = [];
  const groupIsEnemy: boolean[] = [];
  for (const member of ordered) {
    const last = groups[groups.length - 1];
    const lastEnemy = groupIsEnemy[groups.length - 1];
    if (last && !member.npc && lastEnemy === false) {
      last.push(member.id);
    } else {
      groups.push([member.id]);
      groupIsEnemy.push(Boolean(member.npc));
    }
  }
  return groups;
}

export function normalizeGroupIndex(state: TurnStateLike): number {
  const total = Array.isArray(state.groups) ? state.groups.length : 0;
  if (total <= 0) return 0;
  const index = Math.floor(Number(state.groupIndex) || 0);
  return Math.max(0, Math.min(total - 1, index));
}

export function currentGroupIds(state: TurnStateLike): string[] {
  if (!state.active || !Array.isArray(state.groups) || !state.groups.length) return [];
  return state.groups[normalizeGroupIndex(state)] || [];
}

/** Próximo estado de turno (avança grupo; ao dar a volta, incrementa a rodada). */
export function nextTurnState(state: TurnStateLike): { round: number; groupIndex: number; wrapped: boolean } {
  const total = Array.isArray(state.groups) ? state.groups.length : 0;
  if (total <= 0) return { round: Math.max(1, Number(state.round) || 1), groupIndex: 0, wrapped: false };
  let groupIndex = normalizeGroupIndex(state) + 1;
  let round = Math.max(1, Number(state.round) || 1);
  let wrapped = false;
  if (groupIndex >= total) {
    groupIndex = 0;
    round += 1;
    wrapped = true;
  }
  return { round, groupIndex, wrapped };
}

export interface MovementPermissionInput {
  state: TurnStateLike;
  token: {
    id: string;
    isNpc?: boolean;
    /** Dono/autorização já resolvidos pelo chamador via canAccessCharacterSheet. */
    accessible?: boolean;
    immobilized?: boolean;
  };
  player: { id: string; role: InitiativeRole };
}

export interface MovementPermission {
  allowed: boolean;
  reason: string;
}

/**
 * Decide se um token pode ser movido agora.
 * - Fora do combate: todos podem mover livremente (o chamador aplica as regras normais de posse).
 * - Em combate, somente tokens do grupo ativo podem ser movidos (inclusive pelo Mestre).
 * - Jogador: apenas tokens acessíveis, não-NPC, do grupo ativo e não imobilizados.
 */
export function canMoveTokenDuringCombat(input: MovementPermissionInput): MovementPermission {
  const { state, token, player } = input;
  if (!state.active) return { allowed: true, reason: "Fora do combate" };
  const active = currentGroupIds(state);
  if (!active.includes(token.id)) return { allowed: false, reason: player.role === "GM" ? "Token fora do turno" : "Aguarde o seu turno" };
  if (player.role === "GM") return { allowed: true, reason: "Turno ativo" };
  if (token.isNpc) return { allowed: false, reason: "Jogadores não movem tokens inimigos" };
  if (!token.accessible) return { allowed: false, reason: "Token sem permissão de edição" };
  if (token.immobilized) return { allowed: false, reason: "Condição impede deslocamento" };
  return { allowed: true, reason: "Turno ativo" };
}

/** Um jogador só pode passar/encerrar o turno se algum token acessível seu estiver no grupo ativo. */
export function canPlayerPassTurn(state: TurnStateLike, accessibleTokenIds: string[]): boolean {
  if (!state.active) return false;
  const active = currentGroupIds(state);
  if (!active.length) return false;
  return active.some(id => accessibleTokenIds.includes(id));
}

export interface InitiativeViewParams {
  state: TurnStateLike;
  members: InitiativeMember[];
  nameOf?: (id: string) => string;
  hpOf?: (id: string) => string;
}

export interface InitiativeView {
  active: boolean;
  round: number;
  groups: InitiativeGroup[];
  activeGroup: InitiativeGroup | null;
  totalCombatants: number;
}

/** Monta a visão ordenada usada tanto na aba Mesa quanto na janela independente. */
export function buildInitiativeView(params: InitiativeViewParams): InitiativeView {
  const { state } = params;
  const byId = new Map(params.members.map(member => [member.id, member]));
  const nameOf = params.nameOf || ((id: string) => byId.get(id)?.name || id);
  const groupsState = Array.isArray(state.groups) ? state.groups : [];
  const activeIndex = normalizeGroupIndex(state);
  const groups: InitiativeGroup[] = groupsState.map((ids, index) => {
    const idsList = Array.isArray(ids) ? ids : [];
    const initiatives = idsList.map(id => Number(byId.get(id)?.initiative) || 0);
    const enemyGroup = idsList.length > 0 && idsList.every(id => Boolean(byId.get(id)?.npc));
    return {
      index,
      ids: idsList.slice(),
      names: idsList.map(id => nameOf(id)),
      initiative: initiatives.length ? Math.max(...initiatives) : 0,
      enemyGroup,
      active: Boolean(state.active) && index === activeIndex
    };
  });
  const activeGroup = state.active ? groups[activeIndex] || null : null;
  return {
    active: Boolean(state.active),
    round: Math.max(1, Number(state.round) || 1),
    groups,
    activeGroup,
    totalCombatants: groups.reduce((sum, group) => sum + group.ids.length, 0)
  };
}

/**
 * IDs de tokens que precisam ficar travados (fora do turno ativo) durante o
 * combate. Tokens que não participam da iniciativa não são travados.
 */
export function tokenIdsToLockOutsideTurn(state: TurnStateLike, tokenIds: string[]): string[] {
  if (!state.active) return [];
  const active = new Set(currentGroupIds(state));
  const participants = new Set<string>();
  for (const group of Array.isArray(state.groups) ? state.groups : []) {
    for (const id of Array.isArray(group) ? group : []) participants.add(id);
  }
  return tokenIds.filter(id => participants.has(id) && !active.has(id));
}

/** Rótulo resumido do turno para toasts e cabeçalhos. */
export function describeInitiativeTurn(view: InitiativeView): string {
  if (!view.active) return "Combate não iniciado";
  if (!view.activeGroup) return `Rodada ${view.round} — sem combatentes`;
  const who = view.activeGroup.names.filter(Boolean).join(", ") || "—";
  const kind = view.activeGroup.enemyGroup ? "inimigos" : "jogadores";
  return `Rodada ${view.round} — turno ${view.activeGroup.index + 1}/${view.groups.length} (${kind}: ${who})`;
}
