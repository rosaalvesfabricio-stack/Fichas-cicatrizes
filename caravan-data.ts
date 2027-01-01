/**
 * Caravana do grupo (v0.21.0)
 * - Dados compartilhados da caravana vinculados a um token de montaria
 *   (layer MOUNT): itens, moedas (PL/PO/PP/PC) e custo diário opcional.
 * - Persistido nos metadados do próprio token nas chaves `caravan` e
 *   `caravan-data`, no mesmo padrão dos baús (`chest`/`chest-data`).
 * - Funções puras para normalização, conversão de moedas e desconto
 *   automático de custos de viagem.
 */

const EXT_ID = "com.rosaalvesfabricio.cicatrizes";
export const CARAVAN_KEY = `${EXT_ID}/caravan`;
export const CARAVAN_DATA_KEY = `${EXT_ID}/caravan-data`;
/** Token escolhido como caravana ativa na régua (metadata da sala). */
export const CARAVAN_ACTIVE_KEY = `${EXT_ID}/caravan-active`;

export type CoinKey = "pl" | "po" | "pp" | "pc";
export type Coins = Record<CoinKey, number>;

export interface CaravanItem {
  id: string;
  name: string;
  qty: number;
  notes: string;
  catalogId?: string;
  itemData?: Record<string, unknown>;
}

export interface CaravanData {
  tokenId: string;
  name: string;
  description: string;
  items: CaravanItem[];
  coins: Coins;
  costPerDay: number;
  updatedAt: number;
}

export const COIN_KEYS: CoinKey[] = ["pl", "po", "pp", "pc"];

export const COIN_META: Array<{ key: CoinKey; label: string; symbol: string; name: string }> = [
  { key: "pl", label: "PL", symbol: "◆", name: "Platina" },
  { key: "po", label: "PO", symbol: "●", name: "Ouro" },
  { key: "pp", label: "PP", symbol: "◐", name: "Prata" },
  { key: "pc", label: "PC", symbol: "○", name: "Cobre" }
];

/** Equivalência em moedas de cobre (1 PO = 100 PC). */
export const COIN_RATE_PC: Record<CoinKey, number> = {
  pl: 1000,
  po: 100,
  pp: 10,
  pc: 1
};

export function emptyCoins(): Coins {
  return { pl: 0, po: 0, pp: 0, pc: 0 };
}

export function normalizeCoins(raw: unknown): Coins {
  const value = raw && typeof raw === "object" ? raw as Partial<Record<CoinKey, unknown>> : {};
  const out = emptyCoins();
  for (const key of COIN_KEYS) {
    const amount = Number(value[key]);
    out[key] = Number.isFinite(amount) ? Math.max(0, Math.min(99999999, Math.floor(amount))) : 0;
  }
  return out;
}

export function normalizeCostPerDay(raw: unknown): number {
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.min(999999, Math.round(value * 100) / 100);
}

export function normalizeCaravanItem(raw: unknown): CaravanItem | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Partial<CaravanItem>;
  if (typeof value.id !== "string" || !value.id) return null;
  const name = String(value.name ?? "").trim().slice(0, 120);
  if (!name) return null;
  const qty = Math.max(1, Math.min(999, Math.floor(Number(value.qty) || 1)));
  return {
    id: value.id.slice(0, 120),
    name,
    qty,
    notes: typeof value.notes === "string" ? value.notes.slice(0, 400) : "",
    ...(typeof value.catalogId === "string" ? { catalogId: value.catalogId } : {}),
    ...(value.itemData && typeof value.itemData === "object" ? { itemData: value.itemData as Record<string, unknown> } : {})
  };
}

export function createCaravanData(tokenId: string, name?: unknown): CaravanData {
  const cleanName = String(name ?? "").trim().slice(0, 80) || "Caravana do grupo";
  return {
    tokenId: String(tokenId || ""),
    name: cleanName,
    description: "",
    items: [],
    coins: emptyCoins(),
    costPerDay: 0,
    updatedAt: Date.now()
  };
}

export function normalizeCaravanData(raw: unknown, tokenId: string, fallbackName?: unknown): CaravanData {
  const value = raw && typeof raw === "object" ? raw as Partial<CaravanData> : {};
  const name = typeof value.name === "string" && value.name.trim()
    ? value.name.trim().slice(0, 80)
    : (String(fallbackName ?? "").trim().slice(0, 80) || "Caravana do grupo");
  const items = Array.isArray(value.items)
    ? value.items.map(normalizeCaravanItem).filter((item): item is CaravanItem => Boolean(item))
    : [];
  return {
    tokenId: String(tokenId || value.tokenId || ""),
    name,
    description: typeof value.description === "string" ? value.description.slice(0, 400) : "",
    items,
    coins: normalizeCoins(value.coins),
    costPerDay: normalizeCostPerDay(value.costPerDay),
    updatedAt: Number(value.updatedAt) || Date.now()
  };
}

export function coinsToCopper(coinsLike: unknown): number {
  const coins = normalizeCoins(coinsLike);
  return COIN_KEYS.reduce((sum, key) => sum + coins[key] * COIN_RATE_PC[key], 0);
}

export function copperToCoins(copper: unknown): Coins {
  const total = Math.max(0, Math.floor(Number(copper) || 0));
  const pl = Math.floor(total / 1000);
  const restAfterPl = total % 1000;
  const po = Math.floor(restAfterPl / 100);
  const restAfterPo = restAfterPl % 100;
  const pp = Math.floor(restAfterPo / 10);
  const pc = restAfterPo % 10;
  return { pl, po, pp, pc };
}

/** Valor total guardado, convertido em peças de ouro (até 2 casas decimais). */
export function coinsToPo(coinsLike: unknown): number {
  return Math.round((coinsToCopper(coinsLike) / 100) * 100) / 100;
}

export interface DeductResult {
  coins: Coins;
  paidPo: number;
  shortfallPo: number;
  neededPo: number;
  sufficient: boolean;
}

/**
 * Desconta um custo em PO das moedas da caravana.
 * - 1 PL = 10 PO, 1 PO = 10 PP, 1 PP = 10 PC.
 * - Arredonda o custo para cima em peças de cobre (frações de PC não ficam
 *   de graça). Se faltar dinheiro, paga o que houver e informa o déficit.
 */
export function deductCoins(coinsLike: unknown, costPo: number): DeductResult {
  const coins = normalizeCoins(coinsLike);
  const available = coinsToCopper(coins);
  const cost = Number(costPo);
  const neededCopper = Number.isFinite(cost) && cost > 0 ? Math.ceil(cost * 100 - 1e-9) : 0;
  if (neededCopper <= 0) {
    return { coins, paidPo: 0, shortfallPo: 0, neededPo: 0, sufficient: true };
  }
  const paidCopper = Math.min(available, neededCopper);
  const remaining = available - paidCopper;
  return {
    coins: copperToCoins(remaining),
    paidPo: Math.round((paidCopper / 100) * 100) / 100,
    shortfallPo: Math.round(((neededCopper - paidCopper) / 100) * 100) / 100,
    neededPo: Math.round((neededCopper / 100) * 100) / 100,
    sufficient: paidCopper >= neededCopper
  };
}

export function formatPo(value: number): string {
  const safe = Number.isFinite(value) && value > 0 ? value : 0;
  return safe.toLocaleString("pt-BR", { minimumFractionDigits: safe > 0 && safe < 10 ? 2 : 0, maximumFractionDigits: 2 });
}

/** Custo de um trecho da caravana (PO) = custo diário × dias de viagem do trecho. */
export function caravanLegCost(costPerDay: number, days: number): number {
  const daily = Number.isFinite(costPerDay) && costPerDay > 0 ? costPerDay : 0;
  const span = Number.isFinite(days) && days > 0 ? days : 0;
  if (!daily || !span) return 0;
  return Math.round(daily * span * 100) / 100;
}

/** Aplica o desconto automático no objeto da caravana, preservando o restante dos dados. */
export function payCaravanCost(data: CaravanData, costPo: number, now = Date.now()): { data: CaravanData; result: DeductResult } {
  const result = deductCoins(data.coins, costPo);
  return {
    data: { ...data, coins: result.coins, updatedAt: now },
    result
  };
}

/** Resumo legível das moedas guardadas (ex.: "2 PL · 15 PO · 0 PP · 4 PC"). */
export function formatCoins(coinsLike: unknown): string {
  const coins = normalizeCoins(coinsLike);
  return COIN_META.map(meta => `${coins[meta.key].toLocaleString("pt-BR")} ${meta.label}`).join(" · ");
}
