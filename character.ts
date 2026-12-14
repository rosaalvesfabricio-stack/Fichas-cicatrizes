import { ItemKind } from "./catalogs";

export type AttributeKey = "FOR" | "DES" | "CON" | "INT" | "EDU" | "CAR" | "FE" | "TAM";
export type PorteCorporal = "auto" | "Pequeno" | "Médio" | "Grande";

export interface SubraceDefinition {
  name: string;
  porte?: "Pequeno" | "Médio" | "Grande" | "Variável";
  minOverride?: Partial<Record<AttributeKey, number>>;
  maxOverride?: Partial<Record<AttributeKey, number>>;
  skillBonus?: Record<string, number>;
  bonusText: string;
}

export interface RaceDefinition {
  name: string;
  porte: "Pequeno" | "Médio" | "Grande" | "Variável";
  min: Record<AttributeKey, number>;
  max: Record<AttributeKey, number>;
  skillBonus?: Record<string, number>;
  basePassives: string;
  subraces: SubraceDefinition[];
}

export interface EffectiveRaceProfile {
  raceName: string;
  subraceName: string;
  displayName: string;
  porte: "Pequeno" | "Médio" | "Grande" | "Variável";
  min: Record<AttributeKey, number>;
  max: Record<AttributeKey, number>;
  skillBonus: Record<string, number>;
  passives: string;
}

export interface SkillEntry {
  id: string;
  name: string;
  attr: AttributeKey;
  base: number;
  points: number;
  tempBonus: number;
  category: "Combate" | "Física" | "Exploração" | "Mística" | "Social";
}

export interface CraftSkillEntry {
  id: string;
  name: string;
  type: "Arma" | "Escudo" | "Ofício" | "Instrumento";
  attr: AttributeKey;
  points: number;
  bonus: number;
  notes: string;
}

export interface ScarEntry {
  id: string;
  title: string;
  location: string;
  effect: string;
}

export interface FeatEntry {
  id: string;
  name: string;
  category: string;
  prereq: string;
  effect: string;
}

export interface MagicEntry {
  id: string;
  name: string;
  type: "Arcana" | "Milagre" | "Pacto" | "Usurpação" | "Encarnado";
  cost: string;
  effect: string;
}

export interface ItemEntry {
  id: string;
  name: string;
  itemType: ItemKind;
  qty: number;
  weight: string;
  charges: string;
  notes: string;
  equipped: boolean;

  // Campos exclusivos de Arma
  damage?: string;
  damageType?: string;
  range?: string;
  weaponAttr?: AttributeKey;
  traits?: string[];
  weaponConfigId?: string;
  weaponAbility1?: string;
  weaponAbility2?: string;
  weaponFamilyAbility?: string;

  // Campos exclusivos de Armadura
  armorDefBonus?: number;
  armorRD?: number;
  armorInitPenalty?: number;
  armorMovePenalty?: number;
  armorStealthPenalty?: number;

  // Campos exclusivos de Escudo
  shieldDefBonus?: number;
  shieldBlockReaction?: string;
  shieldFamilyAbility?: string;
  shieldMovePenalty?: number;
}

export interface RollLogEntry {
  id: string;
  timestamp: string;
  characterName: string;
  playerName: string;
  label: string;
  formula: string;
  total: number;
  rolls: number[];
  target?: number;
  outcome?: "CRÍTICO" | "ÓTIMO" | "SUCESSO" | "FALHA" | "ERRO CRÍTICO";
}

export interface SheetAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  characterName: string;
  actionType: "ADD" | "REMOVE" | "MODIFY";
  section: string;
  detail: string;
}

export interface CicatrizesCharacter {
  version: string;
  name: string;
  player: string;
  race: string;
  subrace: string;
  archetype: string;
  porteMode: PorteCorporal;
  deityOrPatron: string;
  origin: string;
  racialPassives: string;

  attributes: Record<AttributeKey, number>;

  hpCurrent: number;
  hpBonus: number;
  hideHpBarForPlayers: boolean;
  showHpBar: boolean;
  characterType: "PLAYER" | "NPC";
  defBonus: number;
  armorDef: number;
  shieldDef: number;
  armorRD: number;
  rdDamageType: string;
  armorPenalties: string;
  initBonus: number;
  armorInitPenalty: number;
  moveBonus: number;
  armorMovePenalty: number;
  dmgBonusOverride: string;
  attacksPerTurn: number;

  // Recursos de Magia, Fé, Pactos & Meio-Encarnado
  gracePoints: number;
  graceMax: number;
  sigilsCurrent: number;
  sigilsMax: number;
  formulasMaxBonus: number;
  pactTitle: string;
  pactPayments: string;
  pactAffinity: number;
  elementalEnergyCurrent: number;
  elementalEnergyMax: number;
  elementalStyle: string;
  incarnateAxis: string;
  incarnateCorruption: number;

  skills: SkillEntry[];
  crafts: CraftSkillEntry[];
  scars: ScarEntry[];
  conditions: string;

  marcosTemp: number;
  marcos: {
    Combatente: number;
    Batedor: number;
    Social: number;
    Geral: number;
    Sagrado: number;
    Encarnado: number;
    Erudito: number;
    Arcano: number;
    Livre: number;
    DadosMelhoria: number;
  };
  feats: FeatEntry[];
  magics: MagicEntry[];

  coins: { po: number; pp: number; pc: number };
  items: ItemEntry[];
  mount: {
    name: string;
    type: string;
    hpCurrent: number;
    hpMax: number;
    rd: number;
    move: string;
    saddleReserve: number;
  };

  notes: {
    concept: string;
    vowsAndTaboos: string;
    contacts: string;
    backstory: string;
  };
}

export const ATTRIBUTE_META: { key: AttributeKey; label: string }[] = [
  { key: "FOR", label: "FORÇA (FOR)" },
  { key: "DES", label: "DESTREZA (DES)" },
  { key: "CON", label: "CONSTITUIÇÃO (CON)" },
  { key: "INT", label: "INTELIGÊNCIA (INT)" },
  { key: "EDU", label: "EDUCAÇÃO (EDU)" },
  { key: "CAR", label: "CARISMA (CAR)" },
  { key: "FE", label: "FÉ (FÉ)" },
  { key: "TAM", label: "TAMANHO (TAM)" }
];

export const RACE_CATALOG: RaceDefinition[] = [
  {
    name: "Humano",
    porte: "Médio",
    min: { FOR: 20, DES: 20, CON: 20, INT: 20, EDU: 20, CAR: 20, FE: 20, TAM: 50 },
    max: { FOR: 80, DES: 80, CON: 80, INT: 80, EDU: 80, CAR: 80, FE: 80, TAM: 70 },
    basePassives: "Adaptabilidade Humana (+20 pontos iniciais de atributo; +1 Feito Inicial extra).",
    subraces: [
      { name: "Padrão (Filly / Urbano)", bonusText: "+5 em 1 perícia social ou de ofício à escolha." },
      { name: "Fronteiriço de Thur", skillBonus: { Sobrevivência: 5 }, bonusText: "+5 Sobrevivência e +5 para resistir a fadiga/clima severo." },
      { name: "Nômade das Estepes", skillBonus: { "Cavalgar / Montaria": 5, Navegação: 5 }, bonusText: "+5 Cavalgar / Montaria e +5 Navegação." }
    ]
  },
  {
    name: "Orc",
    porte: "Médio",
    min: { FOR: 40, DES: 20, CON: 35, INT: 20, EDU: 10, CAR: 15, FE: 25, TAM: 50 },
    max: { FOR: 90, DES: 70, CON: 90, INT: 70, EDU: 60, CAR: 65, FE: 80, TAM: 85 },
    basePassives: "+5 HP máximos; +10 em testes para empurrar, erguer, arrastar ou segurar peso.",
    subraces: [
      { name: "Clã das Cinzas (Comum)", skillBonus: { Intimidação: 5 }, bonusText: "+5 Intimidação e resistência natural a exaustão." },
      { name: "Orc das Montanhas", minOverride: { TAM: 60 }, maxOverride: { TAM: 90 }, bonusText: "+1 dano corpo a corpo com armas pesadas." },
      { name: "Meio-Sangue / Errante", minOverride: { FOR: 30, CON: 30, EDU: 15 }, bonusText: "+10 em uma perícia física ou social à escolha." }
    ]
  },
  {
    name: "Goblin",
    porte: "Pequeno",
    min: { FOR: 10, DES: 35, CON: 15, INT: 20, EDU: 10, CAR: 15, FE: 0, TAM: 15 },
    max: { FOR: 55, DES: 90, CON: 60, INT: 75, EDU: 50, CAR: 70, FE: 0, TAM: 40 },
    skillBonus: { Furtividade: 10 },
    basePassives: "+10 Furtividade; 1x/combate após acertar ataque, move 1,5 m sem ação ou AOP.",
    subraces: [
      { name: "Goblin de Beco / Sucateiro", skillBonus: { Arrombamento: 10 }, bonusText: "+10 Arrombamento ou Ofício de engenhocas." },
      { name: "Goblin das Cavernas", skillBonus: { Atletismo: 10 }, bonusText: "Visão no escuro aprimorada; +10 Atletismo em túneis." },
      { name: "Goblin dos Pântanos", skillBonus: { Vigor: 10 }, bonusText: "+10 Vigor / resistência a venenos e doenças." }
    ]
  },
  {
    name: "Elfo",
    porte: "Médio",
    min: { FOR: 15, DES: 20, CON: 20, INT: 25, EDU: 20, CAR: 20, FE: 20, TAM: 35 },
    max: { FOR: 70, DES: 80, CON: 75, INT: 85, EDU: 85, CAR: 80, FE: 80, TAM: 65 },
    skillBonus: { Natureza: 20 },
    basePassives: "+20 Natureza; regenera 1d4 PV a cada 4h de descanso em vegetação abundante sem precisar de alimento.",
    subraces: [
      { name: "Elfo Silvestre", skillBonus: { Furtividade: 10 }, bonusText: "+10 Furtividade em florestas e +5 com arcos." },
      { name: "Alto Elfo / Erudito", minOverride: { EDU: 25 }, maxOverride: { EDU: 90 }, skillBonus: { Arcano: 10 }, bonusText: "+10 Arcano ou História & Doutrinas." },
      { name: "Elfo Crepuscular", skillBonus: { "Visão / Percepção": 10 }, bonusText: "+10 Visão / Percepção em penumbra e escuridão." }
    ]
  },
  {
    name: "Felino",
    porte: "Médio",
    min: { FOR: 20, DES: 30, CON: 20, INT: 20, EDU: 15, CAR: 20, FE: 20, TAM: 35 },
    max: { FOR: 80, DES: 90, CON: 75, INT: 80, EDU: 75, CAR: 80, FE: 75, TAM: 75 },
    basePassives: "Reflexos Felinos (+5 Defesa Base vs Ataques de Oportunidade).",
    subraces: [
      { name: "Cattus", porte: "Pequeno", minOverride: { TAM: 20 }, maxOverride: { TAM: 40 }, skillBonus: { "Empatia / Ler Pessoas": 10 }, bonusText: "+10 Empatia / Ler Pessoas." },
      { name: "Leonino", porte: "Médio", minOverride: { TAM: 50 }, maxOverride: { TAM: 75 }, bonusText: "+2 de dano no 1º ataque corpo a corpo que acertar na rodada." },
      { name: "Lynxari", porte: "Médio", minOverride: { TAM: 45 }, maxOverride: { TAM: 70 }, skillBonus: { Rastreamento: 10 }, bonusText: "+10 Rastreamento." },
      { name: "Onalis", porte: "Médio", minOverride: { TAM: 40 }, maxOverride: { TAM: 65 }, bonusText: "+5 em ataques à distância se mover até metade do deslocamento." },
      { name: "Panthari", porte: "Médio", minOverride: { TAM: 55 }, maxOverride: { TAM: 80 }, bonusText: "+1 RD natural." },
      { name: "Mahiko", porte: "Médio", minOverride: { TAM: 35 }, maxOverride: { TAM: 60 }, skillBonus: { Arcano: 10 }, bonusText: "+10 Arcano." }
    ]
  },
  {
    name: "Povo Pedra",
    porte: "Médio",
    min: { FOR: 25, DES: 10, CON: 40, INT: 20, EDU: 15, CAR: 10, FE: 10, TAM: 45 },
    max: { FOR: 80, DES: 55, CON: 95, INT: 70, EDU: 60, CAR: 50, FE: 70, TAM: 70 },
    basePassives: "Carapaça Rochosa (+1 RD natural).",
    subraces: [
      { name: "Miúdo", porte: "Pequeno", minOverride: { TAM: 20 }, maxOverride: { TAM: 40 }, bonusText: "+10 para resistir a empurrões, quedas ou deslocamento forçado." },
      { name: "Comum", porte: "Médio", minOverride: { TAM: 45 }, maxOverride: { TAM: 70 }, bonusText: "+2 HP máximos." },
      { name: "Colosso", porte: "Grande", minOverride: { TAM: 75 }, maxOverride: { TAM: 95 }, bonusText: "Conte seu TAM como +10 pontos maior para definir a faixa de Bônus de Dano (BD)." }
    ]
  },
  {
    name: "Avírio",
    porte: "Médio",
    min: { FOR: 15, DES: 20, CON: 20, INT: 30, EDU: 25, CAR: 15, FE: 20, TAM: 40 },
    max: { FOR: 75, DES: 80, CON: 75, INT: 90, EDU: 85, CAR: 70, FE: 75, TAM: 75 },
    basePassives: "Queda Suave (não sofre dano de queda se puder planar/abrir asas).",
    subraces: [
      { name: "Corvo", porte: "Médio", minOverride: { TAM: 50 }, maxOverride: { TAM: 75 }, bonusText: "+5 Defesa quando usando armadura média ou escudo." },
      { name: "Falcão", porte: "Médio", minOverride: { TAM: 40 }, maxOverride: { TAM: 65 }, skillBonus: { Arcano: 10 }, bonusText: "+10 Arcano e +15 em uma Perícia de Ofício arcana à escolha." },
      { name: "Coruja", porte: "Médio", minOverride: { TAM: 35 }, maxOverride: { TAM: 60 }, bonusText: "+5 Iniciativa em penumbra, escuridão ou durante voo controlado." }
    ]
  },
  {
    name: "Anão",
    porte: "Médio",
    min: { FOR: 30, DES: 15, CON: 35, INT: 20, EDU: 20, CAR: 15, FE: 20, TAM: 35 },
    max: { FOR: 85, DES: 65, CON: 90, INT: 75, EDU: 80, CAR: 65, FE: 80, TAM: 60 },
    basePassives: "Firmeza Anã (+10 para resistir a deslocamento forçado, exaustão e venenos).",
    subraces: [
      { name: "Anão da Forja / Montanha", minOverride: { FOR: 35, CON: 40 }, bonusText: "+15 em Ofício de Forja, Armeiro ou Cantaria." },
      { name: "Anão das Profundezas", minOverride: { INT: 25 }, skillBonus: { Navegação: 10 }, bonusText: "Visão no escuro; +10 Navegação subterrânea e resistência a toxinas." },
      { name: "Anão Mercador / Clanista", minOverride: { CAR: 20, EDU: 25 }, skillBonus: { "Negociação / Pechincha": 10 }, bonusText: "+10 Negociação / Pechincha e avaliação de gemas e metais." }
    ]
  },
  {
    name: "Mikró",
    porte: "Pequeno",
    min: { FOR: 10, DES: 35, CON: 20, INT: 20, EDU: 10, CAR: 20, FE: 20, TAM: 10 },
    max: { FOR: 50, DES: 90, CON: 70, INT: 75, EDU: 60, CAR: 75, FE: 75, TAM: 35 },
    skillBonus: { Furtividade: 15 },
    basePassives: "+15 Furtividade em Tocas e Trilhas; +20 para montar esconderijos, rastros falsos e armadilhas simples.",
    subraces: [
      { name: "Mikró das Tocas", skillBonus: { Sobrevivência: 10 }, bonusText: "+10 Sobrevivência e faro aguçado para perigos subterrâneos." },
      { name: "Mikró das Copas", skillBonus: { Acrobacia: 10 }, bonusText: "+10 Acrobacia e equilíbrio em galhos, cordas e telhados." },
      { name: "Mikró Urbano / Gatuno", skillBonus: { Arrombamento: 10 }, bonusText: "+10 Arrombamento e prestidigitação." }
    ]
  },
  {
    name: "Gnomo",
    porte: "Pequeno",
    min: { FOR: 10, DES: 25, CON: 15, INT: 35, EDU: 25, CAR: 15, FE: 10, TAM: 15 },
    max: { FOR: 55, DES: 80, CON: 75, INT: 90, EDU: 85, CAR: 70, FE: 60, TAM: 40 },
    skillBonus: { Arcano: 10 },
    basePassives: "+10 em Arcano ou Ofício Técnico.",
    subraces: [
      { name: "Gnomo Engenhoqueiro", minOverride: { EDU: 30 }, maxOverride: { EDU: 90 }, bonusText: "+15 em Ofícios mecânicos, alquímicos ou armadilhas." },
      { name: "Gnomo Arcanista", minOverride: { INT: 40 }, maxOverride: { INT: 95 }, skillBonus: { Arcano: 10 }, bonusText: "+10 Arcano e +1 fórmula memorizável adicional." },
      { name: "Gnomo das Raízes", minOverride: { CON: 20 }, skillBonus: { Natureza: 10 }, bonusText: "+10 Natureza e +10 para falar/lidar com animais pequenos." }
    ]
  },
  {
    name: "Canino",
    porte: "Médio",
    min: { FOR: 20, DES: 20, CON: 20, INT: 20, EDU: 15, CAR: 20, FE: 20, TAM: 35 },
    max: { FOR: 80, DES: 80, CON: 80, INT: 75, EDU: 70, CAR: 80, FE: 80, TAM: 85 },
    basePassives: "Imunidade à Licantropia; +5 Intuição/Rastreamento em trilha ou matilha.",
    subraces: [
      { name: "Lobo", porte: "Médio", minOverride: { TAM: 45 }, maxOverride: { TAM: 85 }, skillBonus: { Rastreamento: 10 }, bonusText: "+10 Rastreamento." },
      { name: "Cão", porte: "Médio", minOverride: { TAM: 35 }, maxOverride: { TAM: 75 }, skillBonus: { "Empatia / Ler Pessoas": 10 }, bonusText: "+10 Empatia / Ler Pessoas." },
      { name: "Raposa", porte: "Pequeno", minOverride: { TAM: 20 }, maxOverride: { TAM: 45 }, skillBonus: { Furtividade: 10 }, bonusText: "+10 Furtividade." },
      { name: "Chacal", porte: "Médio", minOverride: { TAM: 40 }, maxOverride: { TAM: 70 }, bonusText: "+5 para pressionar ou cercar alvo ferido." }
    ]
  },
  {
    name: "Flagelo",
    porte: "Variável",
    min: { FOR: 20, DES: 20, CON: 20, INT: 20, EDU: 20, CAR: 15, FE: 15, TAM: 20 },
    max: { FOR: 80, DES: 80, CON: 80, INT: 80, EDU: 80, CAR: 75, FE: 75, TAM: 80 },
    basePassives: "Com ≤50% PV: +5 testes ofensivos e -5 testes sociais na cena; Herança (1 bônus racial da raça de origem).",
    subraces: [
      { name: "Marca das Cinzas (Ígneo)", bonusText: "Resistência a fogo/calor; +1 dano ígneo quando ferido (≤50% PV)." },
      { name: "Marca Abissal (Sombrio)", skillBonus: { "Ocultismo & Eixos": 10 }, bonusText: "+10 Ocultismo & Eixos e +5 Furtividade em penumbra." },
      { name: "Marca de Sangue (Carmesim)", skillBonus: { Vigor: 10 }, bonusText: "+10 para resistir a Sangrando e choque físico." }
    ]
  },
  {
    name: "Santo",
    porte: "Variável",
    min: { FOR: 15, DES: 20, CON: 20, INT: 20, EDU: 20, CAR: 20, FE: 30, TAM: 20 },
    max: { FOR: 75, DES: 80, CON: 75, INT: 80, EDU: 80, CAR: 80, FE: 90, TAM: 75 },
    basePassives: "1x/combate anula efeito de corrupção/possessão/profano e recebe +20 resistência na cena; Herança (1 bônus racial).",
    subraces: [
      { name: "Tocado pela Luz / Solar", minOverride: { FE: 35 }, skillBonus: { "Religião & Cultos": 10 }, bonusText: "+2 pontos de Graça máximos e +10 Religião & Cultos." },
      { name: "Arauto / Mensageiro", minOverride: { CAR: 25 }, skillBonus: { Persuasão: 10 }, bonusText: "+10 Persuasão ou Autoridade / Liderança." },
      { name: "Penitente / Mártir", minOverride: { CON: 25 }, skillBonus: { "Primeiros Socorros": 10 }, bonusText: "+10 Primeiros Socorros ou Medicina ao curar aliados." }
    ]
  },
  {
    name: "Personalizada",
    porte: "Variável",
    min: { FOR: 1, DES: 1, CON: 1, INT: 1, EDU: 1, CAR: 1, FE: 0, TAM: 1 },
    max: { FOR: 100, DES: 100, CON: 100, INT: 100, EDU: 100, CAR: 100, FE: 100, TAM: 100 },
    basePassives: "Bônus definidos pelo Mestre da mesa.",
    subraces: []
  }
];

export const RACES_LIST = RACE_CATALOG.map((r) => r.name);

export function getRaceDefinition(raceName: string): RaceDefinition {
  const exact = RACE_CATALOG.find((r) => r.name === raceName);
  if (exact) return exact;
  const clean = raceName.split("—")[0].split("(")[0].trim();
  const byPrefix = RACE_CATALOG.find((r) => r.name.toLowerCase() === clean.toLowerCase());
  return byPrefix || RACE_CATALOG[0];
}

export function getEffectiveRaceProfile(raceName: string, subraceName?: string): EffectiveRaceProfile {
  const raceDef = getRaceDefinition(raceName);
  let targetSub = (subraceName || "").trim();
  if (!targetSub && raceName.includes("—")) {
    targetSub = raceName.split("—")[1].trim();
  }

  const subDef =
    raceDef.subraces.find((s) => s.name === targetSub) ||
    (raceDef.subraces.length > 0 ? raceDef.subraces[0] : undefined);

  const min: Record<AttributeKey, number> = { ...raceDef.min, ...(subDef?.minOverride || {}) };
  const max: Record<AttributeKey, number> = { ...raceDef.max, ...(subDef?.maxOverride || {}) };
  const porte = subDef?.porte || raceDef.porte;

  const skillBonus: Record<string, number> = { ...(raceDef.skillBonus || {}) };
  if (subDef?.skillBonus) {
    for (const [k, v] of Object.entries(subDef.skillBonus)) {
      skillBonus[k] = (skillBonus[k] || 0) + v;
    }
  }

  const passivesParts = [raceDef.basePassives, subDef?.bonusText].filter(Boolean);
  const passives = passivesParts.join(" | ");

  return {
    raceName: raceDef.name,
    subraceName: subDef?.name || "",
    displayName: subDef ? `${raceDef.name} (${subDef.name})` : raceDef.name,
    porte,
    min,
    max,
    skillBonus,
    passives
  };
}

export function getSkillRaceMinimum(skill: SkillEntry, char: CicatrizesCharacter): number {
  const profile = getEffectiveRaceProfile(char.race, char.subrace);
  const raceSkBonus = profile.skillBonus[skill.name] || 0;
  return (skill.base || 0) + raceSkBonus;
}

export function enforceRaceMinimums(char: CicatrizesCharacter): void {
  const profile = getEffectiveRaceProfile(char.race, char.subrace);
  char.race = profile.raceName;
  char.subrace = profile.subraceName;
  // Bônus raciais sempre sincronizados e bloqueados conforme a raça/sub-raça escolhida
  char.racialPassives = profile.passives;
  for (const { key } of ATTRIBUTE_META) {
    const minVal = profile.min[key];
    if ((char.attributes[key] ?? 0) < minVal) {
      char.attributes[key] = minVal;
    }
  }
}

export const ARCHETYPES_LIST = [
  "Bárbaro",
  "Batedor",
  "Guerreiro",
  "Mago",
  "Fervoroso",
  "Herdeiro",
  "Ocultista",
  "Mestre de Ofícios"
];

export function createDefaultSkills(): SkillEntry[] {
  const raw: Array<[string, AttributeKey, number, SkillEntry["category"]]> = [
    ["Acrobacia", "DES", 15, "Física"],
    ["Arcano", "INT", 1, "Mística"],
    ["Arremesso", "DES", 15, "Combate"],
    ["Arrombamento", "DES", 1, "Exploração"],
    ["Atletismo", "FOR", 20, "Física"],
    ["Autoridade / Liderança", "CAR", 10, "Social"],
    ["Cavalgar / Montaria", "DES", 10, "Exploração"],
    ["Disfarce", "CAR", 5, "Social"],
    ["Empatia / Ler Pessoas", "INT", 15, "Social"],
    ["Enganação", "CAR", 10, "Social"],
    ["Esquiva", "DES", 10, "Combate"],
    ["Furtividade", "DES", 20, "Exploração"],
    ["História & Doutrinas", "EDU", 10, "Mística"],
    ["Intimidação", "CAR", 10, "Social"],
    ["Investigação", "INT", 10, "Exploração"],
    ["Luta Desarmada", "FOR", 20, "Combate"],
    ["Medicina", "EDU", 5, "Mística"],
    ["Natureza", "EDU", 10, "Exploração"],
    ["Navegação", "INT", 10, "Exploração"],
    ["Negociação / Pechincha", "CAR", 10, "Social"],
    ["Ocultismo & Eixos", "INT", 5, "Mística"],
    ["Ouvir", "INT", 20, "Exploração"],
    ["Persuasão", "CAR", 10, "Social"],
    ["Primeiros Socorros", "EDU", 15, "Mística"],
    ["Rastreamento", "INT", 10, "Exploração"],
    ["Religião & Cultos", "FE", 10, "Mística"],
    ["Sobrevivência", "INT", 10, "Exploração"],
    ["Vigor", "CON", 10, "Física"],
    ["Visão / Percepção", "INT", 25, "Exploração"]
  ];

  return raw.map(([name, attr, base, category], idx) => ({
    id: `sk_${idx + 1}`,
    name,
    attr,
    base,
    points: 0,
    tempBonus: 0,
    category
  }));
}

export function createBlankCharacter(raceName = "Humano", subraceName?: string): CicatrizesCharacter {
  const profile = getEffectiveRaceProfile(raceName, subraceName);
  const initialAttrs: Record<AttributeKey, number> = { ...profile.min };

  const char: CicatrizesCharacter = {
    version: "0.9",
    name: "",
    player: "",
    race: profile.raceName,
    subrace: profile.subraceName,
    archetype: "Bárbaro",
    porteMode: "auto",
    deityOrPatron: "",
    origin: "",
    racialPassives: profile.passives,

    attributes: initialAttrs,

    hpCurrent: 10,
    hpBonus: 0,
    hideHpBarForPlayers: false,
    showHpBar: false,
    characterType: "PLAYER",
    defBonus: 0,
    armorDef: 0,
    shieldDef: 0,
    armorRD: 0,
    rdDamageType: "",
    armorPenalties: "",
    initBonus: 0,
    armorInitPenalty: 0,
    moveBonus: 0,
    armorMovePenalty: 0,
    dmgBonusOverride: "",
    attacksPerTurn: 1,

    gracePoints: 10,
    graceMax: 10,
    sigilsCurrent: 6,
    sigilsMax: 6,
    formulasMaxBonus: 0,
    pactTitle: "",
    pactPayments: "",
    pactAffinity: 0,
    elementalEnergyCurrent: 0,
    elementalEnergyMax: 0,
    elementalStyle: "",
    incarnateAxis: "",
    incarnateCorruption: 0,

    skills: createDefaultSkills(),
    crafts: [],
    scars: [],
    conditions: "",

    marcosTemp: 0,
    marcos: {
      Combatente: 0,
      Batedor: 0,
      Social: 0,
      Geral: 0,
      Sagrado: 0,
      Encarnado: 0,
      Erudito: 0,
      Arcano: 0,
      Livre: 0,
      DadosMelhoria: 0
    },
    feats: [],
    magics: [],

    coins: { po: 10, pp: 0, pc: 0 },
    items: [],
    mount: {
      name: "",
      type: "",
      hpCurrent: 0,
      hpMax: 0,
      rd: 0,
      move: "15 m",
      saddleReserve: 0
    },

    notes: {
      concept: "",
      vowsAndTaboos: "",
      contacts: "",
      backstory: ""
    }
  };

  const stats = calculateDerivedStats(char);
  char.hpCurrent = stats.hpMax;
  return char;
}

export function createExampleCharacter(): CicatrizesCharacter {
  const base = createBlankCharacter("Humano", "Fronteiriço de Thur");
  base.name = "Kaelen de Thur";
  base.player = "Mercenário";
  base.archetype = "Bárbaro";
  base.deityOrPatron = "Vyrneth / Eixo das Cinzas";
  base.origin = "Filly — Fronteira de Thur";

  base.attributes = {
    FOR: 65,
    DES: 55,
    CON: 60,
    INT: 40,
    EDU: 35,
    CAR: 30,
    FE: 25,
    TAM: 60
  };

  base.armorDef = 6;
  base.shieldDef = 2;
  base.armorRD = 2;
  base.armorInitPenalty = -4;
  base.gracePoints = 12;
  base.graceMax = 12;

  const boost: Record<string, number> = {
    Atletismo: 25,
    Vigor: 20,
    Esquiva: 20,
    Sobrevivência: 20,
    Intimidação: 15,
    "Visão / Percepção": 15,
    Rastreamento: 15
  };
  base.skills = base.skills.map((s) => ({
    ...s,
    points: boost[s.name] ?? 0
  }));

  base.crafts = [
    {
      id: "cr_1",
      name: "Machado de Guerra",
      type: "Arma",
      attr: "FOR",
      points: 35,
      bonus: 0,
      notes: "1d8 / 1d10 + BD • Corte"
    },
    {
      id: "cr_2",
      name: "Escudo Comum / Redondo",
      type: "Escudo",
      attr: "FOR",
      points: 20,
      bonus: 0,
      notes: "+2 Defesa"
    }
  ];

  base.feats = [
    {
      id: "ft_1",
      name: "Sobrevivente Obstinado",
      category: "Geral",
      prereq: "1 Marco Geral",
      effect: "Sua Vida máxima aumenta em +2 PV permanentemente."
    },
    {
      id: "ft_2",
      name: "Corpo Remendado",
      category: "Iniciais",
      prereq: "Passado de guerra ou cicatrizes",
      effect: "+10 em testes para resistir a Sangrando e choque físico."
    }
  ];
  base.hpBonus = 2;

  base.items = [
    {
      id: "it_1",
      name: "Machado de Guerra",
      itemType: "Arma",
      qty: 1,
      weight: "2,2 kg",
      charges: "—",
      notes: "1d8 (1 mão) / 1d10 (2 mãos).",
      equipped: true,
      damage: "1d8 / 1d10 + BD",
      damageType: "Corte",
      range: "Corpo a corpo",
      weaponAttr: "FOR",
      traits: ["Versátil", "Brutal"]
    },
    {
      id: "it_2",
      name: "Armadura de Malha (Cota de Malha)",
      itemType: "Armadura",
      qty: 1,
      weight: "9,0 kg",
      charges: "—",
      notes: "Anéis de aço entrelaçados.",
      equipped: true,
      armorDefBonus: 6,
      armorRD: 2,
      armorInitPenalty: -4,
      armorMovePenalty: 0,
      armorStealthPenalty: -10
    },
    {
      id: "it_3",
      name: "Escudo Comum / Redondo",
      itemType: "Escudo",
      qty: 1,
      weight: "2,8 kg",
      charges: "—",
      notes: "Madeira reforçada com aro de ferro.",
      equipped: true,
      shieldDefBonus: 2,
      shieldBlockReaction: "Reação (10%): +3 Defesa contra 1 ataque",
      shieldFamilyAbility: "Habilidade (20%): Empurrão de Escudo / Cobertura",
      shieldMovePenalty: 0
    }
  ];

  const calc = calculateDerivedStats(base);
  base.hpCurrent = calc.hpMax;
  return base;
}

export function getAttributeBonus(value: number): number {
  const v = Math.max(0, Math.min(100, Math.floor(value || 0)));
  if (v <= 10) return -15;
  if (v <= 20) return -10;
  if (v <= 30) return -8;
  if (v <= 40) return -5;
  if (v <= 50) return 0;
  if (v <= 60) return 5;
  if (v <= 70) return 8;
  if (v <= 80) return 12;
  if (v <= 90) return 16;
  return 20;
}

export function formatSigned(n: number): string {
  return n >= 0 ? `+${n}` : `${n}`;
}

export function resolvePorte(char: CicatrizesCharacter): "Pequeno" | "Médio" | "Grande" {
  if (char.porteMode !== "auto") return char.porteMode;
  const profile = getEffectiveRaceProfile(char.race, char.subrace);
  if (profile.porte !== "Variável") return profile.porte;
  const tam = char.attributes.TAM;
  if (tam <= 40) return "Pequeno";
  if (tam <= 70) return "Médio";
  return "Grande";
}

export function calculateDamageBonus(forVal: number, tamVal: number, porte: "Pequeno" | "Médio" | "Grande"): string {
  const sum = (forVal || 0) + (tamVal || 0);
  const tiers = ["-2", "-1d4", "-1", "-1d2", "+0", "+1", "+1d4", "+1d6", "+1d8"];
  let idx = 0;
  if (sum >= 183) idx = 8;
  else if (sum >= 165) idx = 7;
  else if (sum >= 145) idx = 6;
  else if (sum >= 125) idx = 5;
  else if (sum >= 105) idx = 4;
  else if (sum >= 85) idx = 3;
  else if (sum >= 75) idx = 2;
  else if (sum >= 65) idx = 1;

  if (porte === "Pequeno") idx = Math.max(0, idx - 1);
  if (porte === "Grande") idx = Math.min(tiers.length - 1, idx + 1);
  return tiers[idx];
}

function getAttributePointCost(value: number): number {
  const val = Math.max(0, value || 0);
  return val <= 50 ? val : 50 + (val - 50) * 2;
}

export function calculateTotalSkillPointsSpent(char: CicatrizesCharacter): number {
  const baseSkillsPts = char.skills.reduce((acc, sk) => acc + Math.max(0, sk.points || 0), 0);
  const craftPts = char.crafts.reduce((acc, cr) => acc + Math.max(0, cr.points || 0), 0);
  return baseSkillsPts + craftPts;
}

export function calculateDerivedStats(char: CicatrizesCharacter) {
  const a = char.attributes;
  const profile = getEffectiveRaceProfile(char.race, char.subrace);
  const porte = resolvePorte(char);

  const totalBruto = ATTRIBUTE_META.reduce((acc, { key }) => acc + (a[key] || 0), 0);
  const minSum = ATTRIBUTE_META.reduce((acc, { key }) => acc + (profile.min[key] || 0), 0);
  const pointsAboveMin = Math.max(0, totalBruto - minSum);

  const weightedPointsSpent = ATTRIBUTE_META.reduce((acc, { key }) => {
    const currentCost = getAttributePointCost(a[key] || 0);
    const baseCost = getAttributePointCost(profile.min[key] || 0);
    return acc + Math.max(0, currentCost - baseCost);
  }, 0);

  const skillPointsSpent = calculateTotalSkillPointsSpent(char);

  const divisor = porte === "Pequeno" ? 12 : porte === "Grande" ? 8 : 10;
  const baseHp = Math.max(1, Math.floor((a.CON + a.TAM) / divisor));
  const hpMax = Math.max(1, baseHp + (char.hpBonus || 0));
  const deathThreshold = -Math.ceil(hpMax / 3);
  const scarTrigger = Math.ceil((hpMax * 2) / 3);

  const defesaBase = Math.floor(a.DES / 20);
  const defesaTotal = defesaBase + (char.armorDef || 0) + (char.shieldDef || 0) + (char.defBonus || 0);

  const initBase = Math.floor((a.DES + a.INT) / 2);
  const iniciativa = initBase + (char.armorInitPenalty || 0) + (char.initBonus || 0);

  const baseMove = porte === "Pequeno" ? 7.5 : porte === "Grande" ? 10.5 : 9;
  let desMove = 0;
  if (a.DES <= 20) desMove = -1.5;
  else if (a.DES <= 40) desMove = 0;
  else if (a.DES <= 60) desMove = 1.5;
  else if (a.DES <= 80) desMove = 3;
  else desMove = 4.5;
  const movimento = Math.max(1.5, baseMove + desMove + (char.armorMovePenalty || 0) + (char.moveBonus || 0));

  const forPlusTam = a.FOR + a.TAM;
  const tamForDamageBonus =
    a.TAM + (profile.raceName === "Povo Pedra" && profile.subraceName === "Colosso" ? 10 : 0);
  const bonusDano = char.dmgBonusOverride.trim() || calculateDamageBonus(a.FOR, tamForDamageBonus, porte);

  const formulasMax = Math.max(0, a.EDU + (char.formulasMaxBonus || 0));

  return {
    porte,
    totalBruto,
    minSum,
    pointsAboveMin,
    weightedPointsSpent,
    skillPointsSpent,
    hpMax,
    deathThreshold,
    scarTrigger,
    defesaBase,
    defesaTotal,
    iniciativa,
    movimento,
    forPlusTam,
    bonusDano,
    formulasMax
  };
}

export function getSkillTotal(skill: SkillEntry, char: CicatrizesCharacter): number {
  const attrBonus = getAttributeBonus(char.attributes[skill.attr]);
  const minRace = getSkillRaceMinimum(skill, char);
  const raw = minRace + (skill.points || 0) + attrBonus + (skill.tempBonus || 0);
  return Math.max(1, Math.min(100, raw));
}

export function getCraftTotal(craft: CraftSkillEntry, char: CicatrizesCharacter): number {
  const attrBonus = getAttributeBonus(char.attributes[craft.attr]);
  const raw = (craft.points || 0) + attrBonus + (craft.bonus || 0);
  return Math.max(1, Math.min(100, raw));
}

export function evaluateD100(roll: number, target: number): RollLogEntry["outcome"] {
  if (roll <= 5) return "CRÍTICO";
  if (roll >= 96) return "ERRO CRÍTICO";
  if (roll <= Math.floor(target / 2)) return "ÓTIMO";
  if (roll <= target) return "SUCESSO";
  return "FALHA";
}

export function parseAndRollDice(expr: string): { total: number; rolls: number[]; clean: string } | null {
  const clean = expr.replace(/\s+/g, "").toLowerCase();
  const match = clean.match(/^(\d+)d(2|4|6|8|10|12|20|100)([+-]\d+)?$/);
  if (!match) return null;
  const count = Math.min(50, Math.max(1, parseInt(match[1], 10)));
  const sides = parseInt(match[2], 10);
  const mod = match[3] ? parseInt(match[3], 10) : 0;

  const rolls: number[] = [];
  for (let i = 0; i < count; i++) {
    rolls.push(Math.floor(Math.random() * sides) + 1);
  }
  const sum = rolls.reduce((a, b) => a + b, 0) + mod;
  return { total: sum, rolls, clean };
}
