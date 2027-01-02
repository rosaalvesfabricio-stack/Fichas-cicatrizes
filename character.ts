import { ItemKind } from "./catalogs";
import { getWeaponAttackBase } from "./weapon-rules";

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
  attr: AttributeKey | "";
  points: number;
  bonus: number;
  notes: string;
  includeBD?: boolean;
  /** Identifica ataques sincronizados automaticamente a partir de outra seção da ficha. */
  attackSourceKey?: string;
  /** Fórmula de dano estruturada, separada das notas descritivas. */
  attackDamage?: string;
  /** Ataques em área podem dispensar teste de acerto, conforme cadastro da habilidade. */
  attackMode?: "normal" | "automatic";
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

export type PactPatronType = "Infernal" | "Feérico" | "Encarnado" | "Não definido";

export interface PactPatronEntry {
  id: string;
  name: string;
  type: PactPatronType;
  /** Poder do patrono: 1 a 5. Cada nível permite até 2 níveis de ritual pactual. */
  level: number;
  /** Afinidade individual com este patrono, independente dos demais. */
  affinity: number;
  payments: string;
  notes: string;
}

export interface MagicEntry {
  id: string;
  name: string;
  type: "Arcana" | "Milagre" | "Pacto" | "Usurpação" | "Encarnado";
  cost: string;
  effect: string;
  /** Vínculo do ritual a um patrono específico. */
  patronId?: string;
  /** Nível escolhido deste ritual pactual (1–10), independente dos outros rituais. */
  ritualLevel?: number;
  ritualCategory?: string;
  ritualActive?: boolean;
  /** Família de Usurpação: Natural, Fragmento ou Corrente. */
  ritualFamily?: string;
  /** Afinidade escolhida para este ritual de Usurpação. */
  ritualAffinity?: number;
  ritualNotes?: string;
  // Campos opcionais para cadastro detalhado de fórmulas arcanas.
  alphabet?: string;
  path?: string;
  castingTime?: string;
  preparationTime?: string;
  range?: string;
  area?: string;
  duration?: string;
  targets?: string;
  sigils?: string;
  runes?: string;
  elements?: string;
  ppd?: string;
  ppdDetails?: string;
  damage?: string;
  difficulty?: string;
  successChance?: string;
  resistance?: string;
  components?: string;
  requirements?: string;
  limitations?: string;
  formula?: string;
  notes?: string;
  source?: string;
}

export interface MinionSkillEntry {
  id: string;
  name: string;
  value: number;
  notes: string;
}

export interface MinionActionEntry {
  id: string;
  name: string;
  kind: "Ataque" | "Habilidade";
  attackType?: "melee" | "ranged" | "area" | "debuff";
  damage: string;
  damageType: string;
  range: string;
  notes: string;
}

export interface MinionTraitEntry {
  name: string;
  difficulty: number;
  notes: string;
}

export interface MinionAttributeBounds {
  min: number;
  max: number;
}

export interface MinionEntry {
  id: string;
  name: string;
  concept: string;
  kind: "Minion" | "Invocação";
  source: string;
  linkedMagicId?: string;
  runes: { moldar: number; mover: number; aumentar: number; diminuir: number };
  runeCount: number;
  timeTier: string;
  sigils: number;
  ccd: number;
  ccdBreakdown: string;
  bandLabel: string;
  bandIndex: number;
  attrPoints: number;
  skillPoints: number;
  damageBand: string;
  baseTraits: number;
  maxActions: number;
  size: string;
  material: string;
  attributes: Record<AttributeKey, number>;
  attributeBounds: Record<"FOR" | "DES" | "CON" | "TAM", MinionAttributeBounds>;
  mentalMax: Record<"INT" | "EDU" | "CAR", number>;
  hpMax: number;
  rd: number;
  initiativeBonus: number;
  traits: MinionTraitEntry[];
  difficultyNotes: string;
  /** Penalidade (valor absoluto) dos sigilos da fórmula arcana base, somada por traço extra. */
  sigilPenalty: number;
  skills: MinionSkillEntry[];
  actions: MinionActionEntry[];
  notes: string;
  createdAt: number;
  updatedAt: number;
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

  // Campos exclusivos de Notas (carta, livro, diário etc.)
  noteKind?: "Carta" | "Livro" | "Diário" | "Nota" | string;
  noteContent?: string;
  /** Valor de referência em PO para desmanche/fabricação. */
  craftValuePo?: number;
}

export type CraftingProjectKind = "arma" | "pocao" | "melhoria" | "arcana";

export interface CraftingProject {
  id: string;
  name: string;
  kind: CraftingProjectKind;
  /** Custo de materiais em peças de ouro (PO). */
  materialsCostPo: number;
  /** Dias de trabalho necessários para concluir o projeto. */
  daysRequired: number;
  /** Dias de trabalho já acumulados (cada teste de Ofício representa um dia). */
  daysWorked: number;
  /** Ofício usado no teste (nome da perícia de Ofício da ficha). */
  craftName: string;
  /** Dificuldade (valor-alvo do teste de Ofício em d100). */
  difficulty: number;
  /** Soma das margens de sucesso obtidas nos testes bem-sucedidos. */
  marginTotal: number;
  /** Efeito ou descrição do resultado (arma, poção, fórmula arcana...). */
  effect: string;
  /** Custo em fórmulas para projetos arcanos. */
  formulaCost?: number;
  /** Efeito da fórmula arcana criada ao concluir (opcional). */
  formulaEffect?: string;
  /** Status do projeto. */
  status: "em andamento" | "concluído";
  resultItemId?: string;
  resultMagicId?: string;
  createdAt: number;
  updatedAt: number;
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

export interface IncarnateAttackEntry {
  id: string;
  name: string;
  baseEE: number;
  areaBand: number;
  distanceBand: number;
  notes: string;
}

export interface CombatActionEntry {
  id: string;
  name: string;
  kind: "Ataque" | "Magia";
  skillValue: number;
  bonus: number;
  attacks: number;
  rollMode: "normal" | "advantage" | "disadvantage";
  damageFormula: string;
  rangeMeters: number;
  damageType: string;
  description: string;
  /** Ações em área que acertam automaticamente, conforme regra da ficha. */
  automatic?: boolean;
  advantageCount?: number;
  disadvantageCount?: number;
  damageBonus?: number;
  sourceCraftId?: string;
  /** Recarga / munição (arma de fogo ou besta): disparos antes de recarregar. */
  ammoMax?: number;
  ammoCurrent?: number;
  /** Custo da recarga (ex.: "1 Ação Rápida"). */
  reloadCost?: string;
  /** Empunhadura da arma no ataque (ex.: "Uma Mão", "Duas Mãos"). */
  grip?: "Uma Mão" | "Duas Mãos";
  /**
   * Modificadores individuais por golpe quando a ação tem mais de um ataque.
   * Índice 0 = 1º ataque; índices extras (2º, 3º...) assumem desvantagem 1
   * quando não configurados.
   */
  attackModifiers?: Array<{ advantageCount?: number; disadvantageCount?: number }>;
}

export interface CicatrizesCharacter {
  version: string;
  /** Versão do modelo de investimento: 2 = custo dobrado acima de 50. */
  pointCostVersion?: number;
  name: string;
  player: string;
  race: string;
  subrace: string;
  archetype: string;
  porteMode: PorteCorporal;
  deityOrPatron: string;
  /** Divindade selecionada e caixas de princípios assumidos na aba Fé. */
  faithDeityId?: string;
  faithRuleChecks?: string[];
  origin: string;
  racialPassives: string;
  /** Preferências visuais salvas por ficha (tema e organização das abas). */
  ui?: {
    /** Tema visual desta ficha (inclui "system" para seguir o sistema). */
    theme?: string;
    /** Ordem personalizada das abas. */
    tabOrder?: string[];
    /** Abas fixadas no início da barra. */
    pinnedTabs?: string[];
  };

  attributes: Record<AttributeKey, number>;

  hpCurrent: number;
  hpBonus: number;
  /** Bônus de vida negativa adicional antes de morrer (amplia o limiar de morte). */
  negativeHpBonus: number;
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
  pactPatrons: PactPatronEntry[];
  usurpationAffinities: { natural: number; fragment: number; chain: number };
  elementalEnergyCurrent: number;
  elementalEnergyMax: number;
  elementalStyle: string;
  incarnateAxis: string;
  incarnateCorruption: number;
  incarnateAttacks: IncarnateAttackEntry[];
  combatActions?: CombatActionEntry[];
  combatActionsCollapsed?: boolean;
  /** Projetos de fabricação/desmanche e criação de fórmulas arcanas. */
  craftingProjects?: CraftingProject[];
  /** Versão da automação de itens equipados (1 = bônus derivados de equipped). */
  equipAutoVersion?: number;

  skills: SkillEntry[];
  crafts: CraftSkillEntry[];
  /** Marcações manuais de sucessos e anotações da sessão atual. */
  sessionMarks?: { skills: string[]; crafts: string[]; craftNotes: string };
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
  minions: MinionEntry[];

  coins: { po: number; pl: number; pp: number; pc: number };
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
    /** URL http(s) ou imagem comprimida em data URL. */
    portraitImage?: string;
    concept: string;
    vowsAndTaboos: string;
    contacts: string;
    backstory: string;
    /** Dossiê narrativo para NPCs e criaturas; conteúdo descritivo, sem alterar regras. */
    creatureDescription?: string;
    creatureNature?: string;
    creatureBehavior?: string;
    creatureOrigin?: string;
    creatureTactics?: string;
    /** Ecologia e rotina para dossiês de NPCs/criaturas. */
    creatureDailyLife?: string;
    creatureDiet?: string;
    creatureReproduction?: string;
    creatureSocial?: string;
    creatureTerritory?: string;
    creatureSigns?: string;
    /** Prompt editável para gerar uma arte top-down da criatura/personagem. */
    imagePrompt?: string;
  };
}

export const ATTRIBUTE_META: { key: AttributeKey; label: string }[] = [
  { key: "FOR", label: "FORÇA (FOR)" },
  { key: "DES", label: "DESTREZA (DES)" },
  { key: "CON", label: "CONSTITUIÇÃO (CON)" },
  { key: "INT", label: "INTELIGÊNCIA (INT)" },
  { key: "EDU", label: "EDUCAÇÃO (EDU)" },
  { key: "CAR", label: "CARISMA (CAR)" },
  { key: "FE", label: "FÉ (FE)" },
  { key: "TAM", label: "TAMANHO (TAM)" }
];

export const RACE_CATALOG: RaceDefinition[] = [
  {
    name: "Humano",
    porte: "Médio",
    min: { FOR: 20, DES: 20, CON: 20, INT: 20, EDU: 20, CAR: 20, FE: 20, TAM: 50 },
    max: { FOR: 80, DES: 80, CON: 80, INT: 80, EDU: 80, CAR: 80, FE: 80, TAM: 70 },
    basePassives: "Adaptabilidade Humana (+20 pontos iniciais de atributo; +1 Feito Inicial extra).",
    subraces: []
  },
  {
    name: "Orc",
    porte: "Médio",
    min: { FOR: 40, DES: 20, CON: 35, INT: 20, EDU: 10, CAR: 15, FE: 25, TAM: 50 },
    max: { FOR: 90, DES: 70, CON: 90, INT: 70, EDU: 60, CAR: 65, FE: 80, TAM: 85 },
    basePassives: "+5 HP máximos; +10 em testes para empurrar, erguer, arrastar ou segurar peso.",
    subraces: []
  },
  {
    name: "Goblin",
    porte: "Pequeno",
    min: { FOR: 10, DES: 35, CON: 15, INT: 20, EDU: 10, CAR: 15, FE: 0, TAM: 15 },
    max: { FOR: 55, DES: 90, CON: 60, INT: 75, EDU: 50, CAR: 70, FE: 0, TAM: 40 },
    skillBonus: { Furtividade: 10 },
    basePassives: "+10 Furtividade; 1x/combate após acertar ataque, move 1,5 m sem ação ou AOP.",
    subraces: []
  },
  {
    name: "Elfo",
    porte: "Médio",
    min: { FOR: 15, DES: 20, CON: 20, INT: 25, EDU: 20, CAR: 20, FE: 20, TAM: 35 },
    max: { FOR: 70, DES: 80, CON: 75, INT: 85, EDU: 85, CAR: 80, FE: 80, TAM: 65 },
    skillBonus: { Natureza: 20 },
    basePassives: "+20 Natureza; regenera 1d4 PV a cada 4h de descanso em vegetação abundante sem precisar de alimento.",
    subraces: []
  },
  {
    name: "Felino",
    porte: "Médio",
    min: { FOR: 20, DES: 30, CON: 20, INT: 20, EDU: 15, CAR: 20, FE: 20, TAM: 35 },
    max: { FOR: 80, DES: 90, CON: 75, INT: 80, EDU: 75, CAR: 80, FE: 75, TAM: 75 },
    basePassives: "Reflexos Felinos (+5 Defesa Base vs Ataques de Oportunidade).",
    subraces: [
      { name: "Cattus", porte: "Pequeno", minOverride: { TAM: 20 }, maxOverride: { TAM: 40 }, skillBonus: { Intuição: 10 }, bonusText: "+10 Intuição." },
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
    subraces: []
  },
  {
    name: "Mikró",
    porte: "Pequeno",
    min: { FOR: 10, DES: 35, CON: 20, INT: 20, EDU: 10, CAR: 20, FE: 20, TAM: 10 },
    max: { FOR: 50, DES: 90, CON: 70, INT: 75, EDU: 60, CAR: 75, FE: 75, TAM: 35 },
    skillBonus: { Furtividade: 15 },
    basePassives: "+15 Furtividade em Tocas e Trilhas; +20 para montar esconderijos, rastros falsos e armadilhas simples.",
    subraces: []
  },
  {
    name: "Gnomo",
    porte: "Pequeno",
    min: { FOR: 10, DES: 25, CON: 15, INT: 35, EDU: 25, CAR: 15, FE: 10, TAM: 15 },
    max: { FOR: 55, DES: 80, CON: 75, INT: 90, EDU: 85, CAR: 70, FE: 60, TAM: 40 },
    skillBonus: { Arcano: 10 },
    basePassives: "+10 em Arcano ou Ofício Técnico.",
    subraces: []
  },
  {
    name: "Canino",
    porte: "Médio",
    min: { FOR: 20, DES: 20, CON: 20, INT: 20, EDU: 15, CAR: 20, FE: 20, TAM: 35 },
    max: { FOR: 80, DES: 80, CON: 80, INT: 75, EDU: 70, CAR: 80, FE: 80, TAM: 85 },
    basePassives: "Imunidade à Licantropia; +5 em Intuição e Rastreamento quando seguir trilha, proteger território ou agir junto de aliados.",
    subraces: [
      { name: "Lobo", porte: "Médio", minOverride: { TAM: 45 }, maxOverride: { TAM: 85 }, skillBonus: { Rastreamento: 10 }, bonusText: "+10 Rastreamento." },
      { name: "Cão", porte: "Médio", minOverride: { TAM: 35 }, maxOverride: { TAM: 75 }, skillBonus: { Intuição: 10 }, bonusText: "+10 Intuição." },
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
    subraces: []
  },
  {
    name: "Santo",
    porte: "Variável",
    min: { FOR: 15, DES: 20, CON: 20, INT: 20, EDU: 20, CAR: 20, FE: 30, TAM: 20 },
    max: { FOR: 75, DES: 80, CON: 75, INT: 80, EDU: 80, CAR: 80, FE: 90, TAM: 75 },
    basePassives: "1x/combate anula efeito de corrupção/possessão/profano e recebe +20 resistência na cena; Herança (1 bônus racial).",
    subraces: []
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
  // Lista oficial de 27 perícias fixas — Manual dos Mercenários, Cicatrizes v0.9.
  // Perícias de armas, instrumentos, elementos e demais Ofícios ficam em crafts.
  const raw: Array<[string, AttributeKey, number, SkillEntry["category"]]> = [
    ["Visão", "INT", 25, "Exploração"],
    ["Ouvir", "INT", 20, "Exploração"],
    ["Furtividade", "DES", 20, "Exploração"],
    ["Atletismo", "FOR", 20, "Física"],
    ["Acrobacia", "DES", 15, "Física"],
    ["Sobrevivência", "INT", 10, "Exploração"],
    ["Navegação", "INT", 10, "Exploração"],
    ["Rastreamento", "INT", 10, "Exploração"],
    ["Esquiva", "DES", 10, "Combate"],
    ["Vigor", "CON", 10, "Física"],
    ["Persuasão", "CAR", 10, "Social"],
    ["Enganação", "CAR", 5, "Social"],
    ["Intimidação", "CAR", 10, "Social"],
    ["Intuição", "INT", 10, "Social"],
    ["Etiqueta", "EDU", 5, "Social"],
    ["Liderança", "CAR", 5, "Social"],
    ["Religião", "EDU", 5, "Mística"],
    ["Ocultismo", "INT", 5, "Mística"],
    ["Arcano", "INT", 5, "Mística"],
    ["História", "EDU", 5, "Mística"],
    ["Natureza", "INT", 10, "Exploração"],
    ["Investigação", "INT", 10, "Exploração"],
    ["Idiomas", "EDU", 1, "Mística"],
    ["Primeiros Socorros", "EDU", 10, "Mística"],
    ["Medicina", "EDU", 5, "Mística"],
    ["Arrombamento", "DES", 1, "Exploração"],
    ["Arremesso", "DES", 15, "Combate"]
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
    pointCostVersion: 2,
    name: "",
    player: "",
    race: profile.raceName,
    subrace: profile.subraceName,
    archetype: "Bárbaro",
    porteMode: "auto",
    deityOrPatron: "",
    origin: "",
    racialPassives: profile.passives,
    ui: {},

    attributes: initialAttrs,

    hpCurrent: 10,
    hpBonus: 0,
    negativeHpBonus: 0,
    hideHpBarForPlayers: false,
    showHpBar: false,
    characterType: "NPC",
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
    pactPatrons: [],
    usurpationAffinities: { natural: 0, fragment: 0, chain: 0 },
    elementalEnergyCurrent: 0,
    elementalEnergyMax: 0,
    elementalStyle: "",
    incarnateAxis: "",
    incarnateCorruption: 0,
    incarnateAttacks: [],
    combatActions: [],
    craftingProjects: [],
    equipAutoVersion: 1,

    skills: createDefaultSkills(),
    crafts: [],
    sessionMarks: { skills: [], crafts: [], craftNotes: "" },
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
    minions: [],

    coins: { po: 10, pl: 0, pp: 0, pc: 0 },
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
      backstory: "",
      creatureDescription: "",
      creatureNature: "",
      creatureBehavior: "",
      creatureOrigin: "",
      creatureTactics: "",
      imagePrompt: ""
    }
  };

  const stats = calculateDerivedStats(char);
  char.hpCurrent = stats.hpMax;
  return char;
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

/** Custo total para comprar um aumento a partir de um valor-base. */
export function getPointsSpentForIncrease(baseValue: number, increase: number): number {
  const base = Math.max(0, Number(baseValue) || 0);
  const target = base + Math.max(0, Number(increase) || 0);
  return Math.max(0, getAttributePointCost(target) - getAttributePointCost(base));
}

/** Converte pontos investidos em aumento: 1:1 até 50; depois 2:1. */
export function getIncreaseFromPointsSpent(baseValue: number, pointsSpent: number): number {
  const base = Math.max(0, Number(baseValue) || 0);
  const budget = Math.max(0, Math.floor(Number(pointsSpent) || 0));
  const pointsToFifty = Math.max(0, 50 - base);
  const firstTierIncrease = Math.min(budget, pointsToFifty);
  return firstTierIncrease + Math.floor((budget - firstTierIncrease) / 2);
}

/** Custo investido em um atributo acima do mínimo racial. */
export function getAttributePointsSpent(value: number, minimum: number): number {
  return Math.max(0, getAttributePointCost(value) - getAttributePointCost(minimum));
}

export function calculateTotalSkillPointsSpent(char: CicatrizesCharacter): number {
  // SkillEntry.points e CraftSkillEntry.points armazenam pontos efetivamente investidos.
  const baseSkillsPts = char.skills.reduce((acc, sk) => acc + Math.max(0, sk.points || 0), 0);
  const craftPts = char.crafts.reduce((acc, cr) => acc + Math.max(0, cr.points || 0), 0);
  return baseSkillsPts + craftPts;
}

export interface EquippedBonuses {
  armorDef: number;
  shieldDef: number;
  armorRD: number;
  armorInitPenalty: number;
  armorMovePenalty: number;
  armorName: string;
  shieldName: string;
  equippedArmor: ItemEntry[];
  equippedShields: ItemEntry[];
  equippedWeapons: ItemEntry[];
}

/**
 * Bônus automáticos dos itens marcados como equipados (seção "Itens Equipados").
 * Os campos manuais da ficha (armorDef, shieldDef, armorRD, ...) continuam
 * funcionando como ajustes extras e não são sobrescritos.
 */
export function computeEquippedBonuses(char: Pick<CicatrizesCharacter, "items"> | undefined | null): EquippedBonuses {
  const result: EquippedBonuses = {
    armorDef: 0, shieldDef: 0, armorRD: 0, armorInitPenalty: 0, armorMovePenalty: 0,
    armorName: "", shieldName: "", equippedArmor: [], equippedShields: [], equippedWeapons: []
  };
  const items = Array.isArray(char?.items) ? char!.items : [];
  for (const item of items) {
    if (!item || item.equipped !== true) continue;
    if (item.itemType === "Armadura") {
      const def = Number(item.armorDefBonus) || 0;
      result.armorDef += def;
      result.armorRD += Number(item.armorRD) || 0;
      result.armorInitPenalty += Number(item.armorInitPenalty) || 0;
      result.armorMovePenalty += Number(item.armorMovePenalty) || 0;
      result.equippedArmor.push(item);
      if (!result.armorName) result.armorName = item.name || "Armadura";
    } else if (item.itemType === "Escudo") {
      result.shieldDef += Number(item.shieldDefBonus) || 0;
      result.armorMovePenalty += Number(item.shieldMovePenalty) || 0;
      result.equippedShields.push(item);
      if (!result.shieldName) result.shieldName = item.name || "Escudo";
    } else if (item.itemType === "Arma") {
      result.equippedWeapons.push(item);
    }
  }
  return result;
}

/** Escudo equipado (para a reação de escudo antes da rolagem do ataque). */
export function getEquippedShield(char: Pick<CicatrizesCharacter, "items"> | undefined | null): { name: string; defBonus: number; reaction: string; familyAbility: string; movePenalty: number } | null {
  const shields = computeEquippedBonuses(char).equippedShields;
  if (!shields.length) return null;
  const shield = shields[0];
  return {
    name: shield.name || "Escudo",
    defBonus: Number(shield.shieldDefBonus) || 0,
    reaction: shield.shieldBlockReaction || "Reação de escudo: +" + (Number(shield.shieldDefBonus) || 0) + " Defesa contra 1 ataque",
    familyAbility: shield.shieldFamilyAbility || "",
    movePenalty: Number(shield.shieldMovePenalty) || 0
  };
}

export function calculateDerivedStats(char: CicatrizesCharacter) {
  const a = char.attributes;
  const equip = computeEquippedBonuses(char);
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
  const negativeHpBonus = Math.max(0, Math.floor(Number(char.negativeHpBonus) || 0));
  const deathThreshold = -Math.ceil(hpMax / 3) - negativeHpBonus;
  const scarTrigger = Math.ceil((hpMax * 2) / 3);

  const defesaBase = Math.floor(a.DES / 20);
  const armorDefTotal = (char.armorDef || 0) + equip.armorDef;
  const shieldDefTotal = (char.shieldDef || 0) + equip.shieldDef;
  const defesaTotal = defesaBase + armorDefTotal + shieldDefTotal + (char.defBonus || 0);
  const rdTotal = Math.max(0, (char.armorRD || 0) + equip.armorRD);

  const initBase = Math.floor((a.DES + a.INT) / 2);
  const iniciativa = initBase + (char.armorInitPenalty || 0) + equip.armorInitPenalty + (char.initBonus || 0);

  const baseMove = porte === "Pequeno" ? 7.5 : porte === "Grande" ? 10.5 : 9;
  let desMove = 0;
  if (a.DES <= 20) desMove = -1.5;
  else if (a.DES <= 40) desMove = 0;
  else if (a.DES <= 60) desMove = 1.5;
  else if (a.DES <= 80) desMove = 3;
  else desMove = 4.5;
  const movimento = Math.max(1.5, baseMove + desMove + (char.armorMovePenalty || 0) + equip.armorMovePenalty + (char.moveBonus || 0));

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
    armorDefTotal,
    shieldDefTotal,
    rdTotal,
    equipped: equip,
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
  const purchasedIncrease = getIncreaseFromPointsSpent(minRace, skill.points || 0);
  // Penalidade de atributo não reduz a perícia abaixo do mínimo racial/base.
  // Modificadores temporários são aplicados depois e podem alterar esse resultado.
  const afterAttribute = Math.max(minRace, minRace + purchasedIncrease + attrBonus);
  const raw = afterAttribute + (skill.tempBonus || 0);
  return Math.max(1, Math.min(100, raw));
}

/**
 * Base mínima de uma perícia de ofício:
 * - armas usam a Base de Ataque da regra "Acerto mínimo"
 *   (corpo a corpo 20, Arcos 5, Bestas 10, armas de fogo 15);
 * - escudos, ofícios e instrumentos começam em 0%.
 */
export function getCraftBaseValue(craft: Pick<CraftSkillEntry, "type" | "name">): number {
  if (craft.type !== "Arma") return 0;
  return getWeaponAttackBase(undefined, craft.name);
}

export function getCraftTotal(craft: CraftSkillEntry, char: CicatrizesCharacter): number {
  const base = getCraftBaseValue(craft);
  const attrBonus = craft.attr ? getAttributeBonus(char.attributes[craft.attr]) : 0;
  // Os pontos de proficiência somam a partir da base (1:1 até 50; depois 2:1).
  const purchasedIncrease = getIncreaseFromPointsSpent(base, craft.points || 0);
  // Bônus de atributo/manual negativo não reduz a perícia abaixo da base mínima.
  const raw = Math.max(base, base + purchasedIncrease + attrBonus + (craft.bonus || 0));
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
