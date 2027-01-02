import {
  ARCHETYPES_LIST,
  ATTRIBUTE_META,
  RACES_LIST,
  calculateDerivedStats,
  createBlankCharacter,
  enforceRaceMinimums,
  formatSigned,
  getAttributeBonus,
  getAttributePointsSpent,
  getCraftTotal,
  getEffectiveRaceProfile,
  getIncreaseFromPointsSpent,
  getPointsSpentForIncrease,
  getRaceDefinition,
  getSkillRaceMinimum,
  getSkillTotal,
  parseAndRollDice,
  type AttributeKey,
  type CicatrizesCharacter,
  type CraftSkillEntry,
  type FeatEntry,
  type ItemEntry
} from "./character";
import { FEAT_CATALOG, ITEM_CATALOG, type CatalogItem, type ItemKind } from "./catalogs";
import { WEAPON_CONFIGURATIONS } from "./weapon-rules";
import {
  getMagicGuideMeta,
  getUnlockedMagicGuides,
  renderMagicGuideContent,
  type MagicGuideKind
} from "./magic-guides";
import {
  MARCO_LABELS,
  MONEY_FEATS,
  NORMAL_FEAT_CATEGORIES,
  canonicalFeatKey,
  computeNormalFeatSpend,
  evaluateFeatHardPrereqs,
  findCatalogItemById,
  formatMarcoCost,
  getArchetypeDetail,
  getEligibleKitItems,
  getNormalFeatCatalog,
  parseFeatPrereq,
  parsePriceInPo,
  pickAffordableCostOption,
  type CombatKitDef,
  type KitSlotDef,
  type MarcoKey,
  type NormalFeatSpendPlan
} from "./creation-data";

/**
 * Assistente de criação de personagem em 10 passos.
 *
 * Acionado pelo botão "+ Nova Ficha" (o usuário escolhe entre assistente ou
 * ficha em branco). O assistente trabalha em um rascunho novo e nada é gravado
 * na ficha atual até o usuário confirmar em "Criar Ficha". As escolhas do
 * rascunho são salvas automaticamente neste navegador (uma cópia por alvo:
 * token, ficha salva em edição ou ficha local), então fechar a janela ou
 * recarregar não perde o progresso: ao reabrir, o rascunho é restaurado.
 * "Recomeçar" descarta o rascunho; fechar preserva a ficha atual.
 *
 * Regras seguem o Manual de regras (Cicatrizes v0.9), "Criação de Personagem"
 * e "Arquétipos de Origem":
 * - 130 pontos de atributo (+20 para Humanos) com custo 1:1 até 50 e 2:1 acima;
 * - 150 PPP + 2 por ponto de EDU (+20 de Herdeiro de Ofício, quando aplicável);
 * - Máximo inicial de perícia: 60 antes de efeitos;
 * - Feitos Iniciais: 3 (+1 para Humanos), sendo pelo menos 1 de Dinheiro;
 * - Arquétipo concede 1 Feito Inicial de Arquétipo (+1 com Mestre dos
 *   Arquétipos), marcos, 1 Kit de Combate e itens gerais livres;
 * - Feitos Normais: comprados com os marcos ganhos (Manual — "Feitos e
 *   Marcos", "Comprando Feitos"), descontando-os; os marcos que sobrarem
 *   ficam registrados na ficha;
 * - Perícias é o último passo de escolha, imediatamente antes da Revisão.
 */

const WIZARD_STEPS = [
  { id: "identity", title: "Identidade", short: "Identidade" },
  { id: "race", title: "Raça e sub-raça", short: "Raça" },
  { id: "attributes", title: "Atributos", short: "Atributos" },
  { id: "archetype", title: "Arquétipo", short: "Arquétipo" },
  { id: "feats", title: "Feitos Iniciais", short: "Feitos" },
  { id: "marks", title: "Marcos", short: "Marcos" },
  { id: "normalFeats", title: "Feitos Normais", short: "Feitos Normais" },
  { id: "magicGuides", title: "Guias de Magia", short: "Guias" },
  { id: "equipment", title: "Equipamento", short: "Equipamento" },
  { id: "skills", title: "Perícias", short: "Perícias" },
  { id: "review", title: "Revisão", short: "Revisão" }
] as const;

const LAST_STEP = WIZARD_STEPS.length - 1;
const STEP_INDEX = {
  identity: 0,
  race: 1,
  attributes: 2,
  archetype: 3,
  feats: 4,
  marks: 5,
  normalFeats: 6,
  magicGuides: 7,
  equipment: 8,
  skills: 9,
  review: 10
} as const;
const NORMAL_FEAT_CATEGORY_ALL = "Todos";
const MONEY_FEAT_IDS = Object.keys(MONEY_FEATS);
const MONEY_FEAT_ID_SET = new Set(MONEY_FEAT_IDS);
const MARCO_KEYS: MarcoKey[] = [
  "Combatente",
  "Batedor",
  "Social",
  "Geral",
  "Sagrado",
  "Encarnado",
  "Erudito",
  "Arcano",
  "Livre"
];
const SKILL_CATEGORIES = ["Todas", "Exploração", "Física", "Combate", "Social", "Mística"];
const SHOP_KINDS = ["Todos", "Arma", "Armadura", "Escudo", "Geral"];

interface AutoCraftLink {
  id: string;
  key: string;
}

interface FreeItem {
  id: string;
  name: string;
  qty: number;
  notes: string;
}

interface WizardState {
  draft: CicatrizesCharacter;
  step: number;
  archFeatNames: string[];
  moneyFeatId: string;
  otherFeatIds: string[];
  moneyRolled: number | null;
  moneyRollDetail: string;
  kitId: string;
  variantId: string;
  slotPicks: Record<string, string>;
  shopCart: Record<string, number>;
  freeItems: FreeItem[];
  autoCrafts: AutoCraftLink[];
  featSearch: string;
  /** Feitos Normais escolhidos (ids do FEAT_CATALOG), na ordem de seleção. */
  normalFeatIds: string[];
  /** Alternativa de custo escolhida manualmente para feitos com mais de uma forma de pagamento. */
  normalFeatCostChoice: Record<string, number>;
  normalFeatSearch: string;
  normalFeatCategory: string;
  shopSearch: string;
  shopKind: string;
  skillSearch: string;
  skillCategory: string;
  notice: string;
}

export interface CreationWizardOptions {
  /** Permite editar o campo Jogador (Mestre ou modo local). */
  canEditPlayer: () => boolean;
  /** Monta a ficha nova em branco já com eventuais valores iniciais (ex.: nome do token). */
  createNewDraft: () => CicatrizesCharacter;
  /**
   * Chamado somente quando o usuário clica em "Criar Ficha" na revisão.
   * Retornar `false` (ou uma Promise resolvida com `false`) mantém o rascunho
   * salvo para nova tentativa; qualquer outro retorno confirma a criação.
   */
  onApply: (draft: CicatrizesCharacter) => boolean | void | Promise<boolean | void>;
  /**
   * Identifica onde a ficha será gravada (ex.: "token:abc", "member:xyz" ou
   * "local") para que o rascunho salvo automaticamente seja restaurado apenas
   * no mesmo alvo.
   */
  getDraftContextKey?: () => string;
}

const WIZARD_DRAFT_STORAGE_PREFIX = "cicatrizes_wizard_draft_v1:";
const WIZARD_DRAFT_VERSION = 1;

interface StoredWizardDraft {
  version: number;
  savedAt: number;
  state: WizardState;
}

/* ------------------------------------------------------------------ */
/* Utilitários                                                         */
/* ------------------------------------------------------------------ */

function escapeWizardHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function normalizeSearch(value: string): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function slugify(value: string): string {
  return normalizeSearch(value).replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function clampNumber(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function emptyMarcos(): CicatrizesCharacter["marcos"] {
  return {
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
  };
}

function buildArchetypeMarcos(archetypeName: string): CicatrizesCharacter["marcos"] {
  const detail = getArchetypeDetail(archetypeName);
  const marcos = emptyMarcos();
  for (const [key, value] of Object.entries(detail.marks)) {
    marcos[key as keyof CicatrizesCharacter["marcos"]] = value || 0;
  }
  return marcos;
}

function archetypeMarksTotal(archetypeName: string): number {
  const detail = getArchetypeDetail(archetypeName);
  return Object.values(detail.marks).reduce((acc, value) => acc + (value || 0), 0);
}

function isHumanDraft(draft: CicatrizesCharacter): boolean {
  return getEffectiveRaceProfile(draft.race, draft.subrace).raceName === "Humano";
}

function getAttributeBudgetFor(draft: CicatrizesCharacter): number {
  return 130 + (isHumanDraft(draft) ? 20 : 0);
}

function getAttributeSpentFor(draft: CicatrizesCharacter): number {
  const profile = getEffectiveRaceProfile(draft.race, draft.subrace);
  return ATTRIBUTE_META.reduce(
    (acc, { key }) => acc + getAttributePointsSpent(draft.attributes[key] || 0, profile.min[key] || 0),
    0
  );
}

function reduceAttributesToBudget(draft: CicatrizesCharacter): void {
  const profile = getEffectiveRaceProfile(draft.race, draft.subrace);
  const budget = getAttributeBudgetFor(draft);
  let guard = 0;
  while (getAttributeSpentFor(draft) > budget && guard < 600) {
    let bestKey: AttributeKey | null = null;
    let bestExtra = 0;
    for (const { key } of ATTRIBUTE_META) {
      const extra = (draft.attributes[key] || 0) - (profile.min[key] || 0);
      if (extra > bestExtra) {
        bestExtra = extra;
        bestKey = key;
      }
    }
    if (!bestKey) break;
    draft.attributes[bestKey] -= 1;
    guard += 1;
  }
}

function parseShieldDefBonus(catItem: CatalogItem): number {
  if (!catItem.shieldData) return 0;
  if (catItem.shieldData.defBonus) return catItem.shieldData.defBonus;
  const match = String(catItem.shieldData.blockReaction || "").match(/[+＋]\s*(\d+)/);
  return match ? parseInt(match[1], 10) || 0 : 0;
}

function buildCatalogItemEntry(
  catItem: CatalogItem,
  options: { qty?: number; equipped?: boolean; notesSuffix?: string } = {}
): ItemEntry {
  const newEntry: ItemEntry = {
    id: uid("it_wiz"),
    name: catItem.name,
    itemType: catItem.itemType,
    qty: Math.max(1, options.qty ?? 1),
    weight: catItem.weight,
    charges: catItem.charges,
    notes: [catItem.notes, options.notesSuffix].filter(Boolean).join(" "),
    equipped: options.equipped ?? false
  };

  if (catItem.itemType === "Arma" && catItem.weaponData) {
    newEntry.damage = catItem.weaponData.damage;
    newEntry.damageType = catItem.weaponData.damageType;
    newEntry.range = catItem.weaponData.range;
    newEntry.weaponAttr = catItem.weaponData.attr;
    newEntry.traits = [...catItem.weaponData.traits];
    newEntry.weaponConfigId = catItem.id;
    newEntry.weaponFamilyAbility = WEAPON_CONFIGURATIONS[catItem.id]?.familyAbility ?? "";
  } else if (catItem.itemType === "Armadura" && catItem.armorData) {
    newEntry.armorDefBonus = catItem.armorData.defBonus;
    newEntry.armorRD = catItem.armorData.rd;
    newEntry.armorInitPenalty = catItem.armorData.initPenalty;
    newEntry.armorMovePenalty = catItem.armorData.movePenalty;
    newEntry.armorStealthPenalty = catItem.armorData.stealthPenalty;
  } else if (catItem.itemType === "Escudo" && catItem.shieldData) {
    newEntry.shieldDefBonus = parseShieldDefBonus(catItem);
    newEntry.shieldBlockReaction = catItem.shieldData.blockReaction;
    newEntry.shieldFamilyAbility = catItem.shieldData.familyAbility;
    newEntry.shieldMovePenalty = catItem.shieldData.movePenalty;
  }

  return newEntry;
}

/** Aplica os bônus de armadura/escudo do primeiro item de cada tipo na ficha derivada. */
function applyEquipmentDerived(draft: CicatrizesCharacter, items: ItemEntry[]): void {
  const armor = items.find((item) => item.itemType === "Armadura");
  const shield = items.find((item) => item.itemType === "Escudo");
  for (const item of items) {
    if (item.itemType === "Armadura") item.equipped = item === armor;
    else if (item.itemType === "Escudo") item.equipped = item === shield;
  }
  if (armor) {
    draft.armorDef = armor.armorDefBonus ?? 0;
    draft.armorRD = armor.armorRD ?? 0;
    draft.armorInitPenalty = armor.armorInitPenalty ?? 0;
    draft.armorMovePenalty = armor.armorMovePenalty ?? 0;
  }
  if (shield) {
    draft.shieldDef = shield.shieldDefBonus ?? 0;
  }
}

function rollDetailText(formula: string, result: { total: number; rolls: number[] }): string {
  const rollsSum = result.rolls.reduce((acc, value) => acc + value, 0);
  const mod = result.total - rollsSum;
  const modText = mod === 0 ? "" : mod > 0 ? ` + ${mod}` : ` - ${Math.abs(mod)}`;
  return `${formula} → [${result.rolls.join(", ")}]${modText} = ${result.total} PO`;
}

function cloneDraft(character: CicatrizesCharacter): CicatrizesCharacter {
  return JSON.parse(JSON.stringify(character)) as CicatrizesCharacter;
}

/* ------------------------------------------------------------------ */
/* Assistente                                                          */
/* ------------------------------------------------------------------ */

export function initCreationWizard(options: CreationWizardOptions): { openNew: () => void; close: () => void } {
  const modal = document.getElementById("creation-wizard-modal");
  const card = document.getElementById("wizard-card");

  let state: WizardState | null = null;
  let resetScrollOnRender = false;
  let draftSavedAt = 0;
  let openedDraftKey = "";

  const isOpen = () => Boolean(modal && !modal.classList.contains("hidden"));

  const draftStorageKey = () => `${WIZARD_DRAFT_STORAGE_PREFIX}${options.getDraftContextKey?.() || "local"}`;
  const activeDraftKey = () => openedDraftKey || draftStorageKey();

  const asStringArray = (value: unknown): string[] =>
    Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];

  const toRecord = (value: unknown): Record<string, unknown> =>
    value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

  const toStringRecord = (value: unknown): Record<string, string> => {
    const out: Record<string, string> = {};
    for (const [key, entry] of Object.entries(toRecord(value))) {
      if (typeof entry === "string") out[key] = entry;
    }
    return out;
  };

  const toNumberRecord = (value: unknown): Record<string, number> => {
    const out: Record<string, number> = {};
    for (const [key, entry] of Object.entries(toRecord(value))) {
      if (typeof entry === "number" && Number.isFinite(entry)) out[key] = entry;
    }
    return out;
  };

  const buildFreshState = (): WizardState => {
    let draft: CicatrizesCharacter;
    try {
      draft = cloneDraft(options.createNewDraft());
    } catch (error) {
      console.warn("[Cicatrizes] Falha ao preparar rascunho do assistente; usando ficha em branco:", error);
      draft = createBlankCharacter();
    }
    // O assistente cria fichas de personagem de Jogador: sem isso o rascunho
    // herdava "NPC" da ficha em branco e a ficha criada ficava inacessível
    // para o jogador (e fora das fichas principais / Meus Personagens).
    draft.characterType = "PLAYER";
    const detail = getArchetypeDetail(draft.archetype);
    const firstKit = detail.kits[0];
    draft.marcos = { ...emptyMarcos(), ...detail.marks };
    return {
      draft,
      step: 0,
      archFeatNames: [],
      moneyFeatId: "",
      otherFeatIds: [],
      moneyRolled: null,
      moneyRollDetail: "",
      kitId: firstKit?.id || "",
      variantId: firstKit?.variants?.[0]?.id || "",
      slotPicks: {},
      shopCart: {},
      freeItems: [],
      autoCrafts: [],
      featSearch: "",
      normalFeatIds: [],
      normalFeatCostChoice: {},
      normalFeatSearch: "",
      normalFeatCategory: NORMAL_FEAT_CATEGORY_ALL,
      shopSearch: "",
      shopKind: "Todos",
      skillSearch: "",
      skillCategory: "Todas",
      notice: ""
    };
  };

  const persistDraft = () => {
    if (!state) return;
    draftSavedAt = Date.now();
    try {
      const payload: StoredWizardDraft = { version: WIZARD_DRAFT_VERSION, savedAt: draftSavedAt, state };
      localStorage.setItem(activeDraftKey(), JSON.stringify(payload));
    } catch {
      // armazenamento indisponível/cheio: o rascunho continua em memória
    }
  };

  const clearSavedDraft = (key = activeDraftKey()) => {
    draftSavedAt = 0;
    try {
      localStorage.removeItem(key);
    } catch {
      // armazenamento indisponível
    }
  };

  const restoreSavedDraft = (): { state: WizardState; savedAt: number } | null => {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(activeDraftKey());
    } catch {
      return null;
    }
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<StoredWizardDraft> | null;
      if (!parsed || parsed.version !== WIZARD_DRAFT_VERSION || !parsed.state || typeof parsed.state !== "object") return null;
      const saved = parsed.state as Partial<WizardState>;
      const savedDraft = saved.draft && typeof saved.draft === "object" ? saved.draft : null;
      if (!savedDraft) return null;
      const fresh = buildFreshState();
      const draft: CicatrizesCharacter = {
        ...fresh.draft,
        ...cloneDraft(savedDraft),
        attributes: { ...fresh.draft.attributes, ...(savedDraft.attributes || {}) },
        marcos: { ...fresh.draft.marcos, ...(savedDraft.marcos || {}) },
        coins: { ...fresh.draft.coins, ...(savedDraft.coins || {}) },
        notes: { ...fresh.draft.notes, ...(savedDraft.notes || {}) },
        skills: Array.isArray(savedDraft.skills) && savedDraft.skills.length ? savedDraft.skills : fresh.draft.skills,
        crafts: Array.isArray(savedDraft.crafts) ? savedDraft.crafts : [],
        items: Array.isArray(savedDraft.items) ? savedDraft.items : [],
        feats: Array.isArray(savedDraft.feats) ? savedDraft.feats : [],
        magics: Array.isArray(savedDraft.magics) ? savedDraft.magics : [],
        minions: Array.isArray(savedDraft.minions) ? savedDraft.minions : [],
        characterType: "PLAYER"
      };
      const savedStep = Number(saved.step);
      const step = Number.isFinite(savedStep) ? clampNumber(Math.floor(savedStep), 0, LAST_STEP) : 0;
      const freeItems: FreeItem[] = (Array.isArray(saved.freeItems) ? saved.freeItems : []).flatMap((entry) => {
        const item = toRecord(entry);
        const name = typeof item.name === "string" ? item.name : "";
        if (!name.trim()) return [];
        return [{
          id: typeof item.id === "string" ? item.id : uid("free"),
          name: name.slice(0, 120),
          qty: clampNumber(Math.floor(Number(item.qty) || 1), 1, 99),
          notes: typeof item.notes === "string" ? item.notes.slice(0, 160) : ""
        }];
      });
      const autoCrafts: AutoCraftLink[] = (Array.isArray(saved.autoCrafts) ? saved.autoCrafts : []).flatMap((entry) => {
        const link = toRecord(entry);
        const id = typeof link.id === "string" ? link.id : "";
        const key = typeof link.key === "string" ? link.key : "";
        return id && key ? [{ id, key }] : [];
      });
      return {
        savedAt: Number(parsed.savedAt) || Date.now(),
        state: {
          draft,
          step,
          archFeatNames: asStringArray(saved.archFeatNames),
          moneyFeatId: typeof saved.moneyFeatId === "string" && MONEY_FEATS[saved.moneyFeatId] ? saved.moneyFeatId : "",
          otherFeatIds: asStringArray(saved.otherFeatIds),
          moneyRolled: typeof saved.moneyRolled === "number" && Number.isFinite(saved.moneyRolled) ? saved.moneyRolled : null,
          moneyRollDetail: typeof saved.moneyRollDetail === "string" ? saved.moneyRollDetail : "",
          kitId: typeof saved.kitId === "string" && saved.kitId ? saved.kitId : fresh.kitId,
          variantId: typeof saved.variantId === "string" ? saved.variantId : fresh.variantId,
          slotPicks: toStringRecord(saved.slotPicks),
          shopCart: toNumberRecord(saved.shopCart),
          freeItems,
          autoCrafts,
          featSearch: typeof saved.featSearch === "string" ? saved.featSearch : "",
          normalFeatIds: asStringArray(saved.normalFeatIds),
          normalFeatCostChoice: toNumberRecord(saved.normalFeatCostChoice),
          normalFeatSearch: typeof saved.normalFeatSearch === "string" ? saved.normalFeatSearch : "",
          normalFeatCategory: typeof saved.normalFeatCategory === "string" && saved.normalFeatCategory ? saved.normalFeatCategory : NORMAL_FEAT_CATEGORY_ALL,
          shopSearch: typeof saved.shopSearch === "string" ? saved.shopSearch : "",
          shopKind: typeof saved.shopKind === "string" && SHOP_KINDS.includes(saved.shopKind) ? saved.shopKind : "Todos",
          skillSearch: typeof saved.skillSearch === "string" ? saved.skillSearch : "",
          skillCategory: typeof saved.skillCategory === "string" && SKILL_CATEGORIES.includes(saved.skillCategory) ? saved.skillCategory : "Todas",
          notice: ""
        }
      };
    } catch {
      return null;
    }
  };

  const close = (keepDraft = true) => {
    if (keepDraft && state) persistDraft();
    modal?.classList.add("hidden");
    state = null;
    resetScrollOnRender = false;
  };

  const openNew = () => {
    if (!modal || !card) return;
    // Fixa o alvo no momento da abertura para que o rascunho não troque de
    // lugar se a seleção/token mudar enquanto o assistente está aberto.
    openedDraftKey = draftStorageKey();
    const restored = restoreSavedDraft();
    if (restored) {
      state = restored.state;
      draftSavedAt = restored.savedAt;
      state.notice = "Rascunho restaurado: você continua de onde parou. Use “Recomeçar” para começar do zero.";
    } else {
      state = buildFreshState();
      draftSavedAt = 0;
    }
    modal.classList.remove("hidden");
    resetScrollOnRender = true;
    render();
    window.setTimeout(() => {
      if (state?.step === 0) (card.querySelector("#wizard-name") as HTMLInputElement | null)?.focus();
    }, 0);
  };

  const changeRace = (newRace: string, newSubrace?: string) => {
    if (!state) return;
    const draft = state.draft;
    const prevProfile = getEffectiveRaceProfile(draft.race, draft.subrace);
    const nextProfile = getEffectiveRaceProfile(newRace, newSubrace);
    draft.race = nextProfile.raceName;
    draft.subrace = nextProfile.subraceName;
    draft.racialPassives = nextProfile.passives;
    for (const { key } of ATTRIBUTE_META) {
      const current = draft.attributes[key];
      const nextMin = nextProfile.min[key];
      let next = current;
      if (current <= prevProfile.min[key] || current < nextMin) next = nextMin;
      draft.attributes[key] = clampNumber(next, nextMin, nextProfile.max[key]);
    }
    reduceAttributesToBudget(draft);
    for (const skill of draft.skills) {
      const raceMin = getSkillRaceMinimum(skill, draft);
      const maxPoints = getPointsSpentForIncrease(raceMin, Math.max(0, 60 - raceMin));
      skill.points = clampNumber(skill.points || 0, 0, maxPoints);
    }
    state.notice = "";
  };

  const setArchetype = (name: string) => {
    if (!state) return;
    const detail = getArchetypeDetail(name);
    state.draft.archetype = name;
    state.draft.marcos = buildArchetypeMarcos(name);
    state.archFeatNames = state.archFeatNames.filter((featName) =>
      detail.archetypeFeats.some((feat) => feat.name === featName)
    );
    const firstKit = detail.kits[0];
    state.kitId = firstKit?.id || "";
    state.variantId = firstKit?.variants?.[0]?.id || "";
    state.shopCart = {};
    state.notice = "";
    const plan = getNormalFeatPlan();
    if (plan.unaffordable.length) {
      state.notice = `Os marcos do arquétipo ${name} não cobrem os Feitos Normais já escolhidos (${unaffordableFeatNames(plan).join(", ")}). Revise o passo Feitos Normais.`;
    }
  };

  const getCurrentKit = (): CombatKitDef | null => {
    if (!state) return null;
    const detail = getArchetypeDetail(state.draft.archetype);
    return detail.kits.find((kit) => kit.id === state!.kitId) || detail.kits[0] || null;
  };

  const getCurrentVariant = (kit: CombatKitDef) =>
    kit.variants?.find((variant) => variant.id === state?.variantId) || kit.variants?.[0] || null;

  const getCurrentSlots = (): KitSlotDef[] => {
    const kit = getCurrentKit();
    if (!kit) return [];
    const variant = getCurrentVariant(kit);
    return variant ? variant.slots : kit.slots;
  };

  const slotPickKey = (slot: KitSlotDef) => {
    const kit = getCurrentKit();
    const variant = kit ? getCurrentVariant(kit) : null;
    return `${kit?.id || state?.kitId || ""}|${variant?.id || "-"}|${slot.id}`;
  };

  const getSlotPick = (slot: KitSlotDef): string => {
    if (!state) return "";
    return state.slotPicks[slotPickKey(slot)] || "";
  };

  const hasFeatSelected = (id: string): boolean =>
    Boolean(state && (state.moneyFeatId === id || state.otherFeatIds.includes(id)));

  const getArchFeatLimit = (): number => (hasFeatSelected("ft_init_mestre_arquetipos") ? 2 : 1);

  const getInitialFeatLimit = (): number => 3 + (state && isHumanDraft(state.draft) ? 1 : 0);

  const getInitialFeatCount = (): number =>
    state ? (state.moneyFeatId ? 1 : 0) + state.otherFeatIds.length : 0;

  /** Total de marcos ganhos/distribuídos no passo Marcos (antes de gastar com Feitos Normais). */
  const getEarnedMarksTotal = (): number => {
    if (!state) return 0;
    return MARCO_KEYS.reduce(
      (acc, key) => acc + Math.max(0, Math.floor(Number(state!.draft.marcos[key]) || 0)),
      0
    );
  };

  /** Plano de gasto dos Feitos Normais: custo pago por feito, sobras e o que não couber. */
  const getNormalFeatPlan = (): NormalFeatSpendPlan => {
    if (!state) return computeNormalFeatSpend([], undefined);
    return computeNormalFeatSpend(
      state.normalFeatIds,
      state.draft.marcos,
      state.normalFeatCostChoice
    );
  };

  const getNormalFeatName = (id: string): string =>
    FEAT_CATALOG.find((feat) => feat.id === id)?.name || id;

  const unaffordableFeatNames = (plan: NormalFeatSpendPlan): string[] =>
    plan.unaffordable.map((id) => getNormalFeatName(id));

  const getSpentMarksTotal = (plan: NormalFeatSpendPlan): number =>
    plan.entries.reduce(
      (acc, entry) =>
        acc + MARCO_KEYS.reduce((costAcc, key) => costAcc + (entry.cost[key] || 0), 0),
      0
    );

  const getRemainingMarksTotal = (plan: NormalFeatSpendPlan): number =>
    MARCO_KEYS.reduce((acc, key) => acc + Math.max(0, Number(plan.remaining[key]) || 0), 0);

  /** Chaves canônicas dos feitos/arquétipos já escolhidos (para validar pré-requisitos). */
  const getOwnedFeatKeys = (): Set<string> => {
    const keys = new Set<string>();
    if (!state) return keys;
    const add = (name: string | undefined | null) => {
      const trimmed = (name || "").trim();
      if (trimmed) keys.add(canonicalFeatKey(trimmed));
    };
    if (state.moneyFeatId) {
      add(FEAT_CATALOG.find((feat) => feat.id === state!.moneyFeatId)?.name);
    }
    for (const id of state.otherFeatIds) add(FEAT_CATALOG.find((feat) => feat.id === id)?.name);
    for (const id of state.normalFeatIds) add(FEAT_CATALOG.find((feat) => feat.id === id)?.name);
    for (const name of state.archFeatNames) add(name);
    add(state.draft.archetype);
    add(state.draft.race);
    add(state.draft.subrace);
    return keys;
  };

  /**
   * Feitos escolhidos até agora (catálogo + arquétipo) para descobrir quais
   * guias de magia devem aparecer no assistente.
   */
  const getSelectedFeatEntries = (): Array<{ id?: string; name?: string; effect?: string }> => {
    if (!state) return [];
    const entries: Array<{ id?: string; name?: string; effect?: string }> = [];
    const catalogIds = [...(state.moneyFeatId ? [state.moneyFeatId] : []), ...state.otherFeatIds, ...state.normalFeatIds];
    for (const id of catalogIds) {
      const feat = FEAT_CATALOG.find((entry) => entry.id === id);
      if (feat) entries.push({ id: feat.id, name: feat.name, effect: feat.effect });
    }
    const detail = getArchetypeDetail(state.draft.archetype);
    for (const name of state.archFeatNames) {
      const archFeat = detail.archetypeFeats.find((entry) => entry.name === name);
      if (archFeat) entries.push({ name: archFeat.name, effect: archFeat.effect });
    }
    return entries;
  };

  const getUnlockedGuides = (): Array<{ kind: MagicGuideKind; unlockedBy: string[] }> =>
    getUnlockedMagicGuides(getSelectedFeatEntries(), state?.draft.archetype);

  const getVisibleStepIndexes = (): number[] => {
    const hasGuides = getUnlockedGuides().length > 0;
    return WIZARD_STEPS.map((_, index) => index).filter(
      (index) => index !== STEP_INDEX.magicGuides || hasGuides
    );
  };

  const renderUnlockedGuidesHint = (): string => {
    const unlocked = getUnlockedGuides();
    if (!unlocked.length) return "";
    const labels = unlocked.map(({ kind }) => `${getMagicGuideMeta(kind).icon} ${getMagicGuideMeta(kind).short}`);
    return `<div class="wizard-guide-hint"><strong>✦ Guias de magia liberados:</strong> ${escapeWizardHtml(labels.join(" · "))} — abra o passo <strong>Guias</strong> para consultar.</div>`;
  };

  const getSkillBudget = (): number => {
    if (!state) return 150;
    return (
      150 +
      2 * (state.draft.attributes.EDU || 0) +
      (hasFeatSelected("ft_init_herdeiro_oficio") ? 20 : 0)
    );
  };

  const getSkillSpent = (): number => {
    if (!state) return 0;
    const skills = state.draft.skills.reduce((acc, skill) => acc + Math.max(0, skill.points || 0), 0);
    const crafts = state.draft.crafts.reduce((acc, craft) => acc + Math.max(0, craft.points || 0), 0);
    return skills + crafts;
  };

  const getShopBudget = (): number =>
    state && getCurrentKit()?.special === "occultist-money" ? Math.max(0, state.moneyRolled ?? 0) : 0;

  const getShopSpent = (): number => {
    if (!state) return 0;
    let total = 0;
    for (const [id, qty] of Object.entries(state.shopCart)) {
      const item = findCatalogItemById(id);
      if (!item) continue;
      const price = parsePriceInPo(item.price);
      if (Number.isFinite(price)) total += price * qty;
    }
    return Math.round(total * 100) / 100;
  };

  const rollMoney = (force = true) => {
    if (!state || !state.moneyFeatId) return;
    const feat = MONEY_FEATS[state.moneyFeatId];
    if (!feat) return;
    if (!force && state.moneyRolled !== null) return;
    const result = parseAndRollDice(feat.formula);
    if (!result) return;
    state.moneyRolled = result.total;
    state.moneyRollDetail = rollDetailText(feat.formula, result);
  };

  const collectEquipmentItems = (): ItemEntry[] => {
    if (!state) return [];
    const items: ItemEntry[] = [];
    const kit = getCurrentKit();
    if (kit && kit.special !== "occultist-money") {
      for (const slot of getCurrentSlots()) {
        const picked = getSlotPick(slot);
        if (slot.kind === "catalog") {
          const cat = picked ? findCatalogItemById(picked) : undefined;
          if (cat) items.push(buildCatalogItemEntry(cat, { notesSuffix: slot.note, equipped: true }));
        } else {
          const name = slot.customName || slot.label;
          const notesParts = [slot.customNotes];
          if (slot.customChoiceLabel && picked) notesParts.push(`${slot.customChoiceLabel}: ${picked}.`);
          items.push({
            id: uid("it_wiz"),
            name: picked && slot.customChoiceLabel ? `${name} (${picked})` : name,
            itemType: "Geral",
            qty: slot.customQty ?? 1,
            weight: slot.customWeight || "—",
            charges: "—",
            notes: notesParts.filter(Boolean).join(" "),
            equipped: false
          });
        }
      }
    }
    if (kit && kit.special === "occultist-money") {
      for (const [id, qty] of Object.entries(state.shopCart)) {
        if (!qty || qty <= 0) continue;
        const cat = findCatalogItemById(id);
        if (cat) items.push(buildCatalogItemEntry(cat, { qty, equipped: false }));
      }
    }
    for (const free of state.freeItems) {
      const name = free.name.trim();
      if (!name) continue;
      items.push({
        id: free.id,
        name,
        itemType: "Geral",
        qty: Math.max(1, Math.floor(free.qty || 1)),
        weight: "—",
        charges: "—",
        notes: free.notes.trim(),
        equipped: false
      });
    }
    return items;
  };

  /**
   * Cria/atualiza perícias de arma e escudo (na aba Perícias) para os itens do
   * kit/equipamento escolhido, permitindo investir pontos já na criação.
   */
  const ensureEquipmentCrafts = () => {
    if (!state) return;
    const draft = state.draft;
    const equippable = collectEquipmentItems().filter(
      (item) => item.itemType === "Arma" || item.itemType === "Escudo"
    );
    const validKeys = new Set(
      equippable.map((item) => `${item.itemType}|${item.name.trim().toLowerCase()}`)
    );
    state.autoCrafts = state.autoCrafts.filter((link) => {
      if (validKeys.has(link.key)) return true;
      const index = draft.crafts.findIndex((craft) => craft.id === link.id);
      if (index >= 0) draft.crafts.splice(index, 1);
      return false;
    });
    for (const item of equippable) {
      const nameKey = item.name.trim().toLowerCase();
      if (!nameKey) continue;
      const key = `${item.itemType}|${nameKey}`;
      if (state.autoCrafts.some((link) => link.key === key)) continue;
      const alreadyExists = draft.crafts.some(
        (craft) =>
          craft.type === item.itemType && (craft.name || "").trim().toLowerCase() === nameKey
      );
      if (alreadyExists) continue;
      const id = uid("cr_wiz");
      if (item.itemType === "Arma") {
        const craft: CraftSkillEntry = {
          id,
          name: item.name,
          type: "Arma",
          attr: item.weaponAttr || "FOR",
          points: 0,
          bonus: 0,
          notes: [item.damageType, item.range, ...(item.traits || [])].filter(Boolean).join(" • "),
          attackDamage: item.damage || "",
          includeBD: /\bBD\b/i.test(item.damage || ""),
          attackMode: "normal"
        };
        draft.crafts.push(craft);
      } else {
        draft.crafts.push({
          id,
          name: item.name,
          type: "Escudo",
          attr: "",
          points: 0,
          bonus: 0,
          notes: item.shieldBlockReaction || item.notes || ""
        });
      }
      state.autoCrafts.push({ id, key });
    }
  };

  const prepareDraftForApply = (): CicatrizesCharacter | null => {
    if (!state) return null;
    ensureEquipmentCrafts();
    const draft = cloneDraft(state.draft);
    enforceRaceMinimums(draft);
    const profile = getEffectiveRaceProfile(draft.race, draft.subrace);
    for (const { key } of ATTRIBUTE_META) {
      draft.attributes[key] = clampNumber(
        Math.round(draft.attributes[key] || profile.min[key]),
        profile.min[key],
        profile.max[key]
      );
    }

    const feats: FeatEntry[] = [];
    const featIds = new Set<string>();
    const pushCatalogFeat = (catalogId: string) => {
      const found = FEAT_CATALOG.find((feat) => feat.id === catalogId);
      if (!found || featIds.has(found.id)) return;
      featIds.add(found.id);
      feats.push({
        id: found.id,
        name: found.name,
        category: found.category,
        prereq: found.prereq,
        effect: found.effect
      });
    };
    if (state.moneyFeatId) pushCatalogFeat(state.moneyFeatId);
    for (const id of state.otherFeatIds) pushCatalogFeat(id);

    const detail = getArchetypeDetail(draft.archetype);
    for (const featName of state.archFeatNames) {
      const archFeat = detail.archetypeFeats.find((feat) => feat.name === featName);
      if (!archFeat) continue;
      const featId = `ft_arq_${slugify(draft.archetype)}_${slugify(featName)}`;
      if (featIds.has(featId)) continue;
      featIds.add(featId);
      feats.push({
        id: featId,
        name: `${featName} (${draft.archetype})`,
        category: "Arquétipo",
        prereq: `Arquétipo ${draft.archetype} (Inicial)`,
        effect: archFeat.effect
      });
    }

    // Marcos ganhos no passo Marcos; os Feitos Normais escolhidos são pagos
    // com esses marcos e apenas as sobras ficam disponíveis na ficha.
    const marcos = emptyMarcos();
    for (const key of MARCO_KEYS) {
      const raw = Number(draft.marcos?.[key] ?? 0);
      marcos[key] = clampNumber(Math.floor(Number.isFinite(raw) ? raw : 0), 0, 20);
    }
    marcos.DadosMelhoria = Math.max(0, Math.floor(draft.marcos?.DadosMelhoria || 0));
    const normalPlan = computeNormalFeatSpend(
      state.normalFeatIds,
      marcos,
      state.normalFeatCostChoice
    );
    for (const entry of normalPlan.entries) pushCatalogFeat(entry.id);
    draft.feats = feats;
    draft.marcos = normalPlan.remaining;

    const items = collectEquipmentItems();
    applyEquipmentDerived(draft, items);
    draft.items = items;

    draft.coins = { po: Math.max(0, Math.floor(state.moneyRolled ?? 0)), pl: 0, pp: 0, pc: 0 };

    for (const skill of draft.skills) {
      const raceMin = getSkillRaceMinimum(skill, draft);
      const maxPoints = getPointsSpentForIncrease(raceMin, Math.max(0, 60 - raceMin));
      skill.points = clampNumber(Math.floor(skill.points || 0), 0, maxPoints);
    }
    for (const craft of draft.crafts) {
      craft.name = (craft.name || "").trim();
      craft.points = clampNumber(Math.floor(craft.points || 0), 0, getPointsSpentForIncrease(0, 60));
      craft.bonus = Math.floor(craft.bonus || 0);
    }
    draft.crafts = draft.crafts.filter((craft) => craft.name.length > 0 || craft.points > 0);

    const stats = calculateDerivedStats(draft);
    draft.hpCurrent = stats.hpMax;
    return draft;
  };

  const collectWarnings = (): string[] => {
    if (!state) return [];
    const warnings: string[] = [];
    const draft = state.draft;
    if (!draft.name.trim()) warnings.push("O nome do personagem está vazio.");
    if (!draft.player.trim()) {
      warnings.push("O campo Jogador está vazio — preencha para vincular a ficha a um participante.");
    }
    const attrBudget = getAttributeBudgetFor(draft);
    const attrRemaining = attrBudget - getAttributeSpentFor(draft);
    if (attrRemaining > 0) {
      warnings.push(`Sobram ${attrRemaining} pontos de atributo não distribuídos (de ${attrBudget}).`);
    }
    if (!state.moneyFeatId) {
      warnings.push("Escolha um Feito Inicial de Dinheiro (Camponês, Cidadão ou Nobre).");
    } else if (state.moneyRolled === null) {
      warnings.push("As moedas iniciais serão roladas automaticamente ao criar a ficha.");
    }
    const featCount = getInitialFeatCount();
    const featLimit = getInitialFeatLimit();
    if (featCount < featLimit) {
      warnings.push(`Foram escolhidos ${featCount} de ${featLimit} Feitos Iniciais.`);
    }
    if (state.archFeatNames.length < getArchFeatLimit()) {
      warnings.push(
        `Escolha ${getArchFeatLimit() - state.archFeatNames.length} Feito(s) Inicial(is) de Arquétipo (${state.archFeatNames.length}/${getArchFeatLimit()}).`
      );
    }
    const kit = getCurrentKit();
    if (kit) {
      if (kit.special === "occultist-money") {
        if (state.moneyRolled === null) {
          warnings.push("Role o Feito Inicial de Dinheiro para definir o orçamento do Equipamento Improvável.");
        } else if (Object.keys(state.shopCart).length === 0 && getShopBudget() > 0) {
          warnings.push(
            `Você ainda pode escolher até ${Math.floor(getShopBudget())} PO em itens iniciais do Equipamento Improvável.`
          );
        } else if (getShopSpent() > getShopBudget() + 0.001) {
          warnings.push("Os itens do Equipamento Improvável excedem o orçamento do Feito de Dinheiro.");
        }
      } else {
        for (const slot of getCurrentSlots()) {
          const picked = getSlotPick(slot);
          if (slot.kind === "catalog" && !picked) warnings.push(`Escolha um item para: ${slot.label}.`);
          if (slot.kind === "custom" && slot.customChoices?.length && !picked) {
            warnings.push(`Escolha ${slot.customChoiceLabel || "a opção"} para: ${slot.label}.`);
          }
        }
      }
    }
    const normalPlan = getNormalFeatPlan();
    if (normalPlan.unaffordable.length) {
      warnings.push(
        `Sem marcos suficientes para os Feitos Normais: ${unaffordableFeatNames(normalPlan).join(", ")}. Desmarque-os no passo Feitos Normais ou ajuste os marcos.`
      );
    }
    const ownedKeys = getOwnedFeatKeys();
    for (const id of state.normalFeatIds) {
      const feat = FEAT_CATALOG.find((entry) => entry.id === id);
      if (!feat) continue;
      const parsed = parseFeatPrereq(feat);
      const missingReqs = evaluateFeatHardPrereqs(parsed, ownedKeys, draft.attributes)
        .filter((requirement) => !requirement.ok)
        .map((requirement) => requirement.text);
      if (missingReqs.length) {
        warnings.push(`Pré-requisito não atendido em "${feat.name}": ${missingReqs.join(", ")}.`);
      }
      if (parsed.soft.length) {
        warnings.push(
          `Confirme com o Mestre os pré-requisitos de "${feat.name}": ${parsed.soft.join("; ")}.`
        );
      }
    }
    const remainingMarks = getRemainingMarksTotal(normalPlan);
    if (remainingMarks > 0) {
      warnings.push(
        `Ainda restam ${remainingMarks} marco(s) não gastos em Feitos Normais — eles ficarão disponíveis na ficha para uso futuro.`
      );
    }
    const skillRemaining = getSkillBudget() - getSkillSpent();
    if (skillRemaining > 0) warnings.push(`Sobram ${skillRemaining} PPP não distribuídos nas perícias.`);
    else if (skillRemaining < 0) {
      warnings.push(`As perícias estão ${Math.abs(skillRemaining)} PPP acima do orçamento.`);
    }
    return warnings;
  };

  /* ------------------------------------------------------------------ */
  /* Renderização das etapas                                             */
  /* ------------------------------------------------------------------ */

  const renderStepIdentity = (): string => {
    if (!state) return "";
    const draft = state.draft;
    const playerReadOnly = !options.canEditPlayer();
    return `
      <div class="wizard-grid-2">
        <label class="field-group">
          <span>NOME DO PERSONAGEM</span>
          <input id="wizard-name" type="text" maxlength="120" data-field="identity" data-key="name" value="${escapeWizardHtml(draft.name)}" placeholder="Ex.: Kael, o Esterilizado" autocomplete="off" />
        </label>
        <label class="field-group">
          <span>JOGADOR</span>
          <input type="text" maxlength="120" data-field="identity" data-key="player" value="${escapeWizardHtml(draft.player)}" placeholder="Nome do participante" autocomplete="off" ${playerReadOnly ? "readonly" : ""} />
        </label>
        <label class="field-group">
          <span>ORIGEM</span>
          <input type="text" maxlength="160" data-field="identity" data-key="origin" value="${escapeWizardHtml(draft.origin)}" placeholder="Ex.: Órfão das Docas de Thur" autocomplete="off" />
        </label>
        <label class="field-group">
          <span>DIVINDADE / PATRONO</span>
          <input type="text" maxlength="160" data-field="identity" data-key="deityOrPatron" value="${escapeWizardHtml(draft.deityOrPatron)}" placeholder="Ex.: Téfra / nenhum / pacto com entidade" autocomplete="off" />
        </label>
        <label class="field-group wizard-span-2">
          <span>CONCEITO / HISTÓRIA</span>
          <textarea rows="3" maxlength="600" data-field="identity" data-key="concept" placeholder="Quem é o personagem, de onde veio e o que o mantém vivo?">${escapeWizardHtml(draft.notes?.concept || "")}</textarea>
        </label>
      </div>
      <div class="wizard-info-card">
        <p><strong>Como funciona:</strong> o assistente guia a criação em ${WIZARD_STEPS.length} passos — ${WIZARD_STEPS.map((entry) => entry.title).join(", ")}. Os Feitos Normais são comprados com os marcos ganhos (descontados do total), e as Perícias são o último passo de escolha antes da revisão. Nada é gravado na ficha atual até você clicar em <strong>Criar Ficha</strong> na revisão; suas escolhas ficam salvas automaticamente como rascunho neste navegador — fechar a janela ou recarregar não perde o progresso, e ao reabrir o assistente você continua de onde parou. Feche pela janela ou por <strong>Fechar</strong> para manter a ficha existente; <strong>Recomeçar</strong> apaga o rascunho.</p>
        <p class="muted-desc">${playerReadOnly ? "O campo Jogador só pode ser alterado pelo Mestre. " : ""}Tudo pode ser ajustado depois nas abas da ficha.</p>
      </div>
    `;
  };

  const renderStepRace = (): string => {
    if (!state) return "";
    const draft = state.draft;
    const raceDef = getRaceDefinition(draft.race);
    const profile = getEffectiveRaceProfile(draft.race, draft.subrace);
    const hasSubraces = raceDef.subraces.length > 0;
    const skillBonusText = Object.entries(profile.skillBonus)
      .map(([name, value]) => `${name} ${formatSigned(value)}`)
      .join(" · ");
    const human = profile.raceName === "Humano";
    return `
      <div class="wizard-grid-2">
        <label class="field-group">
          <span>RAÇA</span>
          <select data-field="race">
            ${RACES_LIST.map(
              (name) =>
                `<option value="${escapeWizardHtml(name)}" ${raceDef.name === name ? "selected" : ""}>${escapeWizardHtml(name)}</option>`
            ).join("")}
          </select>
        </label>
        <label class="field-group">
          <span>SUB-RAÇA</span>
          <select data-field="subrace" ${hasSubraces ? "" : "disabled"}>
            ${
              hasSubraces
                ? raceDef.subraces
                    .map(
                      (sub) =>
                        `<option value="${escapeWizardHtml(sub.name)}" ${profile.subraceName === sub.name ? "selected" : ""}>${escapeWizardHtml(sub.name)}${sub.porte ? ` — porte ${escapeWizardHtml(sub.porte)}` : ""}</option>`
                    )
                    .join("")
                : `<option value="">Esta raça não possui sub-raças</option>`
            }
          </select>
        </label>
      </div>
      <div class="wizard-info-card">
        <div class="wizard-info-head">
          <strong>${escapeWizardHtml(profile.displayName)}</strong>
          <span class="wizard-badge">Porte: ${escapeWizardHtml(profile.porte)}</span>
        </div>
        <p>${escapeWizardHtml(profile.passives || "Sem passivos raciais registrados.")}</p>
        <p class="muted-desc">Mínimos: ${ATTRIBUTE_META.map(({ key }) => `${key} ${profile.min[key]}`).join(" · ")}</p>
        <p class="muted-desc">Máximos: ${ATTRIBUTE_META.map(({ key }) => `${key} ${profile.max[key]}`).join(" · ")}</p>
        ${skillBonusText ? `<p class="muted-desc">Bônus de perícia da raça: ${escapeWizardHtml(skillBonusText)}</p>` : ""}
        ${human ? `<p class="wizard-highlight"><strong>Bônus dos Humanos:</strong> +20 pontos iniciais de atributo e +1 Feito Inicial extra (aplicados automaticamente nos passos Atributos e Feitos).</p>` : ""}
      </div>
      <p class="muted-desc">Trocar a raça ajusta automaticamente os mínimos/máximos raciais e os passivos. Valores já aumentados acima do mínimo são preservados (reduzindo se necessário para caber nos pontos disponíveis).</p>
    `;
  };

  const renderStepAttributes = (): string => {
    if (!state) return "";
    const draft = state.draft;
    const profile = getEffectiveRaceProfile(draft.race, draft.subrace);
    const budget = getAttributeBudgetFor(draft);
    const spent = getAttributeSpentFor(draft);
    const remaining = budget - spent;
    const stats = calculateDerivedStats(draft);
    const rows = ATTRIBUTE_META.map(({ key, label }) => {
      const minimum = profile.min[key];
      const maximum = profile.max[key];
      const value = draft.attributes[key];
      const attrCost = getAttributePointsSpent(value, minimum);
      return `
        <div class="wizard-attr-row">
          <div class="wizard-attr-label">
            <strong>${escapeWizardHtml(label)}</strong>
            <small>mín. ${minimum} · máx. ${maximum} · ${attrCost} pts</small>
          </div>
          <div class="wizard-attr-controls">
            <button type="button" class="btn btn-dark wizard-attr-step" data-action="attr-step" data-attr="${key}" data-delta="-5">−5</button>
            <button type="button" class="btn btn-dark wizard-attr-step" data-action="attr-step" data-attr="${key}" data-delta="-1">−</button>
            <input type="number" class="wizard-attr-input" data-field="attr" data-attr="${key}" min="${minimum}" max="${maximum}" step="1" value="${value}" aria-label="${escapeWizardHtml(label)}" />
            <button type="button" class="btn btn-dark wizard-attr-step" data-action="attr-step" data-attr="${key}" data-delta="1">+</button>
            <button type="button" class="btn btn-dark wizard-attr-step" data-action="attr-step" data-attr="${key}" data-delta="5">+5</button>
            <span class="wizard-attr-bonus" title="Bônus de atributo">${formatSigned(getAttributeBonus(value))}</span>
          </div>
        </div>
      `;
    }).join("");
    return `
      <div class="wizard-budget ${remaining < 0 ? "over" : ""}">
        <span>Pontos de atributo: <strong>${spent} / ${budget}</strong></span>
        <span>Restante: <strong>${remaining}</strong></span>
        ${isHumanDraft(draft) ? `<span class="wizard-badge">Inclui +20 dos Humanos</span>` : ""}
      </div>
      <p class="muted-desc">Cada ponto gasto aumenta +1 até 50; de 51 a 100, cada +1 custa 2 pontos (Manual de regras — Custo para aumentar atributos). Os atributos começam nos mínimos raciais e não podem passar dos máximos da raça.</p>
      <div class="wizard-attr-list">${rows}</div>
      <div class="wizard-attr-summary">
        <span>Derivados parciais: PV ${stats.hpMax} · Defesa ${stats.defesaTotal} · Iniciativa ${stats.iniciativa} · Mov. ${stats.movimento} m · BD ${escapeWizardHtml(stats.bonusDano)}</span>
        <button type="button" data-action="attr-reset" class="btn btn-dark">↺ Restaurar mínimos raciais</button>
      </div>
    `;
  };

  const renderStepArchetype = (): string => {
    if (!state) return "";
    const draft = state.draft;
    const detail = getArchetypeDetail(draft.archetype);
    const cards = ARCHETYPES_LIST.map((name) => {
      const info = getArchetypeDetail(name);
      const active = draft.archetype === name;
      return `
        <button type="button" class="wizard-choice-card ${active ? "active" : ""}" data-action="archetype-select" data-archetype="${escapeWizardHtml(name)}" aria-pressed="${active}">
          <span class="wizard-choice-head">
            <strong>${escapeWizardHtml(name)}</strong>
            <span class="wizard-choice-tag">${escapeWizardHtml(info.marksText.join(" · "))}</span>
          </span>
          <small>${escapeWizardHtml(info.tagline)}</small>
          <span class="wizard-choice-meta">${info.archetypeFeats.length} Feito(s) de Arquétipo · ${info.kits.length} Kit(s) de Combate</span>
        </button>
      `;
    }).join("");
    const featItems = detail.archetypeFeats
      .map((feat) => `<li><strong>${escapeWizardHtml(feat.name)}.</strong> ${escapeWizardHtml(feat.effect)}</li>`)
      .join("");
    const kitItems = detail.kits
      .map(
        (kit) => `
          <div class="wizard-kit-summary">
            <strong>${escapeWizardHtml(kit.name)}</strong>
            <ul>${kit.rulesText.map((line) => `<li>${escapeWizardHtml(line)}</li>`).join("")}</ul>
          </div>
        `
      )
      .join("");
    return `
      <p class="muted-desc">O arquétipo mostra <strong>como</strong> o personagem aprendeu a sobreviver. Todo arquétipo concede 1 Feito Inicial de Arquétipo, 3 Feitos Iniciais (sendo ao menos 1 de Dinheiro), marcos, 1 Kit de Combate e itens gerais ligados ao passado.</p>
      <div class="wizard-choice-grid">${cards}</div>
      <section class="wizard-section">
        <div class="wizard-section-head">
          <h3>${escapeWizardHtml(detail.name)}</h3>
          <span class="wizard-badge">${escapeWizardHtml(detail.marksText.join(" · "))}</span>
        </div>
        ${detail.description.map((paragraph) => `<p class="muted-desc">${escapeWizardHtml(paragraph)}</p>`).join("")}
        <div class="wizard-subsection">
          <h4>FEITOS INICIAIS DE ARQUÉTIPO</h4>
          <ul class="wizard-bullet-list">${featItems}</ul>
        </div>
        <div class="wizard-subsection">
          <h4>KITS DE COMBATE</h4>
          ${kitItems}
        </div>
        <p class="muted-desc">Você escolherá o Feito de Arquétipo no passo <strong>Feitos Iniciais</strong>, gastará os marcos concedidos em <strong>Feitos Normais</strong> e escolherá o Kit de Combate no passo <strong>Equipamento</strong>. As Perícias ficam para o final, antes da Revisão.</p>
      </section>
    `;
  };

  const getInitialFeatOptions = () => {
    if (!state) return [];
    const query = normalizeSearch(state.featSearch);
    return FEAT_CATALOG.filter(
      (feat) => feat.category === "Iniciais" && !MONEY_FEAT_ID_SET.has(feat.id)
    )
      .filter((feat) => {
        if (!query) return true;
        return normalizeSearch(`${feat.name} ${feat.effect} ${feat.prereq}`).includes(query);
      })
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  };

  const renderInitialFeatCards = (): string => {
    if (!state) return "";
    const optionsList = getInitialFeatOptions();
    if (!optionsList.length) {
      return `<p class="muted-desc">Nenhum Feito Inicial encontrado para "${escapeWizardHtml(state.featSearch)}".</p>`;
    }
    return optionsList
      .map((feat) => {
        const selected = state!.otherFeatIds.includes(feat.id);
        return `
          <button type="button" class="wizard-feat-card ${selected ? "active" : ""}" data-action="feat-toggle" data-id="${escapeWizardHtml(feat.id)}" aria-pressed="${selected}">
            <span class="wizard-feat-head">
              <strong>${escapeWizardHtml(feat.name)}</strong>
              <span class="wizard-feat-state">${selected ? "✓ Escolhido" : "Escolher"}</span>
            </span>
            <small class="wizard-feat-prereq">${escapeWizardHtml(feat.prereq)}</small>
            <span class="wizard-feat-effect">${escapeWizardHtml(feat.effect)}</span>
          </button>
        `;
      })
      .join("");
  };

  const refreshFeatList = () => {
    const list = card?.querySelector<HTMLElement>("#wizard-feat-list");
    if (list) list.innerHTML = renderInitialFeatCards();
  };

  const renderStepFeats = (): string => {
    if (!state) return "";
    const draft = state.draft;
    const detail = getArchetypeDetail(draft.archetype);
    const featLimit = getInitialFeatLimit();
    const featCount = getInitialFeatCount();
    const archLimit = getArchFeatLimit();

    const moneyCards = MONEY_FEAT_IDS.map((id) => {
      const def = MONEY_FEATS[id];
      const feat = FEAT_CATALOG.find((entry) => entry.id === id);
      const selected = state!.moneyFeatId === id;
      return `
        <button type="button" class="wizard-feat-card ${selected ? "active" : ""}" data-action="money-feat" data-id="${escapeWizardHtml(id)}" aria-pressed="${selected}">
          <span class="wizard-feat-head">
            <strong>${escapeWizardHtml(def.label)} — ${escapeWizardHtml(def.formula)} PO</strong>
            <span class="wizard-feat-state">${selected ? "✓ Escolhido" : "Escolher"}</span>
          </span>
          <small class="wizard-feat-prereq">${escapeWizardHtml(feat?.prereq || "Feito Inicial de Dinheiro")}</small>
          <span class="wizard-feat-effect">${escapeWizardHtml(feat?.effect || "")}</span>
        </button>
      `;
    }).join("");

    const moneyRollHtml = state.moneyFeatId
      ? state.moneyRolled !== null
        ? `<div class="wizard-money-result">
            <span class="wizard-money-total">${state.moneyRolled} PO</span>
            <small>${escapeWizardHtml(state.moneyRollDetail)}</small>
            <button type="button" class="btn btn-dark" data-action="money-roll">🎲 Rolar novamente</button>
          </div>`
        : `<div class="wizard-money-result">
            <span class="muted-desc">Role as moedas iniciais do Feito de Dinheiro (${escapeWizardHtml(MONEY_FEATS[state.moneyFeatId]?.formula || "")}).</span>
            <button type="button" class="btn btn-amber" data-action="money-roll">🎲 Rolar moedas iniciais</button>
          </div>`
      : `<p class="muted-desc">Escolha um dos três Feitos de Dinheiro acima para rolar as moedas iniciais.</p>`;

    const archFeatCards = detail.archetypeFeats
      .map((feat) => {
        const selected = state!.archFeatNames.includes(feat.name);
        return `
          <button type="button" class="wizard-feat-card ${selected ? "active" : ""}" data-action="archfeat-toggle" data-name="${escapeWizardHtml(feat.name)}" aria-pressed="${selected}">
            <span class="wizard-feat-head">
              <strong>${escapeWizardHtml(feat.name)}</strong>
              <span class="wizard-feat-state">${selected ? "✓ Escolhido" : "Escolher"}</span>
            </span>
            <span class="wizard-feat-effect">${escapeWizardHtml(feat.effect)}</span>
          </button>
        `;
      })
      .join("");

    return `
      <section class="wizard-section">
        <div class="wizard-section-head">
          <h3>FEITO INICIAL DE DINHEIRO <span class="wizard-badge">obrigatório · 1 escolha</span></h3>
          <span class="wizard-counter ${state.moneyFeatId ? "done" : ""}">${state.moneyFeatId ? 1 : 0}/1</span>
        </div>
        <p class="muted-desc">Todo personagem escolhe pelo menos 1 Feito Inicial de Dinheiro (Manual — Feitos Iniciais de Dinheiro). Ele conta no total de Feitos Iniciais e define suas moedas iniciais.</p>
        <div class="wizard-feat-list wizard-feat-list-compact">${moneyCards}</div>
        ${moneyRollHtml}
      </section>
      <section class="wizard-section">
        <div class="wizard-section-head">
          <h3>FEITO INICIAL DE ARQUÉTIPO — ${escapeWizardHtml(draft.archetype)}</h3>
          <span class="wizard-counter ${state.archFeatNames.length >= archLimit ? "done" : ""}">${state.archFeatNames.length}/${archLimit}</span>
        </div>
        <p class="muted-desc">Escolha ${archLimit} entre os Feitos Iniciais do seu arquétipo${archLimit > 1 ? " (Mestre dos Arquétipos concede +1 Feito de Arquétipo)" : ""}.</p>
        <div class="wizard-feat-list">${archFeatCards}</div>
      </section>
      <section class="wizard-section">
        <div class="wizard-section-head">
          <h3>OUTROS FEITOS INICIAIS</h3>
          <span class="wizard-counter ${featCount >= featLimit ? "done" : ""}">${featCount}/${featLimit} (inclui o de Dinheiro)</span>
        </div>
        <p class="muted-desc">Total de Feitos Iniciais: 3${isHumanDraft(draft) ? " + 1 extra dos Humanos = 4" : ""}. Feitos Iniciais só podem ser escolhidos na criação (Manual — Feitos e Marcos).</p>
        <div class="wizard-search-row">
          <input type="search" data-field="feat-search" value="${escapeWizardHtml(state.featSearch)}" placeholder="Buscar feito inicial por nome, pré-requisito ou efeito..." aria-label="Buscar Feito Inicial" />
        </div>
        <div class="wizard-feat-list wizard-scroll" id="wizard-feat-list" data-keep-scroll="feat-list">${renderInitialFeatCards()}</div>
      </section>
      ${renderUnlockedGuidesHint()}
    `;
  };

  const renderStepMarks = (): string => {
    if (!state) return "";
    const draft = state.draft;
    const detail = getArchetypeDetail(draft.archetype);
    const rows = MARCO_KEYS.map((key) => {
      const granted = detail.marks[key] || 0;
      return `
        <label class="field-group wizard-marco-field">
          <span>${escapeWizardHtml(MARCO_LABELS[key] || key)}${granted ? ` <em>(+${granted} do arquétipo)</em>` : ""}</span>
          <input type="number" min="0" max="20" step="1" data-field="marco" data-marco-key="${key}" value="${draft.marcos[key] || 0}" />
        </label>
      `;
    }).join("");
    const total = getEarnedMarksTotal();
    const granted = archetypeMarksTotal(draft.archetype);
    const plan = getNormalFeatPlan();
    const spent = getSpentMarksTotal(plan);
    const remaining = getRemainingMarksTotal(plan);
    return `
      <div class="wizard-info-card">
        <div class="wizard-info-head">
          <strong>Marcos do ${escapeWizardHtml(draft.archetype)}</strong>
          <span class="wizard-badge">${escapeWizardHtml(detail.marksText.join(" · "))}</span>
        </div>
        <p>Você recebe ${escapeWizardHtml(detail.marksText.join(", "))}. Esses são os marcos ganhos que podem ser gastos para comprar <strong>Feitos Normais</strong> no próximo passo (Manual — Feitos e Marcos / Comprando Feitos). Os valores já vêm preenchidos conforme o arquétipo; ajuste apenas se sua mesa combinar outra distribuição (por exemplo, converter Marcos Livres em um tipo específico).</p>
        <p class="muted-desc">Total distribuído: <strong>${total}</strong> · Concedido pelo arquétipo: <strong>${granted}</strong> · Gastos em Feitos Normais: <strong>${spent}</strong> · Sobras para a ficha: <strong>${remaining}</strong></p>
      </div>
      <div class="wizard-marks-grid">${rows}</div>
      <div class="wizard-attr-summary">
        <span class="muted-desc">Dados de Melhoria (DM) e marcos temporários continuam na aba Feitos da ficha.</span>
        <button type="button" data-action="marco-reset" class="btn btn-dark">↺ Restaurar marcos do arquétipo</button>
      </div>
      ${total !== granted ? `<div class="wizard-warning" role="status"><strong>Atenção:</strong> o total distribuído (${total}) é diferente do concedido pelo arquétipo (${granted}). Confirme com o Mestre.</div>` : ""}
      ${
        plan.unaffordable.length
          ? `<div class="wizard-warning" role="status"><strong>Atenção:</strong> os Feitos Normais selecionados (${escapeWizardHtml(unaffordableFeatNames(plan).join(", "))}) não cabem mais nestes marcos. Desmarque-os ou troque a forma de pagamento no passo <strong>Feitos Normais</strong>.</div>`
          : ""
      }
    `;
  };

  const getNormalFeatCostTotal = (featId: string): number => {
    const feat = FEAT_CATALOG.find((entry) => entry.id === featId);
    if (!feat) return 0;
    const parsed = parseFeatPrereq(feat);
    if (!parsed.costOptions.length) return 0;
    return Math.min(
      ...parsed.costOptions.map((option) =>
        MARCO_KEYS.reduce((acc, key) => acc + (option[key] || 0), 0)
      )
    );
  };

  const getFilteredNormalFeats = () => {
    if (!state) return [];
    const query = normalizeSearch(state.normalFeatSearch);
    const category = state.normalFeatCategory;
    return getNormalFeatCatalog()
      .filter((feat) => category === NORMAL_FEAT_CATEGORY_ALL || feat.category === category)
      .filter((feat) => {
        if (!query) return true;
        return normalizeSearch(
          `${feat.name} ${feat.category} ${feat.prereq} ${feat.effect}`
        ).includes(query);
      })
      .sort((a, b) => {
        const costDiff = getNormalFeatCostTotal(a.id) - getNormalFeatCostTotal(b.id);
        if (costDiff !== 0) return costDiff;
        return a.name.localeCompare(b.name, "pt-BR");
      });
  };

  const renderNormalFeatCards = (): string => {
    if (!state) return "";
    const optionsList = getFilteredNormalFeats();
    if (!optionsList.length) {
      return `<p class="muted-desc">Nenhum Feito Normal encontrado com esse filtro.</p>`;
    }
    const plan = getNormalFeatPlan();
    const remaining = plan.remaining;
    const ownedKeys = getOwnedFeatKeys();
    return optionsList
      .map((feat) => {
        const selected = state!.normalFeatIds.includes(feat.id);
        const spendEntry = plan.entries.find((entry) => entry.id === feat.id);
        const unaffordable = selected && !spendEntry;
        const parsed = parseFeatPrereq(feat);
        const fit = selected
          ? { ok: true, missing: 0 }
          : pickAffordableCostOption(parsed.costOptions, remaining);
        const hardResults = evaluateFeatHardPrereqs(
          parsed,
          ownedKeys,
          state!.draft.attributes
        );
        const disabled = !selected && !fit.ok;
        const stateText = selected
          ? unaffordable
            ? "✗ Sem marcos"
            : "✓ Escolhido"
          : fit.ok
            ? "Escolher"
            : "Sem marcos";
        const title = disabled
          ? `Faltam ${fit.missing} marco(s) para escolher este feito.`
          : selected
            ? "Clique para remover este Feito Normal."
            : "Clique para escolher este Feito Normal.";
        const reqsHtml = hardResults.length
          ? `<span class="wizard-feat-reqs">${hardResults
              .map(
                (requirement) =>
                  `<span class="wizard-feat-req ${requirement.ok ? "ok" : "missing"}">${requirement.ok ? "✓" : "✗"} ${escapeWizardHtml(requirement.text)}</span>`
              )
              .join("")}</span>`
          : "";
        const softHtml = parsed.soft.length
          ? `<span class="wizard-feat-soft">Confirme com o Mestre: ${escapeWizardHtml(parsed.soft.join("; "))}</span>`
          : "";
        return `
          <button type="button" class="wizard-feat-card wizard-normal-feat-card ${selected ? "active" : ""} ${unaffordable ? "unaffordable" : ""}" data-action="normal-feat-toggle" data-id="${escapeWizardHtml(feat.id)}" aria-pressed="${selected}" ${disabled ? "disabled" : ""} title="${escapeWizardHtml(title)}">
            <span class="wizard-feat-head">
              <strong>${escapeWizardHtml(feat.name)}</strong>
              <span class="wizard-feat-state">${stateText}</span>
            </span>
            <span class="wizard-feat-tags">
              <span class="wizard-badge">${escapeWizardHtml(feat.category)}</span>
              <span class="wizard-feat-cost">Custo: ${escapeWizardHtml(parsed.costText || "—")}</span>
              ${spendEntry && parsed.costOptions.length > 1 ? `<span class="wizard-feat-spent">Pago com ${escapeWizardHtml(spendEntry.costText)}</span>` : ""}
            </span>
            ${reqsHtml}
            ${softHtml}
            <span class="wizard-feat-effect">${escapeWizardHtml(feat.effect)}</span>
          </button>
        `;
      })
      .join("");
  };

  const refreshNormalFeatList = () => {
    const list = card?.querySelector<HTMLElement>("#wizard-normal-feat-list");
    if (list) list.innerHTML = renderNormalFeatCards();
    const count = card?.querySelector<HTMLElement>("#wizard-normal-feat-count");
    if (count) count.textContent = `${getFilteredNormalFeats().length} feito(s)`;
  };

  const renderNormalFeatSelected = (plan: NormalFeatSpendPlan): string => {
    if (!state) return "";
    if (!state.normalFeatIds.length) {
      return `<p class="muted-desc">Nenhum Feito Normal escolhido ainda. Escolha feitos abaixo: o custo é descontado dos marcos ganhos e o que sobrar fica registrado na ficha.</p>`;
    }
    return state.normalFeatIds
      .map((id) => {
        const feat = FEAT_CATALOG.find((entry) => entry.id === id);
        if (!feat) return "";
        const parsed = parseFeatPrereq(feat);
        const entry = plan.entries.find((item) => item.id === id);
        const name = escapeWizardHtml(feat.name);
        const costButtons =
          parsed.costOptions.length > 1
            ? `<span class="wizard-cost-options">${parsed.costOptions
                .map((option, index) => {
                  const active = entry?.optionIndex === index;
                  const optionText = formatMarcoCost(option);
                  return `<button type="button" class="wizard-mini-btn ${active ? "active" : ""}" data-action="normal-feat-cost" data-id="${escapeWizardHtml(id)}" data-option-index="${index}" aria-pressed="${active}" title="Pagar com ${escapeWizardHtml(optionText)}">${escapeWizardHtml(optionText)}</button>`;
                })
                .join("")}</span>`
            : "";
        return `
          <div class="wizard-normal-feat-row ${entry ? "" : "unaffordable"}">
            <div class="wizard-normal-feat-info">
              <strong>${name}</strong>
              <small>${escapeWizardHtml(feat.category)} · ${entry ? `Pago com ${escapeWizardHtml(entry.costText)}` : "Sem marcos suficientes"}</small>
            </div>
            <div class="wizard-normal-feat-actions">
              ${costButtons}
              <button type="button" class="wizard-mini-btn danger" data-action="normal-feat-remove" data-id="${escapeWizardHtml(id)}" title="Remover ${name}">✕</button>
            </div>
          </div>
        `;
      })
      .join("");
  };

  const renderStepNormalFeats = (): string => {
    if (!state) return "";
    const plan = getNormalFeatPlan();
    const earned = getEarnedMarksTotal();
    const spent = getSpentMarksTotal(plan);
    const remaining = getRemainingMarksTotal(plan);
    const over = plan.unaffordable.length > 0;
    const poolChips = MARCO_KEYS.filter(
      (key) => (state!.draft.marcos[key] || 0) > 0 || (plan.remaining[key] || 0) > 0
    )
      .map(
        (key) =>
          `<span class="wizard-review-chip" title="Restante / ganho"><strong>${escapeWizardHtml(MARCO_LABELS[key] || key)}</strong> ${plan.remaining[key] || 0}/${state!.draft.marcos[key] || 0}</span>`
      )
      .join("");
    return `
      <p class="muted-desc">Escolha os <strong>Feitos Normais</strong> do personagem. Cada feito tem um custo em marcos (Manual — Feitos e Marcos / Comprando Feitos) que é <strong>descontado dos marcos ganhos</strong> no passo Marcos. <strong>Marcos Livres</strong> cobrem a falta de qualquer tipo de marco; os marcos que sobrarem ficam disponíveis na ficha para uso futuro.</p>
      <div class="wizard-budget ${over ? "over" : ""}">
        <span>Marcos ganhos: <strong>${earned}</strong></span>
        <span>Gastos em Feitos Normais: <strong>${spent}</strong></span>
        <span>Sobras: <strong>${remaining}</strong></span>
      </div>
      ${poolChips ? `<div class="wizard-review-chips" aria-label="Marcos restantes por tipo (restante/ganho)">${poolChips}</div>` : ""}
      ${
        over
          ? `<div class="wizard-warning" role="status"><strong>Marcos insuficientes:</strong> ${escapeWizardHtml(unaffordableFeatNames(plan).join(", "))} não cabe(m) nos marcos restantes. Desmarque, troque a forma de pagamento ou ajuste os marcos no passo Marcos.</div>`
          : ""
      }
      <section class="wizard-section">
        <div class="wizard-section-head">
          <h3>FEITOS NORMAIS ESCOLHIDOS</h3>
          <span class="wizard-counter ${state.normalFeatIds.length && !over ? "done" : ""}">${state.normalFeatIds.length} escolhido(s) · ${spent} marco(s) gastos</span>
          ${state.normalFeatIds.length ? `<button type="button" class="wizard-mini-btn" data-action="normal-feat-clear">Limpar seleção</button>` : ""}
        </div>
        <div class="wizard-normal-selected">${renderNormalFeatSelected(plan)}</div>
      </section>
      <section class="wizard-section">
        <div class="wizard-section-head">
          <h3>CATÁLOGO DE FEITOS NORMAIS</h3>
          <span class="muted-desc" id="wizard-normal-feat-count">${getFilteredNormalFeats().length} feito(s)</span>
        </div>
        <div class="wizard-search-row">
          <input type="search" data-field="normal-feat-search" value="${escapeWizardHtml(state.normalFeatSearch)}" placeholder="Buscar Feito Normal por nome, tipo, pré-requisito ou efeito..." aria-label="Buscar Feito Normal" />
          <select data-field="normal-feat-category" aria-label="Filtrar por categoria">
            <option value="${NORMAL_FEAT_CATEGORY_ALL}" ${state.normalFeatCategory === NORMAL_FEAT_CATEGORY_ALL ? "selected" : ""}>Todos os tipos</option>
            ${NORMAL_FEAT_CATEGORIES.map(
              (category) =>
                `<option value="${escapeWizardHtml(category)}" ${state!.normalFeatCategory === category ? "selected" : ""}>${escapeWizardHtml(category)}</option>`
            ).join("")}
          </select>
        </div>
        <div class="wizard-feat-list wizard-scroll" id="wizard-normal-feat-list" data-keep-scroll="normal-feat-list">${renderNormalFeatCards()}</div>
        <p class="muted-desc">Os feitos são ordenados do menor para o maior custo. Feitos com pré-requisitos não atendidos continuam selecionáveis, mas ficam marcados com ✗ e aparecem nos avisos da Revisão; requisitos narrativos ou não catalogados pedem confirmação do Mestre. O custo e os pré-requisitos vêm do catálogo (Manual — Feitos).</p>
      </section>
      ${renderUnlockedGuidesHint()}
    `;
  };

  const renderStepMagicGuides = (): string => {
    if (!state) return "";
    const unlocked = getUnlockedGuides();
    if (!unlocked.length) {
      return `<div class="wizard-info-card"><p>Nenhum feito escolhido até agora libera magia arcana, milagres, pactos ou magia elemental. Escolha um feito como <strong>Iniciado no Arcano</strong>, <strong>Servo dos Pactos</strong>, <strong>Iniciado dos Milagres</strong> ou <strong>Meio Encarnado</strong> — ou o arquétipo <strong>Herdeiro</strong> — para que o guia correspondente apareça aqui.</p></div>`;
    }
    return `
      <p class="muted-desc">Os feitos escolhidos liberaram acesso a uma ou mais tradições mágicas. Consulte os guias abaixo antes de concluir a ficha — eles resumem as regras que também ficam disponíveis nas abas <strong>Magia</strong>, <strong>Milagres</strong>, <strong>Pactos</strong> e <strong>Meio-Encarnado</strong>.</p>
      ${unlocked
        .map(({ kind, unlockedBy }) => {
          const meta = getMagicGuideMeta(kind);
          return `
            <section class="wizard-guide-block">
              <header class="wizard-guide-head">
                <span class="wizard-guide-icon" aria-hidden="true">${meta.icon}</span>
                <div>
                  <h3>${escapeWizardHtml(meta.title)}</h3>
                  <p class="muted-desc">${escapeWizardHtml(meta.subtitle)}</p>
                </div>
              </header>
              ${renderMagicGuideContent(kind, { unlockedBy })}
            </section>
          `;
        })
        .join("")}
      <div class="wizard-info-card"><p><strong>Depois de criar a ficha:</strong> registre as magias nas abas <strong>Magia</strong> (que tem o assistente de fórmula arcana), <strong>Milagres</strong>, <strong>Pactos</strong> ou <strong>Meio-Encarnado</strong> (magia elemental do Herdeiro). Cada aba guarda o guia completo e as ferramentas de registro.</p></div>
    `;
  };

  const describeCatalogItem = (item: CatalogItem): string => {
    if (item.itemType === "Arma" && item.weaponData) {
      return `${item.weaponData.damage} • ${item.weaponData.damageType} • ${item.weaponData.range} • ${item.weaponData.traits.join(", ") || "sem traços"}`;
    }
    if (item.itemType === "Armadura" && item.armorData) {
      return `Defesa +${item.armorData.defBonus} • RD ${item.armorData.rd} • Peso ${item.weight}`;
    }
    if (item.itemType === "Escudo" && item.shieldData) {
      return `${item.shieldData.blockReaction} • ${item.shieldData.familyAbility}`;
    }
    return item.notes || item.subcategory || "";
  };

  const getShopItems = (): CatalogItem[] => {
    if (!state) return [];
    const query = normalizeSearch(state.shopSearch);
    const kind = state.shopKind;
    return ITEM_CATALOG.filter((item) => kind === "Todos" || item.itemType === kind)
      .filter((item) => Number.isFinite(parsePriceInPo(item.price)))
      .filter((item) => {
        if (!query) return true;
        return normalizeSearch(
          `${item.name} ${item.itemType} ${item.subcategory} ${item.notes} ${item.price}`
        ).includes(query);
      })
      .sort((a, b) => {
        const priceA = parsePriceInPo(a.price);
        const priceB = parsePriceInPo(b.price);
        if (priceA !== priceB) return priceA - priceB;
        return a.name.localeCompare(b.name, "pt-BR");
      });
  };

  const renderShopItems = (): string => {
    if (!state) return "";
    const items = getShopItems();
    if (!items.length) return `<p class="muted-desc">Nenhum item encontrado com esse filtro.</p>`;
    const remaining = getShopBudget() - getShopSpent();
    return items
      .map((item) => {
        const price = parsePriceInPo(item.price);
        const canAfford = price <= remaining + 0.001;
        const sub = [item.itemType, item.subcategory].filter(Boolean).join(" • ");
        const inCart = state!.shopCart[item.id] || 0;
        return `
          <div class="wizard-shop-item ${inCart ? "in-cart" : ""}">
            <div class="wizard-shop-item-main">
              <strong>${escapeWizardHtml(item.name)}</strong>
              <small>${escapeWizardHtml(sub)} · ${escapeWizardHtml(item.price || "—")}${item.weight && item.weight !== "—" ? ` · ${escapeWizardHtml(item.weight)}` : ""}</small>
              ${item.notes ? `<small class="wizard-shop-note">${escapeWizardHtml(item.notes)}</small>` : ""}
            </div>
            <div class="wizard-shop-item-side">
              ${inCart ? `<span class="wizard-badge">${inCart} no carrinho</span>` : ""}
              <button type="button" class="wizard-mini-btn" data-action="shop-add" data-id="${escapeWizardHtml(item.id)}" ${canAfford ? "" : "disabled"} title="${canAfford ? "Adicionar ao equipamento" : "Orçamento insuficiente"}">＋ Adicionar</button>
            </div>
          </div>
        `;
      })
      .join("");
  };

  const refreshShopList = () => {
    const list = card?.querySelector<HTMLElement>("#wizard-shop-list");
    if (list) list.innerHTML = renderShopItems();
    const count = card?.querySelector<HTMLElement>("#wizard-shop-count");
    if (count) count.textContent = `${getShopItems().length} item(ns)`;
  };

  const renderShopCart = (): string => {
    if (!state) return "";
    const entries = Object.entries(state.shopCart).filter(([, qty]) => qty > 0);
    if (!entries.length) return `<p class="muted-desc">Nenhum item escolhido ainda.</p>`;
    return entries
      .map(([id, qty]) => {
        const item = findCatalogItemById(id);
        if (!item) return "";
        const price = parsePriceInPo(item.price);
        const lineValue = Number.isFinite(price) ? price * qty : NaN;
        const line = Number.isFinite(lineValue)
          ? `${Number.isInteger(lineValue) ? lineValue : lineValue.toFixed(2)} PO`
          : "—";
        return `
          <div class="wizard-cart-row">
            <div class="wizard-cart-info">
              <strong>${escapeWizardHtml(item.name)}</strong>
              <small>${qty}× ${escapeWizardHtml(item.price)} = ${line}</small>
            </div>
            <div class="wizard-cart-controls">
              <button type="button" class="wizard-mini-btn" data-action="shop-sub" data-id="${escapeWizardHtml(id)}" title="Diminuir quantidade">−</button>
              <span>${qty}</span>
              <button type="button" class="wizard-mini-btn" data-action="shop-add" data-id="${escapeWizardHtml(id)}" title="Aumentar quantidade">+</button>
              <button type="button" class="wizard-mini-btn danger" data-action="shop-remove" data-id="${escapeWizardHtml(id)}" title="Remover item">✕</button>
            </div>
          </div>
        `;
      })
      .join("");
  };

  const renderSlotPicker = (slot: KitSlotDef): string => {
    if (!state) return "";
    const key = slotPickKey(slot);
    const picked = state.slotPicks[key] || "";
    if (slot.kind === "catalog") {
      const eligible = getEligibleKitItems(slot);
      const chosen = picked ? findCatalogItemById(picked) : undefined;
      return `
        <div class="wizard-slot-row">
          <label class="field-group">
            <span>${escapeWizardHtml(slot.label)}</span>
            ${slot.hint ? `<small>${escapeWizardHtml(slot.hint)}</small>` : ""}
            <select data-field="slot-item" data-slot-key="${escapeWizardHtml(key)}">
              <option value="">— Escolha um item —</option>
              ${eligible
                .map(
                  (item) =>
                    `<option value="${escapeWizardHtml(item.id)}" ${picked === item.id ? "selected" : ""}>${escapeWizardHtml(item.name)} — ${escapeWizardHtml(item.price)}</option>`
                )
                .join("")}
            </select>
          </label>
          ${chosen ? `<p class="wizard-slot-detail">${escapeWizardHtml(describeCatalogItem(chosen))}</p>` : ""}
          ${slot.note ? `<p class="muted-desc">${escapeWizardHtml(slot.note)}</p>` : ""}
        </div>
      `;
    }
    const customName = slot.customName || slot.label;
    const choiceLabel = slot.customChoiceLabel || "Opção";
    return `
      <div class="wizard-slot-row">
        <div class="field-group">
          <span>${escapeWizardHtml(slot.label)}</span>
          <small>${escapeWizardHtml(slot.customNotes || customName)}</small>
          ${
            slot.customChoices?.length
              ? `<select data-field="slot-choice" data-slot-key="${escapeWizardHtml(key)}">
                  <option value="">— Escolha ${escapeWizardHtml(choiceLabel.toLowerCase())} —</option>
                  ${slot.customChoices
                    .map(
                      (choice) =>
                        `<option value="${escapeWizardHtml(choice)}" ${picked === choice ? "selected" : ""}>${escapeWizardHtml(choice)}</option>`
                    )
                    .join("")}
                </select>`
              : `<p class="wizard-slot-detail">Incluído automaticamente no inventário.</p>`
          }
        </div>
      </div>
    `;
  };

  const renderStepEquipment = (): string => {
    if (!state) return "";
    const draft = state.draft;
    const detail = getArchetypeDetail(draft.archetype);
    const kit = getCurrentKit();
    if (!kit) return `<p class="muted-desc">Nenhum kit disponível para este arquétipo.</p>`;

    const kitCards = detail.kits
      .map((entry) => {
        const active = kit.id === entry.id;
        return `
          <button type="button" class="wizard-choice-card ${active ? "active" : ""}" data-action="kit-select" data-kit="${escapeWizardHtml(entry.id)}" aria-pressed="${active}">
            <span class="wizard-choice-head">
              <strong>${escapeWizardHtml(entry.name)}</strong>
              <span class="wizard-choice-tag">${active ? "✓ Escolhido" : "Escolher"}</span>
            </span>
            <small>${escapeWizardHtml(entry.rulesText[0] || "")}</small>
          </button>
        `;
      })
      .join("");

    const variant = getCurrentVariant(kit);
    const variantHtml = kit.variants?.length
      ? `<div class="wizard-choice-grid wizard-variant-grid">
          ${kit.variants
            .map((entry) => {
              const active = variant?.id === entry.id;
              return `
                <button type="button" class="wizard-choice-card ${active ? "active" : ""}" data-action="variant-select" data-variant="${escapeWizardHtml(entry.id)}" aria-pressed="${active}">
                  <span class="wizard-choice-head">
                    <strong>${escapeWizardHtml(entry.name)}</strong>
                    <span class="wizard-choice-tag">${active ? "✓" : "Escolher"}</span>
                  </span>
                  ${entry.description ? `<small>${escapeWizardHtml(entry.description)}</small>` : ""}
                </button>
              `;
            })
            .join("")}
        </div>`
      : "";

    let specialHtml = "";
    if (kit.special === "occultist-money") {
      const budget = getShopBudget();
      const spent = getShopSpent();
      const remaining = budget - spent;
      const rollout = state.moneyFeatId
        ? state.moneyRolled === null
          ? `<button type="button" class="btn btn-amber" data-action="money-roll">🎲 Rolar moedas iniciais (${escapeWizardHtml(MONEY_FEATS[state.moneyFeatId]?.formula || "")})</button>`
          : `<span class="wizard-badge">Dinheiro inicial: ${state.moneyRolled} PO (${escapeWizardHtml(MONEY_FEATS[state.moneyFeatId]?.label || "")})</span>`
        : `<button type="button" class="btn btn-dark" data-action="goto" data-step="${STEP_INDEX.feats}">Ir para Feitos Iniciais</button>`;
      specialHtml = `
        <section class="wizard-section">
          <div class="wizard-section-head">
            <h3>EQUIPAMENTO IMPROVÁVEL</h3>
            <span class="wizard-badge">${budget} PO disponíveis</span>
          </div>
          <p class="muted-desc">${escapeWizardHtml(kit.specialNote || "")} Orçamento igual ao valor do seu Feito Inicial de Dinheiro.</p>
          <div class="wizard-info-card">
            <div class="wizard-info-head">
              <strong>Orçamento: ${budget} PO</strong>
              <span>Gasto: ${spent} PO · Restante: ${Math.max(0, Math.round((remaining + Number.EPSILON) * 100) / 100)} PO</span>
            </div>
            ${rollout}
          </div>
          ${
            budget <= 0
              ? `<p class="muted-desc">Role o Feito de Dinheiro no passo Feitos Iniciais para liberar o orçamento.</p>`
              : `
            <div class="wizard-search-row">
              <input type="search" data-field="shop-search" value="${escapeWizardHtml(state.shopSearch)}" placeholder="Buscar item para comprar..." aria-label="Buscar item do catálogo" />
              <select data-field="shop-kind" aria-label="Filtrar por tipo">
                ${SHOP_KINDS.map((kind) => `<option value="${kind}" ${state!.shopKind === kind ? "selected" : ""}>${kind}</option>`).join("")}
              </select>
            </div>
            <div class="wizard-shop-grid">
              <div class="wizard-shop-list wizard-scroll" id="wizard-shop-list" data-keep-scroll="shop-list">${renderShopItems()}</div>
              <div class="wizard-shop-cart">
                <div class="wizard-shop-cart-head">
                  <strong>ITENS ESCOLHIDOS</strong>
                  <span class="muted-desc" id="wizard-shop-count">${getShopItems().length} item(ns)</span>
                </div>
                <div id="wizard-shop-cart">${renderShopCart()}</div>
              </div>
            </div>
          `
          }
        </section>
      `;
    }

    const slotsHtml = kit.special === "occultist-money" ? "" : getCurrentSlots().map(renderSlotPicker).join("");
    const equipmentPreview = collectEquipmentItems();
    const armorPreview = equipmentPreview.find((item) => item.itemType === "Armadura");
    const shieldPreview = equipmentPreview.find((item) => item.itemType === "Escudo");
    return `
      <p class="muted-desc">Escolha o Kit de Combate do arquétipo <strong>${escapeWizardHtml(detail.name)}</strong> (Manual — Kits de Combate). Cada kit concede os itens listados nas regras.</p>
      <div class="wizard-choice-grid">${kitCards}</div>
      <section class="wizard-section">
        <div class="wizard-section-head">
          <h3>KIT ESCOLHIDO — ${escapeWizardHtml(kit.name)}</h3>
        </div>
        <ul class="wizard-bullet-list">${kit.rulesText.map((line) => `<li>${escapeWizardHtml(line)}</li>`).join("")}</ul>
        ${variantHtml}
        ${slotsHtml ? `<div class="wizard-slot-list">${slotsHtml}</div>` : ""}
        ${specialHtml}
      </section>
      <section class="wizard-section">
        <div class="wizard-section-head">
          <h3>ITENS GERAIS LIVRES</h3>
          <span class="wizard-badge">ligados ao passado</span>
        </div>
        <p class="muted-desc">Todo arquétipo concede itens gerais livres ligados à história do personagem. Registre aqui o que fizer sentido combinar com o Mestre.</p>
        <div class="wizard-free-list">
          ${
            state.freeItems.length
              ? state.freeItems
                  .map(
                    (free) => `
                    <div class="wizard-free-row">
                      <span><strong>${escapeWizardHtml(free.name)}</strong>${free.qty > 1 ? ` ×${free.qty}` : ""}${free.notes ? ` — ${escapeWizardHtml(free.notes)}` : ""}</span>
                      <button type="button" class="wizard-mini-btn danger" data-action="free-remove" data-id="${escapeWizardHtml(free.id)}" title="Remover item livre">✕</button>
                    </div>`
                  )
                  .join("")
              : `<p class="muted-desc">Nenhum item livre adicionado.</p>`
          }
        </div>
        <div class="wizard-free-form">
          <input type="text" id="wizard-free-name" maxlength="120" placeholder="Nome do item (ex.: Carta do irmão)" aria-label="Nome do item livre" />
          <input type="number" id="wizard-free-qty" min="1" max="99" step="1" value="1" aria-label="Quantidade" />
          <input type="text" id="wizard-free-notes" maxlength="160" placeholder="Detalhe opcional" aria-label="Detalhe do item livre" />
          <button type="button" class="btn btn-dark" data-action="free-add">＋ Adicionar</button>
        </div>
      </section>
      <div class="wizard-info-card">
        <div class="wizard-info-head">
          <strong>Prévia do equipamento</strong>
          <span class="wizard-badge">${equipmentPreview.length} item(ns)</span>
        </div>
        <p class="muted-desc">${escapeWizardHtml(
          [
            armorPreview
              ? `Armadura aplicada: ${armorPreview.name} (Def +${armorPreview.armorDefBonus ?? 0}${armorPreview.armorRD ? `, RD ${armorPreview.armorRD}` : ""})`
              : "Sem armadura aplicada",
            shieldPreview
              ? `Escudo aplicado: ${shieldPreview.name} (Def +${shieldPreview.shieldDefBonus ?? 0})`
              : "Sem escudo aplicado"
          ].join(" · ")
        )}</p>
        <p class="muted-desc">A primeira armadura e o primeiro escudo escolhidos são aplicados automaticamente em Defesa/RD. Você pode trocar depois na aba Itens.</p>
      </div>
    `;
  };

  const getFilteredSkills = () => {
    if (!state) return [];
    const query = normalizeSearch(state.skillSearch);
    const category = state.skillCategory;
    return state.draft.skills.filter((skill) => {
      if (category !== "Todas" && skill.category !== category) return false;
      if (!query) return true;
      return normalizeSearch(`${skill.name} ${skill.attr} ${skill.category}`).includes(query);
    });
  };

  const renderSkillRows = (): string => {
    if (!state) return "";
    const draft = state.draft;
    const skills = getFilteredSkills();
    if (!skills.length) return `<p class="muted-desc">Nenhuma perícia encontrada com esse filtro.</p>`;
    return skills
      .map((skill) => {
        const raceMin = getSkillRaceMinimum(skill, draft);
        const points = skill.points || 0;
        const training = getIncreaseFromPointsSpent(raceMin, points);
        const finalValue = getSkillTotal(skill, draft);
        const maxTraining = Math.max(0, 60 - raceMin);
        const maxPoints = getPointsSpentForIncrease(raceMin, maxTraining);
        const attrBonus = getAttributeBonus(draft.attributes[skill.attr]);
        return `
          <div class="wizard-skill-row">
            <div class="wizard-skill-info">
              <strong>${escapeWizardHtml(skill.name)}</strong>
              <small>${skill.attr} ${formatSigned(attrBonus)} · mín. raça ${raceMin}% · treino ${raceMin + training}%${maxTraining > 0 ? " (máx. 60%)" : " (já no máx. 60%)"}</small>
            </div>
            <div class="wizard-skill-input">
              <input type="number" min="0" max="${maxPoints}" step="1" data-field="skill-points" data-skill-id="${escapeWizardHtml(skill.id)}" value="${points}" title="Pontos investidos acima do mínimo racial (${raceMin}%). Acima de 50%, 2 pontos compram +1%." aria-label="Pontos em ${escapeWizardHtml(skill.name)}" />
              <span class="muted-desc">pts</span>
            </div>
            <span class="wizard-skill-final" title="Valor final = base + pontos comprados + bônus de atributo">${finalValue}%</span>
          </div>
        `;
      })
      .join("");
  };

  const refreshSkillList = () => {
    const list = card?.querySelector<HTMLElement>("#wizard-skill-list");
    if (list) list.innerHTML = renderSkillRows();
  };

  const renderCraftRows = (): string => {
    if (!state) return "";
    const draft = state.draft;
    if (!draft.crafts.length) {
      return `<p class="muted-desc">Nenhum ofício, arma ou escudo adicionado.</p>`;
    }
    return draft.crafts
      .map((craft) => {
        const isAuto = state!.autoCrafts.some((link) => link.id === craft.id);
        const finalValue = getCraftTotal(craft, draft);
        const points = craft.points || 0;
        return `
          <div class="wizard-craft-row">
            <input type="text" data-field="craft-name" data-craft-id="${escapeWizardHtml(craft.id)}" value="${escapeWizardHtml(craft.name)}" placeholder="Nome (ex.: Espada Longa / Ferreiro)" aria-label="Nome do ofício ou arma" ${isAuto ? "readonly" : ""} />
            <select data-field="craft-type" data-craft-id="${escapeWizardHtml(craft.id)}" aria-label="Tipo" ${isAuto ? "disabled" : ""}>
              ${(["Arma", "Escudo", "Ofício", "Instrumento"] as const)
                .map((type) => `<option value="${type}" ${craft.type === type ? "selected" : ""}>${type}</option>`)
                .join("")}
            </select>
            <select data-field="craft-attr" data-craft-id="${escapeWizardHtml(craft.id)}" aria-label="Atributo" ${isAuto ? "disabled" : ""}>
              <option value="" ${!craft.attr ? "selected" : ""}>— Sem atributo —</option>
              ${ATTRIBUTE_META.map(
                ({ key }) => `<option value="${key}" ${craft.attr === key ? "selected" : ""}>${key}</option>`
              ).join("")}
            </select>
            <input type="number" min="0" max="${getPointsSpentForIncrease(0, 60)}" step="1" data-field="craft-points" data-craft-id="${escapeWizardHtml(craft.id)}" value="${points}" title="Pontos investidos (até 60% de treino; acima de 50%, 2 pontos compram +1%)" aria-label="Pontos em ${escapeWizardHtml(craft.name || "ofício")}" />
            <span class="wizard-skill-final">${finalValue}%</span>
            ${
              isAuto
                ? `<span class="wizard-badge" title="Criado a partir do equipamento escolhido">do kit</span>`
                : `<button type="button" class="wizard-mini-btn danger" data-action="craft-remove" data-id="${escapeWizardHtml(craft.id)}" title="Remover">✕</button>`
            }
          </div>
        `;
      })
      .join("");
  };

  const renderStepSkills = (): string => {
    if (!state) return "";
    ensureEquipmentCrafts();
    const draft = state.draft;
    const budget = getSkillBudget();
    const spent = getSkillSpent();
    const remaining = budget - spent;
    const hasHeritage = hasFeatSelected("ft_init_herdeiro_oficio");
    const edu = draft.attributes.EDU || 0;
    return `
      <div class="wizard-info-card">
        <p><strong>Último passo de escolha:</strong> as Perícias vêm depois de feitos, marcos, Feitos Normais e equipamento. Depois desta etapa só resta a <strong>Revisão</strong> e o botão <strong>Criar Ficha</strong>.</p>
      </div>
      <div class="wizard-budget ${remaining < 0 ? "over" : ""}">
        <span>Pontos de perícia: <strong>${spent} / ${budget}</strong></span>
        <span>Restante: <strong>${remaining}</strong></span>
      </div>
      <p class="muted-desc">Você recebe <strong>150 PPP</strong> + <strong>2 por ponto de EDU</strong> (EDU atual: ${edu} → +${2 * edu})${hasHeritage ? ` + <strong>20 de Herdeiro de Ofício</strong> (aplique em uma única perícia de Ofício)` : ""}. O máximo inicial de perícia é <strong>60%</strong> antes de bônus de atributo/efeitos (Manual — Perícias). O campo de pontos é o total investido acima do mínimo racial (como na ficha); de 51% a 60%, cada +1% custa 2 pontos.</p>
      <section class="wizard-section">
        <div class="wizard-section-head">
          <h3>PERÍCIAS FIXAS</h3>
          <span class="wizard-badge">27 perícias</span>
        </div>
        <div class="wizard-search-row">
          <input type="search" data-field="skill-search" value="${escapeWizardHtml(state.skillSearch)}" placeholder="Buscar perícia..." aria-label="Buscar perícia" />
          <select data-field="skill-category" aria-label="Filtrar por categoria">
            ${SKILL_CATEGORIES.map(
              (cat) => `<option value="${cat}" ${state!.skillCategory === cat ? "selected" : ""}>${cat}</option>`
            ).join("")}
          </select>
        </div>
        <div class="wizard-skill-list" id="wizard-skill-list">${renderSkillRows()}</div>
      </section>
      <section class="wizard-section">
        <div class="wizard-section-head">
          <h3>OFÍCIOS, ARMAS E ESCUDOS</h3>
          <button type="button" class="wizard-mini-btn" data-action="craft-add">＋ Adicionar ofício / arma</button>
        </div>
        <p class="muted-desc">Armas e escudos do equipamento escolhido já aparecem aqui para receber pontos. Adicione também ofícios (Ferreiro, Medicina, etc.), instrumentos ou outras armas. Também contam no orçamento de PPP.</p>
        <div class="wizard-craft-list">${renderCraftRows()}</div>
      </section>
    `;
  };

  const renderStepReview = (): string => {
    if (!state) return "";
    const draft = state.draft;
    ensureEquipmentCrafts();
    const preview = prepareDraftForApply();
    if (!preview) return "";
    const profile = getEffectiveRaceProfile(preview.race, preview.subrace);
    const stats = calculateDerivedStats(preview);
    const warnings = collectWarnings();
    const attrBudget = getAttributeBudgetFor(draft);
    const attrSpent = getAttributeSpentFor(draft);
    const skillBudget = getSkillBudget();
    const skillSpent = getSkillSpent();
    const normalPlan = getNormalFeatPlan();
    const earnedMarks = getEarnedMarksTotal();
    const spentMarks = getSpentMarksTotal(normalPlan);
    const remainingMarks = getRemainingMarksTotal(normalPlan);
    const unlockedGuides = getUnlockedGuides();
    const detail = getArchetypeDetail(preview.archetype);
    const moneyFeat = state.moneyFeatId
      ? FEAT_CATALOG.find((feat) => feat.id === state!.moneyFeatId)
      : null;
    const otherFeats = state.otherFeatIds
      .map((id) => FEAT_CATALOG.find((feat) => feat.id === id))
      .filter((feat): feat is (typeof FEAT_CATALOG)[number] => Boolean(feat));
    const archFeats = state.archFeatNames
      .map((name) => detail.archetypeFeats.find((feat) => feat.name === name))
      .filter((feat): feat is (typeof detail.archetypeFeats)[number] => Boolean(feat));

    const attrChips = ATTRIBUTE_META.map(
      ({ key }) =>
        `<span class="wizard-review-chip"><strong>${key}</strong> ${preview.attributes[key]} <em>(${formatSigned(getAttributeBonus(preview.attributes[key]))})</em></span>`
    ).join("");
    const markChips =
      MARCO_KEYS.filter((key) => (preview.marcos[key] || 0) > 0)
        .map(
          (key) =>
            `<span class="wizard-review-chip"><strong>${escapeWizardHtml(MARCO_LABELS[key] || key)}</strong> ${preview.marcos[key]}</span>`
        )
        .join("") || `<span class="muted-desc">Nenhum marco restante.</span>`;
    const normalFeatList = state.normalFeatIds.length
      ? state.normalFeatIds
          .map((id) => {
            const feat = FEAT_CATALOG.find((entry) => entry.id === id);
            if (!feat) return "";
            const entry = normalPlan.entries.find((item) => item.id === id);
            const payment = entry
              ? `Pago com ${escapeWizardHtml(entry.costText)}`
              : "Sem marcos suficientes";
            return `<li><strong>${escapeWizardHtml(feat.name)}</strong> <em>(${escapeWizardHtml(feat.category)} · ${payment})</em> — ${escapeWizardHtml(feat.effect)}</li>`;
          })
          .filter(Boolean)
          .join("")
      : "";
    const itemList = preview.items.length
      ? preview.items
          .map(
            (item) =>
              `<li><strong>${escapeWizardHtml(item.name)}</strong>${item.qty > 1 ? ` ×${item.qty}` : ""} <em>(${escapeWizardHtml(item.itemType)})</em>${item.notes ? ` — ${escapeWizardHtml(item.notes)}` : ""}</li>`
          )
          .join("")
      : `<li class="muted-desc">Nenhum item escolhido.</li>`;
    const featList = [
      moneyFeat
        ? `<li><strong>${escapeWizardHtml(moneyFeat.name)}</strong> — ${escapeWizardHtml(moneyFeat.effect)}${state.moneyRolled !== null ? ` <em>(rolado: ${state.moneyRolled} PO)</em>` : ""}</li>`
        : "",
      ...otherFeats.map(
        (feat) => `<li><strong>${escapeWizardHtml(feat.name)}</strong> — ${escapeWizardHtml(feat.effect)}</li>`
      ),
      ...archFeats.map(
        (feat) =>
          `<li><strong>${escapeWizardHtml(feat.name)} (Arquétipo)</strong> — ${escapeWizardHtml(feat.effect)}</li>`
      )
    ].join("");
    const investedSkills = preview.skills
      .filter((skill) => (skill.points || 0) > 0)
      .map(
        (skill) =>
          `<span class="wizard-review-chip"><strong>${escapeWizardHtml(skill.name)}</strong> ${getSkillTotal(skill, preview)}% <em>${skill.points} pts</em></span>`
      )
      .join("");
    const investedCrafts = preview.crafts
      .filter((craft) => (craft.points || 0) > 0 || craft.bonus)
      .map(
        (craft) =>
          `<span class="wizard-review-chip"><strong>${escapeWizardHtml(craft.name || "Sem nome")}</strong> ${getCraftTotal(craft, preview)}% <em>${craft.points} pts</em></span>`
      )
      .join("");
    return `
      ${
        warnings.length
          ? `<div class="wizard-warning" role="status"><strong>Pontos de atenção:</strong><ul>${warnings.map((warning) => `<li>${escapeWizardHtml(warning)}</li>`).join("")}</ul></div>`
          : `<div class="wizard-info-card"><p><strong>Tudo certo!</strong> Confira o resumo abaixo e clique em <strong>Criar Ficha</strong> para gravar a nova ficha.</p></div>`
      }
      <div class="wizard-review-grid">
        <section class="wizard-review-card">
          <h3>IDENTIDADE</h3>
          <p><strong>${escapeWizardHtml(preview.name || "Sem nome")}</strong>${preview.player ? ` — jogador: ${escapeWizardHtml(preview.player)}` : ""}</p>
          <p>${escapeWizardHtml(preview.archetype)} · ${escapeWizardHtml(profile.displayName)}</p>
          ${preview.origin ? `<p class="muted-desc">Origem: ${escapeWizardHtml(preview.origin)}</p>` : ""}
          ${preview.deityOrPatron ? `<p class="muted-desc">Divindade / Patrono: ${escapeWizardHtml(preview.deityOrPatron)}</p>` : ""}
          ${preview.notes?.concept ? `<p class="muted-desc">Conceito: ${escapeWizardHtml(preview.notes.concept)}</p>` : ""}
        </section>
        <section class="wizard-review-card">
          <h3>ATRIBUTOS <em>${attrSpent}/${attrBudget} pts</em></h3>
          <div class="wizard-review-chips">${attrChips}</div>
        </section>
        <section class="wizard-review-card">
          <h3>FEITOS INICIAIS E DE ARQUÉTIPO</h3>
          <ul class="wizard-review-list">${featList || `<li class="muted-desc">Nenhum feito escolhido.</li>`}</ul>
        </section>
        <section class="wizard-review-card">
          <h3>MARCOS RESTANTES <em>${spentMarks} gastos de ${earnedMarks}</em></h3>
          <div class="wizard-review-chips">${markChips}</div>
          <p class="muted-desc">Ganhos no passo Marcos: ${earnedMarks} · Gastos em Feitos Normais: ${spentMarks} · Restantes para a ficha: ${remainingMarks}.${(preview.marcos.DadosMelhoria || 0) > 0 ? ` Dados de Melhoria: ${preview.marcos.DadosMelhoria}.` : ""}</p>
        </section>
        <section class="wizard-review-card wizard-review-wide">
          <h3>FEITOS NORMAIS <em>${state.normalFeatIds.length} escolhido(s) · ${spentMarks} marco(s) gastos</em></h3>
          <ul class="wizard-review-list">${normalFeatList || `<li class="muted-desc">Nenhum Feito Normal escolhido.</li>`}</ul>
        </section>
        ${
          unlockedGuides.length
            ? `<section class="wizard-review-card wizard-review-wide">
                <h3>GUIAS DE MAGIA LIBERADOS <em>${unlockedGuides.length} guia(s)</em></h3>
                <div class="wizard-review-chips">
                  ${unlockedGuides
                    .map(({ kind, unlockedBy }) => {
                      const meta = getMagicGuideMeta(kind);
                      return `<span class="wizard-review-chip" title="Liberado por: ${escapeWizardHtml(unlockedBy.join(", "))}"><strong>${meta.icon} ${escapeWizardHtml(meta.title)}</strong> <em>${escapeWizardHtml(unlockedBy.join(", "))}</em></span>`;
                    })
                    .join("")}
                </div>
                <p class="muted-desc">Os guias completos ficam no passo <strong>Guias de Magia</strong> (durante a criação) e nas abas Magia, Milagres, Pactos e Meio-Encarnado da ficha.</p>
              </section>`
            : ""
        }
        <section class="wizard-review-card wizard-review-wide">
          <h3>EQUIPAMENTO E ITENS <em>${Math.floor(preview.coins.po || 0)} PO iniciais</em></h3>
          <ul class="wizard-review-list">${itemList}</ul>
        </section>
        <section class="wizard-review-card wizard-review-wide">
          <h3>PERÍCIAS E OFÍCIOS <em>${skillSpent}/${skillBudget} PPP</em></h3>
          <div class="wizard-review-chips">${
            investedSkills || investedCrafts
              ? `${investedSkills}${investedCrafts}`
              : `<span class="muted-desc">Nenhum ponto investido em perícias ou ofícios.</span>`
          }</div>
        </section>
        <section class="wizard-review-card wizard-review-wide">
          <h3>DERIVADOS</h3>
          <div class="wizard-review-chips">
            <span class="wizard-review-chip"><strong>PV máx.</strong> ${stats.hpMax}</span>
            <span class="wizard-review-chip"><strong>Defesa total</strong> ${stats.defesaTotal} <em>(base ${Math.floor(preview.attributes.DES / 20)} + armadura ${preview.armorDef} + escudo ${preview.shieldDef}${preview.defBonus ? ` + extra ${preview.defBonus}` : ""})</em></span>
            <span class="wizard-review-chip"><strong>Iniciativa</strong> ${stats.iniciativa}</span>
            <span class="wizard-review-chip"><strong>Movimento</strong> ${stats.movimento} m</span>
            <span class="wizard-review-chip"><strong>Bônus de dano</strong> ${escapeWizardHtml(stats.bonusDano)}</span>
            <span class="wizard-review-chip"><strong>Porte</strong> ${escapeWizardHtml(stats.porte)}</span>
          </div>
        </section>
      </div>
      <p class="muted-desc">Ao clicar em <strong>Criar Ficha</strong>, as escolhas substituem a ficha atual. Efeitos textuais dos feitos (bônus em testes específicos, por exemplo) ficam anotados nos próprios feitos e podem ser ajustados nas abas da ficha.</p>
    `;
  };

  /* ------------------------------------------------------------------ */
  /* Navegação, ações e eventos                                          */
  /* ------------------------------------------------------------------ */

  const renderStepBody = (): string => {
    switch (state?.step ?? 0) {
      case 0:
        return renderStepIdentity();
      case 1:
        return renderStepRace();
      case 2:
        return renderStepAttributes();
      case 3:
        return renderStepArchetype();
      case STEP_INDEX.feats:
        return renderStepFeats();
      case STEP_INDEX.marks:
        return renderStepMarks();
      case STEP_INDEX.normalFeats:
        return renderStepNormalFeats();
      case STEP_INDEX.magicGuides:
        return renderStepMagicGuides();
      case STEP_INDEX.equipment:
        return renderStepEquipment();
      case STEP_INDEX.skills:
        return renderStepSkills();
      default:
        return renderStepReview();
    }
  };

  const render = () => {
    if (!card || !state) return;
    const scrollSnapshot = new Map<string, number>();
    card.querySelectorAll<HTMLElement>("[data-keep-scroll]").forEach((el) => {
      scrollSnapshot.set(el.dataset.keepScroll || "", el.scrollTop);
    });
    const previousCardScroll = card.scrollTop;
    const visibleSteps = getVisibleStepIndexes();
    if (!visibleSteps.includes(state.step)) {
      const fallbackStep = state.step;
      state.step =
        visibleSteps.find((index) => index > fallbackStep) ?? visibleSteps[visibleSteps.length - 1];
    }
    const step = state.step;
    const currentVisiblePos = Math.max(0, visibleSteps.indexOf(step));
    const meta = WIZARD_STEPS[step] || WIZARD_STEPS[0];
    const notice = state.notice;
    state.notice = "";
    // Salva o rascunho a cada alteração de estado (escolhas, filtros e passo
    // atual) para que fechar a janela ou recarregar não perca o progresso.
    persistDraft();
    const savedTimeLabel = draftSavedAt
      ? new Date(draftSavedAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
      : "";
    const stepsHtml = visibleSteps
      .map((index, position) => {
        const entry = WIZARD_STEPS[index];
        const cls = index === step ? "active" : index < step ? "done" : "";
        return `<button type="button" class="wizard-step-dot ${cls}" data-action="goto" data-step="${index}" ${index === step ? 'aria-current="step"' : ""} title="Ir para ${escapeWizardHtml(entry.title)}"><em>${position + 1}</em>${escapeWizardHtml(entry.short)}</button>`;
      })
      .join("");
    const body = renderStepBody();
    const hasPrevious = currentVisiblePos > 0;
    const hasNext = currentVisiblePos < visibleSteps.length - 1;
    card.innerHTML = `
      <div class="modal-header">
        <div>
          <h2 class="section-title" id="wizard-title">ASSISTENTE DE CRIAÇÃO</h2>
          <p class="section-sub">Passo ${currentVisiblePos + 1} de ${visibleSteps.length} — ${escapeWizardHtml(meta.title)}</p>
          <p class="wizard-draft-status" id="wizard-draft-status" role="status">💾 Rascunho salvo automaticamente${savedTimeLabel ? ` às ${savedTimeLabel}` : ""} neste navegador.</p>
        </div>
        <button type="button" class="btn-icon" id="wizard-close" data-action="close" aria-label="Fechar assistente">✕</button>
      </div>
      <div class="wizard-steps" aria-label="Etapas do assistente">${stepsHtml}</div>
      ${notice ? `<div class="wizard-warning" role="status">${escapeWizardHtml(notice)}</div>` : ""}
      <div class="wizard-body">${body}</div>
      <footer class="wizard-footer">
        <div class="wizard-footer-left">
          <button type="button" id="wizard-cancel" class="btn btn-dark" data-action="close" title="A ficha atual não é alterada e o rascunho fica salvo para continuar depois">Fechar</button>
          <button type="button" id="wizard-reset" class="btn btn-dark" data-action="reset-draft" title="Apagar este rascunho e começar do zero">Recomeçar</button>
        </div>
        <div class="wizard-footer-nav">
          ${hasPrevious ? `<button type="button" id="wizard-prev" class="btn btn-dark" data-action="prev">← Anterior</button>` : ""}
          ${
            hasNext
              ? `<button type="button" id="wizard-next" class="btn btn-amber" data-action="next">Próximo →</button>`
              : `<button type="button" id="wizard-apply" class="btn btn-amber" data-action="apply">✓ Criar Ficha</button>`
          }
        </div>
      </footer>
    `;
    if (resetScrollOnRender) {
      resetScrollOnRender = false;
      card.scrollTop = 0;
    } else {
      card.scrollTop = previousCardScroll;
      card.querySelectorAll<HTMLElement>("[data-keep-scroll]").forEach((el) => {
        const key = el.dataset.keepScroll || "";
        const top = scrollSnapshot.get(key);
        if (top !== undefined) el.scrollTop = top;
      });
    }
  };

  const goToStep = (target: number) => {
    if (!state) return;
    state.step = clampNumber(target, 0, LAST_STEP);
    state.notice = "";
    resetScrollOnRender = true;
    render();
  };

  const moveStep = (delta: number) => {
    if (!state) return;
    const visibleSteps = getVisibleStepIndexes();
    const currentPos = visibleSteps.indexOf(state.step);
    const nextPos = clampNumber((currentPos < 0 ? 0 : currentPos) + delta, 0, visibleSteps.length - 1);
    goToStep(visibleSteps[nextPos]);
  };

  const applyWizard = () => {
    if (!state) return;
    if (state.moneyFeatId && state.moneyRolled === null) {
      rollMoney(false);
    }
    const normalPlan = getNormalFeatPlan();
    if (normalPlan.unaffordable.length) {
      const names = unaffordableFeatNames(normalPlan);
      state.step = STEP_INDEX.normalFeats;
      state.notice = `Não é possível criar a ficha ainda: sem marcos suficientes para ${names.map((name) => `"${name}"`).join(", ")}. Desmarque esses feitos, troque a forma de pagamento ou ajuste os marcos.`;
      resetScrollOnRender = true;
      render();
      return;
    }
    ensureEquipmentCrafts();
    const applied = prepareDraftForApply();
    if (!applied) return;
    // A ficha foi confirmada: fecha sem regravar o rascunho e só o remove
    // depois que o destino (token, ficha salva ou local) recebe a nova ficha.
    // Se a gravação falhar, o rascunho permanece para o usuário tentar de novo.
    const appliedDraftKey = activeDraftKey();
    close(false);
    let result: boolean | void | Promise<boolean | void>;
    try {
      result = options.onApply(applied);
    } catch (error) {
      console.error("[Cicatrizes] Falha ao aplicar a ficha do assistente:", error);
      return;
    }
    if (result && typeof (result as Promise<boolean | void>).then === "function") {
      void (result as Promise<boolean | void>).then(
        (ok) => {
          if (ok !== false) clearSavedDraft(appliedDraftKey);
        },
        () => {
          // mantém o rascunho salvo para nova tentativa
        }
      );
    } else if (result !== false) {
      clearSavedDraft(appliedDraftKey);
    }
  };

  const resetDraft = () => {
    if (!state) return;
    const confirmed =
      typeof window.confirm === "function"
        ? window.confirm("Apagar todas as escolhas deste rascunho e começar uma nova ficha do zero?")
        : true;
    if (!confirmed) return;
    state = buildFreshState();
    state.notice = "Rascunho apagado. Começando uma nova ficha do zero.";
    resetScrollOnRender = true;
    render();
  };

  const adjustAttribute = (key: AttributeKey, delta: number) => {
    if (!state) return;
    const draft = state.draft;
    const profile = getEffectiveRaceProfile(draft.race, draft.subrace);
    const min = profile.min[key];
    const max = profile.max[key];
    const budget = getAttributeBudgetFor(draft);
    const direction = Math.sign(delta);
    const steps = Math.abs(delta);
    for (let i = 0; i < steps; i += 1) {
      const current = draft.attributes[key] || min;
      const next = current + direction;
      if (next < min || next > max) break;
      const costDelta = getAttributePointsSpent(next, min) - getAttributePointsSpent(current, min);
      if (direction > 0 && getAttributeSpentFor(draft) + costDelta > budget) break;
      draft.attributes[key] = next;
    }
    state.notice = "";
    render();
  };

  const setAttributeValue = (key: AttributeKey, raw: number) => {
    if (!state) return;
    const draft = state.draft;
    const profile = getEffectiveRaceProfile(draft.race, draft.subrace);
    const min = profile.min[key];
    const max = profile.max[key];
    const current = draft.attributes[key] || min;
    let next = clampNumber(Math.round(Number.isFinite(raw) ? raw : min), min, max);
    if (next > current) {
      const budget = getAttributeBudgetFor(draft);
      const spentOthers = getAttributeSpentFor(draft) - getAttributePointsSpent(current, min);
      while (next > current && spentOthers + getAttributePointsSpent(next, min) > budget) next -= 1;
    }
    draft.attributes[key] = Math.max(min, next);
    state.notice = "";
    render();
  };

  const toggleArchFeat = (name: string) => {
    if (!state) return;
    const detail = getArchetypeDetail(state.draft.archetype);
    if (!detail.archetypeFeats.some((feat) => feat.name === name)) return;
    if (state.archFeatNames.includes(name)) {
      state.archFeatNames = state.archFeatNames.filter((item) => item !== name);
    } else if (state.archFeatNames.length < getArchFeatLimit()) {
      state.archFeatNames = [...state.archFeatNames, name];
    } else {
      state.notice = `Você já escolheu o máximo de ${getArchFeatLimit()} Feito(s) Inicial(is) de Arquétipo. Desmarque um para escolher outro.`;
    }
    render();
  };

  const toggleMoneyFeat = (id: string) => {
    if (!state || !MONEY_FEATS[id]) return;
    if (state.moneyFeatId === id) {
      state.moneyFeatId = "";
    } else {
      state.moneyFeatId = id;
    }
    state.moneyRolled = null;
    state.moneyRollDetail = "";
    state.notice = "";
    render();
  };

  const toggleOtherFeat = (id: string) => {
    if (!state) return;
    const feat = FEAT_CATALOG.find(
      (item) => item.id === id && item.category === "Iniciais" && !MONEY_FEAT_ID_SET.has(item.id)
    );
    if (!feat) return;
    if (state.otherFeatIds.includes(id)) {
      state.otherFeatIds = state.otherFeatIds.filter((item) => item !== id);
      if (id === "ft_init_mestre_arquetipos" && state.archFeatNames.length > getArchFeatLimit()) {
        state.archFeatNames = state.archFeatNames.slice(0, getArchFeatLimit());
      }
    } else if (getInitialFeatCount() < getInitialFeatLimit()) {
      state.otherFeatIds = [...state.otherFeatIds, id];
      if (id === "ft_init_mestre_arquetipos") {
        state.notice =
          "Mestre dos Arquétipos: você recebeu +1 Feito Inicial de Arquétipo — escolha-o na seção acima.";
      }
    } else {
      state.notice = `Você já escolheu ${getInitialFeatLimit()} Feitos Iniciais (incluindo o de Dinheiro). Desmarque um para escolher outro.`;
    }
    render();
  };

  const getMissingMarksForFeat = (featId: string, plan: NormalFeatSpendPlan): number => {
    const feat = FEAT_CATALOG.find((entry) => entry.id === featId);
    if (!feat) return 0;
    const parsed = parseFeatPrereq(feat);
    const choice = pickAffordableCostOption(parsed.costOptions, plan.remaining);
    return choice.ok ? 0 : choice.missing;
  };

  const toggleNormalFeat = (id: string) => {
    if (!state) return;
    const feat = FEAT_CATALOG.find(
      (entry) =>
        entry.id === id && (NORMAL_FEAT_CATEGORIES as readonly string[]).includes(entry.category)
    );
    if (!feat) return;
    if (state.normalFeatIds.includes(id)) {
      state.normalFeatIds = state.normalFeatIds.filter((item) => item !== id);
      delete state.normalFeatCostChoice[id];
      state.notice = "";
      render();
      return;
    }
    const currentPlan = getNormalFeatPlan();
    const nextPlan = computeNormalFeatSpend(
      [...state.normalFeatIds, id],
      state.draft.marcos,
      state.normalFeatCostChoice
    );
    if (nextPlan.unaffordable.includes(id)) {
      const missing = getMissingMarksForFeat(id, currentPlan);
      const parsed = parseFeatPrereq(feat);
      state.notice =
        missing > 0
          ? `Marcos insuficientes para "${feat.name}": ${parsed.costText}. Faltam ${missing} marco(s) — escolha outro feito ou ajuste os marcos no passo Marcos.`
          : `Marcos insuficientes para "${feat.name}" (${parsed.costText}).`;
      render();
      return;
    }
    state.normalFeatIds = [...state.normalFeatIds, id];
    const parsed = parseFeatPrereq(feat);
    const ownedKeys = getOwnedFeatKeys();
    const missingReqs = evaluateFeatHardPrereqs(parsed, ownedKeys, state.draft.attributes)
      .filter((requirement) => !requirement.ok)
      .map((requirement) => requirement.text);
    state.notice = missingReqs.length
      ? `"${feat.name}" escolhido, mas o pré-requisito ${missingReqs.map((text) => `"${text}"`).join(", ")} ainda não foi atendido. Você pode escolher o feito pré-requisito em seguida ou confirmar com o Mestre.`
      : "";
    render();
  };

  const setNormalFeatCostOption = (id: string, optionIndex: number) => {
    if (!state || !state.normalFeatIds.includes(id)) return;
    const feat = FEAT_CATALOG.find((entry) => entry.id === id);
    if (!feat) return;
    const parsed = parseFeatPrereq(feat);
    if (
      !Number.isInteger(optionIndex) ||
      optionIndex < 0 ||
      optionIndex >= parsed.costOptions.length
    ) {
      return;
    }
    const before = getNormalFeatPlan();
    const previous = state.normalFeatCostChoice[id];
    state.normalFeatCostChoice[id] = optionIndex;
    const after = computeNormalFeatSpend(
      state.normalFeatIds,
      state.draft.marcos,
      state.normalFeatCostChoice
    );
    const gotWorse = after.unaffordable.some((unpaidId) => !before.unaffordable.includes(unpaidId));
    if (gotWorse) {
      if (previous === undefined) delete state.normalFeatCostChoice[id];
      else state.normalFeatCostChoice[id] = previous;
      const costText = formatMarcoCost(parsed.costOptions[optionIndex]);
      state.notice = `Não há marcos suficientes para pagar "${feat.name}" com ${costText}. A forma de pagamento anterior foi mantida.`;
    } else {
      state.notice = "";
    }
    render();
  };

  const clearNormalFeats = () => {
    if (!state) return;
    state.normalFeatIds = [];
    state.normalFeatCostChoice = {};
    state.notice = "";
    render();
  };

  const setSkillPoints = (skillId: string, raw: number) => {
    if (!state) return;
    const skill = state.draft.skills.find((item) => item.id === skillId);
    if (!skill) return;
    const raceMin = getSkillRaceMinimum(skill, state.draft);
    const maxPoints = getPointsSpentForIncrease(raceMin, Math.max(0, 60 - raceMin));
    let next = clampNumber(Math.floor(Number.isFinite(raw) ? raw : 0), 0, maxPoints);
    const current = Math.max(0, skill.points || 0);
    if (next > current) {
      const others = getSkillSpent() - current;
      const remaining = getSkillBudget() - others;
      next = Math.min(next, Math.max(current, Math.floor(remaining)));
    }
    skill.points = next;
    state.notice = "";
    render();
  };

  const setCraftPoints = (craftId: string, raw: number) => {
    if (!state) return;
    const craft = state.draft.crafts.find((item) => item.id === craftId);
    if (!craft) return;
    const maxPoints = getPointsSpentForIncrease(0, 60);
    let next = clampNumber(Math.floor(Number.isFinite(raw) ? raw : 0), 0, maxPoints);
    const current = Math.max(0, craft.points || 0);
    if (next > current) {
      const others = getSkillSpent() - current;
      const remaining = getSkillBudget() - others;
      next = Math.min(next, Math.max(current, Math.floor(remaining)));
    }
    craft.points = next;
    state.notice = "";
    render();
  };

  const addShopItem = (id: string) => {
    if (!state) return;
    const item = findCatalogItemById(id);
    if (!item) return;
    const price = parsePriceInPo(item.price);
    if (!Number.isFinite(price)) {
      state.notice = "Este item não possui preço definido no catálogo.";
      render();
      return;
    }
    const remaining = getShopBudget() - getShopSpent();
    if (price > remaining + 0.001) {
      const display = Number.isInteger(price) ? String(price) : price.toFixed(2);
      const remainingDisplay = Math.max(0, Math.round((remaining + Number.EPSILON) * 100) / 100);
      state.notice = `Orçamento insuficiente: restam ${remainingDisplay} PO e o item custa ${display} PO.`;
      render();
      return;
    }
    state.shopCart[id] = (state.shopCart[id] || 0) + 1;
    state.notice = "";
    render();
  };

  const decrementShopItem = (id: string) => {
    if (!state) return;
    const next = (state.shopCart[id] || 0) - 1;
    if (next <= 0) delete state.shopCart[id];
    else state.shopCart[id] = next;
    state.notice = "";
    render();
  };

  const addFreeItem = () => {
    if (!state || !card) return;
    const nameInput = card.querySelector<HTMLInputElement>("#wizard-free-name");
    const qtyInput = card.querySelector<HTMLInputElement>("#wizard-free-qty");
    const notesInput = card.querySelector<HTMLInputElement>("#wizard-free-notes");
    const name = (nameInput?.value || "").trim();
    if (!name) {
      state.notice = "Informe o nome do item livre.";
      render();
      return;
    }
    const qty = clampNumber(Math.floor(parseInt(qtyInput?.value || "1", 10) || 1), 1, 99);
    state.freeItems.push({ id: uid("free"), name, qty, notes: (notesInput?.value || "").trim() });
    state.notice = "";
    render();
    window.setTimeout(() => card?.querySelector<HTMLInputElement>("#wizard-free-name")?.focus(), 0);
  };

  const handleCardClick = (event: Event) => {
    if (!state || !card) return;
    const target = (event.target as Element | null)?.closest<HTMLElement>("[data-action]");
    if (!target || !card.contains(target)) return;
    const action = target.dataset.action || "";
    const draft = state.draft;
    switch (action) {
      case "close":
        close();
        break;
      case "reset-draft":
        resetDraft();
        break;
      case "prev":
        moveStep(-1);
        break;
      case "next":
        moveStep(1);
        break;
      case "goto": {
        const stepIndex = parseInt(target.dataset.step || "", 10);
        if (Number.isFinite(stepIndex)) goToStep(stepIndex);
        break;
      }
      case "apply":
        applyWizard();
        break;
      case "attr-step": {
        const key = target.dataset.attr as AttributeKey;
        const delta = parseInt(target.dataset.delta || "0", 10);
        if (key) adjustAttribute(key, delta);
        break;
      }
      case "attr-reset": {
        const profile = getEffectiveRaceProfile(draft.race, draft.subrace);
        for (const { key } of ATTRIBUTE_META) draft.attributes[key] = profile.min[key];
        state.notice = "";
        render();
        break;
      }
      case "archetype-select": {
        const name = target.dataset.archetype;
        if (name) {
          setArchetype(name);
          render();
        }
        break;
      }
      case "money-feat":
        toggleMoneyFeat(target.dataset.id || "");
        break;
      case "money-roll":
        rollMoney(true);
        state.notice = "";
        render();
        break;
      case "archfeat-toggle":
        toggleArchFeat(target.dataset.name || "");
        break;
      case "feat-toggle":
        toggleOtherFeat(target.dataset.id || "");
        break;
      case "normal-feat-toggle":
      case "normal-feat-remove":
        toggleNormalFeat(target.dataset.id || "");
        break;
      case "normal-feat-cost":
        setNormalFeatCostOption(
          target.dataset.id || "",
          parseInt(target.dataset.optionIndex || "", 10)
        );
        break;
      case "normal-feat-clear":
        clearNormalFeats();
        break;
      case "marco-reset": {
        draft.marcos = buildArchetypeMarcos(draft.archetype);
        const plan = getNormalFeatPlan();
        state.notice = plan.unaffordable.length
          ? `Atenção: os Feitos Normais escolhidos (${unaffordableFeatNames(plan).join(", ")}) não cabem mais nestes marcos. Revise o passo Feitos Normais.`
          : "";
        render();
        break;
      }
      case "kit-select": {
        const kitId = target.dataset.kit || "";
        const detail = getArchetypeDetail(draft.archetype);
        const kit = detail.kits.find((entry) => entry.id === kitId);
        if (kit) {
          state.kitId = kit.id;
          state.variantId = kit.variants?.[0]?.id || "";
          state.notice = "";
          render();
        }
        break;
      }
      case "variant-select":
        state.variantId = target.dataset.variant || "";
        state.notice = "";
        render();
        break;
      case "shop-add":
        addShopItem(target.dataset.id || "");
        break;
      case "shop-sub":
        decrementShopItem(target.dataset.id || "");
        break;
      case "shop-remove":
        delete state.shopCart[target.dataset.id || ""];
        state.notice = "";
        render();
        break;
      case "free-add":
        addFreeItem();
        break;
      case "free-remove":
        state.freeItems = state.freeItems.filter((item) => item.id !== target.dataset.id);
        render();
        break;
      case "craft-add":
        draft.crafts.push({
          id: uid("cr_wiz_manual"),
          name: "",
          type: "Ofício",
          attr: "INT",
          points: 0,
          bonus: 0,
          notes: ""
        });
        render();
        window.setTimeout(() => {
          const inputs = card?.querySelectorAll<HTMLInputElement>('[data-field="craft-name"]');
          inputs?.[inputs.length - 1]?.focus();
        }, 0);
        break;
      case "craft-remove":
        draft.crafts = draft.crafts.filter((craft) => craft.id !== target.dataset.id);
        state.autoCrafts = state.autoCrafts.filter((link) => link.id !== target.dataset.id);
        render();
        break;
      default:
        break;
    }
  };

  const handleCardChange = (event: Event) => {
    if (!state) return;
    const el = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-field]") as
      | HTMLInputElement
      | HTMLSelectElement
      | null;
    if (!el) return;
    const field = el.dataset.field || "";
    const draft = state.draft;
    switch (field) {
      case "race":
        changeRace((el as HTMLSelectElement).value);
        render();
        break;
      case "subrace":
        changeRace(draft.race, (el as HTMLSelectElement).value || undefined);
        render();
        break;
      case "attr":
        setAttributeValue(el.dataset.attr as AttributeKey, parseInt((el as HTMLInputElement).value, 10));
        break;
      case "marco": {
        const key = el.dataset.marcoKey as MarcoKey;
        if (key && key in draft.marcos) {
          const value = parseInt((el as HTMLInputElement).value, 10);
          draft.marcos[key] = clampNumber(Number.isFinite(value) ? value : 0, 0, 20);
          const plan = getNormalFeatPlan();
          state.notice = plan.unaffordable.length
            ? `Atenção: os Feitos Normais escolhidos (${unaffordableFeatNames(plan).join(", ")}) não cabem mais nestes marcos. Revise o passo Feitos Normais.`
            : "";
          render();
        }
        break;
      }
      case "normal-feat-category":
        state.normalFeatCategory =
          (el as HTMLSelectElement).value || NORMAL_FEAT_CATEGORY_ALL;
        refreshNormalFeatList();
        break;
      case "slot-item":
      case "slot-choice": {
        const key = el.dataset.slotKey || "";
        if (key) {
          state.slotPicks[key] = (el as HTMLSelectElement).value;
          state.notice = "";
        }
        render();
        break;
      }
      case "shop-kind":
        state.shopKind = (el as HTMLSelectElement).value || "Todos";
        render();
        break;
      case "skill-points":
        setSkillPoints(el.dataset.skillId || "", parseInt((el as HTMLInputElement).value, 10));
        break;
      case "skill-category":
        state.skillCategory = (el as HTMLSelectElement).value || "Todas";
        refreshSkillList();
        break;
      case "craft-type":
      case "craft-attr": {
        const craft = draft.crafts.find((item) => item.id === el.dataset.craftId);
        if (craft) {
          if (field === "craft-type") {
            craft.type = (el as HTMLSelectElement).value as CraftSkillEntry["type"];
          } else {
            craft.attr = (el as HTMLSelectElement).value as CraftSkillEntry["attr"];
          }
        }
        render();
        break;
      }
      case "craft-points":
        setCraftPoints(el.dataset.craftId || "", parseInt((el as HTMLInputElement).value, 10));
        break;
      default:
        break;
    }
    // Alguns filtros só atualizam a lista na tela (sem render completo):
    // ainda assim o rascunho precisa refletir a escolha imediatamente.
    persistDraft();
  };

  const handleCardInput = (event: Event) => {
    if (!state) return;
    const el = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-field]") as
      | HTMLInputElement
      | HTMLTextAreaElement
      | null;
    if (!el) return;
    const field = el.dataset.field || "";
    const draft = state.draft;
    switch (field) {
      case "identity": {
        const key = el.dataset.key || "";
        const value = el.value;
        if (key === "name") draft.name = value;
        else if (key === "player") {
          if (options.canEditPlayer()) draft.player = value;
        } else if (key === "origin") draft.origin = value;
        else if (key === "deityOrPatron") draft.deityOrPatron = value;
        else if (key === "concept") draft.notes.concept = value;
        break;
      }
      case "feat-search":
        state.featSearch = el.value;
        refreshFeatList();
        break;
      case "normal-feat-search":
        state.normalFeatSearch = el.value;
        refreshNormalFeatList();
        break;
      case "shop-search":
        state.shopSearch = el.value;
        refreshShopList();
        break;
      case "skill-search":
        state.skillSearch = el.value;
        refreshSkillList();
        break;
      case "craft-name": {
        const craft = draft.crafts.find((item) => item.id === el.dataset.craftId);
        if (craft) craft.name = el.value;
        break;
      }
      default:
        break;
    }
    // Campos de texto (identidade, buscas e nomes de ofício) não chamam
    // render(): persiste direto para não perder o que foi digitado.
    persistDraft();
  };

  card?.addEventListener("click", handleCardClick);
  card?.addEventListener("change", handleCardChange);
  card?.addEventListener("input", handleCardInput);
  modal?.addEventListener("click", (event) => {
    if (event.target === modal) close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen()) close();
  });

  return { openNew, close };
}
