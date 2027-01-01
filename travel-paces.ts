/**
 * Ritmos de viagem (v0.20.0)
 * - Mantém os três ritmos base do livro (Lento 16, Normal 24, Forçado 32 km/dia).
 * - Permite ao Mestre cadastrar e editar ritmos personalizados para veículos
 *   (montarias, carroças, barcos…) e condições especiais (marcha sob chuva,
 *   neve, estrada pavimentada, grupo descansado…).
 * - Persistido na metadata da sala em `com.rosaalvesfabricio.cicatrizes/travel-paces`,
 *   sem alterar viagens antigas: viagens guardam o id do ritmo e um id ausente
 *   simplesmente recai em "normal" (24 km/dia) na leitura.
 */

export const PACES_KEY = "com.rosaalvesfabricio.cicatrizes/travel-paces";

export type PaceCategory = "vehicle" | "condition" | "general";

export interface PaceOption {
  id: string;
  name: string;
  kmPerDay: number;
  category: PaceCategory;
  description: string;
  builtin?: boolean;
}

export interface CustomPace {
  id: string;
  name: string;
  kmPerDay: number;
  category: PaceCategory;
  description: string;
}

export const BUILTIN_PACES: PaceOption[] = [
  { id: "slow", name: "Lento", kmPerDay: 16, category: "general", description: "Marcha lenta do grupo: 16 km por dia.", builtin: true },
  { id: "normal", name: "Normal", kmPerDay: 24, category: "general", description: "Marcha normal do grupo: 24 km por dia.", builtin: true },
  { id: "forced", name: "Forçado", kmPerDay: 32, category: "general", description: "Marcha forçada: 32 km por dia, com testes de fadiga.", builtin: true }
];

export const PACE_CATEGORY_LABEL: Record<PaceCategory, string> = {
  general: "Ritmo do grupo",
  vehicle: "Veículo / montaria",
  condition: "Condição especial"
};

export const PACE_CATEGORY_ORDER: PaceCategory[] = ["general", "vehicle", "condition"];

export function clampKmPerDay(value: unknown, fallback = 24): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.max(0.1, Math.min(9999, Math.round(parsed * 10) / 10));
}

function normalizeCategory(value: unknown): PaceCategory {
  return value === "vehicle" || value === "condition" || value === "general" ? value : "condition";
}

export function normalizeCustomPaces(raw: unknown): CustomPace[] {
  let list: unknown = raw;
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    list = (raw as { paces?: unknown }).paces;
  }
  if (!Array.isArray(list)) return [];
  const seenIds = new Set<string>();
  const seenNames = new Set<string>();
  const out: CustomPace[] = [];
  for (const entry of list) {
    if (!entry || typeof entry !== "object") continue;
    const value = entry as Partial<CustomPace>;
    const name = String(value.name ?? "").trim().slice(0, 60);
    if (!name) continue;
    const nameKey = name.toLocaleLowerCase("pt-BR");
    if (seenNames.has(nameKey)) continue;
    let id = typeof value.id === "string" && value.id.trim() ? value.id.trim().slice(0, 80) : `pace_${out.length + 1}`;
    if (!/^custom_/.test(id)) id = `custom_${id}`;
    while (seenIds.has(id)) id = `${id}_${out.length + 1}`;
    seenIds.add(id);
    seenNames.add(nameKey);
    out.push({
      id,
      name,
      kmPerDay: clampKmPerDay(value.kmPerDay, 24),
      category: normalizeCategory(value.category),
      description: String(value.description ?? "").trim().slice(0, 240)
    });
    if (out.length >= 60) break;
  }
  return out;
}

export function customPacesForStorage(list: CustomPace[]): CustomPace[] {
  return normalizeCustomPaces(list);
}

export function allPaceOptions(custom: CustomPace[] = []): PaceOption[] {
  const customOptions: PaceOption[] = normalizeCustomPaces(custom).map(entry => ({
    ...entry,
    builtin: false
  }));
  return [...BUILTIN_PACES.map(entry => ({ ...entry })), ...customOptions];
}

export function findPace(id: string | undefined | null, custom: CustomPace[] = []): PaceOption {
  const options = allPaceOptions(custom);
  const wanted = String(id || "").trim();
  return options.find(option => option.id === wanted) || options.find(option => option.id === "normal") || options[0];
}

export function normalizePaceId(raw: unknown, custom: CustomPace[] = []): string {
  const wanted = String(raw ?? "").trim();
  if (wanted && allPaceOptions(custom).some(option => option.id === wanted)) return wanted;
  return "normal";
}

export function paceKmPerDay(id: string | undefined | null, custom: CustomPace[] = []): number {
  return findPace(id, custom).kmPerDay;
}

export function paceLabel(id: string | undefined | null, custom: CustomPace[] = []): string {
  return findPace(id, custom).name;
}

export function newCustomPaceId(): string {
  const random = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);
  return `custom_${Date.now().toString(36)}_${random}`;
}

export function upsertCustomPace(list: CustomPace[], input: { id?: string; name: string; kmPerDay: number; category: PaceCategory; description?: string }): CustomPace[] {
  const name = String(input.name || "").trim().slice(0, 60);
  if (!name) return normalizeCustomPaces(list);
  const kmPerDay = clampKmPerDay(input.kmPerDay);
  const category = normalizeCategory(input.category);
  const description = String(input.description || "").trim().slice(0, 240);
  const current = normalizeCustomPaces(list);
  const existingIndex = input.id ? current.findIndex(entry => entry.id === input.id) : -1;
  const id = existingIndex >= 0 ? current[existingIndex].id : (input.id && /^custom_/.test(input.id) ? input.id : newCustomPaceId());
  const nextEntry: CustomPace = { id, name, kmPerDay, category, description };
  if (existingIndex >= 0) {
    const next = current.slice();
    next[existingIndex] = nextEntry;
    return normalizeCustomPaces(next);
  }
  return normalizeCustomPaces([...current, nextEntry]);
}
