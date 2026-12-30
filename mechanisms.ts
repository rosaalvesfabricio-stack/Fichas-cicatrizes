/** Dados e validações do editor de mecanismos/armadilhas vinculados a PROPs do Owlbear. */
export type MechanismAction = "none" | "show" | "hide" | "toggle";
export type MechanismActivation = "manual" | "automatic";
export type MechanismConfig = {
  schemaVersion: 1;
  id: string;
  name: string;
  description: string;
  kind: "door" | "chest" | "lever" | "pressure-plate" | "trap" | "switch" | "other";
  imageUrl: string;
  activation: MechanismActivation;
  triggerRadius: number;
  testSkill: string;
  testTarget: number;
  successText: string;
  failureText: string;
  successAction: MechanismAction;
  failureAction: MechanismAction;
  targetPropIds: string[];\n  insideTokenIds: string[];
  secret: boolean;
  reusable: boolean;
  active: boolean;
  uses: number;
  createdAt: number;
  updatedAt: number;
};

export function normalizeMechanism(value: unknown): MechanismConfig | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<MechanismConfig>;
  if (raw.schemaVersion !== 1 || typeof raw.id !== "string" || !raw.id) return null;
  const actions: MechanismAction[] = ["none","show","hide","toggle"];
  const kinds: MechanismConfig["kind"][] = ["door","chest","lever","pressure-plate","trap","switch","other"];
  return {
    schemaVersion: 1,
    id: raw.id,
    name: String(raw.name || "Mecanismo").slice(0,100),
    description: String(raw.description || "").slice(0,1200),
    kind: kinds.includes(raw.kind as MechanismConfig["kind"]) ? raw.kind as MechanismConfig["kind"] : "other",
    imageUrl: String(raw.imageUrl || "").slice(0,2000),
    activation: raw.activation === "automatic" ? "automatic" : "manual",
    triggerRadius: Math.max(0, Math.min(1000, Number(raw.triggerRadius) || 0)),
    testSkill: String(raw.testSkill || "").slice(0,80),
    testTarget: Math.max(0, Math.min(100, Math.floor(Number(raw.testTarget) || 0))),
    successText: String(raw.successText || "").slice(0,500),
    failureText: String(raw.failureText || "").slice(0,500),
    successAction: actions.includes(raw.successAction as MechanismAction) ? raw.successAction as MechanismAction : "none",
    failureAction: actions.includes(raw.failureAction as MechanismAction) ? raw.failureAction as MechanismAction : "none",
    targetPropIds: Array.isArray(raw.targetPropIds) ? [...new Set(raw.targetPropIds.filter((id): id is string => typeof id === "string"))].slice(0,50) : [],\n    insideTokenIds: Array.isArray(raw.insideTokenIds) ? [...new Set(raw.insideTokenIds.filter((id): id is string => typeof id === "string"))].slice(0,200) : [],
    secret: Boolean(raw.secret),
    reusable: raw.reusable !== false,
    active: raw.active !== false,
    uses: Math.max(0, Math.floor(Number(raw.uses) || 0)),
    createdAt: Math.max(0, Number(raw.createdAt) || Date.now()),
    updatedAt: Math.max(0, Number(raw.updatedAt) || Date.now())
  };
}

export function rollMechanismTest(target: number, roll: number): { success: boolean; target: number; roll: number } {
  const safeTarget = Math.max(0, Math.min(100, Math.floor(Number(target) || 0)));
  const safeRoll = Math.max(1, Math.min(100, Math.floor(Number(roll) || 1)));
  return { success: safeTarget > 0 && safeRoll <= safeTarget, target: safeTarget, roll: safeRoll };
}
