import type {
  AttributeKey,
  MinionActionEntry,
  MinionAttributeBounds,
  MinionEntry,
  MinionSkillEntry,
  MinionTraitEntry
} from "./character";

/**
 * Assistente de Minions e Invocações — regras de CCD do Manual (v0.9) /
 * Cofre (O Mago — Invocações e Controle). Calcula CCD por runas, tempo de
 * conjuração e sigilos; faixas de atributos/perícias/dano/traços/ações;
 * combina Tamanho e Material; distribui atributos dentro das faixas e
 * permite montar traços, perícias e ações prontas para a aba Combate.
 */

const MINION_STEPS = [
  { id: "identity", title: "Identidade da Criação", short: "Identidade" },
  { id: "ccd", title: "CCD — Runas, Tempo e Sigilos", short: "CCD" },
  { id: "form", title: "Tamanho e Material", short: "Forma" },
  { id: "attributes", title: "Atributos", short: "Atributos" },
  { id: "traits", title: "Traços", short: "Traços" },
  { id: "actions", title: "Perícias e Ações", short: "Ações" },
  { id: "review", title: "Revisão da Criação", short: "Revisão" }
] as const;
const LAST_MINION_STEP = MINION_STEPS.length - 1;

type RuneKey = "moldar" | "mover" | "aumentar" | "diminuir";
const RUNE_KEYS: RuneKey[] = ["moldar", "mover", "aumentar", "diminuir"];
const RUNE_LABELS: Record<RuneKey, string> = { moldar: "Moldar", mover: "Mover", aumentar: "Aumentar", diminuir: "Diminuir" };

const RUNE_CCD = [0, 2, 5, 10, 20, 40, 80];
interface TimeTierDef { id: string; label: string; ccd: number; reduction: number; human: string; }
const TIME_TIERS: TimeTierDef[] = [
  { id: "5s", label: "5 segundos", ccd: 2, reduction: 0, human: "sem tempo adicional" },
  { id: "1min", label: "1 minuto", ccd: 6, reduction: 20, human: "1 minuto" },
  { id: "10min", label: "10 minutos", ccd: 13, reduction: 50, human: "10 minutos" },
  { id: "1h", label: "1 hora", ccd: 24, reduction: 80, human: "1 hora" },
  { id: "1day", label: "1 dia", ccd: 40, reduction: 120, human: "1 dia" },
  { id: "1week", label: "1 semana", ccd: 62, reduction: 200, human: "1 semana" }
];
const SIGIL_CCD = [0, 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78, 80, 80, 80, 80, 80, 80];

interface CcdBand {
  max: number;
  attr: number;
  skill: number;
  damage: string;
  traits: number;
  actions: number;
}
const CCD_BANDS: CcdBand[] = [
  { max: 4, attr: 10, skill: 20, damage: "1d4", traits: 1, actions: 1 },
  { max: 8, attr: 20, skill: 40, damage: "1d4", traits: 1, actions: 1 },
  { max: 12, attr: 30, skill: 60, damage: "1d4", traits: 2, actions: 1 },
  { max: 18, attr: 40, skill: 80, damage: "1d6", traits: 2, actions: 1 },
  { max: 24, attr: 50, skill: 100, damage: "1d8", traits: 2, actions: 1 },
  { max: 30, attr: 60, skill: 120, damage: "2d4", traits: 3, actions: 2 },
  { max: 36, attr: 70, skill: 140, damage: "2d6", traits: 3, actions: 2 },
  { max: 44, attr: 80, skill: 160, damage: "3d4", traits: 3, actions: 2 },
  { max: 50, attr: 90, skill: 180, damage: "3d6", traits: 4, actions: 2 },
  { max: 58, attr: 100, skill: 200, damage: "4d4", traits: 4, actions: 2 },
  { max: 66, attr: 110, skill: 220, damage: "4d6", traits: 4, actions: 2 },
  { max: 76, attr: 120, skill: 240, damage: "5d4", traits: 5, actions: 3 },
  { max: 84, attr: 135, skill: 260, damage: "5d6", traits: 5, actions: 3 },
  { max: 94, attr: 150, skill: 280, damage: "6d4", traits: 5, actions: 3 },
  { max: 104, attr: 165, skill: 300, damage: "6d6", traits: 6, actions: 3 },
  { max: 116, attr: 180, skill: 320, damage: "8d4", traits: 6, actions: 3 },
  { max: 126, attr: 200, skill: 340, damage: "8d6", traits: 6, actions: 4 },
  { max: 140, attr: 220, skill: 360, damage: "10d4", traits: 7, actions: 4 },
  { max: 150, attr: 240, skill: 380, damage: "10d6", traits: 7, actions: 4 },
  { max: Infinity, attr: 260, skill: 420, damage: "12d6", traits: 8, actions: 5 }
];
function bandIndexForCcd(ccd: number): number {
  const value = Math.max(0, Math.floor(Number(ccd) || 0));
  const index = CCD_BANDS.findIndex(band => value <= band.max);
  return index >= 0 ? index : CCD_BANDS.length - 1;
}
function bandLabelForIndex(index: number): string {
  const band = CCD_BANDS[index];
  const previousMax = index === 0 ? 0 : CCD_BANDS[index - 1].max;
  if (!band) return "CCD 151+";
  if (!Number.isFinite(band.max)) return `CCD ${previousMax + 1}+`;
  if (band.max === 4) return "CCD 1–4";
  return `CCD ${previousMax + 1}–${band.max}`;
}
function shiftedBandIndex(baseIndex: number, shift: number): number {
  return Math.max(0, Math.min(CCD_BANDS.length - 1, baseIndex + shift));
}

type PhysicalKey = "FOR" | "DES" | "CON" | "TAM";
type MentalKey = "INT" | "EDU" | "CAR";
const PHYSICAL_KEYS: PhysicalKey[] = ["FOR", "DES", "CON", "TAM"];
const MENTAL_KEYS: MentalKey[] = ["INT", "EDU", "CAR"];
const ATTRIBUTE_LABELS: Record<AttributeKey, string> = {
  FOR: "Força", DES: "Destreza", CON: "Constituição", INT: "Inteligência",
  EDU: "Educação", CAR: "Carisma", FE: "Fé", TAM: "Tamanho"
};
type Range = [number, number];
interface FormRange { FOR: Range; DES: Range; CON: Range; TAM: Range; }
interface SizeDef { name: string; example: string; ranges: FormRange; }
const SIZES: SizeDef[] = [
  { name: "Minúsculo", example: "Do tamanho de um rato.", ranges: { FOR: [5, 25], DES: [20, 70], CON: [0, 0], TAM: [5, 15] } },
  { name: "Pequeno", example: "Gatos, corvos, pequenas estátuas animadas.", ranges: { FOR: [10, 40], DES: [25, 75], CON: [0, 0], TAM: [15, 35] } },
  { name: "Médio", example: "Humanoides comuns, golems do tamanho de pessoas.", ranges: { FOR: [20, 70], DES: [20, 70], CON: [0, 0], TAM: [35, 45] } },
  { name: "Grande", example: "Criaturas do porte de trolls, colossos menores.", ranges: { FOR: [35, 85], DES: [10, 60], CON: [0, 0], TAM: [45, 55] } },
  { name: "Imenso", example: "Golem de torre, colosso de pedra, elemental gigante.", ranges: { FOR: [50, 95], DES: [5, 55], CON: [0, 0], TAM: [65, 75] } }
];
interface MaterialDef { id: string; label: string; group: string; examples: string; ranges: FormRange; }
const MATERIALS: MaterialDef[] = [
  { id: "org1", label: "Orgânico 1", group: "Orgânico", examples: "Carne podre, madeira seca, plantas simples.", ranges: { FOR: [5, 40], DES: [25, 80], CON: [5, 45], TAM: [0, 0] } },
  { id: "org2", label: "Orgânico 2", group: "Orgânico", examples: "Carne viva, madeira boa, couro, ossos.", ranges: { FOR: [15, 60], DES: [20, 75], CON: [20, 70], TAM: [0, 0] } },
  { id: "org3", label: "Orgânico 3", group: "Orgânico", examples: "Carne monstruosa, madeira viva, quitina.", ranges: { FOR: [25, 80], DES: [15, 70], CON: [35, 90], TAM: [0, 0] } },
  { id: "min1", label: "Mineral 1", group: "Mineral", examples: "Pedra comum, argila, barro, plástico duro.", ranges: { FOR: [20, 70], DES: [10, 60], CON: [30, 85], TAM: [0, 0] } },
  { id: "min2", label: "Mineral 2", group: "Mineral", examples: "Rocha densa, mármore, metal simples.", ranges: { FOR: [30, 85], DES: [10, 60], CON: [40, 95], TAM: [0, 0] } },
  { id: "min3", label: "Mineral 3", group: "Mineral", examples: "Metal pesado, rocha encantada, cristal duro.", ranges: { FOR: [40, 95], DES: [5, 55], CON: [50, 100], TAM: [0, 0] } },
  { id: "ele1", label: "Elemental 1", group: "Elemental", examples: "Fumaça, névoa, água, areia solta.", ranges: { FOR: [5, 50], DES: [30, 90], CON: [5, 55], TAM: [0, 0] } },
  { id: "ele2", label: "Elemental 2", group: "Elemental", examples: "Chamas densas, vento cortante, lama viva.", ranges: { FOR: [15, 65], DES: [25, 85], CON: [20, 75], TAM: [0, 0] } },
  { id: "ele3", label: "Elemental 3", group: "Elemental", examples: "Núcleos elementais, trovão, magma denso.", ranges: { FOR: [25, 85], DES: [20, 80], CON: [35, 95], TAM: [0, 0] } }
];
export function getMaterialLabel(id: string): string {
  return MATERIALS.find(material => material.id === id)?.label || id || "Material";
}

interface TraitDef {
  name: string;
  req: string;
  effect: string;
  reqRunes?: Partial<Record<RuneKey, number>>;
  diffKind: "fixed" | "perRune" | "perSigil";
  diffValue: number;
  hpDelta?: number;
  rd?: number;
  initiative?: number;
}
const MINION_TRAITS: TraitDef[] = [
  { name: "Vigilante", req: "1 sigilo de ar que não some CCD", effect: "Recebe 30 em testes para perceber ameaças, emboscadas ou presenças ocultas.", diffKind: "fixed", diffValue: 0 },
  { name: "Resistente", req: "3 Moldar; +10 de dificuldade por runa", effect: "Recebe +10 de Vida máxima.", reqRunes: { moldar: 3 }, diffKind: "perRune", diffValue: 10, hpDelta: 10 },
  { name: "Pele Dura", req: "2 Moldar, 1 Aumentar; +10 de dificuldade", effect: "Recebe 1 ponto de redução de dano contra ataques físicos simples.", reqRunes: { moldar: 2, aumentar: 1 }, diffKind: "fixed", diffValue: 10, rd: 1 },
  { name: "Voar", req: "2 Mover; +10 de dificuldade por sigilo", effect: "Pode voar com deslocamento normal, mas não pode carregar peso excessivo.", reqRunes: { mover: 2 }, diffKind: "perSigil", diffValue: 10 },
  { name: "Explosivo", req: "2 Aumentar", effect: "Quando é destruída, causa dano igual à metade de seus pontos de vida máximos em área pequena ao redor (até 4,5 m).", reqRunes: { aumentar: 2 }, diffKind: "fixed", diffValue: 0 },
  { name: "Rápido", req: "2 Mover; +20 de dificuldade", effect: "Recebe +20 em Iniciativa.", reqRunes: { mover: 2 }, diffKind: "fixed", diffValue: 20, initiative: 20 },
  { name: "Fortificado", req: "4 Moldar; +20 de dificuldade por sigilo", effect: "Recebe +2 de RD contra dano físico.", reqRunes: { moldar: 4 }, diffKind: "perSigil", diffValue: 20, rd: 2 },
  { name: "Predador", req: "2 Aumentar, 1 Mover; +20 de dificuldade", effect: "Recebe +5 de dano no primeiro ataque contra alvos que ainda não agiram.", reqRunes: { aumentar: 2, mover: 1 }, diffKind: "fixed", diffValue: 20 },
  { name: "Guardião", req: "2 Moldar, 1 Diminuir; +20 de dificuldade", effect: "Recebe 15 em Defesa quando estiver protegendo um alvo designado.", reqRunes: { moldar: 2, diminuir: 1 }, diffKind: "fixed", diffValue: 20 },
  { name: "Esmagador", req: "3 Aumentar; +20 de dificuldade", effect: "Recebe +20 em testes para empurrar, derrubar ou quebrar objetos.", reqRunes: { aumentar: 3 }, diffKind: "fixed", diffValue: 20 },
  { name: "Sutil", req: "2 Diminuir; +20 de dificuldade", effect: "Recebe +20 em Furtividade e testes para passar despercebida.", reqRunes: { diminuir: 2 }, diffKind: "fixed", diffValue: 20 },
  { name: "Maldito", req: "1 Mover, 1 Moldar", effect: "Deixa uma sensação profana no ambiente.", reqRunes: { mover: 1, moldar: 1 }, diffKind: "fixed", diffValue: 0 },
  { name: "Devorador", req: "3 Aumentar, 2 Moldar; +20 de dificuldade por sigilo", effect: "Ao derrotar uma criatura menor, absorve parte da energia residual e recupera 5 de Vida, uma vez por cena.", reqRunes: { aumentar: 3, moldar: 2 }, diffKind: "perSigil", diffValue: 20 },
  { name: "Ágil", req: "1 Mover, 1 Diminuir", effect: "Recebe +20 em testes de acrobacia, esquiva e deslocamento fino.", reqRunes: { mover: 1, diminuir: 1 }, diffKind: "fixed", diffValue: 0 },
  { name: "Rastreador", req: "1 sigilo de ar, 1 Diminuir", effect: "Recebe +20 em testes para seguir alvos, perceber trilhas ou localizar presas.", reqRunes: { diminuir: 1 }, diffKind: "fixed", diffValue: 0 },
  { name: "Guardião do Vínculo", req: "2 Moldar", effect: "Se estiver protegendo seu conjurador, recebe +10 em Defesa e +10 em testes contra empurrões e derrubadas.", reqRunes: { moldar: 2 }, diffKind: "fixed", diffValue: 0 },
  { name: "Sangrento", req: "1 sigilo orgânico, 1 Aumentar", effect: "Ao causar dano, pode reduzir em 5 a dificuldade de seu próximo ataque na mesma cena.", reqRunes: { aumentar: 1 }, diffKind: "fixed", diffValue: 0 },
  { name: "Corrompido", req: "1 sigilo elemental sombrio ou pecado", effect: "Recebe +10 em Intimidação, mas sofre −10 em interações sociais não hostis.", diffKind: "fixed", diffValue: 0 },
  { name: "Consumidor", req: "3 Aumentar, 2 Moldar", effect: "Ao derrotar inimigos fracos, pode absorver restos e recuperar 10 de Vida, uma vez por cena.", reqRunes: { aumentar: 3, moldar: 2 }, diffKind: "fixed", diffValue: 0 },
  { name: "Carregador", req: "1 Mover, 2 Moldar", effect: "Pode transportar peso maior do que o normal para seu tamanho sem perder mobilidade.", reqRunes: { mover: 1, moldar: 2 }, diffKind: "fixed", diffValue: 0 },
  { name: "Pesado", req: "2 Aumentar, 1 Moldar", effect: "Recebe +20 em testes para resistir a empurrões, quedas e deslocamentos forçados.", reqRunes: { aumentar: 2, moldar: 1 }, diffKind: "fixed", diffValue: 0 },
  { name: "Mórbido", req: "1 sigilo orgânico, 1 Moldar", effect: "Aparência perturbadora: recebe +20 em Intimidação e pode causar mal-estar em criaturas sensíveis.", reqRunes: { moldar: 1 }, diffKind: "fixed", diffValue: 0 },
  { name: "Vinculado", req: "Nenhum", effect: "Recebe +10 em testes ofensivos quando estiver agindo em conjunto com o conjurador ou outra invocação do mesmo mestre.", diffKind: "fixed", diffValue: 0 },
  { name: "Escamado", req: "2 Moldar, 1 Aumentar", effect: "Recebe 1 de RD adicional contra ataques perfurantes ou cortantes.", reqRunes: { moldar: 2, aumentar: 1 }, diffKind: "fixed", diffValue: 0, rd: 1 },
  { name: "Rugidor", req: "1 sigilo de fogo ou ar", effect: "Pode emitir um grito ou rugido que impõe −10 em testes de concentração e furtividade a inimigos próximos.", diffKind: "fixed", diffValue: 0 },
  { name: "Instável", req: "Nenhum", effect: "Ganha uma vantagem em uma perícia à escolha do conjurador, mas perde 10 de Vida máxima, tendo no mínimo 1 de HP.", diffKind: "fixed", diffValue: 0, hpDelta: -10 }
];

interface AttackTypeDef { id: "melee" | "ranged" | "area" | "debuff"; label: string; shift: number; note: string; }
const ATTACK_TYPES: AttackTypeDef[] = [
  { id: "melee", label: "Corpo a corpo", shift: 0, note: "Usa a faixa de CCD normal." },
  { id: "ranged", label: "À distância", shift: -1, note: "Ataques à distância consideram o CCD uma faixa abaixo." },
  { id: "area", label: "Em área", shift: -2, note: "Ataques em área consideram o CCD duas faixas abaixo." },
  { id: "debuff", label: "Efeito negativo", shift: -1, note: "Ataques com efeitos negativos ao inimigo consideram o CCD uma faixa abaixo." }
];
function getAttackType(id: unknown): AttackTypeDef {
  return ATTACK_TYPES.find(entry => entry.id === id) || ATTACK_TYPES[0];
}

export interface MinionWizardInfo {
  arcaneSkillTotal: number;
  casterAttributes: Record<AttributeKey, number>;
  arcaneMagics: Array<{ id: string; name: string }>;
}
export interface MinionWizardOptions {
  getInfo: () => MinionWizardInfo;
  onCreate: (minion: MinionEntry) => void;
}

interface MinionWizardState {
  step: number;
  notice: string;
  editingId: string | null;
  createdAt: number;
  name: string;
  concept: string;
  kind: "Minion" | "Invocação";
  source: string;
  linkedMagicId: string;
  runes: Record<RuneKey, number>;
  timeTier: string;
  sigils: number;
  size: string;
  material: string;
  attributes: Record<AttributeKey, number>;
  traitNames: string[];
  sigilPenalty: number;
  skills: MinionSkillEntry[];
  actions: MinionActionEntry[];
  notes: string;
}

const escM = (value: unknown) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const clampInt = (value: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(value)));
const newId = (prefix: string) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

function emptyAttributes(): Record<AttributeKey, number> {
  return { FOR: 0, DES: 0, CON: 0, INT: 0, EDU: 0, CAR: 0, FE: 0, TAM: 0 };
}
function getSize(name: string): SizeDef {
  return SIZES.find(size => size.name === name) || SIZES[2];
}
function getMaterial(id: string): MaterialDef {
  return MATERIALS.find(material => material.id === id) || MATERIALS[0];
}
function computeBounds(sizeName: string, materialId: string): Record<PhysicalKey, MinionAttributeBounds> {
  const size = getSize(sizeName);
  const material = getMaterial(materialId);
  const out = {} as Record<PhysicalKey, MinionAttributeBounds>;
  for (const key of PHYSICAL_KEYS) {
    out[key] = { min: Math.max(size.ranges[key][0], material.ranges[key][0]), max: Math.max(size.ranges[key][1], material.ranges[key][1]) };
  }
  return out;
}
function getMentalMax(info: MinionWizardInfo): Record<MentalKey, number> {
  return {
    INT: Math.max(0, Math.floor(Number(info.casterAttributes.INT) || 0)),
    EDU: Math.max(0, Math.floor(Number(info.casterAttributes.EDU) || 0)),
    CAR: Math.max(0, Math.floor(Number(info.casterAttributes.CAR) || 0))
  };
}
function getTimeTier(id: string): TimeTierDef {
  return TIME_TIERS.find(entry => entry.id === id) || TIME_TIERS[0];
}
function totalRunes(runes: Record<RuneKey, number>): number {
  return RUNE_KEYS.reduce((sum, key) => sum + Math.max(0, Math.floor(Number(runes[key]) || 0)), 0);
}
function computeCcd(state: Pick<MinionWizardState, "runes" | "timeTier" | "sigils">) {
  const runeCount = totalRunes(state.runes);
  const runeCcd = RUNE_CCD[Math.min(6, runeCount)];
  const time = getTimeTier(state.timeTier);
  const sigilCount = Math.max(0, Math.min(18, Math.floor(Number(state.sigils) || 0)));
  const sigilCcd = SIGIL_CCD[Math.min(18, sigilCount)];
  const total = runeCcd + time.ccd + sigilCcd;
  const bandIndex = bandIndexForCcd(total);
  const band = CCD_BANDS[bandIndex];
  return {
    runeCount, runeCcd, time, timeCcd: time.ccd, sigilCount, sigilCcd, total, bandIndex, band,
    label: bandLabelForIndex(bandIndex),
    breakdown: `Runas ${runeCount} (${runeCcd}) + Tempo ${time.label} (${time.ccd}) + Sigilos ${sigilCount} (${sigilCcd}) = ${total}`
  };
}
function meetsRuneReq(trait: TraitDef, runes: Record<RuneKey, number>): boolean {
  if (!trait.reqRunes) return true;
  return RUNE_KEYS.every(key => (runes[key] || 0) >= (trait.reqRunes?.[key] || 0));
}
function traitDifficultyFor(trait: TraitDef, runeCount: number, sigils: number): number {
  if (trait.diffKind === "perRune") return trait.diffValue * runeCount;
  if (trait.diffKind === "perSigil") return trait.diffValue * sigils;
  return trait.diffValue;
}
function selectedTraits(state: MinionWizardState): TraitDef[] {
  return state.traitNames.map(name => MINION_TRAITS.find(trait => trait.name === name)).filter((trait): trait is TraitDef => Boolean(trait));
}
function traitsDifficulty(state: MinionWizardState): number {
  const ccd = computeCcd(state);
  return selectedTraits(state).reduce((sum, trait) => sum + traitDifficultyFor(trait, ccd.runeCount, ccd.sigilCount), 0);
}
function traitsHpDelta(state: MinionWizardState): number {
  return selectedTraits(state).reduce((sum, trait) => sum + (trait.hpDelta || 0), 0);
}
function traitsRd(state: MinionWizardState): number {
  return selectedTraits(state).reduce((sum, trait) => sum + (trait.rd || 0), 0);
}
function traitsInitiative(state: MinionWizardState): number {
  return selectedTraits(state).reduce((sum, trait) => sum + (trait.initiative || 0), 0);
}
function computeHp(attributes: Record<AttributeKey, number>, hpDelta: number): number {
  return Math.max(1, Math.round((Number(attributes.CON || 0) + Number(attributes.TAM || 0)) / 10) + hpDelta);
}
function spentAttributePoints(attributes: Record<AttributeKey, number>, bounds: Record<PhysicalKey, MinionAttributeBounds>): number {
  let spent = 0;
  for (const key of PHYSICAL_KEYS) spent += Math.max(0, Number(attributes[key] || 0) - bounds[key].min);
  for (const key of MENTAL_KEYS) spent += Math.max(0, Number(attributes[key] || 0));
  return spent;
}
function syncAttributesWithBounds(state: MinionWizardState, info: MinionWizardInfo) {
  const bounds = computeBounds(state.size, state.material);
  const mentalMax = getMentalMax(info);
  for (const key of PHYSICAL_KEYS) {
    const value = Math.floor(Number(state.attributes[key]) || 0);
    state.attributes[key] = Math.max(bounds[key].min, Math.min(bounds[key].max, value));
  }
  for (const key of MENTAL_KEYS) state.attributes[key] = Math.max(0, Math.min(mentalMax[key], Math.floor(Number(state.attributes[key]) || 0)));
  state.attributes.FE = 0;
}
function actionSuggestedDamage(ccdTotal: number, attackTypeId: string) {
  const baseIndex = bandIndexForCcd(ccdTotal);
  const type = getAttackType(attackTypeId);
  const index = shiftedBandIndex(baseIndex, type.shift);
  return { index, label: bandLabelForIndex(index), damage: CCD_BANDS[index].damage, type };
}
function buildInitialState(info: MinionWizardInfo): MinionWizardState {
  const state: MinionWizardState = {
    step: 0, notice: "", editingId: null, createdAt: Date.now(),
    name: "", concept: "", kind: "Minion", source: "", linkedMagicId: "",
    runes: { moldar: 1, mover: 0, aumentar: 0, diminuir: 0 },
    timeTier: "5s", sigils: 1,
    size: "Médio", material: "org1",
    attributes: emptyAttributes(), traitNames: [], sigilPenalty: 40,
    skills: [], actions: [], notes: ""
  };
  state.attributes = emptyAttributes();
  for (const key of PHYSICAL_KEYS) state.attributes[key] = computeBounds(state.size, state.material)[key].min;
  syncAttributesWithBounds(state, info);
  return state;
}
function buildStateFromMinion(minion: MinionEntry, info: MinionWizardInfo): MinionWizardState {
  const base = buildInitialState(info);
  const runes = { ...base.runes };
  for (const key of RUNE_KEYS) runes[key] = clampInt(Number(minion.runes?.[key]) || 0, 0, 6);
  const attributes = emptyAttributes();
  for (const key of Object.keys(attributes) as AttributeKey[]) attributes[key] = Math.max(0, Math.floor(Number(minion.attributes?.[key]) || 0));
  const state: MinionWizardState = {
    step: 0, notice: "", editingId: minion.id, createdAt: minion.createdAt || Date.now(),
    name: minion.name || "",
    concept: minion.concept || "",
    kind: minion.kind === "Invocação" ? "Invocação" : "Minion",
    source: minion.source || "",
    linkedMagicId: minion.linkedMagicId || "",
    runes,
    timeTier: getTimeTier(minion.timeTier).id,
    sigils: clampInt(Number(minion.sigils) || 0, 0, 18),
    size: getSize(minion.size).name,
    material: getMaterial(minion.material).id,
    attributes,
    traitNames: Array.isArray(minion.traits) ? minion.traits.map(trait => trait.name).filter(name => MINION_TRAITS.some(def => def.name === name)) : [],
    sigilPenalty: Math.max(0, Math.floor(Number(minion.sigilPenalty) || 0)),
    skills: Array.isArray(minion.skills) ? minion.skills.map(skill => ({ ...skill })) : [],
    actions: Array.isArray(minion.actions) ? minion.actions.map(action => ({ ...action })) : [],
    notes: minion.notes || ""
  };
  syncAttributesWithBounds(state, info);
  return state;
}

export function normalizeMinionEntry(raw: unknown): MinionEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Partial<MinionEntry>;
  if (typeof value.id !== "string" || !value.id) return null;
  const attributes = emptyAttributes();
  const sourceAttributes = (value.attributes || {}) as Partial<Record<AttributeKey, unknown>>;
  for (const key of Object.keys(attributes) as AttributeKey[]) attributes[key] = Math.max(0, Math.floor(Number(sourceAttributes[key]) || 0));
  attributes.FE = 0;
  const runes = { moldar: 0, mover: 0, aumentar: 0, diminuir: 0 };
  for (const key of RUNE_KEYS) runes[key] = clampInt(Number(value.runes?.[key]) || 0, 0, 6);
  const boundsRaw = value.attributeBounds as Partial<Record<PhysicalKey, Partial<MinionAttributeBounds>>> | undefined;
  const computedBounds = computeBounds(typeof value.size === "string" ? value.size : "Médio", typeof value.material === "string" ? value.material : "org1");
  const attributeBounds = {} as Record<PhysicalKey, MinionAttributeBounds>;
  for (const key of PHYSICAL_KEYS) {
    attributeBounds[key] = {
      min: Math.max(0, Math.floor(Number(boundsRaw?.[key]?.min ?? computedBounds[key].min))),
      max: Math.max(1, Math.floor(Number(boundsRaw?.[key]?.max ?? computedBounds[key].max)))
    };
  }
  const mentalRaw = value.mentalMax as Partial<Record<MentalKey, unknown>> | undefined;
  const mentalMax: Record<MentalKey, number> = { INT: Math.max(0, Math.floor(Number(mentalRaw?.INT) || 0)), EDU: Math.max(0, Math.floor(Number(mentalRaw?.EDU) || 0)), CAR: Math.max(0, Math.floor(Number(mentalRaw?.CAR) || 0)) };
  const timeTier = getTimeTier(typeof value.timeTier === "string" ? value.timeTier : "5s").id;
  const ccdInfo = computeCcd({ runes, timeTier, sigils: clampInt(Number(value.sigils) || 0, 0, 18) });
  return {
    id: value.id,
    name: String(value.name || "Minion sem nome").slice(0, 100),
    concept: String(value.concept || "").slice(0, 400),
    kind: value.kind === "Invocação" ? "Invocação" : "Minion",
    source: String(value.source || "").slice(0, 200),
    ...(typeof value.linkedMagicId === "string" && value.linkedMagicId ? { linkedMagicId: value.linkedMagicId } : {}),
    runes,
    runeCount: totalRunes(runes),
    timeTier,
    sigils: ccdInfo.sigilCount,
    ccd: ccdInfo.total,
    ccdBreakdown: String(value.ccdBreakdown || ccdInfo.breakdown).slice(0, 200),
    bandLabel: String(value.bandLabel || ccdInfo.label).slice(0, 30),
    bandIndex: Number.isFinite(Number(value.bandIndex)) ? clampInt(Number(value.bandIndex), 0, CCD_BANDS.length - 1) : ccdInfo.bandIndex,
    attrPoints: Math.max(0, Math.floor(Number(value.attrPoints ?? ccdInfo.band.attr) || 0)),
    skillPoints: Math.max(0, Math.floor(Number(value.skillPoints ?? ccdInfo.band.skill) || 0)),
    damageBand: String(value.damageBand || ccdInfo.band.damage).slice(0, 20),
    baseTraits: Math.max(0, Math.floor(Number(value.baseTraits ?? ccdInfo.band.traits) || 0)),
    maxActions: Math.max(1, Math.floor(Number(value.maxActions ?? ccdInfo.band.actions) || 1)),
    size: getSize(typeof value.size === "string" ? value.size : "Médio").name,
    material: getMaterial(typeof value.material === "string" ? value.material : "org1").id,
    attributes,
    attributeBounds,
    mentalMax,
    hpMax: Math.max(1, Math.floor(Number(value.hpMax) || 1)),
    rd: Math.max(0, Math.floor(Number(value.rd) || 0)),
    initiativeBonus: Math.max(0, Math.floor(Number(value.initiativeBonus) || 0)),
    traits: Array.isArray(value.traits) ? value.traits.flatMap(trait => {
      if (!trait || typeof trait !== "object") return [];
      const item = trait as Partial<MinionTraitEntry>;
      const name = String(item.name || "").trim();
      if (!name) return [];
      return [{ name: name.slice(0, 60), difficulty: Math.max(0, Math.floor(Number(item.difficulty) || 0)), notes: String(item.notes || "").slice(0, 400) }];
    }) : [],
    difficultyNotes: String(value.difficultyNotes || "").slice(0, 1200),
    sigilPenalty: Math.max(0, Math.floor(Number(value.sigilPenalty) || 0)),
    skills: Array.isArray(value.skills) ? value.skills.flatMap(skill => {
      if (!skill || typeof skill !== "object") return [];
      const item = skill as Partial<MinionSkillEntry>;
      const name = String(item.name || "").trim();
      if (!name) return [];
      return [{ id: String(item.id || newId("mskill")), name: name.slice(0, 60), value: Math.max(0, Math.floor(Number(item.value) || 0)), notes: String(item.notes || "").slice(0, 200) }];
    }) : [],
    actions: Array.isArray(value.actions) ? value.actions.flatMap(action => {
      if (!action || typeof action !== "object") return [];
      const item = action as Partial<MinionActionEntry>;
      const name = String(item.name || "").trim();
      if (!name) return [];
      const kind: MinionActionEntry["kind"] = item.kind === "Habilidade" ? "Habilidade" : "Ataque";
      const attackType = kind === "Ataque" ? getAttackType(item.attackType).id : undefined;
      return [{ id: String(item.id || newId("mact")), name: name.slice(0, 80), kind, ...(attackType ? { attackType } : {}), damage: String(item.damage || "").slice(0, 60), damageType: String(item.damageType || "").slice(0, 40), range: String(item.range || "").slice(0, 60), notes: String(item.notes || "").slice(0, 300) }];
    }) : [],
    notes: String(value.notes || "").slice(0, 1200),
    createdAt: Number(value.createdAt) || Date.now(),
    updatedAt: Number(value.updatedAt) || Date.now()
  };
}

export function initMinionWizard(options: MinionWizardOptions): { open: (minion?: MinionEntry) => void; close: () => void } {
  const modal = document.getElementById("minion-wizard-modal");
  const card = document.getElementById("minion-wizard-card");
  let state: MinionWizardState | null = null;
  let lastRenderedStep = -1;

  const isOpen = () => Boolean(modal && !modal.classList.contains("hidden"));
  const close = () => {
    modal?.classList.add("hidden");
    state = null;
    lastRenderedStep = -1;
  };
  const open = (minion?: MinionEntry) => {
    if (!modal || !card) return;
    const info = options.getInfo();
    state = minion ? buildStateFromMinion(minion, info) : buildInitialState(info);
    lastRenderedStep = -1;
    modal.classList.remove("hidden");
    render();
    window.setTimeout(() => {
      (card.querySelector("#minion-name") as HTMLInputElement | null)?.focus();
    }, 0);
  };

  const stepper = (action: string, attrs: Record<string, string>, count: number, minusDisabled = false, plusDisabled = false): string => {
    const attrText = Object.entries(attrs).map(([key, value]) => ` data-${key}="${escM(value)}"`).join("");
    return `<div class="arcane-stepper">
      <button type="button" class="arcane-step-btn" data-action="${action}" data-delta="-1"${attrText} aria-label="Diminuir" ${minusDisabled ? "disabled" : ""}>−</button>
      <span class="arcane-step-count" aria-live="polite">${count}</span>
      <button type="button" class="arcane-step-btn" data-action="${action}" data-delta="1"${attrText} aria-label="Aumentar" ${plusDisabled ? "disabled" : ""}>+</button>
    </div>`;
  };

  const renderIdentityStep = (info: MinionWizardInfo): string => {
    if (!state) return "";
    const linkedOptions = info.arcaneMagics.length
      ? info.arcaneMagics.map(magic => `<option value="${escM(magic.id)}" ${state!.linkedMagicId === magic.id ? "selected" : ""}>${escM(magic.name)}</option>`).join("")
      : "";
    const caster = info.casterAttributes;
    return `<section class="wizard-section">
      <div class="wizard-info-card">
        <p><strong>Ficha atual:</strong> Arcano ${info.arcaneSkillTotal}% · teto mental do conjurador: INT ${caster.INT || 0}, EDU ${caster.EDU || 0}, CAR ${caster.CAR || 0}</p>
        <p class="muted-desc">O assistente de minions usa o sistema <strong>CCD (Criar, Controlar e Dominar)</strong>. Minions não têm vontade própria e exigem ordens constantes: uma <strong>Ação Rápida</strong> controla <strong>um</strong> minion, ou a <strong>Ação Padrão</strong> controla todos. Invocações pensantes seguem ordens pré-determinadas, podem mudar de acordo com a necessidade e custam <strong>+20 de dificuldade por sigilo</strong>.</p>
      </div>
      <div class="wizard-grid-2">
        <div class="field-group"><label for="minion-name">NOME DA CRIAÇÃO *</label><input id="minion-name" type="text" data-mfield="name" maxlength="100" value="${escM(state.name)}" placeholder="Ex.: Golem de Argila, Corvo Sombrio…"></div>
        <div class="field-group"><label for="minion-kind">TIPO</label><select id="minion-kind" data-mfield="kind" data-mrerender="true">
          <option value="Minion" ${state.kind === "Minion" ? "selected" : ""}>Minion — sem vontade própria</option>
          <option value="Invocação" ${state.kind === "Invocação" ? "selected" : ""}>Invocação — ser pensante (+20 de dificuldade por sigilo)</option>
        </select></div>
        <div class="field-group"><label for="minion-linked">FÓRMULA ARCANA VINCULADA (OPCIONAL)</label><select id="minion-linked" data-mfield="linkedMagicId" data-mrerender="true">
          <option value="">Criação independente / sem vínculo</option>${linkedOptions}
        </select></div>
        <div class="field-group"><label for="minion-source">FONTE / REFERÊNCIA</label><input id="minion-source" type="text" data-mfield="source" maxlength="200" value="${escM(state.source)}" placeholder="Ex.: Grimório Mundano, criação própria…"></div>
      </div>
      <div class="field-group"><label for="minion-concept">CONCEITO, APARÊNCIA E ORDENS PREDETERMINADAS</label>
        <textarea id="minion-concept" rows="3" data-mfield="concept" maxlength="400" placeholder="Do que a criação é feita, como se comporta, quais ordens costuma receber…">${escM(state.concept)}</textarea>
      </div>
      <div class="field-group"><label for="minion-notes">OBSERVAÇÕES GERAIS</label>
        <textarea id="minion-notes" rows="2" data-mfield="notes" maxlength="1200" placeholder="Anotações livres, variações e detalhes combinados com o Mestre…">${escM(state.notes)}</textarea>
      </div>
    </section>`;
  };

  const renderCcdStep = (): string => {
    if (!state) return "";
    const ccd = computeCcd(state);
    const band = ccd.band;
    const traits = selectedTraits(state);
    const extraTraits = Math.max(0, traits.length - band.traits);
    const tDiff = traitsDifficulty(state);
    const sigilPenalty = Math.max(0, Math.floor(Number(state.sigilPenalty) || 0));
    const extraPenalty = extraTraits * sigilPenalty;
    const thinking = state.kind === "Invocação" ? 20 * ccd.sigilCount : 0;
    const runeSteppers = RUNE_KEYS.map(key => `<div class="minion-rune-card ${state!.runes[key] > 0 ? "is-active" : ""}">
      <strong>${RUNE_LABELS[key]}</strong>
      ${stepper("rune-step", { rune: key }, state!.runes[key], state!.runes[key] <= 0, totalRunes(state!.runes) >= 6)}
    </div>`).join("");
    const timeOptions = TIME_TIERS.map(tier => `<option value="${tier.id}" ${state!.timeTier === tier.id ? "selected" : ""}>${escM(tier.label)} — CCD ${tier.ccd}${tier.reduction ? ` · redutor de dificuldade ${tier.reduction}` : " · sem redutor"}</option>`).join("");
    const warnings: string[] = [];
    if (ccd.total <= 0) warnings.push("Defina ao menos runas, tempo de conjuração ou sigilos para gerar CCD.");
    return `<section class="wizard-section">
      <div class="wizard-info-card">
        <div class="wizard-info-head"><strong>CCD total: ${ccd.total}</strong><span class="wizard-badge">${escM(ccd.label)}</span></div>
        <p>${escM(ccd.breakdown)}</p>
        <p class="muted-desc">Runas, tempo de conjuração e sigilos acumulam CCD. O tempo extra serve tanto para reduzir a dificuldade quanto para aumentar o CCD. A faixa de CCD define pontos de atributo, pontos de perícia, dano base, traços iniciais e ações totais.</p>
      </div>
      <h3>Runas <span class="wizard-badge">${ccd.runeCount}/6 · CCD ${ccd.runeCcd}</span></h3>
      <p class="muted-desc">A composição de runas também é usada como pré-requisito de vários traços. Tabela: 1→2 · 2→5 · 3→10 · 4→20 · 5→40 · 6→80.</p>
      <div class="minion-rune-grid">${runeSteppers}</div>
      <div class="wizard-grid-2">
        <div class="field-group"><label for="minion-time-tier">TEMPO DE CONJURAÇÃO</label>
          <select id="minion-time-tier" data-mfield="timeTier" data-mrerender="true">${timeOptions}</select>
          <small class="muted-desc">${escM(ccd.time.human)} · CCD +${ccd.timeCcd}${ccd.time.reduction ? ` · reduz a dificuldade em ${ccd.time.reduction}` : ""}.</small>
        </div>
        <div class="field-group"><label>SIGILOS <span class="wizard-badge">CCD ${ccd.sigilCcd}</span></label>
          ${stepper("sigil-step", {}, ccd.sigilCount, ccd.sigilCount <= 0, ccd.sigilCount >= 18)}
          <small class="muted-desc">1→1 · 2→3 · 3→6 · 4→10 · 5→15 · 6→21 · 7→28 · 8→36 · 9→45 · 10→55 · 11→66 · 12→78 · 13+→80.</small>
        </div>
        <div class="field-group"><label for="minion-sigil-penalty">PENALIDADE DOS SIGILOS NA DIFICULDADE (FÓRMULA BASE)</label>
          <input id="minion-sigil-penalty" type="number" min="0" max="500" step="5" data-mfield="sigilPenalty" data-mrerender="true" value="${sigilPenalty}">
          <small class="muted-desc">Valor absoluto da penalidade dos sigilos da fórmula arcana base (ex.: 40 = −40). É somado por cada traço escolhido além do limite base.</small>
        </div>
        <div class="field-group"><label>TRAÇOS EXTRAS</label>
          <div class="minion-readout">${traits.length} selecionado(s) · base ${band.traits} · extras ${extraTraits}<br><strong>+${extraPenalty}</strong> de dificuldade pelos traços extras</div>
        </div>
      </div>
      ${state.kind === "Invocação" ? `<p class="wizard-highlight">🧠 <strong>Invocação pensante:</strong> +${thinking} de dificuldade (${ccd.sigilCount} sigilo(s) × +20).</p>` : ""}
      <div class="wizard-info-card">
        <p><strong>Faixa atual (${escM(ccd.label)}):</strong> ${band.attr} pontos de atributo · ${band.skill} pontos de perícia · dano base ${band.damage} · ${band.traits} traço(s) inicial(is) · ${band.actions} ação(ões).</p>
        <p class="muted-desc">Dificuldade adicional atual dos traços: <strong>+${tDiff}</strong>${extraPenalty ? ` + ${extraPenalty} extras = <strong>+${tDiff + extraPenalty}</strong>` : ""}. Some ainda a dificuldade normal da fórmula arcana (alfabeto, runas, sigilos e tempo).</p>
      </div>
      ${warnings.length ? `<div class="wizard-warning" role="status"><ul>${warnings.map(warning => `<li>${escM(warning)}</li>`).join("")}</ul></div>` : ""}
    </section>`;
  };

  const renderFormStep = (): string => {
    if (!state) return "";
    const size = getSize(state.size);
    const material = getMaterial(state.material);
    const bounds = computeBounds(state.size, state.material);
    const groups = ["Orgânico", "Mineral", "Elemental"];
    const materialOptions = groups.map(group => `<optgroup label="${group}">${MATERIALS.filter(entry => entry.group === group).map(entry => `<option value="${entry.id}" ${state!.material === entry.id ? "selected" : ""}>${escM(entry.label)} — ${escM(entry.examples)}</option>`).join("")}</optgroup>`).join("");
    const rows = PHYSICAL_KEYS.map(key => `<div class="wizard-attr-row">
      <div class="wizard-attr-label"><strong>${ATTRIBUTE_LABELS[key]} (${key})</strong><small>Tamanho ${size.ranges[key][0]}–${size.ranges[key][1]} · Material ${material.ranges[key][0]}–${material.ranges[key][1]}</small></div>
      <span class="wizard-attr-bonus">${bounds[key].min}–${bounds[key].max}</span>
    </div>`).join("");
    const hpPreview = computeHp(state.attributes, traitsHpDelta(state));
    return `<section class="wizard-section">
      <div class="wizard-info-card">
        <p><strong>Combinação:</strong> ${escM(size.name)} + ${escM(material.label)}</p>
        <p class="muted-desc">Primeiro escolha o Tamanho e depois o Material. A faixa final usa o maior mínimo e o maior máximo de cada atributo entre as duas tabelas. Aparência e exemplos orientam a descrição da criação.</p>
      </div>
      <div class="wizard-grid-2">
        <div class="field-group"><label for="minion-size">TAMANHO</label><select id="minion-size" data-mfield="size" data-mrerender="true">
          ${SIZES.map(entry => `<option value="${escM(entry.name)}" ${state!.size === entry.name ? "selected" : ""}>${escM(entry.name)} — ${escM(entry.example)}</option>`).join("")}
        </select></div>
        <div class="field-group"><label for="minion-material">MATERIAL</label><select id="minion-material" data-mfield="material" data-mrerender="true">${materialOptions}</select></div>
      </div>
      <div class="minion-readout"><strong>${escM(size.name)}:</strong> ${escM(size.example)}<br><strong>${escM(material.label)}:</strong> ${escM(material.examples)}</div>
      <h3>Faixas de atributos físicos</h3>
      <div class="wizard-attr-list">${rows}</div>
      <div class="wizard-info-card">
        <p><strong>Vida sugerida:</strong> ${hpPreview} PV <span class="muted-desc">(fórmula da extensão: arredondar((CON + TAM) ÷ 10) + ajustes de traços, mínimo 1; Resistente +10, Instável −10)</span></p>
        <p class="muted-desc"><strong>Atributos mentais:</strong> INT, EDU e CAR vão de 0 até o valor do conjurador. <strong>Fé</strong> é sempre 0, e perícias que usam esses atributos seguem a mesma regra.</p>
      </div>
    </section>`;
  };

  const renderAttributesStep = (info: MinionWizardInfo): string => {
    if (!state) return "";
    const bounds = computeBounds(state.size, state.material);
    const mentalMax = getMentalMax(info);
    const band = computeCcd(state).band;
    const spent = spentAttributePoints(state.attributes, bounds);
    const remaining = band.attr - spent;
    const rows = (keys: AttributeKey[], minOf: (key: AttributeKey) => number, maxOf: (key: AttributeKey) => number) => keys.map(key => {
      const min = minOf(key), max = maxOf(key);
      const value = Math.max(min, Math.min(max, Number(state!.attributes[key]) || 0));
      return `<div class="wizard-attr-row">
        <div class="wizard-attr-label"><strong>${ATTRIBUTE_LABELS[key]} (${key})</strong><small>Faixa permitida: ${min}–${max}${PHYSICAL_KEYS.includes(key as PhysicalKey) ? ` · mínimo gratuito ${min}` : ""}</small></div>
        <div class="wizard-attr-controls">
          <button type="button" class="wizard-attr-step btn btn-dark" data-action="attr-step" data-attr="${key}" data-delta="-5" ${value <= min ? "disabled" : ""}>−5</button>
          <input class="wizard-attr-input" type="number" data-attr-input="${key}" min="${min}" max="${max}" step="5" value="${value}" aria-label="${ATTRIBUTE_LABELS[key]}">
          <button type="button" class="wizard-attr-step btn btn-dark" data-action="attr-step" data-attr="${key}" data-delta="5" ${value >= max ? "disabled" : ""}>+5</button>
        </div>
      </div>`;
    }).join("");
    const hp = computeHp(state.attributes, traitsHpDelta(state));
    const rd = traitsRd(state);
    return `<section class="wizard-section">
      <div class="wizard-budget ${remaining < 0 ? "over" : ""}" id="minion-attr-budget">
        <span>Pontos de atributo: ${spent} usados de ${band.attr} (${escM(computeCcd(state).label)})</span>
        <strong>${remaining >= 0 ? `${remaining} restantes` : `${Math.abs(remaining)} acima do limite`}</strong>
      </div>
      <p class="muted-desc">Os valores mínimos das faixas físicas são gratuitos; cada ponto acima do mínimo (ou atribuído a INT/EDU/CAR) consome 1 ponto do total. Use os botões de 5 em 5 ou digite o valor.</p>
      <h3>Atributos físicos</h3>
      <div class="wizard-attr-list">${rows(PHYSICAL_KEYS, key => bounds[key as PhysicalKey].min, key => bounds[key as PhysicalKey].max)}</div>
      <h3>Atributos mentais <span class="wizard-badge">teto do conjurador</span></h3>
      <div class="wizard-attr-list">${rows(["INT", "EDU", "CAR"], () => 0, key => mentalMax[key as MentalKey])}</div>
      <div class="wizard-attr-row">
        <div class="wizard-attr-label"><strong>Fé (FE)</strong><small>Sempre 0 para invocações e minions</small></div>
        <input class="wizard-attr-input" type="number" value="0" disabled aria-label="Fé">
      </div>
      ${remaining < 0 ? `<div class="wizard-warning" role="status">A distribuição excede os pontos de atributo da faixa em ${Math.abs(remaining)} ponto(s). Reduza atributos para continuar.</div>` : ""}
      <div class="wizard-info-card">
        <p><strong>Vida sugerida:</strong> ${hp} PV <span class="muted-desc">— arredondar((CON ${state.attributes.CON} + TAM ${state.attributes.TAM}) ÷ 10)${traitsHpDelta(state) ? ` + ajustes de traços (${traitsHpDelta(state) > 0 ? "+" : ""}${traitsHpDelta(state)})` : ""}, mínimo 1.</span></p>
        <p><strong>Redução de dano:</strong> ${rd} <span class="muted-desc">— soma dos traços (as condições aparecem na revisão).</span></p>
      </div>
    </section>`;
  };

  const buildMinionEntryFromState = (info: MinionWizardInfo): MinionEntry => {
    const current = state!;
    const ccd = computeCcd(current);
    const band = ccd.band;
    const bounds = computeBounds(current.size, current.material);
    const mentalMax = getMentalMax(info);
    const traits = selectedTraits(current);
    const traitEntries: MinionTraitEntry[] = traits.map(trait => ({
      name: trait.name,
      difficulty: traitDifficultyFor(trait, ccd.runeCount, ccd.sigilCount),
      notes: `Requer: ${trait.req}. ${trait.effect}`
    }));
    const extraTraits = Math.max(0, traits.length - band.traits);
    const sigilPenalty = Math.max(0, Math.floor(Number(current.sigilPenalty) || 0));
    const notesLines: string[] = [
      "Fórmula arcana base: some a dificuldade de alfabeto, runas, sigilos e tempo de conjuração da fórmula que origina a criação."
    ];
    if (current.kind === "Invocação") notesLines.push(`Invocação pensante: +${20 * ccd.sigilCount} de dificuldade (${ccd.sigilCount} sigilo(s) × +20).`);
    const tDiff = traitsDifficulty(current);
    if (tDiff > 0) notesLines.push(`Traços selecionados: +${tDiff} de dificuldade.`);
    if (extraTraits > 0) notesLines.push(`${extraTraits} traço(s) além do limite base (${band.traits}): +${extraTraits * sigilPenalty} de dificuldade (${extraTraits} × ${sigilPenalty} da penalidade dos sigilos).`);
    if (current.kind === "Minion") notesLines.push("Minion: não possui vontade própria; exige Ação Rápida para controlar um ou Ação Padrão para controlar todos.");
    const attributes: Record<AttributeKey, number> = { ...emptyAttributes(), ...current.attributes, FE: 0 };
    for (const key of PHYSICAL_KEYS) attributes[key] = Math.max(bounds[key].min, Math.min(bounds[key].max, Math.floor(Number(attributes[key]) || 0)));
    for (const key of MENTAL_KEYS) attributes[key] = Math.max(0, Math.min(mentalMax[key], Math.floor(Number(attributes[key]) || 0)));
    const hpMax = computeHp(attributes, traitsHpDelta(current));
    const now = Date.now();
    return {
      id: current.editingId || newId("minion"),
      name: current.name.trim().slice(0, 100),
      concept: current.concept.trim().slice(0, 400),
      kind: current.kind,
      source: current.source.trim().slice(0, 200),
      ...(current.linkedMagicId ? { linkedMagicId: current.linkedMagicId } : {}),
      runes: { ...current.runes },
      runeCount: ccd.runeCount,
      timeTier: ccd.time.id,
      sigils: ccd.sigilCount,
      ccd: ccd.total,
      ccdBreakdown: ccd.breakdown,
      bandLabel: ccd.label,
      bandIndex: ccd.bandIndex,
      attrPoints: band.attr,
      skillPoints: band.skill,
      damageBand: band.damage,
      baseTraits: band.traits,
      maxActions: band.actions,
      size: getSize(current.size).name,
      material: getMaterial(current.material).id,
      attributes,
      attributeBounds: bounds,
      mentalMax,
      hpMax,
      rd: traitsRd(current),
      initiativeBonus: traitsInitiative(current),
      traits: traitEntries,
      difficultyNotes: notesLines.join("\n"),
      sigilPenalty,
      skills: current.skills.filter(skill => skill.name.trim()).map(skill => ({ ...skill, name: skill.name.trim().slice(0, 60), value: Math.max(0, Math.floor(Number(skill.value) || 0)), notes: String(skill.notes || "").slice(0, 200) })),
      actions: current.actions.filter(action => action.name.trim()).map(action => ({ ...action, name: action.name.trim().slice(0, 80), damage: String(action.damage || "").slice(0, 60), damageType: String(action.damageType || "").slice(0, 40), range: String(action.range || "").slice(0, 60), notes: String(action.notes || "").slice(0, 300) })),
      notes: current.notes.trim().slice(0, 1200),
      createdAt: current.createdAt || now,
      updatedAt: now
    };
  };

  const renderTraitsStep = (): string => {
    if (!state) return "";
    const ccd = computeCcd(state);
    const band = ccd.band;
    const selected = selectedTraits(state);
    const extra = Math.max(0, selected.length - band.traits);
    const tDiff = traitsDifficulty(state);
    const sigilPenalty = Math.max(0, Math.floor(Number(state.sigilPenalty) || 0));
    const cards = MINION_TRAITS.map(trait => {
      const isSelected = state!.traitNames.includes(trait.name);
      const runeOk = meetsRuneReq(trait, state!.runes);
      const disabled = !runeOk && !isSelected;
      const difficulty = traitDifficultyFor(trait, ccd.runeCount, ccd.sigilCount);
      const extras: string[] = [];
      if (trait.hpDelta) extras.push(`${trait.hpDelta > 0 ? "+" : ""}${trait.hpDelta} PV máx.`);
      if (trait.rd) extras.push(`+${trait.rd} RD`);
      if (trait.initiative) extras.push(`+${trait.initiative} Iniciativa`);
      if (difficulty > 0) extras.push(`+${difficulty} de dificuldade`);
      else extras.push("sem custo de dificuldade");
      return `<button type="button" class="minion-trait-card ${isSelected ? "active" : ""} ${disabled ? "is-disabled" : ""}" data-action="toggle-trait" data-trait="${escM(trait.name)}" ${disabled ? "disabled" : ""} aria-pressed="${isSelected}">
        <div class="minion-trait-head"><strong>${isSelected ? "✓ " : ""}${escM(trait.name)}</strong><span class="wizard-counter ${isSelected ? "done" : ""}">${escM(extras.join(" · "))}</span></div>
        <small><strong>Pré-requisito:</strong> ${escM(trait.req)}${!runeOk && !isSelected ? " — runas insuficientes" : ""}</small>
        <p>${escM(trait.effect)}</p>
      </button>`;
    }).join("");
    return `<section class="wizard-section">
      <div class="wizard-budget ${selected.length > band.traits ? "over" : ""}">
        <span>Traços: ${selected.length} selecionado(s) · limite base ${band.traits} (${escM(ccd.label)}) · extras ${extra}</span>
        <strong>Dificuldade dos traços: +${tDiff}${extra > 0 ? ` + ${extra * sigilPenalty} extras = +${tDiff + extra * sigilPenalty}` : ""}</strong>
      </div>
      <p class="muted-desc">Traços definem comportamento, forma e capacidades. Os traços base vêm da faixa de CCD; cada traço além do limite soma a penalidade dos sigilos da magia (${sigilPenalty}) à conjuração. Traços com pré-requisito de runa só podem ser escolhidos quando a composição de runas do passo CCD os atende; pré-requisitos de sigilo específico ficam registrados no card e devem ser conferidos com a fórmula base.</p>
      <div class="minion-trait-grid">${cards}</div>
    </section>`;
  };

  const renderActionsStep = (): string => {
    if (!state) return "";
    const ccd = computeCcd(state);
    const band = ccd.band;
    const skillSpent = state.skills.reduce((sum, skill) => sum + Math.max(0, Math.floor(Number(skill.value) || 0)), 0);
    const overSkills = skillSpent > band.skill;
    const overActions = state.actions.length > band.actions;
    const skillRows = state.skills.map(skill => `<div class="minion-row" data-skill-row="${escM(skill.id)}">
      <input type="text" data-skill-id="${escM(skill.id)}" data-skill-field="name" maxlength="60" placeholder="Perícia (ex.: Atletismo)" value="${escM(skill.name)}" aria-label="Nome da perícia">
      <input type="number" data-skill-id="${escM(skill.id)}" data-skill-field="value" min="0" max="400" step="5" value="${skill.value}" aria-label="Valor da perícia">
      <input type="text" data-skill-id="${escM(skill.id)}" data-skill-field="notes" maxlength="200" placeholder="Observação (opcional)" value="${escM(skill.notes)}" aria-label="Observação da perícia">
      <button type="button" class="btn-danger-mini" data-action="remove-skill" data-skill-id="${escM(skill.id)}" aria-label="Remover perícia">✕</button>
    </div>`).join("");
    const actionRows = state.actions.map((action, index) => {
      const attackType = getAttackType(action.attackType);
      const suggested = actionSuggestedDamage(ccd.total, attackType.id);
      const isAttack = action.kind === "Ataque";
      return `<div class="minion-action-card" data-action-row="${escM(action.id)}">
        <div class="minion-action-head"><strong>Ação ${index + 1}</strong><button type="button" class="btn-danger-mini" data-action="remove-action" data-action-id="${escM(action.id)}">Remover</button></div>
        <div class="minion-action-grid">
          <label>NOME<input type="text" data-action-id="${escM(action.id)}" data-action-field="name" maxlength="80" value="${escM(action.name)}" placeholder="Ex.: Garra, Sopro de Fogo…"></label>
          <label>TIPO<select data-action-id="${escM(action.id)}" data-action-field="kind" data-action-rerender="true">
            <option value="Ataque" ${isAttack ? "selected" : ""}>Ataque</option>
            <option value="Habilidade" ${!isAttack ? "selected" : ""}>Habilidade / ação geral</option>
          </select></label>
          ${isAttack ? `<label>CARACTERÍSTICA DO ATAQUE<select data-action-id="${escM(action.id)}" data-action-field="attackType" data-action-rerender="true">
            ${ATTACK_TYPES.map(entry => `<option value="${entry.id}" ${attackType.id === entry.id ? "selected" : ""}>${escM(entry.label)}</option>`).join("")}
          </select></label>` : ""}
          <label>DANO<input type="text" data-action-id="${escM(action.id)}" data-action-field="damage" maxlength="60" value="${escM(action.damage)}" placeholder="Ex.: 1d4, 2d6"></label>
          <label>TIPO DE DANO<input type="text" data-action-id="${escM(action.id)}" data-action-field="damageType" maxlength="40" value="${escM(action.damageType)}" placeholder="Ex.: cortante, fogo"></label>
          <label>ALCANCE / DISTÂNCIA<input type="text" data-action-id="${escM(action.id)}" data-action-field="range" maxlength="60" value="${escM(action.range)}" placeholder="Ex.: 9 m, toque, cone 4,5 m"></label>
          <label class="minion-action-notes">EFEITO / OBSERVAÇÕES<input type="text" data-action-id="${escM(action.id)}" data-action-field="notes" maxlength="300" value="${escM(action.notes)}" placeholder="Condições, recarga, efeitos secundários…"></label>
        </div>
        ${isAttack ? `<p class="muted-desc">${escM(attackType.note)} Dano sugerido pela faixa (${escM(suggested.label)}): <strong>${escM(suggested.damage)}</strong>. Com o CCD ${ccd.total} (${escM(ccd.label)}), o ataque usa a faixa ${escM(suggested.label)}.</p>` : `<p class="muted-desc">Habilidades que não são ataques usam a magia que criou a criatura como base: o número de sigilos e runas define os efeitos como em uma magia tradicional.</p>`}
      </div>`;
    }).join("");
    const addDisabled = state.actions.length >= band.actions;
    return `<section class="wizard-section">
      <div class="wizard-info-card">
        <p><strong>Faixa ${escM(ccd.label)}:</strong> ${band.skill} pontos de perícia · dano base ${band.damage} · ${band.actions} ação(ões) totais (ataques contam como ações).</p>
        <p class="muted-desc">Ataques à distância usam o CCD uma faixa abaixo; ataques em área, duas faixas abaixo; ataques com efeitos negativos ao inimigo, uma faixa abaixo. Ações e habilidades prontas podem ser enviadas à aba Combate depois de salvar a criação.</p>
      </div>
      <div class="minion-subhead"><h3>Perícias <span id="minion-skill-budget" class="${overSkills ? "is-over" : ""}">${skillSpent} / ${band.skill} pontos</span></h3><button type="button" class="btn btn-dark" data-action="add-skill">+ Adicionar perícia</button></div>
      ${overSkills ? `<div class="wizard-warning" role="status">As perícias somam ${skillSpent} pontos, ${skillSpent - band.skill} acima do limite da faixa.</div>` : ""}
      <div class="minion-rows">${skillRows || `<p class="muted-desc">Nenhuma perícia adicionada. Perícias mentais também ficam limitadas pelo teto do conjurador.</p>`}</div>
      <div class="minion-subhead"><h3>Ações <span id="minion-action-budget" class="${overActions ? "is-over" : ""}">${state.actions.length} / ${band.actions} ações</span></h3>
        <div class="minion-add-actions"><button type="button" class="btn btn-dark" data-action="add-action" data-kind="Ataque" ${addDisabled ? "disabled" : ""}>+ Adicionar ataque</button><button type="button" class="btn btn-dark" data-action="add-action" data-kind="Habilidade" ${addDisabled ? "disabled" : ""}>+ Adicionar habilidade</button></div>
      </div>
      ${overActions ? `<div class="wizard-warning" role="status">A criação tem ${state.actions.length} ações, mas a faixa permite ${band.actions}. Remova ações para continuar.</div>` : addDisabled ? `<p class="muted-desc">Limite de ações da faixa atingido.</p>` : ""}
      <div class="minion-actions">${actionRows || `<p class="muted-desc">Nenhuma ação adicionada. Toda criação começa com ao menos um ataque ou habilidade sugerido para a faixa.</p>`}</div>
    </section>`;
  };

  const collectWarnings = (info: MinionWizardInfo): string[] => {
    const warnings: string[] = [];
    const current = state!;
    if (!current.name.trim()) warnings.push("A criação ainda não tem nome.");
    const ccd = computeCcd(current);
    const band = ccd.band;
    const bounds = computeBounds(current.size, current.material);
    const mentalMax = getMentalMax(info);
    const spent = spentAttributePoints(current.attributes, bounds);
    if (spent > band.attr) warnings.push(`Atributos: ${spent} pontos usados, ${spent - band.attr} acima do limite de ${band.attr}.`);
    for (const key of PHYSICAL_KEYS) {
      const value = Number(current.attributes[key]) || 0;
      if (value < bounds[key].min || value > bounds[key].max) warnings.push(`${ATTRIBUTE_LABELS[key]} fora da faixa ${bounds[key].min}–${bounds[key].max}.`);
    }
    for (const key of MENTAL_KEYS) {
      const value = Number(current.attributes[key]) || 0;
      if (value < 0 || value > mentalMax[key]) warnings.push(`${ATTRIBUTE_LABELS[key]} acima do teto do conjurador (${mentalMax[key]}).`);
    }
    const invalidTrait = selectedTraits(current).find(trait => !meetsRuneReq(trait, current.runes));
    if (invalidTrait) warnings.push(`Traço ${invalidTrait.name} exige ${invalidTrait.req}, mas as runas atuais não atendem.`);
    const skillsSpent = current.skills.reduce((sum, skill) => sum + Math.max(0, Math.floor(Number(skill.value) || 0)), 0);
    if (skillsSpent > band.skill) warnings.push(`Perícias: ${skillsSpent} pontos, ${skillsSpent - band.skill} acima do limite de ${band.skill}.`);
    if (current.actions.length > band.actions) warnings.push(`Ações: ${current.actions.length} selecionadas, ${current.actions.length - band.actions} acima do limite de ${band.actions}.`);
    if (current.actions.some(action => !action.name.trim())) warnings.push("Há ação sem nome.");
    return warnings;
  };

  const renderReviewStep = (info: MinionWizardInfo): string => {
    if (!state) return "";
    const preview = buildMinionEntryFromState(info);
    const warnings = collectWarnings(info);
    const ccd = computeCcd(state);
    const size = getSize(preview.size);
    const material = getMaterial(preview.material);
    const attrChips = [...PHYSICAL_KEYS, ...MENTAL_KEYS, "FE" as const].map(key => `<span class="wizard-review-chip"><strong>${key}</strong> ${preview.attributes[key]}</span>`).join("");
    const traitChips = preview.traits.length
      ? preview.traits.map(trait => `<span class="wizard-review-chip"><strong>${escM(trait.name)}</strong><em>+${trait.difficulty} dif.</em></span>`).join("")
      : `<span class="muted-desc">Nenhum traço escolhido.</span>`;
    const skillLines = preview.skills.length ? preview.skills.map(skill => `<p><strong>${escM(skill.name)}</strong> ${skill.value}${skill.notes ? ` <em>— ${escM(skill.notes)}</em>` : ""}</p>`).join("") : `<p class="muted-desc">Nenhuma perícia cadastrada.</p>`;
    const actionLines = preview.actions.length ? preview.actions.map(action => `<p><strong>${escM(action.name)}</strong> · ${action.kind === "Ataque" ? `Ataque (${escM(getAttackType(action.attackType).label)})` : "Habilidade"}${action.damage ? ` · Dano ${escM(action.damage)}${action.damageType ? ` ${escM(action.damageType)}` : ""}` : ""}${action.range ? ` · Alcance ${escM(action.range)}` : ""}${action.notes ? `<br><small>${escM(action.notes)}</small>` : ""}</p>`).join("") : `<p class="muted-desc">Nenhuma ação cadastrada.</p>`;
    const notes = preview.difficultyNotes.split("\n").filter(Boolean);
    return `<section class="wizard-section">
      ${warnings.length ? `<div class="wizard-warning" role="status"><strong>Antes de concluir:</strong><ul>${warnings.map(warning => `<li>${escM(warning)}</li>`).join("")}</ul></div>` : `<div class="wizard-info-card"><p><strong>Criação pronta!</strong> Confira o resumo e clique em <strong>${state.editingId ? "Salvar Criação" : "Criar Criação"}</strong>.</p></div>`}
      <div class="wizard-review-grid">
        <div class="wizard-review-card wizard-review-wide">
          <h3>${escM(preview.name || "Criação sem nome")} · ${escM(preview.kind)}</h3>
          <p>${escM(preview.concept || "Sem conceito descrito.")}</p>
          <p class="muted-desc">CCD ${preview.ccd} (${escM(preview.bandLabel)}) · ${escM(preview.ccdBreakdown)}</p>
        </div>
        <div class="wizard-review-card"><h3>Forma e combate</h3>
          <p><strong>${escM(size.name)}</strong> · ${escM(material.label)}</p>
          <p><strong>Vida máxima:</strong> ${preview.hpMax} PV${preview.rd ? ` · <strong>RD:</strong> ${preview.rd}` : ""}${preview.initiativeBonus ? ` · <strong>Iniciativa:</strong> +${preview.initiativeBonus}` : ""}</p>
          <p class="muted-desc">${escM(size.example)} ${escM(material.examples)}</p>
        </div>
        <div class="wizard-review-card"><h3>Limites da faixa</h3>
          <p>Atributos: ${preview.attrPoints} pontos · Perícias: ${preview.skillPoints} pontos</p>
          <p>Dano base: ${escM(preview.damageBand)} · Traços: ${preview.baseTraits} · Ações: ${preview.maxActions}</p>
        </div>
        <div class="wizard-review-card wizard-review-wide"><h3>Atributos</h3><div class="wizard-review-chips">${attrChips}</div></div>
        <div class="wizard-review-card wizard-review-wide"><h3>Traços</h3><div class="wizard-review-chips">${traitChips}</div></div>
        <div class="wizard-review-card"><h3>Perícias</h3>${skillLines}</div>
        <div class="wizard-review-card"><h3>Ações</h3>${actionLines}</div>
        <div class="wizard-review-card wizard-review-wide"><h3>Dificuldade de conjuração</h3>
          <ul class="wizard-bullet-list">${notes.map(line => `<li>${escM(line)}</li>`).join("")}</ul>
        </div>
        ${preview.source || preview.notes ? `<div class="wizard-review-card wizard-review-wide"><h3>Fonte e observações</h3>${preview.source ? `<p><strong>Fonte:</strong> ${escM(preview.source)}</p>` : ""}${preview.notes ? `<p>${escM(preview.notes)}</p>` : ""}</div>` : ""}
      </div>
      <p class="muted-desc">Depois de salvar, a criação aparece na aba Magia, onde pode ser editada novamente e ter suas ações enviadas à aba Combate.</p>
    </section>`;
  };

  const renderStepBody = (info: MinionWizardInfo): string => {
    if (!state) return "";
    switch (state.step) {
      case 0: return renderIdentityStep(info);
      case 1: return renderCcdStep();
      case 2: return renderFormStep();
      case 3: return renderAttributesStep(info);
      case 4: return renderTraitsStep();
      case 5: return renderActionsStep();
      default: return renderReviewStep(info);
    }
  };

  const render = () => {
    if (!card || !state) return;
    const previousScroll = card.scrollTop;
    const info = options.getInfo();
    const step = state.step;
    const meta = MINION_STEPS[step] || MINION_STEPS[0];
    const notice = state.notice;
    state.notice = "";
    const stepsHtml = MINION_STEPS.map((entry, index) => {
      const cls = index === step ? "active" : index < step ? "done" : "";
      return `<button type="button" class="wizard-step-dot ${cls}" data-action="goto" data-step="${index}" ${index === step ? 'aria-current="step"' : ""} title="Ir para ${escM(entry.title)}"><em>${index + 1}</em>${escM(entry.short)}</button>`;
    }).join("");
    const body = renderStepBody(info);
    card.innerHTML = `
      <div class="modal-header">
        <div>
          <h2 class="section-title" id="minion-wizard-title">ASSISTENTE DE MINIONS &amp; INVOCAÇÕES</h2>
          <p class="section-sub">Passo ${step + 1} de ${MINION_STEPS.length} — ${escM(meta.title)}</p>
        </div>
        <button type="button" class="btn-icon" id="minion-close" data-action="close" aria-label="Fechar assistente">✕</button>
      </div>
      <div class="wizard-steps" aria-label="Etapas do assistente de minions">${stepsHtml}</div>
      ${notice ? `<div class="wizard-warning" role="status">${escM(notice)}</div>` : ""}
      <div class="wizard-body">${body}</div>
      <footer class="wizard-footer">
        <button type="button" id="minion-cancel" class="btn btn-dark" data-action="close">Cancelar</button>
        <div class="wizard-footer-nav">
          ${step > 0 ? `<button type="button" id="minion-prev" class="btn btn-dark" data-action="prev">← Anterior</button>` : ""}
          ${step < LAST_MINION_STEP
            ? `<button type="button" id="minion-next" class="btn btn-amber" data-action="next">Próximo →</button>`
            : `<button type="button" id="minion-apply" class="btn btn-amber" data-action="apply">✓ ${state.editingId ? "Salvar Criação" : "Criar Criação"}</button>`}
        </div>
      </footer>`;
    if (lastRenderedStep !== step) {
      lastRenderedStep = step;
      card.scrollTop = 0;
    } else {
      card.scrollTop = previousScroll;
    }
  };

  const goToStep = (target: number) => {
    if (!state) return;
    state.step = clampInt(target, 0, LAST_MINION_STEP);
    state.notice = "";
    render();
  };

  const validateForApply = (): { ok: boolean; step?: number; message?: string } => {
    const current = state!;
    const info = options.getInfo();
    if (!current.name.trim()) return { ok: false, step: 0, message: "Informe um nome para a criação antes de concluir." };
    const ccd = computeCcd(current);
    const band = ccd.band;
    const invalidTrait = selectedTraits(current).find(trait => !meetsRuneReq(trait, current.runes));
    if (invalidTrait) return { ok: false, step: 4, message: `O traço ${invalidTrait.name} exige ${invalidTrait.req}. Ajuste as runas no passo CCD ou remova o traço.` };
    const bounds = computeBounds(current.size, current.material);
    const mentalMax = getMentalMax(info);
    for (const key of PHYSICAL_KEYS) {
      const value = Number(current.attributes[key]) || 0;
      if (value < bounds[key].min || value > bounds[key].max) return { ok: false, step: 3, message: `${ATTRIBUTE_LABELS[key]} precisa ficar entre ${bounds[key].min} e ${bounds[key].max}.` };
    }
    for (const key of MENTAL_KEYS) {
      const value = Number(current.attributes[key]) || 0;
      if (value < 0 || value > mentalMax[key]) return { ok: false, step: 3, message: `${ATTRIBUTE_LABELS[key]} não pode passar do teto do conjurador (${mentalMax[key]}).` };
    }
    const spent = spentAttributePoints(current.attributes, bounds);
    if (spent > band.attr) return { ok: false, step: 3, message: `A distribuição de atributos excede em ${spent - band.attr} ponto(s) o total da faixa (${band.attr}).` };
    const skillsSpent = current.skills.reduce((sum, skill) => sum + Math.max(0, Math.floor(Number(skill.value) || 0)), 0);
    if (skillsSpent > band.skill) return { ok: false, step: 5, message: `As perícias somam ${skillsSpent} pontos, acima do limite da faixa (${band.skill}).` };
    if (current.actions.length > band.actions) return { ok: false, step: 5, message: `A criação tem ${current.actions.length} ações, mas a faixa permite ${band.actions}. Remova ações para continuar.` };
    if (current.actions.some(action => !action.name.trim())) return { ok: false, step: 5, message: "Dê um nome a todas as ações ou remova as que estiverem em branco." };
    return { ok: true };
  };

  const applyWizard = () => {
    if (!state) return;
    const validation = validateForApply();
    if (!validation.ok) {
      state.notice = validation.message || "Revise os campos antes de concluir.";
      if (validation.step !== undefined) state.step = validation.step;
      render();
      return;
    }
    const minion = buildMinionEntryFromState(options.getInfo());
    close();
    options.onCreate(minion);
  };

  const updateActionSkillBudgets = () => {
    if (!state) return;
    const band = computeCcd(state).band;
    const skillSpent = state.skills.reduce((sum, skill) => sum + Math.max(0, Math.floor(Number(skill.value) || 0)), 0);
    const skillNode = card?.querySelector<HTMLElement>("#minion-skill-budget");
    if (skillNode) {
      skillNode.textContent = `${skillSpent} / ${band.skill} pontos`;
      skillNode.classList.toggle("is-over", skillSpent > band.skill);
    }
    const actionNode = card?.querySelector<HTMLElement>("#minion-action-budget");
    if (actionNode) {
      actionNode.textContent = `${state.actions.length} / ${band.actions} ações`;
      actionNode.classList.toggle("is-over", state.actions.length > band.actions);
    }
  };

  const clampStateAttribute = (key: AttributeKey, rawValue: number) => {
    if (!state) return 0;
    const info = options.getInfo();
    if (key === "FE") { state.attributes.FE = 0; return 0; }
    let min = 0, max = 999;
    if (PHYSICAL_KEYS.includes(key as PhysicalKey)) {
      const bounds = computeBounds(state.size, state.material);
      min = bounds[key as PhysicalKey].min;
      max = bounds[key as PhysicalKey].max;
    } else if (MENTAL_KEYS.includes(key as MentalKey)) {
      max = getMentalMax(info)[key as MentalKey];
    }
    const next = Math.max(min, Math.min(max, Math.floor(Number(rawValue) || 0)));
    state.attributes[key] = next;
    return next;
  };

  const handleClick = (event: Event) => {
    if (!state || !card) return;
    const target = (event.target as Element | null)?.closest<HTMLElement>("[data-action]");
    if (!target || !card.contains(target)) return;
    const action = target.dataset.action || "";
    switch (action) {
      case "close": close(); break;
      case "prev": goToStep(state.step - 1); break;
      case "next": goToStep(state.step + 1); break;
      case "goto": {
        const index = parseInt(target.dataset.step || "", 10);
        if (Number.isFinite(index)) goToStep(index);
        break;
      }
      case "apply": applyWizard(); break;
      case "rune-step": {
        const rune = target.dataset.rune as RuneKey | undefined;
        if (!rune || !RUNE_KEYS.includes(rune)) break;
        const delta = parseInt(target.dataset.delta || "0", 10) || 0;
        if (delta > 0 && totalRunes(state.runes) >= 6) break;
        state.runes[rune] = clampInt((state.runes[rune] || 0) + delta, 0, 6);
        if (totalRunes(state.runes) > 6) state.runes[rune] = Math.max(0, state.runes[rune] - (totalRunes(state.runes) - 6));
        render();
        break;
      }
      case "sigil-step": {
        const delta = parseInt(target.dataset.delta || "0", 10) || 0;
        state.sigils = clampInt(state.sigils + delta, 0, 18);
        render();
        break;
      }
      case "attr-step": {
        const key = target.dataset.attr as AttributeKey | undefined;
        if (!key) break;
        const delta = parseInt(target.dataset.delta || "0", 10) || 0;
        clampStateAttribute(key, (Number(state.attributes[key]) || 0) + delta);
        render();
        break;
      }
      case "toggle-trait": {
        const name = target.dataset.trait || "";
        const trait = MINION_TRAITS.find(entry => entry.name === name);
        if (!trait) break;
        if (state.traitNames.includes(name)) state.traitNames = state.traitNames.filter(entry => entry !== name);
        else if (meetsRuneReq(trait, state.runes)) state.traitNames = [...state.traitNames, name];
        render();
        break;
      }
      case "add-skill":
        state.skills.push({ id: newId("mskill"), name: "", value: 0, notes: "" });
        render();
        window.setTimeout(() => {
          const inputs = card.querySelectorAll<HTMLInputElement>("[data-skill-field='name']");
          inputs[inputs.length - 1]?.focus();
        }, 0);
        break;
      case "remove-skill": {
        const id = target.dataset.skillId || "";
        state.skills = state.skills.filter(skill => skill.id !== id);
        render();
        break;
      }
      case "add-action": {
        const ccd = computeCcd(state);
        if (state.actions.length >= ccd.band.actions) break;
        const kind: MinionActionEntry["kind"] = target.dataset.kind === "Habilidade" ? "Habilidade" : "Ataque";
        const damage = kind === "Ataque" ? actionSuggestedDamage(ccd.total, "melee").damage : "";
        state.actions.push({ id: newId("mact"), name: kind === "Ataque" ? "Ataque" : "Habilidade", kind, ...(kind === "Ataque" ? { attackType: "melee" as const } : {}), damage, damageType: "", range: "", notes: "" });
        render();
        break;
      }
      case "remove-action": {
        const id = target.dataset.actionId || "";
        state.actions = state.actions.filter(entry => entry.id !== id);
        render();
        break;
      }
      default: break;
    }
  };

  const handleInput = (event: Event) => {
    if (!state) return;
    const target = event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
    if (!target) return;
    const isChange = event.type === "change";
    const mfield = (target as HTMLElement).dataset.mfield as keyof MinionWizardState | undefined;
    if (mfield) {
      if (mfield === "sigilPenalty") {
        state.sigilPenalty = Math.max(0, Math.min(500, Math.floor(Number(target.value) || 0)));
        if (isChange && target.dataset.mrerender === "true") render();
        return;
      }
      if (mfield === "kind") {
        state.kind = target.value === "Invocação" ? "Invocação" : "Minion";
        render();
        return;
      }
      if (mfield === "size" || mfield === "material" || mfield === "timeTier" || mfield === "linkedMagicId") {
        if (mfield === "size") state.size = getSize(target.value).name;
        if (mfield === "material") state.material = getMaterial(target.value).id;
        if (mfield === "timeTier") state.timeTier = getTimeTier(target.value).id;
        if (mfield === "linkedMagicId") state.linkedMagicId = target.value;
        if (mfield === "size" || mfield === "material") syncAttributesWithBounds(state, options.getInfo());
        render();
        return;
      }
      if (mfield === "name" || mfield === "concept" || mfield === "source" || mfield === "notes") {
        state[mfield] = target.value;
        return;
      }
      return;
    }
    const attrInput = (target as HTMLElement).dataset.attrInput as AttributeKey | undefined;
    if (attrInput) {
      if (isChange) {
        clampStateAttribute(attrInput, Number(target.value) || 0);
        render();
      } else if (Object.prototype.hasOwnProperty.call(state.attributes, attrInput)) {
        state.attributes[attrInput] = Math.max(0, Math.floor(Number(target.value) || 0));
      }
      return;
    }
    const skillId = (target as HTMLElement).dataset.skillId;
    const skillField = (target as HTMLElement).dataset.skillField as "name" | "value" | "notes" | undefined;
    if (skillId && skillField) {
      const skill = state.skills.find(entry => entry.id === skillId);
      if (!skill) return;
      if (skillField === "value") skill.value = Math.max(0, Math.min(400, Math.floor(Number(target.value) || 0)));
      else skill[skillField] = target.value;
      updateActionSkillBudgets();
      return;
    }
    const actionId = (target as HTMLElement).dataset.actionId;
    const actionField = (target as HTMLElement).dataset.actionField as keyof MinionActionEntry | undefined;
    if (actionId && actionField) {
      const entry = state.actions.find(item => item.id === actionId);
      if (!entry) return;
      if (actionField === "kind") {
        entry.kind = target.value === "Habilidade" ? "Habilidade" : "Ataque";
        if (entry.kind === "Ataque") {
          entry.attackType = entry.attackType || "melee";
          if (!entry.damage) entry.damage = actionSuggestedDamage(computeCcd(state).total, entry.attackType).damage;
        } else {
          delete entry.attackType;
        }
        render();
        return;
      }
      if (actionField === "attackType") {
        const ccdTotal = computeCcd(state).total;
        const oldSuggested = actionSuggestedDamage(ccdTotal, entry.attackType || "melee").damage;
        const nextType = getAttackType(target.value).id;
        entry.attackType = nextType;
        if (!entry.damage || entry.damage === oldSuggested) entry.damage = actionSuggestedDamage(ccdTotal, nextType).damage;
        render();
        return;
      }
      if (actionField === "name" || actionField === "damage" || actionField === "damageType" || actionField === "range" || actionField === "notes") {
        entry[actionField] = target.value;
      }
    }
  };

  card?.addEventListener("click", handleClick);
  card?.addEventListener("input", handleInput);
  card?.addEventListener("change", handleInput);
  modal?.addEventListener("click", event => { if (event.target === modal) close(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape" && isOpen()) close(); });

  return { open, close };
}
