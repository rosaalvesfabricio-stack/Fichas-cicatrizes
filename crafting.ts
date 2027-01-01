/**
 * Fabricação, desmanche e criação de fórmulas arcanas (v0.23.0).
 *
 * Regras puras (sem SDK) para serem reutilizadas pela ficha e testadas
 * isoladamente:
 * - Cada teste de Ofício representa 1 dia de trabalho no projeto.
 * - O sucesso (d100 ≤ Ofício) avança 1 dia + margem de sucesso; a margem é
 *   maior quanto menor a rolagem (Ótimo e Crítico concedem bônus adicionais).
 * - A falha consome o dia sem acelerar o projeto.
 * - Projetos arcanos geram uma fórmula arcana (MagicEntry) ao concluir.
 */

import type { CraftingProject, CraftingProjectKind, MagicEntry } from "./character";

export type CraftOutcome = "CRÍTICO" | "ÓTIMO" | "SUCESSO" | "FALHA" | "ERRO CRÍTICO";

export interface CraftTestResult {
  roll: number;
  target: number;
  outcome: CraftOutcome;
  success: boolean;
  /** Margem de sucesso em dias adicionais (0 em falhas). */
  margin: number;
  /** Dias de trabalho efetivamente avançados neste teste. */
  daysAdvanced: number;
}

export interface AdvanceProjectResult {
  project: CraftingProject;
  test: CraftTestResult;
  completedNow: boolean;
}

export const CRAFTING_PROJECT_KINDS: Array<{ id: CraftingProjectKind; label: string }> = [
  { id: "arma", label: "Arma" },
  { id: "pocao", label: "Poção / Alquimia" },
  { id: "melhoria", label: "Melhoria de Item" },
  { id: "arcana", label: "Fórmula Arcana" }
];

export function craftingProjectKindLabel(kind: CraftingProjectKind | string): string {
  return CRAFTING_PROJECT_KINDS.find(entry => entry.id === kind)?.label || String(kind || "Projeto");
}

export function clampPercent(value: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(100, Math.round(n)));
}

export function normalizeD100(roll: number): number {
  const n = Math.floor(Number(roll) || 0);
  return Math.max(1, Math.min(100, n));
}

/** Resultado de um teste de Ofício em d100 (rolagens baixas são melhores). */
export function craftTestOutcome(roll: number, target: number): CraftOutcome {
  const r = normalizeD100(roll);
  const t = clampPercent(target);
  if (r <= 5) return "CRÍTICO";
  if (r >= 95) return "ERRO CRÍTICO";
  if (r <= Math.floor(t / 2)) return "ÓTIMO";
  if (r <= t) return "SUCESSO";
  return "FALHA";
}

export function evaluateCraftTest(roll: number, target: number): CraftTestResult {
  const r = normalizeD100(roll);
  const t = clampPercent(target);
  const outcome = craftTestOutcome(r, t);
  const success = outcome === "CRÍTICO" || outcome === "ÓTIMO" || outcome === "SUCESSO";
  if (!success) return { roll: r, target: t, outcome, success: false, margin: 0, daysAdvanced: 1 };
  const baseMargin = Math.max(0, Math.floor((t - r) / 10));
  const bonus = outcome === "CRÍTICO" || outcome === "ÓTIMO" ? 1 : 0;
  // Sucesso garante ao menos 1 dia extra de progresso além do dia trabalhado.
  const margin = Math.max(1, baseMargin + bonus);
  return { roll: r, target: t, outcome, success: true, margin, daysAdvanced: 1 + margin };
}

export function createCraftingProject(input: Partial<CraftingProject> = {}): CraftingProject {
  const now = Date.now();
  const days = Math.max(1, Math.min(365, Math.round(Number(input.daysRequired) || 1)));
  const kind: CraftingProjectKind = input.kind === "pocao" || input.kind === "melhoria" || input.kind === "arcana" ? input.kind : "arma";
  return {
    id: String(input.id || `craft_${now}_${Math.random().toString(36).slice(2, 7)}`),
    name: String(input.name || "Novo projeto").trim().slice(0, 80) || "Novo projeto",
    kind,
    materialsCostPo: Math.max(0, Number(input.materialsCostPo) || 0),
    daysRequired: days,
    daysWorked: Math.max(0, Math.min(days, Math.floor(Number(input.daysWorked) || 0))),
    craftName: String(input.craftName || "Ofício").trim().slice(0, 60) || "Ofício",
    difficulty: clampPercent(Number(input.difficulty) || 50),
    marginTotal: Math.max(0, Number(input.marginTotal) || 0),
    effect: String(input.effect || ""),
    formulaCost: input.formulaCost === undefined ? undefined : Math.max(0, Math.floor(Number(input.formulaCost) || 0)),
    formulaEffect: input.formulaEffect === undefined ? undefined : String(input.formulaEffect || ""),
    status: input.status === "concluído" ? "concluído" : (Number(input.daysWorked) || 0) >= days ? "concluído" : "em andamento",
    resultItemId: input.resultItemId,
    resultMagicId: input.resultMagicId,
    createdAt: Number(input.createdAt) || now,
    updatedAt: Number(input.updatedAt) || now
  };
}

/** Aplica um teste de Ofício ao projeto, avançando os dias e concluindo quando atingir o prazo. */
export function advanceCraftingProject(project: CraftingProject, roll: number, target: number): AdvanceProjectResult {
  const normalized = createCraftingProject(project);
  if (normalized.status === "concluído") {
    return { project: normalized, test: evaluateCraftTest(roll, target), completedNow: false };
  }
  const test = evaluateCraftTest(roll, target);
  const next: CraftingProject = {
    ...normalized,
    daysWorked: Math.min(normalized.daysRequired, normalized.daysWorked + test.daysAdvanced),
    marginTotal: normalized.marginTotal + test.margin,
    updatedAt: Date.now()
  };
  const completedNow = next.daysWorked >= next.daysRequired;
  next.status = completedNow ? "concluído" : "em andamento";
  return { project: next, test, completedNow };
}

export interface DisassemblyResult {
  valuePo: number;
  recoveryRate: number;
  recoveredPo: number;
}

/** Percentual de materiais recuperados ao desmanchar um item. */
export function disassemblyRecoveryRate(itemType: string): number {
  switch (itemType) {
    case "Arma": return 0.5;
    case "Armadura": return 0.4;
    case "Escudo": return 0.4;
    case "Geral": return 0.3;
    default: return 0.2;
  }
}

export function estimateItemValuePo(item: { craftValuePo?: number; itemType?: string; weight?: string; qty?: number } | undefined | null): number {
  if (!item) return 0;
  if (Number(item.craftValuePo) > 0) return Math.round(Number(item.craftValuePo));
  const weight = parseFloat(String(item.weight || "").replace(",", "."));
  const qty = Math.max(1, Number(item.qty) || 1);
  if (Number.isFinite(weight) && weight > 0) return Math.round(weight * 8 * qty);
  return 0;
}

export function estimateDisassembly(item: { craftValuePo?: number; itemType?: string; weight?: string; qty?: number } | undefined | null, valueOverridePo?: number): DisassemblyResult {
  const rate = disassemblyRecoveryRate(String(item?.itemType || ""));
  const base = Number(valueOverridePo) > 0 ? Math.round(Number(valueOverridePo)) : estimateItemValuePo(item);
  return { valuePo: base, recoveryRate: rate, recoveredPo: Math.max(0, Math.round(base * rate)) };
}

/** Converte um projeto arcano concluído em uma fórmula arcana da ficha. */
export function arcaneMagicFromProject(project: CraftingProject): MagicEntry {
  const base = createCraftingProject(project);
  const name = base.name.replace(/^f[oó]rmula arcana[:\s-]*/i, "").trim() || "Fórmula Arcana";
  return {
    id: `mg_craft_${base.id}`,
    name,
    type: "Arcana",
    cost: String(Math.max(0, Number(base.formulaCost) || 0)),
    effect: base.formulaEffect?.trim() || base.effect || "Fórmula desenvolvida por fabricação arcana.",
    notes: `Criada pelo projeto de fabricação "${base.name}" (${base.marginTotal} de margem acumulada).`,
    prepared: false
  } as MagicEntry;
}

/** Custo sugerido de materiais (PO) por tipo de projeto; usado apenas como valor inicial na interface. */
export function suggestedMaterialsCost(kind: CraftingProjectKind): number {
  switch (kind) {
    case "arma": return 40;
    case "pocao": return 15;
    case "melhoria": return 30;
    case "arcana": return 50;
  }
}

export function suggestedDaysRequired(kind: CraftingProjectKind): number {
  switch (kind) {
    case "arma": return 5;
    case "pocao": return 2;
    case "melhoria": return 3;
    case "arcana": return 7;
  }
}
