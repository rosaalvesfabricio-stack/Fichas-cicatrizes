import type { MagicEntry } from "./character";

/**
 * Assistente de criação de Fórmulas Arcanas — regras do Manual (v0.9).
 *
 * Estrutura em etapas: Identidade (alfabeto), Caminho e Sigilos, Runas,
 * Efeito e Parâmetros, Dificuldade/PPD/Custo e Revisão. Ao concluir, devolve
 * uma MagicEntry completa (tipo Arcana) para ser adicionada ao grimório.
 */

const ARCANE_STEPS = [
  { id: "identity", title: "Identidade da Fórmula", short: "Identidade" },
  { id: "sigils", title: "Caminho e Sigilos", short: "Sigilos" },
  { id: "runes", title: "Runas", short: "Runas" },
  { id: "effect", title: "Efeito e Parâmetros", short: "Efeito" },
  { id: "tuning", title: "Dificuldade, PPD e Custo", short: "Ajustes" },
  { id: "review", title: "Revisão da Fórmula", short: "Revisão" }
] as const;

const LAST_ARCANE_STEP = ARCANE_STEPS.length - 1;

/* ------------------------------------------------------------------ */
/* Caminhos, elementos e níveis                                        */
/* ------------------------------------------------------------------ */

type ArcanePath = "organic" | "mineral" | "elemental";

interface ArcanePathInfo {
  id: ArcanePath;
  label: string;
  icon: string;
  description: string;
}

const ARCANE_PATHS: ArcanePathInfo[] = [
  {
    id: "organic",
    label: "Orgânico",
    icon: "🫀",
    description:
      "Tecidos, fluidos e estruturas de seres vivos. A penalidade depende da periculosidade e do impacto direto sobre a vida."
  },
  {
    id: "mineral",
    label: "Mineral",
    icon: "⛏",
    description:
      "Pedras, metais, cristais e minerais mágicos. A penalidade depende da raridade e da composição mágica."
  },
  {
    id: "elemental",
    label: "Elemental",
    icon: "🔥",
    description:
      "Forças puras da natureza e energias. A penalidade depende da instabilidade, periculosidade e dificuldade de controle."
  }
];

const LEVEL_PENALTIES: Record<number, number> = {
  1: -40,
  2: -50,
  3: -65,
  4: -80,
  5: -90
};

const PATH_ELEMENTS: Record<ArcanePath, Array<{ name: string; level: number; penalty: number }>> = {
  organic: [
    { name: "Sangue", level: 1, penalty: -40 },
    { name: "Folhas", level: 1, penalty: -40 },
    { name: "Unhas", level: 1, penalty: -40 },
    { name: "Pele", level: 1, penalty: -40 },
    { name: "Músculo", level: 2, penalty: -50 },
    { name: "Carne", level: 2, penalty: -50 },
    { name: "Madeira viva", level: 2, penalty: -50 },
    { name: "Ossos", level: 3, penalty: -65 },
    { name: "Nervos", level: 4, penalty: -80 },
    { name: "Olhos", level: 4, penalty: -80 },
    { name: "Musgo negro", level: 4, penalty: -80 },
    { name: "Órgãos vitais", level: 5, penalty: -90 },
    { name: "Venenos exóticos", level: 5, penalty: -90 }
  ],
  mineral: [
    { name: "Argila", level: 1, penalty: -40 },
    { name: "Areia", level: 1, penalty: -40 },
    { name: "Terra", level: 1, penalty: -40 },
    { name: "Pedra", level: 1, penalty: -40 },
    { name: "Ferro", level: 2, penalty: -50 },
    { name: "Cobre", level: 2, penalty: -50 },
    { name: "Calcário", level: 2, penalty: -50 },
    { name: "Prata", level: 3, penalty: -65 },
    { name: "Ouro", level: 3, penalty: -65 },
    { name: "Cristal comum", level: 3, penalty: -65 },
    { name: "Obsidiana", level: 3, penalty: -65 },
    { name: "Gemas raras", level: 4, penalty: -80 },
    { name: "Cristais exóticos", level: 4, penalty: -80 },
    { name: "Platina", level: 5, penalty: -90 },
    { name: "Inflamol", level: 5, penalty: -90 },
    { name: "Vulcan", level: 5, penalty: -90 },
    { name: "Minerais mágicos lendários", level: 5, penalty: -90 }
  ],
  elemental: [
    { name: "Água", level: 1, penalty: -40 },
    { name: "Calor", level: 1, penalty: -40 },
    { name: "Frio", level: 1, penalty: -40 },
    { name: "Ar", level: 2, penalty: -50 },
    { name: "Som", level: 2, penalty: -50 },
    { name: "Luz", level: 2, penalty: -50 },
    { name: "Fogo", level: 3, penalty: -65 },
    { name: "Eletricidade", level: 3, penalty: -65 },
    { name: "Relâmpago", level: 4, penalty: -80 },
    { name: "Energias exóticas", level: 4, penalty: -80 },
    { name: "Pecados", level: 4, penalty: -80 },
    { name: "Energia pura dos Eixos", level: 5, penalty: -90 }
  ]
};

/* ------------------------------------------------------------------ */
/* Alfabetos rúnicos                                                   */
/* ------------------------------------------------------------------ */

type AlphabetId = "ocidental" | "novo" | "tradicional";

interface AlphabetDef {
  id: AlphabetId;
  name: string;
  difficultyMod: number;
  maxSigilsPerRune: number;
  maxSigilsTotal: number | null;
  maxRunes: number;
  timeMultiplier: number;
  bonus: string;
  limitations: string;
}

const ALPHABETS: AlphabetDef[] = [
  {
    id: "ocidental",
    name: "Ocidental Antigo",
    difficultyMod: -40,
    maxSigilsPerRune: 2,
    maxSigilsTotal: 3,
    maxRunes: 3,
    timeMultiplier: 1,
    bonus: "-40 de dificuldade em todas as fórmulas escritas neste alfabeto.",
    limitations: "Até 2 sigilos por runa (máximo de 3 sigilos no feitiço) e até 3 runas por feitiço."
  },
  {
    id: "novo",
    name: "Novo Arcano",
    difficultyMod: 0,
    maxSigilsPerRune: 3,
    maxSigilsTotal: null,
    maxRunes: 4,
    timeMultiplier: 0.5,
    bonus: "Metade do tempo comum de escrita e memorização.",
    limitations: "Até 3 sigilos por runa e até 4 runas por feitiço."
  },
  {
    id: "tradicional",
    name: "Alfabeto Tradicional",
    difficultyMod: 0,
    maxSigilsPerRune: 3,
    maxSigilsTotal: null,
    maxRunes: 6,
    timeMultiplier: 1,
    bonus: "Sem penalidades extras de alfabeto.",
    limitations: "Até 3 sigilos por runa e até 6 runas por feitiço."
  }
];

const DEFAULT_ALPHABET: AlphabetId = "tradicional";

/* ------------------------------------------------------------------ */
/* As quatro runas                                                     */
/* ------------------------------------------------------------------ */

type RuneId = "moldar" | "mover" | "aumentar" | "diminuir";

const RUNE_IDS: RuneId[] = ["moldar", "mover", "aumentar", "diminuir"];

interface RuneInfo {
  name: string;
  icon: string;
  description: string;
  progression: string[];
}

const RUNES_INFO: Record<RuneId, RuneInfo> = {
  moldar: {
    name: "Moldar",
    icon: "✎",
    description:
      "Altera a forma ou as propriedades de algo, substitui um elemento por outro, força-o a agir de modo distinto ou separa e transmuta sua estrutura.",
    progression: [
      "",
      "Forma rústica (ex.: argila → tijolo)",
      "Forma funcional (ex.: ferro → ferramenta)",
      "Forma precisa (ex.: cobre → moeda perfeita)",
      "Transmutação simples (ex.: pedra → vidro)",
      "Escultura detalhada (ex.: mármore → estátua)",
      "Criação complexa (ex.: vulcan → arma lendária)"
    ]
  },
  mover: {
    name: "Mover",
    icon: "➜",
    description:
      "Permite que os elementos transitem do ponto A ao ponto B, seja no lançamento de uma magia ofensiva ou em efeitos de deslocamento (levitação, impulso).",
    progression: [
      "",
      "Velocidade de caminhada (9 m/turno)",
      "Velocidade de corrida (18 m/turno)",
      "Velocidade de cavalo (36 m/turno)",
      "Velocidade de flecha (72 m/turno)",
      "Velocidade incrível (144 m/turno)",
      "Velocidade sobrenatural (288 m+/turno)"
    ]
  },
  aumentar: {
    name: "Aumentar",
    icon: "⤢",
    description:
      "Aumenta o tamanho, dobra a quantidade ou intensifica propriedades de um elemento (também chamada de Ampliar).",
    progression: [
      "",
      "+0,5x tamanho (ex.: faca → adaga)",
      "+1x (total 1,5x; ex.: adaga média)",
      "+2x (total 3,5x; ex.: espada curta)",
      "+4x (total 7,5x; ex.: espada longa)",
      "+8x (total 15,5x; ex.: lança colossal)",
      "+16x (total 31,5x; ex.: muralha)"
    ]
  },
  diminuir: {
    name: "Diminuir",
    icon: "⤡",
    description:
      "O oposto de Aumentar: diminui o tamanho, a quantidade ou enfraquece as propriedades de um elemento.",
    progression: [
      "",
      "-0,25x (ex.: espada → adaga)",
      "-0,125x (ex.: adaga pequena)",
      "-0,0625x (ex.: faca)",
      "-0,03125x (ex.: lasca)",
      "-0,015625x (ex.: pó grosso)",
      "-0,0078125x (ex.: pó fino)"
    ]
  }
};

/** Penalidade adicional por quantidade total de runas no feitiço (índice 0..6). */
const RUNE_PENALTIES = [0, 0, -15, -30, -50, -70, -90];

/* ------------------------------------------------------------------ */
/* Tempo de conjuração, PPD e dano                                     */
/* ------------------------------------------------------------------ */

interface CastTimeTier {
  id: string;
  label: string;
  totalLabel: string;
  ppd: number;
  /** Redução da dificuldade (valor positivo: facilita o teste). */
  reduction: number;
}

const CAST_TIME_TIERS: CastTimeTier[] = [
  { id: "5s", label: "Sem tempo adicional", totalLabel: "5 s", ppd: 2, reduction: 0 },
  { id: "1min", label: "1 minuto", totalLabel: "1 minuto", ppd: 6, reduction: 20 },
  { id: "10min", label: "10 minutos", totalLabel: "10 minutos", ppd: 13, reduction: 50 },
  { id: "1h", label: "1 hora", totalLabel: "1 hora", ppd: 24, reduction: 80 },
  { id: "1day", label: "1 dia", totalLabel: "1 dia", ppd: 40, reduction: 120 },
  { id: "1week", label: "1 semana", totalLabel: "1 semana", ppd: 62, reduction: 200 }
];

const PPD_BY_RUNES = [0, 2, 5, 10, 20, 40, 80];
const PPD_BY_SIGILS = [0, 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78, 80, 80, 80, 80, 80, 80];

const DAMAGE_BANDS: Array<{ max: number; dice: string; note: string }> = [
  { max: 4, dice: "1d8", note: "Impacto mínimo" },
  { max: 8, dice: "2d4", note: "Muito leve" },
  { max: 12, dice: "2d6", note: "Leve" },
  { max: 18, dice: "3d4", note: "Leve consistente" },
  { max: 24, dice: "3d6", note: "Forma confiável" },
  { max: 30, dice: "4d4", note: "Estabilidade" },
  { max: 36, dice: "4d6", note: "Já ameaça alvos múltiplos" },
  { max: 44, dice: "5d4", note: "Dano técnico" },
  { max: 50, dice: "5d6", note: "Magia forte" },
  { max: 58, dice: "6d6", note: "Dano concentrado" },
  { max: 66, dice: "6d8", note: "Nível perigoso" },
  { max: 76, dice: "8d6", note: "Alto poder" },
  { max: 84, dice: "8d8", note: "Muito destrutiva" },
  { max: 94, dice: "10d6", note: "Potência elevada" },
  { max: 104, dice: "10d8", note: "Tremenda" },
  { max: 116, dice: "12d8", note: "Excepcional" },
  { max: 126, dice: "12d10", note: "Brutal" },
  { max: 140, dice: "16d10", note: "Desoladora" },
  { max: 150, dice: "20d10", note: "Massacrante" },
  { max: Infinity, dice: "24d12", note: "Catastrófica" }
];

/* ------------------------------------------------------------------ */
/* Estado do assistente                                                */
/* ------------------------------------------------------------------ */

interface SigilEntry {
  name: string;
  path: ArcanePath;
  level: number;
  penalty: number;
  count: number;
  custom?: boolean;
}

interface ArcaneWizardState {
  step: number;
  name: string;
  alphabet: AlphabetId;
  source: string;
  notes: string;
  activePath: ArcanePath;
  sigils: SigilEntry[];
  customSigilName: string;
  customSigilPath: ArcanePath;
  customSigilLevel: number;
  runes: Record<RuneId, number>;
  effect: string;
  damageType: string;
  dealsDamage: boolean;
  targetsCount: string;
  durationMode: "indefinida" | "turnos";
  durationTurns: string;
  sustainedDamage: boolean;
  sustainedTurns: string;
  timeTier: string;
  resistance: string;
  components: string;
  requirements: string;
  limitations: string;
  difficultyAdjust: string;
  notice: string;
}

export interface ArcaneWizardInfo {
  arcaneSkillTotal: number;
  formulasUsed: number;
  formulasMax: number;
  edu: number;
  sigilsCurrent: number;
  sigilsMax: number;
}

export interface ArcaneWizardOptions {
  getInfo: () => ArcaneWizardInfo;
  onCreate: (magic: MagicEntry) => void;
}

function buildInitialState(): ArcaneWizardState {
  return {
    step: 0,
    name: "",
    alphabet: DEFAULT_ALPHABET,
    source: "",
    notes: "",
    activePath: "organic",
    sigils: [],
    customSigilName: "",
    customSigilPath: "organic",
    customSigilLevel: 1,
    runes: { moldar: 0, mover: 0, aumentar: 0, diminuir: 0 },
    effect: "",
    damageType: "",
    dealsDamage: true,
    targetsCount: "1",
    durationMode: "indefinida",
    durationTurns: "1",
    sustainedDamage: false,
    sustainedTurns: "1",
    timeTier: "5s",
    resistance: "",
    components: "",
    requirements: "",
    limitations: "",
    difficultyAdjust: "",
    notice: ""
  };
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function escA(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function normalizeKey(value: string): string {
  return String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function clampInt(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function formatSigned(value: number): string {
  return value > 0 ? `+${value}` : String(value);
}

function parseSignedInt(value: string): number {
  const clean = String(value ?? "").trim().replace(/[−–—]/g, "-").replace(/[^0-9+-]/g, "");
  if (!clean) return 0;
  const parsed = Number.parseInt(clean, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

function parsePositiveInt(value: string, fallback = 1): number {
  const parsed = Number.parseInt(String(value ?? "").replace(/[^0-9]/g, ""), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function pathLabel(path: ArcanePath): string {
  return ARCANE_PATHS.find((entry) => entry.id === path)?.label || path;
}

function getAlphabetById(id: AlphabetId): AlphabetDef {
  return ALPHABETS.find((entry) => entry.id === id) || ALPHABETS[ALPHABETS.length - 1];
}

function getTimeTier(id: string): CastTimeTier {
  return CAST_TIME_TIERS.find((entry) => entry.id === id) || CAST_TIME_TIERS[0];
}

function totalSigils(state: ArcaneWizardState): number {
  return state.sigils.reduce((acc, entry) => acc + Math.max(0, Math.floor(entry.count || 0)), 0);
}

function totalRunes(state: ArcaneWizardState): number {
  return RUNE_IDS.reduce((acc, id) => acc + Math.max(0, Math.floor(Number(state.runes[id]) || 0)), 0);
}

function pathSigilCount(state: ArcaneWizardState, path: ArcanePath): number {
  return state.sigils
    .filter((entry) => entry.path === path)
    .reduce((acc, entry) => acc + Math.max(0, Math.floor(entry.count || 0)), 0);
}

function runePenaltyFor(count: number): number {
  if (count <= 0) return 0;
  return RUNE_PENALTIES[Math.min(6, count)] ?? RUNE_PENALTIES[6];
}

function formulaCostRunes(count: number): number {
  if (count <= 0) return 0;
  if (count === 1) return 15;
  if (count === 2) return 30;
  if (count === 3) return 60;
  if (count === 4) return 110;
  if (count === 5) return 200;
  return 350;
}

function formulaCostSigils(count: number): number {
  if (count <= 0) return 0;
  if (count === 1) return 10;
  if (count === 2) return 20;
  if (count === 3) return 35;
  if (count === 4) return 55;
  if (count === 5) return 85;
  return 85 + (count - 5) * 35;
}

function formatMinutes(totalMinutes: number): string {
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes > 0 ? `${hours} h ${minutes} min` : `${hours} h`;
}

function buildSigilPhrase(entries: SigilEntry[]): string {
  const parts = entries
    .filter((entry) => entry.count > 0)
    .map((entry) => `${entry.count} ${entry.count === 1 ? "sigilo" : "sigilos"} de ${entry.name}`);
  if (!parts.length) return "";
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`;
}

function buildRunePhrase(state: ArcaneWizardState): string {
  const parts: string[] = [];
  for (const id of RUNE_IDS) {
    const count = Math.max(0, Math.floor(Number(state.runes[id]) || 0));
    if (count <= 0) continue;
    parts.push(`${count} ${count === 1 ? "runa" : "runas"} de ${RUNES_INFO[id].name}`);
  }
  if (!parts.length) return "";
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`;
}

function buildFormulaText(state: ArcaneWizardState): string {
  const sigilText = buildSigilPhrase(state.sigils);
  const runeText = buildRunePhrase(state);
  return [sigilText, runeText].filter(Boolean).join(" e ");
}

function describeSigilsDetailed(entries: SigilEntry[]): string {
  const parts = entries
    .filter((entry) => entry.count > 0)
    .map(
      (entry) =>
        `${entry.count} ${entry.count === 1 ? "sigilo" : "sigilos"} de ${entry.name} (${pathLabel(entry.path)}, nível ${entry.level}, ${formatSigned(entry.penalty)}% de sucesso)`
    );
  if (!parts.length) return "";
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`;
}

function describeElementsDetailed(entries: SigilEntry[]): string {
  return entries
    .filter((entry) => entry.count > 0)
    .map((entry) => `${entry.name} (${pathLabel(entry.path)}, nível ${entry.level}, ${formatSigned(entry.penalty)}%)`)
    .join("; ");
}

function describeRunesDetailed(state: ArcaneWizardState): string {
  const phrase = buildRunePhrase(state);
  const total = totalRunes(state);
  if (!phrase) return "";
  return `${phrase} (${total} ${total === 1 ? "runa" : "runas"} • penalidade ${formatSigned(runePenaltyFor(total))})`;
}

/* ------------------------------------------------------------------ */
/* Cálculo de dificuldade                                              */
/* ------------------------------------------------------------------ */

interface DifficultyLine {
  label: string;
  detail: string;
  value: number;
}

interface DifficultyResult {
  total: number;
  auto: number;
  manual: number;
  lines: DifficultyLine[];
  sigilPenalty: number;
  runePenalty: number;
  alphabetPenalty: number;
  timeBenefit: number;
}

function computeDifficulty(state: ArcaneWizardState): DifficultyResult {
  const lines: DifficultyLine[] = [];
  let sigilPenalty = 0;
  const entries = state.sigils.filter((entry) => entry.count > 0);

  if (entries.length) {
    let principal = entries[0];
    for (const entry of entries) {
      if (Math.abs(entry.penalty) > Math.abs(principal.penalty)) principal = entry;
    }
    for (const entry of entries) {
      if (entry === principal) {
        lines.push({
          label: `Elemento principal: ${entry.name} (${pathLabel(entry.path)}, nível ${entry.level})`,
          detail: "penalidade base do elemento",
          value: entry.penalty
        });
        sigilPenalty += entry.penalty;
      } else if (entry.path === principal.path) {
        const rawHalf = Math.abs(entry.penalty) / 2;
        const half = -Math.round(rawHalf / 5) * 5;
        lines.push({
          label: `Elemento adicional: ${entry.name} (nível ${entry.level})`,
          detail: `mesmo Caminho de ${principal.name}: metade da penalidade normal (arredondada para múltiplo de 5)`,
          value: half
        });
        sigilPenalty += half;
      } else {
        lines.push({
          label: `Elemento adicional: ${entry.name} (nível ${entry.level})`,
          detail: "outro Caminho: penalidade integral",
          value: entry.penalty
        });
        sigilPenalty += entry.penalty;
      }
      if (entry.count > 1) {
        const repeated = -(entry.count - 1) * 5;
        lines.push({
          label: `Repetição de ${entry.name} (${entry.count - 1}×)`,
          detail: "-5 de dificuldade por sigilo repetido do mesmo elemento",
          value: repeated
        });
        sigilPenalty += repeated;
      }
    }
  }

  const runes = totalRunes(state);
  const runePenalty = runePenaltyFor(runes);
  if (runes > 0) {
    lines.push({
      label: `Runas (${runes})`,
      detail: "penalidade adicional pela quantidade total de runas",
      value: runePenalty
    });
  }

  const alphabet = getAlphabetById(state.alphabet);
  const alphabetPenalty = alphabet.difficultyMod;
  if (alphabetPenalty !== 0) {
    lines.push({
      label: `Alfabeto ${alphabet.name}`,
      detail: "penalidade própria do alfabeto",
      value: alphabetPenalty
    });
  }

  const tier = getTimeTier(state.timeTier);
  const timeBenefit = tier.reduction;
  if (timeBenefit !== 0) {
    lines.push({
      label: `Tempo de conjuração (${tier.label})`,
      detail: `reduz a dificuldade em ${timeBenefit}`,
      value: timeBenefit
    });
  }

  const manual = parseSignedInt(state.difficultyAdjust);
  if (manual !== 0) {
    lines.push({
      label: "Ajuste manual",
      detail: "elevação do mesmo elemento (-20 por degrau), feitos, itens ou outros modificadores",
      value: manual
    });
  }

  const auto = sigilPenalty + runePenalty + alphabetPenalty + timeBenefit;
  const total = auto + manual;
  return { total, auto, manual, lines, sigilPenalty, runePenalty, alphabetPenalty, timeBenefit };
}

function successChanceFrom(info: ArcaneWizardInfo, difficultyTotal: number): number {
  return Math.max(0, Math.min(100, Math.round(info.arcaneSkillTotal + difficultyTotal)));
}

/* ------------------------------------------------------------------ */
/* Limites do alfabeto                                                 */
/* ------------------------------------------------------------------ */

function getLimitIssues(state: ArcaneWizardState): string[] {
  const issues: string[] = [];
  const alphabet = getAlphabetById(state.alphabet);
  const runes = totalRunes(state);
  const sigils = totalSigils(state);

  if (runes > alphabet.maxRunes) {
    issues.push(
      `${alphabet.name} permite até ${alphabet.maxRunes} runas por feitiço (atual: ${runes}).`
    );
  }
  if (alphabet.maxSigilsTotal !== null && sigils > alphabet.maxSigilsTotal) {
    issues.push(
      `${alphabet.name} permite no máximo ${alphabet.maxSigilsTotal} sigilos no feitiço (atual: ${sigils}).`
    );
  }
  if (sigils > 0) {
    const capacity = runes * alphabet.maxSigilsPerRune;
    if (sigils > capacity) {
      if (runes <= 0) {
        const needed = Math.ceil(sigils / alphabet.maxSigilsPerRune);
        issues.push(
          `${alphabet.name} permite até ${alphabet.maxSigilsPerRune} sigilos por runa; com ${sigils} sigilo(s), use pelo menos ${needed} runa(s) (atual: 0).`
        );
      } else {
        issues.push(
          `${alphabet.name} permite até ${alphabet.maxSigilsPerRune} sigilos por runa; com ${runes} runa(s), cabem até ${capacity} sigilo(s) (atual: ${sigils}).`
        );
      }
    }
  }
  return issues;
}

/* ------------------------------------------------------------------ */
/* Distância, área e duração                                           */
/* ------------------------------------------------------------------ */

function getRangeInfo(state: ArcaneWizardState): { value: string; detail: string } {
  const mover = Math.max(0, Math.floor(Number(state.runes.mover) || 0));
  if (mover <= 0) {
    return {
      value: "Toque",
      detail:
        "Toda magia parte do conjurador e, por padrão, sua origem é sempre toque. Só deixa de ser toque com uma runa de Mover."
    };
  }
  const capped = Math.min(6, mover);
  const speeds = [0, 9, 18, 36, 72, 144, 288];
  const meters = speeds[capped];
  const speedText = RUNES_INFO.mover.progression[capped];
  return {
    value: `${meters}${mover >= 6 ? "+" : ""} m`,
    detail: `Alcance máximo igual à velocidade de ${mover} runa(s) de Mover: ${speedText}.`
  };
}

function getAreaInfo(state: ArcaneWizardState): { value: string; detail: string } {
  const sigils = totalSigils(state);
  const runes = totalRunes(state);
  const aumentar = Math.max(0, Math.floor(Number(state.runes.aumentar) || 0));
  const diminuir = Math.max(0, Math.floor(Number(state.runes.diminuir) || 0));
  const moldar = Math.max(0, Math.floor(Number(state.runes.moldar) || 0));

  let baseLabel: string;
  if (sigils <= 0) baseLabel = "Sem sigilos — a área depende dos sigilos usados.";
  else if (sigils === 1) baseLabel = "Pequena — até o tamanho de uma pessoa (ou menos) [1 sigilo]";
  else if (sigils === 2) baseLabel = "Média — de uma carroça a um quarto completo [2 sigilos]";
  else baseLabel = "Grande — até uma casa inteira [3 sigilos]";

  const extraSigils = Math.max(0, sigils - 3);
  const extraRunes = Math.max(0, runes - 3);
  const doublings = extraSigils + extraRunes;
  const base = sigils > 0 && doublings > 0
    ? `${baseLabel.replace(/ \[\d+ sigilos?\]$/, "")} ×${Math.pow(2, doublings)} [${doublings} ${doublings === 1 ? "dobra" : "dobras"}]`
    : baseLabel;

  const notes: string[] = [];
  if (sigils > 0 && doublings > 0) {
    const parts: string[] = [];
    if (extraSigils > 0) parts.push(`${extraSigils} sigilo(s) acima de 3`);
    if (extraRunes > 0) parts.push(`${extraRunes} runa(s) acima de 3`);
    notes.push(`Escala dobrada ${doublings}× (${parts.join(" + ")}): ×${Math.pow(2, doublings)}`);
  }
  if (aumentar > 0) {
    notes.push(`Aumentar ×${aumentar}: ${RUNES_INFO.aumentar.progression[Math.min(6, aumentar)]}`);
  }
  if (diminuir > 0) {
    notes.push(`Diminuir ×${diminuir}: ${RUNES_INFO.diminuir.progression[Math.min(6, diminuir)]}`);
  }
  if (moldar > 0) {
    notes.push(`Moldar ×${moldar}: ${RUNES_INFO.moldar.progression[Math.min(6, moldar)]}`);
  }
  return {
    value: base,
    detail: notes.length ? notes.join(". ") + "." : "A área de efeito é definida primeiramente pelo número de sigilos."
  };
}

function getDurationInfo(state: ArcaneWizardState): string {
  if (state.durationMode === "turnos") {
    const turns = parsePositiveInt(state.durationTurns, 1);
    return `${turns} ${turns === 1 ? "turno" : "turnos"}`;
  }
  return "Indefinida";
}

/* ------------------------------------------------------------------ */
/* PPD e dano                                                          */
/* ------------------------------------------------------------------ */

interface PpdResult {
  runePpd: number;
  sigilPpd: number;
  timePpd: number;
  timeTier: CastTimeTier;
  base: number;
  targets: number;
  perTarget: number;
  sustainedTurns: number;
  perTurn: number;
  aumentarRunes: number;
  baseBandIndex: number;
  bandIndex: number;
  dice: string;
  bandRange: string;
  bandNote: string;
  damageText: string;
  breakdown: string;
}

function damageBandRange(index: number): string {
  if (index < 0 || index >= DAMAGE_BANDS.length) return "—";
  const min = index === 0 ? 1 : DAMAGE_BANDS[index - 1].max + 1;
  const max = DAMAGE_BANDS[index].max;
  return max === Infinity ? `${min}+` : `${min}-${max}`;
}

function computePpd(state: ArcaneWizardState): PpdResult {
  const runes = totalRunes(state);
  const sigils = totalSigils(state);
  const tier = getTimeTier(state.timeTier);
  const runePpd = runes <= 0 ? 0 : PPD_BY_RUNES[Math.min(6, runes)] ?? 0;
  const sigilPpd = sigils <= 0 ? 0 : PPD_BY_SIGILS[Math.min(18, sigils)] ?? 80;
  const timePpd = tier.ppd;
  const base = runePpd + sigilPpd + timePpd;

  const targets = Math.max(1, parsePositiveInt(state.targetsCount, 1));
  const perTarget = targets > 1 ? Math.floor(base / targets) : base;

  let sustainedTurns = 1;
  if (state.sustainedDamage) {
    if (state.durationMode === "turnos") sustainedTurns = Math.max(1, parsePositiveInt(state.durationTurns, 1));
    else sustainedTurns = Math.max(1, parsePositiveInt(state.sustainedTurns, 1));
  }
  const perTurn = sustainedTurns > 1 ? Math.floor(perTarget / sustainedTurns) : perTarget;

  const aumentarRunes = Math.max(0, Math.floor(Number(state.runes.aumentar) || 0));
  let baseBandIndex = -1;
  if (perTurn > 0) {
    baseBandIndex = DAMAGE_BANDS.findIndex((band) => perTurn <= band.max);
  }
  let bandIndex = baseBandIndex;
  if (bandIndex >= 0) bandIndex = Math.max(0, bandIndex - aumentarRunes);

  const band = bandIndex >= 0 ? DAMAGE_BANDS[bandIndex] : null;
  const dice = band ? band.dice : "";
  const bandRange = band ? damageBandRange(bandIndex) : "—";
  const bandNote = band ? band.note : "—";
  const type = state.damageType.trim();
  const damageText = dice ? `${dice}${type ? ` de dano ${type}` : " de dano"}` : "";

  const lines: string[] = [
    `Runas (${runes}): +${runePpd} PPD`,
    `Sigilos (${sigils}): +${sigilPpd} PPD`,
    `Tempo (${tier.label}): +${timePpd} PPD`,
    `PPD total: ${base}`
  ];
  if (targets > 1) {
    lines.push(`Múltiplos alvos (${targets}): ${base} ÷ ${targets} = ${perTarget} PPD por alvo`);
  }
  if (sustainedTurns > 1) {
    lines.push(
      `Dano contínuo (${sustainedTurns} turnos): ${perTarget} ÷ ${sustainedTurns} = ${perTurn} PPD por turno/alvo`
    );
  }
  if (band) {
    const baseBand = DAMAGE_BANDS[baseBandIndex];
    lines.push(
      `Faixa de dano (PPD ${perTurn}): ${damageBandRange(baseBandIndex)} → ${baseBand.dice} (${baseBand.note})`
    );
    if (aumentarRunes > 0) {
      const clamped = baseBandIndex - aumentarRunes < 0 ? " (mínimo)" : "";
      lines.push(
        `Runas de Aumentar (${aumentarRunes}): -${aumentarRunes} faixa(s)${clamped} → ${bandRange} → ${dice} (${band.note})`
      );
    }
  } else {
    lines.push("PPD por alvo/turno insuficiente para o dano mínimo (1d8).");
  }

  return {
    runePpd,
    sigilPpd,
    timePpd,
    timeTier: tier,
    base,
    targets,
    perTarget,
    sustainedTurns,
    perTurn,
    aumentarRunes,
    baseBandIndex,
    bandIndex,
    dice,
    bandRange,
    bandNote,
    damageText,
    breakdown: lines.join("\n")
  };
}

function buildEffectText(state: ArcaneWizardState, ppd: PpdResult): string {
  const base = state.effect.trim();
  if (!state.dealsDamage || !ppd.dice) return base;
  if (base.toLowerCase().includes(ppd.dice.toLowerCase())) return base;
  const type = state.damageType.trim();
  const sentence = `Dano: ${ppd.dice}${type ? ` de dano ${type}` : " de dano"} (PPD ${ppd.perTurn}).`;
  return base ? `${base} ${sentence}` : sentence;
}

/* ------------------------------------------------------------------ */
/* Construção da MagicEntry                                            */
/* ------------------------------------------------------------------ */

function buildMagicEntry(state: ArcaneWizardState, info: ArcaneWizardInfo): MagicEntry {
  const alphabet = getAlphabetById(state.alphabet);
  const runes = totalRunes(state);
  const sigils = totalSigils(state);
  const runePenalty = runePenaltyFor(runes);
  const diff = computeDifficulty(state);
  const ppd = computePpd(state);
  const tier = getTimeTier(state.timeTier);
  const range = getRangeInfo(state);
  const area = getAreaInfo(state);
  const formulaCost = formulaCostRunes(runes) + formulaCostSigils(sigils);
  const baseMinutes = formulaCost;
  const prepMinutes = baseMinutes > 0 ? Math.max(1, Math.ceil(baseMinutes * alphabet.timeMultiplier)) : 0;

  const preparationTime =
    baseMinutes <= 0
      ? ""
      : alphabet.timeMultiplier < 1
        ? `${formatMinutes(prepMinutes)} de memorização (metade do tempo comum de ${formatMinutes(baseMinutes)})`
        : `${formatMinutes(prepMinutes)} de memorização (1 fórmula/min)`;

  const castingTime =
    tier.id === "5s"
      ? "5 s (mínimo)"
      : `5 s + ${tier.label.toLowerCase()} adicional (total: ${tier.totalLabel})`;

  const rangeText =
    Math.max(0, Math.floor(Number(state.runes.mover) || 0)) > 0
      ? `${range.value} (${Math.max(0, Math.floor(Number(state.runes.mover) || 0))} runa(s) de Mover)`
      : range.value;

  const paths = Array.from(new Set(state.sigils.filter((entry) => entry.count > 0).map((entry) => entry.path)));
  const pathText = paths.map((path) => pathLabel(path)).join(", ");
  const targets = Math.max(1, parsePositiveInt(state.targetsCount, 1));
  const chance = successChanceFrom(info, diff.total);
  const effectText = buildEffectText(state, ppd);
  const formulaText = buildFormulaText(state);
  const damage = state.dealsDamage && ppd.dice
    ? `${ppd.dice}${state.damageType.trim() ? ` — ${state.damageType.trim()}` : ""}`
    : "";

  return {
    id: `mg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: state.name.trim(),
    type: "Arcana",
    cost: formulaCost > 0 ? `${formulaCost} fórmulas` : "Fórmula arcana",
    effect: effectText,
    alphabet: alphabet.name,
    path: pathText,
    castingTime,
    preparationTime,
    range: rangeText,
    area: area.detail ? `${area.value}. ${area.detail}` : area.value,
    duration: getDurationInfo(state),
    targets: `${targets} ${targets === 1 ? "alvo" : "alvos"}`,
    sigils: describeSigilsDetailed(state.sigils),
    runes: describeRunesDetailed(state),
    elements: describeElementsDetailed(state.sigils),
    ppd: ppd.base > 0 ? String(ppd.base) : "",
    ppdDetails: ppd.breakdown,
    damage,
    difficulty: formatSigned(diff.total),
    resistance: state.resistance.trim(),
    components: state.components.trim(),
    requirements: state.requirements.trim(),
    limitations: state.limitations.trim(),
    formula: formulaText ? `${formulaText}. Custo total: ${formulaCost} fórmulas.` : "",
    notes: state.notes.trim(),
    source: state.source.trim(),
    successChance: `${chance}% (Arcano ${info.arcaneSkillTotal}% ${formatSigned(diff.total)})`
  };
}

/* ------------------------------------------------------------------ */
/* Componentes de interface                                            */
/* ------------------------------------------------------------------ */

function stepper(kind: string, attrs: Record<string, string>, count: number, minusDisabled = false): string {
  const attrText = Object.entries(attrs)
    .map(([key, value]) => ` data-${key}="${escA(value)}"`)
    .join("");
  return `
    <div class="arcane-stepper">
      <button type="button" class="arcane-step-btn" data-action="${kind}" data-delta="-1"${attrText} aria-label="Diminuir" ${count <= 0 || minusDisabled ? "disabled" : ""}>−</button>
      <span class="arcane-step-count" aria-live="polite">${count}</span>
      <button type="button" class="arcane-step-btn" data-action="${kind}" data-delta="1"${attrText} aria-label="Aumentar">+</button>
    </div>
  `;
}

function renderLimitWarnings(state: ArcaneWizardState): string {
  const issues = getLimitIssues(state);
  if (!issues.length) return "";
  return `<div class="wizard-warning" role="status"><strong>Limites do alfabeto:</strong><ul>${issues
    .map((issue) => `<li>${escA(issue)}</li>`)
    .join("")}</ul></div>`;
}

/* ------------------------------------------------------------------ */
/* Inicialização                                                       */
/* ------------------------------------------------------------------ */

export function initArcaneWizard(options: ArcaneWizardOptions): { open: () => void; close: () => void } {
  const modal = document.getElementById("arcane-wizard-modal");
  const card = document.getElementById("arcane-wizard-card");
  let state: ArcaneWizardState | null = null;
  let lastRenderedStep = -1;

  const isOpen = () => Boolean(modal && !modal.classList.contains("hidden"));

  const close = () => {
    modal?.classList.add("hidden");
    state = null;
    lastRenderedStep = -1;
  };

  const open = () => {
    if (!modal || !card) return;
    state = buildInitialState();
    lastRenderedStep = -1;
    modal.classList.remove("hidden");
    render();
    window.setTimeout(() => {
      (card.querySelector("#arcane-name") as HTMLInputElement | null)?.focus();
    }, 0);
  };

  /* -------------------- passo 1: identidade -------------------- */

  const renderIdentityStep = (info: ArcaneWizardInfo): string => {
    if (!state) return "";
    const alphabet = getAlphabetById(state.alphabet);
    return `
      <section class="wizard-section">
        <div class="wizard-info-card">
          <p><strong>Ficha atual:</strong> Arcano ${info.arcaneSkillTotal}% · fórmulas no grimório ${info.formulasUsed}/${info.formulasMax} · EDU ${info.edu} · Sigilos ${info.sigilsCurrent}/${info.sigilsMax}</p>
          <p class="muted-desc">As magias arcanas não têm escola nem círculo: a complexidade vem da quantidade de sigilos e runas, do alfabeto e do tempo de conjuração. O assistente calcula dificuldade, chance de conclusão, PPD, dano e custo em fórmulas pelas regras do livro.</p>
        </div>
        <div class="field-group">
          <label for="arcane-name">NOME DA FÓRMULA *</label>
          <input type="text" id="arcane-name" data-arcane-text="name" value="${escA(state.name)}" placeholder="Ex.: Raio de Fogo" maxlength="80" />
        </div>
        <div class="field-group">
          <label for="arcane-alphabet">ALFABETO RÚNICO *</label>
          <select id="arcane-alphabet" data-arcane-text="alphabet" data-arcane-rerender="true">
            ${ALPHABETS.map(
              (entry) =>
                `<option value="${entry.id}" ${state!.alphabet === entry.id ? "selected" : ""}>${escA(entry.name)}</option>`
            ).join("")}
          </select>
          <small>Escolha o alfabeto conhecido pelo personagem; as limitações e o bônus valem para a fórmula inteira.</small>
        </div>
        <div class="arcane-alphabet-card">
          <div class="arcane-alphabet-head">
            <strong>${escA(alphabet.name)}</strong>
            <span class="arcane-chip">${alphabet.difficultyMod !== 0 ? `${formatSigned(alphabet.difficultyMod)} de dificuldade` : "Sem penalidade de dificuldade"}</span>
          </div>
          <p><strong>Bônus / efeito:</strong> ${escA(alphabet.bonus)}</p>
          <p><strong>Limitações:</strong> ${escA(alphabet.limitations)}</p>
          <p class="muted-desc">Limite geral do livro: no máximo 6 runas por feitiço e 3 sigilos por runa, respeitando o teto de cada alfabeto.</p>
        </div>
        <div class="arcane-form-grid">
          <div class="field-group">
            <label for="arcane-source">FONTE / REFERÊNCIA</label>
            <input type="text" id="arcane-source" data-arcane-text="source" value="${escA(state.source)}" placeholder="Ex.: criação própria, Grimório Mundano…" maxlength="100" />
          </div>
        </div>
        <div class="field-group">
          <label for="arcane-notes">OBSERVAÇÕES INICIAIS</label>
          <textarea id="arcane-notes" rows="3" data-arcane-text="notes" placeholder="Anotações livres, variações e detalhes definidos com o Mestre…">${escA(state.notes)}</textarea>
        </div>
      </section>
    `;
  };

  /* -------------------- passo 2: sigilos -------------------- */

  const renderSigilsStep = (): string => {
    if (!state) return "";
    const alphabet = getAlphabetById(state.alphabet);
    const activePath = ARCANE_PATHS.find((entry) => entry.id === state!.activePath) || ARCANE_PATHS[0];
    const total = totalSigils(state);
    const runes = totalRunes(state);
    const tabs = ARCANE_PATHS.map(
      (entry) => `
        <button type="button" class="arcane-path-tab ${state!.activePath === entry.id ? "active" : ""}" data-action="path-tab" data-path="${entry.id}">
          <span aria-hidden="true">${entry.icon}</span> ${escA(entry.label)}
          <span class="arcane-path-count">${pathSigilCount(state!, entry.id)}</span>
        </button>`
    ).join("");

    const groups = [1, 2, 3, 4, 5]
      .map((level) => {
        const catalog = PATH_ELEMENTS[activePath.id].filter((entry) => entry.level === level);
        const customEntries = state!.sigils.filter(
          (entry) => entry.path === activePath.id && entry.level === level && entry.custom && entry.count > 0
        );
        const names: string[] = catalog.map((entry) => entry.name);
        for (const custom of customEntries) {
          if (!names.some((name) => normalizeKey(name) === normalizeKey(custom.name))) names.push(custom.name);
        }
        if (!names.length) return "";
        const penalty = LEVEL_PENALTIES[level];
        const cards = names
          .map((name) => {
            const entry = state!.sigils.find(
              (sigil) =>
                sigil.path === activePath.id &&
                sigil.level === level &&
                normalizeKey(sigil.name) === normalizeKey(name)
            );
            const count = entry?.count || 0;
            return `
              <div class="arcane-comp-card ${count > 0 ? "is-active" : ""}">
                <span class="arcane-comp-name" title="${escA(name)}">${escA(name)}</span>
                ${stepper("sigil-step", {
                  "sigil-path": activePath.id,
                  "sigil-level": String(level),
                  "sigil-name": name
                }, count)}
              </div>`;
          })
          .join("");
        return `
          <div class="arcane-level-group">
            <div class="arcane-level-head">
              <span class="arcane-level-title">Nível ${level}</span>
              <span class="arcane-level-penalty">${formatSigned(penalty)}% de sucesso</span>
            </div>
            <div class="arcane-comp-grid">${cards}</div>
          </div>`;
      })
      .join("");

    const selectedList = state.sigils
      .filter((entry) => entry.count > 0)
      .map(
        (entry) => `
          <span class="arcane-selected-chip">
            <strong>${entry.count}×</strong> ${escA(entry.name)}
            <small>${escA(pathLabel(entry.path))} · N${entry.level} · ${formatSigned(entry.penalty)}%</small>
          </span>`
      )
      .join("");

    const customLevels = [1, 2, 3, 4, 5]
      .map(
        (level) =>
          `<option value="${level}" ${Number(state!.customSigilLevel) === level ? "selected" : ""}>Nível ${level} — ${formatSigned(LEVEL_PENALTIES[level])}% de sucesso</option>`
      )
      .join("");

    return `
      <section class="wizard-section">
        <h3>🔣 Caminho e Sigilos</h3>
        <p class="muted-desc">Os sigilos definem <strong>o que</strong> a magia usa (o elemento). Cada sigilo pertence a um Caminho e tem um nível de 1 a 5; cada nível retira uma porcentagem da chance de sucesso (${formatSigned(-40)}%, ${formatSigned(-50)}%, ${formatSigned(-65)}%, ${formatSigned(-80)}% ou ${formatSigned(-90)}%).</p>
        <div class="wizard-info-card">
          <p><strong>${total}</strong> sigilo(s) selecionado(s) · <strong>${runes}</strong> runa(s) · alfabeto <strong>${escA(alphabet.name)}</strong> (até ${alphabet.maxSigilsPerRune} sigilos por runa${alphabet.maxSigilsTotal !== null ? `, máximo ${alphabet.maxSigilsTotal} no feitiço` : ""}).</p>
          <p class="muted-desc">${escA(activePath.description)}</p>
        </div>
        <div class="arcane-path-tabs" role="tablist" aria-label="Caminhos arcanos">${tabs}</div>
        ${groups || `<p class="muted-desc">Nenhum elemento disponível neste Caminho.</p>`}
        ${selectedList ? `<div class="arcane-selected-list">${selectedList}</div>` : ""}
        ${total > 0 ? `<button type="button" class="btn btn-dark btn-mini" data-action="clear-sigils">Limpar sigilos</button>` : ""}
        ${renderLimitWarnings(state)}

        <div class="arcane-custom-box">
          <h4>Sigilo personalizado</h4>
          <p class="muted-desc">Não encontrou o elemento? Registre o nome, o Caminho e o nível (o nível define a porcentagem de sucesso retirada).</p>
          <div class="arcane-custom-grid">
            <div class="field-group">
              <label for="arcane-custom-sigil-name">NOME DO SIGILO</label>
              <input type="text" id="arcane-custom-sigil-name" data-arcane-text="customSigilName" value="${escA(state.customSigilName)}" placeholder="Ex.: Vidro vulcânico" maxlength="40" />
            </div>
            <div class="field-group">
              <label for="arcane-custom-sigil-path">CAMINHO</label>
              <select id="arcane-custom-sigil-path" data-arcane-text="customSigilPath">
                ${ARCANE_PATHS.map(
                  (entry) =>
                    `<option value="${entry.id}" ${state!.customSigilPath === entry.id ? "selected" : ""}>${escA(entry.label)}</option>`
                ).join("")}
              </select>
            </div>
            <div class="field-group">
              <label for="arcane-custom-sigil-level">NÍVEL</label>
              <select id="arcane-custom-sigil-level" data-arcane-text="customSigilLevel">
                ${customLevels}
              </select>
            </div>
            <button type="button" class="btn btn-dark" data-action="add-custom-sigil">+ Adicionar sigilo</button>
          </div>
        </div>
      </section>
    `;
  };

  /* -------------------- passo 3: runas -------------------- */

  const renderRunesStep = (): string => {
    if (!state) return "";
    const alphabet = getAlphabetById(state.alphabet);
    const total = totalRunes(state);
    const penalty = runePenaltyFor(total);
    const cards = RUNE_IDS.map((id) => {
      const info = RUNES_INFO[id];
      const count = Math.max(0, Math.floor(Number(state!.runes[id]) || 0));
      const effect = count > 0 ? info.progression[Math.min(6, count)] : "Ainda não usada nesta fórmula.";
      const next = count < 6 ? info.progression[Math.min(6, count + 1)] : "";
      const atLimit = total >= alphabet.maxRunes;
      return `
        <article class="arcane-rune-card ${count > 0 ? "is-active" : ""}">
          <div class="arcane-rune-head">
            <div class="arcane-rune-title">
              <span class="arcane-rune-icon" aria-hidden="true">${info.icon}</span>
              <strong>${escA(info.name)}</strong>
            </div>
            <div class="arcane-stepper">
              <button type="button" class="arcane-step-btn" data-action="rune-step" data-rune="${id}" data-delta="-1" aria-label="Diminuir ${escA(info.name)}" ${count <= 0 ? "disabled" : ""}>−</button>
              <span class="arcane-step-count" aria-live="polite">${count}</span>
              <button type="button" class="arcane-step-btn" data-action="rune-step" data-rune="${id}" data-delta="1" aria-label="Aumentar ${escA(info.name)}" ${atLimit ? "disabled" : ""}>+</button>
            </div>
          </div>
          <p class="arcane-rune-desc">${escA(info.description)}</p>
          <div class="arcane-rune-effect">
            <span>Efeito com ${count}:</span>
            <strong>${escA(count > 0 ? effect : "—")}</strong>
          </div>
          ${next ? `<div class="arcane-rune-next">Próximo (+1): ${escA(next)}</div>` : ""}
        </article>
      `;
    }).join("");

    return `
      <section class="wizard-section">
        <h3>✍️ Runas</h3>
        <p class="muted-desc">Existem apenas <strong>4 runas</strong>: <strong>Moldar</strong>, <strong>Mover</strong>, <strong>Aumentar</strong> e <strong>Diminuir</strong>. Os efeitos são progressivos e cumulativos a cada runa adicionada.</p>
        <div class="wizard-info-card">
          <p><strong>${total}</strong> runa(s) selecionada(s) · penalidade por runas: <strong>${formatSigned(penalty)}</strong> · limite de <strong>${escA(alphabet.name)}</strong>: até ${alphabet.maxRunes} runas por feitiço.</p>
        </div>
        <div class="arcane-rune-grid">${cards}</div>
        ${renderLimitWarnings(state)}
      </section>
    `;
  };

  /* -------------------- passo 4: efeito e parâmetros -------------------- */

  const renderEffectStep = (): string => {
    if (!state) return "";
    const tier = getTimeTier(state.timeTier);
    const range = getRangeInfo(state);
    const area = getAreaInfo(state);
    const durationTurns = parsePositiveInt(state.durationTurns, 1);
    const timeOptions = CAST_TIME_TIERS.map((entry) => {
      const effect =
        entry.id === "5s"
          ? "PPD de tempo 2, sem redução de dificuldade"
          : `PPD de tempo ${entry.ppd}, reduz a dificuldade em ${entry.reduction}`;
      return `<option value="${entry.id}" ${state!.timeTier === entry.id ? "selected" : ""}>${escA(entry.label)} — ${escA(effect)}</option>`;
    }).join("");

    return `
      <section class="wizard-section">
        <h3>📝 Efeito e Parâmetros</h3>
        <p class="muted-desc">Descreva o que a fórmula faz. Distância, área, PPD e dano são calculados pelas regras do livro a partir dos sigilos, runas e do tempo de conjuração.</p>
        <div class="field-group">
          <label for="arcane-effect">EFEITO / DESCRIÇÃO *</label>
          <textarea id="arcane-effect" rows="5" data-arcane-text="effect" placeholder="Ex.: dispara um raio de fogo contra um alvo…">${escA(state.effect)}</textarea>
        </div>

        <div class="arcane-derived-grid">
          <div class="arcane-derived-card">
            <span>DISTÂNCIA</span>
            <strong>${escA(range.value)}</strong>
            <p>${escA(range.detail)}</p>
          </div>
          <div class="arcane-derived-card">
            <span>ÁREA / ESCALA</span>
            <strong>${escA(area.value)}</strong>
            <p>${escA(area.detail)}</p>
          </div>
        </div>

        <div class="arcane-form-grid">
          <div class="field-group">
            <label for="arcane-time-tier">TEMPO DE CONJURAÇÃO ADICIONAL</label>
            <select id="arcane-time-tier" data-arcane-text="timeTier" data-arcane-rerender="true">${timeOptions}</select>
            <small>Tempo mínimo: <strong>5 s (1 turno)</strong>. O tempo adicional aumenta o PPD e reduz a dificuldade (tabela do livro: 5 s = 0; 1 min = 20; 10 min = 50; 1 h = 80; 1 dia = 120; 1 semana = 200).</small>
          </div>
          <div class="field-group">
            <label for="arcane-duration-mode">DURAÇÃO</label>
            <div class="arcane-inline-group">
              <select id="arcane-duration-mode" data-arcane-text="durationMode" data-arcane-rerender="true">
                <option value="indefinida" ${state.durationMode === "indefinida" ? "selected" : ""}>Indefinida</option>
                <option value="turnos" ${state.durationMode === "turnos" ? "selected" : ""}>Em turnos</option>
              </select>
              ${
                state.durationMode === "turnos"
                  ? `<input type="number" id="arcane-duration-turns" min="1" max="999" data-arcane-text="durationTurns" value="${escA(state.durationTurns)}" aria-label="Duração em turnos" />`
                  : ""
              }
            </div>
            <small>${state.durationMode === "turnos" ? `Duração: ${durationTurns} turno(s).` : "Aumentar, Diminuir e Moldar são permanentes em elementos estáveis; Mover mantém a ordem até completar a missão ou falhar. Você pode definir um tempo limite em turnos."}</small>
          </div>
          <div class="field-group">
            <label for="arcane-targets">ALVOS / QUANTIDADE</label>
            <input type="number" id="arcane-targets" min="1" max="999" data-arcane-text="targetsCount" value="${escA(state.targetsCount)}" />
            <small>Mais de 1 alvo divide o PPD total pelo número de alvos (arredondado para baixo).</small>
          </div>
          <div class="field-group">
            <label for="arcane-resistance">RESISTÊNCIA / TESTE OPOSITOR</label>
            <input type="text" id="arcane-resistance" data-arcane-text="resistance" value="${escA(state.resistance)}" placeholder="Ex.: Esquiva CD 10, Vigor -20" maxlength="100" />
          </div>
        </div>

        <div class="arcane-check-row">
          <label class="arcane-check">
            <input type="checkbox" id="arcane-deals-damage" data-arcane-text="dealsDamage" data-arcane-rerender="true" ${state.dealsDamage ? "checked" : ""} />
            <span>A fórmula causa dano (calcular dano pelo PPD)</span>
          </label>
        </div>

        ${
          state.dealsDamage
            ? `
          <div class="arcane-form-grid">
            <div class="field-group">
              <label for="arcane-damagetype">TIPO DE DANO</label>
              <input type="text" id="arcane-damagetype" data-arcane-text="damageType" value="${escA(state.damageType)}" placeholder="Ex.: fogo, frio, perfurante" maxlength="60" />
            </div>
            <div class="field-group">
              <label for="arcane-sustained">DANO CONTÍNUO</label>
              <label class="arcane-check">
                <input type="checkbox" id="arcane-sustained" data-arcane-text="sustainedDamage" data-arcane-rerender="true" ${state.sustainedDamage ? "checked" : ""} />
                <span>O dano se repete ao longo de vários turnos</span>
              </label>
              ${
                state.sustainedDamage && state.durationMode !== "turnos"
                  ? `<input type="number" id="arcane-sustained-turns" min="1" max="999" data-arcane-text="sustainedTurns" value="${escA(state.sustainedTurns)}" placeholder="Turnos máximos de sustentação" aria-label="Turnos máximos de sustentação" />`
                  : ""
              }
              <small>${
                state.sustainedDamage
                  ? state.durationMode === "turnos"
                    ? `O PPD será dividido pela duração em turnos (${durationTurns}).`
                    : "Informe o número máximo de turnos em que o efeito pode se sustentar; o PPD será dividido por ele."
                  : "Quando ativado, divide o PPD (ou o dano médio) pelo número máximo de turnos sustentados."
              }</small>
            </div>
          </div>`
            : ""
        }

        <div class="arcane-form-grid">
          <div class="field-group">
            <label for="arcane-components">COMPONENTES / MATERIAIS</label>
            <input type="text" id="arcane-components" data-arcane-text="components" value="${escA(state.components)}" placeholder="Ex.: pó de ferro, sangue" maxlength="120" />
          </div>
          <div class="field-group">
            <label for="arcane-requirements">REQUISITOS / CONDIÇÕES</label>
            <input type="text" id="arcane-requirements" data-arcane-text="requirements" value="${escA(state.requirements)}" placeholder="Ex.: elemento presente no ambiente" maxlength="140" />
          </div>
        </div>
        <div class="field-group">
          <label for="arcane-limitations">LIMITES / RESTRIÇÕES</label>
          <textarea id="arcane-limitations" rows="2" data-arcane-text="limitations" placeholder="Ex.: não afeta criaturas sem sangue…">${escA(state.limitations)}</textarea>
        </div>
      </section>
    `;
  };

  /* -------------------- passo 5: ajustes -------------------- */

  const ppdAdjustmentsNote = `
    <div class="arcane-note-card">
      <strong>Ajustes de PPD</strong>
      <p>Algumas escolhas na criação da magia alteram seu PPD. Os ajustes abaixo são <strong>cumulativos</strong>: uma magia em área, com múltiplos alvos e sustentada aplica todos os que forem cabíveis.</p>
      <ul>
        <li><strong>Runas de Aumentar:</strong> cada runa de Aumentar usada na magia reduz o PPD em <strong>1 faixa</strong> na tabela de Dano por PPD Total, de forma cumulativa (2 runas = 2 faixas; 3 runas = 3 faixas, e assim por diante). A área garantida pelos sigilos <strong>não</strong> reduz o PPD — apenas as runas de Aumentar reduzem.</li>
        <li><strong>Múltiplos alvos:</strong> quando a magia atinge mais de um alvo, divida o PPD total pelo número de alvos atingidos, arredondando para baixo. Cada alvo recebe apenas a sua parte do PPD.</li>
        <li><strong>Dano contínuo:</strong> quando a magia causa dano ao longo de vários turnos, divida o PPD — ou o dano médio — pelo número máximo de turnos em que o efeito pode se sustentar. Essa é a potência que a magia entrega por turno.</li>
      </ul>
    </div>
  `;

  const renderTuningStep = (info: ArcaneWizardInfo): string => {
    if (!state) return "";
    const alphabet = getAlphabetById(state.alphabet);
    const runes = totalRunes(state);
    const sigils = totalSigils(state);
    const runeCost = formulaCostRunes(runes);
    const sigilCost = formulaCostSigils(sigils);
    const formulaCost = runeCost + sigilCost;
    const prepMinutes = formulaCost > 0 ? Math.max(1, Math.ceil(formulaCost * alphabet.timeMultiplier)) : 0;
    const diff = computeDifficulty(state);
    const ppd = computePpd(state);
    const chance = successChanceFrom(info, diff.total);
    const tier = getTimeTier(state.timeTier);
    const limitIssues = getLimitIssues(state);

    const diffLines = diff.lines.length
      ? diff.lines
          .map(
            (line) => `
              <div class="arcane-breakdown-row">
                <div><strong>${escA(line.label)}</strong><small>${escA(line.detail)}</small></div>
                <span>${formatSigned(line.value)}</span>
              </div>`
          )
          .join("")
      : `<p class="muted-desc">Selecione sigilos e runas para calcular a dificuldade.</p>`;

    const ppdLines = ppd.breakdown
      .split("\n")
      .map((line) => `<div class="arcane-breakdown-line">${escA(line)}</div>`)
      .join("");

    const damageValue = state.dealsDamage
      ? ppd.dice
        ? ppd.damageText
        : "PPD insuficiente para dano mínimo"
      : "Fórmula marcada como sem dano";

    return `
      <section class="wizard-section">
        <h3>📐 Dificuldade, PPD e Custo</h3>
        <div class="wizard-info-card">
          <p><strong>Composição atual:</strong> ${escA(buildFormulaText(state) || "Nenhum sigilo ou runa selecionado ainda.")}</p>
          <p class="muted-desc">Alfabeto: <strong>${escA(alphabet.name)}</strong> · Tempo mínimo: <strong>5 s</strong> · Tempo adicional: <strong>${escA(tier.id === "5s" ? "nenhum" : tier.label)}</strong></p>
        </div>
        ${limitIssues.length ? renderLimitWarnings(state) : ""}
        <div class="arcane-tuning-grid">
          <article class="arcane-metric-card">
            <h4>Dificuldade no teste de conjuração</h4>
            <div class="arcane-breakdown-list">${diffLines}</div>
            <div class="arcane-result-row"><span>Dificuldade total</span><strong>${formatSigned(diff.total)}</strong></div>
            <div class="arcane-result-row arcane-result-chance"><span>Chance de conclusão (Arcano ${info.arcaneSkillTotal}% ${formatSigned(diff.total)})</span><strong>${chance}%</strong></div>
            <div class="field-group">
              <label for="arcane-difficulty-adjust">AJUSTE MANUAL DE DIFICULDADE</label>
              <input type="text" id="arcane-difficulty-adjust" data-arcane-text="difficultyAdjust" data-arcane-rerender="true" value="${escA(state.difficultyAdjust)}" placeholder="Ex.: -20 (elevação do mesmo elemento) ou +10 (bônus)" maxlength="20" />
              <small>Opcional. Use para elevação do mesmo elemento (-20 por degrau), bônus de feitos, itens ou outros modificadores. Negativo torna mais difícil; positivo facilita.</small>
            </div>
          </article>

          <article class="arcane-metric-card">
            <h4>Fórmulas e memorização</h4>
            <div class="arcane-breakdown-list">
              <div class="arcane-breakdown-row"><div><strong>Runas (${runes})</strong><small>Tabela de custo por runas</small></div><span>${runeCost} fórmulas</span></div>
              <div class="arcane-breakdown-row"><div><strong>Sigilos (${sigils})</strong><small>Tabela de custo por sigilo</small></div><span>${sigilCost} fórmulas</span></div>
            </div>
            <div class="arcane-result-row"><span>Custo total</span><strong>${formulaCost} fórmulas</strong></div>
            <p class="muted-desc">${
              formulaCost > 0
                ? alphabet.timeMultiplier < 1
                  ? `Memorização: <strong>${formatMinutes(prepMinutes)}</strong> (metade do tempo comum de ${formatMinutes(formulaCost)}; 1 fórmula/min).`
                  : `Memorização: <strong>${formatMinutes(prepMinutes)}</strong> (1 fórmula/min).`
                : "Adicione sigilos e runas para calcular o custo."
            }</p>
            <p class="muted-desc">${escA(alphabet.name)}: ${escA(alphabet.bonus)} ${escA(alphabet.limitations)}</p>
          </article>

          <article class="arcane-metric-card arcane-metric-wide">
            <h4>PPD e dano</h4>
            <div class="arcane-breakdown-list arcane-breakdown-lines">${ppdLines}</div>
            <div class="arcane-result-row"><span>Dano calculado${state.dealsDamage ? "" : " (desativado)"}</span><strong>${escA(damageValue)}</strong></div>
          </article>
        </div>
        ${ppdAdjustmentsNote}
      </section>
    `;
  };

  /* -------------------- passo 6: revisão -------------------- */

  const renderReviewStep = (info: ArcaneWizardInfo): string => {
    if (!state) return "";
    const magic = buildMagicEntry(state, info);
    const diff = computeDifficulty(state);
    const ppd = computePpd(state);
    const warnings: string[] = [];
    if (!state.name.trim()) warnings.push("A fórmula ainda não tem nome.");
    if (totalSigils(state) <= 0) warnings.push("Nenhum sigilo selecionado — toda fórmula precisa de pelo menos 1 sigilo.");
    if (totalRunes(state) <= 0) warnings.push("Nenhuma runa selecionada — toda fórmula precisa de pelo menos 1 runa.");
    if (!state.effect.trim()) warnings.push("A descrição do efeito está vazia.");
    warnings.push(...getLimitIssues(state));

    const infoRows: Array<[string, string]> = [
      ["ALFABETO", magic.alphabet || "—"],
      ["CAMINHO(S)", magic.path || "—"],
      ["FÓRMULA", magic.formula || "—"],
      ["EFEITO", magic.effect || "—"],
      ["TEMPO DE CONJURAÇÃO", magic.castingTime || "—"],
      ["CUSTO / MEMORIZAÇÃO", [magic.cost, magic.preparationTime].filter(Boolean).join(" • ") || "—"],
      ["DISTÂNCIA", magic.range || "—"],
      ["ÁREA / ESCALA", magic.area || "—"],
      ["DURAÇÃO / ALVOS", [magic.duration, magic.targets].filter(Boolean).join(" • ") || "—"],
      ["SIGILOS", magic.sigils || "—"],
      ["RUNAS", magic.runes || "—"],
      ["PPD TOTAL", magic.ppd || "—"],
      ["DANO", magic.damage || "Sem dano"],
      ["DIFICULDADE / CHANCE", `${magic.difficulty || "—"} • ${magic.successChance || "—"}`],
      ["RESISTÊNCIA / TESTE OPOSITOR", magic.resistance || "—"],
      ["COMPONENTES / MATERIAIS", magic.components || "—"],
      ["REQUISITOS / CONDIÇÕES", magic.requirements || "—"],
      ["LIMITES / RESTRIÇÕES", magic.limitations || "—"],
      ["FONTE", magic.source || "—"]
    ];

    const diffLines = diff.lines
      .map(
        (line) =>
          `<div class="arcane-breakdown-row"><div><strong>${escA(line.label)}</strong><small>${escA(line.detail)}</small></div><span>${formatSigned(line.value)}</span></div>`
      )
      .join("");
    const ppdLines = ppd.breakdown
      .split("\n")
      .map((line) => `<div class="arcane-breakdown-line">${escA(line)}</div>`)
      .join("");

    return `
      <section class="wizard-section">
        ${
          warnings.length
            ? `<div class="wizard-warning" role="status"><strong>Pontos de atenção:</strong><ul>${warnings
                .map((warning) => `<li>${escA(warning)}</li>`)
                .join("")}</ul></div>`
            : `<div class="wizard-info-card"><p><strong>Fórmula pronta!</strong> Confira o resumo e clique em <strong>Criar Fórmula</strong> para adicioná-la ao grimório.</p></div>`
        }
        <div class="arcane-review-card">
          <div class="arcane-review-head">
            <span class="arcane-review-icon" aria-hidden="true">✦</span>
            <div>
              <h3>${escA(state.name.trim() || "Fórmula sem nome")}</h3>
              <p class="muted-desc">${escA([magic.alphabet, magic.path].filter(Boolean).join(" • ") || "Fórmula arcana")}</p>
            </div>
          </div>
          <div class="arcane-preview-formula"><strong>Fórmula:</strong> ${escA(magic.formula || "—")}</div>
          <dl class="arcane-review-grid">
            ${infoRows
              .map(
                ([label, value]) =>
                  `<div class="arcane-review-row"><dt>${escA(label)}</dt><dd>${escA(value)}</dd></div>`
              )
              .join("")}
          </dl>
        </div>
        <details class="arcane-calculation-details">
          <summary>Ver cálculo de dificuldade, PPD e dano</summary>
          <div class="arcane-breakdown-list">${diffLines}</div>
          <h5>PPD e dano</h5>
          <div class="arcane-breakdown-list arcane-breakdown-lines">${ppdLines}</div>
        </details>
        <p class="muted-desc">Ao clicar em <strong>Criar Fórmula</strong>, a fórmula é adicionada ao grimório da ficha atual. Você poderá editar qualquer campo depois na aba Magia.</p>
      </section>
    `;
  };

  /* -------------------- render principal -------------------- */

  const renderStepBody = (): string => {
    if (!state) return "";
    const info = options.getInfo();
    switch (state.step) {
      case 0:
        return renderIdentityStep(info);
      case 1:
        return renderSigilsStep();
      case 2:
        return renderRunesStep();
      case 3:
        return renderEffectStep();
      case 4:
        return renderTuningStep(info);
      default:
        return renderReviewStep(info);
    }
  };

  const render = () => {
    if (!card || !state) return;
    const previousScroll = card.scrollTop;
    const step = state.step;
    const meta = ARCANE_STEPS[step] || ARCANE_STEPS[0];
    const notice = state.notice;
    state.notice = "";
    const stepsHtml = ARCANE_STEPS.map((entry, index) => {
      const cls = index === step ? "active" : index < step ? "done" : "";
      return `<button type="button" class="wizard-step-dot ${cls}" data-action="goto" data-step="${index}" ${index === step ? 'aria-current="step"' : ""} title="Ir para ${escA(entry.title)}"><em>${index + 1}</em>${escA(entry.short)}</button>`;
    }).join("");
    const body = renderStepBody();
    card.innerHTML = `
      <div class="modal-header">
        <div>
          <h2 class="section-title" id="arcane-wizard-title">ASSISTENTE DE FÓRMULA ARCANA</h2>
          <p class="section-sub">Passo ${step + 1} de ${ARCANE_STEPS.length} — ${escA(meta.title)}</p>
        </div>
        <button type="button" class="btn-icon" id="arcane-close" data-action="close" aria-label="Fechar assistente">✕</button>
      </div>
      <div class="wizard-steps" aria-label="Etapas do assistente de fórmula">${stepsHtml}</div>
      ${notice ? `<div class="wizard-warning" role="status">${escA(notice)}</div>` : ""}
      <div class="wizard-body">${body}</div>
      <footer class="wizard-footer">
        <button type="button" id="arcane-cancel" class="btn btn-dark" data-action="close">Cancelar</button>
        <div class="wizard-footer-nav">
          ${step > 0 ? `<button type="button" id="arcane-prev" class="btn btn-dark" data-action="prev">← Anterior</button>` : ""}
          ${
            step < LAST_ARCANE_STEP
              ? `<button type="button" id="arcane-next" class="btn btn-amber" data-action="next">Próximo →</button>`
              : `<button type="button" id="arcane-apply" class="btn btn-amber" data-action="apply">✓ Criar Fórmula</button>`
          }
        </div>
      </footer>
    `;
    if (lastRenderedStep !== step) {
      lastRenderedStep = step;
      card.scrollTop = 0;
    } else {
      card.scrollTop = previousScroll;
    }
    card.querySelectorAll<HTMLElement>("[data-keep-scroll]").forEach((el) => {
      el.scrollTop = 0;
    });
  };

  const goToStep = (target: number) => {
    if (!state) return;
    state.step = clampInt(target, 0, LAST_ARCANE_STEP);
    state.notice = "";
    render();
  };

  const applyWizard = () => {
    if (!state) return;
    const missing: string[] = [];
    if (!state.name.trim()) missing.push("nome");
    if (totalSigils(state) <= 0) missing.push("pelo menos 1 sigilo");
    if (totalRunes(state) <= 0) missing.push("pelo menos 1 runa");
    if (missing.length) {
      state.notice = `Não é possível criar a fórmula ainda: informe ${missing.join(", ")}.`;
      if (totalSigils(state) <= 0) state.step = 1;
      else if (totalRunes(state) <= 0) state.step = 2;
      render();
      return;
    }
    const limitIssues = getLimitIssues(state);
    if (limitIssues.length) {
      state.notice = `Limites do alfabeto: ${limitIssues.join(" ")}`;
      state.step = 3;
      render();
      return;
    }
    if (!state.effect.trim()) {
      state.notice = "Descreva o efeito da fórmula no passo Efeito e Parâmetros.";
      state.step = 3;
      render();
      return;
    }
    const magic = buildMagicEntry(state, options.getInfo());
    close();
    options.onCreate(magic);
  };

  /* -------------------- ações de componentes -------------------- */

  const adjustSigil = (path: ArcanePath, level: number, name: string, delta: number) => {
    if (!state) return;
    const normalized = normalizeKey(name);
    let entry = state.sigils.find(
      (sigil) => sigil.path === path && sigil.level === level && normalizeKey(sigil.name) === normalized
    );
    if (!entry) {
      if (delta <= 0) return;
      const catalogEntry = PATH_ELEMENTS[path].find(
        (element) => element.level === level && normalizeKey(element.name) === normalized
      );
      entry = {
        name: catalogEntry?.name || name.trim(),
        path,
        level,
        penalty: LEVEL_PENALTIES[level] ?? -40,
        count: 0,
        custom: !catalogEntry
      };
      state.sigils.push(entry);
    }
    entry.count = clampInt(entry.count + delta, 0, 99);
    if (entry.count <= 0) state.sigils = state.sigils.filter((sigil) => sigil !== entry);
    state.notice = "";
    render();
  };

  const addCustomSigil = () => {
    if (!state) return;
    const name = state.customSigilName.trim();
    if (!name) {
      state.notice = "Digite o nome do sigilo personalizado antes de adicionar.";
      render();
      return;
    }
    const path = state.customSigilPath;
    const level = clampInt(Number(state.customSigilLevel) || 1, 1, 5);
    const normalized = normalizeKey(name);
    let entry = state.sigils.find(
      (sigil) => sigil.path === path && sigil.level === level && normalizeKey(sigil.name) === normalized
    );
    if (!entry) {
      const catalogEntry = PATH_ELEMENTS[path].find(
        (element) => element.level === level && normalizeKey(element.name) === normalized
      );
      entry = {
        name: catalogEntry?.name || name,
        path,
        level,
        penalty: LEVEL_PENALTIES[level] ?? -40,
        count: 0,
        custom: !catalogEntry
      };
      state.sigils.push(entry);
    }
    entry.count = clampInt(entry.count + 1, 1, 99);
    state.activePath = path;
    state.customSigilName = "";
    state.notice = "";
    render();
    (card?.querySelector("#arcane-custom-sigil-name") as HTMLInputElement | null)?.focus();
  };

  const adjustRune = (id: RuneId, delta: number) => {
    if (!state) return;
    const alphabet = getAlphabetById(state.alphabet);
    const current = Math.max(0, Math.floor(Number(state.runes[id]) || 0));
    const total = totalRunes(state);
    let next = clampInt(current + delta, 0, 6);
    if (delta > 0 && total >= alphabet.maxRunes) next = current;
    if (delta > 0 && total + (next - current) > alphabet.maxRunes) {
      next = current + Math.max(0, alphabet.maxRunes - total);
    }
    state.runes[id] = next;
    state.notice = "";
    render();
  };

  /* -------------------- eventos -------------------- */

  const handleClick = (event: Event) => {
    if (!state || !card) return;
    const target = (event.target as Element | null)?.closest<HTMLElement>("[data-action]");
    if (!target || !card.contains(target)) return;
    const action = target.dataset.action || "";
    switch (action) {
      case "close":
        close();
        break;
      case "prev":
        goToStep(state.step - 1);
        break;
      case "next":
        goToStep(state.step + 1);
        break;
      case "goto": {
        const index = parseInt(target.dataset.step || "", 10);
        if (Number.isFinite(index)) goToStep(index);
        break;
      }
      case "apply":
        applyWizard();
        break;
      case "path-tab": {
        const path = target.dataset.path === "mineral" || target.dataset.path === "elemental" ? target.dataset.path : "organic";
        state.activePath = path;
        state.notice = "";
        render();
        break;
      }
      case "sigil-step": {
        const path = target.dataset.sigilPath === "mineral" || target.dataset.sigilPath === "elemental" ? target.dataset.sigilPath : "organic";
        const level = clampInt(parseInt(target.dataset.sigilLevel || "1", 10) || 1, 1, 5);
        const name = target.dataset.sigilName || "";
        const delta = parseInt(target.dataset.delta || "0", 10) || 0;
        adjustSigil(path, level, name, delta);
        break;
      }
      case "add-custom-sigil":
        addCustomSigil();
        break;
      case "clear-sigils":
        state.sigils = [];
        state.notice = "";
        render();
        break;
      case "rune-step": {
        const rune = target.dataset.rune as RuneId | undefined;
        if (!rune || !RUNE_IDS.includes(rune)) break;
        const delta = parseInt(target.dataset.delta || "0", 10) || 0;
        adjustRune(rune, delta);
        break;
      }
      default:
        break;
    }
  };

  const handleInput = (event: Event) => {
    if (!state) return;
    const el = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-arcane-text]") as
      | HTMLInputElement
      | HTMLTextAreaElement
      | HTMLSelectElement
      | null;
    if (!el) return;
    const key = el.dataset.arcaneText as keyof ArcaneWizardState | undefined;
    if (!key) return;
    const record = state as unknown as Record<string, unknown>;
    if (el instanceof HTMLInputElement && el.type === "checkbox") {
      record[key] = el.checked;
    } else if (key === "customSigilLevel") {
      record[key] = clampInt(Number(el.value) || 1, 1, 5);
    } else {
      record[key] = el.value;
    }
    if (event.type === "change" && el.dataset.arcaneRerender === "true") {
      state.notice = "";
      render();
    }
  };

  card?.addEventListener("click", handleClick);
  card?.addEventListener("input", handleInput);
  card?.addEventListener("change", handleInput);
  modal?.addEventListener("click", (event) => {
    if (event.target === modal) close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen()) close();
  });

  return { open, close };
}
