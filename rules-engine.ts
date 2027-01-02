/**
 * Regras oficiais de Cicatrizes v0.9 — camada pura, sem dependência de UI/Owlbear.
 * Os efeitos são descritos sem alterar atributos-base da ficha.
 */
export type ScarDamageKind = "ferimento" | "desmembramento" | "indefinido";
export type ScarTriggerInput = {
  damageAfterReduction: number;
  maxHp: number;
  failedTriggerTest?: boolean;
  alreadyTriggeredThisSceneOrCombat?: boolean;
};
export type ScarTriggerResult = {
  triggered: boolean;
  threshold: number;
  reason: "damage" | "failed-test" | "already-triggered" | "none";
};

export function evaluateScarTrigger(input: ScarTriggerInput): ScarTriggerResult {
  const maxHp = Math.max(0, Math.floor(Number(input.maxHp) || 0));
  const damage = Math.max(0, Number(input.damageAfterReduction) || 0);
  const threshold = Math.ceil(maxHp * 2 / 3);
  if (input.alreadyTriggeredThisSceneOrCombat) {
    return { triggered: false, threshold, reason: "already-triggered" };
  }
  if (input.failedTriggerTest) {
    return { triggered: true, threshold, reason: "failed-test" };
  }
  if (maxHp > 0 && damage >= threshold) {
    return { triggered: true, threshold, reason: "damage" };
  }
  return { triggered: false, threshold, reason: "none" };
}

export type OfficialConditionStage = {
  level: number;
  effects: string[];
  actionRestrictions?: Array<"no-reaction" | "no-quick-action" | "no-standard-action" | "no-actions" | "no-run" | "no-charge" | "no-multiattack">;
  disadvantage?: string[];
  advantageAgainst?: string[];
  notes?: string[];
};
export type OfficialConditionDefinition = {
  id: string;
  name: string;
  emoji: string;
  maxLevel: number;
  stages: OfficialConditionStage[];
  durationDefault: "turn" | "manual";
};

const stage = (level: number, effects: string[], extra: Partial<OfficialConditionStage> = {}): OfficialConditionStage =>
  ({ level, effects, ...extra });

/** Transcrição operacional das condições descritas no Manual v0.9. */
export const OFFICIAL_CONDITIONS: OfficialConditionDefinition[] = [
  { id:"amedrontado", name:"Amedrontado", emoji:"😱", maxLevel:3, durationDefault:"turn", stages:[
    stage(1,["Não pode usar Reações contra a fonte do medo.","Não pode se aproximar da fonte."]),
    stage(2,["Desvantagem em ataques, perícias e testes mentais enquanto perceber a fonte."],{disadvantage:["ataques","perícias","testes mentais"]}),
    stage(3,["Não se aproxima nem ataca a fonte; deve se afastar, buscar cobertura ou fugir."])
  ]},
  { id:"cego", name:"Cego", emoji:"🙈", maxLevel:2, durationDefault:"turn", stages:[
    stage(1,["Desvantagem em ataques, Percepção visual, mira, leitura fina, detalhes e distância."],{disadvantage:["ataques","percepção visual","mira","leitura fina"]}),
    stage(2,["Cegueira total; falha em testes que dependam apenas da visão; não pode mirar; inimigos ficam ocultos; ataques contra a criatura têm vantagem."],{advantageAgainst:["ataques contra a criatura"]})
  ]},
  { id:"surdo", name:"Surdo", emoji:"🙉", maxLevel:2, durationDefault:"turn", stages:[
    stage(1,["Desvantagem em Percepção auditiva, iniciativa por alerta sonoro e percepção de aproximações, vozes e ordens."],{disadvantage:["percepção auditiva","iniciativa por alerta sonoro"]}),
    stage(2,["Surdez total; falha em testes que dependam apenas da audição; não compreende fala, ordens, cantos, preces ou conjurações verbais quando dependem do som."])
  ]},
  { id:"enfraquecido", name:"Enfraquecido", emoji:"😫", maxLevel:3, durationDefault:"turn", stages:[
    stage(1,["Desvantagem em Força, Atletismo e manobras físicas."],{disadvantage:["Força","Atletismo","manobras físicas"]}),
    stage(2,["Mais desvantagem em ataques corpo a corpo por Força; não pode usar armas Enormes sem penalidade adicional."],{disadvantage:["ataques corpo a corpo por Força"]}),
    stage(3,["Não corre, investe, arrasta criatura de porte igual ou maior nem realiza feitos de força."])
  ]},
  { id:"drenado", name:"Drenado", emoji:"🕯️", maxLevel:3, durationDefault:"turn", stages:[
    stage(1,["Não recupera PV naturalmente."]),
    stage(2,["Cura recebida é reduzida à metade."]),
    stage(3,["Não recupera PV por meios mundanos; apenas magia, ritual, milagre ou equivalente."])
  ]},
  { id:"lento", name:"Lento", emoji:"🐌", maxLevel:2, durationDefault:"turn", stages:[
    stage(1,["Perde a Ação Rápida."],{actionRestrictions:["no-quick-action"]}),
    stage(2,["Perde a Ação Rápida; não pode correr, investir, realizar vários ataques ou levantar do chão no mesmo turno em que realiza Ação Padrão."],{actionRestrictions:["no-quick-action","no-run","no-charge","no-multiattack"]})
  ]},
  { id:"atordoado", name:"Atordoado", emoji:"😵‍💫", maxLevel:3, durationDefault:"turn", stages:[
    stage(1,["Perde a Reação até o início do próximo turno."],{actionRestrictions:["no-reaction"]}),
    stage(2,["Perde a Reação e a Ação Rápida."],{actionRestrictions:["no-reaction","no-quick-action"]}),
    stage(3,["Incapaz de agir até o início do próximo turno; ainda pode cambalear, largar itens ou cair."],{actionRestrictions:["no-actions"]})
  ]},
  { id:"exaustao", name:"Exaustão", emoji:"🥀", maxLevel:6, durationDefault:"turn", stages:[
    stage(1,["Desvantagem em testes físicos prolongados."],{disadvantage:["testes físicos prolongados"]}),
    stage(2,["TM pela metade."]),
    stage(3,["Desvantagem em ataques, Esquiva e testes físicos."],{disadvantage:["ataques","Esquiva","testes físicos"]}),
    stage(4,["Não corre, investe ou realiza vários ataques."],{actionRestrictions:["no-run","no-charge","no-multiattack"]}),
    stage(5,["TM 0; só pode rastejar ou ser carregado."]),
    stage(6,["Morre."])
  ]},
  { id:"agarrado", name:"Agarrado", emoji:"🤜", maxLevel:1, durationDefault:"manual", stages:[
    stage(1,["TM 0; não recebe bônus de aumento de deslocamento; pode escapar com teste oposto ou ação definida pela origem."])
  ]},
  { id:"restrito", name:"Restrito", emoji:"⛓️", maxLevel:1, durationDefault:"manual", stages:[
    stage(1,["TM 0; desvantagem em ataques; ataques contra a criatura têm vantagem; não usa ações com grande movimento salvo indicação do efeito."],{disadvantage:["ataques"],advantageAgainst:["ataques contra a criatura"]})
  ]},
  { id:"incapacitado", name:"Incapacitado", emoji:"💫", maxLevel:1, durationDefault:"manual", stages:[
    stage(1,["Não usa Ação Padrão, Ação Rápida ou Reação; ainda pode cair, largar itens, sofrer deslocamento forçado ou ser movido."],{actionRestrictions:["no-standard-action","no-quick-action","no-reaction"]})
  ]},
  { id:"morrendo", name:"Morrendo", emoji:"🩸", maxLevel:1, durationDefault:"manual", stages:[
    stage(1,["PV em 0 ou abaixo: a criatura está caída e incapacitada, não pode agir nem se mover enquanto não for estabilizada ou curada."])
  ]},
  { id:"morto", name:"Morto", emoji:"💀", maxLevel:1, durationDefault:"manual", stages:[
    stage(1,["PV no limiar de morte ou abaixo: o personagem está morto."])
  ]}
];

/** Condições automáticas de vida (aplicadas/removidas pelo sistema conforme os PV). */
export const AUTO_LIFE_CONDITION_IDS = ["morrendo", "morto"] as const;

/** Verdadeiro quando a condição impede deslocamento (TM 0), como Agarrado e Restrito. */
export function conditionImmobilizes(condition: AppliedCondition): boolean {
  const effects = getConditionEffects(condition)?.effects || [];
  if (effects.some(effect => /TM\s*0/i.test(effect))) return true;
  return condition.definitionId === "agarrado" || condition.definitionId === "restrito";
}

export type AppliedCondition = {
  id: string;
  definitionId: string | "custom";
  name: string;
  emoji: string;
  level: number;
  remainingTurns: number | null;
  createdAt: number;
  source?: string;
  customEffects?: string[];
};

export function normalizeAppliedConditions(raw: unknown): AppliedCondition[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((value): value is Record<string, unknown> => Boolean(value && typeof value === "object"))
    .map(value => {
      const definition = OFFICIAL_CONDITIONS.find(item => item.id === String(value.definitionId || value.id || ""));
      const maxLevel = definition?.maxLevel || 1;
      const remaining = value.remainingTurns === null ? null : Math.max(1, Math.floor(Number(value.remainingTurns) || 1));
      return {
        id: String(value.id || ""),
        definitionId: definition?.id || (value.definitionId === "custom" ? "custom" : "custom"),
        name: String(value.name || definition?.name || "Condição"),
        emoji: String(value.emoji || definition?.emoji || "✦"),
        level: Math.max(1, Math.min(maxLevel, Math.floor(Number(value.level) || 1))),
        remainingTurns: remaining,
        createdAt: Math.max(0, Number(value.createdAt) || Date.now()),
        ...(typeof value.source === "string" ? { source: value.source } : {}),
        ...(Array.isArray(value.customEffects) ? { customEffects: value.customEffects.filter(x => typeof x === "string").map(String) } : {})
      };
    }).filter(condition => condition.id.length > 0);
}

/** Consolida níveis repetidos: a mesma condição usa o nível mais alto, nunca soma efeitos em paralelo. */
export function consolidateConditions(conditions: AppliedCondition[]): AppliedCondition[] {
  const byDefinition = new Map<string, AppliedCondition>();
  for (const condition of conditions) {
    const key = condition.definitionId === "custom" ? "custom:" + condition.id : condition.definitionId;
    const previous = byDefinition.get(key);
    if (!previous) byDefinition.set(key, { ...condition });
    else {
      const definition = OFFICIAL_CONDITIONS.find(item => item.id === previous.definitionId);
      // Reaplicar uma condição oficial eleva seu estágio, sem duplicar efeitos paralelos.
      previous.level = definition
        ? Math.min(definition.maxLevel, previous.level + Math.max(1, condition.level))
        : Math.max(previous.level, condition.level);
      if (previous.remainingTurns === null || condition.remainingTurns === null) previous.remainingTurns = null;
      else previous.remainingTurns = Math.max(previous.remainingTurns, condition.remainingTurns);
    }
  }
  return [...byDefinition.values()];
}

export function getConditionEffects(condition: AppliedCondition): OfficialConditionStage | null {
  const definition = OFFICIAL_CONDITIONS.find(item => item.id === condition.definitionId);
  if (!definition) return null;
  return definition.stages.find(item => item.level === condition.level) || definition.stages[definition.stages.length - 1] || null;
}

export type TraumaTreatment = {
  id: string;
  name: string;
  category: "hp" | "skill" | "movement" | "impossibility" | "other";
  daysRequired: number;
  daysElapsed: number;
  successes: number;
  active: boolean;
  notes?: string;
};

/** Prazos transcritos da tabela Cura com o Tempo; não presume CD nem sucesso automático. */
export const TRAUMA_TREATMENT_DAYS = {
  hp: 4,
  skill: 4,
  movement: 7,
  impossibility: 10
} as const;

export function advanceTraumaTreatment(treatment: TraumaTreatment, days: number): TraumaTreatment {
  return { ...treatment, daysElapsed: Math.max(0, treatment.daysElapsed + Math.max(0, Math.floor(days))) };
}
