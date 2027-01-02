import OBR, { Item, ToolEvent, buildCurve, buildImage, buildLabel, buildShape, buildText } from "@owlbear-rodeo/sdk";
import { focusOwnTokenFromOwlbear } from "./focus-token";

type ItemBoundsLike = { width: number; height: number; center: { x: number; y: number } };
import { AUTO_LIFE_CONDITION_IDS, OFFICIAL_CONDITIONS, conditionImmobilizes, consolidateConditions, evaluateScarTrigger, getConditionEffects, normalizeAppliedConditions, TRAUMA_TREATMENT_DAYS, type AppliedCondition, type TraumaTreatment } from "./rules-engine";
import { normalizeMechanism, rollMechanismTest, type MechanismConfig, type MechanismAction } from "./mechanisms";
import {
  PRESSURE_PLATE_CONDITIONS,
  PRESSURE_PLATE_EFFECTS,
  normalizePressurePlate,
  pressurePlateEffectLabel,
  tokenTouchesPressurePlate,
  type PlateShapeLike,
  type PlateTokenLike,
  type PressurePlateConfig,
  type PressurePlateEffect
} from "./pressure-plates";
import { initTravelCalendar, readScopedRoomValue, readScopedRoomValueWithStamp, roomNeedsScopedMigration, writeScopedRoomValue } from "./travel-calendar";
import { initTravelRuler } from "./ruler";
import { resolvePrimaryCharacterToken, tokensAreAdjacent } from "./proximity";
import { initDiceTray } from "./dice-tray";
import { initCreationWizard } from "./creation-wizard";
import { initArcaneWizard } from "./arcane-wizard";
import { initMinionWizard, normalizeMinionEntry, getMaterialLabel } from "./minion-wizard";
import { CARAVAN_DATA_KEY, CARAVAN_KEY, normalizeCaravanData, type CaravanData } from "./caravan-data";
import { getUnlockedMagicGuides, renderMagicGuideDetails, type MagicGuideKind } from "./magic-guides";
import { buildPrintableSheetHtml } from "./print-sheet";
import {
  buildInitiativeGroups,
  buildInitiativeView,
  canMoveTokenDuringCombat,
  canPlayerPassTurn,
  currentGroupIds,
  describeInitiativeTurn,
  nextTurnState,
  tokenIdsToLockOutsideTurn,
  type InitiativeMember
} from "./initiative";
import {
  areaTemplateKindLabel,
  areaTemplateLabel,
  evaluateAreaTemplate,
  templateOutlineWorld,
  type AreaTemplateKind,
  type AreaTemplateResult,
  type AreaTemplateSpec,
  type GridMetric
} from "./area-templates";
import {
  advanceCraftingProject,
  arcaneMagicFromProject,
  CRAFTING_PROJECT_KINDS,
  craftingProjectKindLabel,
  createCraftingProject,
  estimateDisassembly,
  suggestedDaysRequired,
  suggestedMaterialsCost
} from "./crafting";
import { HistoryRegistry } from "./history";
import {
  buildLiveSheetMessage,
  isLiveSheetMessage,
  isNewerLiveMessage,
  liveBackendEventsUrl,
  liveBackendPublishUrl,
  shouldIgnoreLiveMessage
} from "./live-sync";
import {
  ALL_EVENT_COUNT,
  ALL_HAZARD_COUNT,
  BIOMES,
  DIFFICULTY_TIERS,
  EVENT_CATEGORIES,
  EVENT_CATEGORY_LABEL,
  EVENT_TONE_LABEL,
  HAZARD_CATEGORIES,
  HAZARD_CATEGORY_LABEL,
  generateEncounter,
  generateEvent,
  generateEventSequence,
  generateHazard,
  type BiomeId,
  type DifficultyTier,
  type EncounterResult,
  type EventCategory,
  type EventResult,
  type GenerateEncounterInput,
  type HazardCategory,
  type HazardResult
} from "./gm-generators";
import {
  CatalogItem,
  FEAT_CATALOG,
  FEAT_CATEGORIES,
  FeatCategory,
  ITEM_CATALOG,
  ItemKind,
  POWER_CATALOG,
  WEAPON_TRAITS_LIST
} from "./catalogs";
import {
  ATTRIBUTE_META,
  ARCHETYPES_LIST,
  AttributeKey,
  CicatrizesCharacter,
  CombatActionEntry,
  CraftingProject,
  CraftingProjectKind,
  CraftSkillEntry,
  ItemEntry,
  MagicEntry,
  MinionActionEntry,
  MinionEntry,
  PactPatronEntry,
  PactPatronType,
  RACES_LIST,
  RollLogEntry,
  SheetAuditEntry,
  calculateDerivedStats,
  computeEquippedBonuses,
  createBlankCharacter,
  createDefaultSkills,
  enforceRaceMinimums,
  getEquippedShield,
  evaluateD100,
  formatSigned,
  getAttributeBonus,
  getAttributePointsSpent,
  getCraftBaseValue,
  getCraftTotal,
  getPointsSpentForIncrease,
  getEffectiveRaceProfile,
  getRaceDefinition,
  getSkillRaceMinimum,
  getSkillTotal,
  parseAndRollDice
} from "./character";
import {
  GENERAL_WEAPON_ABILITY_OPTIONS,
  WEAPON_CONFIGURATIONS,
  getWeaponAttackBase,
  getWeaponConfiguration,
  WEAPON_TRAIT_EFFECTS
} from "./weapon-rules";

const EXT_ID = "com.rosaalvesfabricio.cicatrizes";
const TOKEN_META_KEY = `${EXT_ID}/sheet`;
const ROOM_LOG_KEY = `${EXT_ID}/roll-log`;
const ROOM_AUDIT_KEY = `${EXT_ID}/sheet-audit-log`;
const ROOM_HP_BAR_SETTINGS_KEY = `${EXT_ID}/hp-bar-settings`;
const HP_BAR_META_KEY = `${EXT_ID}/hp-bar`;
const DEATH_MARKER_META_KEY = `${EXT_ID}/death-marker`;
const HP_BAR_REFRESH_CHANNEL = `${EXT_ID}/hp-bar-refresh`;
const PRESSURE_PLATE_META_KEY = `${EXT_ID}/pressure-plate`;
const PLATE_EVENT_CHANNEL = `${EXT_ID}/plate-event`;
const COMBAT_META_KEY = `${EXT_ID}/combat`;
const ROOM_COMBAT_TURN_KEY = `${EXT_ID}/combat-turn-state`;
const TOKEN_CONDITIONS_KEY = `${EXT_ID}/conditions`;
const TOKEN_SCAR_STATE_KEY = `${EXT_ID}/scar-trigger-state`;
const PROP_MECHANISM_KEY = `${EXT_ID}/mechanism`;
const CHEST_META_KEY = `${EXT_ID}/chest`;
const CHEST_DATA_KEY = `${EXT_ID}/chest-data`;
const TOKEN_TRAUMA_TREATMENTS_KEY = `${EXT_ID}/trauma-treatments`;
const TOKEN_GROUP_KEY = `${EXT_ID}/in-group`;
const ROOM_SAVED_GROUPS_KEY = `${EXT_ID}/saved-groups`;
const ROOM_PRIMARY_SHEETS_KEY = `${EXT_ID}/primary-player-sheets`;
const ROOM_BACKEND_URL_KEY = `${EXT_ID}/backup-backend-url`;
const GROUP_MEMBER_ID_KEY = `${EXT_ID}/saved-group-member-id`;
const EDIT_ACCESS_KEY = `${EXT_ID}/edit-access-player-ids`;
const CONDITION_LABEL_META_KEY = `${EXT_ID}/condition-label`;
const BROADCAST_CHANNEL = `${EXT_ID}/roll-event`;
const SHEET_SELECT_CHANNEL = `${EXT_ID}/select-sheet`;
const SHEET_SYNC_CHANNEL = `${EXT_ID}/saved-sheet-sync`;
const TRADE_CHANNEL = `${EXT_ID}/item-trade`;
const CARAVAN_TRANSFER_CHANNEL = `${EXT_ID}/caravan-transfer`;
const SHEET_LIVE_CHANNEL = `${EXT_ID}/sheet-live-edit`;
const SHIELD_REACTION_CHANNEL = `${EXT_ID}/shield-reaction-request`;
const PLAYER_META_KEY = `${EXT_ID}/player`;
const STORAGE_LOCAL_SHEET = "cicatrizes_local_sheet_v093";
const STORAGE_LOCAL_SHEET_LEGACY = "cicatrizes_local_sheet_v092";
const STORAGE_LOCAL_AUDIT = "cicatrizes_local_audit_v093";
const STORAGE_LOCAL_AUDIT_LEGACY = "cicatrizes_local_audit_v092";
const STORAGE_BACKEND_URL = "cicatrizes_discord_backend_url";
const STORAGE_DISCORD_WEBHOOK = "cicatrizes_discord_webhook_url";
const STORAGE_DISCORD_QUEUE = "cicatrizes_discord_pending_rolls_v1";
const STORAGE_BESTIARY_UPLOAD_KEY = "cicatrizes_bestiary_upload_key";
const STORAGE_PENDING_BACKUPS = "cicatrizes_pending_group_backups_v1";
const DISCORD_RELAY_LOCK_KEY = `${EXT_ID}/discord-relay-lock`;
const EXTENSION_INSTANCE_ID = `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
const STORAGE_THEME = "cicatrizes_sheet_theme";
const STORAGE_COMPACT_MODE = "cicatrizes_sheet_compact_mode";
const SHEET_THEMES = ["ember", "forest", "steel", "parchment", "blood", "abyss", "violet", "ashen"] as const;
const SYSTEM_THEME = "system";
const DEFAULT_TAB_ORDER: TabId[] = ["combate", "feitos", "base", "magia", "milagres", "pactos", "itens", "encarnado", "origem", "grupo", "mesa"];
const ONBOARDING_DONE_KEY = "cicatrizes_onboarding_done_v1";

// Popovers e janelas auxiliares (ficha do token, Mesa, Meus Personagens,
// mecanismos, bestiário) reutilizam esta mesma página. Elas podem ler a sala
// pelo SDK, mas NÃO devem registrar ferramentas nem menus de contexto: esses
// registros pertencem à página raiz da extensão (a Action), que continua viva
// quando um popover fecha. Se uma janela auxiliar sobrescrever esses registros,
// ao ser fechada (inclusive por clique fora) os botões da extensão no Owlbear
// ficam apontando para um iframe destruído e param de responder aos cliques.
const PAGE_QUERY = new URLSearchParams(window.location.search);
// A janela principal aberta pelo botão da extensão no topo (ou pelo atalho)
// usa o mesmo popover grande da ficha do token. Ela é uma janela auxiliar para
// não duplicar ferramentas/menus da página raiz, mas mantém o papel de janela
// principal para atalhos, foco inicial e abertura de popovers.
const IS_MAIN_SHEET_POPOVER = PAGE_QUERY.get("mainSheet") === "1";
const IS_AUXILIARY_WINDOW = PAGE_QUERY.has("tokenId")
  || PAGE_QUERY.has("windowId")
  || PAGE_QUERY.has("propId")
  || PAGE_QUERY.has("tab")
  || PAGE_QUERY.get("compactLeft") === "1"
  || PAGE_QUERY.get("hpEditor") === "1"
  || PAGE_QUERY.get("attackEditor") === "1"
  || PAGE_QUERY.get("mechanism") === "1"
  || PAGE_QUERY.has("shapeId")
  || IS_MAIN_SHEET_POPOVER;
const IS_ROOT_ACTION_WINDOW = !IS_AUXILIARY_WINDOW && !PAGE_QUERY.get("popoverId");
const IS_MAIN_SHEET_WINDOW = IS_MAIN_SHEET_POPOVER || IS_ROOT_ACTION_WINDOW;
const MAIN_SHEET_POPOVER_ID = `${EXT_ID}/main-sheet-popover`;
const IS_ATTACK_EDITOR_WINDOW = PAGE_QUERY.get("attackEditor") === "1";
const IS_HP_EDITOR_WINDOW = PAGE_QUERY.get("hpEditor") === "1";
const IS_MECHANISM_WINDOW = PAGE_QUERY.get("mechanism") === "1" || PAGE_QUERY.has("shapeId");

/**
 * v0.23.14: o metadata da sala do Owlbear tem limite de 16 kB. Chaves grandes
 * (grupos salvos, histórico, rotas etc.) são gravadas no metadata da cena com
 * ponteiro na sala; a leitura sempre escolhe a cópia mais recente.
 */
let scopedStampCounter = 0;
function nextScopedStamp(): number {
  scopedStampCounter = Math.max(Date.now(), scopedStampCounter + 1);
  return scopedStampCounter;
}
async function persistSharedValue(key: string, value: unknown): Promise<void> {
  await writeScopedRoomValue(key, value, nextScopedStamp());
}
async function readSharedValue(key: string, roomMetadata?: Record<string, unknown>): Promise<any> {
  return readScopedRoomValue(key, roomMetadata);
}
function scheduleSharedStateRefresh(): void {
  if (!obrReady) return;
  if (sharedRefreshTimer !== null) return;
  sharedRefreshTimer = window.setTimeout(() => {
    sharedRefreshTimer = null;
    void refreshSharedRoomState();
  }, 60);
}
async function refreshSharedRoomState(): Promise<void> {
  if (!obrReady) return;
  if (sharedRefreshRunning) { sharedRefreshPending = true; return; }
  sharedRefreshRunning = true;
  try {
    const meta = await OBR.room.getMetadata().catch(() => ({} as Record<string, unknown>));
    // Combate: estado autoritativo pode estar na cena (fallback do limite de 16 kB).
    await loadCombatTurnState(meta as Record<string, unknown>);
    const incomingBackendUrl = meta[ROOM_BACKEND_URL_KEY];
    if (typeof incomingBackendUrl === "string" && /^https:\/\//i.test(incomingBackendUrl)) localStorage.setItem(STORAGE_BACKEND_URL, incomingBackendUrl.replace(/\/$/, ""));
    const incomingPrimary = await readSharedValue(ROOM_PRIMARY_SHEETS_KEY, meta);
    if (incomingPrimary && typeof incomingPrimary === "object" && !Array.isArray(incomingPrimary)) {
      const next = incomingPrimary as Record<string, string>;
      if (JSON.stringify(next) !== JSON.stringify(primarySheetAssignments)) {
        primarySheetAssignments = next;
        if (playerRole === "GM" && currentTab === "mestre") renderTabContent();
      }
    }
    const incomingLog = await readSharedValue(ROOM_LOG_KEY, meta);
    if (Array.isArray(incomingLog) && JSON.stringify(incomingLog) !== JSON.stringify(rollLog)) {
      rollLog = incomingLog as RollLogEntry[];
      updateLogBadge();
      if (currentTab === "mesa" && document.getElementById("tab-content")) renderTabContent();
    }
    const incomingAudit = await readSharedValue(ROOM_AUDIT_KEY, meta);
    if (Array.isArray(incomingAudit) && JSON.stringify(incomingAudit) !== JSON.stringify(auditLog)) {
      auditLog = incomingAudit as SheetAuditEntry[];
      saveLocalAudit(auditLog);
      if (currentTab === "mestre") renderTabContent();
    }
    const incomingSavedGroups = await readSharedValue(ROOM_SAVED_GROUPS_KEY, meta);
    if (Array.isArray(incomingSavedGroups) && JSON.stringify(incomingSavedGroups) !== JSON.stringify(savedGroupRosters)) {
      savedGroupRosters = incomingSavedGroups as SavedGroupRoster[];
      void syncSavedGroupMembersToCurrentScene();
      if (!savedGroupRosters.some(group => group.id === selectedSavedGroupId)) selectedSavedGroupId = savedGroupRosters[0]?.id || "";
      if (playerRole !== "GM" && (currentTab === "grupo" || currentTab === "meus-personagens" || editingSavedGroupMember)) {
        const visibleGroups = savedGroupRosters.filter(group => group.members.some(member =>
          canAccessCharacterSheet(member.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined, member.createdUserId, Array.isArray(member.metadata[EDIT_ACCESS_KEY]) ? member.metadata[EDIT_ACCESS_KEY] as string[] : [])
        ));
        if (!visibleGroups.some(group => group.id === selectedSavedGroupId)) selectedSavedGroupId = visibleGroups[0]?.id || "";
        renderAll();
      } else if (currentTab === "grupo" || currentTab === "meus-personagens") renderTabContent();
    }
    const hpBarSettings = await readSharedValue(ROOM_HP_BAR_SETTINGS_KEY, meta) as { hideForPlayers?: boolean } | undefined;
    const nextHideHpBars = hpBarSettings?.hideForPlayers === true;
    if (nextHideHpBars !== hideHpBarsForPlayers) {
      hideHpBarsForPlayers = nextHideHpBars;
      void syncAllHpBars();
      if (currentTab === "mesa") renderTabContent();
    }
  } finally {
    sharedRefreshRunning = false;
    if (sharedRefreshPending) {
      sharedRefreshPending = false;
      scheduleSharedStateRefresh();
    }
  }
}

type TabId =
  | "base"
  | "combate"
  | "feitos"
  | "magia"
  | "milagres"
  | "pactos"
  | "encarnado"
  | "itens"
  | "origem"
  | "grupo"
  | "meus-personagens"
  | "mesa"
  | "mestre"
  | "bestiary"
  | "iniciativa";

let currentTab: TabId = "base";
let renderedDetailsTab: TabId | null = null;
let character: CicatrizesCharacter = loadLocalSheet();
let activeTokenId: string | null = null;
let sceneTokens: Array<{ id: string; name: string; hasSheet: boolean; inBattle: boolean; inGroup: boolean; ownerId?: string; editAccessIds?: string[]; sheet?: CicatrizesCharacter; conditions?: CombatCondition[]; treatments?: TraumaTreatment[] }> = [];
let sceneProps: Item[] = [];
type CombatCondition = AppliedCondition;
type CombatTurnState = { active: boolean; round: number; groupIndex: number; groups: string[][]; updatedAt: number };
type SavedGroupRoster = { id: string; name: string; createdAt: number; updatedAt: number; members: Item[] };
let savedGroupRosters: SavedGroupRoster[] = [];
let roomPlayers: Array<{ id: string; name: string }> = [];
let primarySheetAssignments: Record<string,string> = {};
let selectedSavedGroupId = "";
type EditingSavedGroupMember = { groupId: string; memberId: string; displayName: string; returnTab: "grupo" | "meus-personagens" };
let editingSavedGroupMember: EditingSavedGroupMember | null = null;
let savedGroupBackupTimer: number | null = null;
let pendingSavedGroupBackup: { sheet: CicatrizesCharacter; editing: EditingSavedGroupMember } | null = null;
let arcaneWizard: ReturnType<typeof initArcaneWizard> | null = null;
let minionWizard: ReturnType<typeof initMinionWizard> | null = null;
let pactSection: "patronos" | "sem-patrono" | "usurpacao" = "patronos";
let pendingBackupFlushRunning = false;
let pendingBackupRetryTimer: number | null = null;
type PendingGroupBackup = { memberId: string; groupId: string; sheet: CicatrizesCharacter; playerName: string; updatedAt: number; attempts?: number };
let combatTurnState: CombatTurnState = { active: false, round: 1, groupIndex: 0, groups: [], updatedAt: 0 };
let combatTurnStateLoaded = false;
let sharedRefreshTimer: number | null = null;
let sharedRefreshRunning = false;
let sharedRefreshPending = false;
const lastKnownTokenPositions = new Map<string, { x: number; y: number }>();
const movementRollbackIds = new Set<string>();
const CONDITION_PRESETS = OFFICIAL_CONDITIONS.map(condition => ({ name: condition.name, emoji: condition.emoji, id: condition.id }));
let rollLog: RollLogEntry[] = [];
let auditLog: SheetAuditEntry[] = loadLocalAudit();
let obrReady = false;
let playerRole: "GM" | "PLAYER" = "PLAYER";
let playerName = "Jogador";
let playerId = "";
let hideHpBarsForPlayers = false;
let lastSceneCharacterSignature = "";
const pendingSheetTokenIds = new Set<string>();
// IDs recentes evitam que a rolagem do próprio Mestre seja enviada duas vezes ao Discord.
const discordForwardedRollIds = new Set<string>();
type PlateOverlapState = { overlapped: boolean; triggered: boolean };
const PLATE_SHAPE_TYPES = new Set(["SHAPE", "CURVE", "PATH", "LINE"]);
let pressurePlateShapes: Item[] = [];
let pressurePlateTargets: Item[] = [];
let pressurePlateSceneSignature = "";
let pressurePlateTargetSignature = "";
let pressurePlatePrimed = false;
let lastSharedSceneItems: Item[] = [];
let pressurePlateQueue: Promise<void> = Promise.resolve();
let pressurePlateRenderTimer: number | null = null;
const pressurePlateConfigs = new Map<string, PressurePlateConfig>();
const plateOverlapState = new Map<string, PlateOverlapState>();
const lastPlateTokenPositions = new Map<string, { x: number; y: number }>();
// v0.23.17: arraste proprio de tokens sob a ferramenta Selecionar enquanto
// existirem placas ativas. O arraste nativo do Owlbear nao expoe a posicao
// intermediaria do token (so o commit ao soltar), entao o modo abaixo assume
// os arrastes da camada CHARACTER (os demais itens continuam no arraste nativo)
// e verifica as placas a cada quadro, interrompendo o gesto no primeiro toque.
const SELECT_TOOL_ID = "rodeo.owlbear.tool/select";
const PRESSURE_PLATE_DRAG_MODE_ID = `${EXT_ID}/pressure-plate-drag`;
const PRESSURE_PLATE_DEFAULT_DRAG_FILTER = [
  { key: "layer", operator: "!=" as const, value: "CHARACTER" }
];
type PressurePlateGridSnap = { sensitivity: number; toCorners: boolean; toCenter: boolean };
type PressurePlateDragEntry = {
  id: string;
  item: Item;
  pose: PlateTokenLike;
  start: { x: number; y: number };
  current: { x: number; y: number };
  snap: PressurePlateGridSnap;
};
type PressurePlateDragInteraction = {
  update: (fn: (draft: any) => void) => any;
  stop: () => void;
};
type PressurePlateDragState = {
  pointerStart: { x: number; y: number };
  pointer: { x: number; y: number };
  entries: Map<string, PressurePlateDragEntry>;
  order: string[];
  interaction: PressurePlateDragInteraction | null;
  ready: boolean;
  stopped: boolean;
  endRequested: boolean;
  tickRunning: boolean;
  tickDirty: boolean;
  localOverlap: Map<string, PlateOverlapState>;
  plates: Array<{ id: string; shape: PlateShapeLike }>;
};
let pressurePlateDragModeStarted = false;
let pressurePlateDragModeRegistered = false;
let pressurePlateDragModeActive = false;
let pressurePlateDragWanted = false;
let pressurePlateDragActivating = false;
let pressurePlateDragPrevMode: string | null = null;
let pressurePlateDragSelection: string[] = [];
let pressurePlateDragState: PressurePlateDragState | null = null;
type PressurePlateMarqueeState = {
  pointerStart: { x: number; y: number };
  rectId: string | null;
};
let pressurePlateMarqueeState: PressurePlateMarqueeState | null = null;
const PRESSURE_PLATE_MARQUEE_THRESHOLD_SQ = 16;
const PRESSURE_PLATE_MOVABLE_LAYERS = new Set(["CHARACTER", "MOUNT", "PROP"]);
const PRESSURE_PLATE_RESTORE_MODE_CANDIDATES = [`${SELECT_TOOL_ID}/default`];
// Filtros e estados de listas abertas
let skillSearchQuery = "";
let skillCategoryFilter = "Todas";
let featCategoryFilter: "Todas" | FeatCategory = "Todas";
let featCatalogQuery = "";
let selectedCatalogFeatId = FEAT_CATALOG[0]?.id || "";
let combatCatalogQuery = "";
let combatCatalogFilter = "Todas";
let selectedCombatCatalogId = "";

let itemPickerOpen = false;
let itemPickerTypeFilter: "Todos" | ItemKind = "Todos";
let itemCatalogQuery = "";
let selectedItemCatalogId = "";
const collapsedItemIds = new Set<string>();

type TradeCoinKey = "po" | "pl" | "pp" | "pc";
type TradeDraft = { kind: "item"; itemId: string } | { kind: "money" };
let tradeDraft: TradeDraft | null = null;
let partyRoster: Array<{ id: string; name: string; role: string; kind: "PLAYER" | "CARAVAN" }> = [];
type EnemyPreset = {
  id: string; name: string; classification: string; defense: number; hp: number;
  move: string; rd: number; size: string; calamity: string;
  attributes: Record<AttributeKey, number>; skills: Record<string, number>;
  crafts?: Array<[string, number]>; passives: Array<[string, string]>;
  actions: Array<[string, string]>; reactions?: Array<[string, string]>;
  creatureType?: string; category?: string; description?: string; portraitImage?: string; imageSearchUrl?: string; lore?: string; originLore?: string; behaviorLore?: string; ecology?: { dailyLife?: string; diet?: string; reproduction?: string; social?: string; territory?: string; signs?: string };
};
const ENEMY_PRESET_OPTIONS = [
  ["lobo","Lobo"],["lobo-alfa","Lobo Alfa"],["urso","Urso"],["leao","Leão"],
  ["wyvern","Wyvern"],["draco","Draco"],["esqueleto","Esqueleto"],
  ["zumbi-apodrecido","Zumbi Apodrecido"],["esqueleto-soldado","Esqueleto Soldado"],
  ["flor-parasita","Flor Parasita"],["mandibula-errante","Mandíbula Errante"],
  ["incendiario-primevo","Incendiário Primevo"],["guardiao-verdejante","Guardião Verdejante"],
  ["brilhalume","Brilhalume"],["cavaleiro-das-flores","Cavaleiro das Flores"],
  ["devorador-de-carne","Devorador de Carne"],["horror-do-abismo","Horror do Abismo"],
  ["tita-abissal","Titã Abissal"]
] as const;
let dynamicBestiaryOptions: Array<[string, string]> = [];
let bestiaryCatalogLoaded = false;
let bestiaryCatalogLoading = false;
let gmLastEncounter: EncounterResult | null = null;
let gmEncounterBiome: BiomeId | "aleatorio" = "aleatorio";
let gmEncounterDifficulty: DifficultyTier | "sorteio" = "sorteio";
let gmLastHazard: HazardResult | null = null;
let gpHazardEnv: BiomeId | "qualquer" = "qualquer";
let gmHazardCategory: HazardCategory | "todos" = "todos";
let gmEventEnv: BiomeId | "qualquer" = "qualquer";
let gmEventCategory: EventCategory | "todos" = "todos";
let gmEventHistory: EventResult[] = [];
type EnemyCatalogDocument = { schemaVersion: number; source?: string; portraitImage?: string; imageSearchUrl?: string; enemy: EnemyPreset; character?: CicatrizesCharacter; savedAt?: string };
type BestiaryOption = { id: string; name: string; creatureType: string; category: string; calamity: string };
let staticBestiaryEntries: EnemyCatalogDocument[] = [];
const MANUAL_ENEMY_METADATA: Record<string, { creatureType: string; category: string; calamity: string }> = {
  lobo:{creatureType:"Falna",category:"Besta",calamity:"Menor"},"lobo-alfa":{creatureType:"Falna",category:"Besta",calamity:"Menor"},urso:{creatureType:"Falna",category:"Besta",calamity:"Maior"},leao:{creatureType:"Falna",category:"Besta",calamity:"Menor"},
  wyvern:{creatureType:"Dracos",category:"Draco",calamity:"Maior"},draco:{creatureType:"Dracos",category:"Draco",calamity:"Maior"},esqueleto:{creatureType:"Vagante",category:"Vagante",calamity:"Menor"},"zumbi-apodrecido":{creatureType:"Vagante",category:"Vagante",calamity:"Menor"},"esqueleto-soldado":{creatureType:"Vagante",category:"Vagante",calamity:"Menor"},
  "flor-parasita":{creatureType:"Flora",category:"Flora",calamity:"Menor"},"mandibula-errante":{creatureType:"Flora",category:"Flora",calamity:"Maior"},"incendiario-primevo":{creatureType:"Encarnado",category:"Encarnado",calamity:"Avançada"},"guardiao-verdejante":{creatureType:"Encarnado",category:"Encarnado",calamity:"Avançada"},
  brilhalume:{creatureType:"Feérico",category:"Feérico",calamity:"Menor"},"cavaleiro-das-flores":{creatureType:"Feérico",category:"Feérico",calamity:"Maior"},"devorador-de-carne":{creatureType:"Monstruosidade",category:"Monstruosidade",calamity:"Maior"},"horror-do-abismo":{creatureType:"Monstruosidade",category:"Monstruosidade",calamity:"Superior"},"tita-abissal":{creatureType:"Objeto",category:"Construto",calamity:"Desgraça"}
};

let magicCatalogQuery = "";
let selectedMagicCatalogId = "";
let magicCatalogGroup = "Todos";
let miracleCatalogQuery = "";
let selectedMiracleCatalogId = "";
let miracleCatalogGroup = "Todos";
let pactCatalogQuery = "";
let selectedPactCatalogId = "";
const pactCatalogState = new Map<string, { query: string; group: string; selectedId: string }>();
let incarnateCatalogQuery = "";
let selectedIncarnateCatalogId = "";
// Divindades, princípios e Graças transcritos do Manual dos Mercenários — Cicatrizes v0.9.
const FAITH_DEITIES = [{"id":"tefra","name":"Téfra","domains":"Destruição, fogo, cinzas, queimadas","prohibitions":["Nunca apagar uma fogueira ou fonte de fogo.","Nunca poupar algo que deva ser consumido pelo fogo natural.","Nunca usar sua fé para preservar o que já foi condenado à ruína.","Nunca temer cicatrizes causadas por fogo."],"vows":["Aceitar a destruição como parte inevitável do mundo.","Queimar o que estiver marcado para o fim.","Levar as cinzas dos seus feitos como lembrança.","Provar coragem diante do fogo."],"taboo":"Salvar de propósito algo que foi oferecido a Téfra em sacrifício ritual.","graceName":"Marca da Queimada","graceEffect":"O fogo faz parte de você; qualquer chama não mágica causa metade do dano, arredondado para cima."},{"id":"leben","name":"Lében","domains":"Vida, bondade, humanidade, proteção","prohibitions":["Nunca negar socorro a um inocente ferido.","Nunca profanar um corpo sepultado em paz.","Nunca usar um milagre para tortura gratuita.","Nunca abandonar alguém indefeso à morte certa se puder agir."],"vows":["Proteger os inocentes.","Oferecer cuidado aos necessitados.","Honrar a vida sempre que possível.","Levar esperança onde houver desespero."],"taboo":"Matar deliberadamente um inocente rendido.","graceName":"Bênção da Ascensão","graceEffect":"Ao curar uma criatura, ela recebe +10 no próximo teste de perícia por 1 minuto."},{"id":"margor","name":"Margor","domains":"Noite, espelhos, introspecção, conhecimento","prohibitions":["Nunca destruir um espelho.","Nunca ridicularizar quem busca conhecimento.","Nunca recusar abrigo a um órfão sob seu teto.","Nunca mentir diante de espelhos ou em ambientes abertos durante a noite."],"vows":["Buscar autoconhecimento constante.","Preservar saberes raros e memórias valiosas.","Ajudar excluídos e marginalizados.","Revelar verdades ocultas."],"taboo":"Agir contra viajantes noturnos, ferir crianças ou destruir conhecimento.","graceName":"Reflexo da Noite","graceEffect":"Durante as noites, em um ambiente aberto, você recebe +10 em testes de perícia."},{"id":"tonitru","name":"Tonitru","domains":"Tempestades, caos, destruição, poder","prohibitions":["Nunca fugir de um desafio de força claramente aceito.","Nunca fugir de um inimigo mais fraco ou ferido.","Nunca erguer um templo pequeno ou covarde em seu nome.","Nunca implorar misericórdia diante de um inimigo mais forte."],"vows":["Buscar força acima do comum.","Enfrentar inimigos poderosos.","Honrar a tormenta e o caos do mundo.","Demonstrar poder sem moderação."],"taboo":"Oferecer riqueza material em vez de sangue, caça ou prova de força a Tonitru.","graceName":"Fúria da Tormenta","graceEffect":"Uma vez por combate, seu próximo ataque ou milagre ofensivo recebe +1d8 de dano."},{"id":"ftino","name":"Ftinó","domains":"Pragas, pestilência, insetos, decadência","prohibitions":["Nunca matar uma praga sagrada de Ftinó sem motivo ritual.","Nunca purificar um local tomado por sua bênção sem confronto direto.","Nunca demonstrar nojo diante de pragas.","Nunca prometer longevidade a quem já foi tocado pela pestilência."],"vows":["Espalhar a decadência onde ela for merecida.","Alimentar enxames e criaturas rastejantes.","Aceitar o apodrecimento como parte da ordem do mundo.","Levar doença aos arrogantes e intocáveis."],"taboo":"Queimar ou destruir um enxame sem motivo ritualístico.","graceName":"Beijo da Pestilência","graceEffect":"Oferecendo sua carne aos insetos, você pode usá-los como olhos e ouvidos a até 100 metros, em troca de metade dos seus pontos de vida; isso deixa sua aparência e odor pútridos."},{"id":"thirio","name":"Thirío","domains":"Feras, selvas, natureza selvagem, proteção","prohibitions":["Nunca matar uma fera que não irá comer.","Nunca ferir um animal sagrado de Thirío.","Nunca incendiar uma mata viva sem motivo extremo.","Nunca negar alimento a uma criatura sob sua proteção."],"vows":["Proteger as selvas e suas criaturas.","Conviver em harmonia com as feras.","Punir caçadores cruéis e destruidores.","Defender o ciclo natural da floresta."],"taboo":"Caçar por prazer ou lucro uma criatura marcada como protegida por Thirío.","graceName":"Chamado do Ermo","graceEffect":"Você sente instintivamente se uma criatura é protegida por Thirío e nunca é tratado imediatamente como inimigo por animais da floresta."},{"id":"jiidha","name":"Jiidha","domains":"Rios, mares, oceanos, bestas aquáticas","prohibitions":["Nunca poluir deliberadamente um rio ou fonte de água.","Nunca mentir durante um pacto firmado sobre ou próximo a água corrente.","Nunca atacar uma embarcação consagrada a Jiidha sem provocação.","Nunca negar tributo às águas antes de travessia."],"vows":["Respeitar mares, rios e correntes.","Proteger pescadores, navegadores e embarcações sob sua guarda.","Cumprir promessas feitas diante da água.","Honrar as criaturas sagradas do fundo."],"taboo":"Derramar veneno ou algo similar em água corrente.","graceName":"Pulso das Marés","graceEffect":"Você pode manter a respiração debaixo d'água por até 10 minutos sem recuperar o fôlego e recebe +10 em testes de perícia feitos em água que chegue ao menos à cintura."},{"id":"santo_jorge","name":"Santo Jorge","domains":"Guerreiros, inocentes, coragem","prohibitions":["Nunca atacar um inocente indefeso.","Nunca recusar um duelo justo contra um opressor.","Nunca abandonar um aliado em batalha por covardia.","Nunca usar sua força para humilhar os mais fracos."],"vows":["Defender os inocentes.","Enfrentar monstros e tiranos.","Honrar coragem, justiça e lealdade.","Proteger os seus até o fim."],"taboo":"Fugir deliberadamente e por medo de uma batalha em que jurou proteger alguém.","graceName":"Investida do Matador de Dragões","graceEffect":"Uma vez por combate, recebe +30 de acerto e +1d4 de dano no próximo ataque contra uma criatura que feriu você ou um aliado nesta cena."},{"id":"velmara","name":"Velmara","domains":"Guerra, batalhas, sobrevivência, misericórdia no conflito","prohibitions":["Nunca matar por prazer.","Nunca prolongar um conflito apenas por orgulho.","Nunca atacar quem se rendeu de forma sincera.","Nunca glorificar massacres."],"vows":["Sobreviver para encerrar conflitos.","Proteger companheiros em combate.","Honrar os mortos da guerra.","Buscar vitória sem crueldade desnecessária."],"taboo":"Executar deliberadamente um rendido sob juramento de trégua.","graceName":"Misericórdia da Grande Viúva","graceEffect":"Uma vez por cena, ao sofrer dano que o reduziria a 0 PV, você permanece com 1 PV, desde que você ou seus aliados não tenham iniciado o combate."},{"id":"gaefa","name":"Gæfa","domains":"Sorte, azar, risco, destino","prohibitions":["Nunca recusar uma aposta justa.","Nunca fingir controle absoluto sobre o destino.","Nunca trapacear em um jogo consagrado a Gæfa.","Nunca desprezar sinais claros de sorte ou azar."],"vows":["Aceitar o risco como parte da vida.","Colocar-se à prova diante do acaso.","Honrar promessas feitas em jogos ou desafios.","Reconhecer a mão do destino em grandes viradas."],"taboo":"Trapacear deliberadamente em um ritual ou aposta feita em nome de Gæfa.","graceName":"Virada do Destino","graceEffect":"Uma vez por cena, após falhar em um teste de perícia, você pode repeti-lo, mas recebe desvantagem no próximo teste."},{"id":"sanguis","name":"Sanguis","domains":"Sangue, memória, posse, continuidade","prohibitions":["Nunca desperdiçar sangue.","Nunca abandonar um receptáculo sagrado.","Nunca permitir que um vínculo de sangue seja quebrado por traição.","Nunca tratar o próprio corpo como algo descartável."],"vows":["Proteger a continuidade do culto.","Preservar memórias herdadas.","Alimentar o legado de seus predecessores.","Resistir à extinção por todos os meios possíveis."],"taboo":"Derramar deliberadamente o próprio sangue ou o de um seguidor consagrado fora de rituais.","graceName":"Memória Hemática","graceEffect":"Oferecendo um sacrifício do próprio sangue (1d4 PV máximos), uma vez por dia, quando estiver ferido e sangrando, role 1d4+1 e recupere essa quantidade de PV."},{"id":"sata","name":"Satã","domains":"Pecado, corrupção, tentação, malícia","prohibitions":["Nunca recusar uma tentação claramente vantajosa sem ponderar o preço.","Nunca expor abertamente um segredo que possa ser usado para o mal.","Nunca realizar ajudas sem um preço.","Nunca quebrar uma promessa."],"vows":["Semear dúvida onde houver certeza.","Corromper aquilo que se mostra fraco.","Alimentar o desejo, o medo e a ambição.","Colher vantagens de promessas e pactos."],"taboo":"Perdoar gratuitamente um inimigo, sem lhe causar mal indireto.","graceName":"Sussurro da Ruína","graceEffect":"+10 em qualquer teste de Enganação e Persuasão, além de +10 em Carisma."},{"id":"frieden","name":"Frieden","domains":"Paz, silêncio, trégua, fim do conflito","prohibitions":["Nunca iniciar um conflito por crueldade ou prazer pessoal.","Nunca abandonar uma guerra ou batalha que possa terminar em paz duradoura.","Nunca permitir que a violência ocorra deliberadamente, mesmo que precise usá-la para chegar à paz.","Nunca tratar a paz como algo que possa ser mantida pela fraqueza."],"vows":["Buscar o fim do conflito pela vitória.","Proteger tréguas e cessar-fogos até que sejam usados para encerrar a guerra.","Silenciar a violência com autoridade e firmeza.","Eliminar a discórdia que ameaça a ordem."],"taboo":"Romper deliberadamente uma trégua.","graceName":"Última Voz","graceEffect":"Uma vez por dia, force um inimigo a fazer um teste de Carisma com -10; em caso de falha, ele recebe -20 em ataques durante 1 minuto."},{"id":"magimus","name":"Magimus","domains":"Magia arcana, conhecimento, torres, leis da magia","prohibitions":["Nunca banalizar o conhecimento arcano.","Nunca quebrar uma lei mágica sem compreender suas consequências.","Nunca recusar estudo em favor da ignorância.","Nunca usar magia para humilhar o próprio ofício."],"vows":["Buscar conhecimento acima de tudo.","Expandir os limites da magia sem destruí-la.","Honrar as torres, os mestres e os métodos arcanos.","Provar valor por meio de estudo e disciplina."],"taboo":"Destruir deliberadamente um grande repositório arcano ou torre sagrada.","graceName":"Lei das Sete Torres","graceEffect":"Uma vez por cena, você pode repetir um teste de magia ou conhecimento com +10."},{"id":"nyrasia","name":"Nyrasia","domains":"Sonhar, memória dos mortos, névoa, remorso","prohibitions":["Nunca profanar o descanso dos mortos sem motivo ritual.","Nunca apagar memórias de uma perda importante.","Nunca zombar do luto alheio.","Nunca romper o silêncio de um local consagrado ao Sonhar sem necessidade."],"vows":["Guardar as lembranças dos que se foram.","Proteger o direito ao luto e à memória.","Escutar os sussurros do Sonhar.","Dar voz ao que foi esquecido."],"taboo":"Rasgar ou queimar um registro funerário sagrado.","graceName":"Bruma da Reminiscência","graceEffect":"Uma vez por dia, obtenha uma lembrança útil sobre um morto, lugar ou tragédia relacionada ao ambiente, como se escutasse um sussurro do Sonhar; só pode compartilhar essa informação com outros seguidores de Nyrasia."},{"id":"vyrneth","name":"Vyrneth","domains":"Cicatrizes, resistência, memória da dor, sobrevivência","prohibitions":["Nunca esconder uma cicatriz importante sem motivo ritual.","Nunca desprezar a dor de quem sobreviveu.","Nunca ser curado por magia.","Nunca apagar marcas de guerra ou sofrimento sem consentimento."],"vows":["Honrar as marcas do corpo e da alma.","Resistir ao que tenta quebrar você.","Preservar memórias de dor e superação.","Transformar feridas em prova de força."],"taboo":"Remover ou curar deliberadamente uma cicatriz sagrada ou marcada por juramento.","graceName":"Marca Imortal","graceEffect":"Receba +5 PV máximos."}] as const;

const SACRED_MIRACLE_FEATS = [
  { id: "ft_sagrado_centelha_graca", name: "Centelha da Graça", prereq: "1 Marco Sagrado", effect: "1 vez por dia, com uma ação padrão, toque uma criatura adjacente. Ela recupera 1 PV ou, se estiver morrendo, estabiliza imediatamente. Este efeito é um milagre por si só; pode ser usado mesmo sem outros milagres, desde que tenha pelo menos 60 de Fé." },
  { id: "ft_sagrado_vigilia_rebanho", name: "Vigília do Rebanho", prereq: "1 Marco Sagrado", effect: "1 vez por dia, quando um aliado próximo falhar em teste contra medo, culpa, pânico ou desespero, interceda com palavras sagradas. Ele repete o teste com +5. Este efeito é um milagre por si só." },
  { id: "ft_sagrado_verbo_censura", name: "Verbo de Censura", prereq: "1 Marco Sagrado", effect: "1 vez por dia, como ação rápida, aponte para uma criatura a até 6 m e condene-a em nome da sua fé. Até o fim do turno, seu próximo ataque contra ela recebe +5 no teste e +2 de dano. Este efeito é um milagre por si só." },
  { id: "ft_sagrado_uncao_belica", name: "Unção Bélica", prereq: "2 Marcos Sagrados", effect: "1 vez por dia, como ação rápida, imbua uma arma que tocar com poder sagrado. Por 5 turnos, ela causa +2 de dano. Este efeito é um milagre por si só." },
  { id: "ft_sagrado_passo_peregrino", name: "Passo do Peregrino", prereq: "2 Marcos Sagrados", effect: "1 vez por dia, com uma ação padrão, escolha um aliado a até 4,5 m. Pelos próximos 5 turnos, o próximo teste dele recebe vantagem. Este efeito é um milagre por si só." },
  { id: "ft_sagrado_muralha_devocao", name: "Muralha de Devoção", prereq: "4 Marcos Sagrados", effect: "1 vez por dia, com uma ação padrão, conceda a uma criatura adjacente RD 2 por 5 turnos. Este efeito é um milagre por si só." }
] as const;




let saveTimer: number | null = null;
type GithubSaveState = "unknown" | "dirty" | "saving" | "saved" | "error";
let githubSaveState: GithubSaveState = "unknown";
let githubSavedFingerprint = "";
let githubSavedMemberId = "";
let githubStatusCheckKey = "";
function getCharacterFingerprint(): string {
  const value = JSON.stringify(character);
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
  return (hash >>> 0).toString(16);
}
async function refreshGithubSaveStatus() {
  const memberId = editingSavedGroupMember?.memberId || activeTokenId || "";
  if (!memberId || character.characterType !== "PLAYER") {
    setGithubSaveState("unknown", "Selecione uma ficha de jogador para consultar o GitHub.");
    return;
  }
  const fingerprint = getCharacterFingerprint();
  const checkKey = memberId + ":" + fingerprint;
  if (githubStatusCheckKey === checkKey) return;
  const backendUrl = (localStorage.getItem(STORAGE_BACKEND_URL) || "").trim().replace(/\/$/, "");
  if (!backendUrl) { setGithubSaveState("unknown", "Configure o backend para consultar o status no GitHub."); return; }
  githubStatusCheckKey = checkKey;
  try {
    const response = await fetch(backendUrl + "/api/sheet-backup/" + encodeURIComponent(memberId));
    const result = await response.json().catch(() => ({})) as { ok?: boolean; saved?: boolean; fingerprint?: string; savedAt?: string; error?: string };
    if (!response.ok || !result.ok) throw new Error(result.error || "Não foi possível consultar o backup.");
    if ((editingSavedGroupMember?.memberId || activeTokenId || "") !== memberId || getCharacterFingerprint() !== fingerprint) return;
    if (result.saved && result.fingerprint === fingerprint) {
      githubSavedFingerprint = fingerprint;
      githubSavedMemberId = memberId;
      setGithubSaveState("saved", result.savedAt ? "Último backup: " + new Date(result.savedAt).toLocaleString("pt-BR") : "Backup encontrado no GitHub.");
    } else {
      githubSavedMemberId = result.saved ? memberId : "";
      setGithubSaveState("dirty", result.saved ? "Existe um backup anterior, mas a ficha atual tem alterações." : "Esta ficha ainda não possui backup no GitHub.");
    }
  } catch (error) {
    githubStatusCheckKey = "";
    setGithubSaveState("unknown", error instanceof Error ? error.message : "Não foi possível verificar o GitHub.");
  }
}
function setGithubSaveState(state: GithubSaveState, detail = "") {
  const currentMemberId = editingSavedGroupMember?.memberId || activeTokenId || "";
  if (state === "saved" && githubSavedMemberId !== currentMemberId) state = "unknown";
  else if (state === "saved" && githubSavedFingerprint !== getCharacterFingerprint()) state = "dirty";
  githubSaveState = state;
  const indicator = document.getElementById("github-save-status");
  const detailEl = document.getElementById("github-save-status-detail");
  const button = document.getElementById("btn-save-github") as HTMLButtonElement | null;
  const labels: Record<GithubSaveState, string> = {
    unknown: "GitHub: não verificado", dirty: "GitHub: alterações pendentes",
    saving: "GitHub: salvando…", saved: "GitHub: salvo", error: "GitHub: falha ao salvar"
  };
  const detailText = detail || labels[state];
  if (indicator) {
    indicator.textContent = labels[state];
    indicator.dataset.state = state;
    indicator.title = (detail ? detail + " · " : "") + "Clique para abrir as configurações de integração e backup no GitHub";
  }
  if (detailEl) {
    detailEl.textContent = detailText;
    detailEl.dataset.state = state;
  }
  if (button) {
    button.disabled = state === "saving" || character.characterType !== "PLAYER";
    button.textContent = state === "saving" ? "Salvando…" : "↑ Salvar no GitHub";
    button.title = character.characterType !== "PLAYER" ? "O backup individual no GitHub está disponível para fichas de jogadores." : "Gravar uma cópia desta ficha no GitHub";
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const hpEditorParams = new URLSearchParams(window.location.search);
  if (hpEditorParams.get("hpEditor") === "1") {
    initHpEditor(hpEditorParams.get("tokenId"));
    return;
  }
  if (hpEditorParams.get("attackEditor") === "1") {
    initAttackEditor(hpEditorParams.get("tokenId"));
    return;
  }
  if (hpEditorParams.get("mechanism") === "1" || hpEditorParams.has("shapeId")) {
    initMechanismEditor(hpEditorParams.get("shapeId"));
    return;
  }

  // O tamanho inicial do iframe pode ser menor que o tamanho final do popover.
  // Reavalia o modo responsivo sempre que o Owlbear redimensionar a janela.
  const compactLeftMode = PAGE_QUERY.get("compactLeft") === "1";
  if (compactLeftMode) document.body.classList.add("compact-left-mode");
  // Marcadores locais (mesma origem da extensão) usados pela página de fundo
  // para saber qual janela está aberta e alternar entre ficha principal e
  // ficha compacta à esquerda mesmo quando o foco do teclado está no mapa.
  const mainSheetWindow = IS_MAIN_SHEET_WINDOW;
  if (compactLeftMode) {
    try { localStorage.setItem(COMPACT_LEFT_STATE_KEY, "1"); } catch { /* armazenamento indisponível */ }
    window.addEventListener("pagehide", () => {
      try { localStorage.removeItem(COMPACT_LEFT_STATE_KEY); } catch { /* armazenamento indisponível */ }
    });
  } else if (mainSheetWindow) {
    try { localStorage.setItem(MAIN_SHEET_STATE_KEY, "1"); } catch { /* armazenamento indisponível */ }
    window.addEventListener("pagehide", () => {
      try { localStorage.removeItem(MAIN_SHEET_STATE_KEY); } catch { /* armazenamento indisponível */ }
    });
  }
  const syncResponsiveMode = () => {
    document.body.classList.toggle(
      "force-mobile",
      compactLeftMode || window.matchMedia("(max-width: 768px)").matches
    );
  };
  syncResponsiveMode();
  window.addEventListener("resize", syncResponsiveMode, { passive: true });

  const requestedTab = new URLSearchParams(window.location.search).get("tab");
  if (requestedTab === "bestiary") document.body.classList.add("bestiary-window-mode");
  if (requestedTab === "iniciativa") document.body.classList.add("initiative-window-mode");
  if (requestedTab === "mesa" || requestedTab === "mestre" || requestedTab === "grupo" || requestedTab === "meus-personagens" || requestedTab === "bestiary" || requestedTab === "iniciativa") {
    currentTab = requestedTab;
    document.body.classList.toggle("group-window-mode", requestedTab === "grupo" && !compactLeftMode);
    document.querySelectorAll<HTMLButtonElement>(".tab-btn").forEach((button) => {
      button.classList.toggle("active", button.dataset.tab === requestedTab);
    });
  }

  bindTopbarEvents();
  bindThemeSelector();
  initTableTools();
  initHelpAndDialogs();
  initKeyboardShortcuts();
  document.addEventListener("click", (event) => {
    const trigger = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-empty-focus]");
    if (!trigger) return;
    const target = document.getElementById(trigger.dataset.emptyFocus || "") as HTMLElement | null;
    if (!target) return;
    target.scrollIntoView({ block: "center", behavior: "smooth" });
    target.focus();
  });
  resetHistoryBaseline();
  renderAll();
  initOwlbearSDK();
  initTravelCalendar({ registerContextMenus: !IS_AUXILIARY_WINDOW });
  initTravelRuler({ register: !IS_AUXILIARY_WINDOW });
  initAreaTemplateTool();
});

/* =========================================================
   FERRAMENTAS DE MESA: BANDEJA DE DADOS, ASSISTENTE DE CRIAÇÃO
   (ACIONADO PELO BOTÃO "+ NOVA FICHA"), MODO COMPACTO E
   PRÉVIA DE IMPRESSÃO/PDF
========================================================= */
function initTableTools() {
  // Bandeja de dados: rolagens livres entram no mesmo fluxo de histórico,
  // transmissão e Discord usado pelas demais rolagens da ficha.
  initDiceTray({
    onRoll: (result) => triggerRoll({
      label: "Bandeja de Dados",
      formula: result.formula,
      rolls: result.rolls,
      total: result.total
    })
  });

  const createFreshDraft = (): CicatrizesCharacter => {
    const draft = createBlankCharacter();
    if (activeTokenId) {
      const token = sceneTokens.find(item => item.id === activeTokenId);
      if (token) draft.name = token.name;
    }
    if (playerName && playerName !== "Jogador") draft.player = playerName;
    return draft;
  };

  const resetToBlankSheet = () => {
    character = createBlankCharacter();
    if (activeTokenId) {
      const token = sceneTokens.find(item => item.id === activeTokenId);
      if (token) character.name = token.name;
    }
    renderAll();
    scheduleSave();
    recordAudit("ADD", "Ficha", "Ficha atual limpa e reiniciada em branco após confirmação");
    showSimpleToast("Nova Ficha Criada", "A ficha foi limpa e reiniciada com os valores mínimos.");
  };

  // Assistente de criação: trabalha em um rascunho novo e só substitui a
  // ficha atual quando o usuário conclui em "Criar Ficha" na revisão.
  const wizard = initCreationWizard({
    canEditPlayer: () => !obrReady || playerRole === "GM",
    createNewDraft: createFreshDraft,
    onApply: (draft) => {
      character = draft;
      renderAll();
      scheduleSave();
      recordAudit("ADD", "Assistente de Criação", "Nova ficha criada e preenchida pelo assistente de criação");
      showSimpleToast("Ficha criada", "As escolhas do assistente foram aplicadas à nova ficha.");
    }
  });

  arcaneWizard = initArcaneWizard({
    getInfo: () => {
      const arcano = character.skills.find((skill) => skill.name === "Arcano");
      const stats = calculateDerivedStats(character);
      return {
        arcaneSkillTotal: arcano ? getSkillTotal(arcano, character) : 1,
        formulasUsed: character.magics.filter((magic) => magic.type === "Arcana").length,
        formulasMax: stats.formulasMax,
        edu: Number(character.attributes.EDU || 0),
        sigilsCurrent: Number(character.sigilsCurrent || 0),
        sigilsMax: Number(character.sigilsMax || 0)
      };
    },
    onCreate: (magic) => {
      character.magics.push(magic);
      renderTabContent();
      scheduleSave();
      recordAudit("ADD", "Magia Arcana", `Fórmula "${magic.name}" criada no assistente de fórmula`);
      showSimpleToast("Fórmula criada", `${magic.name} foi adicionada ao grimório.`);
    }
  });

  minionWizard = initMinionWizard({
    getInfo: () => {
      const arcano = character.skills.find((skill) => skill.name === "Arcano");
      return {
        arcaneSkillTotal: arcano ? getSkillTotal(arcano, character) : 1,
        casterAttributes: { ...character.attributes },
        arcaneMagics: character.magics
          .filter((magic) => magic.type === "Arcana")
          .map((magic) => ({ id: magic.id, name: magic.name || "Fórmula sem nome" }))
      };
    },
    onCreate: (minion) => {
      character.minions ||= [];
      const index = character.minions.findIndex((entry) => entry.id === minion.id);
      if (index >= 0) character.minions[index] = minion;
      else character.minions.push(minion);
      renderTabContent();
      scheduleSave();
      recordAudit(index >= 0 ? "MODIFY" : "ADD", "Minions & Invocações", `${index >= 0 ? "Atualizada" : "Criada"} a criação "${minion.name}" (CCD ${minion.ccd} · ${minion.bandLabel})`);
      showSimpleToast(index >= 0 ? "Criação atualizada" : "Criação adicionada", `${minion.name} — CCD ${minion.ccd} (${minion.bandLabel}).`);
    }
  });

  // Modal "+ Nova Ficha": pergunta se o usuário quer usar o assistente de
  // criação ou começar com uma ficha em branco.
  const newSheetModal = document.getElementById("new-sheet-modal");
  const closeNewSheetModal = () => newSheetModal?.classList.add("hidden");
  document.getElementById("btn-new-sheet-wizard")?.addEventListener("click", () => {
    closeNewSheetModal();
    wizard.openNew();
  });
  document.getElementById("btn-new-sheet-blank")?.addEventListener("click", () => {
    closeNewSheetModal();
    resetToBlankSheet();
  });
  document.getElementById("btn-new-sheet-cancel")?.addEventListener("click", closeNewSheetModal);
  document.getElementById("btn-close-new-sheet")?.addEventListener("click", closeNewSheetModal);
  newSheetModal?.addEventListener("click", event => {
    if (event.target === newSheetModal) closeNewSheetModal();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && newSheetModal && !newSheetModal.classList.contains("hidden")) {
      closeNewSheetModal();
    }
  });

  // Modo compacto: reduz espaçamentos e oculta textos de apoio para caber mais
  // conteúdo em popovers pequenos. A preferência fica salva neste navegador.
  const compactButton = document.getElementById("btn-compact-mode");
  const applyCompactMode = (enabled: boolean) => {
    document.body.classList.toggle("compact-mode", enabled);
    compactButton?.setAttribute("aria-pressed", String(enabled));
    try { localStorage.setItem(STORAGE_COMPACT_MODE, enabled ? "1" : "0"); } catch { /* armazenamento indisponível */ }
  };
  let compactEnabled = false;
  try { compactEnabled = localStorage.getItem(STORAGE_COMPACT_MODE) === "1"; } catch { compactEnabled = false; }
  document.body.classList.toggle("compact-mode", compactEnabled);
  compactButton?.setAttribute("aria-pressed", String(compactEnabled));
  compactButton?.addEventListener("click", () => {
    compactEnabled = !document.body.classList.contains("compact-mode");
    applyCompactMode(compactEnabled);
  });

  // Ficha compacta fixa no lado esquerdo (atalho: Shift+Espaço), com o layout da versão mobile.
  const compactLeftButton = document.getElementById("btn-compact-left");
  compactLeftButton?.setAttribute("aria-pressed", String(document.body.classList.contains("compact-left-mode")));
  compactLeftButton?.addEventListener("click", () => void toggleCompactLeftSheet());
  document.getElementById("btn-compact-left-exit")?.addEventListener("click", () => void toggleCompactLeftSheet());

  // Prévia de impressão / PDF: monta o documento A4 em um iframe isolado.
  const printModal = document.getElementById("print-preview-modal");
  const printFrame = document.getElementById("print-preview-frame") as HTMLIFrameElement | null;
  document.getElementById("btn-print-sheet")?.addEventListener("click", () => {
    if (!printModal || !printFrame) return;
    printFrame.srcdoc = buildPrintableSheetHtml(character);
    printModal.classList.remove("hidden");
  });
  document.getElementById("btn-print-preview-confirm")?.addEventListener("click", () => {
    try {
      printFrame?.contentWindow?.focus();
      printFrame?.contentWindow?.print();
    } catch (error) {
      console.warn("[Cicatrizes] Não foi possível abrir a impressão:", error);
      showSimpleToast("Impressão indisponível", "Use o botão dentro da prévia ou pressione Ctrl+P.");
    }
  });
  const closePrintPreview = () => printModal?.classList.add("hidden");
  document.getElementById("btn-close-print-preview")?.addEventListener("click", closePrintPreview);
  printModal?.addEventListener("click", event => { if (event.target === printModal) closePrintPreview(); });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && printModal && !printModal.classList.contains("hidden")) closePrintPreview();
  });
}


const HP_EDITOR_POPOVER_ID = `${EXT_ID}/hp-editor-popover`;
const MECHANISM_POPOVER_ID = `${EXT_ID}/mechanism-popover`;

function initHpEditor(tokenId: string | null) {
  const app = document.getElementById("app");
  if (!app || !tokenId || !OBR.isAvailable) {
    if (app) app.innerHTML = '<div class="hp-editor-error">Token não identificado.</div>';
    return;
  }
  document.body.classList.add("hp-editor-mode");
  app.innerHTML = `
    <section class="hp-editor-card">
      <header class="hp-editor-header">
        <span class="hp-editor-emblem">✚</span>
        <strong>AJUSTAR HP</strong>
        <button type="button" id="hp-editor-close" aria-label="Fechar">×</button>
      </header>
      <div class="hp-editor-fields">
        <label>HEALTH<input id="hp-editor-current" type="number" step="1" /></label>
        <label>MAX HEALTH<input id="hp-editor-max" type="number" min="1" step="1" /></label>
      </div>
      <button type="button" id="hp-editor-save">SALVAR VIDA</button>
      <p id="hp-editor-status" aria-live="polite"></p>
    </section>`;
  OBR.onReady(async () => {
    try {
      // O popover é uma página independente: autentica novamente o participante
      // e nunca confia apenas no fato de o menu de contexto ter sido aberto.
      playerRole = await OBR.player.getRole();
      playerName = await OBR.player.getName();
      playerId = await OBR.player.getId();
      const items = await OBR.scene.items.getItems([tokenId]);
      const token = items[0];
      const raw = token?.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
      if (!token || !raw) throw new Error("A ficha deste token não foi encontrada.");
      if (!canAccessCharacterSheet(raw, token.createdUserId, Array.isArray(token.metadata[EDIT_ACCESS_KEY]) ? token.metadata[EDIT_ACCESS_KEY] as string[] : [])) throw new Error("Acesso negado: você só pode editar o HP do seu próprio personagem. NPCs e personagens de outros jogadores são exclusivos do Mestre.");
      const sheet = hydrateCharacter(raw);
      const maxHp = Math.max(1, calculateDerivedStats(sheet).hpMax);
      const currentInput = document.getElementById("hp-editor-current") as HTMLInputElement;
      const maxInput = document.getElementById("hp-editor-max") as HTMLInputElement;
      currentInput.value = String(sheet.hpCurrent);
      maxInput.value = String(maxHp);
      document.getElementById("hp-editor-close")?.addEventListener("click", () => {
        void OBR.popover.close(HP_EDITOR_POPOVER_ID);
      });
      document.getElementById("hp-editor-save")?.addEventListener("click", async () => {
        const current = Number(currentInput.value);
        const maximum = Math.floor(Number(maxInput.value));
        const status = document.getElementById("hp-editor-status");
        if (!Number.isFinite(current) || !Number.isFinite(maximum) || maximum < 1) {
          if (status) status.textContent = "Informe valores válidos para a vida atual e máxima.";
          return;
        }
        try {
          // Revalida a propriedade no instante do salvamento para impedir que
          // uma janela antiga seja usada após troca de dono/permissão do token.
          const latestItems = await OBR.scene.items.getItems([tokenId]);
          const latestToken = latestItems[0];
          const latestRaw = latestToken?.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
          if (!latestToken || !latestRaw || !canAccessCharacterSheet(latestRaw, latestToken.createdUserId, Array.isArray(latestToken.metadata[EDIT_ACCESS_KEY]) ? latestToken.metadata[EDIT_ACCESS_KEY] as string[] : [])) {
            throw new Error("Permissão negada. Somente o dono do personagem ou o Mestre pode alterar este HP.");
          }
          await OBR.scene.items.updateItems([tokenId], drafts => {
            for (const draft of drafts) {
              const draftRaw = draft.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
              if (!draftRaw || !canAccessCharacterSheet(draftRaw, draft.createdUserId, Array.isArray(draft.metadata[EDIT_ACCESS_KEY]) ? draft.metadata[EDIT_ACCESS_KEY] as string[] : [])) throw new Error("Permissão negada para alterar este token.");
              const latest = hydrateCharacter(draftRaw);
              const base = calculateDerivedStats({ ...latest, hpBonus: 0 }).hpMax;
              latest.hpBonus = maximum - base;
              latest.hpCurrent = current;
              draft.metadata[TOKEN_META_KEY] = JSON.parse(JSON.stringify(latest));
            }
          });
          await syncAutomaticLifeConditions(tokenId);
          if (status) status.textContent = `Vida salva: ${current} / ${maximum} PV`;
        } catch (error) {
          if (status) status.textContent = error instanceof Error ? error.message : "Não foi possível salvar o HP deste token.";
        }
      });
    } catch (error) {
      const status = document.getElementById("hp-editor-status");
      if (status) status.textContent = error instanceof Error ? error.message : "Erro ao carregar HP.";
    }
  });
}


function initMechanismEditor(shapeId: string | null) {
  const app = document.getElementById("app");
  if (!app || !shapeId || !OBR.isAvailable) {
    if (app) app.innerHTML = '<div class="hp-editor-error">Forma desenhada não identificada.</div>';
    return;
  }
  document.body.classList.add("hp-editor-mode");
  app.innerHTML = `<section class="hp-editor-card mechanism-editor-card">
    <header class="hp-editor-header"><span class="hp-editor-emblem">⚙</span><strong>MECANISMO</strong><button type="button" id="mechanism-editor-close" aria-label="Fechar">✕</button></header>
    <div id="mechanism-editor-content" class="mechanism-editor-content"><p>Carregando...</p></div>
    <p id="mechanism-editor-status" aria-live="polite"></p>
  </section>`;
  OBR.onReady(async () => {
    obrReady = true;
    const content = document.getElementById("mechanism-editor-content");
    const status = document.getElementById("mechanism-editor-status");
    const setStatus = (message: string) => { if (status) status.textContent = message; };
    const reloadItems = async (): Promise<Item | null> => {
      const items = await OBR.scene.items.getItems();
      const shape = items.find(item => item.id === shapeId && isPlateShapeItem(item)) || null;
      pressurePlateShapes = shape ? [shape] : [];
      pressurePlateTargets = items.filter(isPressurePlateTargetItem);
      if (shape) {
        const parsed = normalizePressurePlate(shape.metadata[PRESSURE_PLATE_META_KEY]);
        if (parsed) pressurePlateConfigs.set(shape.id, parsed);
        else pressurePlateConfigs.delete(shape.id);
      }
      return shape;
    };
    try {
      playerRole = await OBR.player.getRole();
      playerName = await OBR.player.getName();
      playerId = await OBR.player.getId();
      document.getElementById("mechanism-editor-close")?.addEventListener("click", () => void OBR.popover.close(MECHANISM_POPOVER_ID));
      OBR.action.onOpenChange((isOpen) => {
        if (isOpen) return;
        void OBR.popover.close(MECHANISM_POPOVER_ID).catch(() => {});
      });
      if (playerRole !== "GM") throw new Error("Apenas o Mestre pode configurar mecanismos e placas de pressão.");
      const shape = await reloadItems();
      if (!shape) throw new Error("A forma desenhada não foi encontrada na cena. Feche esta janela e clique novamente na forma.");
      const render = () => {
        const currentShape = pressurePlateShapes.find(item => item.id === shapeId) || null;
        if (!currentShape || !content) return;
        content.innerHTML = renderPressurePlateForm(currentShape);
        bind();
      };
      const bind = () => {
        if (!content) return;
        content.querySelectorAll<HTMLInputElement | HTMLSelectElement>("[data-plate-field]").forEach(control => {
          control.addEventListener("change", async () => {
            const plateId = control.dataset.plateId || "";
            const field = control.dataset.plateField || "";
            const current = pressurePlateConfigs.get(plateId);
            if (!current) return;
            const next: PressurePlateConfig = { ...current, updatedAt: Math.max(Date.now(), current.updatedAt + 1) };
            if (field === "name") {
              next.name = String((control as HTMLInputElement).value || "").trim().slice(0, 100) || "Placa de pressão";
            } else if (field === "effect") {
              next.effect = (PRESSURE_PLATE_EFFECTS.includes(control.value as PressurePlateEffect) ? control.value : "none") as PressurePlateEffect;
            } else if (field === "damageFormula") {
              next.damageFormula = String((control as HTMLInputElement).value || "").trim().slice(0, 120) || "1d6";
            } else if (field === "ignoreRD") {
              next.ignoreRD = (control as HTMLInputElement).checked;
            } else if (field === "restrainCondition") {
              next.restrainCondition = control.value === "restrito" ? "restrito" : "agarrado";
            } else if (field === "restrainTurns") {
              next.restrainTurns = Math.max(0, Math.min(99, Math.floor(Number((control as HTMLInputElement).value) || 0)));
            } else if (field === "targets") {
              next.targetItemIds = Array.from((control as HTMLSelectElement).selectedOptions)
                .map(option => option.value)
                .filter(value => Boolean(value));
            } else if (field === "reusable") {
              next.reusable = (control as HTMLInputElement).checked;
            } else if (field === "active") {
              next.active = (control as HTMLInputElement).checked;
            }
            const normalized = normalizePressurePlate(next);
            if (!normalized) return;
            try {
              await persistPressurePlateConfig(plateId, normalized);
              setStatus("Alteração salva na forma.");
              if (field === "effect" || field === "name") render();
            } catch (error) {
              console.error("[Cicatrizes] Falha ao salvar configuração da placa:", error);
              setStatus("Não foi possível gravar a configuração na forma desenhada.");
            }
          });
        });
        content.querySelectorAll<HTMLButtonElement>("[data-plate-create]").forEach(button => button.addEventListener("click", async () => {
          const plateId = button.dataset.plateCreate || shapeId;
          const currentShape = pressurePlateShapes.find(item => item.id === plateId);
          if (!currentShape) return;
          const now = Date.now();
          const config = normalizePressurePlate({
            schemaVersion: 1,
            id: `plate_${now}_${Math.random().toString(36).slice(2, 7)}`,
            name: `Placa — ${pressurePlateShapeLabel(currentShape)}`,
            shapeId: plateId,
            effect: "damage",
            damageFormula: "1d6",
            ignoreRD: false,
            restrainCondition: "agarrado",
            restrainTurns: 0,
            targetItemIds: [],
            reusable: true,
            active: true,
            uses: 0,
            lastTriggeredAt: 0,
            createdAt: now,
            updatedAt: now
          });
          if (!config) return;
          try {
            await persistPressurePlateConfig(plateId, config);
            setStatus("Placa criada. Escolha o efeito e passe um token por cima para acionar.");
            render();
          } catch (error) {
            console.error("[Cicatrizes] Falha ao criar placa de pressão:", error);
            setStatus("Não foi possível gravar a placa na forma desenhada.");
          }
        }));
        content.querySelectorAll<HTMLButtonElement>("[data-plate-remove]").forEach(button => button.addEventListener("click", async () => {
          const plateId = button.dataset.plateRemove || shapeId;
          try {
            await persistPressurePlateConfig(plateId, null);
            for (const key of [...plateOverlapState.keys()]) {
              if (key.startsWith(`${plateId}|`)) plateOverlapState.delete(key);
            }
            setStatus("Placa removida. A forma desenhada foi mantida no mapa.");
            await reloadItems();
            render();
          } catch (error) {
            console.error("[Cicatrizes] Falha ao remover placa de pressão:", error);
            setStatus("Não foi possível remover a placa da forma desenhada.");
          }
        }));
        content.querySelectorAll<HTMLButtonElement>("[data-plate-test]").forEach(button => button.addEventListener("click", async () => {
          const plateId = button.dataset.plateTest || shapeId;
          const config = pressurePlateConfigs.get(plateId);
          if (!config) return;
          try {
            const items = await OBR.scene.items.getItems();
            const selected = (await OBR.player.getSelection()) || [];
            const targetToken = items.find(item => selected.includes(item.id) && item.layer === "CHARACTER" && item.metadata[TOKEN_META_KEY])
              || items.find(item => item.layer === "CHARACTER" && item.metadata[TOKEN_META_KEY]);
            if (!targetToken) { setStatus("Nenhum token com ficha na cena para testar."); return; }
            const result = await triggerPressurePlateEffect(plateId, targetToken.id, config);
            if (!result.ok) { setStatus(result.message || "Não foi possível acionar a placa."); return; }
            const updated: PressurePlateConfig = {
              ...config,
              uses: config.uses + 1,
              lastTriggeredAt: Date.now(),
              active: config.reusable ? config.active : false,
              updatedAt: Math.max(Date.now(), config.updatedAt + 1)
            };
            try { await persistPressurePlateConfig(plateId, updated); } catch { /* mantém estado local */ }
            setStatus(result.message);
            render();
          } catch (error) {
            console.error("[Cicatrizes] Falha ao testar placa de pressão:", error);
            setStatus("Não foi possível testar a placa.");
          }
        }));
      };
      render();
    } catch (error) {
      if (content) content.innerHTML = `<div class="hp-editor-error">${escapeHtml(error instanceof Error ? error.message : "Erro ao carregar o mecanismo.")}</div>`;
    }
  });
}


function getActiveConditionModifiers() {
  const token = sceneTokens.find(item => item.id === activeTokenId);
  let disadvantage = 0;
  let blocksStandardAction = false;
  let blocksMultipleAttacks = false;
  for (const condition of token?.conditions || []) {
    const stage = getConditionEffects(condition);
    if (!stage) continue;
    if (stage.disadvantage?.some(value => value.toLowerCase().includes("ataques"))) disadvantage += 1;
    if (stage.actionRestrictions?.includes("no-actions") || stage.actionRestrictions?.includes("no-standard-action")) blocksStandardAction = true;
    if (stage.actionRestrictions?.includes("no-multiattack")) blocksMultipleAttacks = true;
  }
  return { disadvantage, blocksStandardAction, blocksMultipleAttacks };
}

function initAttackEditor(tokenId: string | null) {
  const app = document.getElementById("app");
  if (!app || !tokenId || !OBR.isAvailable) { if (app) app.innerHTML = '<div class="hp-editor-error">Token não identificado.</div>'; return; }
  document.body.classList.add("hp-editor-mode");
  app.innerHTML = `<section class="hp-editor-card attack-editor-card">
    <header class="hp-editor-header"><span class="hp-editor-emblem">⚔</span><strong>ATACAR</strong><button type="button" id="attack-editor-close">×</button></header>
    <div id="attack-editor-content" class="attack-editor-content"><p>Carregando...</p></div><p id="attack-editor-status" aria-live="polite"></p>
  </section>`;
  OBR.onReady(async () => {
    obrReady = true;

    // O popover principal da ficha pode ser fechado pelo clique fora (click-away).
    // Nesse caso, encerra também qualquer janela auxiliar da extensão para não
    // deixar iframes transparentes capturando os próximos cliques no Owlbear.
    OBR.action.onOpenChange((isOpen) => {
      if (isOpen) return;
      const transientPopoverIds = [
        HP_EDITOR_POPOVER_ID,
        `${EXT_ID}/attack-popover`,
      ];
      for (const popoverId of transientPopoverIds) {
        void OBR.popover.close(popoverId).catch(() => {
          // O popover pode já ter sido fechado pelo próprio Owlbear.
        });
      }
    });
    playerRole = await OBR.player.getRole();
    playerName = await OBR.player.getName();
    playerId = await OBR.player.getId();
    const roomMetadata = await OBR.room.getMetadata();
    primarySheetAssignments = (await readSharedValue(ROOM_PRIMARY_SHEETS_KEY, roomMetadata) || {}) as Record<string,string>;
    const sharedLog = await readSharedValue(ROOM_LOG_KEY, roomMetadata);
    if (Array.isArray(sharedLog)) rollLog = sharedLog as RollLogEntry[];
    await loadCombatTurnState(roomMetadata as Record<string, unknown>);
    try { await refreshSceneTokens(); } catch { /* tokens carregados sob demanda */ }
    const content = document.getElementById("attack-editor-content");
    const status = document.getElementById("attack-editor-status");
    document.getElementById("attack-editor-close")?.addEventListener("click", () => void OBR.popover.close(`${EXT_ID}/attack-popover`));
    // Arrasta a janela inteira (raiz da interface), não apenas o cartão interno.
    const dragHandle = app.querySelector(".hp-editor-header") as HTMLElement | null;
    if (dragHandle) {
      let startX = 0, startY = 0, originLeft = 0, originTop = 0;
      dragHandle.style.cursor = "move";
      dragHandle.style.touchAction = "none";
      dragHandle.addEventListener("pointerdown", event => {
        if ((event.target as HTMLElement).closest("button")) return;
        const rect = app.getBoundingClientRect();
        startX = event.clientX; startY = event.clientY;
        originLeft = rect.left; originTop = rect.top;
        dragHandle.setPointerCapture(event.pointerId);
        event.preventDefault();
      });
      dragHandle.addEventListener("pointermove", event => {
        if (!dragHandle.hasPointerCapture(event.pointerId)) return;
        const maxLeft = Math.max(0, window.innerWidth - app.offsetWidth);
        const maxTop = Math.max(0, window.innerHeight - app.offsetHeight);
        const left = Math.max(0, Math.min(maxLeft, originLeft + event.clientX - startX));
        const top = Math.max(0, Math.min(maxTop, originTop + event.clientY - startY));
        app.style.left = `${left}px`;
        app.style.top = `${top}px`;
      });
      const finishDrag = (event: PointerEvent) => { if (dragHandle.hasPointerCapture(event.pointerId)) dragHandle.releasePointerCapture(event.pointerId); };
      dragHandle.addEventListener("pointerup", finishDrag);
      dragHandle.addEventListener("pointercancel", finishDrag);
    }
    try {
      const [sourceItems, allTokens, scale] = await Promise.all([
        OBR.scene.items.getItems([tokenId]), OBR.scene.items.getItems(item => item.layer === "CHARACTER"), OBR.scene.grid.getScale()
      ]);
      const sourceItem = sourceItems[0];
      const rawSource = sourceItem?.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
      if (!sourceItem || !rawSource) throw new Error("Ficha do token não encontrada.");
      if (playerRole !== "GM" && !canAccessCharacterSheet(rawSource, sourceItem.createdUserId, Array.isArray(sourceItem.metadata[EDIT_ACCESS_KEY]) ? sourceItem.metadata[EDIT_ACCESS_KEY] as string[] : [])) throw new Error("Você não tem permissão para usar esta ficha.");
      const source = hydrateCharacter(rawSource);
      character = source;
      const actions = source.combatActions || [];
      if (!actions.length) { if (content) content.innerHTML = '<p class="section-sub">Nenhum ataque ou magia cadastrado. Abra a ficha, entre em Combate & Cicatrizes e cadastre suas ações.</p>'; return; }
      const unit = String(scale?.parsed?.unit || "").toLowerCase();
      const multiplier = Number(scale?.parsed?.multiplier) || 0;
      const factors: Record<string, number> = { m:1, meter:1, meters:1, metro:1, metros:1, km:1000, cm:0.01, mm:0.001, ft:0.3048, feet:0.3048, foot:0.3048, in:0.0254, inch:0.0254, inches:0.0254 };
      if (!multiplier || !factors[unit]) throw new Error("Configure a escala da grade da cena em metros ou pés para validar o alcance.");
      const distanceMeters = async (target: Item) => Number(await OBR.scene.grid.getDistance(sourceItem.position, target.position)) * multiplier * factors[unit];
      const isEnemy = (target: Item) => {
        if (target.id === tokenId || target.layer !== "CHARACTER" || target.metadata[COMBAT_META_KEY] === undefined) return false;
        const raw = target.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
        return Boolean(raw && hydrateCharacter(raw).characterType !== source.characterType);
      };
      const enemies = allTokens.filter(isEnemy);
      const targetRows = await Promise.all(enemies.map(async target => ({ target, distance: await distanceMeters(target) })));
      if (content) content.innerHTML = `
        <label class="field-group"><span>ATAQUE OU MAGIA</span><select id="attack-action-select">${actions.map(action => `<option value="${escapeHtml(action.id)}">${escapeHtml(action.name || action.kind)} — ${action.kind}${action.automatic ? " • ACERTO AUTOMÁTICO" : ""}</option>`).join("")}</select></label>
        <div id="attack-action-summary" class="attack-action-summary"></div>
        <div class="grid-3">
          <label class="field-group"><span>VANTAGENS</span><input id="attack-advantage-count" type="number" min="0" max="20" value="0"/></label>
          <label class="field-group"><span>DESVANTAGENS</span><input id="attack-disadvantage-count" type="number" min="0" max="20" value="0"/></label>
          <label class="field-group"><span>BÔNUS DE DANO</span><input id="attack-damage-bonus" type="number" value="0"/></label>
        </div>
        <div id="attack-modifiers-list" class="attack-modifiers-list"></div>
        <label class="field-group"><span>ALVO DO GOLPE</span><select id="attack-target-select"><option value="">Selecione um alvo</option>${targetRows.map(({target,distance}) => {
          const sheet = hydrateCharacter(target.metadata[TOKEN_META_KEY] as CicatrizesCharacter);
          return `<option value="${escapeHtml(target.id)}" data-distance="${distance}">${escapeHtml(sheet.name || target.name)} — ${distance.toFixed(1)} m</option>`;
        }).join("")}</select></label>
        <div id="attack-progress" class="attack-progress" aria-live="polite"></div>
        <div class="attack-execute-row">
          <button id="btn-execute-token-attack" type="button" class="btn btn-crimson" style="flex:1;justify-content:center">⚔ Executar 1 golpe</button>
          <button id="btn-reload-weapon" type="button" class="btn btn-dark" hidden>🔄 Recarregar</button>
        </div>
        <p class="section-sub">Cada golpe é rolado separadamente: escolha o alvo, execute, e troque o alvo ou mova o personagem antes do próximo golpe. Apenas inimigos adicionados à iniciativa aparecem; a distância é medida pela grade da cena.</p>`;
      const actionSelect = document.getElementById("attack-action-select") as HTMLSelectElement;
      const targetSelect = document.getElementById("attack-target-select") as HTMLSelectElement;
      const summary = document.getElementById("attack-action-summary");
      const progressEl = document.getElementById("attack-progress");
      const modifiersList = document.getElementById("attack-modifiers-list");
      const reloadButton = document.getElementById("btn-reload-weapon") as HTMLButtonElement | null;
      const ammoState = new Map<string, number>();
      let attacksDone = 0;
      let currentActionId = "";
      let modifierSaveTimer: number | null = null;
      const ammoOf = (action: CombatActionEntry): number | null => {
        if (!action.ammoMax || action.ammoMax <= 0) return null;
        if (!ammoState.has(action.id)) ammoState.set(action.id, Math.max(0, Math.min(action.ammoMax, action.ammoCurrent ?? action.ammoMax)));
        return ammoState.get(action.id)!;
      };
      const persistActionModifiers = (action: CombatActionEntry) => {
        if (!obrReady) return;
        try {
          void Promise.resolve(OBR.scene.items.updateItems([tokenId], drafts => {
            for (const draft of drafts) {
              const sheet = hydrateCharacter(draft.metadata[TOKEN_META_KEY] as CicatrizesCharacter);
              const entry = (sheet.combatActions || []).find(item => item.id === action.id);
              if (!entry) continue;
              entry.advantageCount = action.advantageCount;
              entry.disadvantageCount = action.disadvantageCount;
              entry.rollMode = action.rollMode;
              entry.attackModifiers = Array.isArray(action.attackModifiers) ? JSON.parse(JSON.stringify(action.attackModifiers)) : undefined;
              draft.metadata[TOKEN_META_KEY] = JSON.parse(JSON.stringify(sheet));
            }
          })).catch(() => {});
        } catch { /* persistencia opcional */ }
      };
      const schedulePersistActionModifiers = (action: CombatActionEntry) => {
        if (modifierSaveTimer !== null) window.clearTimeout(modifierSaveTimer);
        modifierSaveTimer = window.setTimeout(() => { modifierSaveTimer = null; persistActionModifiers(action); }, 250);
      };
      const syncTopModifierInputs = (action: CombatActionEntry, index: number) => {
        const total = Math.max(1, Math.floor(Number(action.attacks) || 1));
        const safeIndex = index >= total ? 0 : Math.max(0, index);
        const mod = getAttackModifier(action, safeIndex);
        const advEl = document.getElementById("attack-advantage-count") as HTMLInputElement | null;
        const disEl = document.getElementById("attack-disadvantage-count") as HTMLInputElement | null;
        if (advEl) advEl.value = String(mod.advantageCount);
        if (disEl) disEl.value = String(mod.disadvantageCount);
      };
      const renderAttackModifierList = (action: CombatActionEntry, currentIndex: number) => {
        if (!modifiersList) return;
        const conditionModifiers = getActiveConditionModifiers();
        const total = conditionModifiers.blocksMultipleAttacks ? Math.min(1, action.attacks) : Math.max(1, action.attacks);
        if (total <= 1) { modifiersList.innerHTML = ""; return; }
        const rows = Array.from({ length: total }, (_, index) => {
          const mod = getAttackModifier(action, index);
          const chance = action.automatic ? "100%" : Math.max(0, Math.min(100, (Number(action.skillValue) || 0) + (Number(action.bonus) || 0))) + "%";
          return `<div class="attack-modifier-row ${index === currentIndex ? "is-current" : ""}" data-attack-mod-row="${index}">
            <div class="attack-modifier-title"><strong>${index + 1}º ataque</strong><span>Acerto: ${chance} • ${escapeHtml(describeAttackRollModifier(mod))}</span></div>
            <div class="attack-modifier-inputs">
              <label>Vantagens <input type="number" min="0" max="20" data-pop-attack-mod-field="advantageCount" data-pop-attack-mod-index="${index}" value="${mod.advantageCount}"/></label>
              <label>Desvantagens <input type="number" min="0" max="20" data-pop-attack-mod-field="disadvantageCount" data-pop-attack-mod-index="${index}" value="${mod.disadvantageCount}"/></label>
            </div>
          </div>`;
        }).join("");
        modifiersList.innerHTML = `<div class="combat-attack-modifiers"><div class="combat-attack-modifiers-head">MODIFICADORES POR ATAQUE</div>${rows}</div>`;
      };
      const renderProgress = () => {
        const action = actions.find(entry => entry.id === actionSelect.value);
        if (!action || !progressEl) return;
        const conditionModifiers = getActiveConditionModifiers();
        const totalAttacks = conditionModifiers.blocksMultipleAttacks ? Math.min(1, action.attacks) : Math.max(1, action.attacks);
        syncTopModifierInputs(action, attacksDone);
        renderAttackModifierList(action, attacksDone >= totalAttacks ? -1 : attacksDone);
        const ammo = ammoOf(action);
        const parts: string[] = [];
        parts.push(attacksDone >= totalAttacks
          ? `Todos os ${totalAttacks} golpe(s) deste ataque foram executados. Escolha outro ataque ou clique para iniciar nova sequência.`
          : `Próximo golpe: ${attacksDone + 1} de ${totalAttacks} (um golpe por vez).`);
        if (action.grip) parts.push(`Empunhadura: ${action.grip}.`);
        if (ammo !== null) parts.push(ammo > 0 ? `Munição: ${ammo}/${action.ammoMax} — recarga: ${action.reloadCost || "1 Ação Rápida"}.` : `Arma descarregada (0/${action.ammoMax}) — recarregue antes de atirar (${action.reloadCost || "1 Ação Rápida"}).`);
        progressEl.textContent = parts.join(" ");
        if (reloadButton) reloadButton.hidden = ammo === null || ammo > 0;
        const executeButton = document.getElementById("btn-execute-token-attack") as HTMLButtonElement | null;
        if (executeButton && !executeButton.dataset.busy) {
          executeButton.textContent = attacksDone >= totalAttacks ? "⚔ Iniciar nova sequência" : `⚔ Executar golpe ${attacksDone + 1}/${totalAttacks}`;
        }
      };
      reloadButton?.addEventListener("click", () => {
        const action = actions.find(entry => entry.id === actionSelect.value);
        if (!action || !action.ammoMax) return;
        ammoState.set(action.id, action.ammoMax);
        action.ammoCurrent = action.ammoMax;
        void (async () => {
          try {
            await OBR.scene.items.updateItems([tokenId], drafts => { for (const draft of drafts) {
              const sheet = hydrateCharacter(draft.metadata[TOKEN_META_KEY] as CicatrizesCharacter);
              const entry = (sheet.combatActions || []).find(item => item.id === action.id);
              if (entry) { entry.ammoCurrent = action.ammoMax; draft.metadata[TOKEN_META_KEY] = JSON.parse(JSON.stringify(sheet)); }
            }});
          } catch { /* recarga apenas local */ }
        })();
        if (status) status.textContent = `${action.name || action.kind} recarregada (${action.ammoMax} disparos).`;
        renderProgress();
      });
      const refreshAction = () => {
        const action = actions.find(entry => entry.id === actionSelect.value);
        if (!action || !summary) return;
        if (currentActionId !== action.id) { currentActionId = action.id; attacksDone = 0; }
        const ammo = ammoOf(action);
        summary.innerHTML = `<strong>${escapeHtml(action.name || action.kind)}</strong><span>${action.automatic ? "ACERTO AUTOMÁTICO (100%)" : action.skillValue + "% + " + action.bonus} • ${action.attacks} ataque(s)</span><span>Dano: ${escapeHtml(action.damageFormula || "não definido")} • Alcance: ${action.rangeMeters} m${action.grip ? ` • Empunhadura: ${escapeHtml(action.grip)}` : ""}${ammo !== null ? ` • Munição: ${ammo}/${action.ammoMax}` : ""}</span>${action.description ? `<small>${escapeHtml(action.description)}</small>` : ""}`;
        syncTopModifierInputs(action, 0);
        renderAttackModifierList(action, 0);
        (document.getElementById("attack-damage-bonus") as HTMLInputElement).value = String(action.damageBonus || 0);
        Array.from(targetSelect.options).forEach(option => {
          if (!option.value) return;
          const distance = Number(option.dataset.distance);
          const out = distance > action.rangeMeters;
          option.disabled = out;
          const target = enemies.find(item => item.id === option.value);
          const sheet = target ? hydrateCharacter(target.metadata[TOKEN_META_KEY] as CicatrizesCharacter) : null;
          option.textContent = `${sheet?.name || target?.name || "Inimigo"} — ${distance.toFixed(1)} m${out ? " (fora do alcance)" : ""}`;
        });
        if (targetSelect.selectedOptions[0]?.disabled) targetSelect.value = "";
        renderProgress();
      };
      actionSelect.addEventListener("change", refreshAction);
      targetSelect.addEventListener("change", () => { if (status) status.textContent = ""; });
      modifiersList?.addEventListener("input", (event) => {
        const input = (event.target as HTMLElement | null)?.closest?.("[data-pop-attack-mod-field]") as HTMLInputElement | null;
        if (!input) return;
        const action = actions.find(entry => entry.id === actionSelect.value);
        if (!action) return;
        const index = Math.max(0, Math.floor(Number(input.dataset.popAttackModIndex) || 0));
        const field = input.dataset.popAttackModField === "advantageCount" ? "advantageCount" : "disadvantageCount";
        setAttackModifier(action, index, field, Number(input.value) || 0);
        const total = getActiveConditionModifiers().blocksMultipleAttacks ? Math.min(1, action.attacks) : Math.max(1, action.attacks);
        if (index === Math.min(attacksDone, total - 1)) syncTopModifierInputs(action, attacksDone);
        const mod = getAttackModifier(action, index);
        const row = input.closest(".attack-modifier-row");
        const desc = row?.querySelector(".attack-modifier-title span");
        if (desc) desc.textContent = `Acerto: ${action.automatic ? "100%" : Math.max(0, Math.min(100, (Number(action.skillValue) || 0) + (Number(action.bonus) || 0))) + "%"} • ${describeAttackRollModifier(mod)}`;
        schedulePersistActionModifiers(action);
      });
      modifiersList?.addEventListener("change", (event) => {
        const input = (event.target as HTMLElement | null)?.closest?.("[data-pop-attack-mod-field]") as HTMLInputElement | null;
        if (!input) return;
        const action = actions.find(entry => entry.id === actionSelect.value);
        if (!action) return;
        const total = getActiveConditionModifiers().blocksMultipleAttacks ? Math.min(1, action.attacks) : Math.max(1, action.attacks);
        renderAttackModifierList(action, attacksDone >= total ? -1 : attacksDone);
      });
      const handleTopModifierInput = (field: "advantageCount" | "disadvantageCount") => {
        const action = actions.find(entry => entry.id === actionSelect.value);
        if (!action) return;
        const conditionModifiers = getActiveConditionModifiers();
        const total = conditionModifiers.blocksMultipleAttacks ? Math.min(1, action.attacks) : Math.max(1, action.attacks);
        const index = attacksDone >= total ? 0 : Math.max(0, attacksDone);
        const elId = field === "advantageCount" ? "attack-advantage-count" : "attack-disadvantage-count";
        const value = Math.max(0, Math.min(20, Number((document.getElementById(elId) as HTMLInputElement | null)?.value) || 0));
        setAttackModifier(action, index, field, value);
        renderAttackModifierList(action, attacksDone >= total ? -1 : attacksDone);
        schedulePersistActionModifiers(action);
      };
      document.getElementById("attack-advantage-count")?.addEventListener("input", () => handleTopModifierInput("advantageCount"));
      document.getElementById("attack-disadvantage-count")?.addEventListener("input", () => handleTopModifierInput("disadvantageCount"));
      refreshAction();
      document.getElementById("btn-execute-token-attack")?.addEventListener("click", async () => {
        const action = actions.find(entry => entry.id === actionSelect.value);
        const targetId = targetSelect.value;
        if (!action) return;
        const conditionModifiers = getActiveConditionModifiers();
        const totalAttacks = conditionModifiers.blocksMultipleAttacks ? Math.min(1, action.attacks) : Math.max(1, action.attacks);
        if (attacksDone >= totalAttacks) {
          attacksDone = 0;
          renderProgress();
          if (status) status.textContent = `Nova sequência de ${totalAttacks} golpe(s) pronta para ${action.name || action.kind}.`;
          return;
        }
        if (!targetId || targetSelect.selectedOptions[0]?.disabled) { if (status) status.textContent = "Selecione um alvo dentro do alcance para este golpe."; return; }
        const sourceShield = getEquippedShield(source);
        if (action.grip === "Duas Mãos" && sourceShield) { if (status) status.textContent = `Empunhadura de Duas Mãos incompatível com ${sourceShield.name} equipado. Desequipe o escudo ou use uma arma de uma mão.`; return; }
        if (conditionModifiers.blocksStandardAction) { if (status) status.textContent = "Condição ativa impede Ação Padrão; ataque cancelado."; return; }
        const ammoBefore = ammoOf(action);
        if (ammoBefore !== null && ammoBefore <= 0) { if (status) status.textContent = `${action.name || action.kind} está descarregada. Use o botão Recarregar (${action.reloadCost || "1 Ação Rápida"}).`; renderProgress(); return; }
        const button = document.getElementById("btn-execute-token-attack") as HTMLButtonElement;
        button.disabled = true; button.dataset.busy = "1";
        try {
          const [targetItems] = await Promise.all([OBR.scene.items.getItems([targetId])]);
          const targetItem = targetItems[0];
          const rawTarget = targetItem?.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
          if (!targetItem || !rawTarget) throw new Error("Ficha do alvo não encontrada.");
          const targetSheet = hydrateCharacter(rawTarget);
          const distance = await distanceMeters(targetItem);
          if (distance > action.rangeMeters) throw new Error(`Alvo fora do alcance (${distance.toFixed(1)} m / ${action.rangeMeters} m).`);
          let defense = calculateDerivedStats(targetSheet).defesaTotal;
          const shield = getEquippedShield(targetSheet);
          let shieldUsed = false;
          if (shield) {
            const useShield = await askShieldReaction(targetSheet.name || targetItem.name || "Alvo", shield);
            if (useShield) { defense += shield.defBonus; shieldUsed = true; }
          }
          const advantageCount = Math.max(0, Math.min(20, Number((document.getElementById("attack-advantage-count") as HTMLInputElement).value) || 0));
          const disadvantageCount = Math.max(0, Math.min(20, Number((document.getElementById("attack-disadvantage-count") as HTMLInputElement).value) || 0));
          const netRolls = Math.max(-20, Math.min(20, advantageCount - disadvantageCount - conditionModifiers.disadvantage));
          const damageBonus = Number((document.getElementById("attack-damage-bonus") as HTMLInputElement).value) || 0;
          const chance = action.automatic ? 100 : Math.max(1, Math.min(100, action.skillValue + action.bonus - defense));
          const damageFormula = action.damageFormula.trim() + (damageBonus ? `${damageBonus > 0 ? "+" : ""}${damageBonus}` : "");
          const hitNumber = attacksDone + 1;
          let damageTotal = 0;
          const dice = action.automatic ? [] : Array.from({length: Math.max(1, Math.abs(netRolls) + 1)}, () => Math.floor(Math.random()*100)+1);
          const roll = action.automatic ? 0 : netRolls > 0 ? Math.min(...dice) : netRolls < 0 ? Math.max(...dice) : dice[0];
          const outcome = action.automatic ? "SUCESSO" : (evaluateD100(roll,chance) ?? "FALHA") as NonNullable<RollLogEntry["outcome"]>;
          const allRolls = [...dice];
          const resultLabel = action.automatic ? "ACERTO AUTOMÁTICO (100%)" : outcome;
          const rollLabel = action.automatic ? "" : ` [${dice.join("/")}] `;
          const scarNotifications: Array<{name:string;player:string;damage:number;hpMax:number;reason:string}> = [];
          let logLine = `Golpe ${hitNumber}/${totalAttacks}: ${resultLabel}${rollLabel}${action.damageFormula ? "" : "• sem dano configurado"}`;
          if (["CRÍTICO","ÓTIMO","SUCESSO"].includes(outcome) && damageFormula.trim()) {
            const damage = rollWeaponDamage(damageFormula,source);
            if (!damage) throw new Error(`Fórmula de dano inválida: ${damageFormula}`);
            const rd = outcome === "ÓTIMO" ? 0 : Math.max(0, calculateDerivedStats(targetSheet).rdTotal || 0);
            const applied = Math.max(0,damage.total-rd);
            allRolls.push(...damage.rolls);
            const scar = evaluateAndMarkScarTrigger(targetItem, targetSheet, applied);
            if (scar) scarNotifications.push({ name: targetSheet.name || targetItem.name || "Personagem", player: targetSheet.player || "Jogador", damage: applied, hpMax: scar.hpMax, reason: scar.reason });
            targetSheet.hpCurrent -= applied; damageTotal = applied;
            logLine = `Golpe ${hitNumber}/${totalAttacks}: ${resultLabel}${rollLabel}• dano ${applied} (RD ${rd})`;
          }
          if (damageTotal > 0) {
            await OBR.scene.items.updateItems([targetId], drafts => { for (const draft of drafts) {
              const latest = hydrateCharacter(draft.metadata[TOKEN_META_KEY] as CicatrizesCharacter);
              latest.hpCurrent = targetSheet.hpCurrent; draft.metadata[TOKEN_META_KEY] = JSON.parse(JSON.stringify(latest));
              if (targetItem.metadata[TOKEN_SCAR_STATE_KEY]) draft.metadata[TOKEN_SCAR_STATE_KEY] = targetItem.metadata[TOKEN_SCAR_STATE_KEY];
            }});
            // Atualiza só a lista local de tokens (sem renderAll/scheduleSave):
            // o popover de ataque não pode trocar a ficha ativa nem mexer no combate.
            await refreshSceneTokens();
            await syncAllHpBars();
            broadcastHpBarRefresh();
            await syncAutomaticLifeConditions(targetId);
            for (const scar of scarNotifications) void notifyScarTrigger(scar.name, scar.player, scar.damage, scar.hpMax, scar.reason);
          }
          attacksDone = hitNumber;
          if (ammoBefore !== null && action.ammoMax) {
            const nextAmmo = Math.max(0, ammoBefore - 1);
            ammoState.set(action.id, nextAmmo);
            action.ammoCurrent = nextAmmo;
            try {
              await OBR.scene.items.updateItems([tokenId], drafts => { for (const draft of drafts) {
                const sheet = hydrateCharacter(draft.metadata[TOKEN_META_KEY] as CicatrizesCharacter);
                const entry = (sheet.combatActions || []).find(item => item.id === action.id);
                if (entry) { entry.ammoCurrent = nextAmmo; draft.metadata[TOKEN_META_KEY] = JSON.parse(JSON.stringify(sheet)); }
              }});
            } catch { /* munição mantida apenas na sessão */ }
          }
          const scarMessage = scarNotifications.length
            ? ` • ⚠ GATILHO DE CICATRIZ: ${scarNotifications.map(s => `${s.name} sofreu ${s.damage} PV (limiar ${Math.ceil(s.hpMax * 2 / 3)} PV) — o Mestre conduz Ferimento/Desmembramento`).join("; ")}`
            : "";
          triggerRoll({
            label: `${action.kind}: ${action.name || action.kind} → ${targetSheet.name || targetItem.name} (golpe ${hitNumber}/${totalAttacks})${shieldUsed ? " 🛡 reação de escudo" : ""}${scarNotifications.length ? " ⚠ CICATRIZ" : ""}`,
            formula: `Chance ${chance}% • Defesa ${defense}${shieldUsed ? ` (inclui +${shield!.defBonus} do ${shield!.name})` : ""} • Distância ${distance.toFixed(1)} m • Vantagens ${advantageCount} / Desvantagens ${disadvantageCount + conditionModifiers.disadvantage} • ${logLine}${scarMessage}`,
            rolls: allRolls, total: damageTotal, target: chance, outcome
          });
          if (status) status.textContent = `${logLine}. Dano: ${damageTotal} PV.${attacksDone < totalAttacks ? " Escolha o alvo do próximo golpe (ou mova o personagem) e execute novamente." : ""}${scarNotifications.length ? " ⚠ Gatilho de cicatriz ativado — o Mestre conduz o restante." : ""}`;
        } catch (error) { if (status) status.textContent = error instanceof Error ? error.message : "Falha ao executar ataque."; }
        finally { button.disabled = false; delete button.dataset.busy; renderProgress(); }
      });
    } catch (error) { if (content) content.innerHTML = `<p class="section-sub">${escapeHtml(error instanceof Error ? error.message : "Falha ao carregar ações.")}</p>`; }
  });
}

function systemTheme(): string {
  try {
    return window.matchMedia("(prefers-color-scheme: light)").matches ? "parchment" : "ember";
  } catch {
    return "ember";
  }
}

function isThemePreference(value: unknown): value is string {
  return typeof value === "string" && (value === SYSTEM_THEME || (SHEET_THEMES as readonly string[]).includes(value));
}

function resolveSheetTheme(preference: string): string {
  if (preference === SYSTEM_THEME) return systemTheme();
  return (SHEET_THEMES as readonly string[]).includes(preference) ? preference : systemTheme();
}

// O tema é salvo por ficha (character.ui.theme). Fichas antigas usam o
// último tema escolhido neste navegador como padrão.
function getThemePreference(): string {
  const sheetPref = character.ui?.theme;
  if (isThemePreference(sheetPref)) return sheetPref;
  let device = "";
  try { device = localStorage.getItem(STORAGE_THEME) || ""; } catch { device = ""; }
  if (isThemePreference(device)) return device;
  return "ember";
}

let sheetThemeChannel: BroadcastChannel | null = null;
function broadcastSheetTheme(preference: string) {
  try {
    if (!sheetThemeChannel && typeof BroadcastChannel !== "undefined") sheetThemeChannel = new BroadcastChannel("cicatrizes-sheet-theme");
    sheetThemeChannel?.postMessage({ theme: preference, at: Date.now() });
  } catch { /* BroadcastChannel indisponível */ }
}

function applyCurrentTheme() {
  const preference = getThemePreference();
  document.documentElement.dataset.theme = resolveSheetTheme(preference);
  const selector = document.getElementById("theme-selector") as HTMLSelectElement | null;
  if (selector && selector.value !== preference) selector.value = preference;
  // Mantém o tema da ficha também no armazenamento local para que o calendário
  // aberto em outra janela já carregue com a mesma paleta.
  try { localStorage.setItem(STORAGE_THEME, preference); } catch { /* armazenamento indisponível */ }
  broadcastSheetTheme(preference);
}

function setSheetTheme(preference: string) {
  if (!isThemePreference(preference)) return;
  character.ui = { ...(character.ui || {}), theme: preference };
  try { localStorage.setItem(STORAGE_THEME, preference); } catch { /* armazenamento indisponível */ }
  applyCurrentTheme();
  scheduleSave();
}

function bindThemeSelector() {
  const selector = document.getElementById("theme-selector") as HTMLSelectElement | null;
  if (!selector) return;
  applyCurrentTheme();
  selector.addEventListener("change", () => setSheetTheme(selector.value));
  try {
    window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => {
      if (getThemePreference() === SYSTEM_THEME) applyCurrentTheme();
    });
  } catch { /* navegador sem suporte a matchMedia listener */ }
}

/* ---------- Ordem e favoritas das abas (salvas por ficha) ---------- */
function normalizeTabPrefs(): { pinned: string[]; order: string[] } {
  const known = new Set<string>(DEFAULT_TAB_ORDER);
  const seen = new Set<string>();
  const pinned: string[] = [];
  for (const id of character.ui?.pinnedTabs || []) {
    if (typeof id === "string" && known.has(id) && !seen.has(id)) { seen.add(id); pinned.push(id); }
  }
  const order: string[] = [];
  for (const id of character.ui?.tabOrder || []) {
    if (typeof id === "string" && known.has(id) && !seen.has(id)) { seen.add(id); order.push(id); }
  }
  for (const id of DEFAULT_TAB_ORDER) {
    if (!seen.has(id)) { seen.add(id); order.push(id); }
  }
  return { pinned, order };
}

function getEffectiveTabOrder(): TabId[] {
  const { pinned, order } = normalizeTabPrefs();
  return [...pinned, ...order] as TabId[];
}

function applyTabOrder() {
  const nav = document.querySelector<HTMLElement>(".tab-column .sheet-tabs") || document.querySelector<HTMLElement>(".sheet-tabs");
  if (!nav) return;
  const buttons = new Map<string, HTMLButtonElement>();
  nav.querySelectorAll<HTMLButtonElement>(".tab-btn[data-tab]").forEach(btn => {
    const id = btn.dataset.tab;
    if (id) buttons.set(id, btn);
  });
  const desired = getEffectiveTabOrder().filter(id => buttons.has(id));
  const current = Array.from(nav.querySelectorAll<HTMLButtonElement>(".tab-btn[data-tab]")).map(btn => btn.dataset.tab || "");
  const same = desired.length === current.length && desired.every((id, index) => current[index] === id);
  if (!same) {
    const organize = nav.querySelector<HTMLElement>(".tab-organize-btn");
    for (const id of desired) {
      const btn = buttons.get(id);
      if (btn) nav.insertBefore(btn, organize || null);
    }
  }
  const pinned = new Set(normalizeTabPrefs().pinned);
  nav.querySelectorAll<HTMLButtonElement>(".tab-btn[data-tab]").forEach(btn => {
    const isPinned = pinned.has(btn.dataset.tab || "");
    btn.classList.toggle("is-pinned-tab", isPinned);
  });
}

function tabDisplayLabel(tabId: string): string {
  const btn = document.querySelector<HTMLButtonElement>(`.sheet-tabs .tab-btn[data-tab="${tabId}"]`);
  const label = (btn?.textContent || tabId).trim().replace(/\s+/g, " ");
  return btn?.title || label;
}

function renderTabsOrganizer() {
  const list = document.getElementById("tabs-order-list");
  if (!list) return;
  const order = getEffectiveTabOrder();
  const pinned = new Set(normalizeTabPrefs().pinned);
  list.innerHTML = order.map((id, index) => {
    const isPinned = pinned.has(id);
    return `<div class="tabs-order-row${isPinned ? " is-pinned" : ""}">
      <button type="button" class="tabs-order-btn${isPinned ? " is-pinned" : ""}" data-tab-pin="${escapeHtml(id)}" title="${isPinned ? "Desafixar (volta para o topo das demais)" : "Fixar no início"}" aria-pressed="${isPinned}" aria-label="${isPinned ? "Desafixar" : "Fixar"} aba ${escapeHtml(tabDisplayLabel(id))}">${isPinned ? "★" : "☆"}</button>
      <span class="tabs-order-name">${escapeHtml(tabDisplayLabel(id))}</span>
      ${isPinned ? '<span class="tabs-order-pin-tag">Fixada</span>' : ""}
      <button type="button" class="tabs-order-btn" data-tab-up="${escapeHtml(id)}" title="Mover para cima" aria-label="Mover ${escapeHtml(tabDisplayLabel(id))} para cima" ${index === 0 ? "disabled" : ""}>↑</button>
      <button type="button" class="tabs-order-btn" data-tab-down="${escapeHtml(id)}" title="Mover para baixo" aria-label="Mover ${escapeHtml(tabDisplayLabel(id))} para baixo" ${index === order.length - 1 ? "disabled" : ""}>↓</button>
    </div>`;
  }).join("");
  list.querySelectorAll<HTMLButtonElement>("[data-tab-pin]").forEach(btn => btn.addEventListener("click", () => togglePinnedTab(btn.dataset.tabPin || "")));
  list.querySelectorAll<HTMLButtonElement>("[data-tab-up]").forEach(btn => btn.addEventListener("click", () => moveTab(btn.dataset.tabUp || "", -1)));
  list.querySelectorAll<HTMLButtonElement>("[data-tab-down]").forEach(btn => btn.addEventListener("click", () => moveTab(btn.dataset.tabDown || "", 1)));
}

function commitTabPrefs(pinned: string[], order: string[]) {
  character.ui = { ...(character.ui || {}), pinnedTabs: pinned, tabOrder: order };
  applyTabOrder();
  renderTabsOrganizer();
  scheduleSave();
}

function togglePinnedTab(tabId: string) {
  if (!DEFAULT_TAB_ORDER.includes(tabId as TabId)) return;
  const order = getEffectiveTabOrder().map(String);
  const { pinned } = normalizeTabPrefs();
  if (pinned.includes(tabId)) {
    const nextPinned = pinned.filter(id => id !== tabId);
    const nextOrder = [tabId, ...order.filter(id => id !== tabId && !nextPinned.includes(id))];
    commitTabPrefs(nextPinned, nextOrder);
  } else {
    const nextPinned = [...pinned, tabId];
    const nextOrder = order.filter(id => id !== tabId && !nextPinned.includes(id));
    commitTabPrefs(nextPinned, nextOrder);
  }
}

function moveTab(tabId: string, delta: number) {
  const order = getEffectiveTabOrder().map(String);
  const index = order.indexOf(tabId);
  const target = index + delta;
  if (index < 0 || target < 0 || target >= order.length) return;
  const { pinned } = normalizeTabPrefs();
  const pinnedSet = new Set(pinned);
  const boundary = pinned.length;
  const wasPinned = pinnedSet.has(tabId);
  [order[index], order[target]] = [order[target], order[index]];
  // Arrastar uma aba fixada para fora do bloco fixado a desafixa; trazer
  // uma aba comum para dentro do bloco a fixa.
  if (wasPinned && target >= boundary) pinnedSet.delete(tabId);
  if (!wasPinned && target < boundary) pinnedSet.add(tabId);
  const nextPinned = order.filter(id => pinnedSet.has(id));
  const nextOrder = order.filter(id => !pinnedSet.has(id));
  commitTabPrefs(nextPinned, nextOrder);
}

function resetTabPrefs() {
  if (character.ui) {
    delete character.ui.pinnedTabs;
    delete character.ui.tabOrder;
  }
  applyTabOrder();
  renderTabsOrganizer();
  scheduleSave();
}

function openTabsModal() {
  renderTabsOrganizer();
  document.getElementById("tabs-modal")?.classList.remove("hidden");
}

function closeTabsModal() {
  document.getElementById("tabs-modal")?.classList.add("hidden");
}

function hydrateCharacter(raw: Partial<CicatrizesCharacter>): CicatrizesCharacter {
  const blank = createBlankCharacter();
  const merged: CicatrizesCharacter = { ...blank, ...raw };
  merged.notes = { ...blank.notes, ...(raw.notes || {}) };
  merged.ui = {};
  if (raw.ui && typeof raw.ui === "object") {
    if (isThemePreference(raw.ui.theme)) merged.ui.theme = raw.ui.theme;
    if (Array.isArray(raw.ui.tabOrder)) merged.ui.tabOrder = raw.ui.tabOrder.filter((id): id is string => typeof id === "string");
    if (Array.isArray(raw.ui.pinnedTabs)) merged.ui.pinnedTabs = raw.ui.pinnedTabs.filter((id): id is string => typeof id === "string");
  }
  merged.coins = { po: 0, pl: 0, pp: 0, pc: 0, ...(raw.coins || {}) };
  merged.negativeHpBonus = Math.max(0, Math.floor(Number(raw.negativeHpBonus) || 0));
  merged.sessionMarks = {
    skills: Array.isArray(raw.sessionMarks?.skills) ? [...raw.sessionMarks.skills] : [],
    crafts: Array.isArray(raw.sessionMarks?.crafts) ? [...raw.sessionMarks.crafts] : [],
    craftNotes: typeof raw.sessionMarks?.craftNotes === "string" ? raw.sessionMarks.craftNotes : ""
  };
  merged.pactPatrons = Array.isArray(raw.pactPatrons) ? raw.pactPatrons.map((entry) => ({
    id: String(entry.id || ("pat_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6))),
    name: String(entry.name || ""),
    type: (["Infernal", "Feérico", "Encarnado", "Não definido"].includes(entry.type) ? entry.type : "Não definido") as PactPatronType,
    level: Math.max(1, Math.min(5, Number(entry.level) || 1)),
    affinity: Math.max(0, Math.min(10, Number(entry.affinity) || 0)),
    payments: String(entry.payments || ""),
    notes: String(entry.notes || "")
  })) : [];
  if (!merged.pactPatrons.length && (raw.pactTitle || raw.pactPayments)) {
    merged.pactPatrons.push({
      id: "pat_legacy",
      name: String(raw.pactTitle || "Patrono antigo"),
      type: "Não definido",
      level: 1,
      affinity: Math.max(0, Math.min(10, Number(raw.pactAffinity) || 0)),
      payments: String(raw.pactPayments || ""),
      notes: "Registro migrado dos campos antigos. Revise o tipo e o nível com o Mestre."
    });
  }
  merged.usurpationAffinities = {
    natural: Math.max(0, Math.min(10, Number(raw.usurpationAffinities?.natural) || 0)),
    fragment: Math.max(0, Math.min(10, Number(raw.usurpationAffinities?.fragment) || 0)),
    chain: Math.max(0, Math.min(10, Number(raw.usurpationAffinities?.chain) || 0))
  };
  merged.magics = Array.isArray(raw.magics) ? raw.magics.map((entry) => ({ ...entry })) : [];
  merged.minions = Array.isArray(raw.minions) ? raw.minions.map((entry) => normalizeMinionEntry(entry)).filter((entry): entry is MinionEntry => Boolean(entry)) : [];
  merged.combatActionsCollapsed = raw.combatActionsCollapsed === true;
  merged.combatActions = Array.isArray(raw.combatActions) ? raw.combatActions.map((entry) => ({
    id: String(entry.id || ("act_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6))),
    name: String(entry.name || ""), kind: entry.kind === "Magia" ? "Magia" : "Ataque",
    skillValue: Number.isFinite(Number(entry.skillValue)) ? Math.max(0, Math.min(100, Number(entry.skillValue))) : 50, bonus: Number(entry.bonus) || 0,
    attacks: Math.max(1, Math.min(20, Math.floor(Number(entry.attacks) || 1))),
    rollMode: entry.rollMode === "advantage" || entry.rollMode === "disadvantage" ? entry.rollMode : "normal",
    damageFormula: String(entry.damageFormula || ""), rangeMeters: Math.max(0, Number(entry.rangeMeters) || 0),
    damageType: String(entry.damageType || ""), description: String(entry.description || ""), automatic: entry.automatic === true,
    advantageCount: Math.max(0, Math.min(20, Math.floor(Number(entry.advantageCount) || (entry.rollMode === "advantage" ? 1 : 0)))),
    disadvantageCount: Math.max(0, Math.min(20, Math.floor(Number(entry.disadvantageCount) || (entry.rollMode === "disadvantage" ? 1 : 0)))),
    damageBonus: Number(entry.damageBonus) || 0,
    attackModifiers: Array.isArray(entry.attackModifiers) ? entry.attackModifiers.map((mod) => {
      const out: { advantageCount?: number; disadvantageCount?: number } = {};
      if (mod && typeof mod === "object") {
        if (mod.advantageCount !== undefined && mod.advantageCount !== null) out.advantageCount = Math.max(0, Math.min(20, Math.floor(Number(mod.advantageCount) || 0)));
        if (mod.disadvantageCount !== undefined && mod.disadvantageCount !== null) out.disadvantageCount = Math.max(0, Math.min(20, Math.floor(Number(mod.disadvantageCount) || 0)));
      }
      return out;
    }) : undefined,
    sourceCraftId: typeof entry.sourceCraftId === "string" ? entry.sourceCraftId : undefined
  })) : [];

  // Migra fichas antigas para os 27 nomes oficiais, preservando pontos e bônus
  // sempre que o nome antigo possui correspondência direta no Manual v0.9.
  const skillAliases: Record<string, string> = {
    "Autoridade / Liderança": "Liderança",
    "Cavalgar / Montaria": "Navegação",
    "Empatia / Ler Pessoas": "Intuição",
    "História & Doutrinas": "História",
    "Negociação / Pechincha": "Persuasão",
    "Ocultismo & Eixos": "Ocultismo",
    "Religião & Cultos": "Religião",
    "Visão / Percepção": "Visão"
  };
  const savedSkills = Array.isArray(raw.skills) ? raw.skills : [];
  const officialSkills = createBlankCharacter().skills;
  const needsPointCostMigration = raw.pointCostVersion !== 2;
  merged.skills = officialSkills.map((official) => {
    const matches = savedSkills.filter((saved) =>
      (skillAliases[saved.name] || saved.name) === official.name
    );
    const oldIncrease = matches.reduce((total, saved) => total + (Number(saved.points) || 0), 0);
    const baseValue = getSkillRaceMinimum(official, merged);
    return {
      ...official,
      // Fichas antigas guardavam aumento direto; converte uma única vez para custo investido.
      points: needsPointCostMigration ? getPointsSpentForIncrease(baseValue, oldIncrease) : oldIncrease,
      tempBonus: matches.reduce((total, saved) => total + (Number(saved.tempBonus) || 0), 0)
    };
  });
  merged.crafts = Array.isArray(raw.crafts) ? raw.crafts.map((craft) => ({
    ...craft,
    points: needsPointCostMigration
      ? getPointsSpentForIncrease(0, Number(craft.points) || 0)
      : Math.max(0, Number(craft.points) || 0)
  })) : [];
  merged.pointCostVersion = 2;

  if (Array.isArray(merged.items)) {
    merged.items = merged.items.map((it) => ({
      ...it,
      itemType: it.itemType || "Geral",
      equipped: typeof it.equipped === "boolean" ? it.equipped : false,
      traits: Array.isArray(it.traits) ? it.traits : [],
      noteKind: it.itemType === "Notas" ? String(it.noteKind || "Nota") : it.noteKind,
      noteContent: typeof it.noteContent === "string" ? it.noteContent : undefined
    }));
  } else {
    merged.items = [];
  }
  // Migração v0.23.0: antes o botão "Aplicar Defesa/RD" copiava os bônus do
  // item para os campos manuais. Agora os bônus vêm de itens marcados como
  // equipados; removemos apenas os valores idênticos aos do item equipado
  // para não contar duas vezes, preservando ajustes manuais personalizados.
  if (raw.equipAutoVersion !== 1) {
    const items = merged.items;
    const equippedArmor = items.find(it => it.equipped && it.itemType === "Armadura");
    if (equippedArmor) {
      if (Number(merged.armorDef) === Number(equippedArmor.armorDefBonus ?? 0)) merged.armorDef = 0;
      if (Number(merged.armorRD) === Number(equippedArmor.armorRD ?? 0)) merged.armorRD = 0;
      if (Number(merged.armorInitPenalty) === Number(equippedArmor.armorInitPenalty ?? 0)) merged.armorInitPenalty = 0;
      if (Number(merged.armorMovePenalty) === Number(equippedArmor.armorMovePenalty ?? 0)) merged.armorMovePenalty = 0;
    }
    const equippedShield = items.find(it => it.equipped && it.itemType === "Escudo");
    if (equippedShield && Number(merged.shieldDef) === Number(equippedShield.shieldDefBonus ?? 0)) merged.shieldDef = 0;
    merged.equipAutoVersion = 1;
  }
  merged.craftingProjects = Array.isArray(raw.craftingProjects) ? raw.craftingProjects.map((entry) => createCraftingProject(entry)).filter(Boolean) : [];
  merged.combatActions = (merged.combatActions || []).map((entry) => ({
    ...entry,
    ammoMax: entry.ammoMax === undefined ? undefined : Math.max(1, Math.floor(Number(entry.ammoMax) || 1)),
    ammoCurrent: entry.ammoCurrent === undefined ? undefined : Math.max(0, Math.floor(Number(entry.ammoCurrent) || 0)),
    reloadCost: typeof entry.reloadCost === "string" ? entry.reloadCost : undefined,
    grip: entry.grip === "Duas Mãos" ? "Duas Mãos" : entry.grip === "Uma Mão" ? "Uma Mão" : undefined
  }));
  enforceRaceMinimums(merged);
  return merged;
}

function loadLocalSheet(): CicatrizesCharacter {
  for (const key of [STORAGE_LOCAL_SHEET, STORAGE_LOCAL_SHEET_LEGACY]) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const loaded = hydrateCharacter(JSON.parse(raw));
        if (key !== STORAGE_LOCAL_SHEET) saveLocalSheet(loaded);
        return loaded;
      }
    } catch {
      // tenta a chave legada antes de usar a ficha de exemplo
    }
  }
  return createBlankCharacter();
}

function saveLocalSheet(char: CicatrizesCharacter) {
  try {
    localStorage.setItem(STORAGE_LOCAL_SHEET, JSON.stringify(char));
  } catch {
    // ignore quota
  }
}

function loadLocalAudit(): SheetAuditEntry[] {
  for (const key of [STORAGE_LOCAL_AUDIT, STORAGE_LOCAL_AUDIT_LEGACY]) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const loaded = JSON.parse(raw);
        if (Array.isArray(loaded)) {
          if (key !== STORAGE_LOCAL_AUDIT) saveLocalAudit(loaded);
          return loaded;
        }
      }
    } catch {
      // tenta a chave legada antes de iniciar um registro vazio
    }
  }
  return [];
}

function saveLocalAudit(list: SheetAuditEntry[]) {
  try {
    localStorage.setItem(STORAGE_LOCAL_AUDIT, JSON.stringify(list));
  } catch {
    // ignore
  }
}

async function recordAudit(
  actionType: SheetAuditEntry["actionType"],
  section: string,
  detail: string
) {
  const entry: SheetAuditEntry = {
    id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    }),
    actor: character.player || playerName || "Usuário",
    characterName: character.name || "Mercenário",
    actionType,
    section,
    detail
  };

  auditLog = [entry, ...auditLog].slice(0, 80);
  saveLocalAudit(auditLog);

  if (currentTab === "mestre") {
    renderTabContent();
  }

  if (obrReady) {
    try {
      await persistSharedValue(ROOM_AUDIT_KEY, auditLog);
    } catch {
      // ignore
    }
  }
}

/* Foco de câmera (v0.20.0)
   A transformação do viewport do Owlbear é: tela = mundo × escala + posição.
   Para centralizar um ponto do mundo (x, y), a nova posição é
   (-x × escala + largura/2, -y × escala + altura/2). A fórmula anterior somava
   coordenadas de mundo com a posição do viewport, o que fazia a câmera "voar"
   para longe do token. A operação altera só o viewport local. */
async function animateViewportToWorldPoint(point: { x: number; y: number }): Promise<void> {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
  const [scaleRaw, widthRaw, heightRaw] = await Promise.all([
    OBR.viewport.getScale().catch(() => 1),
    OBR.viewport.getWidth().catch(() => 0),
    OBR.viewport.getHeight().catch(() => 0)
  ]);
  const scale = Number(scaleRaw) > 0 ? Number(scaleRaw) : 1;
  let width = Number(widthRaw);
  let height = Number(heightRaw);
  if (!width || !height) {
    // Fallback raro (API de dimensões indisponível): usa o tamanho da janela local.
    width = consoleWindowSize().width;
    height = consoleWindowSize().height;
  }
  if (!width || !height) return;
  const position = {
    x: -point.x * scale + width / 2,
    y: -point.y * scale + height / 2
  };
  try {
    await OBR.viewport.animateTo({ position, scale });
  } catch {
    // Em versões que não suportam animateTo, aplica direto.
    await OBR.viewport.setPosition(position);
  }
}

function consoleWindowSize(): { width: number; height: number } {
  const width = typeof window !== "undefined" && Number(window.innerWidth) > 0 ? Number(window.innerWidth) : 1920;
  const height = typeof window !== "undefined" && Number(window.innerHeight) > 0 ? Number(window.innerHeight) : 1080;
  return { width, height };
}

async function getMapCenterWorldPoint(): Promise<{ x: number; y: number }> {
  try {
    let maps = await OBR.scene.items.getItems(item => item.layer === "MAP");
    if (!maps.length) maps = await OBR.scene.items.getItems();
    if (maps.length) {
      const bounds = await OBR.scene.items.getItemBounds(maps.map(item => item.id));
      if (bounds?.center && Number.isFinite(bounds.center.x) && Number.isFinite(bounds.center.y)) {
        return { x: bounds.center.x, y: bounds.center.y };
      }
    }
  } catch {
    // sem cena ou sem itens
  }
  return { x: 0, y: 0 };
}

/* Atalho Espaço: centraliza a visão no próprio token.
   Compartilhado com a página de fundo (background_url) para funcionar também
   com a ficha fechada. No painel aberto, o token ativo tem prioridade para
   jogadores e fica atrás apenas da seleção para o Mestre. */
async function focusOwnTokenFromShortcut(): Promise<boolean> {
  const result = await focusOwnTokenFromOwlbear({ activeTokenId });
  if (result.ok) return true;
  if (result.reason === "no-token") {
    showSimpleToast("Token não encontrado", "Nenhum token seu está disponível na cena.");
  }
  return false;
}

async function focusViewportOnToken(tokenId?: string | null, options: { fallbackToMapCenter?: boolean } = {}): Promise<boolean> {
  try {
    const ready = await OBR.scene.isReady();
    if (!ready) return false;
    if (tokenId) {
      const items = await OBR.scene.items.getItems(item => item.id === tokenId && item.layer === "CHARACTER");
      const token = items[0];
      if (token) {
        await animateViewportToWorldPoint(token.position);
        return true;
      }
    }
    if (options.fallbackToMapCenter !== false) {
      const center = await getMapCenterWorldPoint();
      await animateViewportToWorldPoint(center);
    }
    return false;
  } catch (error) {
    console.warn("[Cicatrizes] Não foi possível focar o token no mapa:", error);
    return false;
  }
}

async function focusInitialViewOnOpen(): Promise<void> {
  try {
    const ready = await OBR.scene.isReady();
    if (!ready) {
      // Se a cena carregar depois, tenta uma única vez.
      let retried = false;
      const unsubscribe = OBR.scene.onReadyChange((isReady) => {
        if (!isReady || retried) return;
        retried = true;
        unsubscribe?.();
        void focusInitialViewOnOpen();
      });
      return;
    }
    if (playerRole === "PLAYER") {
      const tokens = await OBR.scene.items.getItems(item => item.layer === "CHARACTER");
      const eligible = tokens.filter(token => {
        const sheet = token.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
        const grants = Array.isArray(token.metadata[EDIT_ACCESS_KEY])
          ? token.metadata[EDIT_ACCESS_KEY] as string[]
          : [];
        return Boolean(sheet && sheet.characterType === "PLAYER"
          && canAccessCharacterSheet(sheet, token.createdUserId, grants));
      });
      // A ficha principal definida pelo Mestre tem prioridade; depois, o token
      // criado pelo próprio jogador; por último, uma ficha autorizada.
      const assignedId = primarySheetAssignments[playerId] || "";
      const chosen = eligible.find(token => token.id === assignedId)
        || eligible.find(token => token.createdUserId === playerId)
        || eligible[0];
      if (chosen) {
        await animateViewportToWorldPoint(chosen.position);
        console.info("[Cicatrizes] Visão posicionada no personagem do jogador:", chosen.name);
        return;
      }
    } else {
      // Mestre: prioriza o token selecionado no momento em que abre o painel.
      try {
        const selection = await OBR.player.getSelection();
        const selectedId = selection && selection.length === 1 ? selection[0] : "";
        if (selectedId) {
          const items = await OBR.scene.items.getItems(item => item.id === selectedId && item.layer === "CHARACTER");
          if (items[0]) {
            await animateViewportToWorldPoint(items[0].position);
            return;
          }
        }
      } catch {
        // ignora seleção indisponível
      }
    }
    // Sem token acessível: abre no centro do mapa.
    const center = await getMapCenterWorldPoint();
    await animateViewportToWorldPoint(center);
  } catch (error) {
    console.warn("[Cicatrizes] Não foi possível posicionar a visão inicial:", error);
  }
}

/* =========================================================
   INTEGRAÇÃO OWLBEAR RODEO 2 SDK
========================================================= */
function initOwlbearSDK() {
  if (!OBR.isAvailable) return;

  OBR.onReady(async () => {
    obrReady = true;
    playerRole = await OBR.player.getRole();
    if (!IS_AUXILIARY_WINDOW && playerRole === "GM") initPressurePlateDragMode();
    const myCharactersTab = document.querySelector<HTMLButtonElement>('[data-tab="meus-personagens"]');
    if (myCharactersTab) myCharactersTab.hidden = playerRole === "GM";
    const groupsTab = document.querySelector<HTMLButtonElement>('[data-tab="grupo"]');
    if (groupsTab) groupsTab.hidden = false;

    if (!IS_AUXILIARY_WINDOW) {
      // A janela principal pode ser redimensionada pelo usuário e o Owlbear
      // pode restaurar o último tamanho ao reabrir. Reaplicar os limites a cada
      // abertura garante que a ficha abra sempre no tamanho grande configurado.
      const MAIN_ACTION_WIDTH = 2400;
      const MAIN_ACTION_HEIGHT = 1800;
      const applyMainActionSize = async (reason: string) => {
        try {
          await OBR.action.setWidth(MAIN_ACTION_WIDTH);
        } catch (error) {
          console.warn("[Cicatrizes] Não foi possível ajustar a largura do painel:", error);
        }
        try {
          await OBR.action.setHeight(MAIN_ACTION_HEIGHT);
        } catch (error) {
          console.warn("[Cicatrizes] Não foi possível ajustar a altura do painel:", error);
        }
        try {
          const [actualWidth, actualHeight] = await Promise.all([
            OBR.action.getWidth(),
            OBR.action.getHeight()
          ]);
          console.info(`[Cicatrizes] Dimensões do painel (${reason}):`, actualWidth, "x", actualHeight);
        } catch {
          // Dimensões indisponíveis neste ambiente.
        }
      };
      const applyMainActionSizeOnOpen = (reason: string) => {
        void applyMainActionSize(reason);
        // Reaplica após o término da animação de abertura do popover.
        window.setTimeout(() => void applyMainActionSize(`${reason}+180ms`), 180);
      };

      // Ao fechar a ficha pelo botão lateral (inclusive por clique fora),
      // encerra popovers auxiliares da extensão. Sem isso, um iframe auxiliar
      // pode continuar sobre a mesa e interceptar cliques nas ferramentas do Owlbear.
      OBR.action.onOpenChange((isOpen) => {
        if (isOpen) {
          applyMainActionSizeOnOpen("abertura");
          // O botão da extensão no topo abre a Action compacta do Owlbear.
          // Trocamos imediatamente pela mesma janela grande usada ao abrir a
          // ficha pelo token/botão lateral; se ela já estiver aberta, o clique
          // fecha a janela (alternando abrir/fechar).
          void toggleMainSheetPopoverFromAction("abertura");
          return;
        }
        const popoverIds = [
          HP_EDITOR_POPOVER_ID,
          `${EXT_ID}/attack-popover`,
          `${EXT_ID}/mesa-popover`,
          `${EXT_ID}/my-characters-popover`
        ];
        for (const popoverId of popoverIds) {
          void OBR.popover.close(popoverId).catch(() => {
            // Ignora popovers que já foram fechados pelo próprio Owlbear.
          });
        }
      });

      // manifest.json define limites máximos; a Action API ajusta o tamanho
      // efetivo do popover aberto. Aplicar aqui evita depender do tamanho padrão
      // escolhido pelo Owlbear ao carregar a extensão.
      applyMainActionSizeOnOpen("carregamento");
      // Se a Action já estiver aberta quando a página raiz terminar de
      // carregar, o evento de abertura pode ter ocorrido antes do listener.
      void (async () => {
        try {
          if (await OBR.action.isOpen()) await toggleMainSheetPopoverFromAction("abertura-inicial");
        } catch {
          // Sem Action disponível neste ambiente.
        }
      })();
    }

    const pill = document.getElementById("obr-status-pill");
    if (pill) {
      pill.textContent = "Owlbear Conectado";
      pill.classList.add("connected");
    }

    try {
      playerRole = await OBR.player.getRole();
      playerName = await OBR.player.getName();
      playerId = await OBR.player.getId();
      const joinRoomMetadata = await OBR.room.getMetadata();
      primarySheetAssignments = (await readSharedValue(ROOM_PRIMARY_SHEETS_KEY, joinRoomMetadata) || {}) as Record<string,string>;
      updateGmButtonVisibility();
      if (IS_MAIN_SHEET_WINDOW && !actionRedirectedToMainPopover) await focusInitialViewOnOpen();
      if (currentTab === "mesa" || currentTab === "mestre" || currentTab === "bestiary" || currentTab === "itens") renderTabContent();
    } catch {
      // fallback
    }

    // Metadados de nome tornam a lista de destinatários legível para os demais jogadores.
    // A inscrição do canal é independente para continuar recebendo mesmo se a gravação falhar.
    try {
      await OBR.player.setMetadata({ [PLAYER_META_KEY]: { name: playerName } });
    } catch (error) {
      console.warn("[Cicatrizes] Não foi possível publicar o nome do jogador para transferências.", error);
    }
    void refreshTradeParty();
    OBR.party.onChange(() => void refreshTradeParty());
    const refreshRoomPlayers = async () => {
      try {
        const players = await OBR.party.getPlayers();
        roomPlayers = players.map(player => ({ id: player.id, name: player.name || "Jogador sem nome" })).sort((a,b) => a.name.localeCompare(b.name, "pt-BR"));
        if (playerRole === "GM" && (currentTab === "grupo" || currentTab === "bestiary" || currentTab === "mestre")) renderTabContent();
      } catch (error) { console.warn("[Cicatrizes] Não foi possível listar os jogadores da sala:", error); }
    };
    void refreshRoomPlayers();
    OBR.party.onChange(() => void refreshRoomPlayers());
    OBR.broadcast.onMessage(TRADE_CHANNEL, (event) => void receiveTrade(event.data));
  OBR.broadcast.onMessage(CARAVAN_TRANSFER_CHANNEL, (event) => void receiveCaravanTransfer(event.data));

    if (!IS_AUXILIARY_WINDOW) {
      const iconUrl = new URL("./icon.svg?v=0.23.17", window.location.href).href;

      // Atalho da Mesa permanece separado da navegação da ficha.
      // A aba GRUPOS voltou a integrar a própria ficha; não há mais popover exclusivo.
      const openedParams = new URLSearchParams(window.location.search);
      const openedTab = openedParams.get("tab");
      if (openedTab !== "mesa" && openedTab !== "meus-personagens" && openedTab !== "bestiary") {
        await OBR.tool.create({
          id: `${EXT_ID}/mesa-shortcut`,
          icons: [{ icon: iconUrl, label: "Abrir Mesa Cicatrizes" }],
          onClick(_context, elementId) {
            const mesaUrl = new URL("./index.html", window.location.href);
            mesaUrl.searchParams.set("tab", "mesa");
            const popoverId = `${EXT_ID}/mesa-popover`;
            mesaUrl.searchParams.set("popoverId", popoverId);
            void OBR.popover.open({
              id: popoverId,
              url: mesaUrl.toString(),
              width: 1600,
              height: 1400,
              anchorElementId: elementId,
              anchorOrigin: { horizontal: "CENTER", vertical: "BOTTOM" },
              transformOrigin: { horizontal: "CENTER", vertical: "TOP" }
            });
            return false;
          }
        });
      }

      // Janela independente do bestiário, disponível somente para o Mestre.
      if (playerRole === "GM" && openedTab !== "bestiary") {
        await OBR.tool.create({
          id: `${EXT_ID}/bestiary-shortcut`,
          icons: [{ icon: iconUrl, label: "Mestre & Bestiário" }],
          onClick(_context, elementId) {
            const windowId = `${EXT_ID}/bestiary-modal/${crypto.randomUUID()}`;
            const url = new URL("./index.html", window.location.href);
            url.searchParams.set("tab", "bestiary");
            url.searchParams.set("windowId", windowId);
            void OBR.modal.open({
              id: windowId,
              url: url.toString(),
              width: 1420,
              height: 900
            }).catch(error => console.error("[Cicatrizes] Não foi possível abrir outra janela do Mestre:", error));
            return false;
          }
        });
      }

      // Biblioteca pessoal dos jogadores: botão próprio na barra de ferramentas,
      // ao lado do acesso principal à ficha. O GM não recebe este atalho.
      if (playerRole !== "GM" && openedTab !== "meus-personagens" && openedTab !== "bestiary") {
        await OBR.tool.create({
          id: `${EXT_ID}/my-characters-shortcut`,
          icons: [{ icon: iconUrl, label: "Meus Personagens" }],
          onClick(_context, elementId) {
            const charactersUrl = new URL("./index.html", window.location.href);
            charactersUrl.searchParams.set("tab", "meus-personagens");
            const popoverId = `${EXT_ID}/my-characters-popover`;
            charactersUrl.searchParams.set("popoverId", popoverId);
            void OBR.popover.open({
              id: popoverId,
              url: charactersUrl.toString(),
              width: 1300,
              height: 1100,
              anchorElementId: elementId,
              anchorOrigin: { horizontal: "CENTER", vertical: "BOTTOM" },
              transformOrigin: { horizontal: "CENTER", vertical: "TOP" }
            });
            return false;
          }
        });
      }

      // Um único comando de batalha alterna o estado do token selecionado.
      // Mantê-lo separado do menu de ficha evita callbacks concorrentes.
      await OBR.contextMenu.create({
        id: `${EXT_ID}/battle-context-menu`,
        icons: [
          {
            icon: iconUrl,
            label: "Iniciar combate",
            filter: {
              roles: ["GM"],
              every: [
                { key: "layer", value: "CHARACTER" },
                { key: ["metadata", COMBAT_META_KEY], value: undefined }
              ]
            }
          },
          {
            icon: iconUrl,
            label: "Sair do combate",
            filter: {
              roles: ["GM"],
              every: [{ key: "layer", value: "CHARACTER" }]
            }
          }
        ],
        async onClick(context) {
          if (playerRole !== "GM" || context.items.length === 0) return;
          const allInBattle = context.items.every(item => item.metadata[COMBAT_META_KEY] !== undefined);
          await OBR.scene.items.updateItems(context.items, items => {
            for (const item of items) {
              if (allInBattle) delete item.metadata[COMBAT_META_KEY];
              else item.metadata[COMBAT_META_KEY] = { addedAt: Date.now() };
            }
          });
          await refreshSceneTokens();
        }
      });

      // Abre a ficha do token diretamente pelo menu de contexto.
      // A permissão é revalidada no momento do clique para impedir acesso a NPCs
      // ou personagens de outros jogadores após alterações de propriedade.
      await OBR.contextMenu.create({
        id: `${EXT_ID}/open-sheet-context-menu`,
        icons: [{
          icon: iconUrl,
          label: "Abrir ficha Cicatrizes",
          filter: { max: 1, every: [{ key: "layer", value: "CHARACTER" }] }
        }],
        async onClick(context) {
          const token = context.items.find(item => item.layer === "CHARACTER");
          if (!token) return;
          const sheet = token.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
          const grants = Array.isArray(token.metadata[EDIT_ACCESS_KEY])
            ? token.metadata[EDIT_ACCESS_KEY] as string[]
            : [];
          if (!sheet || !canAccessCharacterSheet(sheet, token.createdUserId, grants)) {
            showSimpleToast("Acesso negado", "Você não tem permissão para abrir a ficha deste token. Apenas o Mestre, o proprietário ou jogadores autorizados podem acessá-la.");
            return;
          }
          void focusViewportOnToken(token.id);
          const sheetUrl = new URL("./index.html", window.location.href);
          sheetUrl.searchParams.set("tokenId", token.id);
          sheetUrl.searchParams.set("tab", "base");
          const popoverId = `${EXT_ID}/token-sheet-popover`;
          sheetUrl.searchParams.set("popoverId", popoverId);
          await OBR.popover.open({
            id: popoverId,
            url: sheetUrl.toString(),
            width: 1500,
            height: 1350,
            anchorElementId: token.id,
            anchorOrigin: { horizontal: "CENTER", vertical: "BOTTOM" },
            transformOrigin: { horizontal: "CENTER", vertical: "TOP" }
          });
        }
      });

      // Controles de HP vinculados diretamente ao token selecionado.
      await OBR.contextMenu.create({
        id: `${EXT_ID}/hp-bar-context-menu`,
        icons: [
          {
            icon: iconUrl,
            label: "Mostrar barra de vida",
            filter: { roles: ["GM"], every: [
              { key: "layer", value: "CHARACTER" },
              { key: ["metadata", TOKEN_META_KEY, "showHpBar"], value: undefined }
            ] }
          },
          {
            icon: iconUrl,
            label: "Mostrar barra de vida",
            filter: { every: [
              { key: "layer", value: "CHARACTER" },
              { key: ["metadata", TOKEN_META_KEY, "showHpBar"], value: false }
            ] }
          },
          {
            icon: iconUrl,
            label: "Ocultar barra de vida",
            filter: { every: [
              { key: "layer", value: "CHARACTER" },
              { key: ["metadata", TOKEN_META_KEY, "showHpBar"], value: true }
            ] }
          }
        ],
        async onClick(context) {
          if (playerRole !== "GM" || context.items.length === 0) return;
          const allVisible = context.items.every(item => {
            const sheet = item.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
            return sheet?.showHpBar === true;
          });
          await OBR.scene.items.updateItems(context.items, items => {
            for (const item of items) {
              const raw = item.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
              if (!raw) continue;
              const updated = hydrateCharacter(raw);
              updated.showHpBar = !allVisible;
              item.metadata[TOKEN_META_KEY] = JSON.parse(JSON.stringify(updated));
            }
          });
          await syncAllHpBars();
          await refreshSceneTokens();
          broadcastHpBarRefresh();
        }
      });

      await OBR.contextMenu.create({
        id: `${EXT_ID}/hp-edit-context-menu`,
        icons: [{
          icon: iconUrl,
          label: "Editar HP",
          filter: {
            max: 1,
            every: [{ key: "layer", value: "CHARACTER" }]
          }
        }],
        async onClick(context) {
          const token = context.items.find(item => item.layer === "CHARACTER");
          if (!token) return;
          const sheet = token.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
          if (!sheet) { showSimpleToast("Ficha ausente", "Este token não possui ficha Cicatrizes."); return; }
          if (playerRole !== "GM" && !canAccessCharacterSheet(sheet, token.createdUserId, Array.isArray(token.metadata[EDIT_ACCESS_KEY]) ? token.metadata[EDIT_ACCESS_KEY] as string[] : [])) {
            showSimpleToast("Acesso negado", "Você só pode editar o HP do seu próprio personagem. NPCs e personagens de outros jogadores são exclusivos do Mestre.");
            return;
          }
          const editorUrl = new URL("./index.html", window.location.href);
          editorUrl.searchParams.set("hpEditor", "1");
          editorUrl.searchParams.set("tokenId", token.id);
          await OBR.popover.open({
            id: HP_EDITOR_POPOVER_ID,
            url: editorUrl.toString(),
            width: 290,
            height: 190,
            anchorElementId: token.id,
            anchorOrigin: { horizontal: "CENTER", vertical: "BOTTOM" },
            transformOrigin: { horizontal: "CENTER", vertical: "TOP" }
          });
        }
      });

      // O acesso VER SERVIÇOS é liberado pelo marcador persistente no próprio token mercador.
      await OBR.contextMenu.create({
        id: `${EXT_ID}/merchant-context-menu`,
        icons: [
          { icon: iconUrl, label: "CRIAR MERCADOR", filter: { roles: ["GM"], max: 1, every: [{ key: "layer", value: "CHARACTER" }, { key: ["metadata", TOKEN_META_KEY, "characterType"], value: "NPC" }, { key: ["metadata", `${EXT_ID}/merchant-enabled`], value: undefined }] } },
          { icon: iconUrl, label: "VER SERVIÇOS", filter: { max: 1, every: [{ key: "layer", value: "CHARACTER" }, { key: ["metadata", `${EXT_ID}/merchant-enabled`], value: true }] } }
        ],
        async onClick(context) {
          const token = context.items.find(item => item.layer === "CHARACTER");
          if (!token) return;
          const isMerchant = token.metadata[`${EXT_ID}/merchant-enabled`] === true;
          if (playerRole !== "GM" && !isMerchant) return;
          if (!isMerchant && playerRole === "GM") {
            await OBR.scene.items.updateItems([token.id], items => {
              for (const item of items) item.metadata[`${EXT_ID}/merchant-enabled`] = true;
            });
          }
          const url = new URL("./merchant.html", window.location.href);
          url.searchParams.set("tokenId", token.id);
          const windowId = `${EXT_ID}/merchant-modal/${crypto.randomUUID()}`;
          url.searchParams.set("windowId", windowId);
          await OBR.modal.open({ id: windowId, url: url.toString(), width: 820, height: 820 });
        }
      });

      // PROPs: o próprio token oferece acesso ao conteúdo do baú.
      await OBR.contextMenu.create({
        id: `${EXT_ID}/prop-chest-context-menu`,
        icons: [{ icon: iconUrl, label: "Abrir / configurar baú", filter: { max: 1, every: [{ key: "layer", value: "PROP" }] } }],
        async onClick(context) {
          const prop = context.items.find(item => item.layer === "PROP");
          if (!prop) return;
          const isChest = prop.metadata[CHEST_META_KEY] === true;
          if (!isChest && playerRole !== "GM") return;
          if (!isChest) await OBR.scene.items.updateItems([prop.id], drafts => { for (const draft of drafts) { draft.metadata[CHEST_META_KEY] = true; draft.metadata[CHEST_DATA_KEY] = { itemId: prop.id, name: prop.name || "Baú", description: "", items: [], updatedAt: Date.now() }; } });
          // Jogadores só abrem baús com o token principal e quando ele está adjacente ao baú.
          if (playerRole !== "GM") {
            try {
              const [latestRoom, characterTokens] = await Promise.all([
                OBR.room.getMetadata(),
                OBR.scene.items.getItems(item => item.layer === "CHARACTER")
              ]);
              const mapping = (await readSharedValue(ROOM_PRIMARY_SHEETS_KEY, latestRoom) || primarySheetAssignments || {}) as Record<string, string>;
              const primaryToken = resolvePrimaryCharacterToken(characterTokens, mapping, playerId, playerName);
              if (!primaryToken) {
                showSimpleToast("Ficha principal necessária", "Peça ao Mestre para definir sua ficha principal antes de abrir baús.");
                return;
              }
              const adjacent = await tokensAreAdjacent(primaryToken, prop);
              if (!adjacent) {
                showSimpleToast("Aproxime-se do baú", "Seu token principal precisa estar adjacente ao baú para abri-lo.");
                return;
              }
            } catch (error) {
              console.error("[Cicatrizes] Não foi possível validar a proximidade do baú:", error);
              showSimpleToast("Não foi possível validar a distância", "Tente novamente com o token principal próximo ao baú.");
              return;
            }
          }
          const url = new URL("./chest.html", window.location.href);
          url.searchParams.set("itemId", prop.id);
          const windowId = `${EXT_ID}/chest-window/${prop.id}/${crypto.randomUUID()}`;
          url.searchParams.set("windowId", windowId);
          await OBR.modal.open({ id: windowId, url: url.toString(), width: 760, height: 820 });
        }
      });
      // Transforma um token de personagem em baú (saque) com os itens e moedas que carregava.
      await OBR.contextMenu.create({
        id: `${EXT_ID}/loot-context-menu`,
        icons: [{
          icon: iconUrl,
          label: "Transformar em saque (baú)",
          filter: { roles: ["GM"], max: 1, every: [{ key: "layer", value: "CHARACTER" }] }
        }],
        async onClick(context) {
          if (playerRole !== "GM") return;
          const token = context.items.find(item => item.layer === "CHARACTER");
          if (!token) return;
          const rawSheet = token.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
          const sheet = rawSheet ? hydrateCharacter(rawSheet) : null;
          const carried = Array.isArray(sheet?.items) ? sheet!.items : [];
          const chestItems = carried
            .filter(entry => entry && typeof entry.name === "string" && entry.name.trim())
            .map(entry => {
              const template = JSON.parse(JSON.stringify(entry)) as Partial<ItemEntry>;
              delete template.id;
              return {
                id: crypto.randomUUID(),
                name: entry.name.trim().slice(0, 120),
                qty: Math.max(1, Math.floor(Number(entry.qty) || 1)),
                notes: String(entry.notes || "").slice(0, 400),
                itemData: template
              };
            });
          const rawCoins = sheet?.coins as Partial<Record<"pl" | "po" | "pp" | "pc", number>> | undefined;
          const coins = {
            pl: Math.max(0, Math.floor(Number(rawCoins?.pl) || 0)),
            po: Math.max(0, Math.floor(Number(rawCoins?.po) || 0)),
            pp: Math.max(0, Math.floor(Number(rawCoins?.pp) || 0)),
            pc: Math.max(0, Math.floor(Number(rawCoins?.pc) || 0))
          };
          const characterName = String(sheet?.name || token.name || "Token").trim();
          const chest = {
            itemId: token.id,
            name: token.name || characterName || "Saque",
            description: sheet ? `Saque deixado por ${characterName}${sheet.race ? ` (${sheet.race})` : ""}.` : "Saque convertido de um token.",
            items: chestItems,
            coins,
            locked: false,
            updatedAt: Date.now()
          };
          try {
            await OBR.scene.items.updateItems([token.id], drafts => {
              for (const draft of drafts) {
                draft.layer = "PROP";
                draft.metadata[CHEST_META_KEY] = true;
                draft.metadata[CHEST_DATA_KEY] = chest;
                delete draft.metadata[TOKEN_META_KEY];
                delete draft.metadata[COMBAT_META_KEY];
                delete draft.metadata[EDIT_ACCESS_KEY];
              }
            });
            await refreshSceneTokens();
            const itemCount = chestItems.reduce((sum, entry) => sum + entry.qty, 0);
            const coinTotal = coins.pl + coins.po + coins.pp + coins.pc;
            showSimpleToast(
              "Token transformado em saque",
              `${characterName} agora é um baú com ${chestItems.length} ${chestItems.length === 1 ? "tipo de item" : "tipos de item"}${itemCount ? ` (${itemCount} unidades)` : ""}${coinTotal ? ` e ${coinTotal} moedas` : ""}.`
            );
            const url = new URL("./chest.html", window.location.href);
            url.searchParams.set("itemId", token.id);
            const windowId = `${EXT_ID}/chest-window/${token.id}/${crypto.randomUUID()}`;
            url.searchParams.set("windowId", windowId);
            await OBR.modal.open({ id: windowId, url: url.toString(), width: 760, height: 820 });
          } catch (error) {
            console.error("[Cicatrizes] Não foi possível transformar o token em saque:", error);
            showSimpleToast("Falha ao transformar", "Não foi possível converter o token em baú. Verifique as permissões da cena.");
          }
        }
      });
      await OBR.contextMenu.create({
        id: `${EXT_ID}/attack-context-menu`,
        icons: [{ icon: iconUrl, label: "ATACAR", filter: { max: 1, every: [{ key: "layer", value: "CHARACTER" }] } }],
        async onClick(context) {
          const token = context.items.find(item => item.layer === "CHARACTER");
          if (!token) return;
          const sheet = token.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
          if (!sheet) { showSimpleToast("Ficha ausente", "Este token ainda não possui uma ficha Cicatrizes."); return; }
          if (playerRole !== "GM" && !canAccessCharacterSheet(sheet, token.createdUserId, Array.isArray(token.metadata[EDIT_ACCESS_KEY]) ? token.metadata[EDIT_ACCESS_KEY] as string[] : [])) {
            showSimpleToast("Acesso negado", "Você só pode usar os ataques do token vinculado a você."); return;
          }
          const attackUrl = new URL("./index.html", window.location.href);
          attackUrl.searchParams.set("attackEditor", "1"); attackUrl.searchParams.set("tokenId", token.id);
          await OBR.popover.open({ id: `${EXT_ID}/attack-popover`, url: attackUrl.toString(), width: 440, height: 680,
            anchorElementId: token.id, anchorOrigin: { horizontal: "CENTER", vertical: "BOTTOM" },
            transformOrigin: { horizontal: "CENTER", vertical: "TOP" } });
        }
      });
      // v0.23.14: mecanismos/placas de pressão são editados por forma desenhada,
      // em janela própria aberta pelo menu de contexto daquela forma.
      if (playerRole === "GM") {
        await OBR.contextMenu.create({
          id: `${EXT_ID}/mechanism-context-menu`,
          icons: [{ icon: iconUrl, label: "Mecanismo / placa de pressão", filter: { roles: ["GM"], max: 1, every: [{ key: "layer", value: "DRAWING" }] } }],
          async onClick(context) {
            const shape = context.items.find(item => isPlateShapeItem(item));
            if (!shape) {
              showSimpleToast("Forma incompatível", "Use uma forma de desenho (retângulo, círculo, curva, caminho ou linha) para criar uma placa de pressão.");
              return;
            }
            const url = new URL("./index.html", window.location.href);
            url.searchParams.set("mechanism", "1");
            url.searchParams.set("shapeId", shape.id);
            await OBR.popover.open({
              id: MECHANISM_POPOVER_ID,
              url: url.toString(),
              width: 470,
              height: 700,
              anchorElementId: shape.id,
              anchorOrigin: { horizontal: "CENTER", vertical: "BOTTOM" },
              transformOrigin: { horizontal: "CENTER", vertical: "TOP" }
            });
          }
        });
      }
    } // fim dos registros globais (somente na página raiz da Action)

    const params = new URLSearchParams(window.location.search);
    const paramToken = params.get("tokenId");
    const selection = await OBR.player.getSelection();
    if (paramToken) {
      activeTokenId = paramToken;
    } else if (selection && selection.length > 0) {
      activeTokenId = selection[0];
    }
    OBR.scene.items.onChange((items) => {
      lastSharedSceneItems = items;
      // O texto exibido sobre o token é a fonte prioritária para o nome da ficha.
      void syncSheetNamesFromTokenText(items);

      // Cada token recebe sua própria ficha em branco assim que aparece na cena.
      // O controle de pendências evita duas atualizações simultâneas para o mesmo token.
      void ensureCharacterSheets(items).then((created) => {
        if (created) void refreshSceneTokens();
      });

      void enforceTurnMovement(items);
      void syncCombatTurnLocks();
      if (playerRole === "GM") {
        scheduleAutomaticLifeConditions();
        const plateSceneChange = syncPressurePlateSceneItems(items);
        if ((plateSceneChange.shapesChanged || plateSceneChange.targetsChanged) && currentTab === "mestre") schedulePressurePlateRender();
        queuePressurePlateCheck(items);
      }
      void checkAutomaticMechanisms(items);
      void syncConditionLabels(items);
      const characterItems = items.filter((item) => item.layer === "CHARACTER");
      // Inclui permissões na assinatura: todos os clientes reavaliam o acesso quando o Mestre concede ou revoga um jogador.
      const signature = JSON.stringify(characterItems.map((item) => {
        const sheet = item.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
        // Barras e marcadores estão anexados ao token e acompanham movimento,
        // escala e rotação nativamente. Não sincronizar a ficha a cada frame
        // de arraste evita uma fila de atualizações concorrentes e flicker.
        return [item.id, item.name, getTokenText(item), item.createdUserId, sheet?.name, sheet?.hpCurrent, sheet ? calculateDerivedStats(sheet).hpMax : null, sheet?.hideHpBarForPlayers, sheet?.showHpBar, sheet?.characterType, JSON.stringify(item.metadata[EDIT_ACCESS_KEY] || []), item.metadata[COMBAT_META_KEY] !== undefined, item.metadata[TOKEN_GROUP_KEY] === true, JSON.stringify(item.metadata[TOKEN_CONDITIONS_KEY] || [])];
      }).sort((a, b) => String(a[0]).localeCompare(String(b[0]))));
      if (signature !== lastSceneCharacterSignature) {
        lastSceneCharacterSignature = signature;
        void refreshSceneTokens();
      }
    });

    // Também cobre tokens que já estavam na sala antes de abrir a extensão.
    const initialSceneItems = await OBR.scene.items.getItems();
    lastSharedSceneItems = initialSceneItems;
    if (playerRole === "GM") {
      try { primePressurePlates(initialSceneItems); } catch (error) { console.warn("[Cicatrizes] Falha ao preparar as placas de pressão:", error); }

      // v0.23.16: durante o arraste o Owlbear atualiza a camada local antes de
      // soltar o token. Misturar essas posicoes com a cena compartilhada permite
      // acionar a placa assim que o token passa por cima, sem precisar soltar.
      try {
        (OBR.scene as unknown as { local?: { onChange?: (cb: (items: Item[]) => void) => void } }).local?.onChange?.((localItems) => {
          if (playerRole !== "GM" || !pressurePlatePrimed || !Array.isArray(localItems)) return;
          const localById = new Map(localItems.map(item => [item.id, item]));
          const merged = lastSharedSceneItems.map(item => localById.get(item.id) || item);
          for (const localItem of localItems) {
            if (!lastSharedSceneItems.some(item => item.id === localItem.id)) merged.push(localItem);
          }
          queuePressurePlateCheck(merged);
        });
      } catch { /* SDK sem evento local de arraste */ }
    }
    const initialTokens = await OBR.scene.items.getItems((item: Item) => item.layer === "CHARACTER");
    await ensureCharacterSheets(initialTokens);
    for (const token of initialTokens) lastKnownTokenPositions.set(token.id, { ...token.position });
    await refreshSceneTokens();

    const meta = await OBR.room.getMetadata();
    await loadCombatTurnState(meta as Record<string, unknown>, true);
    // Re-renderiza a aba já aberta (ex.: janela de iniciativa) com o estado
    // de turno persistido na sala/cena lido no boot.
    if (currentTab === "mesa" || currentTab === "iniciativa") renderTabContent();
    void syncActiveTurnHighlight();
    void syncCombatTurnLocks();
    await syncConditionLabels(initialTokens);
    scheduleAutomaticLifeConditions();
    const initialLog = await readSharedValue(ROOM_LOG_KEY, meta);
    if (Array.isArray(initialLog)) {
      rollLog = initialLog as RollLogEntry[];
      updateLogBadge();
    }
    const initialAudit = await readSharedValue(ROOM_AUDIT_KEY, meta);
    if (Array.isArray(initialAudit)) {
      auditLog = initialAudit as SheetAuditEntry[];
      saveLocalAudit(auditLog);
    }
    const sharedBackendUrl = meta[ROOM_BACKEND_URL_KEY];
    if (typeof sharedBackendUrl === "string" && /^https:\/\//i.test(sharedBackendUrl)) localStorage.setItem(STORAGE_BACKEND_URL, sharedBackendUrl.replace(/\/$/, ""));
    if (currentTab === "bestiary") void loadDynamicBestiaryOptions();
    const storedGroups = await readSharedValue(ROOM_SAVED_GROUPS_KEY, meta);
    if (Array.isArray(storedGroups)) {
      savedGroupRosters = storedGroups as SavedGroupRoster[];
      selectedSavedGroupId = savedGroupRosters[0]?.id || "";
      if (currentTab === "meus-personagens") renderTabContent();
      // Migração v0.23.14: libera o limite de 16 kB da sala movendo grupos
      // grandes para o metadata da cena (fica apenas um ponteiro na sala).
      // v0.23.16: só migra quando a sala ainda guarda o valor inteiro; se ela
      // já tem o ponteiro (ou os grupos já vieram da cena), não regrava nada
      // a cada abertura — regravar grupos enormes no boot era o que derrubava
      // a conexão da cena com "4002 Decode error".
      if (playerRole === "GM" && roomNeedsScopedMigration(ROOM_SAVED_GROUPS_KEY, meta as Record<string, unknown>)) {
        void persistSharedValue(ROOM_SAVED_GROUPS_KEY, savedGroupRosters).catch(() => {});
      }
    }
    // Recupera os modelos do GitHub ao entrar em qualquer sala; não depende da metadata local.
    void restoreSavedGroupsFromGithub(false);
    const hpBarSettings = await readSharedValue(ROOM_HP_BAR_SETTINGS_KEY, meta) as { hideForPlayers?: boolean } | undefined;
    hideHpBarsForPlayers = hpBarSettings?.hideForPlayers === true;

    const handleMetadataChange = () => scheduleSharedStateRefresh();
    OBR.room.onMetadataChange(handleMetadataChange);
    try { (OBR.scene as any)?.onMetadataChange?.(handleMetadataChange); } catch { /* SDK sem metadata de cena */ }
    try { OBR.scene.onReadyChange((ready) => { if (ready) scheduleSharedStateRefresh(); }); } catch { /* opcional */ }

    OBR.broadcast.onMessage(BROADCAST_CHANNEL, (event) => {
      const entry = event.data as RollLogEntry;
      if (!entry || !entry.label) return;
      showRollToast(entry);

      // A instância do Mestre recebe as rolagens dos demais participantes
      // e as encaminha ao Discord. O ID impede duplicar a rolagem do próprio GM.
      if (playerRole === "GM" && !discordForwardedRollIds.has(entry.id) && acquireDiscordRelay()) {
        rememberDiscordForwardedRoll(entry.id);
        void sendRollToDiscord(entry);
      }
    });

    // Seleção de ficha enviada pelo menu de contexto para o popover já aberto.
    OBR.broadcast.onMessage(HP_BAR_REFRESH_CHANNEL, () => {
      void syncAllHpBars();
    });

    // Shift+Espaço global (v0.23.9): a página de fundo envia este comando local
    // quando o atalho é pressionado com o foco no mapa ou fora da ficha, então
    // a janela aberta (principal ou compacta) alterna em qualquer direção.
    const compactLeftWindow = PAGE_QUERY.get("compactLeft") === "1";
    const mainSheetWindow = IS_MAIN_SHEET_WINDOW;
    if (compactLeftWindow || mainSheetWindow) {
      OBR.broadcast.onMessage(COMPACT_LEFT_COMMAND_CHANNEL, (event) => {
        const data = event.data as { cmd?: string; target?: string; at?: number } | undefined;
        if (data?.cmd !== "toggle-compact-left") return;
        const wantsMain = data.target === "main";
        // A página raiz redireciona o botão do topo para o popover grande e
        // deixa de responder como janela principal enquanto estiver oculta.
        if (!compactLeftWindow && actionRedirectedToMainPopover) return;
        // Cada janela só responde ao comando que a corresponde: a principal abre
        // a compacta; a compacta reabre a principal e se fecha. Assim uma janela
        // antiga ainda carregada não desfaz a troca.
        if (compactLeftWindow !== wantsMain) return;
        const now = Date.now();
        if (typeof data.at === "number" && Math.abs(now - data.at) > 2500) return;
        if (now - lastCompactLeftCommandAt < 220) return;
        lastCompactLeftCommandAt = now;
        void toggleCompactLeftSheet();
      });
    }

    OBR.broadcast.onMessage(PLATE_EVENT_CHANNEL, (event) => {
      const data = event.data as { senderId?: string; title?: string; message?: string } | undefined;
      if (!data || data.senderId === EXTENSION_INSTANCE_ID) return;
      showSimpleToast(data.title || "Placa de pressão", data.message || "Placa acionada.");
    });

    OBR.broadcast.onMessage(SHEET_SELECT_CHANNEL, (event) => {
      const data = event.data as { tokenId?: string } | undefined;
      if (data?.tokenId) void activateTokenFromContext(data.tokenId);
    });

    // Fichas de grupo salvas por jogadores (sem token): o Mestre consolida a
    // metadata da sala com a versão recebida e atualiza as cópias na cena.
    OBR.broadcast.onMessage(SHEET_SYNC_CHANNEL, (event) => {
      void receiveSavedGroupSheetSync(event.data);
    });

    // Sincronização ao vivo da ficha aberta (v0.23.0): broadcast + SSE do backend.
    OBR.broadcast.onMessage(SHEET_LIVE_CHANNEL, (event) => {
      receiveLiveSheetEdit(event.data);
    });
    // Jogador pede ao Mestre para encerrar o próprio turno (o Mestre valida
    // que o solicitante participa do grupo ativo antes de avançar).
    OBR.broadcast.onMessage(COMBAT_TURN_REQUEST_CHANNEL, (event) => {
      if (playerRole !== "GM" || !combatTurnState.active) return;
      const data = event.data as { from?: string; prevRound?: number; prevGroupIndex?: number; round?: number; groupIndex?: number } | undefined;
      if (!data?.from) return;
      if (combatTurnState.round === data.round && combatTurnState.groupIndex === data.groupIndex) return;
      if (combatTurnState.round !== data.prevRound || combatTurnState.groupIndex !== data.prevGroupIndex) return;
      const active = combatTurnState.groups[combatTurnState.groupIndex] || [];
      const authorized = active.some(id => {
        const token = sceneTokens.find(t => t.id === id);
        if (!token) return false;
        return token.ownerId === data.from
          || (token.editAccessIds || []).includes(data.from!)
          || primarySheetAssignments[data.from!] === id;
      });
      if (!authorized) return;
      void advanceCombatTurn();
    });
    window.setTimeout(() => connectLiveBackend(), 350);

    // Retoma backups pendentes assim que o app Owlbear estiver pronto.
    window.setTimeout(() => { void flushPendingGroupBackups(); }, 3500);
  });
  window.addEventListener("online", () => { void flushPendingGroupBackups(); });
}


const INITIATIVE_HIGHLIGHT_KEY = `${EXT_ID}/initiative-highlight`;
const COMBAT_TURN_REQUEST_CHANNEL = `${EXT_ID}/combat-turn-request`;

function initiativeMembers(): InitiativeMember[] {
  return sceneTokens.filter(t => t.inBattle && t.hasSheet && t.sheet).map(t => ({
    id: t.id,
    name: t.name,
    npc: t.sheet!.characterType === "NPC",
    initiative: calculateDerivedStats(t.sheet!).iniciativa,
    ownerId: t.ownerId,
    editAccessIds: t.editAccessIds
  }));
}

/** Visão de iniciativa com nomes legíveis (texto do token/ficha), nunca UUID. */
function buildCombatInitiativeView() {
  const members = initiativeMembers();
  return buildInitiativeView({
    state: combatTurnState,
    members,
    nameOf: (id: string) => {
      const member = members.find(entry => entry.id === id);
      if (member?.name) return member.name;
      const token = sceneTokens.find(entry => entry.id === id);
      if (token?.name) return token.name;
      return "Token fora da cena";
    }
  });
}

function buildTurnGroups(): string[][] {
  return buildInitiativeGroups(initiativeMembers());
}

function accessibleTokenIdsForCurrentPlayer(): string[] {
  return sceneTokens
    .filter(t => t.hasSheet && canAccessCharacterSheet(t.sheet, t.ownerId, t.editAccessIds))
    .map(t => t.id);
}

const INITIATIVE_POPOVER_WIDTH = 440;
const INITIATIVE_POPOVER_HEIGHT = 640;
const INITIATIVE_POPOVER_COMPACT_WIDTH = 440;
const INITIATIVE_POPOVER_COMPACT_HEIGHT = 160;
/** Recuo extra à direita para a janela não cobrir as ferramentas laterais do Owlbear. */
const INITIATIVE_POPOVER_RIGHT_MARGIN = 72;
const COMPACT_LEFT_POPOVER_ID = `${EXT_ID}/compact-sheet-popover`;
const COMPACT_LEFT_WIDTH = 430;
const COMPACT_LEFT_STATE_KEY = "cicatrizes_compact_left_open_v1";
const MAIN_SHEET_STATE_KEY = "cicatrizes_main_sheet_open_v1";
const COMPACT_LEFT_COMMAND_CHANNEL = `${EXT_ID}/compact-left-command`;
let initiativeWindowCompact = false;
let actionRedirectInFlight = false;
let actionRedirectedToMainPopover = false;
let compactLeftToggleBusy = false;
let lastCompactLeftCommandAt = 0;

/**
 * Abre a janela principal da ficha no mesmo formato de popover grande usado
 * pela ficha do token. O botão da extensão no topo (Action) e o atalho
 * Shift+Espaço passam por aqui para que a janela não fique reduzida ao
 * tamanho do popover da Action.
 */
async function openMainSheetPopover(reason: string): Promise<boolean> {
  if (!OBR.isAvailable) return false;
  let viewportWidth = Math.max(0, Number(window.innerWidth) || 0);
  let viewportHeight = Math.max(0, Number(window.innerHeight) || 0);
  try {
    const [vw, vh] = await Promise.all([OBR.viewport.getWidth(), OBR.viewport.getHeight()]);
    if (Number.isFinite(vw) && vw > 0) viewportWidth = vw;
    if (Number.isFinite(vh) && vh > 0) viewportHeight = vh;
  } catch { /* usa dimensões locais como fallback */ }
  if (!viewportWidth) viewportWidth = 1280;
  if (!viewportHeight) viewportHeight = 800;
  const margin = 12;
  const width = Math.max(320, Math.floor(Math.min(1500, Math.max(320, viewportWidth - margin * 2))));
  const height = Math.max(480, Math.floor(Math.min(1350, Math.max(480, viewportHeight - margin * 2))));
  const left = Math.max(margin, Math.round((viewportWidth - width) / 2));
  const top = Math.max(margin, Math.round((viewportHeight - height) / 2));
  const url = new URL("./index.html", window.location.href);
  url.searchParams.set("mainSheet", "1");
  url.searchParams.set("popoverId", MAIN_SHEET_POPOVER_ID);
  const popover: {
    id: string;
    url: string;
    width: number;
    height: number;
    anchorReference: "POSITION";
    anchorPosition: { left: number; top: number };
    anchorOrigin: { horizontal: "LEFT"; vertical: "TOP" };
    transformOrigin: { horizontal: "LEFT"; vertical: "TOP" };
  } = {
    id: MAIN_SHEET_POPOVER_ID,
    url: url.toString(),
    width,
    height,
    anchorReference: "POSITION",
    anchorPosition: { left, top },
    anchorOrigin: { horizontal: "LEFT", vertical: "TOP" },
    transformOrigin: { horizontal: "LEFT", vertical: "TOP" }
  };
  try {
    await OBR.popover.open(popover);
  } catch (error) {
    // Se já existia um popover principal aberto, fecha e reabre atualizado.
    try { await OBR.popover.close(MAIN_SHEET_POPOVER_ID); } catch { /* ainda não aberto */ }
    try {
      await OBR.popover.open(popover);
    } catch (retryError) {
      console.error("[Cicatrizes] Não foi possível abrir a janela principal da ficha:", retryError || error);
      return false;
    }
  }
  console.info(`[Cicatrizes] Janela principal aberta (${reason}):`, width, "x", height);
  return true;
}

/** Verifica se a janela principal grande já está aberta no Owlbear. */
async function isMainSheetPopoverOpen(): Promise<boolean> {
  try {
    const width = await OBR.popover.getWidth(MAIN_SHEET_POPOVER_ID);
    if (typeof width === "number") return Number.isFinite(width) && width > 0;
  } catch {
    // Popover inexistente/fechado pode gerar erro em algumas versões.
  }
  return false;
}

/**
 * Alterna a janela principal grande ao clicar no botão da extensão no topo
 * (Action): se estiver fechada, abre; se estiver aberta, fecha. Nos dois casos
 * a Action pequena é fechada em seguida.
 */
async function toggleMainSheetPopoverFromAction(reason: string): Promise<void> {
  if (actionRedirectInFlight) return;
  actionRedirectInFlight = true;
  try {
    if (await isMainSheetPopoverOpen()) {
      try {
        await OBR.popover.close(MAIN_SHEET_POPOVER_ID);
      } catch (error) {
        console.warn("[Cicatrizes] Não foi possível fechar a janela principal da ficha:", error);
      }
      actionRedirectedToMainPopover = true;
      try {
        await OBR.action.close();
      } catch (error) {
        console.warn("[Cicatrizes] Não foi possível fechar a Action após fechar a janela principal:", error);
      }
      return;
    }
    const opened = await openMainSheetPopover(reason);
    if (!opened) {
      actionRedirectedToMainPopover = false;
      return;
    }
    actionRedirectedToMainPopover = true;
    try {
      await OBR.action.close();
    } catch (error) {
      console.warn("[Cicatrizes] Não foi possível fechar a Action após abrir a janela principal:", error);
    }
  } finally {
    actionRedirectInFlight = false;
  }
}

/** Abre uma janela compacta da ficha fixa no lado esquerdo da tela, no layout mobile. */
async function openCompactLeftSheet() {
  if (!obrReady) return;
  let viewportWidth = window.innerWidth;
  let viewportHeight = window.innerHeight;
  try {
    const [vw, vh] = await Promise.all([OBR.viewport.getWidth(), OBR.viewport.getHeight()]);
    if (Number.isFinite(vw) && vw > 0) viewportWidth = vw;
    if (Number.isFinite(vh) && vh > 0) viewportHeight = vh;
  } catch { /* usa dimensões locais como fallback */ }
  const width = Math.max(320, Math.min(COMPACT_LEFT_WIDTH, viewportWidth - 24));
  const margin = 12;
  const topOffset = 72;
  const height = Math.max(420, Math.min(1400, viewportHeight - topOffset - margin));
  const left = margin;
  const top = Math.max(margin, Math.min(topOffset, viewportHeight - height - margin));
  const url = new URL("./index.html", window.location.href);
  url.searchParams.set("compactLeft", "1");
  url.searchParams.set("popoverId", COMPACT_LEFT_POPOVER_ID);
  if (activeTokenId) url.searchParams.set("tokenId", activeTokenId);
  if (currentTab && currentTab !== "bestiary" && currentTab !== "iniciativa") url.searchParams.set("tab", currentTab);
  const popover: {
    id: string;
    url: string;
    width: number;
    height: number;
    anchorReference: "POSITION";
    anchorPosition: { left: number; top: number };
    anchorOrigin: { horizontal: "LEFT"; vertical: "TOP" };
    transformOrigin: { horizontal: "LEFT"; vertical: "TOP" };
    disableClickAway: boolean;
  } = {
    id: COMPACT_LEFT_POPOVER_ID,
    url: url.toString(),
    width,
    height,
    anchorReference: "POSITION",
    anchorPosition: { left, top },
    anchorOrigin: { horizontal: "LEFT", vertical: "TOP" },
    transformOrigin: { horizontal: "LEFT", vertical: "TOP" },
    disableClickAway: true
  };
  try {
    await OBR.popover.open(popover);
  } catch (error) {
    try { await OBR.popover.close(COMPACT_LEFT_POPOVER_ID); } catch { /* ainda não aberto */ }
    await OBR.popover.open(popover);
  }
  try { localStorage.setItem(COMPACT_LEFT_STATE_KEY, "1"); } catch { /* armazenamento indisponível */ }
  // Só fecha a janela atual depois que a compacta abriu, para não interromper este script.
  const currentPopoverId = PAGE_QUERY.get("popoverId");
  if (currentPopoverId && currentPopoverId !== COMPACT_LEFT_POPOVER_ID) {
    try { await OBR.popover.close(currentPopoverId); } catch { /* já fechado */ }
  } else if (!currentPopoverId) {
    try { await OBR.action.close(); } catch { /* sem Action disponível */ }
  }
}

async function toggleCompactLeftSheet() {
  if (compactLeftToggleBusy) return;
  compactLeftToggleBusy = true;
  try {
    const compactLeftButton = document.getElementById("btn-compact-left");
    const isLocal = !obrReady;
    if (isLocal) {
      const enabled = !document.body.classList.contains("compact-left-mode");
      document.body.classList.toggle("compact-left-mode", enabled);
      document.body.classList.toggle("force-mobile", enabled || window.matchMedia("(max-width: 768px)").matches);
      compactLeftButton?.setAttribute("aria-pressed", String(enabled));
      try {
        if (enabled) localStorage.setItem(COMPACT_LEFT_STATE_KEY, "1");
        else localStorage.removeItem(COMPACT_LEFT_STATE_KEY);
      } catch { /* armazenamento indisponível */ }
      return;
    }
    if (document.body.classList.contains("compact-left-mode")) {
      const ownPopoverId = PAGE_QUERY.get("popoverId");
      if (!ownPopoverId) {
        document.body.classList.remove("compact-left-mode");
        compactLeftButton?.setAttribute("aria-pressed", "false");
        try { localStorage.removeItem(COMPACT_LEFT_STATE_KEY); } catch { /* armazenamento indisponível */ }
        return;
      }
      // Reabre o painel principal antes de fechar a janela compacta para não
      // interromper este script no meio da troca.
      try { localStorage.removeItem(COMPACT_LEFT_STATE_KEY); } catch { /* armazenamento indisponível */ }
      try { await OBR.action.open(); } catch { /* sem Action disponível */ }
      try { await OBR.popover.close(ownPopoverId); } catch { /* já fechado */ }
      return;
    }
    await openCompactLeftSheet();
  } finally {
    compactLeftToggleBusy = false;
  }
}

async function openInitiativeWindow() {
  if (!obrReady) return;
  // Popup fixo à direita do mapa (não é um modal central): fica aberto sobre a
  // cena, acompanha a altura da tela e pode ser fechado pelo ✕ da própria janela.
  const width = INITIATIVE_POPOVER_WIDTH;
  let viewportWidth = window.innerWidth;
  let viewportHeight = window.innerHeight;
  try {
    const vw = await OBR.viewport.getWidth();
    const vh = await OBR.viewport.getHeight();
    if (Number.isFinite(vw) && vw > 0) viewportWidth = vw;
    if (Number.isFinite(vh) && vh > 0) viewportHeight = vh;
  } catch { /* usa dimensões locais como fallback */ }
  const height = Math.max(360, Math.min(INITIATIVE_POPOVER_HEIGHT, viewportHeight - 96));
  const margin = 16;
  const left = Math.max(margin, viewportWidth - width - INITIATIVE_POPOVER_RIGHT_MARGIN);
  const top = Math.max(margin, Math.min(72, viewportHeight - height - margin));
  initiativeWindowCompact = false;
  document.body.classList.remove("initiative-window-compact");
  const popoverId = `${EXT_ID}/initiative-popover`;
  const url = new URL("./index.html", window.location.href);
  url.searchParams.set("tab", "iniciativa");
  url.searchParams.set("windowId", popoverId);
  url.searchParams.set("popoverId", popoverId);
  const popover: {
    id: string;
    url: string;
    width: number;
    height: number;
    anchorReference: "POSITION";
    anchorPosition: { left: number; top: number };
    anchorOrigin: { horizontal: "LEFT"; vertical: "TOP" };
    transformOrigin: { horizontal: "LEFT"; vertical: "TOP" };
    disableClickAway: boolean;
  } = {
    id: popoverId,
    url: url.toString(),
    width,
    height,
    anchorReference: "POSITION",
    anchorPosition: { left, top },
    anchorOrigin: { horizontal: "LEFT", vertical: "TOP" },
    transformOrigin: { horizontal: "LEFT", vertical: "TOP" },
    disableClickAway: true
  };
  try {
    await OBR.popover.open(popover);
  } catch (error) {
    // Se já estava aberto, fecha e reabre na posição atualizada da tela.
    try { await OBR.popover.close(popoverId); } catch { /* ainda não aberto */ }
    try {
      await OBR.popover.open(popover);
    } catch (retryError) {
      console.error("[Cicatrizes] Não foi possível abrir a janela de iniciativa:", retryError || error);
    }
  }
}

function parseCombatTurnState(raw: unknown): CombatTurnState | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Partial<CombatTurnState>;
  if (typeof value.active !== "boolean" || !Array.isArray(value.groups)) return null;
  return {
    active: value.active,
    round: Math.max(1, Math.floor(Number(value.round) || 1)),
    groupIndex: Math.max(0, Math.floor(Number(value.groupIndex) || 0)),
    groups: value.groups.filter(Array.isArray).map(group => group.map(id => String(id))),
    updatedAt: Number(value.updatedAt) || 0
  };
}
/** Aplica o estado de turno somente se for a versão mais recente conhecida. */
function applyCombatTurnState(raw: unknown, force = false): boolean {
  const parsed = parseCombatTurnState(raw);
  if (!parsed) return false;
  if (!force && parsed.updatedAt < combatTurnState.updatedAt) return false;
  const previous = JSON.stringify(combatTurnState);
  const next = JSON.stringify(parsed);
  if (previous === next) return false;
  combatTurnState = parsed;
  if (currentTab === "mesa" || currentTab === "iniciativa") renderTabContent();
  void syncActiveTurnHighlight();
  return true;
}
async function loadCombatTurnState(roomMetadata?: Record<string, unknown>, force = false): Promise<void> {
  try {
    const saved = await readSharedValue(ROOM_COMBAT_TURN_KEY, roomMetadata);
    if (!combatTurnStateLoaded) applyCombatTurnState(saved, true);
    else applyCombatTurnState(saved);
  } catch { /* sem estado salvo */ }
  combatTurnStateLoaded = true;
}

/** Destaque local (somente na tela de cada cliente) dos tokens do grupo ativo. */
let activeTurnHighlightQueue: Promise<void> = Promise.resolve();
function syncActiveTurnHighlight(): Promise<void> {
  const next = activeTurnHighlightQueue.then(async () => {
    if (!obrReady || !OBR.scene?.local) return;
    // Popovers de ataque/HP não gerenciam o combate; não apagam os anéis locais
    // com um estado de turno vazio/obsoleto.
    if (IS_ATTACK_EDITOR_WINDOW || IS_HP_EDITOR_WINDOW) return;
    try {
      const existing = await OBR.scene.local.getItems((item: Item) => Boolean(item.metadata[INITIATIVE_HIGHLIGHT_KEY]));
      const activeIds = combatTurnState.active ? currentGroupIds(combatTurnState) : [];
      if (!activeIds.length) {
        if (existing.length) await OBR.scene.local.deleteItems(existing.map(item => item.id));
        return;
      }
      const wanted = new Set(activeIds.map(id => `${EXT_ID}-initiative-ring-${id}`));
      const obsolete = existing.filter(item => !wanted.has(item.id)).map(item => item.id);
      if (obsolete.length) await OBR.scene.local.deleteItems(obsolete);
      const existingById = new Map(existing.map(item => [item.id, item]));
      for (const tokenId of activeIds) {
        const id = `${EXT_ID}-initiative-ring-${tokenId}`;
        let bounds: ItemBoundsLike;
        try { bounds = await OBR.scene.items.getItemBounds([tokenId]); } catch { continue; }
        if (!bounds || !Number.isFinite(bounds.width) || bounds.width <= 0) continue;
        const size = Math.max(bounds.width, bounds.height) * 1.14;
        const center = { x: bounds.center.x, y: bounds.center.y };
        const signature = `${size.toFixed(1)}|${center.x.toFixed(1)}|${center.y.toFixed(1)}`;
        if (existingById.has(id)) {
          const current = existingById.get(id)!;
          if (current.metadata[INITIATIVE_HIGHLIGHT_KEY] === signature) continue;
          await OBR.scene.local.updateItems([id], drafts => {
            for (const draft of drafts) {
              draft.position = center;
              if (draft.type === "SHAPE") {
                (draft as unknown as { width: number; height: number }).width = size;
                (draft as unknown as { width: number; height: number }).height = size;
              }
              draft.metadata[INITIATIVE_HIGHLIGHT_KEY] = signature;
            }
          });
          continue;
        }
        const ring = buildShape()
          .id(id)
          .shapeType("CIRCLE")
          .width(size)
          .height(size)
          .position(center)
          .fillColor("#f5c451")
          .fillOpacity(0.08)
          .strokeColor("#f7d774")
          .strokeOpacity(0.95)
          .strokeWidth(Math.max(3, Math.min(10, size * 0.04)))
          .strokeDash([10, 6])
          .attachedTo(tokenId)
          .layer("RULER")
          .locked(true)
          .disableHit(true)
          .visible(true)
          .metadata({ [INITIATIVE_HIGHLIGHT_KEY]: signature })
          .build();
        await OBR.scene.local.addItems([ring]);
      }
    } catch {
      // Destaque local é opcional; falhas de cena não interrompem o combate.
    }
  });
  activeTurnHighlightQueue = next.catch(() => {});
  return activeTurnHighlightQueue;
}

async function persistCombatTurnState(next: CombatTurnState) {
  const stamp = Math.max(Date.now(), combatTurnState.updatedAt + 1);
  const state: CombatTurnState = { ...next, updatedAt: stamp };
  combatTurnState = state;
  combatTurnStateLoaded = true;
  let saveError: unknown = null;
  if (obrReady) {
    try {
      await writeScopedRoomValue(ROOM_COMBAT_TURN_KEY, state, stamp + 1);
      const confirmed = parseCombatTurnState(await readSharedValue(ROOM_COMBAT_TURN_KEY));
      if (!confirmed || confirmed.updatedAt < stamp) throw new Error("A sala não confirmou o estado do combate.");
    } catch (error) {
      saveError = error;
      console.error("[Cicatrizes] Falha ao gravar o estado do combate:", error);
    }
  }
  if (currentTab === "mesa" || currentTab === "iniciativa") renderTabContent();
  void syncActiveTurnHighlight();
  void syncCombatTurnLocks();
  if (saveError && playerRole === "GM") {
    showSimpleToast("Combate não sincronizado", "Não foi possível gravar o estado do combate na sala. Tente novamente.");
  }
}

async function startCombatTurns() {
  if (playerRole !== "GM" || !obrReady) return;
  await loadCombatTurnState(undefined, true);
  await refreshSceneTokens();
  const groups = buildTurnGroups();
  if (!groups.length) { showSimpleToast("Sem combatentes", "Adicione tokens à iniciativa antes de iniciar."); return; }
  const combatants = await OBR.scene.items.getItems((item: Item) => item.layer === "CHARACTER" && item.metadata[COMBAT_META_KEY] !== undefined);
  if (combatants.length) await OBR.scene.items.updateItems(combatants, drafts => { for (const draft of drafts) { const state = (draft.metadata[TOKEN_SCAR_STATE_KEY] || {}) as Record<string, unknown>; draft.metadata[TOKEN_SCAR_STATE_KEY] = { ...state, combatTriggered: false }; } });
  await persistCombatTurnState({ active: true, round: 1, groupIndex: 0, groups, updatedAt: Date.now() });
  const items = await OBR.scene.items.getItems((item: Item) => item.layer === "CHARACTER");
  for (const item of items) lastKnownTokenPositions.set(item.id, { ...item.position });
  const view = buildCombatInitiativeView();
  showSimpleToast("Combate iniciado", describeInitiativeTurn(view));
  openInitiativeWindow();
  void syncActiveTurnHighlight();
}

async function advanceCombatTurn() {
  await loadCombatTurnState();
  if (!combatTurnState.active) return;
  if (playerRole !== "GM") {
    // Jogador só encerra o próprio turno; o avanço é solicitado ao Mestre
    // (que controla a metadata da sala e conduz os turnos dos inimigos).
    const canPass = canPlayerPassTurn(combatTurnState, accessibleTokenIdsForCurrentPlayer());
    if (!canPass) { showSimpleToast("Turno bloqueado", "Só é possível encerrar o turno quando é a vez do seu personagem."); return; }
    const next = nextTurnState(combatTurnState);
    try {
      await OBR.broadcast.sendMessage(COMBAT_TURN_REQUEST_CHANNEL, {
        from: playerId,
        prevRound: combatTurnState.round,
        prevGroupIndex: combatTurnState.groupIndex,
        round: next.round,
        groupIndex: next.groupIndex
      });
      showSimpleToast("Turno encerrado", "Seu turno foi passado ao Mestre.");
    } catch {
      showSimpleToast("Não foi possível passar o turno", "Tente novamente em instantes.");
    }
    return;
  }
  const ending = combatTurnState.groups[combatTurnState.groupIndex] || [];
  for (const tokenId of ending) await decrementConditionsAtTurnEnd(tokenId);
  const next = nextTurnState(combatTurnState);
  await persistCombatTurnState({ ...combatTurnState, groupIndex: next.groupIndex, round: next.round });
  const view = buildCombatInitiativeView();
  showSimpleToast("Turno avançado", describeInitiativeTurn(view));
  void syncActiveTurnHighlight();
}

async function stopCombatTurns() {
  if (playerRole === "GM") await loadCombatTurnState();
  if (playerRole !== "GM" || !combatTurnState.active) return;
  await persistCombatTurnState({ active: false, round: combatTurnState.round, groupIndex: 0, groups: [], updatedAt: Date.now() });
  await syncActiveTurnHighlight();
  showSimpleToast("Combate encerrado", "O movimento livre foi liberado.");
}

async function addCombatCondition(tokenId: string) {
  const token = sceneTokens.find(t => t.id === tokenId);
  if (!token || (playerRole !== "GM" && !canAccessCharacterSheet(token.sheet, token.ownerId, token.editAccessIds))) return;
  const fromSheet = tokenId === activeTokenId;
  const select = document.querySelector<HTMLSelectElement>(fromSheet ? "#sheet-condition-name" : '[data-condition-name="' + tokenId + '"]');
  const durationInput = document.querySelector<HTMLInputElement>(fromSheet ? "#sheet-condition-duration" : '[data-condition-duration="' + tokenId + '"]');
  const levelInput = document.querySelector<HTMLInputElement>(fromSheet ? "#sheet-condition-level" : '[data-condition-level="' + tokenId + '"]');
  let name = "";
  let emoji = "✦";
  const preset = CONDITION_PRESETS.find(c => c.name === select?.value);
  if (preset) { name = preset.name; emoji = preset.emoji; }
  else if (select?.value === "custom" || select?.value === "Sangrando" || select?.value === "Caído") {
    if (select.value === "custom") {
      name = (await promptDialog({ title: "NOVA CONDIÇÃO", label: "Nome da condição", placeholder: "Ex.: Envenenado", maxLength: 40, confirmLabel: "Adicionar" }) || "").trim().slice(0, 40);
    } else {
      name = select.value;
    }
  }
  if (!name) return;
  const duration = Math.max(0, Math.min(99, Number(durationInput?.value ?? 1) || 0));
  const definition = OFFICIAL_CONDITIONS.find(condition => condition.name === name);
  const level = Math.max(1, Math.min(definition?.maxLevel || 1, Number(levelInput?.value) || 1));
  const effectsInput = fromSheet ? document.getElementById("sheet-condition-effects") as HTMLTextAreaElement | null : null;
  const customEffects = definition ? undefined : (effectsInput?.value || "").split("\n").map(value => value.trim()).filter(Boolean).slice(0,12);
  const conditions = consolidateConditions([...(token.conditions || []), { id: "cond_" + Date.now() + "_" + Math.random().toString(36).slice(2,7), definitionId: definition?.id || "custom", name, emoji, level, remainingTurns: duration === 0 ? null : duration, createdAt: Date.now(), ...(customEffects?.length ? { customEffects } : {}) }]);
  await OBR.scene.items.updateItems([tokenId], items => {
    for (const item of items) item.metadata[TOKEN_CONDITIONS_KEY] = conditions;
  });
  await refreshSceneTokens();
  const updated = await OBR.scene.items.getItems((item: Item) => item.id === tokenId);
  await syncConditionLabels(updated);
  void syncCombatTurnLocks();
}

async function removeCombatCondition(tokenId: string, conditionId: string) {
  const token = sceneTokens.find(item => item.id === tokenId);
  if (!token || (playerRole !== "GM" && !canAccessCharacterSheet(token.sheet, token.ownerId, token.editAccessIds))) return;
  await OBR.scene.items.updateItems([tokenId], items => {
    for (const item of items) {
      const current = Array.isArray(item.metadata[TOKEN_CONDITIONS_KEY]) ? item.metadata[TOKEN_CONDITIONS_KEY] as CombatCondition[] : [];
      item.metadata[TOKEN_CONDITIONS_KEY] = current.filter(c => c.id !== conditionId);
    }
  });
  await refreshSceneTokens();
  const updated = await OBR.scene.items.getItems((item: Item) => item.id === tokenId);
  await syncConditionLabels(updated);
  void syncCombatTurnLocks();
}

async function decrementConditionsAtTurnEnd(tokenId: string) {
  const token = sceneTokens.find(t => t.id === tokenId);
  if (!token?.conditions?.length) return;
  const expired: CombatCondition[] = [];
  const conditions = token.conditions.map(c => {
    if (c.remainingTurns === null || c.remainingTurns === undefined) return { ...c };
    const next = c.remainingTurns - 1;
    if (next <= 0) expired.push(c);
    return { ...c, remainingTurns: next };
  }).filter(c => c.remainingTurns === null || c.remainingTurns > 0);
  await OBR.scene.items.updateItems([tokenId], items => {
    for (const item of items) item.metadata[TOKEN_CONDITIONS_KEY] = conditions;
  });
  const updated = await OBR.scene.items.getItems((item: Item) => item.id === tokenId);
  await syncConditionLabels(updated);
  void syncCombatTurnLocks();
  if (expired.length) {
    const tokenName = token.name || token.sheet?.name || "Token";
    const listLabel = expired.map(c => `${c.emoji || "✦"} ${c.name}`).join(", ");
    showSimpleToast("Condição expirada", `${tokenName}: ${listLabel} ${expired.length === 1 ? "expirou" : "expiraram"} no fim do turno.`);
    recordAudit("MODIFY", "Condições", `Condição(ões) expirada(s) no fim do turno de ${tokenName}: ${listLabel}`);
    triggerRoll({
      label: `Condição expirada — ${tokenName}`,
      formula: `${listLabel} • duração encerrada no fim do turno do alvo`,
      rolls: [],
      total: expired.length
    });
  }
}

async function syncConditionLabels(tokens: Item[]) {
  // Os rótulos são objetos compartilhados: somente o Mestre os cria/remove para evitar colisões entre clientes.
  if (!obrReady || playerRole !== "GM") return;
  const labels = await OBR.scene.items.getItems((item: Item) => Boolean(item.metadata[CONDITION_LABEL_META_KEY]));
  const desired = new Map<string, { signature: string; create: () => Item }>();
  for (const token of tokens) {
    if (token.layer !== "CHARACTER") continue;
    const conditions = Array.isArray(token.metadata[TOKEN_CONDITIONS_KEY]) ? token.metadata[TOKEN_CONDITIONS_KEY] as CombatCondition[] : [];
    if (!conditions.length) continue;
    const bounds = await OBR.scene.items.getItemBounds([token.id]);
    const tokenSize = Math.max(1, Math.min(bounds.width || 100, bounds.height || 100));
    // Selos compactos: só o símbolo da condição (e o número de turnos, quando
    // temporária), proporcionais ao token e sem o texto do nome da condição.
    const badgeHeight = Math.max(10, Math.min(22, tokenSize * 0.16));
    const badgeGap = Math.max(1, badgeHeight * 0.12);
    const badges = conditions.map(condition => {
      const emoji = condition.emoji || "✦";
      const timed = condition.remainingTurns !== null && condition.remainingTurns !== undefined;
      const duration = timed ? String(condition.remainingTurns) : "";
      const text = emoji + duration;
      const width = badgeHeight * (timed ? 1.55 : 1);
      return { condition, text, timed, width };
    });
    const rowWidth = badges.reduce((sum, badge) => sum + badge.width, 0) + badgeGap * Math.max(0, badges.length - 1);
    const topY = bounds.min.y - badgeHeight - Math.max(1, badgeHeight * 0.15);
    let cursorX = bounds.min.x + (bounds.width - rowWidth) / 2;
    badges.forEach((badge) => {
      const id = token.id + "-cicatrizes-condition-" + badge.condition.id;
      const x = cursorX;
      cursorX += badge.width + badgeGap;
      // A assinatura ignora a posição absoluta do token (o rótulo é anexado a
      // ele), mas muda se o texto, o número de turnos, a ordem ou o tamanho do
      // token mudarem — assim o selo é recriado somente quando necessário.
      const signature = [
        badge.text,
        badgeHeight.toFixed(1),
        badge.width.toFixed(1),
        (x - bounds.min.x).toFixed(1),
        (topY - bounds.min.y).toFixed(1),
        (bounds.width || 0).toFixed(1),
        (bounds.height || 0).toFixed(1)
      ].join("|");
      desired.set(id, {
        signature,
        create: () => buildLabel().id(id).plainText(badge.text).fontFamily("Arial").fontSize(badgeHeight * 0.68).fontWeight(700)
          .fillColor("#fff7ed").fillOpacity(1).backgroundColor("#43120f").backgroundOpacity(0.82)
          .padding(0).cornerRadius(Math.max(3, badgeHeight * 0.3))
          .width(badge.width).height(badgeHeight).textAlign("CENTER").textAlignVertical("MIDDLE")
          .pointerWidth(0).pointerHeight(0).pointerDirection("UP")
          .position({ x, y: topY })
          .attachedTo(token.id).layer("TEXT").locked(true).disableHit(true)
          // minViewScale/maxViewScale = 1 fazem o rótulo acompanhar o zoom do
          // mapa (diminui junto com os tokens ao afastar a câmera), em vez de
          // ficar do mesmo tamanho na tela e cobrir o mapa.
          .minViewScale(1).maxViewScale(1)
          .metadata({ [CONDITION_LABEL_META_KEY]: { tokenId: token.id, conditionId: badge.condition.id, labelText: badge.text, signature } })
          .visible(token.visible).build()
      });
    });
  }
  const existing = new Map(labels.map(label => [label.id, label]));
  const obsolete = labels.filter(label => {
    const entry = desired.get(label.id);
    if (!entry) return true;
    const data = label.metadata[CONDITION_LABEL_META_KEY] as { signature?: string } | undefined;
    return data?.signature !== entry.signature;
  });
  if (obsolete.length) await OBR.scene.items.deleteItems(obsolete.map(label => label.id));
  const replacedIds = new Set(obsolete.map(label => label.id));
  const additions: Item[] = [];
  for (const [id, entry] of desired) {
    if (existing.has(id) && !replacedIds.has(id)) continue;
    additions.push(entry.create());
  }
  if (additions.length) await OBR.scene.items.addItems(additions);
}

let enforceTurnMovementQueue: Promise<void> = Promise.resolve();
function enforceTurnMovement(items: Item[]): Promise<void> {
  const snapshot = items.map(item => ({ id: item.id, layer: item.layer, position: { ...item.position }, metadata: { ...item.metadata } }));
  const next = enforceTurnMovementQueue.then(() => enforceTurnMovementInternal(snapshot));
  enforceTurnMovementQueue = next.catch(() => {});
  return next;
}

async function enforceTurnMovementInternal(items: Array<{ id: string; layer?: string; position: { x: number; y: number }; metadata: Record<string, unknown> }>) {
  if (!combatTurnState.active) {
    for (const item of items) if (item.layer === "CHARACTER") lastKnownTokenPositions.set(item.id, { ...item.position });
    return;
  }
  const activeIds = currentGroupIds(combatTurnState);
  const corrections: Array<{ id: string; position: { x: number; y: number } }> = [];
  for (const item of items) {
    if (item.layer !== "CHARACTER") continue;
    const previous = lastKnownTokenPositions.get(item.id);
    const current = { ...item.position };
    if (!previous) { lastKnownTokenPositions.set(item.id, current); continue; }
    const moved = Math.abs(previous.x - current.x) > 0.01 || Math.abs(previous.y - current.y) > 0.01;
    if (!moved) continue;
    const token = sceneTokens.find(t => t.id === item.id);
    const immobilized = Boolean(token?.conditions?.some(condition => conditionImmobilizes(condition)));
    const accessible = Boolean(token && canAccessCharacterSheet(token.sheet, token.ownerId, token.editAccessIds));
    const inActiveTurn = activeIds.includes(item.id);
    const permission = canMoveTokenDuringCombat({
      state: combatTurnState,
      token: { id: item.id, isNpc: token?.sheet?.characterType === "NPC", accessible, immobilized },
      player: { id: playerId, role: playerRole }
    });
    // Condições com TM 0 (Agarrado/Restrito) imobilizam o token para todos,
    // inclusive para o Mestre: o token fica travado (locked) e não passeia pelo mapa.
    const allowed = inActiveTurn && permission.allowed && !immobilized;
    if (!allowed && !movementRollbackIds.has(item.id)) {
      // v0.23.2: tokens fora do turno voltam à posição anterior para todos os
      // papéis (inclusive o Mestre). A trava evita que o próprio rollback
      // dispare outro rollback em loop.
      corrections.push({ id: item.id, position: previous });
      movementRollbackIds.add(item.id);
    } else if (allowed) {
      lastKnownTokenPositions.set(item.id, current);
    }
  }
  for (const correction of corrections) {
    lastKnownTokenPositions.set(correction.id, { ...correction.position });
    try {
      await OBR.scene.items.updateItems([correction.id], drafts => {
        for (const draft of drafts) draft.position = { ...correction.position };
      });
    } finally { movementRollbackIds.delete(correction.id); }
  }
}

// v0.23.6: além do rollback de segurança, tokens fora do turno ficam
// realmente travados (item.locked) durante o combate. O estado original de
// trava é preservado em metadata e restaurado quando o token entra no turno
// ativo ou quando o combate termina.
const TURN_LOCK_META_KEY = `${EXT_ID}/combat-turn-lock`;
type LockMarker = { originalLocked?: boolean; lockedAt?: number; turn?: boolean; condition?: boolean };
let combatLockQueue: Promise<void> = Promise.resolve();
function syncCombatTurnLocks(): Promise<void> {
  const next = combatLockQueue.then(() => syncCombatTurnLocksInternal());
  combatLockQueue = next.catch(() => {});
  return next;
}
async function syncCombatTurnLocksInternal() {
  if (!obrReady || playerRole !== "GM" || !OBR.scene?.items) return;
  // v0.23.14: nunca trava/destrava com estado obsoleto. Janelas auxiliares
  // (iniciativa, ficha do token, ataque) leem primeiro o estado autoritativo
  // da sala/cena; sem isso duas janelas GM alternavam lock/unlock em loop.
  if (!combatTurnStateLoaded) await loadCombatTurnState();
  if (!combatTurnStateLoaded) return;
  try {
    const stored = await readSharedValue(ROOM_COMBAT_TURN_KEY);
    const latest = parseCombatTurnState(stored);
    if (latest && latest.updatedAt >= combatTurnState.updatedAt) {
      if (latest.updatedAt > combatTurnState.updatedAt || JSON.stringify(latest) !== JSON.stringify(combatTurnState)) {
        applyCombatTurnState(latest, true);
      }
    } else if (combatTurnState.updatedAt > 0 && obrReady) {
      // Estado local mais novo (ex.: gravação recém-concluída): regrava para alinhar as demais janelas.
      try { await writeScopedRoomValue(ROOM_COMBAT_TURN_KEY, combatTurnState, combatTurnState.updatedAt + 1); } catch { /* tenta na próxima sincronização */ }
    }
    const active = Boolean(combatTurnState.active);
    const tokens = await OBR.scene.items.getItems((item: Item) => item.layer === "CHARACTER");
    const shouldLockIds = new Set(tokenIdsToLockOutsideTurn(combatTurnState, tokens.map(token => token.id)));
    const hasImmobilizingCondition = (item: { metadata: Record<string, unknown> }) =>
      normalizeAppliedConditions(item.metadata[TOKEN_CONDITIONS_KEY]).some(condition => conditionImmobilizes(condition));
    const changes = tokens.filter((token) => {
      const marker = token.metadata[TURN_LOCK_META_KEY] as LockMarker | undefined;
      const turn = active && shouldLockIds.has(token.id);
      const condition = hasImmobilizingCondition(token);
      if (turn || condition) {
        if (!token.locked || !marker) return true;
        if (!marker.turn !== !turn || !marker.condition !== !condition) return true;
        return false;
      }
      return Boolean(marker);
    });
    if (!changes.length) return;
    await OBR.scene.items.updateItems(changes.map(token => token.id), (drafts) => {
      for (const draft of drafts) {
        const marker = draft.metadata[TURN_LOCK_META_KEY] as LockMarker | undefined;
        const turn = active && shouldLockIds.has(draft.id);
        const condition = hasImmobilizingCondition(draft);
        if (turn || condition) {
          if (!marker) {
            draft.metadata[TURN_LOCK_META_KEY] = { originalLocked: Boolean(draft.locked), lockedAt: Date.now(), turn, condition };
          } else {
            marker.turn = turn;
            marker.condition = condition;
            if (typeof marker.originalLocked !== "boolean") marker.originalLocked = false;
            marker.lockedAt = marker.lockedAt || Date.now();
          }
          draft.locked = true;
        } else if (marker) {
          draft.locked = Boolean(marker.originalLocked);
          delete draft.metadata[TURN_LOCK_META_KEY];
        }
      }
    });
  } catch (error) {
    console.warn("[Cicatrizes] Não foi possível travar os tokens fora do turno:", error);
  }
}

// v0.23.16: condicoes automaticas de vida (Morrendo/Morto) conforme os PV.
// Regra: PV <= limiar de morte => Morto; PV <= 0 e acima do limiar => Morrendo;
// PV > 0 remove as duas. O limiar inclui o bonus de vida negativa.
let automaticLifeConditionsTimer: number | null = null;
function scheduleAutomaticLifeConditions(): void {
  if (!obrReady || playerRole !== "GM" || IS_ATTACK_EDITOR_WINDOW || IS_HP_EDITOR_WINDOW) return;
  if (automaticLifeConditionsTimer !== null) return;
  automaticLifeConditionsTimer = window.setTimeout(() => {
    automaticLifeConditionsTimer = null;
    void syncAllAutomaticLifeConditions();
  }, 160);
}

async function syncAllAutomaticLifeConditions(): Promise<void> {
  if (!obrReady || playerRole !== "GM" || !OBR.scene?.items) return;
  try {
    const items = await OBR.scene.items.getItems((item: Item) => item.layer === "CHARACTER");
    for (const item of items) await syncAutomaticLifeConditions(item.id, item);
  } catch { /* cena indisponivel */ }
}

function desiredLifeConditionId(sheet: CicatrizesCharacter): "morrendo" | "morto" | null {
  const hp = Number(sheet.hpCurrent);
  const safeHp = Number.isFinite(hp) ? hp : 0;
  const threshold = calculateDerivedStats(sheet).deathThreshold;
  if (safeHp <= threshold) return "morto";
  if (safeHp <= 0) return "morrendo";
  return null;
}

async function syncAutomaticLifeConditions(tokenId: string, providedItem?: Item): Promise<void> {
  if (!obrReady || !OBR.scene?.items || !tokenId) return;
  try {
    let token = providedItem;
    if (!token) {
      const found = await OBR.scene.items.getItems([tokenId]);
      token = found[0];
    }
    if (!token) return;
    const rawSheet = token.metadata[TOKEN_META_KEY] as Partial<CicatrizesCharacter> | undefined;
    if (!rawSheet) return;
    const sheet = hydrateCharacter(rawSheet);
    const desiredId = desiredLifeConditionId(sheet);
    const current = normalizeAppliedConditions(token.metadata[TOKEN_CONDITIONS_KEY]);
    const hasDying = current.some(condition => condition.definitionId === AUTO_LIFE_CONDITION_IDS[0]);
    const hasDead = current.some(condition => condition.definitionId === AUTO_LIFE_CONDITION_IDS[1]);
    if (desiredId === "morrendo" && hasDying && !hasDead) return;
    if (desiredId === "morto" && hasDead && !hasDying) return;
    if (desiredId === null && !hasDying && !hasDead) return;
    let next = current.filter(condition => condition.definitionId !== AUTO_LIFE_CONDITION_IDS[0] && condition.definitionId !== AUTO_LIFE_CONDITION_IDS[1]);
    if (desiredId) {
      const definition = OFFICIAL_CONDITIONS.find(condition => condition.id === desiredId);
      if (definition) {
        next.push({
          id: "cond_auto_" + desiredId,
          definitionId: definition.id,
          name: definition.name,
          emoji: definition.emoji,
          level: 1,
          remainingTurns: null,
          createdAt: Date.now()
        });
      }
    }
    next = consolidateConditions(next);
    await OBR.scene.items.updateItems([tokenId], drafts => {
      for (const draft of drafts) draft.metadata[TOKEN_CONDITIONS_KEY] = JSON.parse(JSON.stringify(next));
    });
    const updated = await OBR.scene.items.getItems([tokenId]);
    await syncConditionLabels(updated);
    void syncCombatTurnLocks();
  } catch (error) {
    console.warn("[Cicatrizes] Falha ao sincronizar condicoes de vida:", error);
  }
}

async function updateTokenHp(tokenId: string, current: number, maximum: number) {
  await OBR.scene.items.updateItems([tokenId], (items) => {
    for (const item of items) {
      const updated = hydrateCharacter(item.metadata[TOKEN_META_KEY] as CicatrizesCharacter);
      const base = calculateDerivedStats({ ...updated, hpBonus: 0 }).hpMax;
      updated.hpBonus = maximum - base;
      updated.hpCurrent = current;
      item.metadata[TOKEN_META_KEY] = JSON.parse(JSON.stringify(updated));
    }
  });
  await refreshSceneTokens();
  await syncAutomaticLifeConditions(tokenId);
}

function broadcastHpBarRefresh() {
  if (!obrReady) return;
  try { void OBR.broadcast.sendMessage(HP_BAR_REFRESH_CHANNEL, { at: Date.now() }, { destination: "LOCAL" }).catch(() => {}); } catch { /* opcional */ }
}

let hpBarSyncQueue: Promise<void> = Promise.resolve();

function syncAllHpBars(): Promise<void> {
  const next = hpBarSyncQueue.then(() => syncAllHpBarsInternal());
  hpBarSyncQueue = next.catch((error) => {
    console.warn("[Cicatrizes] Falha na fila de atualização das barras de HP.", error);
  });
  return next;
}

async function syncAllHpBarsInternal() {
  if (!obrReady) return;
  try {
    const tokens = await OBR.scene.items.getItems((item: Item) =>
      item.layer === "CHARACTER" && Boolean(item.metadata[TOKEN_META_KEY])
    );

    // Migração: versões anteriores gravavam barras na cena compartilhada.
    // O GM remove esses objetos antigos; as barras novas são locais por cliente.
    if (playerRole === "GM") {
      const legacySharedBars = await OBR.scene.items.getItems((item: Item) =>
        Boolean(item.metadata[HP_BAR_META_KEY])
      );
      if (legacySharedBars.length) {
        await OBR.scene.items.deleteItems(legacySharedBars.map((bar) => bar.id));
      }
    }

    const localBars = await OBR.scene.local.getItems((item: Item) =>
      Boolean(item.metadata[HP_BAR_META_KEY])
    );
    const tokenById = new Map(tokens.map((token) => [token.id, token]));
    const obsoleteLocal = localBars.filter((bar) => {
      const data = bar.metadata[HP_BAR_META_KEY] as { tokenId?: string } | undefined;
      const token = data?.tokenId ? tokenById.get(data.tokenId) : undefined;
      const sheet = token?.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
      const shouldDisplay = Boolean(sheet?.showHpBar) &&
        (!(hideHpBarsForPlayers || sheet?.hideHpBarForPlayers === true) || playerRole === "GM");
      return !token || !shouldDisplay;
    });
    if (obsoleteLocal.length) {
      await OBR.scene.local.deleteItems(obsoleteLocal.map((bar) => bar.id));
    }

    for (const token of tokens) {
      const sheet = hydrateCharacter(token.metadata[TOKEN_META_KEY] as CicatrizesCharacter);
      const hideForPlayers = hideHpBarsForPlayers || sheet.hideHpBarForPlayers === true;
      const shouldShowLocally = sheet.showHpBar && (!hideForPlayers || playerRole === "GM");

      if (!shouldShowLocally) {
        const tokenBars = await OBR.scene.local.getItems((item: Item) => {
          const data = item.metadata[HP_BAR_META_KEY] as { tokenId?: string } | undefined;
          return data?.tokenId === token.id;
        });
        if (tokenBars.length) {
          await OBR.scene.local.deleteItems(tokenBars.map((bar) => bar.id));
        }
        continue;
      }

      const bounds = await OBR.scene.items.getItemBounds([token.id]);
      const barWidth = Math.max(2, bounds.width * 0.90);
      const barHeight = Math.max(6, Math.min(14, bounds.height * 0.09));
      const barX = bounds.min.x + (bounds.width - barWidth) / 2;
      const barY = bounds.max.y - barHeight * 1.7;
      const hpMax = Math.max(1, calculateDerivedStats(sheet).hpMax);
      const hpCurrent = Number(sheet.hpCurrent);
      const safeHpCurrent = Number.isFinite(hpCurrent) ? hpCurrent : 0;
      const hpRatio = Math.max(0, Math.min(1, safeHpCurrent / hpMax));
      const fillWidth = barWidth * hpRatio;
      // O zIndex é explícito porque a ordem de criação/atualização de itens
      // locais não garante a sobreposição visual desejada. A base preta fica
      // atrás e o preenchimento verde sempre fica à frente.
      const layout = [
        { part: "background", width: barWidth, x: barX, color: "#050505", zIndex: 100 },
        { part: "fill", width: fillWidth, x: barX, color: "#16d34a", zIndex: 101 }
      ];

      await upsertHpBarParts(true, token.id, layout, barHeight, barY, true);
    }

    // A caveira permanece compartilhada, pois representa o estado de morte
    // do personagem para todos os participantes da sala.
    const deathMarkers = await OBR.scene.items.getItems((item: Item) =>
      Boolean(item.metadata[DEATH_MARKER_META_KEY])
    );
    const deadTokens = tokens.filter((token) => {
      const sheet = hydrateCharacter(token.metadata[TOKEN_META_KEY] as CicatrizesCharacter);
      return sheet.hpCurrent <= calculateDerivedStats(sheet).deathThreshold;
    });
    const deadTokenIds = new Set(deadTokens.map((token) => token.id));
    const keptMarkerTokenIds = new Set<string>();
    const obsoleteMarkers = deathMarkers.filter((marker) => {
      const data = marker.metadata[DEATH_MARKER_META_KEY] as { tokenId?: string } | undefined;
      const tokenId = data?.tokenId;
      if (!tokenId || !deadTokenIds.has(tokenId) || keptMarkerTokenIds.has(tokenId)) return true;
      keptMarkerTokenIds.add(tokenId);
      return false;
    });
    if (obsoleteMarkers.length) {
      await OBR.scene.items.deleteItems(obsoleteMarkers.map((marker) => marker.id));
    }

    for (const token of deadTokens) {
      if (keptMarkerTokenIds.has(token.id)) continue;
      const bounds = await OBR.scene.items.getItemBounds([token.id]);
      const markerSize = Math.max(24, Math.min(bounds.width, bounds.height) * 0.62);
      const marker = buildText()
        .plainText("☠")
        .fontFamily("Arial")
        .fontSize(markerSize * 0.82)
        .fontWeight(900)
        .fillColor("#ff1f35")
        .fillOpacity(1)
        .strokeColor("#260008")
        .strokeOpacity(1)
        .strokeWidth(Math.max(2, markerSize * 0.055))
        .textAlign("CENTER")
        .textAlignVertical("MIDDLE")
        .width(markerSize)
        .height(markerSize)
        .padding(0)
        .position({
          x: bounds.min.x + (bounds.width - markerSize) / 2,
          y: bounds.min.y + (bounds.height - markerSize) / 2
        })
        .attachedTo(token.id)
        .layer("ATTACHMENT")
        .disableHit(true)
        .disableAutoZIndex(true)
        .metadata({ [DEATH_MARKER_META_KEY]: { tokenId: token.id } })
        .build();
      await OBR.scene.items.addItems([marker]);
    }
  } catch (error) {
    console.warn("[Cicatrizes] Não foi possível sincronizar as barras de HP.", error);
  }
}

function createHpBarPoints(width: number, height: number): Array<{ x: number; y: number }> {
  const radius = Math.min(height / 2, width / 2);
  const points: Array<{ x: number; y: number }> = [];
  const corners = [
    { cx: width - radius, cy: radius, start: -Math.PI / 2 },
    { cx: width - radius, cy: height - radius, start: 0 },
    { cx: radius, cy: height - radius, start: Math.PI / 2 },
    { cx: radius, cy: radius, start: Math.PI }
  ];
  for (const corner of corners) {
    for (let step = 0; step <= 5; step++) {
      const angle = corner.start + (Math.PI / 2) * (step / 5);
      points.push({
        x: corner.cx + radius * Math.cos(angle),
        y: corner.cy + radius * Math.sin(angle)
      });
    }
  }
  return points;
}
async function upsertHpBarParts(
  local: boolean,
  tokenId: string,
  parts: Array<{ part: string; width: number; x: number; color: string; zIndex: number }>,
  height: number,
  y: number,
  visible: boolean
) {
  // Bubbles-style: barras são itens locais e anexados ao token. O Owlbear
  // movimenta esses anexos junto com o token sem atualizações por frame.
  const getItems = local ? OBR.scene.local.getItems.bind(OBR.scene.local) : OBR.scene.items.getItems.bind(OBR.scene.items);
  const updateItems = local ? OBR.scene.local.updateItems.bind(OBR.scene.local) : OBR.scene.items.updateItems.bind(OBR.scene.items);
  const addItems = local ? OBR.scene.local.addItems.bind(OBR.scene.local) : OBR.scene.items.addItems.bind(OBR.scene.items);
  const deleteItems = local ? OBR.scene.local.deleteItems.bind(OBR.scene.local) : OBR.scene.items.deleteItems.bind(OBR.scene.items);
  const existing = await getItems((item: Item) => {
    const data = item.metadata[HP_BAR_META_KEY] as { tokenId?: string } | undefined;
    return data?.tokenId === tokenId;
  });
  const toAdd: Item[] = [];
  const toDelete: string[] = [];
  const sizeKey = (width: number, barHeight: number) => `${(Math.round(width * 100) / 100).toFixed(2)}x${(Math.round(barHeight * 100) / 100).toFixed(2)}`;
  const createBarItem = (part: { part: string; width: number; x: number; color: string; zIndex: number }): Item => {
    const width = Math.max(0.01, part.width);
    const points = createHpBarPoints(width, height);
    const curve = buildCurve()
      .fillColor(part.color)
      .fillOpacity(part.part === "background" ? 0.96 : 1)
      .position({ x: part.x, y })
      .attachedTo(tokenId)
      .layer("ATTACHMENT")
      .locked(true)
      .disableAttachmentBehavior(["ROTATION", "COPY"])
      .disableHit(true)
      .disableAutoZIndex(true)
      .strokeWidth(0)
      .tension(0)
      .closed(true)
      .points(points)
      .visible(visible)
      .metadata({ [HP_BAR_META_KEY]: { tokenId, part: part.part, width, height, shapeKey: sizeKey(width, height) } })
      .build();
    curve.zIndex = part.zIndex;
    return curve;
  };

  for (const part of parts) {
    const found = existing.find((item) => {
      const data = item.metadata[HP_BAR_META_KEY] as { part?: string } | undefined;
      return data?.part === part.part;
    });
    const position = { x: part.x, y };
    const width = Math.max(0.01, part.width);
    const points = createHpBarPoints(width, height);
    const shapeKey = sizeKey(width, height);
    if (found) {
      const meta = (found.metadata[HP_BAR_META_KEY] || {}) as { width?: number; height?: number; shapeKey?: string };
      const storedWidth = Number(meta.width);
      const storedHeight = Number(meta.height);
      const geometryChanged = meta.shapeKey !== shapeKey
        || !Number.isFinite(storedWidth) || Math.abs(storedWidth - width) >= 0.1
        || !Number.isFinite(storedHeight) || Math.abs(storedHeight - height) >= 0.1;
      if (geometryChanged) {
        // v0.23.6: quando a largura/altura da barra muda (ex.: dano em área),
        // recria a curva local em vez de depender apenas de mudar os pontos.
        // Isso garante a atualização visual imediata em qualquer cliente.
        toDelete.push(found.id);
        toAdd.push(createBarItem(part));
        continue;
      }
      const current = found as unknown as {
        position: { x: number; y: number };
        points: Array<{ x: number; y: number }>;
        style: { fillColor: string };
        visible: boolean;
        zIndex: number;
      };
      const nearlyEqual = (a: number, b: number) => Math.abs(a - b) < 0.1;
      const samePoints = Array.isArray(current.points) &&
        current.points.length === points.length &&
        current.points.every((point, index) =>
          nearlyEqual(point.x, points[index].x) && nearlyEqual(point.y, points[index].y)
        );
      const unchanged =
        nearlyEqual(current.position?.x ?? Number.NaN, position.x) &&
        nearlyEqual(current.position?.y ?? Number.NaN, position.y) &&
        samePoints &&
        current.style?.fillColor === part.color &&
        current.zIndex === part.zIndex &&
        current.visible === visible;
      if (!unchanged) {
        await updateItems([found.id], (drafts) => {
          for (const draft of drafts) {
            const curve = draft as unknown as {
              position: { x: number; y: number };
              points: Array<{ x: number; y: number }>;
              style: { fillColor: string };
              visible: boolean;
              zIndex: number;
              metadata: Record<string, unknown>;
            };
            curve.position = position;
            curve.points = points;
            if (!curve.style || typeof curve.style !== "object") {
              (curve as unknown as { style: { fillColor?: string } }).style = {};
            }
            curve.style.fillColor = part.color;
            curve.zIndex = part.zIndex;
            curve.visible = visible;
            if (curve.metadata) curve.metadata[HP_BAR_META_KEY] = { tokenId, part: part.part, width, height, shapeKey };
          }
        });
      }
    } else {
      toAdd.push(createBarItem(part));
    }
  }

  if (toDelete.length) await deleteItems(toDelete);
  if (toAdd.length) await addItems(toAdd);
}
async function activateTokenFromContext(tokenId: string) {
  if (!obrReady) return;
  try {
    const items = await OBR.scene.items.getItems((item: Item) =>
      item.id === tokenId && item.layer === "CHARACTER"
    );
    const token = items[0];
    if (!token) return;

    const sheet = token.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
    if (!canAccessCharacterSheet(sheet, token.createdUserId, Array.isArray(token.metadata[EDIT_ACCESS_KEY]) ? token.metadata[EDIT_ACCESS_KEY] as string[] : [])) {
      showSimpleToast("Ficha não vinculada a você", "Você só pode abrir fichas de personagem vinculadas ao seu nome de jogador no Owlbear Rodeo.");
      return;
    }
    if (!sheet) return;

    activeTokenId = token.id;
    character = hydrateCharacter(sheet);
    resetHistoryBaseline();
    void focusViewportOnToken(token.id);
    await refreshSceneTokens();
    // refreshSceneTokens preserva activeTokenId e atualiza os seletores.
    renderAll();
  } catch {
    showSimpleToast("Não foi possível abrir", "Não consegui carregar a ficha deste token.");
  }
}

function getTokenText(item: Item): string {
  // Imagens usadas como tokens armazenam o rótulo em text.plainText.
  const textContent = (item as Item & { text?: { plainText?: string } }).text;
  return typeof textContent?.plainText === "string" ? textContent.plainText.trim() : "";
}

async function syncSheetNamesFromTokenText(tokens: Item[]): Promise<void> {
  const updates = tokens.filter((token) => {
    if (token.layer !== "CHARACTER") return false;
    const label = getTokenText(token);
    const raw = token.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
    return Boolean(label && raw && raw.name !== label);
  });
  if (!updates.length) return;

  try {
    await OBR.scene.items.updateItems(updates, (drafts) => {
      for (const draft of drafts) {
        const label = getTokenText(draft);
        const raw = draft.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
        if (!label || !raw || raw.name === label) continue;
        const updated = hydrateCharacter(raw);
        updated.name = label;
        draft.metadata[TOKEN_META_KEY] = JSON.parse(JSON.stringify(updated));
      }
    });
  } catch (error) {
    console.warn("[Cicatrizes] Não foi possível sincronizar o nome da ficha com o texto do token.", error);
  }
}

async function ensureCharacterSheets(tokens: Item[]): Promise<boolean> {
  const missing = tokens.filter((token) =>
    token.layer === "CHARACTER" &&
    !token.metadata[TOKEN_META_KEY] &&
    !pendingSheetTokenIds.has(token.id)
  );

  if (missing.length === 0) return false;
  for (const token of missing) pendingSheetTokenIds.add(token.id);

  try {
    await OBR.scene.items.updateItems(missing, (drafts) => {
      for (const token of drafts) {
        // Reconfere dentro da atualização para nunca sobrescrever uma ficha já criada.
        if (token.metadata[TOKEN_META_KEY]) continue;
        const blankSheet = createBlankCharacter();
        blankSheet.name = getTokenText(token) || token.name || "Mercenário";
        token.metadata[TOKEN_META_KEY] = JSON.parse(JSON.stringify(blankSheet));
      }
    });
    return true;
  } catch (error) {
    console.warn("[Cicatrizes] Não foi possível criar fichas para novos tokens.", error);
    return false;
  } finally {
    for (const token of missing) pendingSheetTokenIds.delete(token.id);
  }
}

async function refreshSceneTokens() {
  if (!obrReady) return;
  try {
    const items = await OBR.scene.items.getItems((item: Item) => item.layer === "CHARACTER");
    sceneProps = await OBR.scene.items.getItems((item: Item) => item.layer === "PROP");
    sceneTokens = items.map((item) => {
      const rawSheet = item.metadata[TOKEN_META_KEY] as Partial<CicatrizesCharacter> | undefined;
      // Hidrata sempre (atributos, itens e projetos padrão) para que fichas
      // antigas/incompletas nunca quebrem a Mesa ou a iniciativa.
      const sheet = rawSheet ? hydrateCharacter(rawSheet) : undefined;
      return {
        id: item.id,
        name: getTokenText(item) || sheet?.name || item.name || "Token sem nome",
        hasSheet: Boolean(sheet),
        inBattle: item.metadata[COMBAT_META_KEY] !== undefined,
        inGroup: item.metadata[TOKEN_GROUP_KEY] === true,
        ownerId: item.createdUserId,
        editAccessIds: Array.isArray(item.metadata[EDIT_ACCESS_KEY]) ? item.metadata[EDIT_ACCESS_KEY] as string[] : [],
        sheet,
        conditions: normalizeAppliedConditions(item.metadata[TOKEN_CONDITIONS_KEY]),
        treatments: Array.isArray(item.metadata[TOKEN_TRAUMA_TREATMENTS_KEY]) ? item.metadata[TOKEN_TRAUMA_TREATMENTS_KEY] as TraumaTreatment[] : []
      };
    });

    if (IS_ATTACK_EDITOR_WINDOW) {
      // O popover de ataque não tem ficha própria: só precisa da lista de
      // tokens para condições; nunca troca activeTokenId/character nem chama
      // renderAll/scheduleSave (isso sobrescrevia fichas e derrubava o estado).
      return;
    }

    if (activeTokenId) {
      const selected = sceneTokens.find(t => t.id === activeTokenId);
      if (!selected || !canAccessCharacterSheet(selected.sheet, selected.ownerId, selected.editAccessIds)) activeTokenId = null;
    }

    if (activeTokenId) {
      const found = sceneTokens.find((t) => t.id === activeTokenId);
      if (found?.sheet) {
        character = hydrateCharacter(found.sheet);
      }
    } else {
      const available = playerRole === "GM"
        ? sceneTokens.find(t => t.hasSheet)
        : sceneTokens.find(t => t.hasSheet && canAccessCharacterSheet(t.sheet, t.ownerId, t.editAccessIds));
      if (available?.sheet) {
        activeTokenId = available.id;
        character = hydrateCharacter(available.sheet);
      } else if (playerRole === "GM") {
        character = loadLocalSheet();
      }
    }

    renderTokenSelector();
    renderAll();
    await syncAllHpBars();
    void syncActiveTurnHighlight();
    void syncCombatTurnLocks();
    scheduleAutomaticLifeConditions();
  } catch {
    // cena ainda não carregada
  }
}

function renderTokenSelector() {
  const select = document.getElementById("token-selector") as HTMLSelectElement | null;
  if (!select) return;

  const isPlayerInRoom = obrReady && playerRole !== "GM";
  const available = sceneTokens.filter(tk =>
    tk.hasSheet && (playerRole === "GM" || canAccessCharacterSheet(tk.sheet, tk.ownerId, tk.editAccessIds))
  );
  const options: string[] = [];
  if (!isPlayerInRoom) options.push(`<option value="local">Ficha Local (Navegador)</option>`);
  if (available.length === 0 && isPlayerInRoom) {
    options.push('<option value="" selected>Nenhuma ficha vinculada</option>');
  } else {
    for (const tk of available) {
      const selected = activeTokenId === tk.id ? "selected" : "";
      options.push(`<option value="${tk.id}" ${selected}>${escapeHtml(tk.name)}</option>`);
    }
  }
  select.innerHTML = options.join("");
  select.disabled = isPlayerInRoom && available.length === 0;
  if (!activeTokenId && !isPlayerInRoom) select.value = "local";

  const playerOnlyHide = ["btn-new", "btn-import"];
  for (const id of playerOnlyHide) {
    const button = document.getElementById(id);
    if (button) button.hidden = isPlayerInRoom;
  }
  const exportButton = document.getElementById("btn-export");
  if (exportButton) exportButton.hidden = isPlayerInRoom && !activeTokenId;
}

/* =========================================================
   HISTÓRICO (DESFAZER/REFAZER) E SINCRONIZAÇÃO AO VIVO (v0.23.0)
========================================================= */
const sheetHistory = new HistoryRegistry(30);
let historyKey = "local";
let applyingHistory = false;
let applyingRemoteLive = false;
let liveSendTimer: number | null = null;
let liveBackendSource: EventSource | null = null;
let liveBackendConnectedUrl = "";
const liveLastTimestamps = new Map<string, number>();

function currentHistoryKey(): string {
  if (activeTokenId) return `token:${activeTokenId}`;
  if (editingSavedGroupMember) return `member:${editingSavedGroupMember.memberId}`;
  return "local";
}

function resetHistoryBaseline(label = "Ficha carregada") {
  historyKey = currentHistoryKey();
  try {
    sheetHistory.stack(historyKey).reset(label, JSON.stringify(character));
  } catch { /* snapshot indisponível */ }
  updateHistoryButtons();
}

function recordHistoryStep(label = "Edição da ficha") {
  if (applyingHistory || applyingRemoteLive) return;
  const key = currentHistoryKey();
  if (key !== historyKey) {
    historyKey = key;
    try { sheetHistory.stack(key).reset("Ficha carregada", JSON.stringify(character)); } catch { /* ignora */ }
    updateHistoryButtons();
    return;
  }
  try {
    sheetHistory.stack(key).record(label, JSON.stringify(character));
  } catch { /* ignora */ }
  updateHistoryButtons();
}

function updateHistoryButtons() {
  const stack = sheetHistory.stack(currentHistoryKey());
  const undoBtn = document.getElementById("btn-undo") as HTMLButtonElement | null;
  const redoBtn = document.getElementById("btn-redo") as HTMLButtonElement | null;
  if (undoBtn) {
    undoBtn.disabled = !stack.canUndo();
    undoBtn.title = stack.canUndo() ? `Desfazer: ${stack.undoLabel()} (Ctrl+Z)` : "Nada para desfazer (Ctrl+Z)";
  }
  if (redoBtn) {
    redoBtn.disabled = !stack.canRedo();
    redoBtn.title = stack.canRedo() ? `Refazer: ${stack.redoLabel()} (Ctrl+Y)` : "Nada para refazer (Ctrl+Y)";
  }
}

function applyHistorySnapshot(snapshot: string, actionLabel: string) {
  try {
    applyingHistory = true;
    character = hydrateCharacter(JSON.parse(snapshot));
    renderAll();
    saveLocalSheet(character);
    if (editingSavedGroupMember) void persistSavedGroupMemberSheet();
    else void persistToOwlbearToken();
    showSimpleToast(actionLabel, "Alteração aplicada à ficha.");
  } catch {
    showSimpleToast("Histórico indisponível", "Não foi possível restaurar esta versão da ficha.");
  } finally {
    applyingHistory = false;
    updateHistoryButtons();
  }
}

function undoSheetEdit() {
  const key = currentHistoryKey();
  if (key !== historyKey) { resetHistoryBaseline(); return; }
  const entry = sheetHistory.stack(key).undo();
  if (!entry) { showSimpleToast("Nada para desfazer", "Nenhuma edição anterior neste personagem."); updateHistoryButtons(); return; }
  applyHistorySnapshot(entry.snapshot, `Desfeito: ${entry.label}`);
}

function redoSheetEdit() {
  const key = currentHistoryKey();
  if (key !== historyKey) { resetHistoryBaseline(); return; }
  const entry = sheetHistory.stack(key).redo();
  if (!entry) { showSimpleToast("Nada para refazer", "Nenhuma edição desfeita para refazer."); updateHistoryButtons(); return; }
  applyHistorySnapshot(entry.snapshot, `Refeito: ${entry.label}`);
}

function emitLiveSheetEdit() {
  if (!obrReady || !activeTokenId || applyingRemoteLive) return;
  if (liveSendTimer) window.clearTimeout(liveSendTimer);
  liveSendTimer = window.setTimeout(() => { void sendLiveSheetEdit(); }, 120);
}

async function sendLiveSheetEdit() {
  if (!obrReady || !activeTokenId || applyingRemoteLive) return;
  const tokenId = activeTokenId;
  let memberId: string | undefined;
  try {
    const items = await OBR.scene.items.getItems([tokenId]);
    const token = items[0];
    if (token) memberId = sheetCopyIdentity(token) || undefined;
  } catch { /* segue sem memberId */ }
  const message = buildLiveSheetMessage({
    instanceId: EXTENSION_INSTANCE_ID,
    tokenId,
    memberId,
    actorName: playerName || "Jogador",
    sheet: JSON.parse(JSON.stringify(character))
  });
  try { await OBR.broadcast.sendMessage(SHEET_LIVE_CHANNEL, message); } catch { /* ignora */ }
  try {
    const backendUrl = (localStorage.getItem(STORAGE_BACKEND_URL) || "").trim();
    const roomId = String((OBR.room as unknown as { id?: string }).id || "");
    const url = liveBackendPublishUrl(backendUrl, roomId);
    if (url) await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(message) }).catch(() => {});
  } catch { /* backend opcional */ }
}

function receiveLiveSheetEdit(raw: unknown) {
  if (!isLiveSheetMessage(raw) || shouldIgnoreLiveMessage(raw, EXTENSION_INSTANCE_ID)) return;
  const key = `${raw.tokenId || raw.memberId || "local"}`;
  const last = liveLastTimestamps.get(key) || 0;
  if (!isNewerLiveMessage(raw, last)) return;
  liveLastTimestamps.set(key, raw.timestamp);
  if (!activeTokenId || raw.tokenId !== activeTokenId) return;
  try {
    applyingRemoteLive = true;
    character = hydrateCharacter(raw.sheet as Partial<CicatrizesCharacter>);
    saveLocalSheet(character);
    renderAll();
  } catch { /* payload inválido */ }
  finally { applyingRemoteLive = false; }
  showSimpleToast("Ficha atualizada ao vivo", `${raw.actorName || "Outro dispositivo"} editou esta ficha.`);
}

function connectLiveBackend() {
  if (!obrReady || typeof EventSource === "undefined") return;
  const backendUrl = (localStorage.getItem(STORAGE_BACKEND_URL) || "").trim();
  const roomId = String((OBR.room as unknown as { id?: string }).id || "");
  const url = liveBackendEventsUrl(backendUrl, roomId);
  if (!url || url === liveBackendConnectedUrl) return;
  try { liveBackendSource?.close(); } catch { /* ignora */ }
  liveBackendSource = null;
  liveBackendConnectedUrl = url;
  try {
    const source = new EventSource(url);
    source.onmessage = (event) => {
      try { receiveLiveSheetEdit(JSON.parse(String(event.data || ""))); } catch { /* ignora */ }
    };
    source.onerror = () => { /* EventSource reconecta automaticamente */ };
    liveBackendSource = source;
  } catch {
    liveBackendConnectedUrl = "";
  }
}

function scheduleSave() {
  recordHistoryStep();
  if (githubSaveState === "saved" && githubSavedFingerprint !== getCharacterFingerprint()) setGithubSaveState("dirty");
  else if (githubSaveState === "unknown" || githubSaveState === "error") setGithubSaveState("dirty");
  saveLocalSheet(character);
  emitLiveSheetEdit();
  if (saveTimer) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    if (editingSavedGroupMember) void persistSavedGroupMemberSheet();
    else void persistToOwlbearToken();
  }, 450);
}

async function backupSavedGroupMemberToGithub(sheet: CicatrizesCharacter, editing: EditingSavedGroupMember) {
  const backendUrl = (localStorage.getItem(STORAGE_BACKEND_URL) || "").trim().replace(/\/$/, "");
  if (!backendUrl) throw new Error("O Mestre ainda não configurou o endereço do backend na sala.");
  const response = await fetch(backendUrl + "/api/sheet-backup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ memberId: editing.memberId, playerName: sheet.player || playerName || "Jogador", character: sheet }) });
  const result = await response.json().catch(() => ({})) as { ok?: boolean; path?: string; error?: string };
  if (!response.ok || !result.ok) throw new Error(result.error || "O backend não conseguiu gravar a cópia no GitHub.");
  return result.path || "";
}

function buildGroupBackupMemberPayload(member: Item, sheetOverride?: CicatrizesCharacter) {
  const originalSheet = member.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
  const sheet = sheetOverride || originalSheet;
  const memberId = String(member.metadata[GROUP_MEMBER_ID_KEY] || member.id);
  const tokenName = String((member as Item & { name?: string }).name || sheet?.name || "Personagem");
  const memberPlayerName = String(sheet?.player || (member.metadata[PLAYER_META_KEY] as { name?: string } | undefined)?.name || "");
  const token = sheetOverride
    ? ({ ...JSON.parse(JSON.stringify(member)), metadata: { ...member.metadata, [TOKEN_META_KEY]: JSON.parse(JSON.stringify(sheetOverride)) } } as Item)
    : member;
  return {
    memberId,
    tokenId: member.id,
    tokenName,
    playerName: memberPlayerName,
    characterName: String(sheet?.name || tokenName),
    characterType: sheet?.characterType || "UNKNOWN",
    sheet: sheet || null,
    token
  };
}

async function backupGroupMemberToGithub(sheet: CicatrizesCharacter, editing: EditingSavedGroupMember) {
  const backendUrl = (localStorage.getItem(STORAGE_BACKEND_URL) || "").trim().replace(/\/$/, "");
  if (!backendUrl) throw new Error("O Mestre ainda não configurou o endereço do backend na sala.");
  const groups = savedGroupRosters.filter(group => group.members.some(member => String(member.metadata[GROUP_MEMBER_ID_KEY] || member.id) === editing.memberId));
  if (!groups.length) throw new Error("Nenhum grupo salvo contém este personagem.");
  const paths: string[] = [];
  try {
    const individualPath = await backupSavedGroupMemberToGithub(sheet, editing);
    if (individualPath) paths.push(individualPath);
  } catch (error) {
    // O backup individual é importante, mas não deve impedir a atualização do grupo.
    console.warn("[Cicatrizes] Backup individual pendente:", error);
    throw error;
  }
  for (const group of groups) {
    const target = group.members.find(member => String(member.metadata[GROUP_MEMBER_ID_KEY] || member.id) === editing.memberId);
    if (!target) continue;
    const memberPayload = buildGroupBackupMemberPayload(target, sheet);
    const fallbackMembers = group.members.map(member => {
      const payload = buildGroupBackupMemberPayload(member);
      return payload.memberId === editing.memberId ? memberPayload : payload;
    });
    const response = await fetch(backendUrl + "/api/group-member-backup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        group: { id: group.id, name: group.name, createdAt: group.createdAt, updatedAt: Date.now() },
        member: memberPayload,
        fallbackMembers
      })
    });
    const result = await response.json().catch(() => ({})) as { ok?: boolean; path?: string; error?: string };
    if (!response.ok || !result.ok) throw new Error(result.error || "O backend não conseguiu atualizar o backup do grupo no GitHub.");
    if (result.path) paths.push(result.path);
  }
  return paths;
}

function readPendingGroupBackups(): PendingGroupBackup[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_PENDING_BACKUPS) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((item): item is PendingGroupBackup => Boolean(item && typeof item.memberId === "string" && typeof item.groupId === "string" && item.sheet && typeof item.sheet === "object"))
      .slice(0, 80);
  } catch {
    return [];
  }
}
function writePendingGroupBackups(list: PendingGroupBackup[]) {
  try {
    localStorage.setItem(STORAGE_PENDING_BACKUPS, JSON.stringify(list.slice(0, 80)));
  } catch {
    // armazenamento cheio ou bloqueado: o backup será tentado novamente na próxima edição
  }
}
function schedulePendingBackupRetry(delay = 20000) {
  if (pendingBackupRetryTimer !== null) return;
  pendingBackupRetryTimer = window.setTimeout(() => {
    pendingBackupRetryTimer = null;
    void flushPendingGroupBackups();
  }, delay);
}
function enqueuePendingGroupBackup(sheet: CicatrizesCharacter, editing: EditingSavedGroupMember) {
  const list = readPendingGroupBackups().filter(item => !(item.memberId === editing.memberId && item.groupId === editing.groupId));
  list.push({
    memberId: editing.memberId,
    groupId: editing.groupId,
    sheet: JSON.parse(JSON.stringify(sheet)) as CicatrizesCharacter,
    playerName: sheet.player || playerName || "Jogador",
    updatedAt: Date.now(),
    attempts: 0
  });
  writePendingGroupBackups(list);
  schedulePendingBackupRetry();
}
function recordPendingBackupFailure(memberId: string, groupId: string) {
  const list = readPendingGroupBackups();
  let changed = false;
  const next = list.flatMap((item) => {
    if (item.memberId !== memberId || item.groupId !== groupId) return [item];
    changed = true;
    const attempts = (Number(item.attempts) || 0) + 1;
    if (attempts >= 25) {
      console.warn("[Cicatrizes] Backup pendente descartado após 25 tentativas sem sucesso:", item.memberId);
      return [];
    }
    return [{ ...item, attempts }];
  });
  if (changed) writePendingGroupBackups(next);
}
function clearPendingGroupBackup(memberId: string, groupId: string) {
  const list = readPendingGroupBackups();
  const filtered = groupId
    ? list.filter(item => !(item.memberId === memberId && item.groupId === groupId))
    : list.filter(item => item.memberId !== memberId);
  if (filtered.length !== list.length) writePendingGroupBackups(filtered);
}
async function flushPendingGroupBackups() {
  if (pendingBackupFlushRunning) return;
  const list = readPendingGroupBackups();
  if (!list.length) return;
  const backendUrl = (localStorage.getItem(STORAGE_BACKEND_URL) || "").trim().replace(/\/$/, "");
  if (!backendUrl) return;
  pendingBackupFlushRunning = true;
  try {
    for (const item of list) {
      try {
        const paths = await backupGroupMemberToGithub(item.sheet, {
          groupId: item.groupId,
          memberId: item.memberId,
          displayName: item.sheet.name || "Personagem",
          returnTab: "grupo"
        });
        clearPendingGroupBackup(item.memberId, item.groupId);
        console.info("[Cicatrizes] Backup pendente enviado ao GitHub:", paths);
      } catch (error) {
        console.warn("[Cicatrizes] Backup pendente ainda não enviado:", error);
        recordPendingBackupFailure(item.memberId, item.groupId);
        schedulePendingBackupRetry(30000);
        break;
      }
    }
  } finally {
    pendingBackupFlushRunning = false;
    if (readPendingGroupBackups().length) schedulePendingBackupRetry(30000);
  }
}

function queueSavedGroupGithubBackup(sheet: CicatrizesCharacter, editing: EditingSavedGroupMember) {
  pendingSavedGroupBackup = { sheet: JSON.parse(JSON.stringify(sheet)) as CicatrizesCharacter, editing: { ...editing } };
  if (savedGroupBackupTimer !== null) window.clearTimeout(savedGroupBackupTimer);
  savedGroupBackupTimer = window.setTimeout(() => {
    savedGroupBackupTimer = null;
    const pending = pendingSavedGroupBackup; pendingSavedGroupBackup = null;
    if (!pending) return;
    void backupGroupMemberToGithub(pending.sheet, pending.editing)
      .then(paths => {
        clearPendingGroupBackup(pending.editing.memberId, pending.editing.groupId);
        console.info("[Cicatrizes] Backup da ficha e dos grupos salvo no GitHub:", paths);
      })
      .catch(error => {
        console.warn("[Cicatrizes] Backup dos grupos pendente:", error);
        enqueuePendingGroupBackup(pending.sheet, pending.editing);
        showSimpleToast("Ficha salva; backup pendente", error instanceof Error ? error.message : "Verifique a conexão do backend.");
      });
  }, 2500);
}

function sheetCopyIdentity(item: Item): string {
  return String(item.metadata[GROUP_MEMBER_ID_KEY] || item.id);
}

/** Propaga a ficha para todas as cópias do mesmo integrante na cena aberta. */
async function propagateSheetToSceneCopies(memberId: string, sheet: CicatrizesCharacter, excludeIds: string[] = []): Promise<number> {
  if (!obrReady || !memberId) return 0;
  const serialized = JSON.parse(JSON.stringify(sheet)) as CicatrizesCharacter;
  const copies = await OBR.scene.items.getItems(item =>
    item.layer === "CHARACTER" &&
    !excludeIds.includes(item.id) &&
    Boolean(item.metadata[TOKEN_META_KEY]) &&
    sheetCopyIdentity(item) === memberId
  );
  const changed = copies.filter(item => JSON.stringify(item.metadata[TOKEN_META_KEY]) !== JSON.stringify(serialized));
  if (!changed.length) return 0;
  await OBR.scene.items.updateItems(changed, drafts => {
    for (const draft of drafts) draft.metadata[TOKEN_META_KEY] = JSON.parse(JSON.stringify(serialized));
  });
  return changed.length;
}

function broadcastSavedGroupSheet(groupId: string, memberId: string, sheet: CicatrizesCharacter) {
  if (!obrReady) return;
  void OBR.broadcast.sendMessage(SHEET_SYNC_CHANNEL, {
    kind: "saved-member-sheet",
    groupId,
    memberId,
    sheet: JSON.parse(JSON.stringify(sheet)) as CicatrizesCharacter,
    updatedAt: Date.now(),
    senderId: EXTENSION_INSTANCE_ID
  }).catch(() => {});
}

async function receiveSavedGroupSheetSync(data: unknown) {
  if (playerRole !== "GM" || !obrReady) return;
  const payload = data as { kind?: string; memberId?: string; sheet?: CicatrizesCharacter; senderId?: string } | null;
  if (!payload || payload.kind !== "saved-member-sheet" || !payload.memberId || !payload.sheet || typeof payload.sheet !== "object") return;
  if (payload.senderId === EXTENSION_INSTANCE_ID) return;
  const memberId = String(payload.memberId);
  const sheet = JSON.parse(JSON.stringify(payload.sheet)) as CicatrizesCharacter;
  try {
    const meta = await OBR.room.getMetadata();
    const sharedGroups = await readSharedValue(ROOM_SAVED_GROUPS_KEY, meta);
    const current = Array.isArray(sharedGroups) ? sharedGroups as SavedGroupRoster[] : savedGroupRosters;
    let changed = false;
    const next = current.map(group => {
      let groupChanged = false;
      const members = group.members.map(member => {
        if (sheetCopyIdentity(member) !== memberId) return member;
        const existing = member.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
        if (existing && JSON.stringify(existing) === JSON.stringify(sheet)) return member;
        changed = true;
        groupChanged = true;
        return { ...member, metadata: { ...member.metadata, [TOKEN_META_KEY]: JSON.parse(JSON.stringify(sheet)) } } as Item;
      });
      return groupChanged ? { ...group, members, updatedAt: Date.now() } : group;
    });
    if (changed) {
      await persistSharedValue(ROOM_SAVED_GROUPS_KEY, next);
      savedGroupRosters = next;
    }
    // Atualiza também as cópias do integrante na cena (inclusive quando o token não está em nenhum grupo salvo).
    const updatedCopies = await propagateSheetToSceneCopies(memberId, sheet);
    if (updatedCopies > 0) {
      await refreshSceneTokens();
      if (currentTab === "grupo" || currentTab === "meus-personagens") renderTabContent();
    }
  } catch (error) {
    console.warn("[Cicatrizes] Falha ao consolidar ficha recebida do jogador:", error);
  }
}

async function persistSavedGroupMemberSheet(notify = false) {
  const editing = editingSavedGroupMember;
  if (!editing || !obrReady) return;
  const savedMember = savedGroupRosters.flatMap(group => group.members).find(member => String(member.metadata[GROUP_MEMBER_ID_KEY] || member.id) === editing.memberId);
  const savedSheet = savedMember?.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
  const grants = savedMember && Array.isArray(savedMember.metadata[EDIT_ACCESS_KEY]) ? savedMember.metadata[EDIT_ACCESS_KEY] as string[] : [];
  if (!savedMember || !canAccessCharacterSheet(savedSheet, savedMember.createdUserId, grants)) {
    showSimpleToast("Permissão revogada", "O Mestre removeu seu acesso a esta ficha. As alterações não foram salvas.");
    editingSavedGroupMember = null;
    return;
  }
  const updatedSheet = JSON.parse(JSON.stringify(character)) as CicatrizesCharacter;
  const belongs = savedGroupRosters.some(group => group.members.some(member => String(member.metadata[GROUP_MEMBER_ID_KEY] || member.id) === editing.memberId));
  if (!belongs) {
    showSimpleToast("Modelo não encontrado", "Este integrante não está mais nos grupos salvos.");
    return;
  }
  const next = savedGroupRosters.map(group => {
    const hasMember = group.members.some(member => String(member.metadata[GROUP_MEMBER_ID_KEY] || member.id) === editing.memberId);
    if (!hasMember) return group;
    return {
      ...group,
      members: group.members.map(member => {
        const identity = String(member.metadata[GROUP_MEMBER_ID_KEY] || member.id);
        if (identity !== editing.memberId) return member;
        return { ...member, metadata: { ...member.metadata, [TOKEN_META_KEY]: JSON.parse(JSON.stringify(updatedSheet)) } } as Item;
      }),
      updatedAt: Date.now()
    };
  });

  const runBackup = async () => {
    try {
      const paths = await backupGroupMemberToGithub(updatedSheet, editing);
      clearPendingGroupBackup(editing.memberId, editing.groupId);
      showSimpleToast("Ficha e grupos salvos", `Alterações gravadas nos backups do GitHub${paths.length ? `: ${paths.join(", ")}` : ""}.`);
    } catch (error) {
      console.warn("[Cicatrizes] Falha no backup final:", error);
      enqueuePendingGroupBackup(updatedSheet, editing);
      showSimpleToast("Ficha salva; backup pendente", error instanceof Error ? error.message : "Verifique a conexão do backend.");
    }
  };

  if (playerRole !== "GM") {
    // Jogador: gravação local otimista + broadcast para o Mestre consolidar a
    // metadata da sala e atualizar as cópias na cena + backup direto no GitHub (merge).
    savedGroupRosters = next;
    broadcastSavedGroupSheet(editing.groupId, editing.memberId, updatedSheet);
    try { await propagateSheetToSceneCopies(editing.memberId, updatedSheet); } catch { /* sem permissão: o Mestre atualiza pelo broadcast */ }
    if (notify) {
      if (savedGroupBackupTimer !== null) window.clearTimeout(savedGroupBackupTimer);
      savedGroupBackupTimer = null;
      pendingSavedGroupBackup = null;
      await runBackup();
    } else {
      queueSavedGroupGithubBackup(updatedSheet, editing);
    }
    return;
  }

  try {
    await persistSharedValue(ROOM_SAVED_GROUPS_KEY, next);
  } catch (error) {
    showSimpleToast("Falha ao salvar", error instanceof Error ? error.message : "Não foi possível gravar os grupos na sala.");
    return;
  }
  savedGroupRosters = next;
  // Atualiza também todas as cópias do mesmo integrante na cena atualmente aberta
  // (token original, cópias coladas e cópias de outros grupos com o mesmo memberId).
  try {
    const updatedCopies = await propagateSheetToSceneCopies(editing.memberId, updatedSheet);
    if (updatedCopies > 0) await refreshSceneTokens();
  } catch (error) {
    console.warn("[Cicatrizes] Não foi possível atualizar cópias do integrante na cena:", error);
  }
  if (notify) {
    if (savedGroupBackupTimer !== null) window.clearTimeout(savedGroupBackupTimer);
    savedGroupBackupTimer = null;
    pendingSavedGroupBackup = null;
    await runBackup();
  } else {
    queueSavedGroupGithubBackup(updatedSheet, editing);
  }
}

async function saveCharacterToGithub() {
  if (character.characterType !== "PLAYER") {
    setGithubSaveState("error", "O backup individual no GitHub aceita fichas de jogadores.");
    showSimpleToast("Backup indisponível", "O backup individual no GitHub aceita fichas de jogadores.");
    return;
  }
  const backendUrl = (localStorage.getItem(STORAGE_BACKEND_URL) || "").trim().replace(/\/$/, "");
  if (!backendUrl) {
    setGithubSaveState("error", "Configure o endereço do backend nas configurações.");
    showSimpleToast("Backend não configurado", "Configure a URL do backend nas configurações da extensão.");
    return;
  }
  setGithubSaveState("saving");
  try {
    if (editingSavedGroupMember) {
      await persistSavedGroupMemberSheet(false);
      if (savedGroupBackupTimer !== null) window.clearTimeout(savedGroupBackupTimer);
      savedGroupBackupTimer = null;
      pendingSavedGroupBackup = null;
    } else if (obrReady && activeTokenId) {
      await persistToOwlbearToken(false);
    }
    const memberId = editingSavedGroupMember?.memberId || activeTokenId;
    if (!memberId) throw new Error("Selecione um token ou abra um personagem salvo para identificar a ficha.");
    const response = await fetch(backendUrl + "/api/sheet-backup", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberId, playerName: character.player || playerName || "Jogador", character })
    });
    const result = await response.json().catch(() => ({})) as { ok?: boolean; path?: string; url?: string; error?: string };
    if (!response.ok || !result.ok) throw new Error(result.error || "O backend não confirmou a gravação no GitHub.");
    githubSavedFingerprint = getCharacterFingerprint();
    githubSavedMemberId = memberId;
    setGithubSaveState("saved", result.path ? "Salvo em " + result.path : "GitHub confirmou o backup.");
    showSimpleToast("Ficha salva no GitHub", result.path || "O backup foi confirmado pelo GitHub.");
  } catch (error) {
    setGithubSaveState("error", error instanceof Error ? error.message : "Falha ao salvar no GitHub.");
    showSimpleToast("Falha no backup do GitHub", error instanceof Error ? error.message : "Verifique o backend e tente novamente.");
  }
}

async function syncTokenSheetToSavedGroups(token: Item, updatedSheet: CicatrizesCharacter) {
  if (!obrReady) return;
  const memberId = sheetCopyIdentity(token);
  const buildBackupContext = (groupId: string): EditingSavedGroupMember => ({
    groupId,
    memberId,
    displayName: updatedSheet.name || String(token.name || "Personagem"),
    returnTab: "grupo"
  });
  const roomMetadata = await OBR.room.getMetadata();
  const roomGroups = await readSharedValue(ROOM_SAVED_GROUPS_KEY, roomMetadata);
  if (!Array.isArray(roomGroups)) {
    // Jogador: transmite mesmo sem grupos salvos para o Mestre alinhar as cópias da cena.
    if (playerRole !== "GM") broadcastSavedGroupSheet("", memberId, updatedSheet);
    return;
  }
  let changed = false;
  const next = (roomGroups as SavedGroupRoster[]).map(group => {
    let groupChanged = false;
    const members = group.members.map(member => {
      const identity = String(member.metadata[GROUP_MEMBER_ID_KEY] || member.id);
      if (identity !== memberId) return member;
      const current = member.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
      if (current && JSON.stringify(current) === JSON.stringify(updatedSheet)) return member;
      changed = true;
      groupChanged = true;
      return { ...member, metadata: { ...member.metadata, [TOKEN_META_KEY]: JSON.parse(JSON.stringify(updatedSheet)) } } as Item;
    });
    return groupChanged ? { ...group, members, updatedAt: Date.now() } : group;
  });
  const affected = next.find(group => group.members.some(member => sheetCopyIdentity(member) === memberId));
  // Jogadores não podem (e não precisam) reescrever a metadata da sala:
  // guardam a cópia local, avisam o Mestre por broadcast (que consolida a
  // metadata e atualiza as cópias na cena) e enviam o backup ao GitHub pelo backend.
  if (playerRole !== "GM") {
    if (changed) savedGroupRosters = next;
    // Transmite sempre (mesmo sem grupo salvo) para o Mestre alinhar cópias na cena.
    broadcastSavedGroupSheet(affected?.id || "", memberId, updatedSheet);
    if (affected && changed) queueSavedGroupGithubBackup(updatedSheet, buildBackupContext(affected.id));
    return;
  }
  if (!changed) return;
  // Usa a versão mais recente lida da metadata da sala para não substituir
  // alterações de outros grupos que não estejam no estado local deste cliente.
  await persistSharedValue(ROOM_SAVED_GROUPS_KEY, next);
  savedGroupRosters = next;
  if (affected) queueSavedGroupGithubBackup(updatedSheet, buildBackupContext(affected.id));
}

async function persistToOwlbearToken(notify = false) {
  saveLocalSheet(character);
  if (!obrReady || !activeTokenId) {
    if (notify) showSimpleToast("Ficha salva localmente", "Os dados foram gravados no navegador.");
    return;
  }

  const tokenId = activeTokenId;
  try {
    const latestItems = await OBR.scene.items.getItems([tokenId]);
    const latestToken = latestItems[0];
    const latestSheet = latestToken?.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
    const grants = latestToken && Array.isArray(latestToken.metadata[EDIT_ACCESS_KEY])
      ? latestToken.metadata[EDIT_ACCESS_KEY] as string[]
      : [];
    if (!latestToken || !canAccessCharacterSheet(latestSheet, latestToken.createdUserId, grants)) {
      throw new Error("Acesso negado ou permissão removida pelo Mestre.");
    }
    const sheetSnapshot = JSON.parse(JSON.stringify(character)) as CicatrizesCharacter;

    await OBR.scene.items.updateItems([tokenId], drafts => {
      const item = drafts.find(draft => draft.id === tokenId);
      if (!item) throw new Error("O token não está mais disponível nesta cena.");
      const currentSheet = item.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
      const currentGrants = Array.isArray(item.metadata[EDIT_ACCESS_KEY]) ? item.metadata[EDIT_ACCESS_KEY] as string[] : [];
      if (!canAccessCharacterSheet(currentSheet, item.createdUserId, currentGrants)) {
        throw new Error("Acesso negado. O Mestre removeu sua permissão para editar esta ficha.");
      }
      item.metadata[TOKEN_META_KEY] = JSON.parse(JSON.stringify(sheetSnapshot));
    });
    await syncAutomaticLifeConditions(tokenId);
    // v0.22.2: propaga a ficha para as demais cópias do mesmo integrante já
    // presentes na cena (ex.: tokens colados pelo gerenciador de grupos).
    const memberId = sheetCopyIdentity(latestToken);
    try {
      const updatedCopies = await propagateSheetToSceneCopies(memberId, sheetSnapshot, [tokenId]);
      if (updatedCopies > 0) await refreshSceneTokens();
    } catch (copyError) {
      console.warn("[Cicatrizes] Não foi possível atualizar as cópias do token na cena:", copyError);
    }
    await syncTokenSheetToSavedGroups(latestToken, sheetSnapshot);
    await syncAllHpBars();
    if (notify) showSimpleToast("Ficha sincronizada", `Ficha de ${character.name || "Mercenário"} salva no token, nas cópias da cena e nos grupos salvos.`);
  } catch (error) {
    console.error("[Cicatrizes] Falha ao salvar ficha no token:", error);
    if (notify || playerRole !== "GM") {
      showSimpleToast("Não foi possível salvar", error instanceof Error ? error.message : "O Owlbear recusou a atualização da ficha.");
    }
  }
}

/* =========================================================
   ROLAGENS D100, DADOS LIVRES, SALA & DISCORD
========================================================= */
async function triggerRoll(params: {
  label: string;
  formula: string;
  rolls: number[];
  total: number;
  target?: number;
  outcome?: RollLogEntry["outcome"];
  characterName?: string;
  playerName?: string;
}) {
  const entry: RollLogEntry = {
    id: `roll_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    characterName: params.characterName || character.name || "Mercenário",
    playerName: params.playerName || playerName || "Jogador",
    label: params.label,
    formula: params.formula,
    total: params.total,
    rolls: params.rolls,
    target: params.target,
    outcome: params.outcome
  };

  rollLog = [entry, ...rollLog].slice(0, 25);
  updateLogBadge();
  showRollToast(entry);
  if (currentTab === "mesa" && document.getElementById("tab-content")) renderTabContent();

  if (obrReady) {
    try { await OBR.broadcast.sendMessage(BROADCAST_CHANNEL, entry); } catch { /* broadcast opcional */ }
    try {
      const latestRaw = await readSharedValue(ROOM_LOG_KEY);
      const latest = Array.isArray(latestRaw) ? latestRaw as RollLogEntry[] : [];
      const merged = [entry, ...latest.filter(item => item?.id !== entry.id)].slice(0, 25);
      rollLog = merged;
      await persistSharedValue(ROOM_LOG_KEY, merged);
    } catch {
      // ignore
    }
  }

  // A instância ativa do Mestre centraliza o envio. A trava compartilhada
  // evita que dois popovers abertos pelo mesmo GM dupliquem mensagens.
  if (playerRole === "GM" && acquireDiscordRelay()) {
    rememberDiscordForwardedRoll(entry.id);
    void sendRollToDiscord(entry);
  }
}

function rememberDiscordForwardedRoll(id: string) {
  discordForwardedRollIds.add(id);
  if (discordForwardedRollIds.size > 100) {
    const oldest = discordForwardedRollIds.values().next().value;
    if (oldest) discordForwardedRollIds.delete(oldest);
  }
}
function acquireDiscordRelay(): boolean {
  if (playerRole !== "GM") return false;
  try {
    const now = Date.now();
    const raw = localStorage.getItem(DISCORD_RELAY_LOCK_KEY);
    const lock = raw ? JSON.parse(raw) as { owner?: string; expiresAt?: number } : null;
    if (lock?.owner && lock.owner !== EXTENSION_INSTANCE_ID && Number(lock.expiresAt) > now) return false;
    localStorage.setItem(DISCORD_RELAY_LOCK_KEY, JSON.stringify({ owner: EXTENSION_INSTANCE_ID, expiresAt: now + 15000 }));
    const confirmed = JSON.parse(localStorage.getItem(DISCORD_RELAY_LOCK_KEY) || "null") as { owner?: string } | null;
    return confirmed?.owner === EXTENSION_INSTANCE_ID;
  } catch {
    return false;
  }
}
type PendingDiscordRoll = { id: string; payload: unknown; attempts: number };
let discordQueueWorkerRunning = false;
let discordQueueRetryTimer: number | null = null;
const DISCORD_QUEUE_WORKER_KEY = `${EXT_ID}/discord-queue-worker`;
const discordQueueSleep = (ms: number) => new Promise(resolve => window.setTimeout(resolve, ms));
function readDiscordQueue(): PendingDiscordRoll[] { try { const value = JSON.parse(localStorage.getItem(STORAGE_DISCORD_QUEUE) || "[]"); return Array.isArray(value) ? value.filter(item => item && typeof item.id === "string" && item.payload && Number.isFinite(Number(item.attempts))).slice(0, 500) : []; } catch { return []; } }
function writeDiscordQueue(queue: PendingDiscordRoll[]) { localStorage.setItem(STORAGE_DISCORD_QUEUE, JSON.stringify(queue.slice(0, 500))); }
function buildDiscordPayload(entry: RollLogEntry) {
  const outcome = String(entry.outcome || ""); let color = 0xd97724; if (outcome === "CRÍTICO") color = 0x22c55e; else if (outcome === "ÓTIMO") color = 0x3b82f6; else if (outcome === "FALHA" || outcome === "ERRO CRÍTICO") color = 0xef4444;
  return { embeds: [{ title: (entry.characterName || "Mercenário") + " — " + (entry.label || "Rolagem"), color, fields: [{ name: "Jogador", value: "**" + (entry.playerName || "Jogador") + "**", inline: true }, { name: "Resultado", value: "**" + entry.total + "**", inline: true }, { name: "Fórmula", value: entry.formula || "1d100", inline: true }, ...(outcome ? [{ name: "Grau", value: "**" + outcome + "**", inline: true }] : []), ...(entry.rolls?.length ? [{ name: "Dados", value: "[" + entry.rolls.join(", ") + "]", inline: false }] : [])], footer: { text: "Cicatrizes v0.9" }, timestamp: new Date().toISOString() }], allowed_mentions: { parse: [] } };
}
function acquireDiscordQueueWorker(): boolean {
  try {
    const now = Date.now();
    const raw = localStorage.getItem(DISCORD_QUEUE_WORKER_KEY);
    const lock = raw ? JSON.parse(raw) as { owner?: string; expiresAt?: number } : null;
    if (lock?.owner && lock.owner !== EXTENSION_INSTANCE_ID && Number(lock.expiresAt) > now) return false;
    localStorage.setItem(DISCORD_QUEUE_WORKER_KEY, JSON.stringify({ owner: EXTENSION_INSTANCE_ID, expiresAt: now + 15000 }));
    const confirmed = JSON.parse(localStorage.getItem(DISCORD_QUEUE_WORKER_KEY) || "null") as { owner?: string } | null;
    return confirmed?.owner === EXTENSION_INSTANCE_ID;
  } catch { return true; }
}
function renewDiscordQueueWorker() {
  try {
    const raw = localStorage.getItem(DISCORD_QUEUE_WORKER_KEY);
    const lock = raw ? JSON.parse(raw) as { owner?: string } : null;
    if (lock?.owner === EXTENSION_INSTANCE_ID) localStorage.setItem(DISCORD_QUEUE_WORKER_KEY, JSON.stringify({ owner: EXTENSION_INSTANCE_ID, expiresAt: Date.now() + 15000 }));
  } catch { /* sem armazenamento compartilhado */ }
}
function releaseDiscordQueueWorker() {
  try {
    const raw = localStorage.getItem(DISCORD_QUEUE_WORKER_KEY);
    const lock = raw ? JSON.parse(raw) as { owner?: string } : null;
    if (lock?.owner === EXTENSION_INSTANCE_ID) localStorage.removeItem(DISCORD_QUEUE_WORKER_KEY);
  } catch { /* ignora */ }
}
function scheduleDiscordQueueRetry(delay: number) {
  if (discordQueueRetryTimer !== null) return;
  discordQueueRetryTimer = window.setTimeout(() => {
    discordQueueRetryTimer = null;
    void processDirectDiscordQueue();
  }, Math.max(150, delay));
}
/** Enfileira sem nunca sobrescrever itens que outro envio acabou de gravar. */
function enqueueDiscordRoll(entry: RollLogEntry): boolean {
  try {
    const queue = readDiscordQueue();
    if (queue.some(item => item.id === entry.id)) return true;
    if (queue.length >= 500) return false;
    queue.push({ id: entry.id, payload: buildDiscordPayload(entry), attempts: 0 });
    writeDiscordQueue(queue);
    return true;
  } catch (error) {
    console.error("[Cicatrizes] Não foi possível guardar a rolagem pendente:", error);
    return false;
  }
}
async function processDirectDiscordQueue() {
  if (discordQueueWorkerRunning) return;
  if (!readDiscordQueue().length) return;
  if (!acquireDiscordQueueWorker()) { scheduleDiscordQueueRetry(1200); return; }
  discordQueueWorkerRunning = true;
  try {
    while (true) {
      const queue = readDiscordQueue();
      const webhook = (localStorage.getItem(STORAGE_DISCORD_WEBHOOK) || "").trim();
      if (!queue.length || !webhook) break;
      renewDiscordQueueWorker();
      const item = queue[0];
      try {
        // FormData + no-cors evita preflight CORS. O navegador não expõe a resposta
        // do Discord neste modo; por isso enviamos com intervalo conservador.
        const form = new FormData();
        form.append("payload_json", JSON.stringify(item.payload));
        await fetch(webhook, { method: "POST", mode: "no-cors", body: form });
        // v0.23.6: relê a fila depois do fetch e remove somente este item. Antes,
        // writeDiscordQueue(queue.shift()) sobrescrevia a fila com a cópia lida
        // antes do fetch, apagando rolagens rápidas (ex.: testes em área) que
        // entraram enquanto o envio estava em andamento.
        writeDiscordQueue(readDiscordQueue().filter(entry => entry.id !== item.id));
        await discordQueueSleep(1200);
      } catch (error) {
        const fresh = readDiscordQueue();
        const target = fresh.find(entry => entry.id === item.id);
        if (target) target.attempts = Math.max(0, Number(target.attempts) || 0) + 1;
        try { writeDiscordQueue(fresh); } catch { /* fila indisponível */ }
        console.warn("[Cicatrizes] Falha de rede no Discord; rolagem mantida na fila.", error);
        await discordQueueSleep(Math.min(60000, 2000 * (2 ** Math.min(target?.attempts || 1, 5))));
      }
    }
  } finally {
    discordQueueWorkerRunning = false;
    releaseDiscordQueueWorker();
    if (readDiscordQueue().length && (localStorage.getItem(STORAGE_DISCORD_WEBHOOK) || "").trim()) scheduleDiscordQueueRetry(300);
  }
}
async function sendRollToDiscord(entry: RollLogEntry): Promise<boolean> {
  const webhook = (localStorage.getItem(STORAGE_DISCORD_WEBHOOK) || "").trim();
  if (!/^https:\/\/discord\.com\/api\/webhooks\/\d+\/[A-Za-z0-9._-]+(?:\?.*)?$/.test(webhook)) { showSimpleToast("Discord não configurado", "Informe um webhook válido do Discord nas configurações do Mestre."); return false; }
  const queue = readDiscordQueue();
  const alreadyQueued = queue.some(item => item.id === entry.id);
  if (!alreadyQueued && queue.length >= 500) { showSimpleToast("Fila do Discord cheia", "A rolagem foi registrada na mesa, mas a fila local atingiu 500 mensagens."); return false; }
  if (!alreadyQueued && !enqueueDiscordRoll(entry)) { showSimpleToast("Fila indisponível", "A rolagem ocorreu na mesa, mas não foi possível salvar o envio pendente."); return false; }
  void processDirectDiscordQueue(); return true;
}

// Retoma envios que ficaram pendentes no armazenamento local após recarregar a extensão.
if (localStorage.getItem(STORAGE_DISCORD_WEBHOOK)) void processDirectDiscordQueue();

function rollD100Check(
  label: string,
  targetValue: number,
  sessionMark?: { type: "skill" | "craft"; id: string }
) {
  const roll = Math.floor(Math.random() * 100) + 1;
  const clampedTarget = Math.max(1, Math.min(100, targetValue));
  const outcome = evaluateD100(roll, clampedTarget);

  // CRÍTICO, ÓTIMO e SUCESSO contam como sucesso para a marca da sessão.
  // Falha e erro crítico nunca adicionam a marca.
  if (sessionMark && outcome !== "FALHA" && outcome !== "ERRO CRÍTICO") {
    const marks = character.sessionMarks ||= { skills: [], crafts: [], craftNotes: "" };
    const list = sessionMark.type === "skill" ? marks.skills : marks.crafts;
    if (!list.includes(sessionMark.id)) {
      list.push(sessionMark.id);
      const selector = sessionMark.type === "skill" ? "[data-session-skill]" : "[data-session-craft]";
      const checkbox = Array.from(document.querySelectorAll<HTMLInputElement>(selector))
        .find(input => input.dataset[sessionMark.type === "skill" ? "sessionSkill" : "sessionCraft"] === sessionMark.id);
      if (checkbox) checkbox.checked = true;
      scheduleSave();
    }
  }

  triggerRoll({
    label,
    formula: `1d100 (Alvo ${clampedTarget})`,
    rolls: [roll],
    total: roll,
    target: clampedTarget,
    outcome
  });
}

function showRollToast(entry: RollLogEntry) {
  const toast = document.getElementById("roll-toast");
  if (!toast) return;

  let outcomeClass = "outcome-ok";
  if (entry.outcome === "CRÍTICO") outcomeClass = "outcome-crit";
  else if (entry.outcome === "ÓTIMO") outcomeClass = "outcome-great";
  else if (entry.outcome === "FALHA" || entry.outcome === "ERRO CRÍTICO") outcomeClass = "outcome-fail";

  toast.innerHTML = `
    <div class="toast-title">${escapeHtml(entry.characterName)} • ${escapeHtml(entry.label)}</div>
    <div class="toast-body">
      Resultado: <strong>${entry.total}</strong> <span style="color:var(--text-muted)">(${escapeHtml(entry.formula)})</span>
    </div>
    ${entry.outcome ? `<span class="toast-outcome ${outcomeClass}">${entry.outcome}</span>` : ""}
  `;
  toast.classList.remove("hidden");

  window.setTimeout(() => {
    toast.classList.add("hidden");
  }, 4800);
}

function showSimpleToast(title: string, msg: string) {
  const toast = document.getElementById("roll-toast");
  if (!toast) return;
  toast.innerHTML = `
    <div class="toast-title">${escapeHtml(title)}</div>
    <div class="toast-body">${escapeHtml(msg)}</div>
  `;
  toast.classList.remove("hidden");
  window.setTimeout(() => toast.classList.add("hidden"), 3200);
}


interface ShieldReactionInfo { name: string; defBonus: number; reaction: string }

/**
 * Pergunta, ANTES da rolagem do ataque, se o alvo usará a reação do escudo.
 * Retorna true quando a reação é usada (o chamador soma o bônus à Defesa).
 */
function askShieldReaction(targetName: string, shield: ShieldReactionInfo): Promise<boolean> {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "shield-reaction-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Reação de escudo");
    overlay.innerHTML = `
      <div class="shield-reaction-card">
        <header class="shield-reaction-header"><span aria-hidden="true">🛡</span><strong>REAÇÃO DE ESCUDO — ANTES DA ROLAGEM</strong></header>
        <p class="shield-reaction-target"><strong>${escapeHtml(targetName || "Alvo")}</strong> está prestes a ser atacado com <strong>${escapeHtml(shield.name || "Escudo")}</strong> equipado.</p>
        <p class="shield-reaction-effect">${escapeHtml(shield.reaction || "Reação de bloqueio")} — bônus de <strong>+${shield.defBonus} Defesa</strong> contra este ataque.</p>
        <p class="shield-reaction-hint">A decisão precisa ser tomada antes de rolar o ataque. Usar a reação consome a reação do turno.</p>
        <div class="shield-reaction-actions">
          <button type="button" class="btn btn-amber" data-shield-choice="yes">🛡 Usar reação do escudo (+${shield.defBonus} Defesa)</button>
          <button type="button" class="btn btn-dark" data-shield-choice="no">Não usar</button>
        </div>
      </div>`;
    let settled = false;
    const finish = (choice: boolean) => {
      if (settled) return;
      settled = true;
      document.removeEventListener("keydown", onKey);
      overlay.remove();
      resolve(choice);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); finish(false); }
    };
    overlay.querySelector<HTMLButtonElement>('[data-shield-choice="yes"]')?.addEventListener("click", () => finish(true));
    overlay.querySelector<HTMLButtonElement>('[data-shield-choice="no"]')?.addEventListener("click", () => finish(false));
    overlay.addEventListener("click", (event) => { if (event.target === overlay) finish(false); });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(overlay);
    overlay.querySelector<HTMLButtonElement>('[data-shield-choice="yes"]')?.focus();
  });
}

function evaluateAndMarkScarTrigger(item: Item, sheet: CicatrizesCharacter, appliedDamage: number, failedTriggerTest = false) {
  const hpMax = calculateDerivedStats(sheet).hpMax;
  const inCombat = combatTurnState.active && item.metadata[COMBAT_META_KEY] !== undefined;
  const previous = (item.metadata[TOKEN_SCAR_STATE_KEY] || {}) as { sceneTriggered?: boolean; combatTriggered?: boolean };
  const blocked = inCombat ? Boolean(previous.combatTriggered) : Boolean(previous.sceneTriggered);
  const result = evaluateScarTrigger({ damageAfterReduction: appliedDamage, maxHp: hpMax, failedTriggerTest, alreadyTriggeredThisSceneOrCombat: blocked });
  if (!result.triggered) return null;
  item.metadata[TOKEN_SCAR_STATE_KEY] = inCombat
    ? { ...previous, combatTriggered: true, lastTriggeredAt: Date.now() }
    : { ...previous, sceneTriggered: true, lastTriggeredAt: Date.now() };
  return { hpMax, threshold: result.threshold, reason: result.reason };
}

async function notifyScarTrigger(targetName: string, targetPlayer: string, appliedDamage: number, hpMax: number, reason: string) {
  const entry: RollLogEntry = {
    id: `scar_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    characterName: targetName || "Personagem",
    playerName: targetPlayer || "Jogador",
    label: "GATILHO DE CICATRIZ",
    formula: `${reason === "failed-test" ? "Falha em teste que causa Cicatriz" : "Dano após todas as reduções"} • limiar ${Math.ceil(hpMax * 2 / 3)} PV`,
    total: appliedDamage,
    rolls: []
  };
  showSimpleToast("Gatilho de Cicatriz", `${targetName}: o Mestre deve determinar Ferimento ou Desmembramento.`);
  if (obrReady) {
    try { await OBR.broadcast.sendMessage(BROADCAST_CHANNEL, entry); } catch { /* opcional */ }
    try {
      const latestRaw = await readSharedValue(ROOM_LOG_KEY);
      const current = Array.isArray(latestRaw) ? latestRaw as RollLogEntry[] : [];
      await persistSharedValue(ROOM_LOG_KEY, [entry, ...current.filter(item => item?.id !== entry.id)].slice(0, 25));
    } catch (error) { console.warn("[Cicatrizes] Falha ao sincronizar gatilho:", error); }
  }
  if (playerRole === "GM" && acquireDiscordRelay()) {
    rememberDiscordForwardedRoll(entry.id);
    void sendRollToDiscord(entry);
  }
}

function updateLogBadge() {
  const badge = document.getElementById("log-badge");
  if (badge) badge.textContent = String(rollLog.length);
}

/* =========================================================
   DIÁLOGOS ESTILIZADOS, AJUDA, GUIA RÁPIDO E ATALHOS
========================================================= */
type ConfirmDialogOptions = {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  input?: { label: string; value?: string; placeholder?: string; maxLength?: number };
};

function openConfirmDialog(options: ConfirmDialogOptions): Promise<string | boolean | null> {
  return new Promise(resolve => {
    const modal = document.getElementById("confirm-modal");
    const title = document.getElementById("confirm-title");
    const message = document.getElementById("confirm-message");
    const inputField = document.getElementById("confirm-input-field");
    const inputLabel = document.getElementById("confirm-input-label");
    const input = document.getElementById("confirm-input") as HTMLInputElement | null;
    const ok = document.getElementById("confirm-ok") as HTMLButtonElement | null;
    const cancel = document.getElementById("confirm-cancel");
    const close = document.getElementById("confirm-close");
    if (!modal || !title || !message || !ok) {
      resolve(options.input ? window.prompt(options.input.label, options.input.value || "") : window.confirm(options.message));
      return;
    }
    let settled = false;
    const finish = (value: string | boolean | null) => {
      if (settled) return;
      settled = true;
      modal.classList.add("hidden");
      ok.removeEventListener("click", onOk);
      cancel?.removeEventListener("click", onCancel);
      close?.removeEventListener("click", onCancel);
      modal.removeEventListener("click", onBackdrop);
      document.removeEventListener("keydown", onKey, true);
      resolve(value);
    };
    const onOk = () => finish(options.input ? (input?.value || "").trim() : true);
    const onCancel = () => finish(options.input ? null : false);
    const onBackdrop = (event: MouseEvent) => { if (event.target === modal) onCancel(); };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCancel();
      } else if (event.key === "Enter") {
        // Com input ou foco fora do Cancelar, Enter confirma.
        if (options.input || document.activeElement !== cancel) {
          event.preventDefault();
          onOk();
        }
      }
    };
    title.textContent = options.title || "CONFIRMAR";
    message.textContent = options.message;
    if (options.input && inputField && input && inputLabel) {
      inputField.hidden = false;
      inputLabel.textContent = options.input.label;
      input.placeholder = options.input.placeholder || "";
      input.value = options.input.value || "";
      input.maxLength = options.input.maxLength || 80;
    } else if (inputField) {
      inputField.hidden = true;
    }
    ok.textContent = options.confirmLabel || "Confirmar";
    ok.classList.toggle("btn-amber", !options.danger);
    ok.classList.toggle("btn-danger", Boolean(options.danger));
    if (cancel) cancel.textContent = options.cancelLabel || "Cancelar";
    modal.classList.remove("hidden");
    window.setTimeout(() => {
      if (options.input && input) { input.focus(); input.select(); }
      else ok.focus();
    }, 30);
    ok.addEventListener("click", onOk);
    cancel?.addEventListener("click", onCancel);
    close?.addEventListener("click", onCancel);
    modal.addEventListener("click", onBackdrop);
    document.addEventListener("keydown", onKey, true);
  });
}

async function confirmDialog(options: ConfirmDialogOptions | string): Promise<boolean> {
  const opts = typeof options === "string" ? { message: options } : options;
  const result = await openConfirmDialog(opts);
  return result === true || typeof result === "string";
}

function promptDialog(options: { title?: string; label: string; value?: string; placeholder?: string; maxLength?: number; confirmLabel?: string }): Promise<string | null> {
  return openConfirmDialog({
    title: options.title || "INFORME UM VALOR",
    message: "",
    confirmLabel: options.confirmLabel || "Confirmar",
    input: { label: options.label, value: options.value, placeholder: options.placeholder, maxLength: options.maxLength }
  }).then(result => (typeof result === "string" ? result : null));
}

/* ---------- Prévia de importação JSON ---------- */
let pendingImportSheet: CicatrizesCharacter | null = null;

function renderImportPreview(sheet: CicatrizesCharacter): string {
  const stats = calculateDerivedStats(sheet);
  const portrait = sheet.notes.portraitImage || "";
  const safePortrait = /^(https?:\/\/|data:image\/)/i.test(portrait) ? portrait : "";
  const initial = (sheet.name || "?").trim().charAt(0).toUpperCase() || "?";
  const kind = sheet.characterType === "NPC" ? "NPC" : "Jogador";
  const raceLine = [sheet.race, sheet.subrace].filter(Boolean).join(" · ");
  const powerCount = (sheet.magics?.length || 0) + (sheet.pactPatrons?.length || 0) + (sheet.incarnateAttacks?.length || 0) + (sheet.combatActions?.length || 0);
  const currentName = character.name || "sem nome";
  return `
    <div class="import-preview-hero">
      <div class="import-preview-avatar">${safePortrait ? `<img src="${escapeHtml(safePortrait)}" alt="" />` : escapeHtml(initial)}</div>
      <div>
        <p class="import-preview-name">${escapeHtml(sheet.name || "Sem nome")}</p>
        <p class="import-preview-sub">${escapeHtml([raceLine, sheet.archetype, kind].filter(Boolean).join(" · "))}${sheet.player ? ` · Jogador: ${escapeHtml(sheet.player)}` : ""}</p>
      </div>
    </div>
    <div class="import-preview-grid">
      <div class="import-preview-stat"><span>Vida (HP)</span><strong>${sheet.hpCurrent} / ${stats.hpMax}</strong></div>
      <div class="import-preview-stat"><span>Defesa total</span><strong>${stats.defesaTotal}</strong></div>
      <div class="import-preview-stat"><span>Redução de Dano</span><strong>${sheet.armorRD || 0}</strong></div>
      <div class="import-preview-stat"><span>Feitos</span><strong>${sheet.feats.length}</strong></div>
      <div class="import-preview-stat"><span>Itens</span><strong>${sheet.items.length}</strong></div>
      <div class="import-preview-stat"><span>Poderes e ações</span><strong>${powerCount}</strong></div>
    </div>
    <p class="import-preview-warning">Ao confirmar, a ficha atual (${escapeHtml(currentName)}) será substituída por esta importação. Exporte um backup antes se quiser mantê-la.</p>
  `;
}

function openImportPreviewModal(sheet: CicatrizesCharacter) {
  pendingImportSheet = sheet;
  const body = document.getElementById("import-preview-body");
  if (body) body.innerHTML = renderImportPreview(sheet);
  document.getElementById("import-preview-modal")?.classList.remove("hidden");
}

function closeImportPreviewModal() {
  pendingImportSheet = null;
  document.getElementById("import-preview-modal")?.classList.add("hidden");
}

/* ---------- Ajuda e guia rápido ---------- */
function openHelpModal() {
  document.getElementById("help-modal")?.classList.remove("hidden");
}

function closeHelpModal() {
  document.getElementById("help-modal")?.classList.add("hidden");
}

const ONBOARDING_STEPS: Array<{ icon: string; title: string; body: string }> = [
  {
    icon: "🗂",
    title: "Onde sua ficha fica salva",
    body: `<p>A ficha fica salva <strong>neste navegador</strong> (Ficha Local) ou <strong>no token do Owlbear</strong> quando um personagem está vinculado a você.</p><ul><li><strong>Exportar JSON</strong> gera um backup completo da ficha com o nome do personagem e a data.</li><li><strong>Importar JSON</strong> mostra uma prévia dos dados antes de substituir a ficha atual.</li><li>O Mestre pode gravar cópias no GitHub pelo botão <strong>Salvar no GitHub</strong>.</li></ul>`
  },
  {
    icon: "✦",
    title: "Crie e ajuste sua ficha",
    body: `<p>Use <strong>+ Nova Ficha</strong> para abrir o assistente de criação em 10 passos ou começar de uma ficha em branco.</p><ul><li>A ordem padrão das abas começa por <strong>Combate</strong> e <strong>Feitos</strong>; tudo pode ser editado depois.</li><li>O botão <strong>✎</strong> na barra de abas fixa favoritas e reordena as abas <strong>desta ficha</strong>.</li><li>O tema visual também fica salvo por ficha — inclusive <strong>Seguir o sistema</strong>.</li></ul>`
  },
  {
    icon: "🎲",
    title: "Rolagens, bandeja e atalhos",
    body: `<p>Role <strong>1d100</strong> direto pelo topo ou abra a <strong>Bandeja</strong> para dados de d4 a d100 com histórico e repetição.</p><ul><li>O Mestre pode enviar as rolagens ao Discord em <strong>⚙ Configurações</strong>.</li><li>Atalhos: <kbd>Espaço</kbd> focar seu token (funciona com a ficha aberta ou fechada), <kbd>R</kbd> rolar 1d100, <kbd>B</kbd> bandeja, <kbd>C</kbd> modo compacto, <kbd>Shift</kbd>+<kbd>Espaço</kbd> ficha compacta à esquerda, <kbd>I</kbd> iniciativa e <kbd>?</kbd> ajuda.</li><li>O resumo dos atalhos fica sempre visível na barra de controles.</li></ul>`
  }
];
let onboardingStep = 0;

function renderOnboardingStep() {
  const body = document.getElementById("onboarding-body");
  if (!body) return;
  const total = ONBOARDING_STEPS.length;
  const step = ONBOARDING_STEPS[onboardingStep];
  body.innerHTML = `<div class="onboarding-illustration" aria-hidden="true">${step.icon}</div><h3>${escapeHtml(step.title)}</h3>${step.body}`;
  const label = document.getElementById("onboarding-step-label");
  if (label) label.textContent = `${onboardingStep + 1} de ${total}`;
  const dots = document.getElementById("onboarding-dots");
  if (dots) dots.innerHTML = ONBOARDING_STEPS.map((_, index) => `<span class="onboarding-dot${index === onboardingStep ? " active" : ""}"></span>`).join("");
  const prev = document.getElementById("btn-onboarding-prev") as HTMLButtonElement | null;
  if (prev) prev.hidden = onboardingStep === 0;
  const next = document.getElementById("btn-onboarding-next") as HTMLButtonElement | null;
  if (next) next.textContent = onboardingStep === total - 1 ? "Começar agora ✓" : "Próximo →";
  const skip = document.getElementById("btn-onboarding-skip") as HTMLButtonElement | null;
  if (skip) skip.hidden = onboardingStep === total - 1;
}

function openOnboarding(startStep = 0) {
  onboardingStep = Math.max(0, Math.min(ONBOARDING_STEPS.length - 1, startStep));
  renderOnboardingStep();
  document.getElementById("onboarding-modal")?.classList.remove("hidden");
}

function closeOnboarding(markDone = true) {
  if (markDone) {
    try { localStorage.setItem(ONBOARDING_DONE_KEY, "1"); } catch { /* armazenamento indisponível */ }
  }
  document.getElementById("onboarding-modal")?.classList.add("hidden");
}

function maybeShowOnboarding() {
  if (!IS_MAIN_SHEET_WINDOW || actionRedirectedToMainPopover) return;
  let done = false;
  try { done = localStorage.getItem(ONBOARDING_DONE_KEY) === "1"; } catch { done = true; }
  if (!done) openOnboarding(0);
}

function initHelpAndDialogs() {
  document.getElementById("btn-organize-tabs")?.addEventListener("click", openTabsModal);
  document.getElementById("btn-close-tabs-modal")?.addEventListener("click", closeTabsModal);
  document.getElementById("btn-tabs-done")?.addEventListener("click", closeTabsModal);
  document.getElementById("btn-tabs-reset")?.addEventListener("click", resetTabPrefs);
  document.getElementById("tabs-modal")?.addEventListener("click", event => { if (event.target === event.currentTarget) closeTabsModal(); });

  document.getElementById("btn-help")?.addEventListener("click", openHelpModal);
  document.getElementById("btn-close-help")?.addEventListener("click", closeHelpModal);
  document.getElementById("btn-help-close-ok")?.addEventListener("click", closeHelpModal);
  document.getElementById("help-modal")?.addEventListener("click", event => { if (event.target === event.currentTarget) closeHelpModal(); });
  document.getElementById("btn-help-onboarding")?.addEventListener("click", () => { closeHelpModal(); openOnboarding(0); });
  document.getElementById("btn-help-tabs")?.addEventListener("click", () => { closeHelpModal(); openTabsModal(); });

  document.getElementById("btn-onboarding-next")?.addEventListener("click", () => {
    if (onboardingStep >= ONBOARDING_STEPS.length - 1) closeOnboarding(true);
    else { onboardingStep++; renderOnboardingStep(); }
  });
  document.getElementById("btn-onboarding-prev")?.addEventListener("click", () => {
    if (onboardingStep > 0) { onboardingStep--; renderOnboardingStep(); }
  });
  document.getElementById("btn-onboarding-skip")?.addEventListener("click", () => closeOnboarding(true));
  document.getElementById("btn-onboarding-close")?.addEventListener("click", () => closeOnboarding(true));
  document.getElementById("onboarding-modal")?.addEventListener("click", event => { if (event.target === event.currentTarget) closeOnboarding(true); });

  document.getElementById("btn-close-import-preview")?.addEventListener("click", closeImportPreviewModal);
  document.getElementById("btn-import-cancel")?.addEventListener("click", closeImportPreviewModal);
  document.getElementById("import-preview-modal")?.addEventListener("click", event => { if (event.target === event.currentTarget) closeImportPreviewModal(); });
  document.getElementById("btn-import-confirm")?.addEventListener("click", () => {
    if (!pendingImportSheet) return;
    const imported = pendingImportSheet;
    pendingImportSheet = null;
    document.getElementById("import-preview-modal")?.classList.add("hidden");
    character = imported;
    renderAll();
    scheduleSave();
    recordAudit("ADD", "Importação JSON", `Ficha "${character.name || "Sem Nome"}" importada`);
    showSimpleToast("Ficha Importada", `${character.name || "Personagem"} carregada com sucesso.`);
  });

  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    if (document.querySelector("#confirm-modal:not(.hidden)")) return;
    for (const id of ["help-modal", "import-preview-modal", "tabs-modal", "onboarding-modal"]) {
      const modal = document.getElementById(id);
      if (!modal || modal.classList.contains("hidden")) continue;
      event.preventDefault();
      if (id === "onboarding-modal") closeOnboarding(true);
      else if (id === "import-preview-modal") closeImportPreviewModal();
      else modal.classList.add("hidden");
      break;
    }
  });

  // Guia rápido na primeira abertura deste navegador.
  window.setTimeout(maybeShowOnboarding, 700);
}

function initKeyboardShortcuts() {
  document.addEventListener("keydown", event => {
    const target = event.target as HTMLElement | null;
    const typing = Boolean(target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)));
    if ((event.ctrlKey || event.metaKey) && !event.altKey) {
      const combo = event.key.toLowerCase();
      if (!typing && combo === "z" && !event.shiftKey) {
        event.preventDefault();
        undoSheetEdit();
        return;
      }
      if (!typing && (combo === "y" || (combo === "z" && event.shiftKey))) {
        event.preventDefault();
        redoSheetEdit();
        return;
      }
      return;
    }
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (typing) return;
    const key = event.key.toLowerCase();
    const trigger = (id: string) => document.getElementById(id)?.click();
    const openModals = document.querySelectorAll<HTMLElement>(".modal-backdrop:not(.hidden)");
    if (openModals.length) {
      const tray = document.getElementById("dice-tray-modal");
      if (key === "b" && tray && !tray.classList.contains("hidden") && openModals.length === 1) trigger("dice-tray-close");
      else if (event.key === "?") {
        const help = document.getElementById("help-modal");
        if (help && !help.classList.contains("hidden")) closeHelpModal();
      }
      return;
    }
    if ((event.code === "Space" || event.key === " " || event.key === "Spacebar") && !event.shiftKey) {
      event.preventDefault();
      if (!event.repeat) void focusOwnTokenFromShortcut();
      return;
    }
    if ((event.code === "Space" || event.key === " " || event.key === "Spacebar") && event.shiftKey) {
      // Shift+Espaço substitui o antigo atalho M (reservado pelo Owlbear Rodeo).
      if (!document.getElementById("btn-compact-left")) return;
      event.preventDefault();
      if (!event.repeat) trigger("btn-compact-left");
      return;
    }
    if (key === "r" && !event.shiftKey) {
      if (!document.getElementById("btn-roll-d100")) return;
      event.preventDefault();
      trigger("btn-roll-d100");
    } else if (key === "b" && !event.shiftKey) {
      if (!document.getElementById("btn-dice-tray")) return;
      event.preventDefault();
      trigger("btn-dice-tray");
    } else if (key === "c" && !event.shiftKey) {
      if (!document.getElementById("btn-compact-mode")) return;
      event.preventDefault();
      trigger("btn-compact-mode");
    } else if (key === "i" && !event.shiftKey) {
      event.preventDefault();
      openInitiativeWindow();
    } else if (event.key === "?") {
      if (!document.getElementById("btn-help")) return;
      event.preventDefault();
      openHelpModal();
    }
  });
}

/* =========================================================
   EVENTOS DA BARRA SUPERIOR & ABAS
========================================================= */
function bindTopbarEvents() {
  const appShell = document.querySelector<HTMLElement>(".app-shell");
  const mobileMenuButton = document.getElementById("btn-toggle-topbar") as HTMLButtonElement | null;
  const mobileMenuIcon = document.getElementById("mobile-toggle-icon");
  const mobileMenuLabel = document.getElementById("mobile-toggle-label");

  const setMobileMenuOpen = (open: boolean) => {
    appShell?.classList.toggle("mobile-topbar-open", open);
    mobileMenuButton?.setAttribute("aria-expanded", String(open));
    if (mobileMenuIcon) mobileMenuIcon.textContent = open ? "✕" : "☰";
    if (mobileMenuLabel) {
      mobileMenuLabel.textContent = open ? "Fechar Controles" : "Abrir Controles";
    }
    mobileMenuButton?.setAttribute(
      "aria-label",
      open ? "Fechar controles da ficha" : "Abrir controles da ficha"
    );
  };

  // No desktop, os controles começam visíveis; no celular, começam recolhidos.
  setMobileMenuOpen(!document.body.classList.contains("force-mobile"));

  mobileMenuButton?.addEventListener("click", () => {
    setMobileMenuOpen(!appShell?.classList.contains("mobile-topbar-open"));
  });

  document.querySelectorAll<HTMLButtonElement>(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.tab as TabId;
      if (!tab) return;
      currentTab = tab;
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderTabContent();
    });
  });

  const tokenSelect = document.getElementById("token-selector") as HTMLSelectElement | null;
  tokenSelect?.addEventListener("change", async () => {
    const val = tokenSelect.value;
    if (val === "local" && (!obrReady || playerRole === "GM")) {
      activeTokenId = null;
      character = loadLocalSheet();
      resetHistoryBaseline();
      renderAll();
      return;
    }
    const found = sceneTokens.find((t) => t.id === val);
    if (!found || !canAccessCharacterSheet(found.sheet, found.ownerId, found.editAccessIds)) {
      tokenSelect.value = activeTokenId || "";
      showSimpleToast("Ficha não vinculada a você", "Você só pode abrir fichas vinculadas ao seu jogador.");
      return;
    }
    activeTokenId = val;
    if (found) {
      void focusViewportOnToken(found.id);
      if (found.sheet) {
        character = hydrateCharacter(found.sheet);
      } else {
        character = createBlankCharacter();
        character.name = found.name;
        await persistToOwlbearToken(true);
        recordAudit("ADD", "Token", `Nova ficha criada para o token "${found.name}"`);
      }
      resetHistoryBaseline();
      renderAll();
    }
  });

  const hpCurInput = document.getElementById("kpi-hp-current") as HTMLInputElement | null;
  hpCurInput?.addEventListener("change", () => {
    const oldVal = character.hpCurrent;
    const newVal = parseInt(hpCurInput.value, 10) || 0;
    if (oldVal !== newVal) {
      character.hpCurrent = newVal;
      recordAudit("MODIFY", "Vida (HP)", `HP atual alterado de ${oldVal} para ${newVal}`);
      scheduleSave();
    }
  });

  const rdValueInput = document.getElementById("kpi-rd-value") as HTMLInputElement | null;
  rdValueInput?.addEventListener("change", () => {
    const equipRd = computeEquippedBonuses(character).armorRD;
    character.armorRD = Math.max(0, (parseInt(rdValueInput.value, 10) || 0) - equipRd);
    rdValueInput.value = String(character.armorRD + equipRd);
    recordAudit("MODIFY", "Redução de Dano", `RD definida como ${character.armorRD + equipRd}`);
    scheduleSave();
  });

  document.getElementById("btn-new")?.addEventListener("click", () => {
    const targetName = activeTokenId
      ? sceneTokens.find(token => token.id === activeTokenId)?.name || "token selecionado"
      : "ficha local deste navegador";
    const targetEl = document.getElementById("new-sheet-target");
    if (targetEl) targetEl.textContent = targetName;
    document.getElementById("new-sheet-modal")?.classList.remove("hidden");
  });

  document.getElementById("btn-export")?.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(character, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const baseName = (character.name || "ficha_cicatrizes")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "ficha_cicatrizes";
    const today = new Date();
    const dateStamp = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    a.href = url;
    a.download = `${baseName}_${dateStamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  const fileInput = document.getElementById("file-import") as HTMLInputElement | null;
  document.getElementById("btn-import")?.addEventListener("click", () => fileInput?.click());
  fileInput?.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Formato inválido");
        openImportPreviewModal(hydrateCharacter(parsed as Partial<CicatrizesCharacter>));
      } catch {
        showSimpleToast("Erro na Importação", "Arquivo JSON inválido.");
      }
    };
    reader.readAsText(file);
    fileInput.value = "";
  });

  document.getElementById("btn-roll-d100")?.addEventListener("click", () => {
    const roll = Math.floor(Math.random() * 100) + 1;
    triggerRoll({
      label: "Rolagem Livre 1d100",
      formula: "1d100",
      rolls: [roll],
      total: roll
    });
  });

  document.getElementById("btn-sync")?.addEventListener("click", () => {
    persistToOwlbearToken(true);
  });
  document.getElementById("btn-undo")?.addEventListener("click", () => undoSheetEdit());
  document.getElementById("btn-redo")?.addEventListener("click", () => redoSheetEdit());
  document.getElementById("btn-save-github")?.addEventListener("click", () => { void saveCharacterToGithub(); });

  document.getElementById("btn-mestre")?.addEventListener("click", () => {
    if (!obrReady || playerRole !== "GM") return;
    const url = new URL("./index.html", window.location.href);
    url.searchParams.set("tab", "bestiary");
    const windowId = `${EXT_ID}/bestiary-modal/${crypto.randomUUID()}`;
    url.searchParams.set("windowId", windowId);
    void OBR.modal.open({ id: windowId, url: url.toString(), width: 1420, height: 900 })
      .catch(error => console.error("[Cicatrizes] Não foi possível abrir outra janela do Mestre:", error));
  });

  document.getElementById("btn-log-toggle")?.addEventListener("click", () => {
    currentTab = "mesa";
    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.toggle("active", (b as HTMLElement).dataset.tab === "mesa");
    });
    renderTabContent();
  });

  const modal = document.getElementById("settings-modal");
  const urlInput = document.getElementById("discord-backend-url") as HTMLInputElement | null;
  const webhookInput = document.getElementById("discord-webhook-url") as HTMLInputElement | null;
  const bestiaryKeyInput = document.getElementById("bestiary-upload-key") as HTMLInputElement | null;
  document.getElementById("btn-close-sheet")?.addEventListener("click", () => {
    if (!obrReady) return;
    // Janelas abertas por popover (ficha do token, Mesa, Meus Personagens,
    // mecanismos) carregam o próprio popoverId e devem fechar a si mesmas,
    // não a Action principal da extensão.
    const ownPopoverId = PAGE_QUERY.get("popoverId");
    if (ownPopoverId) {
      void OBR.popover.close(ownPopoverId);
      return;
    }
    const requestedTab = PAGE_QUERY.get("tab");
    if (requestedTab === "meus-personagens") {
      void OBR.popover.close(`${EXT_ID}/my-characters-popover`);
      return;
    }
    void OBR.action.close();
  });

  const openSettingsModal = () => {
    if (urlInput) urlInput.value = localStorage.getItem(STORAGE_BACKEND_URL) || "";
    if (webhookInput) webhookInput.value = localStorage.getItem(STORAGE_DISCORD_WEBHOOK) || "";
    if (bestiaryKeyInput) bestiaryKeyInput.value = localStorage.getItem(STORAGE_BESTIARY_UPLOAD_KEY) || "";
    modal?.classList.remove("hidden");
    githubStatusCheckKey = "";
    void refreshGithubSaveStatus();
  };
  document.getElementById("btn-settings")?.addEventListener("click", openSettingsModal);
  document.getElementById("github-save-status")?.addEventListener("click", openSettingsModal);
  document.getElementById("btn-close-settings")?.addEventListener("click", () => {
    modal?.classList.add("hidden");
  });
  document.getElementById("btn-save-backend")?.addEventListener("click", () => {
    if (urlInput) {
      const backendUrl = urlInput.value.trim().replace(/\/$/, "");
      localStorage.setItem(STORAGE_BACKEND_URL, backendUrl);
      if (webhookInput) localStorage.setItem(STORAGE_DISCORD_WEBHOOK, webhookInput.value.trim());
      if (bestiaryKeyInput) localStorage.setItem(STORAGE_BESTIARY_UPLOAD_KEY, bestiaryKeyInput.value.trim());
      if (obrReady && playerRole === "GM" && backendUrl) void OBR.room.setMetadata({ [ROOM_BACKEND_URL_KEY]: backendUrl }).catch(error => console.warn("[Cicatrizes] Falha ao compartilhar backend:", error));
      showSimpleToast("Integração Salva", "Webhook do Discord, backend de backups e chave do bestiário atualizados neste navegador.");
      githubStatusCheckKey = "";
      liveBackendConnectedUrl = "";
      connectLiveBackend();
      void refreshGithubSaveStatus();
      if (currentTab === "bestiary") void loadDynamicBestiaryOptions();
    }
    modal?.classList.add("hidden");
  });
  document.getElementById("btn-test-backend")?.addEventListener("click", async () => {
    const resEl = document.getElementById("backend-test-result");
    const webhook = (webhookInput?.value || "").trim();
    if (!/^https:\/\/discord\.com\/api\/webhooks\/\d+\/[A-Za-z0-9._-]+(?:\?.*)?$/.test(webhook)) { if (resEl) resEl.textContent = "Informe um webhook válido do Discord."; return; }
    if (resEl) resEl.textContent = "Enviando mensagem de teste diretamente ao Discord...";
    try {
      localStorage.setItem(STORAGE_DISCORD_WEBHOOK, webhook);
      const testEntry = { id: "discord_test_" + Date.now(), timestamp: new Date().toLocaleTimeString("pt-BR"), characterName: "Integração Cicatrizes", playerName: playerName || "Mestre", label: "Teste de conexão com Discord", formula: "1d100", total: 42, rolls: [42] } as RollLogEntry;
      const testForm = new FormData();
      testForm.append("payload_json", JSON.stringify(buildDiscordPayload(testEntry)));
      await fetch(webhook, { method: "POST", mode: "no-cors", body: testForm });
      if (resEl) resEl.textContent = "Solicitação enviada diretamente. Como o navegador não permite ler a resposta do Discord neste modo, confirme se a mensagem apareceu no canal.";
    } catch (error) { const message = error instanceof Error ? error.message : "Falha inesperada no teste."; console.error("[Cicatrizes] Teste direto do Discord falhou:", error); if (resEl) resEl.textContent = "Falha: " + message; }
  });
}

/* =========================================================
   RENDERIZAÇÃO GLOBAL & KPIs
========================================================= */
function renderAll() {
  const hasAccess = updateSheetAccessState();
  applyCurrentTheme();
  applyTabOrder();
  if (!hasAccess) return;
  updateKPIs();
  setGithubSaveState(githubSaveState);
  void refreshGithubSaveStatus();
  updateHistoryButtons();
  renderBasicColumn();
  renderTabContent();
}

function normalizePlayerName(value: string | undefined | null): string {
  return (value || "").trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

function canAccessCharacterSheet(sheet: CicatrizesCharacter | undefined, ownerId?: string, grantedPlayerIds: string[] = []): boolean {
  if (!sheet) return false;
  if (!obrReady || playerRole === "GM") return true;
  // A concessão explícita do Mestre usa o ID estável do participante.
  // Ela não depende do nome no campo JOGADOR nem de quem criou o token.
  const currentPlayerId = playerId || (OBR.player as unknown as { id?: string }).id || "";
  const isManuallyGranted = Boolean(currentPlayerId && grantedPlayerIds.includes(currentPlayerId));
  if (sheet.characterType !== "PLAYER") return false;
  if (isManuallyGranted) return true;

  const isNativeOwner = Boolean(currentPlayerId && ownerId && ownerId === currentPlayerId);
  const isNamedOwner = normalizePlayerName(sheet.player) !== ""
    && normalizePlayerName(sheet.player) === normalizePlayerName(playerName);
  return isNativeOwner || isNamedOwner;
}

function updateSheetAccessState(): boolean {
  const layout = document.getElementById("sheet-layout");
  const emptyState = document.getElementById("no-owned-sheet");

  // Reavalia a ficha acessível em toda renderização. Isso cobre popovers que
  // iniciam antes da primeira atualização da cena e permissões concedidas ao vivo.
  if (obrReady && playerRole !== "GM") {
    const activeIsAccessible = Boolean(activeTokenId && sceneTokens.some(token =>
      token.id === activeTokenId && canAccessCharacterSheet(token.sheet, token.ownerId, token.editAccessIds)
    ));
    if (!activeIsAccessible) {
      const accessibleToken = sceneTokens.find(token =>
        token.hasSheet && canAccessCharacterSheet(token.sheet, token.ownerId, token.editAccessIds)
      );
      activeTokenId = accessibleToken?.id || null;
      if (accessibleToken?.sheet) {
        character = hydrateCharacter(accessibleToken.sheet);
      } else if (currentTab !== "grupo" && currentTab !== "meus-personagens" && currentTab !== "iniciativa" && !editingSavedGroupMember) {
        // Sem token acessível na cena, jogadores entram diretamente na biblioteca
        // de fichas salvas para não ficarem presos na tela "Nenhuma ficha vinculada".
        currentTab = "meus-personagens";
        document.querySelectorAll<HTMLButtonElement>(".tab-btn").forEach(tab => tab.classList.toggle("active", tab.dataset.tab === "meus-personagens"));
      }
    }
  }

  // Jogadores podem abrir a aba pública da formação e a biblioteca pessoal;
  // ferramentas de modelos salvos continuam renderizadas somente para o Mestre.
  const hasAccess = !obrReady || playerRole === "GM" || currentTab === "grupo" || currentTab === "meus-personagens" || currentTab === "iniciativa" || Boolean(editingSavedGroupMember) || Boolean(
    activeTokenId && sceneTokens.some(token =>
      token.id === activeTokenId && canAccessCharacterSheet(token.sheet, token.ownerId, token.editAccessIds)
    )
  );
  if (layout) layout.hidden = !hasAccess;
  if (emptyState) emptyState.hidden = hasAccess;
  return hasAccess;
}

function updateKPIs() {
  const stats = calculateDerivedStats(character);

  const hpCur = document.getElementById("kpi-hp-current") as HTMLInputElement | null;
  if (hpCur) hpCur.value = String(character.hpCurrent);

  setText("kpi-hp-max", String(stats.hpMax));
  setText("kpi-cic-count", `Cic: ${character.scars.length}`);
  setText("kpi-death-threshold", `Morte: ${stats.deathThreshold}`);

  setText("kpi-def-total", String(stats.defesaTotal));
  setText("kpi-def-base", `Base: ${stats.defesaBase}`);

  setText("kpi-init-val", String(stats.iniciativa));
  setText("kpi-attacks", `${character.attacksPerTurn || 1} atq`);

  setText("kpi-move-val", `${String(stats.movimento).replace(".", ",")} m`);
  setText("kpi-porte-label", stats.porte);

  setText("kpi-dmg-val", stats.bonusDano);
  setText("kpi-for-tam", `F+T: ${stats.forPlusTam}`);

  const rdValue = document.getElementById("kpi-rd-value") as HTMLInputElement | null;
  if (rdValue) rdValue.value = String(stats.rdTotal ?? character.armorRD ?? 0);
}

function setText(id: string, value: string) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function renderBasicColumn() {
  const root = document.getElementById("basic-content");
  if (!root) return;
  root.innerHTML = renderTabBase();
  bindTabBaseEvents();
}

/* =========================================================
   RENDERIZAÇÃO DAS 10 ABAS
========================================================= */
/**
 * Mantém em Perícias de Ofício uma entrada para cada fonte de dano da ficha.
 * As entradas geradas preservam pontos/bônus enquanto a fonte existir e são
 * removidas quando o ataque original é removido.
 */
function syncDamageAttacksToCrafts() {
  let changed = false;
  const sources: Array<{
    key: string; name: string; attr: CraftSkillEntry["attr"]; damage: string;
    notes: string; automatic: boolean; type: CraftSkillEntry["type"];
  }> = [];
  const hasDamage = (text: string) =>
    /(?:causa(?:m|r)?|cause|causando|inflige(?:m|ir)?|sofre(?:m)?\s+\d).{0,70}(?:dano|pv|vida)|(?:dano|pv)\s*(?:[:=]|de|igual a|adicional|extra)|\b\d+d(?:4|6|8|10|12|20)\b/i.test(text);
  const isArea = (text: string) =>
    /área|area|cone|linha|raio|explos(?:ão|ao)|dispersão|dispersao|múltiplos alvos|todos os alvos|alvos adjacentes|em volta/i.test(text);
  const damageFormula = (text: string) =>
    text.match(/\b\d+d(?:4|6|8|10|12|20)(?:\s*[+-]\s*(?:\d+d(?:4|6|8|10|12|20)|\d+))?(?:\s*\+\s*BD)?/i)?.[0] || "";

  for (const item of character.items || []) {
    if (item.itemType !== "Arma" || !item.name.trim()) continue;
    const alreadyHasManualSkill = character.crafts.some((craft) =>
      !craft.attackSourceKey && craft.type === "Arma" &&
      craft.name.trim().toLocaleLowerCase() === item.name.trim().toLocaleLowerCase()
    );
    if (alreadyHasManualSkill) continue;
    sources.push({
      key: `item:${item.id}`, name: item.name, type: "Arma",
      attr: item.weaponAttr || "FOR", damage: item.damage || "",
      notes: [item.damageType, item.range, ...(item.traits || [])].filter(Boolean).join(" • "),
      automatic: isArea([item.range, item.notes, ...(item.traits || [])].join(" "))
    });
  }

  for (const feat of character.feats || []) {
    // Rolagens de moedas (ex.: "4d6 + 20 PO" de Feitos de Dinheiro) não são dano.
    const text = `${feat.effect || ""} ${feat.prereq || ""}`.replace(
      /\b\d+d(?:4|6|8|10|12|20)(?:\s*[+-]\s*(?:\d+d(?:4|6|8|10|12|20)|\d+))?\s*(?:PO|PP|PL|PC)\b/gi,
      ""
    );
    if (!feat.name.trim() || !hasDamage(text)) continue;
    const automatic = isArea(text);
    sources.push({
      key: `feat:${feat.id}`, name: feat.name, type: "Ofício", attr: "",
      damage: damageFormula(text),
      notes: `${automatic ? "ACERTO AUTOMÁTICO (100%) — efeito em área; não exige teste de acerto. " : ""}${feat.effect || ""}`,
      automatic
    });
  }

  for (const magic of character.magics || []) {
    const text = [magic.damage, magic.effect, magic.area, magic.range].filter(Boolean).join(" • ");
    if (!magic.name.trim() || !hasDamage(text)) continue;
    const automatic = isArea(`${magic.area || ""} ${magic.effect || ""}`);
    const attr: CraftSkillEntry["attr"] =
      magic.type === "Arcana" || magic.type === "Usurpação" ? "INT" :
      magic.type === "Milagre" ? "FE" : "CAR";
    sources.push({
      key: `magic:${magic.id}`, name: magic.name, type: "Ofício", attr,
      damage: damageFormula(text),
      notes: `${automatic ? "ACERTO AUTOMÁTICO (100%) — efeito em área; não exige teste de acerto. " : ""}${text}`,
      automatic
    });
  }

  for (const attack of character.incarnateAttacks || []) {
    if (!attack.name.trim()) continue;
    const stats = getIncarnateAttackStats(attack);
    if (stats.damage === "Sem dano definido") continue;
    const automatic = (attack.areaBand || 0) > 0;
    const areaLabel = INCARNATE_AREA_BANDS[statsAreaIndex(attack.areaBand)].label;
    const distanceLabel = INCARNATE_DISTANCE_BANDS[statsDistanceIndex(attack.distanceBand)].label;
    sources.push({
      key: `incarnate:${attack.id}`, name: attack.name, type: "Ofício", attr: "CAR",
      damage: stats.damage,
      notes: `${automatic ? "ACERTO AUTOMÁTICO (100%) — efeito em área; não exige teste de acerto. " : ""}Dano elemental: ${stats.damage} • Área: ${areaLabel} • Distância: ${distanceLabel} • EE: ${stats.totalCost}${attack.notes ? ` • ${attack.notes}` : ""}`,
      automatic
    });
  }

  const sourceKeys = new Set(sources.map((source) => source.key));
  const retainedCrafts = character.crafts.filter((craft) =>
    !craft.attackSourceKey || sourceKeys.has(craft.attackSourceKey)
  );
  if (retainedCrafts.length !== character.crafts.length) changed = true;
  character.crafts = retainedCrafts;
  for (const source of sources) {
    const existing = character.crafts.find((craft) => craft.attackSourceKey === source.key);
    if (existing) {
      if (existing.name !== source.name || existing.type !== source.type || existing.attr !== source.attr ||
          existing.notes !== source.notes || existing.attackDamage !== source.damage ||
          existing.attackMode !== (source.automatic ? "automatic" : "normal")) changed = true;
      existing.name = source.name;
      existing.type = source.type;
      existing.attr = source.attr;
      existing.notes = source.notes;
      existing.attackDamage = source.damage;
      existing.attackMode = source.automatic ? "automatic" : "normal";
      continue;
    }
    changed = true;
    character.crafts.push({
      id: `auto_${source.key.replace(/[^a-zA-Z0-9_-]/g, "_")}`,
      name: source.name, type: source.type, attr: source.attr,
      points: 0, bonus: 0, notes: source.notes,
      attackSourceKey: source.key, attackDamage: source.damage,
      attackMode: source.automatic ? "automatic" : "normal",
      includeBD: /\bBD\b/i.test(source.damage)
    });
  }
  if (changed) scheduleSave();
}

function renderTabContent() {
  const root = document.getElementById("tab-content");
  if (!root) return;
  syncDamageAttacksToCrafts();

  // A renderização substitui o HTML da aba; guarda o campo ativo e a posição
  // do cursor para que buscas e filtros não percam o foco a cada tecla.
  const active = document.activeElement as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
  const focusState = active && root.contains(active) && active.id
    ? {
        id: active.id,
        start: "selectionStart" in active ? active.selectionStart : null,
        end: "selectionEnd" in active ? active.selectionEnd : null
      }
    : null;
  // Listas longas (seletores de catálogo) mantêm a rolagem ao filtrar ou
  // trocar o registro selecionado.
  const scrollState = new Map<string, number>();
  root.querySelectorAll<HTMLElement>("[data-keep-scroll]").forEach((el) => {
    const key = el.dataset.keepScroll;
    if (key) scrollState.set(key, el.scrollTop);
  });
  // Mantém painéis <details> abertos/fechados dentro da mesma aba (ex.: ao
  // alterar nível/afinidade de um patrono ou marcar um ritual).
  const detailsState = new Map<string, boolean>();
  const sameDetailsTab = renderedDetailsTab === currentTab;
  if (sameDetailsTab) {
    root.querySelectorAll<HTMLDetailsElement>("details").forEach((details, index) => {
      const key = details.dataset.detailsKey || `auto:${details.className || "details"}:${index}`;
      detailsState.set(key, details.open);
    });
  }
  renderedDetailsTab = currentTab;

  switch (currentTab) {
    case "base":
      root.innerHTML = renderTabCrafts();
      bindTabCraftEvents();
      break;
    case "combate":
      root.innerHTML = renderTabCombate();
      bindTabCombateEvents();
      break;
    case "feitos":
      root.innerHTML = renderTabFeitos();
      bindTabFeitosEvents();
      break;
    case "magia":
      root.innerHTML = renderTabMagia();
      bindTabMagiaEvents();
      break;
    case "milagres":
      root.innerHTML = renderTabMilagres();
      bindTabMilagresEvents();
      break;
    case "pactos":
      root.innerHTML = renderTabPactos();
      bindTabPactosEvents();
      break;
    case "encarnado":
      root.innerHTML = renderTabEncarnado();
      bindTabEncarnadoEvents();
      break;
    case "itens":
      root.innerHTML = renderTabItens();
      bindTabItensEvents();
      break;
    case "origem":
      root.innerHTML = renderTabOrigem();
      bindTabOrigemEvents();
      break;
    case "grupo":
      root.innerHTML = renderTabGrupo();
      bindTabGrupoEvents();
      break;
    case "meus-personagens":
      root.innerHTML = renderTabMeusPersonagens();
      bindTabMeusPersonagensEvents();
      break;
    case "mesa":
      root.innerHTML = renderTabMesa();
      bindTabMesaEvents();
      break;
    case "mestre":
      root.innerHTML = renderTabMestre();
      bindTabMestreEvents();
      break;
    case "bestiary":
      root.innerHTML = renderBestiaryWindow();
      bindBestiaryWindowEvents();
      bindTabMestreEvents();
      break;
    case "iniciativa":
      root.innerHTML = renderInitiativeWindow();
      bindInitiativeWindowEvents();
      break;
  }

  root.querySelectorAll<HTMLElement>("[data-keep-scroll]").forEach((el) => {
    const key = el.dataset.keepScroll;
    const top = key ? scrollState.get(key) : undefined;
    if (top !== undefined) el.scrollTop = top;
  });

  if (sameDetailsTab) {
    root.querySelectorAll<HTMLDetailsElement>("details").forEach((details, index) => {
      const key = details.dataset.detailsKey || `auto:${details.className || "details"}:${index}`;
      const wasOpen = detailsState.get(key);
      if (wasOpen !== undefined) details.open = wasOpen;
    });
  }

  if (focusState) {
    const replacement = document.getElementById(focusState.id) as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
    if (replacement) {
      replacement.focus();
      if (focusState.start !== null && focusState.end !== null && "setSelectionRange" in replacement) {
        try { replacement.setSelectionRange(focusState.start, focusState.end); } catch { /* select não suporta seleção de texto */ }
      }
    }
  }
}

/* ---------------------------------------------------------
   ABA 1: BASE & PERÍCIAS
--------------------------------------------------------- */
function renderTabBase(): string {
  const stats = calculateDerivedStats(character);
  const raceDef = getRaceDefinition(character.race);
  const profile = getEffectiveRaceProfile(character.race, character.subrace);

  const raceOptions = RACES_LIST.map(
    (r) => `<option value="${r}" ${profile.raceName === r ? "selected" : ""}>${r}</option>`
  ).join("");

  const hasSubraces = raceDef.subraces.length > 0;
  const subraceOptions = hasSubraces
    ? raceDef.subraces
        .map(
          (sr) =>
            `<option value="${sr.name}" ${profile.subraceName === sr.name ? "selected" : ""}>${sr.name}</option>`
        )
        .join("")
    : `<option value="">Sem sub-raças</option>`;

  const archOptions = ARCHETYPES_LIST.map(
    (a) => `<option value="${a}" ${character.archetype === a ? "selected" : ""}>${a}</option>`
  ).join("");

  const porteOptions = [
    { val: "auto", label: `Automático pela Raça/Sub-raça (${stats.porte})` },
    { val: "Pequeno", label: "Pequeno (01–40)" },
    { val: "Médio", label: "Médio (41–70)" },
    { val: "Grande", label: "Grande (71+)" }
  ]
    .map((p) => `<option value="${p.val}" ${character.porteMode === p.val ? "selected" : ""}>${p.label}</option>`)
    .join("");

  const attrCardsHtml = ATTRIBUTE_META.map(({ key, label }) => {
    const val = character.attributes[key];
    const minVal = profile.min[key];
    const maxVal = profile.max[key];
    const spentHere = Math.max(0, val - minVal);
    const bonus = formatSigned(getAttributeBonus(val));
    return `
      <div class="attr-box">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:4px;">
          <button type="button" class="attr-name-btn" data-roll-attr="${key}" title="Clique para rolar 1d100 em ${label}">
            ${label}
          </button>
          <span class="skill-sub" title="Mínimo racial: ${minVal}. Custo investido acima do mínimo: ${getAttributePointsSpent(val, minVal)} pontos.">Mín ${minVal} • +${spentHere} valor / ${getAttributePointsSpent(val, minVal)} pts</span>
        </div>
        <div class="attr-controls">
          <button type="button" class="mini-d100" data-roll-attr="${key}">🎲 d100</button>
          <input type="number" class="attr-input" min="${minVal}" max="${maxVal}" data-attr-input="${key}" value="${val}" />
          <span class="attr-bonus-pill" id="bonus-pill-${key}">${bonus}</span>
        </div>
      </div>
    `;
  }).join("");

  const filteredSkills = character.skills.filter((s) => {
    const matchesCat = skillCategoryFilter === "Todas" || s.category === skillCategoryFilter;
    const matchesQuery = s.name.toLowerCase().includes(skillSearchQuery.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const skillsHtml = filteredSkills
    .map((sk) => {
      const attrBonus = getAttributeBonus(character.attributes[sk.attr]);
      const raceMin = getSkillRaceMinimum(sk, character);
      const finalVal = getSkillTotal(sk, character);
      return `
        <div class="skill-row">
          <label class="session-mark-toggle" title="Marcar esta perícia como sucesso na sessão">
            <input type="checkbox" data-session-skill="${sk.id}" ${(character.sessionMarks?.skills || []).includes(sk.id) ? "checked" : ""} />
            <span>✓</span>
          </label>
          <div class="skill-meta">
            <button type="button" class="skill-name-btn" data-roll-skill="${sk.id}" title="Rolar ${sk.name} (${finalVal}%)">
              ${escapeHtml(sk.name)}
            </button>
            <span class="skill-sub">${sk.attr} (${formatSigned(attrBonus)}) • Mín Raça ${raceMin}</span>
          </div>
          <div class="skill-nums">
            <input
              type="number"
              class="skill-pts-input"
              title="Pontos investidos acima do mínimo racial (${raceMin}); acima de 50, 2 pontos compram +1%"
              min="0"
              max="150"
              data-skill-pts="${sk.id}"
              value="${sk.points}"
            />
            <span class="skill-final" id="sk-final-${sk.id}">${finalVal}</span>
            <button type="button" class="mini-d100" data-roll-skill="${sk.id}">d100</button>
          </div>
        </div>
      `;
    })
    .join("");

  return `
    <section class="panel-card">
      <div class="panel-header">
        <h2 class="section-title">IDENTIDADE DO SOBREVIVENTE</h2>
        <span class="panel-tag">Cenário: Filly / Cicatrizes</span>
      </div>

      <div class="grid-4" style="margin-bottom: 10px;">
        <div class="field-group">
          <label>NOME DO PERSONAGEM</label>
          <input id="f-name" type="text" value="${escapeHtml(character.name)}" placeholder="Ex: Kaelen de Thur" />
        </div>
        <div class="field-group">
          <label>JOGADOR</label>
          <input id="f-player" type="text" value="${escapeHtml(character.player)}" placeholder="Seu nome" />
        </div>
        <div class="field-group">
          <label>RAÇA BASE</label>
          <select id="f-race">${raceOptions}</select>
        </div>
        ${hasSubraces ? `<div class="field-group">
          <label>SUB-RAÇA / LINHAGEM (${profile.raceName.toUpperCase()})</label>
          <select id="f-subrace">${subraceOptions}</select>
        </div>` : ""}
      </div>

      <div class="grid-4">
        <div class="field-group">
          <label>ARQUÉTIPO DE ORIGEM</label>
          <select id="f-archetype">${archOptions}</select>
        </div>
        <div class="field-group">
          <label>PORTE CORPORAL</label>
          <select id="f-porte">${porteOptions}</select>
        </div>
        <div class="field-group">
          <label>DIVINDADE / PATRONO / EIXO</label>
          <input id="f-deity" type="text" value="${escapeHtml(character.deityOrPatron)}" placeholder="Ex: Vyrneth / Infernal / Eixo das Cinzas" />
        </div>
        <div class="field-group">
          <label>REGIÃO / ORIGEM</label>
          <input id="f-origin" type="text" value="${escapeHtml(character.origin)}" placeholder="Ex: Filly, Thur, Alhaí, Amborá" />
        </div>
      </div>

      <div class="field-group" style="margin-top: 10px;">
        <label>BÔNUS RACIAIS &amp; DA SUB-RAÇA (DEFINIDOS PELA RAÇA SELECIONADA)</label>
        <div class="readonly-box" title="Este campo é preenchido automaticamente ao selecionar a Raça e Sub-raça e não pode ser editado manualmente.">
          <span>${escapeHtml(profile.passives)}</span>
          <span class="lock-tag">🔒 Fixo pela Raça</span>
        </div>
      </div>
      <label class="hp-bar-setting" style="margin-top:10px;">
        <input id="f-show-hp-bar" type="checkbox" ${character.showHpBar ? "checked" : ""} />
        <span><strong>Mostrar barra de HP no token</strong><small>Desligada por padrão. A barra acompanha o HP atual da ficha.</small></span>
      </label>
      ${(playerRole === "GM" || !obrReady) && character.showHpBar ? `
        <label class="hp-bar-setting" style="margin-top:7px;">
          <input id="f-hide-hp-bar" type="checkbox" ${character.hideHpBarForPlayers ? "checked" : ""} />
          <span><strong>Ocultar barra para jogadores</strong><small>O Mestre continuará vendo a barra.</small></span>
        </label>
      ` : ""}
    </section>

    <section class="panel-card">
      <div class="panel-header">
        <div>
          <h2 class="section-title">PERÍCIAS (A PARTIR DO MÍNIMO RACIAL)</h2>
          <p class="section-sub">Até 50, cada ponto investido compra +1%. Acima de 50, cada +1% custa 2 pontos. O contador soma os pontos realmente gastos.</p>
        </div>
        <div class="skills-toolbar">
          <span id="skills-pts-counter" class="panel-tag">Pontos Gastos (Perícias + Ofícios): ${stats.skillPointsSpent}</span>
          <input id="skill-search" class="skills-search" type="text" placeholder="Filtrar perícia..." value="${escapeHtml(skillSearchQuery)}" />
          <select id="skill-cat-filter" style="width:150px;">
            ${["Todas", "Combate", "Física", "Exploração", "Mística", "Social"]
              .map((c) => `<option value="${c}" ${skillCategoryFilter === c ? "selected" : ""}>${c}</option>`)
              .join("")}
          </select>
        </div>
      </div>

      <div class="skills-grid">
        ${skillsHtml}
      </div>
    </section>

    <section class="split-attr-derived">
      <div class="panel-card">
        <div class="panel-header">
          <div>
            <h2 class="section-title">ATRIBUTOS BASE (MÍNIMO: ${profile.displayName.toUpperCase()})</h2>
            <p class="section-sub">A contagem inicia no mínimo da raça (${stats.minSum} pts naturais). Clique no nome para rolar 1d100.</p>
          </div>
          <div class="cost-pill">
            <span class="cost-pill-top">PONTOS GASTOS ACIMA DO MÍNIMO RACIAL</span>
            <span id="attr-cost-summary" class="cost-pill-val">+${stats.pointsAboveMin} pts (Custo: ${stats.weightedPointsSpent})</span>
          </div>
        </div>

        <div class="attr-grid">
          ${attrCardsHtml}
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-header">
          <div>
            <h2 class="section-title">VALORES DERIVADOS &amp; BÔNUS</h2>
            <p class="section-sub">Calculados automaticamente pelas regras do manual. Use os campos de ajuste para bônus de Feitos/Itens.</p>
          </div>
        </div>

        <div class="derived-list">
          <div class="derived-row">
            <div class="derived-info">
              <span class="derived-title">Vida Máxima (HP)</span>
              <span class="derived-formula">(CON + TAM) / ${stats.porte === "Pequeno" ? 12 : stats.porte === "Grande" ? 8 : 10} • Gatilho Cicatriz: ${stats.scarTrigger}</span>
            </div>
            <div class="derived-right">
              <label class="bonus-inline">Bônus: <input id="d-hp-bonus" type="number" value="${character.hpBonus}" /></label>
              <span id="d-hp-total" class="derived-total val-red">${stats.hpMax}</span>
            </div>
          </div>

          <div class="derived-row">
            <div class="derived-info">
              <span class="derived-title">Vida Negativa (Bônus)</span>
              <span class="derived-formula">PV negativos extras antes de morrer (além do limiar padrão)</span>
            </div>
            <div class="derived-right">
              <label class="bonus-inline">Bônus: <input id="d-neg-hp-bonus" type="number" min="0" step="1" value="${character.negativeHpBonus || 0}" /></label>
              <span id="d-death-total" class="derived-total val-red">${stats.deathThreshold}</span>
            </div>
          </div>

          <div class="derived-row">
            <div class="derived-info">
              <span class="derived-title">Defesa Base / Total</span>
              <span class="derived-formula">piso(DES/20) + Armadura (${character.armorDef}) + Escudo (${character.shieldDef}) + Bônus</span>
            </div>
            <div class="derived-right">
              <label class="bonus-inline">Bônus: <input id="d-def-bonus" type="number" value="${character.defBonus}" /></label>
              <span id="d-def-total" class="derived-total val-blue">${stats.defesaBase}/${stats.defesaTotal}</span>
            </div>
          </div>

          <div class="derived-row">
            <div class="derived-info">
              <span class="derived-title">Iniciativa Fixa</span>
              <span class="derived-formula">piso((DES + INT) / 2) + Penalidade Armadura (${character.armorInitPenalty})</span>
            </div>
            <div class="derived-right">
              <label class="bonus-inline">Bônus: <input id="d-init-bonus" type="number" value="${character.initBonus}" /></label>
              <span id="d-init-total" class="derived-total val-amber">${stats.iniciativa}</span>
            </div>
          </div>

          <div class="derived-row">
            <div class="derived-info">
              <span class="derived-title">Movimento Final</span>
              <span class="derived-formula">Porte ${stats.porte} + Bônus DES + Penalidade Armadura</span>
            </div>
            <div class="derived-right">
              <label class="bonus-inline">Bônus: <input id="d-move-bonus" type="number" step="0.5" value="${character.moveBonus}" /></label>
              <span id="d-move-total" class="derived-total val-green">${String(stats.movimento).replace(".", ",")} m</span>
            </div>
          </div>

          <div class="derived-row">
            <div class="derived-info">
              <span class="derived-title">Bônus de Dano</span>
              <span class="derived-formula">FOR + TAM: ${stats.forPlusTam} (Tabela por Porte)</span>
            </div>
            <div class="derived-right">
              <label class="bonus-inline">Ajuste: <input id="d-dmg-override" type="text" style="width:54px" placeholder="Auto" value="${escapeHtml(character.dmgBonusOverride)}" /></label>
              <span id="d-dmg-total" class="derived-total val-orange">${stats.bonusDano}</span>
            </div>
          </div>
        </div>
      </div>
    </section>



  `;
}

function renderTabCrafts(): string {
  const craftsHtml = character.crafts
    .map((cr) => {
      const finalVal = getCraftTotal(cr, character);
      const baseVal = getCraftBaseValue(cr);
      return `
        <div class="list-card craft-skill-card">
          <label class="session-mark-toggle craft-session-mark" title="Marcar esta perícia de ofício como sucesso na sessão">
            <input type="checkbox" data-session-craft="${cr.id}" ${(character.sessionMarks?.crafts || []).includes(cr.id) ? "checked" : ""} />
            <span>✓</span>
          </label>
          <div class="grid-4 craft-skill-grid">
            <div class="field-group">
              <label>ATAQUE / ARMA / OFÍCIO / ESCUDO</label>
              <input type="text" data-craft-field="name" data-craft-id="${cr.id}" value="${escapeHtml(cr.name)}" placeholder="Ex: Espada Longa / Ferreiro" />
            </div>
            <div class="field-group">
              <label>CATEGORIA &amp; ATRIBUTO</label>
              <div style="display:flex; gap:6px;">
                <select data-craft-field="type" data-craft-id="${cr.id}">
                  <option ${cr.type === "Arma" ? "selected" : ""}>Arma</option>
                  <option ${cr.type === "Escudo" ? "selected" : ""}>Escudo</option>
                  <option ${cr.type === "Ofício" ? "selected" : ""}>Ofício</option>
                  <option ${cr.type === "Instrumento" ? "selected" : ""}>Instrumento</option>
                </select>
                <select data-craft-field="attr" data-craft-id="${cr.id}">
                  <option value="" ${!cr.attr ? "selected" : ""}>— Sem atributo —</option>
                  ${ATTRIBUTE_META.map((a) => `<option value="${a.key}" ${cr.attr === a.key ? "selected" : ""}>${a.key}</option>`).join("")}
                </select>
              </div>
            </div>
            <div class="field-group">
              <label>PONTOS + BÔNUS = FINAL</label>
              <div style="display:flex; align-items:center; gap:6px;">
                <input type="number" data-craft-field="points" data-craft-id="${cr.id}" value="${cr.points}" aria-label="Pontos" />
                <input type="number" data-craft-field="bonus" data-craft-id="${cr.id}" value="${cr.bonus}" aria-label="Bônus" />
                <strong id="craft-final-${cr.id}" title="Base ${baseVal}% + pontos (1:1 até 50%, depois 2:1) + atributo + bônus (não reduz abaixo da base)" style="color:var(--gold-bright); min-width:34px; text-align:center;">${finalVal}%</strong>
                <button type="button" class="mini-d100" data-roll-craft="${cr.id}">d100</button>
              </div>
            </div>
            <div class="field-group">
              <label>NOTAS / DANO / TRAÇOS</label>
              <div style="display:flex; gap:6px;">
                <input type="text" data-craft-field="notes" data-craft-id="${cr.id}" value="${escapeHtml(cr.notes)}" placeholder="Ex: 1d8 + BD • Corte" />
                <button type="button" class="btn-danger-mini" data-del-craft="${cr.id}" ${cr.attackSourceKey ? 'disabled title="Este ataque é sincronizado com sua origem; remova a habilidade original para excluí-lo."' : ""}>✕</button>
              </div>
              ${cr.type === "Arma" ? `<label class="craft-bd-toggle"><input type="checkbox" data-craft-include-bd="${cr.id}" ${(cr.includeBD ?? /\bBD\b/i.test(cr.notes || "")) ? "checked" : ""} /> Somar Bônus de Dano (BD) ao dano desta arma</label><button type="button" class="btn btn-dark" data-craft-to-action="${cr.id}">＋ Enviar para ataques</button>` : ""}
              </div>
            </div>
          </div>
        </div>
      `;
    })
    .join("");

  return `
    <section class="panel-card">
      <div class="panel-header">
        <div>
          <h2 class="section-title">PERÍCIAS DE OFÍCIO, ARMAS, ESCUDOS &amp; INSTRUMENTOS</h2>
          <p class="section-sub">Armas começam na base mínima de Acerto (corpo a corpo 20%, arcos 5%, bestas 10%, armas de fogo 15%); escudos, ofícios e instrumentos começam em 0%. Os pontos somam a partir dessa base (1:1 até 50%, depois 2:1) e um bônus negativo não reduz abaixo da base.</p>
        </div>
        ${craftsHtml ? `<button id="btn-add-craft" type="button" class="btn btn-amber">+ Adicionar Ofício / Arma</button>` : ""}
      </div>
      ${craftsHtml
        ? `<div class="item-list">${craftsHtml}</div>`
        : renderEmptyState({
            icon: "🛠",
            title: "Nenhuma perícia de ofício ou arma",
            description: "Adicione armas treinadas, escudos, instrumentos ou ofícios para calcular os testes da ficha.",
            action: { label: "+ Adicionar Ofício / Arma", id: "btn-add-craft" }
          })}
    </section>
  `;
}

function applyRaceOrSubraceChange(newRace: string, newSubrace?: string) {
  const prevProfile = getEffectiveRaceProfile(character.race, character.subrace);
  const nextProfile = getEffectiveRaceProfile(newRace, newSubrace);

  character.race = nextProfile.raceName;
  character.subrace = nextProfile.subraceName;
  character.racialPassives = nextProfile.passives;

  for (const { key } of ATTRIBUTE_META) {
    if (character.attributes[key] === prevProfile.min[key] || character.attributes[key] < nextProfile.min[key]) {
      character.attributes[key] = nextProfile.min[key];
    }
  }

  renderAll();
  scheduleSave();
  recordAudit("MODIFY", "Raça / Sub-raça", `Alterado para ${nextProfile.displayName}`);
}

function bindTabBaseEvents() {
  const bindText = (id: string, key: keyof CicatrizesCharacter, label: string) => {
    const el = document.getElementById(id) as HTMLInputElement | HTMLSelectElement | null;
    el?.addEventListener("input", () => {
      (character[key] as string) = el.value;
      updateKPIs();
      scheduleSave();
    });
    el?.addEventListener("change", () => {
      recordAudit("MODIFY", label, `${label} definido como "${el.value}"`);
    });
  };

  bindText("f-name", "name", "Nome");
  const playerField = document.getElementById("f-player") as HTMLInputElement | null;
  if (playerField && obrReady && playerRole !== "GM") {
    playerField.readOnly = true;
    playerField.title = "Somente o Mestre pode alterar o vínculo desta ficha.";
  } else {
    bindText("f-player", "player", "Jogador");
  }
  bindText("f-archetype", "archetype", "Arquétipo");
  bindText("f-deity", "deityOrPatron", "Divindade / Patrono");
  bindText("f-origin", "origin", "Origem");

  const showHpBarInput = document.getElementById("f-show-hp-bar") as HTMLInputElement | null;
  showHpBarInput?.addEventListener("change", () => {
    character.showHpBar = showHpBarInput.checked;
    recordAudit("MODIFY", "Barra de HP", showHpBarInput.checked ? "Barra de HP ativada" : "Barra de HP desativada");
    scheduleSave();
    renderBasicColumn();
  });

  const hideHpBarInput = document.getElementById("f-hide-hp-bar") as HTMLInputElement | null;
  hideHpBarInput?.addEventListener("change", () => {
    if (obrReady && playerRole !== "GM") return;
    character.hideHpBarForPlayers = hideHpBarInput.checked;
    recordAudit("MODIFY", "Barra de Vida", hideHpBarInput.checked
      ? "Barra de vida ocultada para jogadores"
      : "Barra de vida visível para todos");
    scheduleSave();
  });

  const raceEl = document.getElementById("f-race") as HTMLSelectElement | null;
  raceEl?.addEventListener("change", () => {
    applyRaceOrSubraceChange(raceEl.value, undefined);
  });

  const subraceEl = document.getElementById("f-subrace") as HTMLSelectElement | null;
  subraceEl?.addEventListener("change", () => {
    applyRaceOrSubraceChange(character.race, subraceEl.value);
  });

  const porteEl = document.getElementById("f-porte") as HTMLSelectElement | null;
  porteEl?.addEventListener("change", () => {
    character.porteMode = porteEl.value as CicatrizesCharacter["porteMode"];
    renderAll();
    scheduleSave();
    recordAudit("MODIFY", "Porte Corporal", `Porte alterado para "${porteEl.value}"`);
  });

  document.querySelectorAll<HTMLInputElement>("[data-attr-input]").forEach((input) => {
    const k = input.dataset.attrInput as AttributeKey;
    const oldVal = character.attributes[k];

    const applyAttrValue = (clampToRaceMin: boolean, logChange: boolean) => {
      const profile = getEffectiveRaceProfile(character.race, character.subrace);
      const minVal = profile.min[k];
      const parsed = parseInt(input.value, 10);
      const rawVal = Number.isNaN(parsed) ? minVal : parsed;
      const finalVal = clampToRaceMin ? Math.max(minVal, Math.min(100, rawVal)) : Math.max(0, Math.min(100, rawVal));

      character.attributes[k] = finalVal;
      if (clampToRaceMin) input.value = String(finalVal);

      const bonusEl = document.getElementById(`bonus-pill-${k}`);
      if (bonusEl) bonusEl.textContent = formatSigned(getAttributeBonus(character.attributes[k]));
      updateKPIs();
      const stats = calculateDerivedStats(character);
      setText("attr-cost-summary", `+${stats.pointsAboveMin} pts (Custo: ${stats.weightedPointsSpent})`);
      setText("d-hp-total", String(stats.hpMax));
      setText("d-def-total", `${stats.defesaBase}/${stats.defesaTotal}`);
      setText("d-init-total", String(stats.iniciativa));
      setText("d-move-total", `${String(stats.movimento).replace(".", ",")} m`);
      setText("d-dmg-total", stats.bonusDano);
      scheduleSave();

      if (logChange && oldVal !== finalVal) {
        recordAudit("MODIFY", `Atributo ${k}`, `${k} alterado de ${oldVal} para ${finalVal} (Mín. raça: ${minVal})`);
      }
    };

    input.addEventListener("input", () => applyAttrValue(false, false));
    input.addEventListener("change", () => applyAttrValue(true, true));
    input.addEventListener("blur", () => applyAttrValue(true, false));
  });

  document.querySelectorAll<HTMLElement>("[data-roll-attr]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const k = btn.dataset.rollAttr as AttributeKey;
      rollD100Check(`Teste de ${k}`, character.attributes[k]);
    });
  });

  const bindNum = (id: string, key: "hpBonus" | "negativeHpBonus" | "defBonus" | "initBonus" | "moveBonus") => {
    const el = document.getElementById(id) as HTMLInputElement | null;
    el?.addEventListener("input", () => {
      character[key] = key === "negativeHpBonus"
        ? Math.max(0, Math.floor(parseFloat(el.value) || 0))
        : (parseFloat(el.value) || 0);
      updateKPIs();
      const stats = calculateDerivedStats(character);
      setText("d-hp-total", String(stats.hpMax));
      setText("d-death-total", String(stats.deathThreshold));
      setText("d-def-total", `${stats.defesaBase}/${stats.defesaTotal}`);
      setText("d-init-total", String(stats.iniciativa));
      setText("d-move-total", `${String(stats.movimento).replace(".", ",")} m`);
      scheduleSave();
      if (key === "hpBonus" || key === "negativeHpBonus") scheduleAutomaticLifeConditions();
    });
  };
  bindNum("d-hp-bonus", "hpBonus");
  bindNum("d-neg-hp-bonus", "negativeHpBonus");
  bindNum("d-def-bonus", "defBonus");
  bindNum("d-init-bonus", "initBonus");
  bindNum("d-move-bonus", "moveBonus");

  const dmgOver = document.getElementById("d-dmg-override") as HTMLInputElement | null;
  dmgOver?.addEventListener("input", () => {
    character.dmgBonusOverride = dmgOver.value;
    updateKPIs();
    setText("d-dmg-total", calculateDerivedStats(character).bonusDano);
    scheduleSave();
  });

  const searchEl = document.getElementById("skill-search") as HTMLInputElement | null;
  searchEl?.addEventListener("input", () => {
    skillSearchQuery = searchEl.value;
    const query = skillSearchQuery.trim().toLocaleLowerCase("pt-BR");
    document.querySelectorAll<HTMLElement>(".skill-row").forEach((row) => {
      const name = row.querySelector(".skill-name-btn")?.textContent || "";
      row.hidden = !name.toLocaleLowerCase("pt-BR").includes(query);
    });
  });
  const catEl = document.getElementById("skill-cat-filter") as HTMLSelectElement | null;
  catEl?.addEventListener("change", () => {
    skillCategoryFilter = catEl.value;
    renderBasicColumn();
  });

  document.querySelectorAll<HTMLInputElement>("[data-skill-pts]").forEach((inp) => {
    const id = inp.dataset.skillPts!;
    const sk = character.skills.find((s) => s.id === id);
    const oldPts = sk ? sk.points : 0;

    inp.addEventListener("input", () => {
      if (!sk) return;
      sk.points = Math.max(0, Math.min(150, parseInt(inp.value, 10) || 0));
      const finalEl = document.getElementById(`sk-final-${id}`);
      if (finalEl) finalEl.textContent = String(getSkillTotal(sk, character));
      const stats = calculateDerivedStats(character);
      setText("skills-pts-counter", `Pontos Gastos (Perícias + Ofícios): ${stats.skillPointsSpent}`);
      scheduleSave();
    });

    inp.addEventListener("change", () => {
      if (!sk || oldPts === sk.points) return;
      recordAudit("MODIFY", `Perícia: ${sk.name}`, `Pontos gastos alterados de +${oldPts} para +${sk.points} (Total: ${getSkillTotal(sk, character)}%)`);
    });
  });

  document.querySelectorAll<HTMLInputElement>("[data-session-skill]").forEach((input) => {
    input.addEventListener("change", () => {
      const id = input.dataset.sessionSkill!;
      const marks = character.sessionMarks ||= { skills: [], crafts: [], craftNotes: "" };
      marks.skills = input.checked ? Array.from(new Set([...marks.skills, id])) : marks.skills.filter(markedId => markedId !== id);
      scheduleSave();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-roll-skill]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.rollSkill!;
      const sk = character.skills.find((s) => s.id === id);
      if (!sk) return;
      rollD100Check(`Perícia: ${sk.name}`, getSkillTotal(sk, character), { type: "skill", id: sk.id });
    });
  });

}

function bindTabCraftEvents() {
  document.getElementById("btn-add-craft")?.addEventListener("click", () => {
    character.crafts.push({
      id: `cr_${Date.now()}`,
      name: "",
      type: "Arma",
      attr: "FOR",
      points: 10,
      bonus: 0,
      notes: ""
    });
    renderTabContent();
    scheduleSave();
    recordAudit("ADD", "Ofício / Arma", "Nova linha de ofício ou arma adicionada");
  });

  document.querySelectorAll<HTMLElement>("[data-craft-field]").forEach((el) => {
    el.addEventListener("input", () => {
      const id = el.dataset.craftId!;
      const field = el.dataset.craftField as "name" | "type" | "attr" | "points" | "bonus" | "notes";
      const cr = character.crafts.find((c) => c.id === id);
      if (!cr) return;
      const val = (el as HTMLInputElement).value;
      if (field === "points" || field === "bonus") {
        cr[field] = val.trim() === "" ? 0 : (parseInt(val, 10) || 0);
      } else {
        (cr[field] as string) = val;
      }
      const finalLabel = document.getElementById(`craft-final-${id}`);
      if (finalLabel) {
        const baseVal = getCraftBaseValue(cr);
        finalLabel.textContent = `${getCraftTotal(cr, character)}%`;
        finalLabel.title = `Base ${baseVal}% + pontos (1:1 até 50%, depois 2:1) + atributo + bônus (não reduz abaixo da base)`;
      }
      scheduleSave();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-craft-to-action]").forEach(button => button.addEventListener("click", () => {
    const craft = character.crafts.find(entry => entry.id === button.dataset.craftToAction);
    if (!craft || craft.type !== "Arma") return;
    const item = character.items.find(entry => entry.itemType === "Arma" && entry.name.trim().toLowerCase() === craft.name.trim().toLowerCase());
    const existing = (character.combatActions || []).find(entry => entry.sourceCraftId === craft.id);
    const action: CombatActionEntry = {
      id: existing?.id || `act_${Date.now()}_${craft.id}`, name: craft.name || "Ataque sem nome", kind: "Ataque",
      skillValue: craft.attackMode === "automatic" ? 100 : getCraftTotal(craft, character), bonus: 0, attacks: 1,
      rollMode: "normal", advantageCount: 0, disadvantageCount: 0, damageBonus: 0,
      damageFormula: getCraftDamageFormula(craft, item?.damage), rangeMeters: 1.5, damageType: "",
      description: craft.notes || "", sourceCraftId: craft.id
    };
    character.combatActions ||= [];
    if (existing) Object.assign(existing, action); else character.combatActions.push(action);
    scheduleSave();
    showSimpleToast("Ataque salvo", `"${action.name}" foi ${existing ? "atualizado" : "adicionado"} à lista de ataques. Ajuste alcance e detalhes na aba Combate.`);
  }));

  document.querySelectorAll<HTMLInputElement>("[data-craft-include-bd]").forEach((input) => {
    input.addEventListener("change", () => {
      const craft = character.crafts.find((entry) => entry.id === input.dataset.craftIncludeBd);
      if (!craft || craft.type !== "Arma") return;
      craft.includeBD = input.checked;
      scheduleSave();
      recordAudit("MODIFY", "Perícia de Arma", `${craft.name}: soma de BD ${input.checked ? "ativada" : "desativada"}`);
    });
  });

  document.querySelectorAll<HTMLElement>("[data-del-craft]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cr = character.crafts.find((c) => c.id === btn.dataset.delCraft);
      character.crafts = character.crafts.filter((c) => c.id !== btn.dataset.delCraft);
      renderTabContent();
      scheduleSave();
      recordAudit("REMOVE", "Ofício / Arma", `Removido "${cr?.name || "Sem nome"}"`);
    });
  });

  document.querySelectorAll<HTMLInputElement>("[data-session-craft]").forEach((input) => {
    input.addEventListener("change", () => {
      const id = input.dataset.sessionCraft!;
      const marks = character.sessionMarks ||= { skills: [], crafts: [], craftNotes: "" };
      marks.crafts = input.checked ? Array.from(new Set([...marks.crafts, id])) : marks.crafts.filter(markedId => markedId !== id);
      scheduleSave();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-roll-craft]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cr = character.crafts.find((c) => c.id === btn.dataset.rollCraft);
      if (!cr) return;
      rollD100Check(`${cr.type}: ${cr.name || "Ofício"}`, getCraftTotal(cr, character), { type: "craft", id: cr.id });
    });
  });
}

/* ---------------------------------------------------------
   ABA 2: COMBATE & CICATRIZES
--------------------------------------------------------- */
function getCraftDamageFormula(craft: CraftSkillEntry, itemFormula?: string): string {
  const originalFormula = (craft.attackDamage || itemFormula || craft.notes || "").trim();
  const hadBD = /\\bBD\\b/i.test(originalFormula);
  let formula = originalFormula.replace(/\\s*\\+?\\s*BD\\b/gi, "").replace(/\\s*([+])\\s*$/, "").trim();
  const includeBD = craft.includeBD ?? hadBD;
  if (includeBD) {
    // Mostra o valor calculado do BD na própria fórmula, nunca a sigla "BD".
    const bd = calculateDerivedStats(character).bonusDano.trim();
    const bdValue = bd.replace(/^\\+/, "");
    if (bdValue) {
      if (!formula) formula = bdValue;
      else formula += bd.startsWith("-") ? ` - ${bd.slice(1)}` : ` + ${bdValue}`;
    }
  }
  return formula;
}

type CombatCatalogOption = {
  id: string;
  name: string;
  kind: "Ataque" | "Magia";
  source: string;
  damageFormula: string;
  rangeMeters: number;
  damageType: string;
  description: string;
  automatic?: boolean;
};

const MANUAL_WEAPON_ACTIONS_RAW = `
Manoplas|1d4|1.5|Leve, Contundente
Katar|1d4+1|1.5|Leve, Perfurante
Soco-Inglês|1d4|1.5|Leve, Contundente, Oculta
Luva Lâminada|1d4+1|1.5|Leve, Fina, Oculta
Adaga|1d4|18|Leve, Fina, Arremesso 6/18 m, Oculta
Faca de Combate|1d4|18|Leve, Arremesso 6/18 m
Espada Curta|1d4|1.5|Leve, Fina
Rapieira|1d6|1.5|Fina, Aparar
Espada Longa|1d6|1.5|Versátil, Cortante
Katana|1d6+1|1.5|Versátil, Fina, Cortante
Sabre|1d8|1.5|Cortante
Cimitarra Longa|1d6+1|1.5|Leve, Cortante
Espada Bastarda|1d8|1.5|Versátil, Pesada, Cortante, longa
Montante Colossal|1d10|1.5|Enorme, Duas Mãos, Brutal, Cortante, longa
Espada Colossal|2d6-1|1.5|Enorme, Duas Mãos, Brutal, Cortante, longa
Zweihänder|1d10+1|1.5|Enorme, Duas Mãos, Brutal, Perfurante, longa
Espadão de Cerco|2d6|1.5|Enorme, Duas Mãos, Brutal, Pesada, longa
Lança Curta|1d4|27|Arremesso 9/27 m, Perfurante
Azagaia|1d4|27|Leve, Arremesso 9/27 m, Perfurante
Javelin|1d4|36|Leve, Arremesso 12/36 m, Perfurante
Tridente Curto|1d4|18|Arremesso 6/18 m, Perfurante, Gancho
Lança Longa|1d6|1.5|Versátil, Alcance, Perfurante, longa
Pique|1d8|1.5|Pesada, Alcance, Duas Mãos, Perfurante, longa
Alabarda|1d8|1.5|Pesada, Alcance, Duas Mãos, Cortante, Gancho, longa
Glaive|1d8|1.5|Pesada, Alcance, Duas Mãos, Cortante, longa
Tridente de Guerra|1d6|1.5|Versátil, Alcance, Perfurante, Gancho, longa
Lança de Cavalaria|1d10|1.5|Enorme, Montada, Duas Mãos, Perfurante
Lança de Investida|1d8|1.5|Enorme, Montada, Duas Mãos, Perfurante
Lança de Torneio|1d8|1.5|Enorme, Montada, Duas Mãos, Perfurante
Machadinha|1d4|18|Leve, Arremesso 6/18 m, Cortante
Machado de Mão|1d4|1.5|Leve, Cortante
Machado de Caça|1d4|1.5|Leve, Cortante
Machado de Guerra|1d6|1.5|Versátil, Cortante
Machado Barbado|1d8|1.5|Pesada, Gancho, Cortante, longa
Machado de Batalha|1d8|1.5|Versátil, Brutal, Cortante
Machado Colossal|1d10+1|1.5|Enorme, Duas Mãos, Brutal, Cortante, longa
Machado de Cerco|2d6|1.5|Enorme, Duas Mãos, Brutal, Contundente, longa
Machado do Carrasco|2d4+2|1.5|Enorme, Duas Mãos, Brutal, Cortante, longa
Clava|1d4|1.5|Contundente
Maça|1d6|1.5|Contundente
Martelo Leve|1d4|1.5|Leve, Contundente
Martelo de Guerra|1d6|1.5|Versátil, Contundente
Maça Pesada|1d8|1.5|Pesada, Contundente
Porrete Pesado|1d6|1.5|Duas Mãos, Contundente
Malho Militar|1d8|1.5|Pesada, Duas Mãos, Contundente
Martelo Colossal|2d6|1.5|Enorme, Duas Mãos, Brutal, Contundente, longa
Malho de Guerra|2d4+2|1.5|Enorme, Duas Mãos, Brutal, Contundente, longa
Quebra-Portes|2d6|1.5|Enorme, Duas Mãos, Brutal, Contundente, longa
Arco Curto|1d6+1|54|Duas Mãos, Munição • alcance curto 18 m / longo 54 m
Arco Longo|2d4+1|90|Pesada, Duas Mãos, Munição, Precisa • alcance curto 30 m / longo 90 m
Arco Composto|2d4|72|Pesada, Duas Mãos, Munição, Brutal • alcance curto 24 m / longo 72 m
Besta de Mão|1d6+1|27|Leve, Munição, Recarregar, Oculta • alcance curto 9 m / longo 27 m
Besta Leve|2d4|54|Duas Mãos, Munição, Recarregar, Perfurante • alcance curto 18 m / longo 54 m
Besta Pesada|2d6|72|Pesada, Duas Mãos, Munição, Recarregar, Perfurante • alcance curto 24 m / longo 72 m
Besta de Repetição|1d8|54|Duas Mãos, Munição, Recarregar • alcance curto 18 m / longo 54 m
Rifle de Caça|1d10|90|Precisa, Munição, Recarregar • alcance curto 30 m / longo 90 m
Rifle Longo|1d10+1|135|Pesada, Precisa, Munição, Recarregar • alcance curto 45 m / longo 135 m
Mosquete Raiado|1d12|108|Pesada, Precisa, Munição, Recarregar • alcance curto 36 m / longo 108 m
Carabina de Precisão|1d8+1|72|Precisa, Munição, Recarregar • alcance curto 24 m / longo 72 m
Pistola|1d8|36|Munição, Recarregar, Oculta • alcance curto 12 m / longo 36 m
Revólver|1d8+1|45|Munição, Precisa • alcance curto 15 m / longo 45 m
Pistola Pesada|1d10|36|Brutal, Munição, Recarregar • alcance curto 12 m / longo 36 m
Escopeta|2d6|18|Dispersão, Munição, Recarregar, Brutal • alcance curto 6 m / longo 18 m
Bacamarte|2d8|18|Dispersão, Munição, Recarregar, Instável • alcance curto 6 m / longo 18 m
Metralhadora Leve|1d8|72|Munição, Automática, Pesada • alcance curto 24 m / longo 72 m
Escopeta Serrada|2d6|9|Leve, Dispersão, Munição, Recarregar, Oculta • alcance curto 3 m / longo 9 m
`.trim();

function getCombatCatalogEntries(): CombatCatalogOption[] {
  const weapons: CombatCatalogOption[] = MANUAL_WEAPON_ACTIONS_RAW.split(/\r?\n/).map((line, index) => {
    const [name, damage, rangeText, traitText] = line.split("|");
    const traits = traitText || "";
    const rangeMeters = /Alcance/.test(traits) ? 3 : Math.max(0, Number(rangeText) || 1.5);
    const isMeleeOrThrown = rangeMeters <= 3 || /Arremesso/.test(traits);
    const damageType = /Cortante/.test(traits) ? "Cortante" : /Perfurante/.test(traits) ? "Perfurante" : /Contundente/.test(traits) ? "Contundente" : "Físico";
    return {
      id: "manual_weapon_" + index,
      name,
      kind: "Ataque" as const,
      source: "Armas • Manual v0.9",
      damageFormula: isMeleeOrThrown ? damage.replace(/\s/g, "") + "+BD" : damage.replace(/\s/g, ""),
      rangeMeters,
      damageType,
      description: "Dano base: " + damage + ". Traços: " + traits + ". " + (/Alcance/.test(traits) ? "Alcance de 3 m; sofre -5 no Acerto contra alvos adjacentes a 1,5 m. " : "") + (isMeleeOrThrown ? "Arma corpo a corpo/arremesso: soma BD ao dano, conforme o Manual v0.9." : "Arma de distância: normalmente não soma BD, conforme o Manual v0.9.")
    };
  });
  const powers: CombatCatalogOption[] = POWER_CATALOG.map(power => {
    const effect = String(power.effect || "");
    const damageMatch = effect.match(/(\d+d\d+(?:\s*[+-]\s*\d+)?)\s+de dano(?:\s+de\s+([\p{L}]+))?/iu);
    const explicitTouch = /(?:Distância|Alcance):?\s*toque/i.test(effect);
    const distanceMatch = effect.match(/(?:Distância|Alcance):?\s*(\d+(?:[,.]\d+)?)\s*m/i) || effect.match(/até\s*(\d+(?:[,.]\d+)?)\s*(?:metros|m)/i);
    return {
      id: power.id,
      name: power.name,
      kind: "Magia" as const,
      source: power.tradition,
      damageFormula: damageMatch ? damageMatch[1].replace(/\s/g, "") : "",
      rangeMeters: explicitTouch ? 0 : distanceMatch ? Number(distanceMatch[1].replace(",", ".")) : 0,
      damageType: damageMatch?.[2] || "",
      description: power.tierOrDomain + " • Custo: " + power.cost + ". " + effect
    };
  });
  const knownPowerNames = new Set(powers.map(entry => entry.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()));
  const sheetMagics: CombatCatalogOption[] = (character.magics || [])
    .filter(magic => !knownPowerNames.has(magic.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()))
    .map(magic => {
      const effect = String(magic.effect || "");
      const damageMatch = effect.match(/(\d+d\d+(?:\s*[+-]\s*\d+)?)\s+de dano(?:\s+de\s+([\p{L}]+))?/iu);
      const explicitTouch = /(?:Distância|Alcance):?\s*toque/i.test(effect);
      const distanceMatch = effect.match(/(?:Distância|Alcance):?\s*(\d+(?:[,.]\d+)?)\s*m/i) || effect.match(/até\s*(\d+(?:[,.]\d+)?)\s*(?:metros|m)/i);
      return {
        id: "sheet_magic_" + magic.id,
        name: magic.name,
        kind: "Magia" as const,
        source: magic.type,
        damageFormula: damageMatch ? damageMatch[1].replace(/\s/g, "") : "",
        rangeMeters: explicitTouch ? 0 : distanceMatch ? Number(distanceMatch[1].replace(",", ".")) : 0,
        damageType: damageMatch?.[2] || "",
        description: "Magia já registrada nesta ficha • Custo: " + magic.cost + ". " + effect
      };
    });
  const calculatedElementalEnergyMax = Math.floor((getIncarnateVigor() + character.attributes.CAR) / 2);
  const incarnate: CombatCatalogOption[] = (character.incarnateAttacks || []).map(attack => {
    const stats = getIncarnateAttackStats(attack);
    const distanceIndex = Math.max(0, Math.min(INCARNATE_DISTANCE_BANDS.length - 1, attack.distanceBand || 0));
    const areaIndex = Math.max(0, Math.min(INCARNATE_AREA_BANDS.length - 1, attack.areaBand || 0));
    const bde = getIncarnateBde(calculatedElementalEnergyMax);
    const validBde = !bde.includes("não definida") && bde !== "Sem faixa definida" && bde !== "Sem faixa definida";
    const distanceLabel = INCARNATE_DISTANCE_BANDS[distanceIndex].label;
    const areaLabel = INCARNATE_AREA_BANDS[areaIndex].label;
    const rangeMeters = Number(distanceLabel.match(/[0-9]+(?:[,.][0-9]+)?/)?.[0]?.replace(",", ".")) || 1.5;
    return {
      id: "incarnate_" + attack.id,
      name: attack.name || "Ataque Encarnado",
      kind: "Ataque" as const,
      source: "Encarnado",
      damageFormula: stats.damage !== "Sem dano definido" && validBde ? stats.damage + (bde === "0" ? "" : bde) : "",
      rangeMeters,
      damageType: "",
      automatic: areaIndex > 0,
      description: "Ataque Encarnado • Eixo: " + (character.incarnateAxis || "Não definido") + " • Estilo: " + (character.elementalStyle || "Não definido") + " • Custo: " + stats.totalCost + " EE • " + areaLabel + " • " + distanceLabel + (areaIndex > 0 ? " • ACERTO AUTOMÁTICO (100%) — efeito em área." : "") + (attack.notes ? " • " + attack.notes : "")
    };
  });
  return [...weapons, ...powers, ...sheetMagics, ...incarnate];
}

function getCombatCatalogSkillValue(entry: CombatCatalogOption): number {
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  if (entry.source === "Encarnado") return getIncarnateAttackSkillValue();
  if (entry.kind === "Ataque") {
    const weaponCraft = character.crafts.find(craft => normalize(craft.name) === normalize(entry.name));
    // Sem treino, o ataque ainda usa a Base mínima da arma (regra "Acerto mínimo").
    return weaponCraft ? getCraftTotal(weaponCraft, character) : getWeaponAttackBase(entry.id, entry.name);
  }
  const skillName = entry.source === "Arcana" ? "Arcano" : entry.source === "Milagre" ? "Religião" : "Ocultismo";
  const skill = character.skills.find(candidate => normalize(candidate.name) === normalize(skillName));
  return skill ? getSkillTotal(skill, character) : 0;
}

/** Converte uma magia/milagre/ritual da ficha em ação de combate (ataque ou magia). */
function buildCombatActionFromMagic(magic: MagicEntry): CombatActionEntry {
  const normalize = (value: string) => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const effect = String(magic.effect || "");
  const detailDamage = String(magic.damage || "");
  const directMatch = detailDamage.match(/(\d+d\d+(?:\s*[+-]\s*\d+)?)/i);
  const effectMatch = effect.match(/(\d+d\d+(?:\s*[+-]\s*\d+)?)\s+de dano(?:\s+de\s+([\p{L}]+))?/iu)
    || effect.match(/dano:?\s*(\d+d\d+(?:\s*[+-]\s*\d+)?)(?:\s+de\s+([\p{L}]+))?/iu);
  const damageFormula = (effectMatch?.[1] || directMatch?.[1] || "").replace(/\s/g, "");
  let damageType = effectMatch?.[2] || "";
  if (!damageType && detailDamage) {
    const afterDash = detailDamage.split(/[—–-]\s*/).slice(1).join(" ").trim();
    if (afterDash) damageType = afterDash;
  }
  if (!damageType) {
    const typeMatch = effect.match(/dano\s+de\s+([\p{L}]+)/iu);
    if (typeMatch?.[1] && !/^\d/.test(typeMatch[1])) damageType = typeMatch[1];
  }
  const rangeText = String(magic.range || "");
  const touch = /toque/i.test(rangeText) || (!rangeText && /(?:Distância|Alcance):?\s*toque/i.test(effect));
  const rangeMatch = rangeText.match(/(\d+(?:[,.]\d+)?)\s*m/i) || effect.match(/(?:Distância|Alcance):?\s*(\d+(?:[,.]\d+)?)\s*m/i);
  const rangeMeters = touch ? 0 : rangeMatch ? Number(rangeMatch[1].replace(",", ".")) : 0;
  const skillName = magic.type === "Arcana" ? "Arcano" : magic.type === "Milagre" ? "Religião" : "Ocultismo";
  const skill = character.skills.find(candidate => normalize(candidate.name) === normalize(skillName) || (skillName === "Ocultismo" && normalize(candidate.name).startsWith("ocultismo")));
  const skillValue = skill ? getSkillTotal(skill, character) : 0;
  const extras: string[] = [];
  if (magic.cost) extras.push(`Custo: ${magic.cost}`);
  if (magic.targets) extras.push(`Alvos: ${magic.targets}`);
  if (magic.area) extras.push(`Área: ${magic.area}`);
  if (magic.range) extras.push(`Alcance: ${magic.range}`);
  if (magic.duration) extras.push(`Duração: ${magic.duration}`);
  if (magic.ritualLevel) extras.push(`Ritual nível ${magic.ritualLevel}`);
  const header = `[${magic.type}] ${extras.join(" • ")}${extras.length ? ". " : ""}`;
  return {
    id: "act_magic_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
    name: magic.name || "Magia sem nome",
    kind: "Magia",
    skillValue,
    bonus: 0,
    attacks: 1,
    rollMode: "normal",
    advantageCount: 0,
    disadvantageCount: 0,
    damageFormula,
    rangeMeters,
    damageType,
    description: (header + effect).slice(0, 1600),
    automatic: /acerto autom[aá]tico/i.test(effect)
  };
}

function addMagicToCombat(magicId: string): boolean {
  const magic = character.magics.find(entry => entry.id === magicId);
  if (!magic) return false;
  character.combatActions ||= [];
  const name = (magic.name || "").trim();
  if (!name) {
    showSimpleToast("Magia sem nome", "Dê um nome à magia antes de enviá-la ao combate.");
    return false;
  }
  if (character.combatActions.some(action => action.kind === "Magia" && normalizeCatalogSearch(action.name) === normalizeCatalogSearch(name))) {
    showSimpleToast("Já está no combate", `"${name}" já foi cadastrada na aba Combate.`);
    return false;
  }
  character.combatActions.push(buildCombatActionFromMagic(magic));
  scheduleSave();
  showSimpleToast("Adicionado ao combate", `"${name}" foi cadastrada na aba Combate & Cicatrizes.`);
  return true;
}

/* ---------------------------------------------------------
   SELETOR DE CATÁLOGO COMPARTILHADO (v0.12.3)
   Lista pesquisável com cartões + painel de detalhes, no mesmo
   estilo do assistente de criação de ficha.
--------------------------------------------------------- */
type CatalogPickerPill = { value: string; label: string; count?: number };
type CatalogPickerEntry = {
  id: string;
  name: string;
  tag?: string;
  meta?: string;
  summary: string;
  details: string;
  detailTags?: string[];
  owned?: boolean;
};
type CatalogPickerParams = {
  rootId: string;
  title: string;
  subtitle?: string;
  icon?: string;
  searchId: string;
  query: string;
  placeholder: string;
  pills?: CatalogPickerPill[];
  activePill?: string;
  pillAttr?: string;
  entries: CatalogPickerEntry[];
  selectedId: string;
  emptyMessage: string;
  totalCount?: number;
  cardAttr: string;
  addBtnId: string;
  addLabel?: string;
  addDisabled?: boolean;
  addHint?: string;
};

const CATALOG_SEARCH_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.6-3.6"></path></svg>';

function normalizeCatalogSearch(value: string): string {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function buildCatalogPills<T>(items: T[], getLabel: (item: T) => string, allLabel = "Todos"): CatalogPickerPill[] {
  const counts = new Map<string, number>();
  items.forEach((item) => {
    const label = getLabel(item);
    counts.set(label, (counts.get(label) || 0) + 1);
  });
  return [
    { value: "Todos", label: allLabel, count: items.length },
    ...[...counts.entries()]
      .sort((a, b) => a[0].localeCompare(b[0], "pt-BR"))
      .map(([label, count]) => ({ value: label, label, count }))
  ];
}

function getPowerGroupLabel(power: { tierOrDomain: string }): string {
  const raw = String(power.tierOrDomain || "").trim();
  if (!raw) return "Outros";
  if (/^Dom[ií]nios?/i.test(raw)) return "Domínios";
  const base = raw.split("•")[0].trim();
  if (/^Pacto\b/i.test(base)) return base;
  if (/^Ritual de Usurpa/i.test(base)) {
    if (/Natural/i.test(base)) return "Usurpação Natural";
    if (/Fragmento/i.test(base)) return "Usurpação Fragmento";
    if (/Corrente/i.test(base)) return "Usurpação Corrente";
    return "Usurpação";
  }
  if (/^Eixo\b/i.test(base)) return "Usurpação dos Eixos";
  return base;
}

type EmptyStateAction = { label: string; id?: string; attrs?: string; className?: string };
function renderEmptyState(params: { icon?: string; title: string; description?: string; action?: EmptyStateAction; className?: string }): string {
  const action = params.action;
  const attrs = [action?.id ? `id="${escapeHtml(action.id)}"` : "", action?.attrs || ""].filter(Boolean).join(" ");
  return `<div class="empty-state-card${params.className ? ` ${params.className}` : ""}">
    <span class="empty-state-icon" aria-hidden="true">${params.icon || "✦"}</span>
    <div class="empty-state-copy">
      <strong>${escapeHtml(params.title)}</strong>
      ${params.description ? `<p>${escapeHtml(params.description)}</p>` : ""}
    </div>
    ${action ? `<button type="button" class="btn ${action.className || "btn-amber"} empty-state-cta" ${attrs}>${escapeHtml(action.label)}</button>` : ""}
  </div>`;
}

function renderCatalogPicker(params: CatalogPickerParams): { html: string; resolvedSelectedId: string } {
  const active = params.entries.find((entry) => entry.id === params.selectedId) || params.entries[0];
  const hasEntries = params.entries.length > 0;
  const resolvedSelectedId = active?.id || "";
  const totalCount = params.totalCount ?? params.entries.length;
  const countText = params.entries.length === totalCount
    ? `${totalCount} ${totalCount === 1 ? "registro" : "registros"}`
    : `${params.entries.length} de ${totalCount} registros`;

  const pillsHtml = params.pills?.length && params.pillAttr
    ? `<div class="cat-picker-pills" role="group" aria-label="Filtrar catálogo">${params.pills.map((pill) => {
        const isActive = (params.activePill || "Todos") === pill.value;
        return `<button type="button" class="cat-pill ${isActive ? "active" : ""}" ${params.pillAttr}="${escapeHtml(pill.value)}" aria-pressed="${isActive}">${escapeHtml(pill.label)}${pill.count !== undefined ? ` <em>${pill.count}</em>` : ""}</button>`;
      }).join("")}</div>`
    : "";

  const cardsHtml = params.entries.length
    ? params.entries.map((entry) => {
        const isActive = entry.id === resolvedSelectedId;
        return `
          <button type="button" class="cat-card ${isActive ? "active" : ""} ${entry.owned ? "is-owned" : ""}" ${params.cardAttr}="${escapeHtml(entry.id)}" aria-pressed="${isActive}">
            <span class="cat-card-head">
              <strong>${escapeHtml(entry.name)}</strong>
              <span class="cat-card-tags">
                ${entry.owned ? '<span class="cat-card-owned">✓ na ficha</span>' : ""}
                ${entry.tag ? `<span class="cat-card-tag">${escapeHtml(entry.tag)}</span>` : ""}
              </span>
            </span>
            ${entry.meta ? `<span class="cat-card-meta">${escapeHtml(entry.meta)}</span>` : ""}
            <span class="cat-card-desc">${escapeHtml(entry.summary)}</span>
          </button>
        `;
      }).join("")
    : "";

  const detailHtml = hasEntries && active
    ? `
      <aside class="cat-detail" aria-live="polite">
        <div class="cat-detail-head">
          <h4>${escapeHtml(active.name)}</h4>
          ${active.tag ? `<span class="cat-detail-badge">${escapeHtml(active.tag)}</span>` : ""}
        </div>
        ${(active.detailTags && active.detailTags.length) || active.owned
          ? `<div class="cat-detail-tags">
              ${active.owned ? '<span class="cat-tag cat-tag-owned">✓ já está na ficha</span>' : ""}
              ${(active.detailTags || []).map((tag) => `<span class="cat-tag">${escapeHtml(tag)}</span>`).join("")}
            </div>`
          : ""}
        <p class="cat-detail-text">${escapeHtml(active.details || active.summary)}</p>
        <div class="cat-detail-footer">
          ${params.addHint ? `<small class="cat-detail-hint">${escapeHtml(params.addHint)}</small>` : ""}
          <button id="${params.addBtnId}" type="button" class="btn btn-amber cat-detail-add" ${params.addDisabled || !active ? "disabled" : ""}>${escapeHtml(params.addLabel || "+ Adicionar à ficha")}</button>
        </div>
      </aside>
    `
    : `
      <aside class="cat-detail cat-detail-empty" aria-live="polite">
        <strong>Nenhum registro selecionado</strong>
        <span>${escapeHtml(params.emptyMessage)}</span>
      </aside>
    `;

  const emptyHtml = hasEntries ? "" : `
    <div class="cat-empty cat-empty-wide">
      <span class="cat-empty-icon" aria-hidden="true">${CATALOG_SEARCH_ICON}</span>
      <strong>Nada encontrado</strong>
      <span>${escapeHtml(params.emptyMessage)}</span>
      <button type="button" class="btn btn-dark cat-empty-clear" data-cat-clear="1">↺ Limpar pesquisa e filtros</button>
    </div>`;

  const bodyHtml = hasEntries
    ? `<div class="cat-list" data-keep-scroll="${params.rootId}-list">${cardsHtml}</div>${detailHtml}`
    : emptyHtml;

  const html = `
    <div class="cat-picker" id="${params.rootId}">
      <div class="cat-picker-head">
        <div class="cat-picker-title-wrap">
          <span class="cat-picker-icon" aria-hidden="true">${escapeHtml(params.icon || "📖")}</span>
          <div>
            <h3 class="cat-picker-title">${escapeHtml(params.title)}</h3>
            ${params.subtitle ? `<p class="cat-picker-sub">${escapeHtml(params.subtitle)}</p>` : ""}
          </div>
        </div>
        <span class="cat-picker-count">${countText}</span>
      </div>
      <div class="cat-picker-toolbar">
        <label class="cat-picker-search">
          <span class="cat-picker-search-icon" aria-hidden="true">${CATALOG_SEARCH_ICON}</span>
          <input id="${params.searchId}" type="search" value="${escapeHtml(params.query)}" placeholder="${escapeHtml(params.placeholder)}" autocomplete="off" spellcheck="false" />
        </label>
        ${pillsHtml}
      </div>
      <div class="cat-picker-body${hasEntries ? "" : " is-empty"}">
        ${bodyHtml}
      </div>
    </div>
  `;

  return { html, resolvedSelectedId };
}

function bindCatalogPicker(params: {
  rootId: string;
  searchId: string;
  pillAttr?: string;
  cardAttr: string;
  addBtnId: string;
  onQueryChange: (value: string) => void;
  onPillChange?: (value: string) => void;
  onSelect: (id: string) => void;
  onAdd: () => void;
}): void {
  const root = document.getElementById(params.rootId);
  if (!root) return;
  const search = document.getElementById(params.searchId) as HTMLInputElement | null;
  search?.addEventListener("input", () => {
    params.onQueryChange(search.value);
    renderTabContent();
  });
  root.querySelectorAll<HTMLButtonElement>("[data-cat-clear]").forEach((button) => {
    button.addEventListener("click", () => {
      if (search) search.value = "";
      params.onQueryChange("");
      params.onPillChange?.("Todos");
      renderTabContent();
    });
  });
  if (params.pillAttr) {
    root.querySelectorAll<HTMLElement>(`[${params.pillAttr}]`).forEach((button) => {
      button.addEventListener("click", () => {
        params.onPillChange?.(button.getAttribute(params.pillAttr!) || "");
        renderTabContent();
      });
    });
  }
  root.querySelectorAll<HTMLElement>(`[${params.cardAttr}]`).forEach((card) => {
    card.addEventListener("click", () => {
      params.onSelect(card.getAttribute(params.cardAttr) || "");
      renderTabContent();
    });
  });
  document.getElementById(params.addBtnId)?.addEventListener("click", () => params.onAdd());
}

function renderCombatActionCatalogBox(): string {
  const all = getCombatCatalogEntries();
  const filterOrder = ["Todas", "Armas", "Arcana", "Milagre", "Pacto", "Usurpação", "Encarnado"];
  const sourceGroup = (entry: CombatCatalogOption) => entry.source.startsWith("Armas") ? "Armas" : entry.source;
  const sourceCounts = new Map<string, number>();
  all.forEach((entry) => {
    const group = sourceGroup(entry);
    sourceCounts.set(group, (sourceCounts.get(group) || 0) + 1);
  });
  const pills: CatalogPickerPill[] = filterOrder.map((filter) => ({
    value: filter,
    label: filter,
    count: filter === "Todas" ? all.length : (sourceCounts.get(filter) || 0)
  }));
  const activeFilter = filterOrder.includes(combatCatalogFilter) ? combatCatalogFilter : "Todas";
  const query = normalizeCatalogSearch(combatCatalogQuery);
  const filtered = all.filter((entry) => {
    const matchesSource = activeFilter === "Todas" || sourceGroup(entry) === activeFilter;
    if (!matchesSource) return false;
    if (!query) return true;
    return normalizeCatalogSearch(entry.name).includes(query)
      || normalizeCatalogSearch(entry.description).includes(query)
      || normalizeCatalogSearch(entry.source).includes(query);
  });
  const entries: CatalogPickerEntry[] = filtered.map((entry) => {
    const source = sourceGroup(entry);
    const damageLabel = entry.damageFormula ? `Dano ${entry.damageFormula}${entry.damageType ? ` (${entry.damageType})` : ""}` : "";
    const rangeLabel = entry.rangeMeters > 0 ? `Alcance ${entry.rangeMeters.toLocaleString("pt-BR")} m` : "";
    const meta = [entry.kind, damageLabel, rangeLabel].filter(Boolean).join(" • ");
    return {
      id: entry.id,
      name: entry.name,
      tag: source,
      meta,
      summary: entry.description,
      details: entry.description,
      detailTags: [
        entry.kind,
        entry.source.startsWith("Armas") ? "Armas • Manual v0.9" : source,
        damageLabel,
        rangeLabel,
        entry.automatic ? "Acerto automático (100%)" : ""
      ].filter(Boolean)
    };
  });
  const picker = renderCatalogPicker({
    rootId: "combat-catalog-picker",
    icon: "⚔",
    title: "Catálogo do Manual • v0.9",
    subtitle: "Armas, magias arcanas, milagres, pactos e rituais de usurpação. Selecione apenas o que pertence a esta ficha.",
    searchId: "combat-catalog-search",
    query: combatCatalogQuery,
    placeholder: "Pesquisar por nome, efeito ou origem...",
    pills,
    activePill: activeFilter,
    pillAttr: "data-combat-filter",
    entries,
    selectedId: selectedCombatCatalogId,
    emptyMessage: "Nenhuma entrada corresponde à pesquisa ou ao filtro.",
    totalCount: all.length,
    cardAttr: "data-combat-card",
    addBtnId: "btn-add-combat-catalog",
    addLabel: "+ Adicionar à ficha",
    addHint: "O ataque ou magia será cadastrado com perícia, dano e alcance sugeridos."
  });
  selectedCombatCatalogId = picker.resolvedSelectedId;
  return picker.html;
}


function renderSheetConditionsPanel(): string {
  const token = sceneTokens.find(item => item.id === activeTokenId);
  const canEdit = Boolean(token && (playerRole === "GM" || canAccessCharacterSheet(token.sheet, token.ownerId, token.editAccessIds)));
  const active = token?.conditions || [];
  const options = OFFICIAL_CONDITIONS.map(item => `<option value="${escapeHtml(item.name)}">${escapeHtml(item.emoji)} ${escapeHtml(item.name)} (até nível ${item.maxLevel})</option>`).join("");
  const rows = active.map(condition => {
    const effects = getConditionEffects(condition)?.effects || condition.customEffects || [];
    return `<article class="list-card"><div class="panel-header"><strong>${escapeHtml(condition.emoji)} ${escapeHtml(condition.name)} · Nível ${condition.level}</strong><button type="button" class="btn-danger-mini" data-remove-condition="${escapeHtml(token?.id || "")}:${escapeHtml(condition.id)}" ${canEdit ? "" : "disabled"}>Remover</button></div><p class="section-sub">${condition.remainingTurns === null ? "Duração manual" : condition.remainingTurns + " turno(s) restante(s)"}</p><ul>${effects.map(effect => `<li>${escapeHtml(effect)}</li>`).join("") || "<li>Condição personalizada: sem efeito mecânico automático.</li>"}</ul></article>`;
  }).join("");
  return `<section class="panel-card condition-manager"><div class="panel-header"><div><h3 class="section-title">CONDIÇÕES ATIVAS</h3><p class="section-sub">${token ? "Token: " + escapeHtml(token.name) : "Nenhum token ativo."} · Catálogo oficial do sistema.</p></div></div>
  ${canEdit ? `<div class="grid-3"><label class="field-group"><span>CONDIÇÃO</span><select id="sheet-condition-name"><option value="">Selecione…</option>${options}<option value="Sangrando">🩸 Sangrando (personalizada)</option><option value="Caído">⬇ Caído (personalizada)</option><option value="custom">Outra personalizada…</option></select></label><label class="field-group"><span>NÍVEL</span><input id="sheet-condition-level" type="number" min="1" max="6" value="1"/></label><label class="field-group"><span>DURAÇÃO (TURNOS; 0 = MANUAL)</span><input id="sheet-condition-duration" type="number" min="0" max="99" value="1"/></label></div><label class="field-group"><span>EFEITOS PERSONALIZADOS (OPCIONAL)</span><textarea id="sheet-condition-effects" rows="2" placeholder="Descrição definida pelo Mestre; não altera regras automaticamente."></textarea></label><button id="btn-sheet-add-condition" type="button" class="btn btn-amber">＋ Aplicar condição</button>` : '<p class="section-sub">Sem permissão de edição para este token.</p>'}
  ${rows
    ? `<div class="derived-list">${rows}</div>`
    : renderEmptyState({
        icon: "🩸",
        title: "Nenhuma condição ativa",
        description: "Aplique uma condição usando o formulário acima para acompanhar duração e efeitos.",
        action: canEdit ? { label: "Selecionar condição", attrs: 'data-empty-focus="sheet-condition-name"' } : undefined,
        className: "empty-state-compact"
      })}</section>`;
}

function clampAttackModifier(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Math.max(0, Math.min(20, Math.floor(Number.isFinite(n) ? n : fallback)));
}

function baseAttackModifiers(action: CombatActionEntry): { advantageCount: number; disadvantageCount: number } {
  const advantage = action.advantageCount ?? (action.rollMode === "advantage" ? 1 : 0);
  const disadvantage = action.disadvantageCount ?? (action.rollMode === "disadvantage" ? 1 : 0);
  return { advantageCount: clampAttackModifier(advantage), disadvantageCount: clampAttackModifier(disadvantage) };
}

/** Modificador individual de cada golpe: o 1º usa os valores-base da ação; os extras usam a lista ou desvantagem 1 por padrão. */
function getAttackModifier(action: CombatActionEntry, attackIndex: number): { advantageCount: number; disadvantageCount: number } {
  const base = baseAttackModifiers(action);
  if (attackIndex <= 0) return base;
  const entry = action.attackModifiers?.[attackIndex];
  return {
    advantageCount: clampAttackModifier(entry?.advantageCount ?? 0),
    disadvantageCount: clampAttackModifier(entry?.disadvantageCount ?? Math.max(1, base.disadvantageCount))
  };
}

function setAttackModifier(action: CombatActionEntry, attackIndex: number, field: "advantageCount" | "disadvantageCount", value: unknown): void {
  const next = clampAttackModifier(value);
  if (attackIndex <= 0) {
    if (field === "advantageCount") action.advantageCount = next;
    else action.disadvantageCount = next;
    return;
  }
  if (!Array.isArray(action.attackModifiers)) action.attackModifiers = [];
  while (action.attackModifiers.length <= attackIndex) action.attackModifiers.push({});
  action.attackModifiers[attackIndex] = { ...(action.attackModifiers[attackIndex] || {}), [field]: next };
}

function describeAttackRollModifier(mod: { advantageCount: number; disadvantageCount: number }): string {
  const net = mod.advantageCount - mod.disadvantageCount;
  const count = Math.abs(net);
  if (net > 0) return `${count} ${count === 1 ? "vantagem" : "vantagens"} — rola ${count + 1}d100, usa o menor`;
  if (net < 0) return `${count} ${count === 1 ? "desvantagem" : "desvantagens"} — rola ${count + 1}d100, usa o maior`;
  return "rolagem normal (1d100)";
}

function renderCombatAttackModifierRows(action: CombatActionEntry): string {
  const total = Math.max(1, Math.floor(Number(action.attacks) || 1));
  if (total <= 1) return "";
  const rows = Array.from({ length: total }, (_, index) => {
    const mod = getAttackModifier(action, index);
    const chance = action.automatic ? "100% (automático)" : `${Math.max(0, Math.min(100, (Number(action.skillValue) || 0) + (Number(action.bonus) || 0)))}%`;
    return `<div class="attack-modifier-row ${index === 0 ? "is-first" : ""}" data-attack-mod-row="${index}">
      <div class="attack-modifier-title"><strong>${index + 1}º ataque</strong><span>Acerto: ${chance} • ${escapeHtml(describeAttackRollModifier(mod))}</span></div>
      <div class="attack-modifier-inputs">
        <label>Vantagens <input type="number" min="0" max="20" data-attack-mod-field="advantageCount" data-attack-mod-index="${index}" data-action-id="${escapeHtml(action.id)}" value="${mod.advantageCount}"/></label>
        <label>Desvantagens <input type="number" min="0" max="20" data-attack-mod-field="disadvantageCount" data-attack-mod-index="${index}" data-action-id="${escapeHtml(action.id)}" value="${mod.disadvantageCount}"/></label>
      </div>
    </div>`;
  }).join("");
  return `<div class="combat-attack-modifiers"><div class="combat-attack-modifiers-head">MODIFICADORES POR ATAQUE</div>${rows}</div>`;
}

function renderManualAttackModifierSummary(action: CombatActionEntry): string {
  const total = Math.max(1, Math.floor(Number(action.attacks) || 1));
  if (total <= 1) return "";
  const rows = Array.from({ length: total }, (_, index) => {
    const mod = getAttackModifier(action, index);
    const chance = action.automatic ? "100% (automático)" : `${Math.max(0, Math.min(100, (Number(action.skillValue) || 0) + (Number(action.bonus) || 0)))}%`;
    return `<div class="attack-modifier-row ${index === 0 ? "is-first" : ""}"><div class="attack-modifier-title"><strong>${index + 1}º ataque</strong><span>Acerto: ${chance} • ${escapeHtml(describeAttackRollModifier(mod))}</span></div></div>`;
  }).join("");
  return `<div class="combat-attack-modifiers"><div class="combat-attack-modifiers-head">MODIFICADORES POR ATAQUE</div>${rows}</div>`;
}

function renderTabCombate(): string {
  const stats = calculateDerivedStats(character);

  // Durante o combate, qualquer participante com ficha pode ser alvo,
  // incluindo NPCs e criaturas do bestiário para ataques de jogadores.
  const eligibleTargets = sceneTokens
    .filter((token) => token.inBattle && token.hasSheet);
  const targetOptions = eligibleTargets
    .map((token) => `<option value="${token.id}">${escapeHtml(token.name)}</option>`)
    .join("");
  const weaponCrafts = character.crafts.filter((c) => c.type === "Arma" || !!c.attackSourceKey);
  const weaponOptions = weaponCrafts
    .map((c) => `<option value="${c.id}">${escapeHtml(c.name || "Ataque")} (${c.attackMode === "automatic" ? "100% automático" : `${getCraftTotal(c, character)}%`})</option>`)
    .join("");
  const incarnateOptions = (character.incarnateAttacks || [])
    .map((attack) => `<option value="inc:${attack.id}">${escapeHtml(attack.name || "Ataque elemental sem nome")} — ${escapeHtml(character.incarnateAxis || "Elemento não definido")}</option>`)
    .join("");
  const firstWeapon = weaponCrafts[0];
  const firstWeaponItem = firstWeapon ? character.items.find((item) => item.itemType === "Arma" && item.name.trim().toLowerCase() === firstWeapon.name.trim().toLowerCase()) : undefined;
  const firstIncarnateAttack = !firstWeapon ? character.incarnateAttacks?.[0] : undefined;
  const initialAttackSkill = firstWeapon
    ? getCraftTotal(firstWeapon, character)
    : firstIncarnateAttack
      ? getIncarnateAttackSkillValue()
      : 50;
  const firstIncarnateStats = firstIncarnateAttack ? getIncarnateAttackStats(firstIncarnateAttack) : undefined;
  const firstIncarnateBde = firstIncarnateAttack ? getIncarnateBde(character.elementalEnergyMax) : "";
  const firstDamageFormula = firstWeapon
    ? getCraftDamageFormula(firstWeapon, firstWeaponItem?.damage)
    : firstIncarnateStats && firstIncarnateStats.damage !== "Sem dano definido" && !firstIncarnateBde.includes("não definida") && firstIncarnateBde !== "Sem faixa definida"
      ? `${firstIncarnateStats.damage}${firstIncarnateBde === "0" ? "" : firstIncarnateBde}`
      : "";

  const actionCards = (character.combatActions || []).map(action => `
    <article class="list-card combat-action-card">
      <div class="panel-header"><strong>${escapeHtml(action.name || "Ação sem nome")}</strong>${action.automatic ? '<span class="combat-auto-label">ACERTO AUTOMÁTICO</span>' : ""}<div class="combat-action-card-tools"><button type="button" class="btn-icon" data-toggle-combat-action-details="${escapeHtml(action.id)}">Detalhes</button><button type="button" class="btn-danger-mini" data-delete-combat-action="${escapeHtml(action.id)}">Excluir</button></div></div>
      <div class="combat-action-details" ${character.combatActionsCollapsed ? "hidden" : ""}>
      <div class="grid-3">
        <label class="field-group"><span>NOME</span><input data-combat-action-field="name" data-action-id="${escapeHtml(action.id)}" value="${escapeHtml(action.name)}" placeholder="Golpe / magia"/></label>
        <label class="field-group"><span>TIPO</span><select data-combat-action-field="kind" data-action-id="${escapeHtml(action.id)}"><option value="Ataque" ${action.kind==="Ataque"?"selected":""}>Ataque</option><option value="Magia" ${action.kind==="Magia"?"selected":""}>Magia</option></select></label>
        <label class="field-group"><span>PERÍCIA (%)</span><input type="number" min="0" max="100" data-combat-action-field="skillValue" data-action-id="${escapeHtml(action.id)}" value="${action.skillValue}"/></label>
      </div>
      <div class="grid-3">
        <label class="field-group"><span>BÔNUS</span><input type="number" data-combat-action-field="bonus" data-action-id="${escapeHtml(action.id)}" value="${action.bonus}"/></label>
        <label class="field-group"><span>QUANTIDADE DE ATAQUES</span><input type="number" min="1" max="20" data-combat-action-field="attacks" data-action-id="${escapeHtml(action.id)}" value="${action.attacks}"/></label>
        <label class="field-group"><span>ROLAGEM PADRÃO</span><select data-combat-action-field="rollMode" data-action-id="${escapeHtml(action.id)}"><option value="normal" ${action.rollMode==="normal"?"selected":""}>Normal</option><option value="advantage" ${action.rollMode==="advantage"?"selected":""}>Vantagem</option><option value="disadvantage" ${action.rollMode==="disadvantage"?"selected":""}>Desvantagem</option></select></label>
        <label class="field-group"><span>VANTAGENS</span><input type="number" min="0" max="20" data-combat-action-field="advantageCount" data-action-id="${escapeHtml(action.id)}" value="${action.advantageCount ?? (action.rollMode==="advantage"?1:0)}"/></label>
        <label class="field-group"><span>DESVANTAGENS</span><input type="number" min="0" max="20" data-combat-action-field="disadvantageCount" data-action-id="${escapeHtml(action.id)}" value="${action.disadvantageCount ?? (action.rollMode==="disadvantage"?1:0)}"/></label>
      </div>
      ${renderCombatAttackModifierRows(action)}
      <div class="grid-2">
        <label class="field-group"><span>DANO (FÓRMULA)</span><input data-combat-action-field="damageFormula" data-action-id="${escapeHtml(action.id)}" value="${escapeHtml(action.damageFormula)}" placeholder="1d8+BD"/></label>
        <label class="field-group"><span>BÔNUS FIXO DE DANO</span><input type="number" data-combat-action-field="damageBonus" data-action-id="${escapeHtml(action.id)}" value="${action.damageBonus || 0}"/></label>
        <label class="field-group"><span>ALCANCE (METROS)</span><input type="number" min="0" step="0.5" data-combat-action-field="rangeMeters" data-action-id="${escapeHtml(action.id)}" value="${action.rangeMeters}"/></label>
      </div>
      <div class="grid-2">
        <label class="field-group"><span>TIPO DE DANO</span><input data-combat-action-field="damageType" data-action-id="${escapeHtml(action.id)}" value="${escapeHtml(action.damageType)}" placeholder="Corte, fogo, frio..."/></label>
        <label class="field-group"><span>EFEITO / DESCRIÇÃO</span><input data-combat-action-field="description" data-action-id="${escapeHtml(action.id)}" value="${escapeHtml(action.description)}" placeholder="Efeitos adicionais"/></label>
      </div>
      <div class="grid-4">
        <label class="field-group"><span>EMPUNHADURA</span><select data-combat-action-field="grip" data-action-id="${escapeHtml(action.id)}"><option value="" ${!action.grip ? "selected" : ""}>Livre</option><option value="Uma Mão" ${action.grip === "Uma Mão" ? "selected" : ""}>Uma Mão</option><option value="Duas Mãos" ${action.grip === "Duas Mãos" ? "selected" : ""}>Duas Mãos</option></select></label>
        <label class="field-group"><span>MUNIÇÃO MÁX. (0 = SEM RECARGA)</span><input type="number" min="0" max="99" data-combat-action-field="ammoMax" data-action-id="${escapeHtml(action.id)}" value="${action.ammoMax ?? 0}"/></label>
        <label class="field-group"><span>MUNIÇÃO ATUAL</span><input type="number" min="0" max="99" data-combat-action-field="ammoCurrent" data-action-id="${escapeHtml(action.id)}" value="${action.ammoCurrent ?? action.ammoMax ?? 0}"/></label>
        <label class="field-group"><span>CUSTO DA RECARGA</span><input data-combat-action-field="reloadCost" data-action-id="${escapeHtml(action.id)}" value="${escapeHtml(action.reloadCost || "")}" placeholder="1 Ação Rápida"/></label>
      </div>
      </div>
    </article>`).join("");

  const scarsHtml = character.scars
    .map(
      (sc) => `
      <div class="list-card">
        <div class="grid-3">
          <div class="field-group">
            <label>CICATRIZ / MUTILAÇÃO</label>
            <input type="text" data-scar-field="title" data-scar-id="${sc.id}" value="${escapeHtml(sc.title)}" placeholder="Ex: Corte Profundo no Rosto" />
          </div>
          <div class="field-group">
            <label>REGIÃO ATINGIDA</label>
            <input type="text" data-scar-field="location" data-scar-id="${sc.id}" value="${escapeHtml(sc.location)}" placeholder="Ex: Braço Esquerdo / Torso" />
          </div>
          <div class="field-group">
            <label>EFEITO MECÂNICO</label>
            <div style="display:flex; gap:6px;">
              <input type="text" data-scar-field="effect" data-scar-id="${sc.id}" value="${escapeHtml(sc.effect)}" placeholder="Ex: -5 testes físicos" />
              <button type="button" class="btn-danger-mini" data-del-scar="${sc.id}">✕</button>
            </div>
          </div>
        </div>
      </div>
    `
    )
    .join("");

  return `
    <div class="grid-2">
      <section class="panel-card">
        <div class="panel-header">
          <div>
            <h2 class="section-title">ROLAGEM DE ATAQUE (MANUAL v0.9)</h2>
            <p class="section-sub">Chance Final = Perícia de Ataque − Defesa Total do alvo. Acerto Ótimo ignora RD.</p>
          </div>
        </div>

        <div class="grid-2" style="margin-bottom: 10px;">
          <div class="field-group">
            <label>ARMA / PERÍCIA TREINADA</label>
            <select id="atk-weapon-select">
              <option value="50">Selecionar arma cadastrada...</option>
              ${weaponOptions ? `<optgroup label="Armas cadastradas">${weaponOptions}</optgroup>` : ""}
              ${incarnateOptions ? `<optgroup label="Ataques de Meio-Encarnado">${incarnateOptions}</optgroup>` : ""}
              ${(character.combatActions || []).length ? `<optgroup label="Ataques e magias salvos">${character.combatActions!.map(action => `<option value="act:${escapeHtml(action.id)}">${escapeHtml(action.name || action.kind)} — ${action.kind}</option>`).join("")}</optgroup>` : ""}
            </select>
          </div>
          <div class="field-group">
            <label>PERÍCIA DE ATAQUE (%)</label>
            <input id="atk-skill-val" type="number" value="${initialAttackSkill}" />
          </div>
        </div>

        <div class="grid-3" style="margin-bottom:10px;">
          <div class="field-group"><label>VANTAGENS</label><input id="atk-advantage-count" type="number" min="0" max="20" value="0"/></div>
          <div class="field-group"><label>DESVANTAGENS</label><input id="atk-disadvantage-count" type="number" min="0" max="20" value="0"/></div>
          <div class="field-group"><label>BÔNUS DE DANO</label><input id="atk-damage-bonus" type="number" value="0"/></div>
        </div>
        <div id="atk-attack-modifiers" class="attack-modifiers-list"></div>
        <div class="field-group" style="margin-bottom: 10px;">
          <label>ALVO DO TESTE DE ATAQUE (OPCIONAL)</label>
          <select id="atk-target-token"><option value="">Sem alvo selecionado</option>${targetOptions}</select>
          <p class="section-sub">A Defesa Total deste alvo será usada no teste de ataque.</p>
        </div>
        <div class="field-group" style="margin-bottom: 10px;">
          <label>ALVOS QUE RECEBERÃO O DANO</label>
          <select id="atk-damage-targets" multiple size="4" style="min-height:100px;">${targetOptions}</select>
          <p class="section-sub">Selecione um ou vários inimigos. O mesmo dano rolado será aplicado a cada alvo, descontando a RD individual.</p>
        </div>
        <div class="grid-2" style="margin-bottom: 12px;">
          <div class="field-group"><label>DEFESA TOTAL DO ALVO</label><input id="atk-target-def" type="number" value="10" /></div>
          <div class="field-group"><label>MODIFICADOR SITUACIONAL</label><input id="atk-mod" type="number" value="0" /></div>
        </div>
        <div class="field-group" style="margin-bottom: 10px;">
          <label>DANO DA ARMA (FÓRMULA)</label>
          <input id="atk-damage-formula" type="text" value="${escapeHtml(firstDamageFormula)}" placeholder="Ex: 1d8 BD" />
        </div>
        <div class="grid-2">
          <button id="btn-roll-attack" type="button" class="btn btn-crimson" style="width:100%;justify-content:center;">⚔ Rolar Ataque / Aplicar Acerto</button>
          <button id="btn-roll-attack-damage" type="button" class="btn btn-amber" style="width:100%;justify-content:center;" disabled>🎲 Rolar Dano / Aplicar ao Alvo</button>
        </div>
      </section>

      <section class="panel-card">
        <div class="panel-header">
          <div>
            <h2 class="section-title">ARMADURA, ESCUDO &amp; PROTEÇÃO</h2>
            <p class="section-sub">Defesa Total atual: ${stats.defesaTotal} • RD total: ${stats.rdTotal} • Limiar de Morte: ${stats.deathThreshold} PV${stats.equipped.armorDef || stats.equipped.shieldDef || stats.equipped.armorRD ? `<br>Itens equipados aplicam automaticamente: +${stats.equipped.armorDef} armadura, +${stats.equipped.shieldDef} escudo, RD ${stats.equipped.armorRD}. Os campos abaixo são ajustes manuais extras.` : ""}</p>
          </div>
        </div>

        <div class="grid-3" style="margin-bottom: 10px;">
          <div class="field-group">
            <label>DEFESA ARMADURA</label>
            <input id="c-armor-def" type="number" value="${character.armorDef}" />
          </div>
          <div class="field-group">
            <label>DEFESA ESCUDO</label>
            <input id="c-shield-def" type="number" value="${character.shieldDef}" />
          </div>
          <div class="field-group">
            <label>REDUÇÃO DE DANO (RD)</label>
            <input id="c-armor-rd" type="number" value="${character.armorRD}" />
          </div>
        </div>

        <div class="grid-3">
          <div class="field-group">
            <label>PENALIDADE INICIATIVA</label>
            <input id="c-armor-init" type="number" value="${character.armorInitPenalty}" />
          </div>
          <div class="field-group">
            <label>PENALIDADE MOVIMENTO (m)</label>
            <input id="c-armor-move" type="number" step="0.5" value="${character.armorMovePenalty}" />
          </div>
          <div class="field-group">
            <label>ATAQUES POR TURNO</label>
            <input id="c-attacks-turn" type="number" min="1" value="${character.attacksPerTurn}" />
          </div>
        </div>
      </section>
    </div>

    ${canUseManualCatalog() ? renderCombatActionCatalogBox() : ""}
    <section class="panel-card">
      <div class="panel-header"><div><h2 class="section-title">ATAQUES &amp; MAGIAS CADASTRADOS</h2><p class="section-sub">Defina perícia, bônus, número de ataques, vantagem/desvantagem, dano e alcance. As configurações ficam salvas nesta ficha.</p></div>${actionCards ? `<button id="btn-add-combat-action" type="button" class="btn btn-amber">+ Novo ataque / magia</button>` : ""}</div>
      ${actionCards
        ? `<div class="combat-actions-toolbar"><label><input type="checkbox" id="combat-actions-collapse-all" ${character.combatActionsCollapsed ? "checked" : ""}/> Ocultar detalhes dos ataques</label></div><div class="derived-list">${actionCards}</div>`
        : renderEmptyState({
            icon: "⚔",
            title: "Nenhum ataque ou magia cadastrado",
            description: "Cadastre golpes, armas ou magias para rolar acertos e dano direto desta ficha.",
            action: { label: "+ Novo ataque / magia", id: "btn-add-combat-action" }
          })}
    </section>

    <section class="panel-card">
      <div class="panel-header">
        <div>
          <h2 class="section-title">CICATRIZES PERMANENTES &amp; CONDIÇÕES</h2>
          <p class="section-sub">Gatilho de Cicatriz: sofrer dano único ≥ <strong>${stats.scarTrigger} PV</strong> (2/3 da Vida Máxima).</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button id="btn-roll-dismember" type="button" class="btn btn-dark">🎲 Tabela Desmembramento (1d6)</button>
          ${scarsHtml ? `<button id="btn-add-scar" type="button" class="btn btn-amber">+ Registrar Cicatriz</button>` : ""}
        </div>
      </div>

      ${renderSheetConditionsPanel()}

      ${scarsHtml
        ? `<div class="item-list">${scarsHtml}</div>`
        : renderEmptyState({
            icon: "🩹",
            title: "Nenhuma cicatriz permanente",
            description: "Cicatrizes e mutilações registradas aqui ficam visíveis na ficha e nos resumos da mesa.",
            action: { label: "+ Registrar Cicatriz", id: "btn-add-scar" }
          })}

      <div class="section-sub" style="margin:8px 0 12px">
        <strong>GATILHO DE CICATRIZ:</strong> dano único após RD igual ou superior a ${stats.scarTrigger} PV.
        O sistema registra o gatilho automaticamente; a definição de Ferimento ou Desmembramento continua sob decisão do Mestre conforme o Manual v0.9.
      </div>
      ${playerRole === "GM" ? `<div class="media-add-grid"><label class="field-group"><span>PERSONAGEM</span><select id="scar-failed-token">${sceneTokens.filter(t=>t.sheet).map(t=>'<option value="'+escapeHtml(t.id)+'"'+(t.id===activeTokenId?' selected':'')+'>'+escapeHtml(t.name)+'</option>').join("")}</select></label><button id="btn-scar-failed-test" class="btn btn-amber" type="button">Registrar falha que gera Cicatriz</button></div>` : ""}
    </section>
  `;
}

function rollWeaponDamage(expression: string, source: CicatrizesCharacter): { total: number; rolls: number[]; formula: string } | null {
  const bd = calculateDerivedStats(source).bonusDano;
  let formula = expression.replace(/\bBD\b/gi, bd).replace(/\s+/g, "");
  // O BD pode ser negativo e conter dados (ex.: -1d4). Normaliza sinais combinados.
  formula = formula.replace(/\+\-/g, "-").replace(/\-\-/g, "+").replace(/\+\+/g, "+").replace(/\-\+/g, "-");
  const terms = formula.match(/[+-]?[^+-]+/g);
  if (!terms || terms.join("") !== formula || terms.some((term) => !/^[+-]?(?:\d+d(?:2|4|6|8|10|12|20|100)|\d+)$/.test(term))) return null;
  let total = 0;
  const rolls: number[] = [];
  for (const raw of terms) {
    const sign = raw.startsWith("-") ? -1 : 1;
    const term = raw.replace(/^[+-]/, "");
    const dice = term.match(/^(\d+)d(2|4|6|8|10|12|20|100)$/);
    if (dice) {
      const count = Math.min(50, Math.max(1, parseInt(dice[1], 10)));
      const sides = parseInt(dice[2], 10);
      for (let i = 0; i < count; i++) {
        const roll = Math.floor(Math.random() * sides) + 1;
        rolls.push(roll);
        total += sign * roll;
      }
    } else total += sign * parseInt(term, 10);
  }
  return { total, rolls, formula };
}

function bindTabCombateEvents() {
  document.getElementById("btn-sheet-add-condition")?.addEventListener("click", () => { if (activeTokenId) void addCombatCondition(activeTokenId); });
  document.querySelectorAll<HTMLButtonElement>("[data-remove-condition]").forEach(button => button.addEventListener("click", () => { const [tokenId, conditionId] = (button.dataset.removeCondition || "").split(":"); if (tokenId && conditionId) void removeCombatCondition(tokenId, conditionId); }));
  const wSelect = document.getElementById("atk-weapon-select") as HTMLSelectElement | null;
  const skillInp = document.getElementById("atk-skill-val") as HTMLInputElement | null;
  const targetSelect = document.getElementById("atk-target-token") as HTMLSelectElement | null;
  const targetDefInput = document.getElementById("atk-target-def") as HTMLInputElement | null;
  const damageFormulaInput = document.getElementById("atk-damage-formula") as HTMLInputElement | null;
  const damageButton = document.getElementById("btn-roll-attack-damage") as HTMLButtonElement | null;
  let lastAttackOutcome: RollLogEntry["outcome"] | undefined;
  let lastAttackTargetId = "";

  const syncWeapon = () => {
    const selected = wSelect?.value || "";
    const advantageInput = document.getElementById("atk-advantage-count") as HTMLInputElement | null;
    const disadvantageInput = document.getElementById("atk-disadvantage-count") as HTMLInputElement | null;
    const damageBonusInput = document.getElementById("atk-damage-bonus") as HTMLInputElement | null;
    if (selected.startsWith("act:")) {
      const action = (character.combatActions || []).find(entry => entry.id === selected.slice(4));
      if (!action) return;
      if (skillInp) skillInp.value = String(action.skillValue);
      const baseMod = getAttackModifier(action, 0);
      if (advantageInput) advantageInput.value = String(baseMod.advantageCount);
      if (disadvantageInput) disadvantageInput.value = String(baseMod.disadvantageCount);
      if (damageBonusInput) damageBonusInput.value = String(action.damageBonus || 0);
      if (damageFormulaInput) damageFormulaInput.value = action.damageFormula;
      const manualMods = document.getElementById("atk-attack-modifiers");
      if (manualMods) manualMods.innerHTML = renderManualAttackModifierSummary(action);
      return;
    }
    if (advantageInput) advantageInput.value = "0";
    if (disadvantageInput) disadvantageInput.value = "0";
    if (damageBonusInput) damageBonusInput.value = "0";
    const manualModsClear = document.getElementById("atk-attack-modifiers");
    if (manualModsClear) manualModsClear.innerHTML = "";
    if (selected.startsWith("inc:")) {
      const attack = character.incarnateAttacks.find((entry) => entry.id === selected.slice(4));
      if (!attack) return;
      if (skillInp) skillInp.value = String(getIncarnateAttackSkillValue());
      const stats = getIncarnateAttackStats(attack);
      const bde = getIncarnateBde(character.elementalEnergyMax);
      const validBde = !bde.includes("não definida") && bde !== "Sem faixa definida" ? bde : "";
      if (damageFormulaInput) damageFormulaInput.value = stats.damage === "Sem dano definido" ? "" : `${stats.damage}${validBde}`;
      return;
    }
    const craft = character.crafts.find((entry) => entry.id === selected);
    if (!craft) return;
    if (skillInp) skillInp.value = craft.attackMode === "automatic" ? "100" : String(getCraftTotal(craft, character));
    const item = character.items.find((entry) => entry.itemType === "Arma" && entry.name.trim().toLowerCase() === craft.name.trim().toLowerCase());
    if (damageFormulaInput) damageFormulaInput.value = getCraftDamageFormula(craft, item?.damage);
  };
  wSelect?.addEventListener("change", syncWeapon);

  targetSelect?.addEventListener("change", () => {
    const target = sceneTokens.find((entry) => entry.id === targetSelect.value);
    if (!target?.sheet) return;
    if (targetDefInput) targetDefInput.value = String(calculateDerivedStats(hydrateCharacter(target.sheet)).defesaTotal);
  });

  document.getElementById("btn-roll-attack")?.addEventListener("click", async () => {
    const selectedValue = wSelect?.value || "";
    const savedAction = selectedValue.startsWith("act:") ? (character.combatActions || []).find(entry => entry.id === selectedValue.slice(4)) : undefined;
    const selectedCraft = character.crafts.find((entry) => entry.id === selectedValue);
    const automaticHit = selectedCraft?.attackMode === "automatic";
    const atkSkill = parseInt(skillInp?.value || "50", 10);
    let targetDef = parseInt(targetDefInput?.value || "0", 10);
    const mod = parseInt((document.getElementById("atk-mod") as HTMLInputElement)?.value || "0", 10);
    lastAttackTargetId = targetSelect?.value || "";
    let shieldUsedNote = "";
    // Reação de escudo: pergunta ANTES de rolar o ataque quando o alvo tem escudo equipado.
    const targetToken = lastAttackTargetId ? sceneTokens.find(entry => entry.id === lastAttackTargetId) : undefined;
    const targetSheetForShield = targetToken?.sheet ? hydrateCharacter(targetToken.sheet) : undefined;
    const targetShield = targetSheetForShield ? getEquippedShield(targetSheetForShield) : null;
    if (targetShield) {
      const useShield = await askShieldReaction(targetSheetForShield?.name || targetToken?.name || "Alvo", targetShield);
      if (useShield) {
        targetDef += targetShield.defBonus;
        if (targetDefInput) targetDefInput.value = String(targetDef);
        shieldUsedNote = ` • 🛡 Reação de ${targetShield.name} usada (+${targetShield.defBonus} Defesa)`;
      } else {
        shieldUsedNote = ` • Reação de ${targetShield.name} não usada`;
      }
    }
    const chanceFinal = automaticHit ? 100 : atkSkill + (savedAction?.bonus || 0) - targetDef + mod;
    const advantageCount = Math.max(0, Math.min(20, Number((document.getElementById("atk-advantage-count") as HTMLInputElement | null)?.value) || 0));
    const disadvantageCount = Math.max(0, Math.min(20, Number((document.getElementById("atk-disadvantage-count") as HTMLInputElement | null)?.value) || 0));
    const netRolls = Math.max(-20, Math.min(20, advantageCount - disadvantageCount));
    const dice = automaticHit ? [] : Array.from({length: Math.max(1, Math.abs(netRolls) + 1)}, () => Math.floor(Math.random() * 100) + 1);
    const roll = automaticHit ? 0 : netRolls > 0 ? Math.min(...dice) : netRolls < 0 ? Math.max(...dice) : dice[0];
    let outcome: RollLogEntry["outcome"] = automaticHit ? "SUCESSO" : "FALHA";
    if (!automaticHit) {
      if (roll <= 5) outcome = "CRÍTICO";
      else if (roll >= 95) outcome = "ERRO CRÍTICO";
      else if (chanceFinal > 0 && roll <= Math.floor(chanceFinal / 2)) outcome = "ÓTIMO";
      else if (chanceFinal > 0 && roll <= chanceFinal) outcome = "SUCESSO";
    }
    lastAttackOutcome = outcome;
    if (damageButton) damageButton.disabled = !["CRÍTICO", "ÓTIMO", "SUCESSO"].includes(outcome);
    triggerRoll({
      label: automaticHit ? "Ataque em área (acerto automático 100%)" : `Ataque (Chance ${chanceFinal}%)`,
      formula: automaticHit
        ? `Acerto automático (100%)${lastAttackTargetId ? " • Alvo: " + (sceneTokens.find((entry) => entry.id === lastAttackTargetId)?.name || "Token") : ""}${shieldUsedNote}`
        : `${dice.length}d100 [${dice.join(", ")}] ${netRolls > 0 ? "com vantagem" : netRolls < 0 ? "com desvantagem" : "normal"} vs ${chanceFinal}%${lastAttackTargetId ? " • Alvo: " + (sceneTokens.find((entry) => entry.id === lastAttackTargetId)?.name || "Token") : ""}${shieldUsedNote}`,
      rolls: dice, total: automaticHit ? 100 : roll, target: chanceFinal, outcome
    });
  });

  damageButton?.addEventListener("click", async () => {
    if (!lastAttackOutcome || !["CRÍTICO", "ÓTIMO", "SUCESSO"].includes(lastAttackOutcome)) return;
    let formula = damageFormulaInput?.value.trim() || "";
    const damageBonus = Number((document.getElementById("atk-damage-bonus") as HTMLInputElement | null)?.value) || 0;
    if (damageBonus) formula += `${damageBonus > 0 ? "+" : ""}${damageBonus}`;
    const rolledDamage = rollWeaponDamage(formula, character);
    if (!rolledDamage) {
      showSimpleToast("Fórmula inválida", "Use uma fórmula como 1d8 BD, 1d6+2 ou 2d6.");
      return;
    }

    const multiTargetSelect = document.getElementById("atk-damage-targets") as HTMLSelectElement | null;
    const selectedIds = multiTargetSelect
      ? Array.from(multiTargetSelect.selectedOptions).map((option) => option.value)
      : [];
    const targetIds = [...new Set(selectedIds.length ? selectedIds : (lastAttackTargetId ? [lastAttackTargetId] : []))];
    const results: string[] = [];
    const scarNotifications: Array<{name:string;player:string;damage:number;hpMax:number;reason:string}> = [];

    if (targetIds.length && obrReady) {
      const targetItems = await OBR.scene.items.getItems(targetIds);
      const updates = new Map<string, CicatrizesCharacter>();
      for (const targetItem of targetItems) {
        const raw = targetItem.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
        if (!raw) {
          results.push(`${targetItem.name || "Alvo"}: ficha não encontrada`);
          continue;
        }
        const targetSheet = hydrateCharacter(raw);
        const rd = lastAttackOutcome === "ÓTIMO" ? 0 : Math.max(0, calculateDerivedStats(targetSheet).rdTotal || 0);
        const appliedDamage = Math.max(0, rolledDamage.total - rd);
        const scar = evaluateAndMarkScarTrigger(targetItem, targetSheet, appliedDamage);
        if (scar) scarNotifications.push({ name: targetSheet.name || targetItem.name || "Personagem", player: targetSheet.player || "Jogador", damage: appliedDamage, hpMax: scar.hpMax, reason: scar.reason });
        targetSheet.hpCurrent -= appliedDamage;
        updates.set(targetItem.id, targetSheet);
        results.push(`${targetSheet.name || targetItem.name || "Alvo"}: ${appliedDamage} dano (RD ${rd})`);
      }
      if (updates.size) {
        await OBR.scene.items.updateItems([...updates.keys()], (drafts) => {
          for (const draft of drafts) {
            const updated = updates.get(draft.id);
            if (updated) { draft.metadata[TOKEN_META_KEY] = JSON.parse(JSON.stringify(updated)); const source = targetItems.find(item => item.id === draft.id); if (source?.metadata[TOKEN_SCAR_STATE_KEY]) draft.metadata[TOKEN_SCAR_STATE_KEY] = source.metadata[TOKEN_SCAR_STATE_KEY]; }
          }
        });
        await syncAllHpBars();
        await refreshSceneTokens();
        broadcastHpBarRefresh();
        for (const id of updates.keys()) await syncAutomaticLifeConditions(id);
        for (const scar of scarNotifications) void notifyScarTrigger(scar.name, scar.player, scar.damage, scar.hpMax, scar.reason);
      }
    }

    const scarMessage = scarNotifications.length
      ? ` | ⚠ GATILHO DE CICATRIZ: ${scarNotifications.map(s => `${s.name} sofreu ${s.damage} PV (limiar ${Math.ceil(s.hpMax * 2 / 3)} PV) — o Mestre conduz Ferimento/Desmembramento`).join("; ")}`
      : "";
    triggerRoll({
      label: `Dano de ataque${results.length ? ` • ${results.length} alvo(s)` : ""}${scarNotifications.length ? " ⚠ CICATRIZ" : ""}`,
      formula: `${rolledDamage.formula} = ${rolledDamage.total}${results.length ? ` | ${results.join("; ")}` : ""}${scarMessage}`,
      rolls: rolledDamage.rolls, total: rolledDamage.total
    });
    if (scarNotifications.length) showSimpleToast("Gatilho de Cicatriz", `${scarNotifications.map(s => s.name).join(", ")} sofreu dano suficiente para gerar cicatriz. O Mestre deve conduzir o restante.`);
    if (damageButton) damageButton.disabled = true;
  });

  const bindCNum = (id: string, key: "armorDef" | "shieldDef" | "armorRD" | "armorInitPenalty" | "armorMovePenalty" | "attacksPerTurn") => {
    const el = document.getElementById(id) as HTMLInputElement | null;
    el?.addEventListener("input", () => {
      character[key] = parseFloat(el.value) || 0;
      updateKPIs();
      scheduleSave();
    });
  };
  bindCNum("c-armor-def", "armorDef");
  bindCNum("c-shield-def", "shieldDef");
  bindCNum("c-armor-rd", "armorRD");
  bindCNum("c-armor-init", "armorInitPenalty");
  bindCNum("c-armor-move", "armorMovePenalty");
  bindCNum("c-attacks-turn", "attacksPerTurn");

  if (canUseManualCatalog()) {
    bindCatalogPicker({
      rootId: "combat-catalog-picker",
      searchId: "combat-catalog-search",
      pillAttr: "data-combat-filter",
      cardAttr: "data-combat-card",
      addBtnId: "btn-add-combat-catalog",
      onQueryChange: (value) => { combatCatalogQuery = value; },
      onPillChange: (value) => {
        combatCatalogFilter = value || "Todas";
        selectedCombatCatalogId = "";
      },
      onSelect: (id) => { selectedCombatCatalogId = id; },
      onAdd: () => {
        if (!canUseManualCatalog()) {
          showSimpleToast("Acesso restrito", "Somente o Mestre pode adicionar ataques e magias do catálogo do manual.");
          return;
        }
        const selected = getCombatCatalogEntries().find(entry => entry.id === selectedCombatCatalogId);
        if (!selected) return;
        character.combatActions ||= [];
        if (character.combatActions.some(action => action.kind === selected.kind && action.name.trim().toLocaleLowerCase("pt-BR") === selected.name.trim().toLocaleLowerCase("pt-BR"))) {
          showSimpleToast("Registro já cadastrado", selected.name + " já está nesta ficha.");
          return;
        }
        character.combatActions.push({
          id: "act_catalog_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
          name: selected.name,
          kind: selected.kind,
          skillValue: getCombatCatalogSkillValue(selected),
          bonus: 0,
          attacks: 1,
          rollMode: "normal",
          advantageCount: 0,
          disadvantageCount: 0,
          damageFormula: selected.damageFormula,
          rangeMeters: selected.rangeMeters,
          damageType: selected.damageType,
          description: selected.description,
          automatic: selected.automatic === true
        });
        renderTabContent();
        scheduleSave();
        showSimpleToast("Adicionado à ficha", selected.name + " foi cadastrado. Confira perícia e alcance antes de usar.");
      }
    });
  }

  document.getElementById("btn-add-combat-action")?.addEventListener("click", () => {
    character.combatActions ||= [];
    character.combatActions.push({ id: `act_${Date.now()}`, name: "", kind: "Ataque", skillValue: 50, bonus: 0, attacks: 1, rollMode: "normal", advantageCount: 0, disadvantageCount: 0, damageBonus: 0, damageFormula: "1d6", rangeMeters: 1.5, damageType: "", description: "" });
    renderTabContent(); scheduleSave();
  });
  document.querySelectorAll<HTMLElement>("[data-combat-action-field]").forEach(element => {
    const handler = () => {
      const input = element as HTMLInputElement | HTMLSelectElement;
      const action = (character.combatActions || []).find(entry => entry.id === input.dataset.actionId);
      if (!action) return;
      const field = input.dataset.combatActionField as keyof CombatActionEntry;
      if (field === "skillValue") action.skillValue = Math.max(0, Math.min(100, Number(input.value) || 0));
      else if (field === "bonus") action.bonus = Number(input.value) || 0;
      else if (field === "attacks") action.attacks = Math.max(1, Math.min(20, Math.floor(Number(input.value) || 1)));
      else if (field === "rangeMeters") action.rangeMeters = Math.max(0, Number(input.value) || 0);
      else if (field === "advantageCount") action.advantageCount = Math.max(0, Math.min(20, Math.floor(Number(input.value) || 0)));
      else if (field === "disadvantageCount") action.disadvantageCount = Math.max(0, Math.min(20, Math.floor(Number(input.value) || 0)));
      else if (field === "damageBonus") action.damageBonus = Number(input.value) || 0;
      else if (field === "kind") action.kind = input.value === "Magia" ? "Magia" : "Ataque";
      else if (field === "rollMode") { action.rollMode = input.value === "advantage" || input.value === "disadvantage" ? input.value : "normal"; action.advantageCount = action.rollMode === "advantage" ? 1 : 0; action.disadvantageCount = action.rollMode === "disadvantage" ? 1 : 0; }
      else if (field === "grip") action.grip = input.value === "Duas Mãos" ? "Duas Mãos" : input.value === "Uma Mão" ? "Uma Mão" : undefined;
      else if (field === "ammoMax") { const max = Math.max(0, Math.min(99, Math.floor(Number(input.value) || 0))); action.ammoMax = max > 0 ? max : undefined; if (max > 0 && (action.ammoCurrent === undefined || action.ammoCurrent > max)) action.ammoCurrent = max; if (max === 0) action.ammoCurrent = undefined; }
      else if (field === "ammoCurrent") { const cur = Math.max(0, Math.min(99, Math.floor(Number(input.value) || 0))); action.ammoCurrent = action.ammoMax ? Math.min(action.ammoMax, cur) : cur; }
      else if (field === "reloadCost") action.reloadCost = input.value.trim().slice(0, 60) || undefined;
      else if (field === "name" || field === "damageFormula" || field === "damageType" || field === "description") action[field] = input.value;
      const modifierFields = ["skillValue", "bonus", "advantageCount", "disadvantageCount", "rollMode"];
      if (modifierFields.includes(String(field))) {
        const card = element.closest(".combat-action-card");
        if (card) {
          if (field === "advantageCount" || field === "disadvantageCount" || field === "rollMode") {
            const mod0 = getAttackModifier(action, 0);
            for (const modField of ["advantageCount", "disadvantageCount"] as const) {
              const value = modField === "advantageCount" ? mod0.advantageCount : mod0.disadvantageCount;
              const baseInput = card.querySelector<HTMLInputElement>(`[data-combat-action-field="${modField}"][data-action-id="${action.id}"]`);
              if (baseInput) baseInput.value = String(value);
              const rowInput = card.querySelector<HTMLInputElement>(`[data-attack-mod-field="${modField}"][data-action-id="${action.id}"][data-attack-mod-index="0"]`);
              if (rowInput) rowInput.value = String(value);
            }
          }
          card.querySelectorAll<HTMLElement>(".attack-modifier-row").forEach((row, index) => {
            const mod = getAttackModifier(action, index);
            const desc = row.querySelector(".attack-modifier-title span");
            if (desc) desc.textContent = `Acerto: ${action.automatic ? "100% (automático)" : Math.max(0, Math.min(100, (Number(action.skillValue) || 0) + (Number(action.bonus) || 0))) + "%"} • ${describeAttackRollModifier(mod)}`;
          });
        }
      }
      scheduleSave();
    };
    element.addEventListener(element instanceof HTMLSelectElement ? "change" : "input", handler);
  });
  document.querySelectorAll<HTMLInputElement>('[data-combat-action-field="attacks"]').forEach(input => {
    input.addEventListener("change", () => renderTabContent());
  });
  document.querySelectorAll<HTMLInputElement>("[data-attack-mod-field]").forEach(element => {
    const updateRow = () => {
      const action = (character.combatActions || []).find(entry => entry.id === element.dataset.actionId);
      if (!action) return;
      const index = Math.max(0, Math.floor(Number(element.dataset.attackModIndex) || 0));
      const field = element.dataset.attackModField === "advantageCount" ? "advantageCount" : "disadvantageCount";
      setAttackModifier(action, index, field, Number(element.value) || 0);
      if (index === 0) {
        const baseInput = document.querySelector<HTMLInputElement>(`[data-combat-action-field="${field}"][data-action-id="${action.id}"]`);
        if (baseInput) baseInput.value = String(field === "advantageCount" ? (action.advantageCount ?? 0) : (action.disadvantageCount ?? 0));
      }
      const mod = getAttackModifier(action, index);
      const row = element.closest(".attack-modifier-row");
      const desc = row?.querySelector(".attack-modifier-title span");
      if (desc) desc.textContent = `Acerto: ${action.automatic ? "100% (automático)" : Math.max(0, Math.min(100, (Number(action.skillValue) || 0) + (Number(action.bonus) || 0))) + "%"} • ${describeAttackRollModifier(mod)}`;
      scheduleSave();
    };
    element.addEventListener("input", updateRow);
  });
  document.querySelectorAll<HTMLButtonElement>("[data-toggle-combat-action-details]").forEach(button => button.addEventListener("click", () => {
    const details = button.closest(".combat-action-card")?.querySelector(".combat-action-details") as HTMLElement | null;
    if (!details) return;
    details.hidden = !details.hidden;
    button.textContent = details.hidden ? "Detalhes +" : "Detalhes −";
  }));
  document.getElementById("combat-actions-collapse-all")?.addEventListener("change", event => {
    character.combatActionsCollapsed = (event.currentTarget as HTMLInputElement).checked;
    document.querySelectorAll<HTMLElement>(".combat-action-details").forEach(details => { details.hidden = character.combatActionsCollapsed === true; });
    document.querySelectorAll<HTMLButtonElement>("[data-toggle-combat-action-details]").forEach(button => { button.textContent = character.combatActionsCollapsed ? "Detalhes +" : "Detalhes −"; });
    scheduleSave();
  });
  document.querySelectorAll<HTMLButtonElement>("[data-delete-combat-action]").forEach(button => button.addEventListener("click", () => {
    character.combatActions = (character.combatActions || []).filter(entry => entry.id !== button.dataset.deleteCombatAction);
    renderTabContent(); scheduleSave();
  }));

  const condEl = document.getElementById("c-conditions") as HTMLInputElement | null;
  condEl?.addEventListener("input", () => {
    character.conditions = condEl.value;
    scheduleSave();
  });

  document.getElementById("btn-roll-dismember")?.addEventListener("click", () => {
    const d6 = Math.floor(Math.random() * 6) + 1;
    const locs = [
      "1 — Braço esquerdo perdido",
      "2 — Braço direito perdido",
      "3 — Perna esquerda perdida",
      "4 — Perna direita perdida",
      "5 — Olho / Órgão sensorial atingido",
      "6 — Trauma severo no tronco"
    ];
    triggerRoll({
      label: `Desmembramento: ${locs[d6 - 1]}`,
      formula: "1d6",
      rolls: [d6],
      total: d6
    });
  });

  document.getElementById("btn-add-scar")?.addEventListener("click", () => {
    character.scars.push({
      id: `sc_${Date.now()}`,
      title: "",
      location: "",
      effect: ""
    });
    updateKPIs();
    renderTabContent();
    scheduleSave();
    recordAudit("ADD", "Cicatrizes", "Nova cicatriz permanente registrada");
  });

  document.querySelectorAll<HTMLElement>("[data-scar-field]").forEach((el) => {
    el.addEventListener("input", () => {
      const sc = character.scars.find((s) => s.id === el.dataset.scarId);
      if (!sc) return;
      const field = el.dataset.scarField as "title" | "location" | "effect";
      sc[field] = (el as HTMLInputElement).value;
      scheduleSave();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-del-scar]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sc = character.scars.find((s) => s.id === btn.dataset.delScar);
      character.scars = character.scars.filter((s) => s.id !== btn.dataset.delScar);
      updateKPIs();
      renderTabContent();
      scheduleSave();
      recordAudit("REMOVE", "Cicatrizes", `Cicatriz removida: "${sc?.title || "Sem título"}"`);
    });
  });
}

/* ---------------------------------------------------------
   ABA 3: FEITOS & MARCOS (SEPARADOS POR TIPO + CATÁLOGO)
--------------------------------------------------------- */
function renderTabFeitos(): string {
  const marcoKeys = Object.keys(character.marcos) as Array<keyof CicatrizesCharacter["marcos"]>;
  const marcosHtml = marcoKeys
    .map(
      (k) => `
      <div class="field-group">
        <label>${k === "DadosMelhoria" ? "DADOS MELHORIA (DM)" : `MARCO ${k.toUpperCase()}`}</label>
        <input type="number" min="0" data-marco-key="${k}" value="${character.marcos[k]}" />
      </div>
    `
    )
    .join("");

  const activeFeatCategory: "Todas" | FeatCategory = featCategoryFilter === "Todas" || FEAT_CATEGORIES.includes(featCategoryFilter as FeatCategory)
    ? featCategoryFilter
    : "Todas";
  const featCatalogPills: CatalogPickerPill[] = [
    { value: "Todas", label: "Todas", count: FEAT_CATALOG.length },
    ...FEAT_CATEGORIES.map((category) => ({
      value: category,
      label: category,
      count: FEAT_CATALOG.filter((feat) => feat.category === category).length
    }))
  ];
  const featQuery = normalizeCatalogSearch(featCatalogQuery);
  const filteredCatalogFeats = FEAT_CATALOG.filter((feat) => {
    const matchesCategory = activeFeatCategory === "Todas" || feat.category === activeFeatCategory;
    if (!matchesCategory) return false;
    if (!featQuery) return true;
    return normalizeCatalogSearch(feat.name).includes(featQuery)
      || normalizeCatalogSearch(feat.effect).includes(featQuery)
      || normalizeCatalogSearch(feat.prereq).includes(featQuery)
      || normalizeCatalogSearch(feat.category).includes(featQuery);
  });
  const ownedFeatKey = (name: string, category: string) => normalizeCatalogSearch(name) + "|" + normalizeCatalogSearch(category);
  const ownedFeatKeys = new Set(character.feats.map((feat) => ownedFeatKey(feat.name, feat.category)));
  const ownedFeatIds = new Set(character.feats.map((feat) => feat.id));
  const featEntries: CatalogPickerEntry[] = filteredCatalogFeats.map((feat) => ({
    id: feat.id,
    name: feat.name,
    tag: feat.category,
    meta: feat.prereq ? `Pré-requisito: ${feat.prereq}` : "Sem pré-requisito",
    summary: feat.effect,
    details: feat.effect,
    detailTags: [`Categoria: ${feat.category}`, feat.prereq ? `Pré-requisito: ${feat.prereq}` : "Sem pré-requisito"],
    owned: ownedFeatIds.has(feat.id) || ownedFeatKeys.has(ownedFeatKey(feat.name, feat.category))
  }));
  const featPicker = renderCatalogPicker({
    rootId: "feat-catalog-picker",
    icon: "🏅",
    title: "Feitos do livro",
    subtitle: "Pesquise por nome, pré-requisito ou efeito e escolha um feito para adicionar à ficha.",
    searchId: "feat-cat-search",
    query: featCatalogQuery,
    placeholder: "Pesquisar feito por nome, pré-requisito ou efeito...",
    pills: featCatalogPills,
    activePill: activeFeatCategory,
    pillAttr: "data-feat-cat-pill",
    entries: featEntries,
    selectedId: selectedCatalogFeatId,
    emptyMessage: "Nenhum feito encontrado com essa pesquisa ou categoria.",
    totalCount: FEAT_CATALOG.length,
    cardAttr: "data-feat-card",
    addBtnId: "btn-add-catalog-feat",
    addLabel: "+ Adicionar feito à ficha",
    addHint: "O feito entra com nome, categoria, pré-requisito e efeito já preenchidos."
  });
  selectedCatalogFeatId = featPicker.resolvedSelectedId;

  const featsHtml = character.feats
    .map(
      (ft) => `
      <div class="list-card">
        <div class="grid-3">
          <div class="field-group">
            <label>NOME DO FEITO</label>
            <input type="text" data-feat-field="name" data-feat-id="${ft.id}" value="${escapeHtml(ft.name)}" placeholder="Ex: Golpe Pesado" />
          </div>
          <div class="field-group">
            <label>TIPO / CATEGORIA</label>
            <select data-feat-field="category" data-feat-id="${ft.id}">
              ${FEAT_CATEGORIES.map(
                (c) => `<option value="${c}" ${ft.category.toLowerCase() === c.toLowerCase() ? "selected" : ""}>${c}</option>`
              ).join("")}
            </select>
          </div>
          <div class="field-group">
            <label>PRÉ-REQUISITOS</label>
            <div style="display:flex; gap:6px;">
              <input type="text" data-feat-field="prereq" data-feat-id="${ft.id}" value="${escapeHtml(ft.prereq)}" placeholder="Ex: 2 Marcos de Combatente" />
              <button type="button" class="btn-danger-mini" data-del-feat="${ft.id}">✕</button>
            </div>
          </div>
        </div>
        <div class="field-group">
          <label>EFEITO &amp; REGRAS</label>
          <textarea class="resizable-description" rows="4" data-feat-field="effect" data-feat-id="${ft.id}">${escapeHtml(ft.effect)}</textarea>
        </div>
      </div>
    `
    )
    .join("");

  return `
    <section class="panel-card">
      <div class="panel-header">
        <div>
          <h2 class="section-title">MARCOS PERMANENTES &amp; SESSÃO</h2>
          <p class="section-sub">Máx. 3 Marcos temporários por sessão; converta até 2 em permanentes ao final da sessão.</p>
        </div>
        <div class="field-group" style="width:170px;">
          <label>MARCOS TEMP. SESSÃO (0–3)</label>
          <input id="m-temp" type="number" min="0" max="3" value="${character.marcosTemp}" />
        </div>
      </div>

      <div class="grid-4">
        ${marcosHtml}
      </div>

      <div class="session-progress-panel">
        <div class="panel-header session-progress-header">
          <div>
            <h3 class="section-title">SUCESSOS DA SESSÃO</h3>
            <p class="section-sub">Marque manualmente as perícias que tiveram sucesso. As marcações ficam salvas nesta ficha.</p>
          </div>
          <button type="button" id="btn-reset-session-marks" class="btn-danger-mini">Resetar sessão</button>
        </div>
        <div class="session-success-columns">
          <div class="session-success-group">
            <strong>PERÍCIAS</strong>
            <div id="session-success-skills" class="session-success-list">
              ${(character.sessionMarks?.skills || []).map(id => {
                const skill = character.skills.find(entry => entry.id === id);
                return skill ? `<span class="session-success-chip">${escapeHtml(skill.name)}</span>` : "";
              }).join("") || '<span class="session-empty">Nenhuma perícia marcada.</span>'}
            </div>
          </div>
          <div class="session-success-group">
            <strong>PERÍCIAS DE OFÍCIO, ATAQUES &amp; MAGIAS</strong>
            <div id="session-success-crafts" class="session-success-list">
              ${(character.sessionMarks?.crafts || []).map(id => {
                const craft = character.crafts.find(entry => entry.id === id);
                return craft ? `<span class="session-success-chip">${escapeHtml(craft.name || craft.type)}</span>` : "";
              }).join("") || '<span class="session-empty">Nenhum ofício marcado.</span>'}
            </div>
          </div>
        </div>
        <div class="field-group session-craft-notes">
          <label for="session-craft-notes">MARCAS DE OUTRAS PERÍCIAS DE OFÍCIO (MAGIA, ATAQUES, HABILIDADES ETC.)</label>
          <textarea id="session-craft-notes" rows="3" placeholder="Anote sucessos que não aparecem como perícias cadastradas: nome da magia, ataque, habilidade ou teste...">${escapeHtml(character.sessionMarks?.craftNotes || "")}</textarea>
        </div>
      </div>
    </section>

    <section class="panel-card">
      <div class="panel-header">
        <div>
          <h2 class="section-title">FEITOS ADQUIRIDOS (POR TIPO)</h2>
          <p class="section-sub">Filtre o catálogo por tipo (Iniciais, Combatente, Erudito, Arquétipo, etc.) e adicione direto do livro, ou registre um feito manual.</p>
        </div>
        ${featsHtml ? `<button id="btn-add-feat" type="button" class="btn btn-dark">+ Novo Feito Manual</button>` : ""}
      </div>

      ${featPicker.html}

      <div class="panel-header" style="margin-top:4px;">
        <div>
          <h3 class="section-title">FEITOS NA FICHA</h3>
          <p class="section-sub">${character.feats.length} feito(s) registrado(s) nesta ficha.</p>
        </div>
      </div>

      ${featsHtml
        ? `<div class="item-list">${featsHtml}</div>`
        : renderEmptyState({
            icon: "🏆",
            title: "Nenhum feito registrado",
            description: "Escolha um feito do catálogo acima ou crie um feito manual para esta ficha.",
            action: { label: "+ Novo Feito Manual", id: "btn-add-feat", className: "btn-dark" }
          })}
    </section>
  `;
}

function bindTabFeitosEvents() {
  const sessionNotes = document.getElementById("session-craft-notes") as HTMLTextAreaElement | null;
  sessionNotes?.addEventListener("input", () => {
    const marks = character.sessionMarks ||= { skills: [], crafts: [], craftNotes: "" };
    marks.craftNotes = sessionNotes.value;
    scheduleSave();
  });

  document.getElementById("btn-reset-session-marks")?.addEventListener("click", () => {
    character.sessionMarks = { skills: [], crafts: [], craftNotes: "" };
    scheduleSave();
    renderTabContent();
    showSimpleToast("Sessão resetada", "As marcações de sucesso e as anotações da sessão foram limpas.");
  });

  const mTemp = document.getElementById("m-temp") as HTMLInputElement | null;
  mTemp?.addEventListener("input", () => {
    character.marcosTemp = Math.max(0, Math.min(3, parseInt(mTemp.value, 10) || 0));
    scheduleSave();
  });

  document.querySelectorAll<HTMLInputElement>("[data-marco-key]").forEach((inp) => {
    inp.addEventListener("input", () => {
      const k = inp.dataset.marcoKey as keyof CicatrizesCharacter["marcos"];
      character.marcos[k] = Math.max(0, parseInt(inp.value, 10) || 0);
      scheduleSave();
    });
  });

  bindCatalogPicker({
    rootId: "feat-catalog-picker",
    searchId: "feat-cat-search",
    pillAttr: "data-feat-cat-pill",
    cardAttr: "data-feat-card",
    addBtnId: "btn-add-catalog-feat",
    onQueryChange: (value) => { featCatalogQuery = value; },
    onPillChange: (value) => {
      featCategoryFilter = (value || "Todas") as "Todas" | FeatCategory;
      selectedCatalogFeatId = "";
    },
    onSelect: (id) => { selectedCatalogFeatId = id; },
    onAdd: () => {
      const found = FEAT_CATALOG.find((f) => f.id === selectedCatalogFeatId);
      if (!found) return;
      character.feats.push({
        id: `ft_${Date.now()}`,
        name: found.name,
        category: found.category,
        prereq: found.prereq,
        effect: found.effect
      });
      renderTabContent();
      scheduleSave();
      recordAudit("ADD", "Feitos", `Feito "${found.name}" (${found.category}) adicionado do livro`);
      showSimpleToast("Feito Adicionado", `${found.name} (${found.category}) inserido na ficha.`);
    }
  });

  document.getElementById("btn-add-feat")?.addEventListener("click", () => {
    const defaultCat = featCategoryFilter === "Todas" ? "Geral" : featCategoryFilter;
    character.feats.push({
      id: `ft_${Date.now()}`,
      name: "",
      category: defaultCat,
      prereq: "",
      effect: ""
    });
    renderTabContent();
    scheduleSave();
    recordAudit("ADD", "Feitos", `Novo feito manual criado (${defaultCat})`);
  });

  document.querySelectorAll<HTMLElement>("[data-feat-field]").forEach((el) => {
    el.addEventListener("input", () => {
      const ft = character.feats.find((f) => f.id === el.dataset.featId);
      if (!ft) return;
      const field = el.dataset.featField as "name" | "category" | "prereq" | "effect";
      ft[field] = (el as HTMLInputElement).value;
      scheduleSave();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-del-feat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ft = character.feats.find((f) => f.id === btn.dataset.delFeat);
      character.feats = character.feats.filter((f) => f.id !== btn.dataset.delFeat);
      renderTabContent();
      scheduleSave();
      recordAudit("REMOVE", "Feitos", `Feito removido: "${ft?.name || "Sem nome"}"`);
    });
  });
}

/* ---------------------------------------------------------
   HELPER DE CATÁLOGO DE PODERES (MAGIA, MILAGRES, PACTOS, ENCARNADO)
--------------------------------------------------------- */
function renderPowerCatalogBox(params: {
  traditions: Array<"Arcana" | "Milagre" | "Pacto" | "Usurpação" | "Encarnado">;
  title: string;
  subtitle?: string;
  icon?: string;
  rootId: string;
  searchId: string;
  addBtnId: string;
  cardAttr: string;
  pillAttr?: string;
  query: string;
  groupFilter: string;
  selectedId: string;
  addLabel?: string;
  addHint?: string;
  emptyMessage?: string;
}): { html: string; resolvedSelectedId: string } {
  const base = POWER_CATALOG.filter((power) => params.traditions.includes(power.tradition));
  const pills = buildCatalogPills(base, getPowerGroupLabel);
  const availableGroups = new Set(pills.map((pill) => pill.value));
  const activeGroup = availableGroups.has(params.groupFilter) ? params.groupFilter : "Todos";
  const query = normalizeCatalogSearch(params.query);
  const filtered = base.filter((power) => {
    if (activeGroup !== "Todos" && getPowerGroupLabel(power) !== activeGroup) return false;
    if (!query) return true;
    return normalizeCatalogSearch(power.name).includes(query)
      || normalizeCatalogSearch(power.tierOrDomain).includes(query)
      || normalizeCatalogSearch(power.cost).includes(query)
      || normalizeCatalogSearch(power.effect).includes(query);
  });
  const entries: CatalogPickerEntry[] = filtered.map((power) => {
    const tags = [power.tierOrDomain, `Custo: ${power.cost}`];
    if (params.traditions.length > 1) tags.unshift(power.tradition);
    return {
      id: power.id,
      name: power.name,
      tag: params.traditions.length > 1 ? power.tradition : undefined,
      meta: `${power.tierOrDomain} • Custo: ${power.cost}`,
      summary: power.effect,
      details: power.effect,
      detailTags: tags
    };
  });
  const picker = renderCatalogPicker({
    rootId: params.rootId,
    icon: params.icon,
    title: params.title,
    subtitle: params.subtitle,
    searchId: params.searchId,
    query: params.query,
    placeholder: "Pesquisar no livro por nome, domínio, custo ou efeito...",
    pills,
    activePill: activeGroup,
    pillAttr: params.pillAttr,
    entries,
    selectedId: params.selectedId,
    emptyMessage: params.emptyMessage || "Nenhum registro encontrado para essa pesquisa.",
    totalCount: base.length,
    cardAttr: params.cardAttr,
    addBtnId: params.addBtnId,
    addLabel: params.addLabel || "+ Adicionar à ficha",
    addHint: params.addHint
  });
  return { html: picker.html, resolvedSelectedId: picker.resolvedSelectedId };
}

function renderArcaneDetails(mg: MagicEntry): string {
  const fields: Array<[keyof MagicEntry, string]> = [
    ["alphabet", "ALFABETO RÚNICO"], ["path", "CAMINHO(S)"],
    ["castingTime", "TEMPO DE CONJURAÇÃO"], ["preparationTime", "TEMPO DE MEMORIZAÇÃO"],
    ["range", "DISTÂNCIA"], ["area", "ÁREA / ESCALA"], ["duration", "DURAÇÃO"], ["targets", "ALVOS / QUANTIDADE DE ALVOS"],
    ["sigils", "SIGILOS (CAMINHO / NÍVEL / QUANTIDADE)"], ["runes", "RUNAS (QUANTIDADE / SEQUÊNCIA)"], ["elements", "ELEMENTOS (CAMINHO / NÍVEL / PENALIDADE)"],
    ["ppd", "PPD TOTAL"], ["damage", "DANO / TIPO DE DANO"], ["difficulty", "DIFICULDADE"], ["successChance", "CHANCE ESTIMADA DE CONCLUSÃO"],
    ["resistance", "RESISTÊNCIA / TESTE OPOSITOR"], ["components", "COMPONENTES / MATERIAIS"],
    ["requirements", "REQUISITOS / CONDIÇÕES"], ["limitations", "LIMITES / RESTRIÇÕES"],
    ["source", "FONTE / REFERÊNCIA NO LIVRO"]
  ];
  const controls = fields.map(([field, label]) =>
    '<div class="field-group"><label>' + label + '</label><input type="text" data-mg-field="' + field +
    '" data-mg-id="' + mg.id + '" value="' + escapeHtml(String(mg[field] || "")) + '" /></div>'
  ).join("");
  return '<details class="arcane-details" data-details-key="arcane-' + mg.id + '" open style="margin-top:12px;">' +
    '<summary class="section-title" style="cursor:pointer;">DETALHES COMPLETOS DA FÓRMULA ARCANA</summary>' +
    '<div class="grid-4" style="margin-top:12px;">' + controls +
    '<div class="field-group" style="grid-column:1/-1;"><label>CÁLCULO DE PPD E DANO (RUNAS / SIGILOS / TEMPO / ALVOS / TURNOS / AUMENTAR)</label>' +
    '<textarea rows="4" data-mg-field="ppdDetails" data-mg-id="' + mg.id + '" placeholder="Detalhamento do PPD, ajustes de Aumentar, múltiplos alvos e dano contínuo...">' +
    escapeHtml(mg.ppdDetails || "") + '</textarea></div>' +
    '<div class="field-group" style="grid-column:1/-1;"><label>FÓRMULA / ESTRUTURA RÚNICA COMPLETA</label>' +
    '<textarea rows="3" data-mg-field="formula" data-mg-id="' + mg.id + '" placeholder="Registre a composição ou sequência exata da fórmula...">' +
    escapeHtml(mg.formula || "") + '</textarea></div>' +
    '<div class="field-group" style="grid-column:1/-1;"><label>OBSERVAÇÕES, VARIAÇÕES E REGRAS ESPECIAIS</label>' +
    '<textarea rows="3" data-mg-field="notes" data-mg-id="' + mg.id + '" placeholder="Anotações livres, modificadores e detalhes definidos pelo manual...">' +
    escapeHtml(mg.notes || "") + '</textarea></div></div></details>';
}

function renderPowerListCards(
  traditions: Array<"Arcana" | "Milagre" | "Pacto" | "Usurpação" | "Encarnado">
): string {
  const list = character.magics.filter((m) => traditions.includes(m.type));
  if (list.length === 0) return "";

  return list
    .map(
      (mg) => `
      <div class="list-card">
        <div class="grid-3">
          <div class="field-group">
            <label>NOME</label>
            <input type="text" data-mg-field="name" data-mg-id="${mg.id}" value="${escapeHtml(mg.name)}" />
          </div>
          <div class="field-group">
            <label>CLASSIFICAÇÃO</label>
            <select data-mg-field="type" data-mg-id="${mg.id}">
              ${traditions.map((t) => `<option ${mg.type === t ? "selected" : ""}>${t}</option>`).join("")}
            </select>
          </div>
          <div class="field-group">
            <label>CUSTO / FÓRMULAS / GRAÇA / EE</label>
            <div style="display:flex; gap:6px;">
              <input type="text" data-mg-field="cost" data-mg-id="${mg.id}" value="${escapeHtml(mg.cost)}" />
              <button type="button" class="btn-danger-mini" data-del-mg="${mg.id}">✕</button>
            </div>
          </div>
        </div>
        <div class="field-group">
          <label>DESCRIÇÃO / EFEITO</label>
          <textarea class="resizable-description" rows="4" data-mg-field="effect" data-mg-id="${mg.id}">${escapeHtml(mg.effect)}</textarea>
        </div>
        <div class="power-card-actions">
          <button type="button" class="mini-d100" data-add-magic-combat="${mg.id}" title="Cadastrar esta magia como ação na aba Combate">⚔ Adicionar ao combate</button>
        </div>
        ${traditions.includes("Arcana") && mg.type === "Arcana" ? renderArcaneDetails(mg) : ""}
      </div>
    `
    )
    .join("");
}

function bindCommonPowerListEvents(sectionLabel: string) {
  document.querySelectorAll<HTMLElement>("[data-mg-field]").forEach((el) => {
    el.addEventListener("input", () => {
      const mg = character.magics.find((m) => m.id === el.dataset.mgId);
      if (!mg) return;
      const field = el.dataset.mgField || "";
      if (!field || field === "id") return;
      (mg as unknown as Record<string, string>)[field] = (el as HTMLInputElement | HTMLTextAreaElement).value;
      scheduleSave();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-del-mg]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mg = character.magics.find((m) => m.id === btn.dataset.delMg);
      character.magics = character.magics.filter((m) => m.id !== btn.dataset.delMg);
      renderTabContent();
      scheduleSave();
      recordAudit("REMOVE", sectionLabel, `Removido "${mg?.name || "Sem nome"}"`);
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-add-magic-combat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (addMagicToCombat(btn.dataset.addMagicCombat || "")) renderTabContent();
    });
  });
}

/* ---------------------------------------------------------
   MINIONS & INVOCAÇÕES (CCD)
--------------------------------------------------------- */
function formatMinionActionKind(action: MinionActionEntry): string {
  if (action.kind !== "Ataque") return "Habilidade / ação geral";
  switch (action.attackType) {
    case "ranged": return "Ataque à distância (CCD uma faixa abaixo)";
    case "area": return "Ataque em área (CCD duas faixas abaixo)";
    case "debuff": return "Ataque com efeito negativo (CCD uma faixa abaixo)";
    default: return "Ataque corpo a corpo";
  }
}

function addMinionActionToCombat(minionId: string, actionId: string): boolean {
  const minion = (character.minions || []).find((entry) => entry.id === minionId);
  const action = minion?.actions.find((entry) => entry.id === actionId);
  if (!minion || !action) return false;
  character.combatActions ||= [];
  const name = `${minion.name} — ${action.name}`;
  if (character.combatActions.some((entry) => entry.kind === "Magia" && normalizeCatalogSearch(entry.name) === normalizeCatalogSearch(name))) {
    showSimpleToast("Já está no combate", `"${name}" já foi cadastrada na aba Combate.`);
    return false;
  }
  const damageMatch = String(action.damage || "").match(/(\d+d\d+(?:\s*[+-]\s*\d+)?)/i);
  const damageFormula = damageMatch ? damageMatch[1].replace(/\s/g, "") : "";
  const rangeMatch = String(action.range || "").match(/(\d+(?:[,.]\d+)?)\s*m/i);
  const rangeMeters = rangeMatch ? Number(rangeMatch[1].replace(",", ".")) : 0;
  const arcano = character.skills.find((skill) => skill.name === "Arcano");
  const skillValue = arcano ? getSkillTotal(arcano, character) : 0;
  const parts: string[] = [
    `${minion.kind} "${minion.name}" — CCD ${minion.ccd} (${minion.bandLabel})`,
    formatMinionActionKind(action),
    action.damage ? `Dano ${action.damage}${action.damageType ? ` ${action.damageType}` : ""}` : "",
    action.range ? `Alcance ${action.range}` : "",
    `Vida ${minion.hpMax}${minion.rd ? ` · RD ${minion.rd}` : ""}`,
    minion.traits.length ? `Traços: ${minion.traits.map((trait) => trait.name).join(", ")}` : "",
    action.notes
  ];
  character.combatActions.push({
    id: "act_minion_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
    name,
    kind: "Magia",
    skillValue,
    bonus: 0,
    attacks: 1,
    rollMode: "normal",
    advantageCount: 0,
    disadvantageCount: 0,
    damageFormula,
    rangeMeters,
    damageType: action.damageType || "",
    description: parts.filter(Boolean).join(" • ").slice(0, 1600),
    automatic: false
  });
  scheduleSave();
  showSimpleToast("Adicionado ao combate", `"${name}" foi cadastrada na aba Combate & Cicatrizes.`);
  return true;
}

function minionActionDescription(minion: MinionEntry, action: MinionActionEntry): string {
  return [
    `${minion.kind} "${minion.name}" - CCD ${minion.ccd} (${minion.bandLabel})`,
    formatMinionActionKind(action),
    action.damage ? `Dano ${action.damage}${action.damageType ? ` ${action.damageType}` : ""}` : "",
    action.range ? `Alcance ${action.range}` : "",
    `Vida ${minion.hpMax}${minion.rd ? ` · RD ${minion.rd}` : ""}`,
    minion.traits.length ? `Traços: ${minion.traits.map((trait) => trait.name).join(", ")}` : "",
    action.notes
  ].filter(Boolean).join(" • ").slice(0, 1600);
}

/**
 * Converte um Minion/Invoção (CCD) em uma ficha Cicatrizes importável.
 * Mantém atributos, PV, RD, iniciativa, perícias, traços e ações — pronto para
 * ser carregado em um token via "Importar JSON".
 */
function minionToCharacterSheet(minion: MinionEntry): CicatrizesCharacter {
  const sheet = createBlankCharacter("Personalizada");
  const minionName = String(minion.name || "Minion").trim() || "Minion";
  const porteMode: "Pequeno" | "Médio" | "Grande" =
    minion.size === "Pequeno" || minion.size === "Minúsculo" ? "Pequeno"
      : minion.size === "Grande" || minion.size === "Imenso" ? "Grande" : "Médio";
  const attrs = { ...sheet.attributes };
  for (const key of Object.keys(attrs) as AttributeKey[]) {
    attrs[key] = Math.max(0, Math.floor(Number(minion.attributes?.[key]) || 0));
  }
  attrs.FE = 0;
  sheet.name = minionName;
  sheet.player = "";
  sheet.race = "Personalizada";
  sheet.subrace = "";
  sheet.characterType = "NPC";
  sheet.origin = minion.source ? `${minion.kind} (CCD) · ${minion.source}` : `${minion.kind} (CCD)`;
  sheet.attributes = attrs;
  sheet.porteMode = porteMode;
  sheet.armorRD = Math.max(0, Math.floor(Number(minion.rd) || 0));
  sheet.rdDamageType = "Redução de dano do minion (CCD)";
  sheet.initBonus = Math.max(0, Math.floor(Number(minion.initiativeBonus) || 0));
  const divisor = porteMode === "Pequeno" ? 12 : porteMode === "Grande" ? 8 : 10;
  const baseHp = Math.max(1, Math.floor((attrs.CON + attrs.TAM) / divisor));
  const hpMax = Math.max(1, Math.floor(Number(minion.hpMax) || 1));
  sheet.hpBonus = hpMax - baseHp;
  sheet.hpCurrent = hpMax;
  sheet.showHpBar = false;
  sheet.hideHpBarForPlayers = true;
  sheet.defBonus = 0;
  sheet.armorDef = 0;
  sheet.shieldDef = 0;
  sheet.armorInitPenalty = 0;
  sheet.armorMovePenalty = 0;
  sheet.moveBonus = 0;

  // Perícias: as 27 oficiais vão para "skills"; as demais vão para "crafts".
  const officialSkills = sheet.skills.map((skill) => ({
    ...skill,
    points: 0,
    tempBonus: 0
  }));
  const officialByName = new Map(officialSkills.map((skill) => [normalizeCatalogSearch(skill.name), skill]));
  const crafts: CraftSkillEntry[] = [];
  minion.skills.forEach((entry, index) => {
    const name = String(entry.name || "").trim();
    if (!name) return;
    const target = Math.max(1, Math.min(100, Math.round(Number(entry.value) || 0)));
    const official = officialByName.get(normalizeCatalogSearch(name));
    if (official) {
      const attrBonus = getAttributeBonus(attrs[official.attr]);
      const neededIncrease = Math.max(0, target - official.base - attrBonus);
      const points = getPointsSpentForIncrease(official.base, neededIncrease);
      const afterAttribute = Math.max(official.base, official.base + neededIncrease + attrBonus);
      official.points = points;
      official.tempBonus = target - afterAttribute;
    } else {
      crafts.push({
        id: `minion_skill_${minion.id}_${index}`,
        name: name.slice(0, 60),
        type: "Ofício",
        attr: "",
        points: getPointsSpentForIncrease(0, target),
        bonus: 0,
        notes: String(entry.notes || "Perícia do minion exportada da ficha de criação.").slice(0, 300)
      });
    }
  });
  sheet.skills = officialSkills;
  sheet.crafts = crafts;

  // Traços viram Feitos para consulta no token.
  sheet.feats = minion.traits.map((trait, index) => ({
    id: `minion_${minion.id}_trait_${index}`,
    name: String(trait.name || `Traço ${index + 1}`).slice(0, 80),
    category: "Traço de Minion",
    prereq: minion.traits.length ? `${minion.kind} · CCD ${minion.ccd}${trait.difficulty ? ` · Dificuldade +${trait.difficulty}` : ""}` : minion.kind,
    effect: String(trait.notes || `Traço de ${minionName}.`).slice(0, 500)
  }));

  // Ações viram Ações de Combate para rolagem no token.
  sheet.combatActions = minion.actions.map((action, index) => {
    const damageMatch = String(action.damage || "").match(/(\d+d\d+(?:\s*[+-]\s*\d+)?)/i);
    const rangeMatch = String(action.range || "").match(/(\d+(?:[,.]\d+)?)\s*m/i);
    return {
      id: `minion_${minion.id}_action_${index}`,
      name: `${minionName} - ${action.name}`.slice(0, 120),
      kind: action.kind === "Ataque" ? "Ataque" : "Magia",
      skillValue: 50,
      bonus: 0,
      attacks: 1,
      rollMode: "normal",
      advantageCount: 0,
      disadvantageCount: 0,
      damageFormula: damageMatch ? damageMatch[1].replace(/\s/g, "") : "",
      rangeMeters: rangeMatch ? Number(rangeMatch[1].replace(",", ".")) : 0,
      damageType: String(action.damageType || "").slice(0, 40),
      description: minionActionDescription(minion, action),
      automatic: false
    };
  });

  // Descrição e histórico da criação.
  sheet.notes.concept = String(minion.concept || `${minion.kind} criado com CCD ${minion.ccd} (${minion.bandLabel}).`).slice(0, 1200);
  const traitLines = minion.traits.map((trait) => `${trait.name}${trait.difficulty ? ` (+${trait.difficulty})` : ""}: ${trait.notes || ""}`.trim());
  sheet.notes.backstory = [
    `${minion.kind} "${minionName}" — CCD ${minion.ccd} (${minion.bandLabel})`,
    minion.source ? `Fonte: ${minion.source}` : "",
    `Runas: Moldar ${minion.runes?.moldar || 0}, Mover ${minion.runes?.mover || 0}, Aumentar ${minion.runes?.aumentar || 0}, Diminuir ${minion.runes?.diminuir || 0} · Sigilos: ${minion.sigils} · Tempo: ${minion.timeTier}`,
    `Tamanho: ${minion.size} · Material: ${getMaterialLabel(minion.material)}`,
    minion.ccdBreakdown || "",
    minion.difficultyNotes || "",
    traitLines.length ? `Traços:\n${traitLines.join("\n")}` : "",
    minion.notes || ""
  ].filter(Boolean).join("\n\n").slice(0, 6000);

  return hydrateCharacter(sheet);
}

function exportMinionJson(minion: MinionEntry): void {
  const sheet = minionToCharacterSheet(minion);
  const blob = new Blob([JSON.stringify(sheet, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const baseName = (minion.name || "minion")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "minion";
  const today = new Date();
  const dateStamp = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  a.href = url;
  a.download = `minion_${baseName}_${dateStamp}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showSimpleToast("Minion exportado", `Ficha de "${minion.name || "Minion"}" gerada em JSON. Use "Importar JSON" para adicioná-la a um token.`);
}

function renderMinionCard(minion: MinionEntry): string {
  const attrOrder: AttributeKey[] = ["FOR", "DES", "CON", "TAM", "INT", "EDU", "CAR", "FE"];
  const attrLabel = (key: AttributeKey) => (key === "FOR" ? "FOR" : key === "DES" ? "DES" : key === "CON" ? "CON" : key === "TAM" ? "TAM" : key === "INT" ? "INT" : key === "EDU" ? "EDU" : key === "CAR" ? "CAR" : "FÉ");
  const statCards = attrOrder.map((key) => `<div class="minion-stat"><small>${attrLabel(key)}</small><strong>${minion.attributes?.[key] ?? 0}</strong></div>`).join("");
  const traitChips = minion.traits.length
    ? `<div class="minion-traits-list">${minion.traits.map((trait) => `<span class="minion-trait-chip" title="${escapeHtml(trait.notes)}">${escapeHtml(trait.name)}${trait.difficulty ? ` <em>+${trait.difficulty}</em>` : ""}</span>`).join("")}</div>`
    : `<p class="muted-desc">Nenhum traço escolhido.</p>`;
  const skillChips = minion.skills.length
    ? `<div class="minion-traits-list">${minion.skills.map((skill) => `<span class="minion-skill-chip"><strong>${escapeHtml(skill.name)}</strong> ${skill.value}</span>`).join("")}</div>`
    : `<p class="muted-desc">Nenhuma perícia cadastrada.</p>`;
  const actionLines = minion.actions.length
    ? minion.actions.map((action) => `<div class="minion-action-line">
        <div><strong>${escapeHtml(action.name)}</strong><small>${escapeHtml(formatMinionActionKind(action))}${action.damage ? ` · Dano ${escapeHtml(action.damage)}${action.damageType ? ` ${escapeHtml(action.damageType)}` : ""}` : ""}${action.range ? ` · Alcance ${escapeHtml(action.range)}` : ""}${action.notes ? `<br>${escapeHtml(action.notes)}` : ""}</small></div>
        <button type="button" class="mini-d100" data-add-minion-combat="${escapeHtml(action.id)}" data-minion-id="${escapeHtml(minion.id)}" title="Cadastrar esta ação na aba Combate">⚔ Adicionar ao combate</button>
      </div>`).join("")
    : `<p class="muted-desc">Nenhuma ação cadastrada. Edite a criação para adicionar ataques ou habilidades.</p>`;
  const difficultyLines = String(minion.difficultyNotes || "").split("\n").filter(Boolean);
  const skillSpent = minion.skills.reduce((sum, skill) => sum + Math.max(0, Number(skill.value) || 0), 0);
  return `<div class="list-card minion-card" data-minion-card="${escapeHtml(minion.id)}">
    <div class="minion-card-head">
      <div>
        <h3>${escapeHtml(minion.name)}</h3>
        <p>${escapeHtml(minion.concept || "Sem conceito registrado")}${minion.source ? ` · Fonte: ${escapeHtml(minion.source)}` : ""}</p>
      </div>
      <div class="minion-badges">
        <span class="minion-chip is-kind">${escapeHtml(minion.kind)}</span>
        <span class="minion-chip is-ccd">CCD ${minion.ccd} · ${escapeHtml(minion.bandLabel)}</span>
        <span class="minion-chip">${escapeHtml(minion.size)} · ${escapeHtml(getMaterialLabel(minion.material))}</span>
      </div>
    </div>
    <div class="minion-stats-grid">
      <div class="minion-stat"><small>Vida máxima</small><strong>${minion.hpMax} PV${minion.rd ? ` · RD ${minion.rd}` : ""}</strong></div>
      <div class="minion-stat"><small>Iniciativa</small><strong>${minion.initiativeBonus ? `+${minion.initiativeBonus}` : "+0"}</strong></div>
      <div class="minion-stat"><small>Limites da faixa</small><strong>${minion.attrPoints} atr. · ${skillSpent}/${minion.skillPoints} perícias</strong></div>
      <div class="minion-stat"><small>Ações</small><strong>${minion.actions.length} / ${minion.maxActions} · dano base ${escapeHtml(minion.damageBand)}</strong></div>
      ${statCards}
    </div>
    <div><small class="muted-desc">TRAÇOS</small>${traitChips}</div>
    <div><small class="muted-desc">PERÍCIAS</small>${skillChips}</div>
    <div class="minion-actions-list">${actionLines}</div>
    <details class="minion-details">
      <summary>Detalhes de CCD, dificuldade e regras de controle</summary>
      <p>${escapeHtml(minion.ccdBreakdown)} · Runas: Moldar ${minion.runes?.moldar || 0}, Mover ${minion.runes?.mover || 0}, Aumentar ${minion.runes?.aumentar || 0}, Diminuir ${minion.runes?.diminuir || 0} · Sigilos ${minion.sigils}</p>
      ${difficultyLines.length ? `<ul>${difficultyLines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>` : ""}
      <p>Controle: uma Ação Rápida controla 1 minion; a Ação Padrão controla todos. Atributos mentais limitados pelo conjurador (INT ${minion.mentalMax?.INT ?? 0}, EDU ${minion.mentalMax?.EDU ?? 0}, CAR ${minion.mentalMax?.CAR ?? 0}); Fé sempre 0.</p>
    </details>
    <div class="minion-card-actions">
      <button type="button" class="mini-d100" data-export-minion="${escapeHtml(minion.id)}" title="Exportar a ficha deste minion em JSON para importar em um token">⇩ Exportar ficha (JSON)</button>
      <button type="button" class="mini-d100" data-edit-minion="${escapeHtml(minion.id)}">✎ Editar criação</button>
      <button type="button" class="btn-danger-mini" data-del-minion="${escapeHtml(minion.id)}">Remover</button>
    </div>
  </div>`;
}

function renderMinionsSection(): string {
  const minions = Array.isArray(character.minions) ? character.minions : [];
  return `<section class="panel-card">
    <div class="panel-header">
      <div>
        <h2 class="section-title">MINIONS &amp; INVOCAÇÕES (CCD)</h2>
        <p class="section-sub">Crie criaturas com o sistema CCD (Criar, Controlar e Dominar): runas, tempo de conjuração, sigilos, tamanho, material, atributos, traços, perícias e ações. Os ataques podem ser enviados à aba Combate.</p>
      </div>
      <div class="panel-actions">
        <button type="button" class="btn btn-amber" data-open-minion-wizard>✦ Assistente de Minion</button>
      </div>
    </div>
    ${minions.length
      ? `<div class="item-list">${minions.map(renderMinionCard).join("")}</div>`
      : `<p class="muted-desc">Nenhuma criação registrada. Use o assistente para montar um minion ou uma invocação pensante a partir do CCD.</p>`}
  </section>`;
}

/* ---------------------------------------------------------
   ABA 4: MAGIA ARCANA
--------------------------------------------------------- */
function craftSkillTarget(craftId: string): { name: string; target: number } {
  const craft = character.crafts.find(entry => entry.id === craftId);
  if (!craft) return { name: "Ofício", target: 50 };
  return { name: craft.name || craft.type || "Ofício", target: getCraftTotal(craft, character) };
}

function renderCraftingSection(): string {
  const projects = character.craftingProjects || [];
  const craftOptions = character.crafts
    .slice()
    .sort((a, b) => (a.type === "Ofício" ? -1 : 0) - (b.type === "Ofício" ? -1 : 0) || a.name.localeCompare(b.name, "pt-BR"))
    .map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name || c.type || "Ofício")} — ${escapeHtml(c.type)} (${getCraftTotal(c, character)}%)</option>`)
    .join("");
  const projectsHtml = projects.length
    ? projects.map(project => {
        const total = Math.max(1, project.daysRequired);
        const pct = Math.max(0, Math.min(100, Math.round((project.daysWorked / total) * 100)));
        const done = project.status === "concluído";
        return `
          <article class="list-card crafting-project-card${done ? " is-done" : ""}">
            <div class="crafting-project-head">
              <div>
                <span class="item-type-badge badge-geral">${escapeHtml(craftingProjectKindLabel(project.kind))}</span>
                <strong>${escapeHtml(project.name || "Projeto sem nome")}</strong>
                ${done ? '<span class="panel-tag">CONCLUÍDO</span>' : '<span class="panel-tag">EM ANDAMENTO</span>'}
              </div>
              <button type="button" class="btn-danger-mini" data-crafting-remove="${escapeHtml(project.id)}" title="Remover projeto">✕</button>
            </div>
            <div class="crafting-progress" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${project.daysWorked}"><span style="width:${pct}%"></span></div>
            <div class="crafting-project-meta">
              <span>📅 ${project.daysWorked}/${project.daysRequired} dia(s) (${pct}%)</span>
              <span>🪙 Materiais: ${project.materialsCostPo} PO</span>
              <span>🎯 Ofício: ${escapeHtml(project.craftName)} ${project.difficulty}%</span>
              <span>✨ Margem acumulada: ${project.marginTotal}</span>
            </div>
            ${project.effect ? `<p class="section-sub">${escapeHtml(project.effect)}</p>` : ""}
            ${project.kind === "arcana" && (project.formulaCost || project.formulaEffect) ? `<p class="section-sub">✦ Fórmula: custo ${project.formulaCost ?? 0} • ${escapeHtml(project.formulaEffect || "")}</p>` : ""}
            ${!done ? `<button type="button" class="btn btn-amber" data-crafting-roll="${escapeHtml(project.id)}">🎲 Testar Ofício (1 dia de trabalho)</button>` : `<span class="section-hint">${project.kind === "arcana" ? "Fórmula arcana adicionada ao grimório." : "Item adicionado ao inventário."}</span>`}
          </article>`;
      }).join("")
    : '<p class="section-sub">Nenhum projeto de fabricação ainda. Crie um projeto acima para começar.</p>';
  const disassembleOptions = character.items.length
    ? character.items.map(it => {
        const est = estimateDisassembly(it);
        return `<option value="${escapeHtml(it.id)}">${escapeHtml(it.name || "Item sem nome")} (${escapeHtml(it.itemType)}${Number(it.qty) > 1 ? ` ×${it.qty}` : ""}) — recupera ~${est.recoveredPo} PO</option>`;
      }).join("")
    : '<option value="">Nenhum item no inventário</option>';
  return `
    <section class="panel-card crafting-panel">
      <div class="panel-header">
        <div>
          <h2 class="section-title">OFICINA DE FABRICAÇÃO &amp; DESMANCHE</h2>
          <p class="section-sub">Projetos de armas, poções, melhorias e fórmulas arcanas: cada teste de Ofício representa 1 dia de trabalho; sucessos rendem margem que acelera o prazo. Concluir um projeto de fórmula arcana adiciona a fórmula ao grimório; os demais geram itens no inventário.</p>
        </div>
      </div>
      <div class="crafting-new-grid">
        <label class="field-group"><span>NOME DO PROJETO / ITEM</span><input id="craft-new-name" type="text" placeholder="Ex.: Espada Longa / Poção de Cura / Fórmula de Luz" /></label>
        <label class="field-group"><span>TIPO DE PROJETO</span><select id="craft-new-kind">${CRAFTING_PROJECT_KINDS.map(entry => `<option value="${entry.id}">${escapeHtml(entry.label)}</option>`).join("")}</select></label>
        <label class="field-group"><span>CUSTO DE MATERIAIS (PO)</span><input id="craft-new-cost" type="number" min="0" step="1" value="${suggestedMaterialsCost("arma")}" /></label>
        <label class="field-group"><span>DIAS NECESSÁRIOS</span><input id="craft-new-days" type="number" min="1" max="365" step="1" value="${suggestedDaysRequired("arma")}" /></label>
        <label class="field-group"><span>OFÍCIO USADO</span><select id="craft-new-craft">${craftOptions || '<option value="">Sem Ofício cadastrado (50%)</option>'}</select></label>
        <label class="field-group"><span>DIFICULDADE (%; vazio = total do Ofício)</span><input id="craft-new-difficulty" type="number" min="1" max="100" step="1" placeholder="Automático" /></label>
        <label class="field-group crafting-span-2"><span>EFEITO / DESCRIÇÃO</span><input id="craft-new-effect" type="text" placeholder="Dano, efeito da poção, melhoria ou efeito da fórmula arcana" /></label>
        <label class="field-group" data-craft-arcana hidden><span>CUSTO DA FÓRMULA (opcional)</span><input id="craft-new-formula-cost" type="number" min="0" step="1" placeholder="Ex.: 2" /></label>
      </div>
      <div class="area-template-actions">
        <button id="btn-create-crafting-project" type="button" class="btn btn-amber">＋ Criar projeto</button>
      </div>
      <div class="crafting-project-list">${projectsHtml}</div>
      <div class="crafting-disassemble">
        <h3 class="derived-title">♻ DESMANCHE DE ITENS</h3>
        <p class="section-sub">Desmanchar recupera parte do valor do item em PO conforme o tipo (armas 50%, armaduras/escudos 40%, gerais 30%). Itens com quantidade maior que 1 consomem apenas uma unidade.</p>
        <div class="crafting-disassemble-row">
          <select id="craft-disassemble-item">${disassembleOptions}</select>
          <button id="btn-disassemble-item" type="button" class="btn btn-dark">♻ Desmanchar e receber PO</button>
        </div>
      </div>
    </section>`;
}

function bindCraftingSectionEvents() {
  const kindSelect = document.getElementById("craft-new-kind") as HTMLSelectElement | null;
  const costInput = document.getElementById("craft-new-cost") as HTMLInputElement | null;
  const daysInput = document.getElementById("craft-new-days") as HTMLInputElement | null;
  let lastKind: CraftingProjectKind = "arma";
  kindSelect?.addEventListener("change", () => {
    const kind = (CRAFTING_PROJECT_KINDS.find(entry => entry.id === kindSelect.value)?.id || "arma") as CraftingProjectKind;
    if (kind !== lastKind) {
      if (costInput) costInput.value = String(suggestedMaterialsCost(kind));
      if (daysInput) daysInput.value = String(suggestedDaysRequired(kind));
      lastKind = kind;
    }
    document.querySelectorAll<HTMLElement>("[data-craft-arcana]").forEach(el => { el.hidden = kind !== "arcana"; });
  });

  document.getElementById("btn-create-crafting-project")?.addEventListener("click", () => {
    const name = (document.getElementById("craft-new-name") as HTMLInputElement | null)?.value.trim() || "";
    if (!name) { showSimpleToast("Nome obrigatório", "Informe o nome do projeto ou item."); return; }
    const kind = (CRAFTING_PROJECT_KINDS.find(entry => entry.id === kindSelect?.value)?.id || "arma") as CraftingProjectKind;
    const cost = Math.max(0, Math.floor(Number((document.getElementById("craft-new-cost") as HTMLInputElement | null)?.value) || 0));
    const days = Math.max(1, Math.min(365, Math.floor(Number(daysInput?.value) || 1)));
    const craftId = (document.getElementById("craft-new-craft") as HTMLSelectElement | null)?.value || "";
    const craftInfo = craftSkillTarget(craftId);
    const difficultyRaw = (document.getElementById("craft-new-difficulty") as HTMLInputElement | null)?.value || "";
    const difficulty = difficultyRaw.trim() ? Math.max(1, Math.min(100, Math.round(Number(difficultyRaw) || 0))) : craftInfo.target;
    const effect = (document.getElementById("craft-new-effect") as HTMLInputElement | null)?.value.trim() || "";
    if (cost > 0) {
      const available = Number(character.coins?.po) || 0;
      if (available < cost) {
        showSimpleToast("PO insuficiente", `O projeto custa ${cost} PO em materiais, mas há apenas ${available} PO.`);
        return;
      }
      character.coins.po = available - cost;
    }
    const formulaCostRaw = (document.getElementById("craft-new-formula-cost") as HTMLInputElement | null)?.value || "";
    const project = createCraftingProject({
      name,
      kind,
      materialsCostPo: cost,
      daysRequired: days,
      craftName: craftInfo.name,
      difficulty,
      effect,
      formulaCost: kind === "arcana" && formulaCostRaw.trim() ? Math.max(0, Math.floor(Number(formulaCostRaw) || 0)) : undefined,
      formulaEffect: kind === "arcana" ? effect : undefined
    });
    character.craftingProjects = [...(character.craftingProjects || []), project];
    renderTabContent();
    scheduleSave();
    recordAudit("ADD", "Fabricação", `Projeto "${project.name}" (${craftingProjectKindLabel(project.kind)}) criado — ${project.materialsCostPo} PO em materiais, ${project.daysRequired} dia(s)`);
    showSimpleToast("Projeto criado", `${project.name} — ${project.daysRequired} dia(s) de trabalho com ${project.craftName} (${project.difficulty}%).`);
  });

  document.querySelectorAll<HTMLElement>("[data-crafting-roll]").forEach(button => {
    button.addEventListener("click", () => {
      const id = button.dataset.craftingRoll || "";
      const project = (character.craftingProjects || []).find(entry => entry.id === id);
      if (!project) return;
      if (project.status === "concluído") { showSimpleToast("Projeto concluído", "Este projeto já foi finalizado."); return; }
      const roll = Math.floor(Math.random() * 100) + 1;
      const target = Math.max(1, Math.min(100, Number(project.difficulty) || 50));
      const advanced = advanceCraftingProject(project, roll, target);
      const updated: CraftingProject = { ...advanced.project, daysWorked: Math.max(0, Math.min(advanced.project.daysRequired, advanced.project.daysWorked)) };
      let rewardMessage = "";
      if (advanced.completedNow) {
        if (updated.kind === "arcana") {
          const magic = arcaneMagicFromProject(updated);
          const existingIndex = character.magics.findIndex(entry => entry.id === magic.id);
          if (existingIndex >= 0) character.magics[existingIndex] = magic;
          else character.magics.push(magic);
          updated.resultMagicId = magic.id;
          rewardMessage = `Fórmula arcana "${magic.name}" adicionada ao grimório.`;
        } else {
          const itemId = `it_craft_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
          character.items.push({
            id: itemId,
            name: updated.name,
            itemType: updated.kind === "arma" ? "Arma" : "Geral",
            qty: 1,
            weight: updated.kind === "arma" ? "2 kg" : "—",
            charges: "—",
            notes: `Fabricado por ${updated.craftName} (margem acumulada ${updated.marginTotal}).${updated.effect ? ` ${updated.effect}` : ""}`,
            equipped: false,
            craftValuePo: Math.round(updated.materialsCostPo * 2)
          });
          updated.resultItemId = itemId;
          rewardMessage = `"${updated.name}" adicionado ao inventário.`;
        }
      }
      character.craftingProjects = (character.craftingProjects || []).map(entry => entry.id === updated.id ? updated : entry);
      renderTabContent();
      scheduleSave();
      const usedCraft = character.crafts.find(entry => entry.name === updated.craftName);
      const craftTotal = usedCraft ? getCraftTotal(usedCraft, character) : target;
      triggerRoll({
        label: `OFÍCIO (${craftingProjectKindLabel(updated.kind)}): ${updated.name}`,
        formula: `${updated.craftName} ${craftTotal}% — rolagem ${roll} • ${advanced.test.outcome} • ${advanced.test.success ? `margem +${advanced.test.margin} (avançou ${advanced.test.daysAdvanced} dia(s))` : "sem progresso além do dia trabalhado"} • Progresso ${updated.daysWorked}/${updated.daysRequired} dia(s)${rewardMessage ? ` • ${rewardMessage}` : ""}`,
        rolls: [roll],
        total: roll,
        target: craftTotal,
        outcome: advanced.test.outcome
      });
      recordAudit("MODIFY", "Fabricação", `${updated.name}: teste de ${updated.craftName} = ${roll} (${advanced.test.outcome}); progresso ${updated.daysWorked}/${updated.daysRequired}${rewardMessage ? `; ${rewardMessage}` : ""}`);
      showSimpleToast(advanced.completedNow ? "Projeto concluído!" : advanced.test.success ? "Progresso no projeto" : "Falha no teste de Ofício",
        advanced.completedNow ? rewardMessage : `${updated.daysWorked}/${updated.daysRequired} dia(s). ${advanced.test.success ? `Margem +${advanced.test.margin}.` : "O dia foi consumido sem acelerar o projeto."}`);
    });
  });

  document.querySelectorAll<HTMLElement>("[data-crafting-remove]").forEach(button => {
    button.addEventListener("click", () => {
      const id = button.dataset.craftingRemove || "";
      const project = (character.craftingProjects || []).find(entry => entry.id === id);
      if (!project) return;
      character.craftingProjects = (character.craftingProjects || []).filter(entry => entry.id !== id);
      renderTabContent();
      scheduleSave();
      recordAudit("REMOVE", "Fabricação", `Projeto "${project.name}" removido`);
      showSimpleToast("Projeto removido", `${project.name} foi removido da oficina.`);
    });
  });

  document.getElementById("btn-disassemble-item")?.addEventListener("click", () => {
    const select = document.getElementById("craft-disassemble-item") as HTMLSelectElement | null;
    const itemId = select?.value || "";
    const item = character.items.find(entry => entry.id === itemId);
    if (!item) { showSimpleToast("Nenhum item selecionado", "Escolha um item do inventário para desmanchar."); return; }
    const result = estimateDisassembly(item);
    if (result.recoveredPo <= 0) { showSimpleToast("Sem valor de desmanche", "Defina um valor de referência (PO) para o item antes de desmanchar."); return; }
    const qty = Math.max(1, Number(item.qty) || 1);
    if (qty > 1) item.qty = qty - 1;
    else character.items = character.items.filter(entry => entry.id !== itemId);
    character.coins.po = (Number(character.coins.po) || 0) + result.recoveredPo;
    renderTabContent();
    scheduleSave();
    recordAudit("MODIFY", "Desmanche", `"${item.name}" desmanchado: recuperados ${result.recoveredPo} PO (${Math.round(result.recoveryRate * 100)}% de ${result.valuePo} PO)`);
    showSimpleToast("Item desmanchado", `${item.name}: ${result.recoveredPo} PO recuperados (${Math.round(result.recoveryRate * 100)}%).`);
  });
}

function renderTabMagia(): string {
  const stats = calculateDerivedStats(character);
  const arcanoSkill = character.skills.find((s) => s.name === "Arcano");
  const arcanoTotal = arcanoSkill ? getSkillTotal(arcanoSkill, character) : 1;

  const cat = renderPowerCatalogBox({
    traditions: ["Arcana"],
    title: "Fórmulas arcanas de referência",
    subtitle: "Pesquise pelo efeito, confira a fórmula e adicione ao grimório da ficha.",
    icon: "✦",
    rootId: "magic-catalog-picker",
    searchId: "mg-cat-search",
    addBtnId: "btn-add-cat-mg",
    cardAttr: "data-mg-cat-card",
    pillAttr: "data-mg-group",
    query: magicCatalogQuery,
    groupFilter: magicCatalogGroup,
    selectedId: selectedMagicCatalogId,
    addLabel: "+ Adicionar ao grimório",
    addHint: "A fórmula entra com custo em fórmulas e efeito já preenchidos.",
    emptyMessage: "Nenhuma fórmula arcana encontrada para essa pesquisa."
  });
  selectedMagicCatalogId = cat.resolvedSelectedId;
  const arcaneCards = renderPowerListCards(["Arcana"]);
  const arcanaUnlocked = getUnlockedMagicGuides(character.feats).find((entry) => entry.kind === "arcana");
  const arcaneGuide = renderMagicGuideDetails("arcana", { unlockedBy: arcanaUnlocked?.unlockedBy });

  return `
    <section class="panel-card">
      <div class="panel-header">
        <div>
          <h2 class="section-title">CONJURAÇÃO ARCANA &amp; SIGILOS</h2>
          <p class="section-sub">Fórmulas Memorizáveis = EDU (${character.attributes.EDU}) + Bônus = ${stats.formulasMax} • Perícia Arcano: ${arcanoTotal}%</p>
        </div>
        <div class="panel-actions">
          <button type="button" class="btn btn-amber" data-open-arcane-wizard>✦ Assistente de Fórmula</button>
          <button id="btn-roll-arcano" type="button" class="btn btn-crimson">🎲 Testar Arcano (${arcanoTotal}%)</button>
        </div>
      </div>

      <div class="grid-4">
        <div class="field-group">
          <label>SIGILOS DISPONÍVEIS (ATUAL)</label>
          <input id="mg-sigils-cur" type="number" value="${character.sigilsCurrent}" />
        </div>
        <div class="field-group">
          <label>SIGILOS MÁXIMOS</label>
          <input id="mg-sigils-max" type="number" value="${character.sigilsMax}" />
        </div>
        <div class="field-group">
          <label>BÔNUS FÓRMULAS MEMORIZADAS</label>
          <input id="mg-form-bonus" type="number" value="${character.formulasMaxBonus}" />
        </div>
        <div class="field-group">
          <label>LIMITE DE FÓRMULAS ATUAL</label>
          <input type="text" disabled value="${character.magics.filter((m) => m.type === "Arcana").length} / ${stats.formulasMax} fórmulas" />
        </div>
      </div>

      ${arcaneGuide}
    </section>

    <section class="panel-card">
      <div class="panel-header">
        <div>
          <h2 class="section-title">GRIMÓRIO DE FÓRMULAS ARCANAS</h2>
          <p class="section-sub">Pesquise fórmulas de referência ou registre criações próprias — use o assistente de fórmula para escolher alfabeto, caminho, sigilos, runas, tempo e parâmetros.</p>
        </div>
        <div class="panel-actions">
          <button type="button" class="btn btn-amber" data-open-arcane-wizard>✦ Assistente de Fórmula</button>
          ${arcaneCards ? `<button id="btn-add-mg-manual" type="button" class="btn btn-dark">+ Nova Fórmula Manual</button>` : ""}
        </div>
      </div>

      ${cat.html}

      ${arcaneCards
        ? `<div class="item-list">${arcaneCards}</div>`
        : renderEmptyState({
            icon: "📖",
            title: "Grimório vazio",
            description: "Adicione uma fórmula do catálogo acima, monte uma fórmula própria no assistente ou crie uma fórmula manual.",
            action: { label: "+ Nova Fórmula Manual", id: "btn-add-mg-manual", className: "btn-dark" }
          })}
    </section>

    ${renderCraftingSection()}

    ${renderMinionsSection()}
  `;
}

function bindTabMagiaEvents() {
  const arcanoSkill = character.skills.find((s) => s.name === "Arcano");
  document.getElementById("btn-roll-arcano")?.addEventListener("click", () => {
    rollD100Check("Conjuração (Arcano)", arcanoSkill ? getSkillTotal(arcanoSkill, character) : 1);
  });

  const bindNum = (id: string, key: "sigilsCurrent" | "sigilsMax" | "formulasMaxBonus") => {
    const el = document.getElementById(id) as HTMLInputElement | null;
    el?.addEventListener("input", () => {
      character[key] = parseInt(el.value, 10) || 0;
      updateKPIs();
      scheduleSave();
    });
  };
  bindNum("mg-sigils-cur", "sigilsCurrent");
  bindNum("mg-sigils-max", "sigilsMax");
  bindNum("mg-form-bonus", "formulasMaxBonus");

  bindCatalogPicker({
    rootId: "magic-catalog-picker",
    searchId: "mg-cat-search",
    pillAttr: "data-mg-group",
    cardAttr: "data-mg-cat-card",
    addBtnId: "btn-add-cat-mg",
    onQueryChange: (value) => { magicCatalogQuery = value; },
    onPillChange: (value) => {
      magicCatalogGroup = value || "Todos";
      selectedMagicCatalogId = "";
    },
    onSelect: (id) => { selectedMagicCatalogId = id; },
    onAdd: () => {
      const found = POWER_CATALOG.find((p) => p.id === selectedMagicCatalogId);
      if (!found) return;
      character.magics.push({
        id: `mg_${Date.now()}`,
        name: found.name,
        type: "Arcana",
        cost: found.cost,
        effect: `${found.tierOrDomain} — ${found.effect}`
      });
      renderTabContent();
      scheduleSave();
      recordAudit("ADD", "Magia Arcana", `Fórmula "${found.name}" adicionada do livro`);
      showSimpleToast("Fórmula adicionada", `${found.name} entrou no grimório.`);
    }
  });

  document.getElementById("btn-add-mg-manual")?.addEventListener("click", () => {
    character.magics.push({
      id: `mg_${Date.now()}`, name: "", type: "Arcana", cost: "Fórmula arcana", effect: "",
      alphabet: "", path: "", castingTime: "", preparationTime: "", range: "", area: "",
      duration: "", targets: "", sigils: "", runes: "", elements: "", ppd: "", ppdDetails: "", damage: "",
      difficulty: "", successChance: "", resistance: "", components: "",
      requirements: "", limitations: "", formula: "", notes: "", source: ""
    });
    renderTabContent();
    scheduleSave();
    recordAudit("ADD", "Magia Arcana", "Nova fórmula manual criada");
  });

  document.querySelectorAll<HTMLElement>("[data-open-arcane-wizard]").forEach((button) => {
    button.addEventListener("click", () => arcaneWizard?.open());
  });

  bindCraftingSectionEvents();

  document.querySelectorAll<HTMLElement>("[data-open-minion-wizard]").forEach((button) => {
    button.addEventListener("click", () => minionWizard?.open());
  });
  document.querySelectorAll<HTMLElement>("[data-export-minion]").forEach((button) => {
    button.addEventListener("click", () => {
      const minion = (character.minions || []).find((entry) => entry.id === button.dataset.exportMinion);
      if (minion) exportMinionJson(minion);
    });
  });
  document.querySelectorAll<HTMLElement>("[data-edit-minion]").forEach((button) => {
    button.addEventListener("click", () => {
      const minion = (character.minions || []).find((entry) => entry.id === button.dataset.editMinion);
      if (minion) minionWizard?.open(minion);
    });
  });
  document.querySelectorAll<HTMLElement>("[data-del-minion]").forEach((button) => {
    button.addEventListener("click", () => {
      const minion = (character.minions || []).find((entry) => entry.id === button.dataset.delMinion);
      character.minions = (character.minions || []).filter((entry) => entry.id !== button.dataset.delMinion);
      renderTabContent();
      scheduleSave();
      recordAudit("REMOVE", "Minions & Invocações", `Removida a criação "${minion?.name || "Sem nome"}"`);
      showSimpleToast("Criação removida", `${minion?.name || "Minion"} foi removida da ficha.`);
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-add-minion-combat]").forEach((button) => {
    button.addEventListener("click", () => {
      addMinionActionToCombat(button.dataset.minionId || "", button.dataset.addMinionCombat || "");
    });
  });

  bindCommonPowerListEvents("Magia Arcana");
}

/* ---------------------------------------------------------
   ABA 5: MILAGRES & FÉ
--------------------------------------------------------- */
function renderTabMilagres(): string {
  const relSkill = character.skills.find((s) => s.name === "Religião" || s.name === "Religião & Cultos");
  const relTotal = relSkill ? getSkillTotal(relSkill, character) : 10;
  const faithValue = Number(character.attributes.FE || 0);
  const calculatedGrace = Math.floor(faithValue / 4);
  const selectedDeity = FAITH_DEITIES.find((deity) => deity.id === character.faithDeityId)
    || FAITH_DEITIES.find((deity) => deity.name.toLocaleLowerCase("pt-BR") === character.deityOrPatron.toLocaleLowerCase("pt-BR"));
  const deityOptions = FAITH_DEITIES.map((deity) =>
    '<option value="' + deity.id + '" ' + (selectedDeity?.id === deity.id ? "selected" : "") + '>' + escapeHtml(deity.name) + ' — ' + escapeHtml(deity.domains) + '</option>'
  ).join("");
  const ruleChecks = character.faithRuleChecks || [];
  const renderRuleChecks = (kind: "prohibition" | "vow", label: string, values: readonly string[]) =>
    '<div class="faith-rule-group"><h3>' + label + '</h3>' + values.map((rule, index) => {
      const key = selectedDeity!.id + ":" + kind + ":" + index;
      return '<label class="faith-rule-check"><input type="checkbox" data-faith-rule="' + key + '" ' + (ruleChecks.includes(key) ? "checked" : "") + '><span>' + escapeHtml(rule) + '</span></label>';
    }).join("") + '</div>';
  const deityDetails = selectedDeity ? (
    '<div class="faith-deity-details">' +
      '<div class="faith-domain-line"><strong>Domínios:</strong> ' + escapeHtml(selectedDeity.domains) + '</div>' +
      '<div class="faith-rules-grid">' +
        renderRuleChecks("prohibition", "PROIBIÇÕES", selectedDeity.prohibitions) +
        renderRuleChecks("vow", "VOTOS / JURAMENTOS", selectedDeity.vows) +
      '</div>' +
      '<div class="faith-taboo"><strong>TABU ABSOLUTO</strong><label class="faith-rule-check"><input type="checkbox" data-faith-rule="' + selectedDeity.id + ':taboo:0" ' + (ruleChecks.includes(selectedDeity.id + ":taboo:0") ? "checked" : "") + '><span>' + escapeHtml(selectedDeity.taboo) + '</span></label><small>O checkbox registra que o personagem conhece e assumiu o tabu; não registra uma violação.</small></div>' +
      '<div class="faith-grace"><span>GRAÇA DIVINA — ' + escapeHtml(selectedDeity.graceName) + '</span><p>' + escapeHtml(selectedDeity.graceEffect) + '</p></div>' +
    '</div>'
  ) : '<p class="section-sub">Escolha uma divindade para consultar seus princípios, tabu e Graça. A opção Descrente segue as limitações descritas no manual.</p>';
  const ownedSacredFeats = new Set(character.feats.map((feat) => feat.id));
  const sacredFeatsHtml = SACRED_MIRACLE_FEATS.map((feat) => {
    const owned = ownedSacredFeats.has(feat.id);
    return '<article class="faith-feat-card ' + (owned ? "is-owned" : "") + '"><div><strong>' + escapeHtml(feat.name) + '</strong><small>Pré-requisito: ' + escapeHtml(feat.prereq) + '</small><p>' + escapeHtml(feat.effect) + '</p></div><button type="button" class="btn ' + (owned ? "btn-dark" : "btn-amber") + '" data-sacred-feat="' + feat.id + '" ' + (owned ? "disabled" : "") + '>' + (owned ? "ADQUIRIDO" : "+ ADICIONAR") + '</button></article>';
  }).join("");
  const cat = renderPowerCatalogBox({
    traditions: ["Milagre"],
    title: "Milagres do livro",
    subtitle: "Filtre por domínio ou pela Graça do seu arquétipo, pesquise pelo efeito e adicione o milagre à ficha.",
    icon: "✧",
    rootId: "miracle-catalog-picker",
    searchId: "mir-cat-search",
    addBtnId: "btn-add-cat-mir",
    cardAttr: "data-mir-cat-card",
    pillAttr: "data-mir-group",
    query: miracleCatalogQuery,
    groupFilter: miracleCatalogGroup,
    selectedId: selectedMiracleCatalogId,
    addLabel: "+ Adicionar aos milagres",
    addHint: "O milagre entra com custo em Graça e efeito já preenchidos.",
    emptyMessage: "Nenhum milagre encontrado para essa pesquisa."
  });
  selectedMiracleCatalogId = cat.resolvedSelectedId;
  const miracleCards = renderPowerListCards(["Milagre"]);
  const miracleUnlocked = getUnlockedMagicGuides(character.feats).find((entry) => entry.kind === "milagre");
  const miracleGuide = renderMagicGuideDetails("milagre", { unlockedBy: miracleUnlocked?.unlockedBy });

  return `
    <section class="panel-card">
      <div class="panel-header">
        <div>
          <h2 class="section-title">DEVOÇÃO, GRAÇA &amp; MILAGRES DIVINOS</h2>
          <p class="section-sub">FÉ: ${faithValue} • Graça derivada (FÉ ÷ 4): ${calculatedGrace} • Religião: ${relTotal}%</p>
        </div>
        <button id="btn-roll-religiao" type="button" class="btn btn-crimson">🎲 Canalizar Milagre (${relTotal}%)</button>
      </div>
      <div class="grid-3">
        <div class="field-group"><label>GRAÇA ATUAL</label><input id="mir-grace-cur" type="number" value="${character.gracePoints}" /></div>
        <div class="field-group"><label>GRAÇA MÁXIMA</label><input id="mir-grace-max" type="number" value="${character.graceMax}" /></div>
        <div class="field-group"><label>GRAÇA CALCULADA PELO MANUAL</label><input type="number" value="${calculatedGrace}" disabled /><small>FÉ ÷ 4. O valor atual permanece editável para registrar ajustes definidos pelo Mestre.</small></div>
      </div>
      ${miracleGuide}
    </section>
    <section class="panel-card">
      <div class="panel-header"><div><h2 class="section-title">DIVINDADE, PRINCÍPIOS &amp; TABUS</h2><p class="section-sub">Escolha sua divindade. Marque os princípios assumidos para acompanhar a devoção na ficha.</p></div></div>
      <div class="field-group"><label>DIVINDADE ESCOLHIDA</label><select id="mir-deity-select"><option value="">— Selecione uma divindade —</option>${deityOptions}<option value="descrente" ${character.faithDeityId === "descrente" ? "selected" : ""}>Descrente — sem divindade</option><option value="personalizada" ${character.faithDeityId === "personalizada" ? "selected" : ""}>Outra / personalizada</option></select></div>
      <div class="field-group ${character.faithDeityId === "personalizada" ? "" : "hidden"}" id="mir-custom-deity-wrap"><label>NOME DA DIVINDADE / DOGMA</label><input id="mir-deity-custom" type="text" value="${escapeHtml(character.deityOrPatron)}" placeholder="Nome da divindade" /></div>
      <div id="faith-deity-details">${deityDetails}</div>
      ${character.faithDeityId === "descrente" ? '<div class="faith-warning"><strong>Descrente:</strong> possui 1 milagre a menos e recebe +1 voto, +1 proibição e +1 tabu adicionais. Recebe 4 marcos livres, que se comportam como a Graça de uma divindade.</div>' : ""}
    </section>
    <section class="panel-card">
      <div class="panel-header"><div><h2 class="section-title">MILAGRES &amp; FEITOS SAGRADOS</h2><p class="section-sub">Milagres concedidos e feitos que são milagres por si só ficam reunidos nesta mesma lista.</p></div>${miracleCards ? `<button id="btn-add-mir-manual" type="button" class="btn btn-dark">+ Novo Milagre Manual</button>` : ""}</div>
      ${cat.html}
      ${miracleCards
        ? `<div class="item-list">${miracleCards}</div>`
        : renderEmptyState({
            icon: "✧",
            title: "Nenhum milagre registrado",
            description: "Escolha um milagre do catálogo acima ou registre um milagre manual. Os feitos sagrados disponíveis aparecem abaixo.",
            action: { label: "+ Novo Milagre Manual", id: "btn-add-mir-manual", className: "btn-dark" }
          })}
      <div class="faith-feat-list">${sacredFeatsHtml}</div>
    </section>
  `;
}

function bindTabMilagresEvents() {
  const relSkill = character.skills.find((s) => s.name === "Religião" || s.name === "Religião & Cultos");
  document.getElementById("btn-roll-religiao")?.addEventListener("click", () => {
    rollD100Check("Canalizar Milagre (Religião)", relSkill ? getSkillTotal(relSkill, character) : 10);
  });

  const gCur = document.getElementById("mir-grace-cur") as HTMLInputElement | null;
  gCur?.addEventListener("input", () => {
    character.gracePoints = parseInt(gCur.value, 10) || 0;
    updateKPIs();
    scheduleSave();
  });
  const gMax = document.getElementById("mir-grace-max") as HTMLInputElement | null;
  gMax?.addEventListener("input", () => {
    character.graceMax = parseInt(gMax.value, 10) || 0;
    scheduleSave();
  });

  const deitySelect = document.getElementById("mir-deity-select") as HTMLSelectElement | null;
  deitySelect?.addEventListener("change", () => {
    const selected = FAITH_DEITIES.find((deity) => deity.id === deitySelect.value);
    character.faithDeityId = deitySelect.value;
    if (selected) character.deityOrPatron = selected.name;
    else if (deitySelect.value === "descrente") character.deityOrPatron = "Descrente";
    else if (deitySelect.value === "personalizada") character.deityOrPatron = "";
    else character.deityOrPatron = "";
    character.faithRuleChecks = [];
    renderTabContent();
    scheduleSave();
    recordAudit("MODIFY", "Milagres & Fé", "Divindade alterada para " + (character.deityOrPatron || "não definida"));
  });
  const customDeity = document.getElementById("mir-deity-custom") as HTMLInputElement | null;
  customDeity?.addEventListener("input", () => {
    character.deityOrPatron = customDeity.value;
    scheduleSave();
  });
  document.querySelectorAll<HTMLInputElement>("[data-faith-rule]").forEach((input) => {
    input.addEventListener("change", () => {
      const key = input.dataset.faithRule || "";
      const checks = new Set(character.faithRuleChecks || []);
      if (input.checked) checks.add(key); else checks.delete(key);
      character.faithRuleChecks = [...checks];
      scheduleSave();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-sacred-feat]").forEach((button) => {
    button.addEventListener("click", () => {
      const feat = SACRED_MIRACLE_FEATS.find((entry) => entry.id === button.dataset.sacredFeat);
      if (!feat || character.feats.some((entry) => entry.id === feat.id)) return;
      character.feats.push({ id: feat.id, name: feat.name, category: "Sagrado", prereq: feat.prereq, effect: feat.effect });
      renderTabContent();
      scheduleSave();
      recordAudit("ADD", "Feitos Sagrados", 'Feito "' + feat.name + '" adicionado');
    });
  });

  bindCatalogPicker({
    rootId: "miracle-catalog-picker",
    searchId: "mir-cat-search",
    pillAttr: "data-mir-group",
    cardAttr: "data-mir-cat-card",
    addBtnId: "btn-add-cat-mir",
    onQueryChange: (value) => { miracleCatalogQuery = value; },
    onPillChange: (value) => {
      miracleCatalogGroup = value || "Todos";
      selectedMiracleCatalogId = "";
    },
    onSelect: (id) => { selectedMiracleCatalogId = id; },
    onAdd: () => {
      const found = POWER_CATALOG.find((p) => p.id === selectedMiracleCatalogId);
      if (!found) return;
      character.magics.push({ id: `mg_${Date.now()}`, name: found.name, type: "Milagre", cost: found.cost, effect: `${found.tierOrDomain} — ${found.effect}` });
      renderTabContent(); scheduleSave(); recordAudit("ADD", "Milagres & Fé", `Milagre "${found.name}" adicionado do livro`);
      showSimpleToast("Milagre adicionado", `${found.name} entrou na lista de milagres.`);
    }
  });
  document.getElementById("btn-add-mir-manual")?.addEventListener("click", () => {
    character.magics.push({ id: `mg_${Date.now()}`, name: "", type: "Milagre", cost: "2 Graça", effect: "" });
    renderTabContent(); scheduleSave(); recordAudit("ADD", "Milagres & Fé", "Novo milagre manual criado");
  });
  bindCommonPowerListEvents("Milagres & Fé");
}

/* ---------------------------------------------------------
   ABA 6: PACTOS, PATRONOS & USURPAÇÃO
--------------------------------------------------------- */
function getBasePactAffinity(): number {
  const occult = character.skills.find((skill) => skill.name === "Ocultismo" || skill.name === "Ocultismo & Eixos");
  const persuasion = character.skills.find((skill) => skill.name === "Persuasão");
  const occultValue = occult ? getSkillTotal(occult, character) : 0;
  const persuasionValue = persuasion ? getSkillTotal(persuasion, character) : 0;
  return Math.max(0, Math.floor((occultValue + persuasionValue + Number(character.attributes.EDU || 0)) / 40));
}

function getPatronMaxRitualLevel(patron: PactPatronEntry): number {
  // Manual v0.9: cada nível de poder do patrono concede até dois níveis de pacto.
  return Math.max(0, Math.min(10, patron.level * 2));
}

interface ParsedPactEffect {
  category: string;
  payments: Array<{ level: number; text: string }>;
  effectIntro: string;
  effects: Array<{ level: number; text: string }>;
  hasStructure: boolean;
}

const PACT_LEVEL_NAMES = ["", "Nível 1", "Nível 2", "Nível 3", "Nível 4", "Nível 5", "Nível 6", "Nível 7", "Nível 8", "Nível 9", "Nível 10"];

function parsePactEffectText(text: string): ParsedPactEffect {
  const raw = String(text || "").trim();
  const categoryMatch = raw.match(/Categoria:\s*([^;\n]+)/i);
  const category = categoryMatch ? categoryMatch[1].trim() : "";
  const paymentMatch = raw.match(/Pagamento:\s*([\s\S]*?)(?=\s*Efeito:|$)/i);
  const effectMatch = raw.match(/Efeito:\s*([\s\S]*)$/i);
  const paymentBlock = paymentMatch ? paymentMatch[1].trim() : "";
  const effectBlock = effectMatch ? effectMatch[1].trim() : "";
  const splitBullets = (block: string): string[] =>
    block
      .split(/•\s*/)
      .map((entry) => entry.trim().replace(/\.+\s*$/, ""))
      .filter(Boolean);
  const payments = splitBullets(paymentBlock).map((entry) => {
    const match = entry.match(/^Patrono\s+N[íi]vel\s*(\d+)\s*:\s*([\s\S]*)$/i);
    return match ? { level: Number(match[1]), text: match[2].trim() } : { level: 0, text: entry };
  });
  const effects: Array<{ level: number; text: string }> = [];
  let effectIntro = "";
  for (const entry of splitBullets(effectBlock)) {
    const match = entry.match(/^(?:No\s+n[íi]vel|N[íi]vel)\s*(\d+)\s*[,:;—–-]\s*([\s\S]*)$/i);
    if (match) effects.push({ level: Number(match[1]), text: match[2].trim() });
    else if (!effects.length) effectIntro = effectIntro ? `${effectIntro} • ${entry}` : entry;
    else effects.push({ level: 0, text: entry });
  }
  const hasStructure = Boolean(category || payments.length || effects.length || effectMatch);
  return { category, payments, effectIntro, effects, hasStructure };
}

function renderPactEffectStructured(magic: MagicEntry, patron?: PactPatronEntry): string {
  const parsed = parsePactEffectText(magic.effect);
  if (!parsed.hasStructure || (!parsed.payments.length && !parsed.effects.length && !parsed.effectIntro)) return "";
  const ritualLevel = Math.max(1, Math.min(10, Number(magic.ritualLevel) || 1));
  const patronLevel = patron ? Math.max(1, Math.min(5, Number(patron.level) || 1)) : 0;
  const paymentRows = parsed.payments.length
    ? parsed.payments
        .map((entry) => {
          const active = patronLevel > 0 && entry.level === patronLevel;
          return '<li class="pact-tier-row ' + (active ? "is-current" : "") + '"><span class="pact-tier-badge">' +
            (entry.level ? "Patrono " + PACT_LEVEL_NAMES[entry.level] : "Geral") + '</span><span class="pact-tier-text">' + escapeHtml(entry.text) + '</span>' +
            (active ? '<em class="pact-tier-current">Nível atual do patrono</em>' : "") + '</li>';
        })
        .join("")
    : "";
  const effectRows = parsed.effects.length
    ? parsed.effects
        .map((entry) => {
          const active = entry.level > 0 && entry.level === ritualLevel;
          const unlocked = entry.level > 0 && entry.level <= ritualLevel;
          return '<li class="pact-tier-row ' + (active ? "is-current" : unlocked ? "is-unlocked" : "is-locked") + '"><span class="pact-tier-badge">' +
            (entry.level ? PACT_LEVEL_NAMES[entry.level] : "Efeito") + '</span><span class="pact-tier-text">' + escapeHtml(entry.text) + '</span>' +
            (active ? '<em class="pact-tier-current">Nível deste ritual</em>' : "") + '</li>';
        })
        .join("")
    : "";
  const intro = parsed.effectIntro
    ? '<p class="pact-effect-intro">' + escapeHtml(parsed.effectIntro) + '</p>'
    : "";
  const chips: string[] = [];
  if (parsed.category || magic.ritualCategory) chips.push('<span class="pact-chip">' + escapeHtml(parsed.category || magic.ritualCategory || "Outro") + '</span>');
  chips.push('<span class="pact-chip">Ritual ' + PACT_LEVEL_NAMES[ritualLevel] + '</span>');
  if (patron) chips.push('<span class="pact-chip">Patrono ' + PACT_LEVEL_NAMES[patronLevel] + '</span>');
  return '<div class="pact-effect-structured">' +
    '<div class="pact-chip-row">' + chips.join("") + '</div>' +
    (parsed.payments.length
      ? '<div class="pact-tier-block"><h4 class="pact-tier-title">Pagamento por nível do patrono</h4><ul class="pact-tier-list">' + paymentRows + '</ul></div>'
      : "") +
    (intro || parsed.effects.length
      ? '<div class="pact-tier-block"><h4 class="pact-tier-title">Efeito escalonado</h4>' + intro +
        (parsed.effects.length ? '<ul class="pact-tier-list">' + effectRows + '</ul>' : "") + '</div>'
      : "") +
  '</div>';
}

function renderPactRitual(magic: MagicEntry, patron?: PactPatronEntry, options: { linkSelect?: boolean } = {}): string {
  const level = Math.max(1, Math.min(10, Number(magic.ritualLevel) || 1));
  const maxLevel = patron ? getPatronMaxRitualLevel(patron) : 10;
  const tooHigh = !!patron && level > maxLevel;
  const active = magic.ritualActive !== false;
  const parsed = parsePactEffectText(magic.effect);
  const categoryValue = magic.ritualCategory || parsed.category || "Outro";
  const linkSelect = options.linkSelect
    ? '<div class="field-group pact-link-field"><label>PATRONO VINCULADO</label><select data-link-pact-ritual="' + magic.id + '"><option value="">Sem patrono</option>' +
      character.pactPatrons.map((entry) => '<option value="' + entry.id + '" ' + (magic.patronId === entry.id ? "selected" : "") + '>' + escapeHtml(entry.name || entry.type) + '</option>').join("") +
      '</select></div>'
    : "";
  return '<article class="list-card pact-ritual-card ' + (active ? "" : "is-inactive") + '">' +
    '<header class="pact-ritual-head">' +
      '<div class="pact-ritual-title-row">' +
        '<input type="text" class="pact-ritual-name" data-pact-ritual-field="name" data-ritual-id="' + magic.id + '" value="' + escapeHtml(magic.name) + '" placeholder="Nome do ritual" aria-label="Nome do ritual" />' +
        '<label class="pact-active-toggle"><input type="checkbox" data-pact-ritual-active="' + magic.id + '" ' + (active ? "checked" : "") + ' /> <span>Pacto ativo</span></label>' +
        '<button type="button" class="mini-d100" data-add-magic-combat="' + magic.id + '" title="Cadastrar este ritual como ação na aba Combate">⚔ Combate</button>' +
        '<button type="button" class="btn-danger-mini" data-delete-pact-ritual="' + magic.id + '">Remover</button>' +
      '</div>' +
      '<div class="pact-chip-row">' +
        '<span class="pact-chip pact-chip-category">' + escapeHtml(categoryValue === "Outro" ? (magic.ritualCategory || "Categoria não definida") : categoryValue) + '</span>' +
        '<span class="pact-chip ' + (tooHigh ? "pact-chip-danger" : "") + '">Ritual ' + PACT_LEVEL_NAMES[level] + (patron ? ' / máx. ' + PACT_LEVEL_NAMES[maxLevel] : "") + '</span>' +
        '<span class="pact-chip ' + (active ? "pact-chip-ok" : "pact-chip-muted") + '">' + (active ? "Ativo" : "Inativo") + '</span>' +
      '</div>' +
    '</header>' +
    '<div class="pact-ritual-fields">' +
      '<div class="field-group"><label>CATEGORIA</label><select data-pact-ritual-field="ritualCategory" data-ritual-id="' + magic.id + '">' +
        '<option value="Melhoria" ' + (categoryValue === "Melhoria" ? "selected" : "") + '>Melhoria</option>' +
        '<option value="Poder" ' + (categoryValue === "Poder" ? "selected" : "") + '>Poder</option>' +
        '<option value="Outro" ' + (!["Melhoria", "Poder"].includes(categoryValue) ? "selected" : "") + '>Outro / não definido</option>' +
      '</select></div>' +
      '<div class="field-group"><label>NÍVEL DESTE RITUAL (1–10)</label><input type="number" min="1" max="10" data-pact-ritual-level="' + magic.id + '" value="' + level + '" />' +
        '<small class="' + (tooHigh ? "ritual-limit-warning" : "muted-desc") + '">' + (patron ? ("Limite do patrono: " + maxLevel + " (nível " + patron.level + ").") : "Sem patrono vinculado; limite não calculado.") + '</small></div>' +
      '<div class="field-group"><label>CUSTO / RECURSO</label><input type="text" data-pact-ritual-field="cost" data-ritual-id="' + magic.id + '" value="' + escapeHtml(magic.cost) + '" /></div>' +
      linkSelect +
    '</div>' +
    renderPactEffectStructured(magic, patron) +
    '<details class="pact-raw-details" data-details-key="raw-' + magic.id + '"><summary>Editar efeito / pagamento completos</summary>' +
      '<div class="field-group"><label>EFEITO / ESCALONAMENTO (TEXTO ORIGINAL)</label><textarea rows="6" data-pact-ritual-field="effect" data-ritual-id="' + magic.id + '">' + escapeHtml(magic.effect) + '</textarea></div>' +
      '<div class="field-group"><label>PAGAMENTO / CONDIÇÕES ESPECÍFICAS</label><textarea rows="2" data-pact-ritual-field="ritualNotes" data-ritual-id="' + magic.id + '">' + escapeHtml(magic.ritualNotes || "") + '</textarea></div>' +
    '</details>' +
  '</article>';
}

function renderPactCatalog(patron: PactPatronEntry): string {
  const base = POWER_CATALOG.filter((power) => power.tradition === "Pacto");
  const saved = pactCatalogState.get(patron.id) || { query: "", group: "Todos", selectedId: "" };
  const pills = buildCatalogPills(base, getPowerGroupLabel);
  const availableGroups = new Set(pills.map((pill) => pill.value));
  const activeGroup = availableGroups.has(saved.group) ? saved.group : "Todos";
  const query = normalizeCatalogSearch(saved.query);
  const filtered = base.filter((power) => {
    if (activeGroup !== "Todos" && getPowerGroupLabel(power) !== activeGroup) return false;
    if (!query) return true;
    return normalizeCatalogSearch(power.name).includes(query)
      || normalizeCatalogSearch(power.tierOrDomain).includes(query)
      || normalizeCatalogSearch(power.cost).includes(query)
      || normalizeCatalogSearch(power.effect).includes(query);
  });
  const entries: CatalogPickerEntry[] = filtered.map((power) => ({
    id: power.id,
    name: power.name,
    tag: power.tradition,
    meta: `${power.tierOrDomain} • Custo: ${power.cost}`,
    summary: power.effect,
    details: power.effect,
    detailTags: [power.tierOrDomain, `Custo: ${power.cost}`]
  }));
  const picker = renderCatalogPicker({
    rootId: `pact-picker-${patron.id}`,
    icon: "🕯",
    title: "Catálogo de pactos",
    subtitle: "Dádivas, poderes e melhorias do livro. Selecione uma dádiva para vincular a este patrono.",
    searchId: `pact-search-${patron.id}`,
    query: saved.query,
    placeholder: "Pesquisar dádiva por nome, pacto ou efeito...",
    pills,
    activePill: activeGroup,
    pillAttr: "data-pact-group",
    entries,
    selectedId: saved.selectedId,
    emptyMessage: "Nenhuma dádiva encontrada para essa pesquisa.",
    totalCount: base.length,
    cardAttr: "data-pact-card",
    addBtnId: `pact-add-${patron.id}`,
    addLabel: "+ Adicionar a este patrono",
    addHint: "O ritual entra vinculado a este patrono, com nível 1 e categoria sugerida pelo livro."
  });
  pactCatalogState.set(patron.id, { query: saved.query, group: activeGroup, selectedId: picker.resolvedSelectedId });
  return '<details class="pact-catalog-details" data-details-key="catalog-' + patron.id + '"><summary><span>📚 Catálogo de pactos do livro</span><small>Dádivas, poderes e melhorias para vincular a este patrono</small></summary><div class="pact-catalog-body">' + picker.html + '</div></details>';
}

function renderTabPactos(): string {
  const occult = character.skills.find((skill) => skill.name === "Ocultismo" || skill.name === "Ocultismo & Eixos");
  const occultValue = occult ? getSkillTotal(occult, character) : 0;
  const baseAffinity = getBasePactAffinity();
  const hasPatrons = character.pactPatrons.length > 0;
  const activePacts = character.magics.filter((magic) => magic.type === "Pacto" && magic.ritualActive !== false).length;
  const unlinked = character.magics.filter((magic) => magic.type === "Pacto" && (!magic.patronId || !character.pactPatrons.some((patron) => patron.id === magic.patronId)));
  const usurpations = character.magics.filter((magic) => magic.type === "Usurpação");
  const hasUsurpations = usurpations.length > 0;
  const effectiveSection: "patronos" | "sem-patrono" | "usurpacao" =
    pactSection === "usurpacao" ? "usurpacao" : pactSection === "sem-patrono" && unlinked.length ? "sem-patrono" : "patronos";
  const pactUnlocked = getUnlockedMagicGuides(character.feats).find((entry) => entry.kind === "pacto");
  const pactGuide = renderMagicGuideDetails("pacto", { unlockedBy: pactUnlocked?.unlockedBy });

  const sectionTabs = [
    { key: "patronos" as const, label: "Patronos & Rituais", icon: "👁", count: character.pactPatrons.length },
    ...(unlinked.length ? [{ key: "sem-patrono" as const, label: "Sem patrono", icon: "📜", count: unlinked.length }] : []),
    { key: "usurpacao" as const, label: "Usurpação", icon: "🔮", count: usurpations.length }
  ]
    .map(
      (tab) =>
        '<button type="button" class="pact-section-tab ' + (effectiveSection === tab.key ? "active" : "") + '" data-pact-section="' + tab.key + '" aria-pressed="' + (effectiveSection === tab.key) + '">' +
        '<span aria-hidden="true">' + tab.icon + '</span><strong>' + tab.label + '</strong><span class="pact-section-count">' + tab.count + '</span></button>'
    )
    .join("");

  const patronsHtml = (["Infernal", "Feérico", "Encarnado", "Não definido"] as PactPatronType[]).map((groupType) => {
    const groupPatrons = character.pactPatrons.filter((patron) => patron.type === groupType);
    if (!groupPatrons.length) return "";
    const groupTitles: Record<PactPatronType, string> = {
      Infernal: "PATRONOS INFERNAIS",
      Feérico: "PATRONOS FEÉRICOS",
      Encarnado: "PATRONOS ENCARNADOS",
      "Não definido": "PATRONOS NÃO CLASSIFICADOS"
    };
    const typeDescription: Record<PactPatronType, string> = {
      Infernal: "Contratos rígidos, pagamentos elevados e cláusulas que procuram brechas.",
      Feérico: "Trocas, favores e exigências imprevisíveis.",
      Encarnado: "Vínculos com seres elementais e energia dos Eixos.",
      "Não definido": "Patrono antigo ainda não classificado."
    };
    return '<section class="pact-patron-group"><div class="pact-group-head"><h2 class="section-title">' + groupTitles[groupType] + '</h2><span class="pact-group-count">' + groupPatrons.length + '</span></div>' +
      groupPatrons.map((patron) => {
        const rituals = character.magics.filter((magic) => magic.type === "Pacto" && magic.patronId === patron.id);
        const maxLevel = getPatronMaxRitualLevel(patron);
        return '<section class="panel-card pact-patron-card">' +
          '<div class="pact-patron-head">' +
            '<div class="pact-patron-title"><span class="pact-patron-sigil" aria-hidden="true">🕯</span><div><h3 class="section-title">' + escapeHtml(patron.name || "PATRONO SEM NOME") + '</h3><p class="section-sub">' + typeDescription[patron.type] + '</p></div></div>' +
            '<button type="button" class="btn-danger-mini" data-delete-patron="' + patron.id + '">Remover patrono</button>' +
          '</div>' +
          '<div class="pact-patron-kpis">' +
            '<span class="pact-kpi"><small>Nível do patrono</small><strong>' + patron.level + ' / 5</strong></span>' +
            '<span class="pact-kpi"><small>Afinidade</small><strong>' + patron.affinity + ' / 10</strong></span>' +
            '<span class="pact-kpi"><small>Rituais até</small><strong>' + PACT_LEVEL_NAMES[maxLevel] + '</strong></span>' +
            '<span class="pact-kpi"><small>Rituais</small><strong>' + rituals.length + '</strong></span>' +
            '<span class="pact-kpi pact-kpi-hint"><small>Afinidade-base do personagem</small><strong>' + baseAffinity + '</strong></span>' +
          '</div>' +
          '<details class="pact-patron-identity" data-details-key="patron-identity-' + patron.id + '"><summary>Identidade, afinidade e nível do patrono</summary>' +
            '<div class="grid-3">' +
              '<div class="field-group"><label>NOME / TÍTULO</label><input type="text" data-patron-field="name" data-patron-id="' + patron.id + '" value="' + escapeHtml(patron.name) + '" /></div>' +
              '<div class="field-group"><label>TIPO DE PATRONO</label><select data-patron-field="type" data-patron-id="' + patron.id + '">' +
                (["Infernal", "Feérico", "Encarnado", "Não definido"] as PactPatronType[]).map((type) => '<option value="' + type + '" ' + (patron.type === type ? "selected" : "") + '>' + type + '</option>').join("") +
              '</select></div>' +
              '<div class="field-group"><label>NÍVEL DO PATRONO (1–5)</label><input type="number" min="1" max="5" data-patron-field="level" data-patron-id="' + patron.id + '" value="' + patron.level + '" /></div>' +
              '<div class="field-group"><label>AFINIDADE COM ESTE PATRONO (0–10)</label><input type="number" min="0" max="10" data-patron-field="affinity" data-patron-id="' + patron.id + '" value="' + patron.affinity + '" /><small class="muted-desc">Base calculada do personagem: ' + baseAffinity + '. Ajuste individual conforme a mesa.</small></div>' +
              '<div class="field-group"><label>NÍVEL MÁXIMO DOS RITUAIS</label><input type="text" disabled value="' + maxLevel + ' / 10" /></div>' +
              '<div class="field-group"><label>RITUAIS REGISTRADOS</label><input type="text" disabled value="' + rituals.length + '" /></div>' +
            '</div>' +
          '</details>' +
          '<details class="pact-patron-details" data-details-key="patron-details-' + patron.id + '"><summary>Pagamentos, tributos e cláusulas</summary>' +
            '<div class="grid-2">' +
              '<div class="field-group"><label>PAGAMENTOS / TRIBUTOS GERAIS</label><textarea rows="3" data-patron-field="payments" data-patron-id="' + patron.id + '">' + escapeHtml(patron.payments) + '</textarea></div>' +
              '<div class="field-group"><label>CLÁUSULAS / HISTÓRICO / CONSEQUÊNCIAS</label><textarea rows="3" data-patron-field="notes" data-patron-id="' + patron.id + '">' + escapeHtml(patron.notes) + '</textarea></div>' +
            '</div>' +
          '</details>' +
          renderPactCatalog(patron) +
          '<div class="pact-rituals-head"><div><h4 class="section-title">RITUAIS DESTE PATRONO</h4><p class="section-sub">Cada ritual tem nível próprio; este patrono permite rituais até ' + PACT_LEVEL_NAMES[maxLevel] + ' (2 níveis por nível de patrono).</p></div>' +
            '<button type="button" class="btn btn-dark btn-mini" data-add-manual-pact="' + patron.id + '">+ Ritual manual</button>' +
          '</div>' +
          (rituals.length
            ? '<div class="item-list pact-ritual-list">' + rituals.map((magic) => renderPactRitual(magic, patron)).join("") + '</div>'
            : renderEmptyState({
                icon: "📜",
                title: "Nenhum ritual vinculado a este patrono",
                description: "Abra o catálogo de pactos acima ou registre um ritual manual para esta entidade.",
                action: { label: "+ Ritual manual", attrs: 'data-add-manual-pact="' + escapeHtml(patron.id) + '"', className: "btn-dark" },
                className: "empty-state-compact"
              })) +
        '</section>';
      }).join("") + '</section>';
  }).join("");

  const families = [
    { key: "natural", label: "NATURAL" },
    { key: "fragment", label: "FRAGMENTO" },
    { key: "chain", label: "CORRENTE" }
  ];

  let body = "";
  if (effectiveSection === "usurpacao") {
    body = '<section class="panel-card pact-section-panel"><div class="panel-header"><div><h2 class="section-title">RITUAIS DE USURPAÇÃO</h2><p class="section-sub">Progressões separadas por linhagem. O nível/afinidade de um tipo não altera os outros.</p></div>' +
      (hasUsurpations ? '<button id="btn-add-usurpation" type="button" class="btn btn-amber">+ Novo ritual</button>' : "") + '</div>' +
      '<div class="grid-3">' + families.map((family) => '<div class="field-group"><label>AFINIDADE ' + family.label + ' (0–10)</label><input type="number" min="0" max="10" data-usurp-affinity="' + family.key + '" value="' + character.usurpationAffinities[family.key as "natural" | "fragment" | "chain"] + '" /></div>').join("") + '</div>' +
      (hasUsurpations
        ? '<div class="item-list">' + usurpations.map((magic) => '<article class="list-card pact-ritual-card"><div class="grid-3"><div class="field-group"><label>RITUAL</label><input type="text" data-pact-ritual-field="name" data-ritual-id="' + magic.id + '" value="' + escapeHtml(magic.name) + '" /></div><div class="field-group"><label>LINHAGEM</label><select data-usurp-family="' + magic.id + '"><option value="Natural" ' + (!magic.ritualFamily || magic.ritualFamily === "Natural" ? "selected" : "") + '>Natural</option><option value="Fragmento" ' + (magic.ritualFamily === "Fragmento" ? "selected" : "") + '>Fragmento</option><option value="Corrente" ' + (magic.ritualFamily === "Corrente" ? "selected" : "") + '>Corrente</option></select></div><div class="field-group"><label>AFINIDADE DESTE RITUAL</label><input type="number" min="0" max="10" data-usurp-ritual-affinity="' + magic.id + '" value="' + (Number(magic.ritualAffinity) || 0) + '" /></div></div><div class="field-group"><label>CUSTO / EXECUÇÃO</label><input type="text" data-pact-ritual-field="cost" data-ritual-id="' + magic.id + '" value="' + escapeHtml(magic.cost) + '" /></div><div class="field-group"><label>EFEITO / REGRAS</label><textarea rows="5" data-pact-ritual-field="effect" data-ritual-id="' + magic.id + '">' + escapeHtml(magic.effect) + '</textarea></div><div class="power-card-actions"><button type="button" class="mini-d100" data-add-magic-combat="' + magic.id + '">⚔ Adicionar ao combate</button><button type="button" class="btn-danger-mini" data-delete-pact-ritual="' + magic.id + '">Remover ritual</button></div></article>').join("") + '</div>'
        : renderEmptyState({
            icon: "🔮",
            title: "Nenhum ritual de usurpação",
            description: "Registre rituais das linhagens Natural, Fragmento ou Corrente para acompanhar afinidade e efeitos.",
            action: { label: "+ Novo ritual", id: "btn-add-usurpation", className: "btn-dark" }
          })) + '</section>';
  } else if (effectiveSection === "sem-patrono") {
    body = '<section class="panel-card pact-section-panel"><div class="panel-header"><div><h2 class="section-title">PACTOS SEM PATRONO</h2><p class="section-sub">Registros antigos preservados. Vincule cada ritual a um patrono ou mantenha-o sem vínculo.</p></div>' +
      '<button type="button" class="btn btn-amber" data-pact-section="patronos">← Voltar aos patronos</button></div>' +
      '<div class="item-list">' + unlinked.map((magic) => renderPactRitual(magic, undefined, { linkSelect: true })).join("") + '</div></section>';
  } else {
    body = '<section class="pact-section-panel pact-patrons-wrap">' +
      '<div class="pact-patrons-toolbar"><div><h2 class="section-title">PATRONOS E VÍNCULOS</h2><p class="section-sub">Cada entidade tem nível, afinidade e limite próprios de rituais.</p></div>' +
      '<div class="panel-actions">' + (unlinked.length ? '<button type="button" class="btn btn-dark" data-pact-section="sem-patrono">📜 Sem patrono (' + unlinked.length + ')</button>' : "") +
      '<button id="btn-add-pact-patron" type="button" class="btn btn-amber">+ Adicionar patrono</button></div></div>' +
      (hasPatrons
        ? patronsHtml
        : renderEmptyState({
            icon: "👁",
            title: "Nenhum patrono cadastrado",
            description: "Adicione uma entidade infernal, feérica ou encarnada para registrar pactos e rituais.",
            action: { label: "+ Adicionar patrono", id: "btn-add-pact-patron" }
          })) +
      '</section>';
  }

  return '<section class="panel-card pact-header-card"><div class="panel-header"><div><h2 class="section-title">PACTOS, PATRONOS &amp; USURPAÇÃO</h2><p class="section-sub">Ocultismo: ' + occultValue + '% • Afinidade-base: ' + baseAffinity + ' • Pactos ativos: ' + activePacts + ' / ' + baseAffinity + '</p></div>' +
    '<button id="btn-roll-pact-occultism" type="button" class="btn btn-crimson">🎲 Testar Ocultismo (' + occultValue + '%)</button></div>' +
    '<div class="pact-kpi-row">' +
      '<span class="pact-kpi"><small>Ocultismo</small><strong>' + occultValue + '%</strong></span>' +
      '<span class="pact-kpi"><small>Afinidade-base</small><strong>' + baseAffinity + '</strong></span>' +
      '<span class="pact-kpi"><small>Pactos ativos</small><strong>' + activePacts + ' / ' + baseAffinity + '</strong></span>' +
      '<span class="pact-kpi"><small>Patronos</small><strong>' + character.pactPatrons.length + '</strong></span>' +
      '<span class="pact-kpi"><small>Usurpações</small><strong>' + usurpations.length + '</strong></span>' +
    '</div>' +
    '<p class="muted-desc">Afinidade-base = (Ocultismo + Persuasão + Educação) ÷ 40, arredondado para baixo. Cada patrono tem afinidade e nível próprios; o nível máximo de cada ritual é 2 × nível do patrono. Pactos ativos não devem passar da metade da afinidade com o patrono.</p>' +
    pactGuide +
    '<nav class="pact-section-tabs" aria-label="Seções de pactos">' + sectionTabs + '</nav>' +
    '</section>' + body;
}

function bindTabPactosEvents() {
  const occult = character.skills.find((skill) => skill.name === "Ocultismo" || skill.name === "Ocultismo & Eixos");
  document.getElementById("btn-roll-pact-occultism")?.addEventListener("click", () => rollD100Check("Ocultismo", occult ? getSkillTotal(occult, character) : 5));

  document.querySelectorAll<HTMLElement>("[data-pact-section]").forEach((element) => {
    element.addEventListener("click", () => {
      const next = element.dataset.pactSection;
      if (next === "patronos" || next === "sem-patrono" || next === "usurpacao") {
        pactSection = next;
        renderTabContent();
      }
    });
  });

  document.getElementById("btn-add-pact-patron")?.addEventListener("click", () => {
    const patron: PactPatronEntry = {
      id: "pat_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      name: "",
      type: "Infernal",
      level: 1,
      affinity: getBasePactAffinity(),
      payments: "",
      notes: ""
    };
    character.pactPatrons.push(patron);
    renderTabContent();
    scheduleSave();
    recordAudit("ADD", "Pactos", "Novo patrono cadastrado");
  });

  document.querySelectorAll<HTMLElement>("[data-patron-field]").forEach((element) => {
    const update = () => {
      const patron = character.pactPatrons.find((entry) => entry.id === element.dataset.patronId);
      if (!patron) return;
      const field = element.dataset.patronField as keyof PactPatronEntry;
      const value = (element as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement).value;
      if (field === "level") patron.level = Math.max(1, Math.min(5, Number(value) || 1));
      else if (field === "affinity") patron.affinity = Math.max(0, Math.min(10, Number(value) || 0));
      else if (field === "type") patron.type = value as PactPatronType;
      else if (field === "name" || field === "payments" || field === "notes") patron[field] = value;
      scheduleSave();
    };
    element.addEventListener("input", update);
    element.addEventListener("change", () => { update(); if (element.dataset.patronField === "level" || element.dataset.patronField === "type" || element.dataset.patronField === "affinity") renderTabContent(); });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-delete-patron]").forEach((button) => button.addEventListener("click", () => {
    const id = button.dataset.deletePatron || "";
    const patron = character.pactPatrons.find((entry) => entry.id === id);
    character.pactPatrons = character.pactPatrons.filter((entry) => entry.id !== id);
    character.magics.forEach((magic) => { if (magic.patronId === id) magic.patronId = ""; });
    renderTabContent();
    scheduleSave();
    recordAudit("REMOVE", "Pactos", "Patrono removido; rituais preservados sem vínculo: " + (patron?.name || "sem nome"));
  }));

  character.pactPatrons.forEach((patron) => {
    bindCatalogPicker({
      rootId: `pact-picker-${patron.id}`,
      searchId: `pact-search-${patron.id}`,
      pillAttr: "data-pact-group",
      cardAttr: "data-pact-card",
      addBtnId: `pact-add-${patron.id}`,
      onQueryChange: (value) => {
        const state = pactCatalogState.get(patron.id) || { query: "", group: "Todos", selectedId: "" };
        state.query = value;
        pactCatalogState.set(patron.id, state);
      },
      onPillChange: (value) => {
        const state = pactCatalogState.get(patron.id) || { query: "", group: "Todos", selectedId: "" };
        state.group = value || "Todos";
        state.selectedId = "";
        pactCatalogState.set(patron.id, state);
      },
      onSelect: (id) => {
        const state = pactCatalogState.get(patron.id) || { query: "", group: "Todos", selectedId: "" };
        state.selectedId = id;
        pactCatalogState.set(patron.id, state);
      },
      onAdd: () => {
        const state = pactCatalogState.get(patron.id);
        const power = POWER_CATALOG.find((entry) => entry.id === state?.selectedId);
        const currentPatron = character.pactPatrons.find((entry) => entry.id === patron.id);
        if (!power || !currentPatron) return;
        character.magics.push({ id: "mg_" + Date.now(), name: power.name, type: "Pacto", cost: power.cost, effect: power.effect, patronId: currentPatron.id, ritualLevel: 1, ritualCategory: power.tierOrDomain.toLocaleLowerCase("pt-BR").includes("melhoria") ? "Melhoria" : "Poder", ritualActive: true });
        renderTabContent();
        scheduleSave();
        recordAudit("ADD", "Pactos", 'Ritual "' + power.name + '" vinculado a ' + (currentPatron.name || currentPatron.type));
        showSimpleToast("Ritual adicionado", `${power.name} foi vinculado a ${currentPatron.name || currentPatron.type}.`);
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-add-manual-pact]").forEach((button) => button.addEventListener("click", () => {
    const patronId = button.dataset.addManualPact || "";
    character.magics.push({ id: "mg_" + Date.now(), name: "", type: "Pacto", cost: "", effect: "", patronId, ritualLevel: 1, ritualCategory: "Poder", ritualActive: true, ritualNotes: "" });
    renderTabContent();
    scheduleSave();
  }));

  document.querySelectorAll<HTMLElement>("[data-pact-ritual-field]").forEach((element) => {
    const update = () => {
      const magic = character.magics.find((entry) => entry.id === element.dataset.ritualId);
      if (!magic) return;
      const field = element.dataset.pactRitualField as "name" | "cost" | "effect" | "ritualCategory" | "ritualNotes";
      (magic as unknown as Record<string, unknown>)[field] = (element as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement).value;
      scheduleSave();
    };
    element.addEventListener("input", update);
    element.addEventListener("change", update);
  });

  document.querySelectorAll<HTMLInputElement>("[data-pact-ritual-level]").forEach((input) => input.addEventListener("change", () => {
    const magic = character.magics.find((entry) => entry.id === input.dataset.pactRitualLevel);
    if (!magic) return;
    const patron = character.pactPatrons.find((entry) => entry.id === magic.patronId);
    const max = patron ? getPatronMaxRitualLevel(patron) : 10;
    magic.ritualLevel = Math.max(1, Math.min(max || 1, Number(input.value) || 1));
    renderTabContent();
    scheduleSave();
  }));

  document.querySelectorAll<HTMLInputElement>("[data-pact-ritual-active]").forEach((input) => input.addEventListener("change", () => {
    const magic = character.magics.find((entry) => entry.id === input.dataset.pactRitualActive);
    if (!magic) return;
    magic.ritualActive = input.checked;
    renderTabContent();
    scheduleSave();
  }));

  document.querySelectorAll<HTMLButtonElement>("[data-add-magic-combat]").forEach((button) => button.addEventListener("click", () => {
    if (addMagicToCombat(button.dataset.addMagicCombat || "")) renderTabContent();
  }));

  document.querySelectorAll<HTMLButtonElement>("[data-delete-pact-ritual]").forEach((button) => button.addEventListener("click", () => {
    const id = button.dataset.deletePactRitual || "";
    character.magics = character.magics.filter((entry) => entry.id !== id);
    renderTabContent();
    scheduleSave();
    recordAudit("REMOVE", "Pactos & Usurpação", "Ritual removido");
  }));

  document.querySelectorAll<HTMLSelectElement>("[data-link-pact-ritual]").forEach((select) => select.addEventListener("change", () => {
    const magic = character.magics.find((entry) => entry.id === select.dataset.linkPactRitual);
    if (!magic) return;
    magic.patronId = select.value;
    renderTabContent();
    scheduleSave();
  }));

  document.getElementById("btn-add-usurpation")?.addEventListener("click", () => {
    character.magics.push({ id: "mg_" + Date.now(), name: "", type: "Usurpação", cost: "", effect: "", ritualFamily: "Natural", ritualAffinity: 0 });
    renderTabContent();
    scheduleSave();
  });

  document.querySelectorAll<HTMLInputElement>("[data-usurp-affinity]").forEach((input) => input.addEventListener("change", () => {
    const key = input.dataset.usurpAffinity as "natural" | "fragment" | "chain";
    character.usurpationAffinities[key] = Math.max(0, Math.min(10, Number(input.value) || 0));
    scheduleSave();
  }));

  document.querySelectorAll<HTMLSelectElement>("[data-usurp-family]").forEach((select) => select.addEventListener("change", () => {
    const magic = character.magics.find((entry) => entry.id === select.dataset.usurpFamily);
    if (!magic) return;
    magic.ritualFamily = select.value;
    renderTabContent();
    scheduleSave();
  }));

  document.querySelectorAll<HTMLInputElement>("[data-usurp-ritual-affinity]").forEach((input) => input.addEventListener("change", () => {
    const magic = character.magics.find((entry) => entry.id === input.dataset.usurpRitualAffinity);
    if (!magic) return;
    magic.ritualAffinity = Math.max(0, Math.min(10, Number(input.value) || 0));
    scheduleSave();
  }));
}

/* ---------------------------------------------------------
   ABA 7: MEIO-ENCARNADO & ENERGIA ELEMENTAL
--------------------------------------------------------- */
function getIncarnateVigor(): number {
  const vigor = character.skills.find((skill) => skill.name.trim().toLocaleLowerCase("pt-BR") === "vigor");
  return vigor ? getSkillTotal(vigor, character) : 0;
}

function getIncarnateBde(eeMaximum: number): string {
  const half = eeMaximum / 2;
  if (half >= 2 && half <= 60) return "-1";
  if (half >= 61 && half <= 65) return "0";
  if (half >= 66 && half <= 70) return "+1";
  if (half >= 80 && half <= 90) return "+1d4";
  if (half >= 91 && half <= 100) return "+1d6";
  if (half >= 71 && half <= 79) return "Faixa não definida (71–79)";
  return "Sem faixa definida";
}

const INCARNATE_ELEMENTS: Record<string, string[]> = {
  "Líquido": ["Água", "Sangue", "Ácido"],
  "Sólido": ["Pedra", "Metal", "Gelo", "Ossos", "Cristais"],
  "Energia": ["Fogo", "Relâmpago", "Luz", "Pecado"]
};

const INCARNATE_AREA_BANDS = [
  { cost: 0, label: "Alvo único — 1,5 m (1x1)" },
  { cost: 5, label: "Pequena — 3 m (raio 1,5 m)" },
  { cost: 10, label: "Média — 4,5 m (raio 2,25 m)" },
  { cost: 12, label: "Ampliada — 6 m (raio 3 m)" },
  { cost: 13, label: "Ampliada — 7,5 m (raio 3,75 m)" },
  { cost: 15, label: "Ampla — 9 m (raio 4,5 m)" },
  { cost: 18, label: "Ampliada — 10,5 m (raio 5,25 m)" },
  { cost: 20, label: "Grande — 12 m (raio 6 m)" }
];

const INCARNATE_DISTANCE_BANDS = [
  { cost: 0, label: "Até 1,5 m" },
  { cost: 1, label: "Até 3 m" },
  { cost: 3, label: "Até 9 m" },
  { cost: 6, label: "Até 18 m" },
  { cost: 9, label: "Até 27 m" },
  { cost: 13, label: "Até 36 m" },
  { cost: 17, label: "Até 45 m" }
];

const INCARNATE_DAMAGE_BANDS = [
  { ee: 1, damage: "1d4" },
  { ee: 2, damage: "1d6" },
  { ee: 4, damage: "1d8" },
  { ee: 5, damage: "1d10" },
  { ee: 8, damage: "2d6" },
  { ee: 10, damage: "2d8" },
  { ee: 20, damage: "3d8" },
  { ee: 30, damage: "4d8" },
  { ee: 40, damage: "4d10" },
  { ee: 50, damage: "5d10" },
  { ee: 60, damage: "5d10" }
];

function getIncarnateAttackStats(attack: CicatrizesCharacter["incarnateAttacks"][number]) {
  const areaIndex = Math.max(0, Math.min(INCARNATE_AREA_BANDS.length - 1, attack.areaBand || 0));
  const distanceIndex = Math.max(0, Math.min(INCARNATE_DISTANCE_BANDS.length - 1, attack.distanceBand || 0));
  let areaCost = INCARNATE_AREA_BANDS[areaIndex].cost;
  let distanceCost = INCARNATE_DISTANCE_BANDS[distanceIndex].cost;
  if (character.elementalStyle === "Líquido") areaCost = Math.max(0, areaCost - areaIndex);
  else if (character.elementalStyle === "Sólido") distanceCost = Math.max(0, distanceCost - distanceIndex);
  else if (character.elementalStyle === "Energia") {
    areaCost += areaIndex;
    distanceCost += distanceIndex;
  }
  const totalCost = Math.max(0, Math.floor(Number(attack.baseEE) || 0)) + areaCost + distanceCost;
  const baseEE = Math.max(0, Math.floor(Number(attack.baseEE) || 0));
  let damageIndex = -1;
  INCARNATE_DAMAGE_BANDS.forEach((band, index) => {
    if (baseEE >= band.ee) damageIndex = index;
  });
  const damagePenalty = areaIndex + Math.floor(distanceIndex / 2);
  const finalDamageIndex = Math.max(0, damageIndex - damagePenalty);
  const damage = damageIndex < 0 ? "Sem dano definido" : INCARNATE_DAMAGE_BANDS[finalDamageIndex].damage;
  return { areaCost, distanceCost, totalCost, damage, damagePenalty };
}

function getIncarnateAttackSkillValue(): number {
  const axis = (character.incarnateAxis || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const crafts = character.crafts.filter((entry) => entry.type === "Ofício");
  const matchingCraft = crafts.find((entry) => {
    const name = entry.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    return !!axis && (name === axis || name.includes(axis));
  });
  const genericCraft = crafts.find((entry) => entry.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes("pericia elemental"));
  const elementalCraft = matchingCraft || genericCraft;
  return elementalCraft ? getCraftTotal(elementalCraft, character) : character.attributes.CAR;
}

function renderTabEncarnado(): string {
  const vigor = getIncarnateVigor();
  const calculatedEE = Math.floor((vigor + character.attributes.CAR) / 2);
  character.elementalEnergyMax = calculatedEE;
  const bde = getIncarnateBde(calculatedEE);
  const style = character.elementalStyle;
  const elements = INCARNATE_ELEMENTS[style] || [];
  const elementalUnlocked = getUnlockedMagicGuides(character.feats, character.archetype).find((entry) => entry.kind === "elemental");
  const elementalGuide = renderMagicGuideDetails("elemental", { unlockedBy: elementalUnlocked?.unlockedBy });
  const attackCards = (character.incarnateAttacks || []).map((attack) => {
    const stats = getIncarnateAttackStats(attack);
    return `
      <article class="list-card incarnate-attack-card" data-inc-attack="${attack.id}">
        <div class="list-card-header">
          <strong>${escapeHtml(attack.name || "Ataque elemental sem nome")}</strong>
          <button type="button" class="btn-danger-mini" data-inc-attack-delete="${attack.id}">Excluir</button>
        </div>
        <div class="grid-3">
          <div class="field-group"><label>NOME DO ATAQUE</label><input type="text" data-inc-attack-field="name" data-inc-attack-id="${attack.id}" value="${escapeHtml(attack.name)}" placeholder="Ex.: Lança de fogo" /></div>
          <div class="field-group"><label>EE BASE GASTA</label><input type="number" min="0" step="1" data-inc-attack-field="baseEE" data-inc-attack-id="${attack.id}" value="${attack.baseEE}" /></div>
          <div class="field-group"><label>OBSERVAÇÕES</label><input type="text" data-inc-attack-field="notes" data-inc-attack-id="${attack.id}" value="${escapeHtml(attack.notes || "")}" placeholder="Alvo, condição, descrição..." /></div>
        </div>
        <div class="grid-2">
          <div class="field-group"><label>ÁREA DE EFEITO</label><select data-inc-attack-field="areaBand" data-inc-attack-id="${attack.id}">${INCARNATE_AREA_BANDS.map((band, index) => `<option value="${index}" ${index === statsAreaIndex(attack.areaBand) ? "selected" : ""}>${band.label} — ${band.cost} EE base</option>`).join("")}</select></div>
          <div class="field-group"><label>DISTÂNCIA MÁXIMA</label><select data-inc-attack-field="distanceBand" data-inc-attack-id="${attack.id}">${INCARNATE_DISTANCE_BANDS.map((band, index) => `<option value="${index}" ${index === statsDistanceIndex(attack.distanceBand) ? "selected" : ""}>${band.label} — ${band.cost} EE base</option>`).join("")}</select></div>
        </div>
        <div class="incarnate-attack-result">
          <span>Custo final: <strong>${stats.totalCost} EE</strong></span>
          <span>Dano: <strong>${stats.damage}</strong></span>
          <span>Faixas reduzidas: <strong>${stats.damagePenalty}</strong></span>
          <small>Custos após ajuste do estilo elemental. O dano usa a EE base do ataque; área e distância reduzem faixas conforme o manual.</small>
        </div>
      </article>`;
  }).join("");

  const recovery = style === "Líquido"
    ? `<div class="incarnate-recovery-rule"><strong>Regenerar — recuperação natural</strong><p>A cada hora sem usar EE, durante descanso de qualquer tipo: recupera 1d10 + ⌊EE máxima ÷ 20⌋ EE.</p></div>`
    : style === "Sólido"
      ? `<div class="incarnate-recovery-rule"><strong>Absorver — fontes naturais do elemento</strong><p>Fonte 1: ação padrão, 1d6 EE. Fonte 2: 1 minuto, 3d6 EE. Fonte 3: 1 hora, 4d10 EE. Não absorve energia de fontes mágicas.</p></div>`
      : style === "Energia"
        ? `<div class="incarnate-recovery-rule"><strong>Regenerar</strong><p>A cada hora sem usar EE, durante descanso de qualquer tipo: recupera 1d10 + ⌊EE máxima ÷ 20⌋ EE.</p><strong>Absorver</strong><p>Fonte 1: ação padrão, 1d6 EE. Fonte 2: 1 minuto, 3d6 EE. Fonte 3: 1 hora, 4d10 EE. Apenas fontes naturais compatíveis; fontes mágicas não podem ser absorvidas.</p></div>`
        : `<p class="section-sub">Escolha o Estilo Elemental para exibir as formas de recuperação aplicáveis.</p>`;

  return `
    ${elementalGuide}
    <section class="panel-card">
      <div class="panel-header">
        <div><h2 class="section-title">MEIO-ENCARNADO — ENERGIA ELEMENTAL</h2><p class="section-sub">Reserva, elemento, estilo, BDE e recuperação conforme o Manual dos Mercenários v0.9.</p></div>
        <button id="btn-roll-encarnado" type="button" class="btn btn-crimson">🎲 Testar Controle Elemental (CAR ${character.attributes.CAR}%)</button>
      </div>
      <div class="grid-4">
        <div class="field-group"><label>VIGOR (PERÍCIA FINAL)</label><input type="number" value="${vigor}" disabled /></div>
        <div class="field-group"><label>CARISMA</label><input type="number" value="${character.attributes.CAR}" disabled /></div>
        <div class="field-group"><label>EE MÁXIMA — (VIGOR + CAR) ÷ 2</label><input id="enc-ee-max" type="number" value="${calculatedEE}" disabled /></div>
        <div class="field-group"><label>EE ATUAL</label><input id="enc-ee-cur" type="number" min="0" max="${calculatedEE}" value="${character.elementalEnergyCurrent}" /></div>
      </div>
      <div class="grid-3" style="margin-top:10px">
        <div class="field-group"><label>ESTILO ELEMENTAL</label><select id="enc-style"><option value="">Selecione...</option>${["Líquido","Sólido","Energia"].map((value) => `<option value="${value}" ${style === value ? "selected" : ""}>${value}</option>`).join("")}</select></div>
        <div class="field-group"><label>ELEMENTO</label><select id="enc-axis" ${elements.length ? "" : "disabled"}><option value="">Selecione o estilo primeiro...</option>${elements.map((value) => `<option value="${value}" ${character.incarnateAxis === value ? "selected" : ""}>${value}</option>`).join("")}</select></div>
        <div class="field-group"><label>SOBRECARGA / CORRUPÇÃO</label><input id="enc-corrupt" type="number" min="0" value="${character.incarnateCorruption}" /></div>
      </div>
      <div class="incarnate-bde-row"><div><span class="section-sub">BÔNUS DE DANO ELEMENTAL</span><strong>${bde}</strong></div><small>Base: EE máxima ÷ 2 = ${(calculatedEE / 2).toLocaleString("pt-BR")}.</small></div>
      ${bde.includes("não definida") || bde === "Sem faixa definida" ? '<p class="incarnate-rule-warning">O manual v0.9 não define BDE para essa faixa. O valor não será presumido.</p>' : ""}
      <p class="section-sub">A EE máxima é recalculada automaticamente com a Perícia Vigor final e CAR. Ajuste a EE atual conforme o gasto e a recuperação durante a sessão.</p>
    </section>

    <section class="panel-card">
      <div class="panel-header"><div><h2 class="section-title">RECUPERAÇÃO DE EE</h2><p class="section-sub">O estilo determina qual recuperação está disponível.</p></div></div>
      ${recovery}
    </section>

    <section class="panel-card">
      <div class="panel-header"><div><h2 class="section-title">PERÍCIA ELEMENTAL</h2><p class="section-sub">A perícia correspondente ao elemento escolhido é usada nos ataques de magia inata.</p></div></div>
      <p class="section-sub">O Meio-Encarnado recebe a Perícia Elemental do elemento escolhido. Todos os ataques desse elemento são testes dessa perícia contra a Defesa do alvo.</p>
      <p class="section-sub">Ao adquirir essa capacidade durante a campanha, os pontos recebidos para a perícia são ⌊(CAR + Vigor) ÷ 4⌋ = <strong>${Math.floor((character.attributes.CAR + vigor) / 4)}</strong>. Na criação, distribua os PPP conforme as regras normais.</p>
      <p class="section-sub">Atributo-chave da Perícia Elemental: <strong>Carisma (CAR)</strong>. Os testes de ataques elementais utilizam a perícia do elemento escolhido, com CAR como atributo associado.</p>
    </section>

    <section class="panel-card">
      <div class="panel-header"><div><h2 class="section-title">ATAQUES ELEMENTAIS — PRESETS</h2><p class="section-sub">Salve configurações recorrentes de gasto, área e distância para calcular custo e dano.</p></div>${attackCards ? '<button id="btn-add-inc-attack" type="button" class="btn btn-dark">+ Novo ataque</button>' : ''}</div>
      ${attackCards
        ? attackCards
        : renderEmptyState({
            icon: "🔥",
            title: "Nenhum ataque elemental",
            description: "Crie presets de gasto, área e distância para calcular custo e dano dos seus ataques.",
            action: { label: "+ Novo ataque", id: "btn-add-inc-attack", className: "btn-dark" }
          })}
    </section>


  `;
}

function statsAreaIndex(value: number): number {
  return Math.max(0, Math.min(INCARNATE_AREA_BANDS.length - 1, Number(value) || 0));
}
function statsDistanceIndex(value: number): number {
  return Math.max(0, Math.min(INCARNATE_DISTANCE_BANDS.length - 1, Number(value) || 0));
}

function bindTabEncarnadoEvents() {
  document.getElementById("btn-roll-encarnado")?.addEventListener("click", () => {
    rollD100Check("Controle Elemental (Meio-Encarnado)", character.attributes.CAR);
  });

  const currentInput = document.getElementById("enc-ee-cur") as HTMLInputElement | null;
  currentInput?.addEventListener("input", () => {
    character.elementalEnergyCurrent = Math.max(0, Math.floor(Number(currentInput.value) || 0));
    scheduleSave();
  });
  const corruptInput = document.getElementById("enc-corrupt") as HTMLInputElement | null;
  corruptInput?.addEventListener("input", () => {
    character.incarnateCorruption = Math.max(0, Math.floor(Number(corruptInput.value) || 0));
    scheduleSave();
  });

  const styleInput = document.getElementById("enc-style") as HTMLSelectElement | null;
  styleInput?.addEventListener("change", () => {
    character.elementalStyle = styleInput.value;
    const allowed = INCARNATE_ELEMENTS[styleInput.value] || [];
    if (!allowed.includes(character.incarnateAxis)) character.incarnateAxis = "";
    renderTabContent();
    scheduleSave();
  });
  const axisInput = document.getElementById("enc-axis") as HTMLSelectElement | null;
  axisInput?.addEventListener("change", () => {
    character.incarnateAxis = axisInput.value;
    scheduleSave();
  });

  document.getElementById("btn-add-inc-attack")?.addEventListener("click", () => {
    character.incarnateAttacks.push({
      id: `inc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: "",
      baseEE: 1,
      areaBand: 0,
      distanceBand: 0,
      notes: ""
    });
    renderTabContent();
    scheduleSave();
  });

  document.querySelectorAll<HTMLElement>("[data-inc-attack-field]").forEach((element) => {
    const input = element as HTMLInputElement | HTMLSelectElement;
    const id = input.dataset.incAttackId || "";
    const field = input.dataset.incAttackField as "name" | "baseEE" | "areaBand" | "distanceBand" | "notes";
    input.addEventListener("change", () => {
      const attack = character.incarnateAttacks.find((entry) => entry.id === id);
      if (!attack) return;
      if (field === "name" || field === "notes") attack[field] = input.value;
      else attack[field] = Math.max(0, Math.floor(Number(input.value) || 0));
      renderTabContent();
      scheduleSave();
    });
  });
  document.querySelectorAll<HTMLElement>("[data-inc-attack-delete]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.incAttackDelete || "";
      character.incarnateAttacks = character.incarnateAttacks.filter((entry) => entry.id !== id);
      renderTabContent();
      scheduleSave();
    });
  });


}

/* ---------------------------------------------------------
   ABA 8: ITENS & MONTARIA (LISTA ABERTA DE ESCOLHA + CAMPOS POR TIPO)
--------------------------------------------------------- */
function renderItemSpecificFields(it: ItemEntry): string {
  if (it.itemType === "Arma") {
    const activeTraits = it.traits || [];
    const normalizedWeaponName = (value: string) => value
      .normalize("NFD")
      .replace(/[\\u0300-\\u036f]/g, "")
      .toLowerCase()
      .replace(/\\([^)]*\\)/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
    const catalogItem = ITEM_CATALOG.find((catalogEntry) => catalogEntry.id === it.weaponConfigId) ??
      ITEM_CATALOG.find((catalogEntry) => normalizedWeaponName(catalogEntry.name) === normalizedWeaponName(it.name)) ??
      ITEM_CATALOG.find((catalogEntry) => {
        const catalogName = normalizedWeaponName(catalogEntry.name);
        const itemName = normalizedWeaponName(it.name);
        return catalogEntry.itemType === "Arma" && itemName.length > 3 &&
          (catalogName.startsWith(itemName) || itemName.startsWith(catalogName));
      });
    const weaponConfig = getWeaponConfiguration(it.weaponConfigId || catalogItem?.id, it.name || catalogItem?.name);
    const abilityOptions = weaponConfig?.abilities ?? [];
    const learnedFirst = it.weaponAbility1 || "";
    const learnedSecond = it.weaponAbility2 || "";
    const abilityCards = abilityOptions.length === 2
      ? abilityOptions.map((option) => {
          const isFirst = learnedFirst === option.name;
          const isSecond = learnedSecond === option.name;
          const status = isFirst ? "ESCOLHIDA PRIMEIRO" : isSecond ? "ESCOLHIDA SEGUNDO" : "NÃO APRENDIDA";
          return `
            <div class="field-group weapon-ability-card ${isFirst || isSecond ? "is-learned" : ""}">
              <label>HABILIDADE INDIVIDUAL</label>
              <strong>${escapeHtml(option.name)}</strong>
              <p class="weapon-ability-preview">${escapeHtml(option.effect)}</p>
              <p class="section-sub weapon-ability-status">${status}</p>
              <div class="weapon-ability-actions">
                <button type="button" class="btn-secondary" data-weapon-ability-choice="first" data-weapon-ability-name="${escapeHtml(option.name)}" data-it-id="${it.id}" aria-pressed="${isFirst}">${isFirst ? "✓ 1ª habilidade (60+)" : "Escolher primeiro — 60+"}</button>
                <button type="button" class="btn-secondary" data-weapon-ability-choice="second" data-weapon-ability-name="${escapeHtml(option.name)}" data-it-id="${it.id}" aria-pressed="${isSecond}" ${!learnedFirst || isFirst ? "disabled" : ""}>${isSecond ? "✓ 2ª habilidade (80+)" : "Escolher segundo — 80+"}</button>
              </div>
            </div>
          `;
        }).join("")
      : `<div class="field-group"><label>HABILIDADES INDIVIDUAIS</label><p class="section-sub">Não foi possível localizar as duas habilidades desta arma no cadastro do manual.</p></div>`;
    const traitsChecks = WEAPON_TRAITS_LIST.map((tr) => {
      const isChecked = activeTraits.includes(tr);
      return `
        <label class="trait-check ${isChecked ? "checked" : ""}">
          <input type="checkbox" data-it-trait="${escapeHtml(tr)}" data-it-id="${it.id}" ${isChecked ? "checked" : ""} />
          <span>${escapeHtml(tr)}</span>
        </label>
      `;
    }).join("");

    return `
      <div class="grid-4">
        <div class="field-group">
          <label>DANO DA ARMA</label>
          <input type="text" data-it-field="damage" data-it-id="${it.id}" value="${escapeHtml(it.damage || "")}" placeholder="Ex: 1d8 + BD" />
        </div>
        <div class="field-group">
          <label>TIPO DE DANO</label>
          <input type="text" data-it-field="damageType" data-it-id="${it.id}" value="${escapeHtml(it.damageType || "")}" placeholder="Corte / Perfuração / Impacto" />
        </div>
        <div class="field-group">
          <label>ALCANCE</label>
          <input type="text" data-it-field="range" data-it-id="${it.id}" value="${escapeHtml(it.range || "")}" placeholder="Corpo a corpo / 24m" />
        </div>
        <div class="field-group">
          <label>ATRIBUTO BASE</label>
          <select data-it-field="weaponAttr" data-it-id="${it.id}">
            ${(["FOR", "DES", "CON", "INT", "EDU", "CAR", "FE", "TAM"] as AttributeKey[])
              .map((a) => `<option value="${a}" ${(it.weaponAttr || "FOR") === a ? "selected" : ""}>${a}</option>`)
              .join("")}
          </select>
        </div>
      </div>

      <div class="field-group">
        <label>HABILIDADES &amp; TRAÇOS DA ARMA (MARQUE OS APLICÁVEIS)</label>
        <div class="traits-grid">
          ${traitsChecks}
        </div>
      </div>

      <div class="grid-2 weapon-abilities-grid">
        ${abilityCards}
      </div>

      <div class="field-group weapon-family-ability-box">
        <label>HABILIDADE DE FAMÍLIA — 40+ DE ACERTO</label>
        <div class="weapon-family-ability-text">${escapeHtml(
          weaponConfig?.familyAbility || it.weaponFamilyAbility?.trim() || "Habilidade de família não cadastrada para esta arma."
        )}</div>
      </div>

      <section class="weapon-trait-help" aria-label="Descrição dos traços selecionados">
        <h3>O QUE FAZEM OS TRAÇOS SELECIONADOS</h3>
        ${
          activeTraits.length
            ? `<div class="weapon-trait-help-list">${activeTraits
                .map(
                  (trait) => `
                    <p class="weapon-trait-effect">
                      <strong>${escapeHtml(trait)}:</strong>
                      ${escapeHtml(WEAPON_TRAIT_EFFECTS[trait] ?? "Consulte a regra específica deste traço na descrição da arma.")}
                    </p>
                  `
                )
                .join("")}</div>`
            : `<p class="section-sub">Marque os traços acima para ver aqui a explicação de cada um.</p>`
        }
      </section>
    `;
  }

  if (it.itemType === "Armadura") {
    return `
      <div class="grid-5">
        <div class="field-group">
          <label>BÔNUS DE DEFESA</label>
          <input type="number" data-it-field="armorDefBonus" data-it-id="${it.id}" value="${it.armorDefBonus ?? 0}" />
        </div>
        <div class="field-group">
          <label>REDUÇÃO DE DANO (RD)</label>
          <input type="number" data-it-field="armorRD" data-it-id="${it.id}" value="${it.armorRD ?? 0}" />
        </div>
        <div class="field-group">
          <label>PENAL. INICIATIVA</label>
          <input type="number" data-it-field="armorInitPenalty" data-it-id="${it.id}" value="${it.armorInitPenalty ?? 0}" />
        </div>
        <div class="field-group">
          <label>PENAL. MOVIMENTO (m)</label>
          <input type="number" step="0.5" data-it-field="armorMovePenalty" data-it-id="${it.id}" value="${it.armorMovePenalty ?? 0}" />
        </div>
        <div class="field-group">
          <label>PENAL. FURTIVIDADE</label>
          <input type="number" data-it-field="armorStealthPenalty" data-it-id="${it.id}" value="${it.armorStealthPenalty ?? 0}" />
        </div>
      </div>
    `;
  }

  if (it.itemType === "Escudo") {
    return `
      <div class="grid-4">
        <div class="field-group">
          <label>BÔNUS DE DEFESA</label>
          <input type="number" data-it-field="shieldDefBonus" data-it-id="${it.id}" value="${it.shieldDefBonus ?? 0}" />
        </div>
        <div class="field-group">
          <label>PENAL. MOVIMENTO (m)</label>
          <input type="number" step="0.5" data-it-field="shieldMovePenalty" data-it-id="${it.id}" value="${it.shieldMovePenalty ?? 0}" />
        </div>
        <div class="field-group">
          <label>REAÇÃO DE BLOQUEIO</label>
          <input type="text" data-it-field="shieldBlockReaction" data-it-id="${it.id}" value="${escapeHtml(it.shieldBlockReaction || "")}" placeholder="Ex: Reação (10%): +3 Defesa" />
        </div>
        <div class="field-group">
          <label>HABILIDADE DA FAMÍLIA</label>
          <input type="text" data-it-field="shieldFamilyAbility" data-it-id="${it.id}" value="${escapeHtml(it.shieldFamilyAbility || "")}" placeholder="Ex: Habilidade (20%): Empurrão" />
        </div>
      </div>
    `;
  }

  if (it.itemType === "Notas") {
    const kind = it.noteKind || "Nota";
    const content = it.noteContent || "";
    return `
      <div class="grid-2">
        <div class="field-group">
          <label>TIPO DE DOCUMENTO</label>
          <select data-it-field="noteKind" data-it-id="${it.id}">
            ${["Carta", "Livro", "Diário", "Nota", "Outro"].map((option) => `<option value="${option}" ${kind === option ? "selected" : ""}>${option}</option>`).join("")}
          </select>
        </div>
        <div class="field-group">
          <label>VALOR DE REFERÊNCIA (PO) — DESMANCHE/FABRICAÇÃO</label>
          <input type="number" min="0" data-it-field="craftValuePo" data-it-id="${it.id}" value="${it.craftValuePo ?? 0}" />
        </div>
      </div>
      <div class="field-group">
        <label>CONTEÚDO ESCREVÍVEL / LEGÍVEL</label>
        <textarea class="resizable-description note-content-input" rows="6" data-it-field="noteContent" data-it-id="${it.id}" placeholder="Escreva aqui a carta, o livro, o diário ou a anotação...">${escapeHtml(content)}</textarea>
      </div>
      <details class="note-reader">
        <summary>📖 Modo leitura</summary>
        <div class="note-reader-body" data-note-reader="${escapeHtml(it.id)}">${content ? escapeHtml(content).replace(/\n/g, "<br>") : "<em>Documento em branco.</em>"}</div>
      </details>
    `;
  }

  return "";
}

function renderTransferPanel(): string {
  if (!tradeDraft) return "";
  const selectedItem = tradeDraft.kind === "item"
    ? character.items.find((item) => item.id === (tradeDraft as { kind: "item"; itemId: string }).itemId)
    : undefined;
  if (tradeDraft.kind === "item" && !selectedItem) return "";

  const playerTokens = partyRoster.filter((token) => token.kind === "PLAYER");
  const caravanTokens = partyRoster.filter((token) => token.kind === "CARAVAN");
  const optionOf = (token: { id: string; name: string }) =>
    `<option value="${escapeHtml(token.id)}">${escapeHtml(token.name)}</option>`;
  const playerOptions = playerTokens.length
    ? `<optgroup label="Jogadores">${playerTokens.map(optionOf).join("")}</optgroup>`
    : "";
  const caravanOptions = caravanTokens.length
    ? `<optgroup label="Caravana do grupo">${caravanTokens.map(optionOf).join("")}</optgroup>`
    : "";

  return `
    <div class="catalog-box" style="margin:10px 0; border-color:var(--gold-muted);">
      <div class="catalog-header">
        <span class="catalog-title">↗ TRANSFERÊNCIA PARA TOKEN / CARAVANA</span>
        <button id="btn-cancel-trade" type="button" class="btn btn-dark">Cancelar</button>
      </div>
      <div class="grid-3" style="align-items:end;">
        <div class="field-group">
          <label>ENVIAR PARA TOKEN OU CARAVANA</label>
          <select id="trade-recipient" ${partyRoster.length ? "" : "disabled"}>
            <option value="">Selecione um destino...</option>
            ${playerOptions}
            ${caravanOptions}
          </select>
        </div>
        ${tradeDraft.kind === "item" ? `
          <div class="field-group">
            <label>ITEM</label>
            <input type="text" value="${escapeHtml(selectedItem!.name)}" disabled />
          </div>
          <div class="field-group">
            <label>QUANTIDADE (DISPONÍVEL: ${selectedItem!.qty})</label>
            <input id="trade-quantity" type="number" min="1" max="${Math.max(1, selectedItem!.qty)}" step="1" value="1" />
          </div>
        ` : `
          <div class="field-group">
            <label>MOEDA</label>
            <select id="trade-coin">
              <option value="pl">PL ◆ — Peça de Platina (saldo: ${character.coins.pl ?? 0})</option>
              <option value="po">PO ● — Peça de Ouro (saldo: ${character.coins.po})</option>
              <option value="pp">PP ◐ — Peça de Prata (saldo: ${character.coins.pp})</option>
              <option value="pc">PC ○ — Peça de Cobre (saldo: ${character.coins.pc})</option>
            </select>
          </div>
          <div class="field-group">
            <label>QUANTIDADE</label>
            <input id="trade-quantity" type="number" min="1" step="1" value="1" />
          </div>
        `}
      </div>
      ${partyRoster.length ? "" : '<p class="section-sub">Nenhum token marcado como Jogador ou caravana foi encontrado na cena.</p>'}
      ${caravanTokens.length ? '<p class="section-sub">A caravana recebe itens e moedas no token de montaria (aba Caravana do grupo / Régua de Viagem).</p>' : ""}
      <div style="display:flex; justify-content:flex-end; margin-top:10px;">
        <button id="btn-confirm-trade" type="button" class="btn btn-amber" ${partyRoster.length ? "" : "disabled"}>Enviar</button>
      </div>
    </div>
  `;
}

async function refreshTradeParty(): Promise<void> {
  if (!obrReady) return;
  try {
    const [tokens, caravanTokens] = await Promise.all([
      OBR.scene.items.getItems((item: Item) =>
        item.layer === "CHARACTER" && Boolean(item.metadata[TOKEN_META_KEY])
      ),
      OBR.scene.items.getItems((item: Item) =>
        Boolean(item.metadata[CARAVAN_DATA_KEY] || item.metadata[CARAVAN_KEY] === true)
      )
    ]);
    const players = tokens.flatMap((token) => {
      const rawSheet = token.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
      if (!rawSheet) return [];
      const sheet = hydrateCharacter(rawSheet);
      if (sheet.characterType !== "PLAYER" || token.id === activeTokenId) return [];
      return [{
        id: token.id,
        name: token.name?.trim() || sheet.name?.trim() || "Token sem nome",
        role: "PLAYER",
        kind: "PLAYER" as const
      }];
    }).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    const seen = new Set(players.map((token) => token.id));
    const caravans = caravanTokens.flatMap((token) => {
      if (seen.has(token.id)) return [];
      const data = normalizeCaravanData(token.metadata[CARAVAN_DATA_KEY], token.id, token.name);
      return [{
        id: token.id,
        name: token.name?.trim() || data.name?.trim() || "Caravana do grupo",
        role: "CARAVAN",
        kind: "CARAVAN" as const
      }];
    }).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    partyRoster = [...players, ...caravans];
    if (currentTab === "itens" && tradeDraft) renderTabContent();
  } catch (error) {
    console.warn("[Cicatrizes] Não foi possível atualizar os destinos de transferência.", error);
  }
}

function openTradePanel(draft: TradeDraft): void {
  tradeDraft = draft;
  void refreshTradeParty();
  renderTabContent();
}

function caravanTransferNotes(item: ItemEntry): string {
  const damage = item.damage ? `Dano ${item.damage}${item.damageType ? ` (${item.damageType})` : ""}` : "";
  return [damage, ...(Array.isArray(item.traits) ? item.traits : []), item.notes || ""]
    .map(part => String(part || "").trim())
    .filter(Boolean)
    .join(" • ")
    .slice(0, 400);
}

/** Adiciona um item ou moedas aos dados da caravana no token de montaria. */
function applyCaravanTransfer(target: Item, itemToSend: ItemEntry | null, coinKey: TradeCoinKey | null, quantity: number): CaravanData {
  const data = normalizeCaravanData(target.metadata[CARAVAN_DATA_KEY], target.id, target.name || "Caravana do grupo");
  if (itemToSend) {
    const catalogId = String((itemToSend as unknown as { catalogId?: string }).catalogId || "").trim();
    data.items.push({
      id: `caravan_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      name: String(itemToSend.name || "Item").slice(0, 120),
      qty: Math.max(1, Math.min(999, Math.floor(quantity) || 1)),
      notes: caravanTransferNotes(itemToSend),
      ...(catalogId ? { catalogId: catalogId.slice(0, 120) } : {}),
      itemData: JSON.parse(JSON.stringify(itemToSend)) as Record<string, unknown>
    });
  } else if (coinKey) {
    data.coins[coinKey] = Math.min(99999999, Number(data.coins[coinKey] || 0) + quantity);
  }
  data.updatedAt = Date.now();
  target.metadata[CARAVAN_KEY] = true;
  target.metadata[CARAVAN_DATA_KEY] = JSON.parse(JSON.stringify(data));
  return data;
}

async function sendTrade(): Promise<void> {
  if (!obrReady || !tradeDraft) {
    showSimpleToast("Transferência indisponível", "Entre em uma sala do Owlbear para enviar itens ou dinheiro.");
    return;
  }

  const recipientTokenId = (document.getElementById("trade-recipient") as HTMLSelectElement | null)?.value || "";
  if (!recipientTokenId || recipientTokenId === activeTokenId) {
    showSimpleToast("Escolha outro token", "Selecione um token diferente do token de origem.");
    return;
  }

  const quantity = Math.floor(Number((document.getElementById("trade-quantity") as HTMLInputElement | null)?.value));
  if (!Number.isFinite(quantity) || quantity < 1) {
    showSimpleToast("Quantidade inválida", "Informe uma quantidade inteira maior que zero.");
    return;
  }

  const recipient = partyRoster.find((token) => token.id === recipientTokenId);
  if (!recipient) {
    showSimpleToast("Destino indisponível", "Atualize a lista e selecione um token de Jogador ou uma caravana.");
    return;
  }

  let coinKey: TradeCoinKey | null = null;
  let itemToSend: ItemEntry | null = null;
  const sourceItemId = tradeDraft.kind === "item" ? tradeDraft.itemId : null;
  const draftSnapshot = tradeDraft;
  if (draftSnapshot.kind === "item") {
    const item = character.items.find((entry) => entry.id === sourceItemId);
    if (!item) return;
    if (quantity > item.qty) {
      showSimpleToast("Quantidade indisponível", `Você possui apenas ${item.qty} unidade(s) desse item.`);
      return;
    }
    itemToSend = {
      ...item,
      id: `trade_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      qty: quantity,
      equipped: false,
      traits: item.traits ? [...item.traits] : undefined
    };
  } else {
    coinKey = (document.getElementById("trade-coin") as HTMLSelectElement | null)?.value as TradeCoinKey;
    if (!(["po", "pl", "pp", "pc"] as string[]).includes(coinKey)) return;
    const balance = Number(character.coins[coinKey] ?? 0);
    if (quantity > balance) {
      showSimpleToast("Saldo insuficiente", `Você possui apenas ${balance} unidade(s) dessa moeda.`);
      return;
    }
  }

  const deductSource = (drafts: Item[]) => {
    if (!activeTokenId) return;
    const source = drafts.find((draft) => draft.id === activeTokenId);
    if (!source) throw new Error("Token de origem não encontrado.");
    const latestSource = hydrateCharacter(source.metadata[TOKEN_META_KEY] as CicatrizesCharacter);
    if (itemToSend && sourceItemId) {
      const sourceItem = latestSource.items.find((entry) => entry.id === sourceItemId);
      if (!sourceItem || sourceItem.qty < quantity) throw new Error("O inventário de origem foi alterado. Atualize a ficha e tente novamente.");
      sourceItem.qty -= quantity;
      if (sourceItem.qty <= 0) latestSource.items = latestSource.items.filter((entry) => entry.id !== sourceItem.id);
    } else if (coinKey) {
      const currentBalance = Number(latestSource.coins[coinKey] || 0);
      if (currentBalance < quantity) throw new Error("O saldo de origem foi alterado. Atualize a ficha e tente novamente.");
      latestSource.coins[coinKey] = currentBalance - quantity;
    }
    source.metadata[TOKEN_META_KEY] = JSON.parse(JSON.stringify(latestSource));
  };

  try {
    const ids = activeTokenId ? [recipientTokenId, activeTokenId] : [recipientTokenId];
    await OBR.scene.items.updateItems(ids, (drafts) => {
      const target = drafts.find((draft) => draft.id === recipientTokenId);
      if (!target) throw new Error(recipient.kind === "CARAVAN" ? "Token da caravana não encontrado." : "Token de destino não encontrado.");
      if (recipient.kind === "CARAVAN") {
        if (!target.metadata[CARAVAN_DATA_KEY] && target.metadata[CARAVAN_KEY] !== true) {
          throw new Error("A caravana não está mais disponível neste token.");
        }
        applyCaravanTransfer(target as unknown as Item, itemToSend, coinKey, quantity);
        deductSource(drafts);
        return;
      }
      const rawTarget = target.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
      if (!rawTarget) throw new Error("A ficha do token de destino não foi encontrada.");
      const targetCharacter = hydrateCharacter(rawTarget);
      if (targetCharacter.characterType !== "PLAYER") throw new Error("O token de destino não está marcado como Jogador.");

      if (itemToSend) {
        targetCharacter.items.push({
          ...itemToSend,
          id: `${itemToSend.id}_received`,
          qty: quantity,
          equipped: false,
          traits: itemToSend.traits ? [...itemToSend.traits] : []
        });
      } else if (coinKey) {
        targetCharacter.coins[coinKey] = Number(targetCharacter.coins[coinKey] || 0) + quantity;
      }
      target.metadata[TOKEN_META_KEY] = JSON.parse(JSON.stringify(targetCharacter));
      deductSource(drafts);
    });

    if (activeTokenId) {
      const sourceTokens = await OBR.scene.items.getItems([activeTokenId]);
      if (sourceTokens[0]?.metadata[TOKEN_META_KEY]) character = hydrateCharacter(sourceTokens[0].metadata[TOKEN_META_KEY] as CicatrizesCharacter);
    } else if (itemToSend && sourceItemId) {
      const sourceItem = character.items.find((entry) => entry.id === sourceItemId);
      if (sourceItem) {
        sourceItem.qty -= quantity;
        if (sourceItem.qty <= 0) character.items = character.items.filter((entry) => entry.id !== sourceItem.id);
      }
      saveLocalSheet(character);
    } else if (coinKey) {
      character.coins[coinKey] = Number(character.coins[coinKey] || 0) - quantity;
      saveLocalSheet(character);
    }

    const destinationLabel = recipient.kind === "CARAVAN" ? `a caravana "${recipient.name}"` : `o token "${recipient.name}"`;
    if (itemToSend) {
      recordAudit("REMOVE", "Inventário", `Enviou ${quantity}x ${itemToSend.name} para ${destinationLabel}.`);
      showSimpleToast(recipient.kind === "CARAVAN" ? "Item enviado à caravana" : "Item enviado", `${quantity}x ${itemToSend.name} enviado para ${destinationLabel}.`);
    } else if (coinKey) {
      const labels: Record<TradeCoinKey, string> = { pl: "PL ◆", po: "PO ●", pp: "PP ◐", pc: "PC ○" };
      recordAudit("REMOVE", "Moedas", `Enviou ${quantity} ${labels[coinKey]} para ${destinationLabel}.`);
      showSimpleToast(recipient.kind === "CARAVAN" ? "Dinheiro enviado à caravana" : "Dinheiro enviado", `${quantity} ${labels[coinKey]} enviado para ${destinationLabel}.`);
    }

    tradeDraft = null;
    await refreshSceneTokens();
    renderTabContent();
  } catch (error) {
    // Jogadores sem permissão para editar o token da caravana podem pedir ao Mestre para aplicar a transferência.
    if (recipient.kind === "CARAVAN" && playerRole !== "GM" && (itemToSend || coinKey)) {
      try {
        await OBR.broadcast.sendMessage(CARAVAN_TRANSFER_CHANNEL, {
          kind: "caravan-transfer-request",
          transactionId: `ct_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          recipientTokenId,
          recipientName: recipient.name,
          sourceTokenId: activeTokenId || "",
          sourceItemId: sourceItemId || "",
          transferKind: itemToSend ? "item" : "money",
          item: itemToSend ? JSON.parse(JSON.stringify(itemToSend)) : null,
          coin: coinKey,
          quantity,
          fromCharacterName: character.name || "Personagem",
          senderId: EXTENSION_INSTANCE_ID
        });
        showSimpleToast("Transferência encaminhada", `Pedido enviado ao Mestre para entregar à caravana "${recipient.name}".`);
        tradeDraft = null;
        renderTabContent();
        return;
      } catch {
        /* cai no aviso padrão abaixo */
      }
    }
    console.error("[Cicatrizes] Falha ao enviar transferência.", error);
    showSimpleToast("Falha na transferência", error instanceof Error ? error.message : "Não foi possível atualizar o destino. Nenhum valor foi descontado.");
  }
}

/** Mestre consolida uma transferência para caravana pedida por um jogador sem permissão direta. */
async function receiveCaravanTransfer(raw: unknown): Promise<void> {
  const message = raw as {
    kind?: string;
    transactionId?: string;
    recipientTokenId?: string;
    recipientName?: string;
    sourceTokenId?: string;
    sourceItemId?: string;
    transferKind?: "item" | "money";
    item?: ItemEntry | null;
    coin?: TradeCoinKey | null;
    quantity?: number;
    fromCharacterName?: string;
    senderId?: string;
  } | undefined;
  if (!message || typeof message !== "object") return;
  if (message.kind === "caravan-transfer-done") {
    if (message.sourceTokenId && activeTokenId === message.sourceTokenId && obrReady) {
      try {
        await refreshSceneTokens();
        if (currentTab === "itens") renderTabContent();
      } catch { /* ignora */ }
    }
    return;
  }
  if (message.kind !== "caravan-transfer-request" || playerRole !== "GM" || !obrReady) return;
  if (message.senderId === EXTENSION_INSTANCE_ID) return;
  const recipientTokenId = String(message.recipientTokenId || "");
  const sourceTokenId = String(message.sourceTokenId || "");
  const quantity = Math.floor(Number(message.quantity));
  if (!recipientTokenId || !sourceTokenId || !Number.isFinite(quantity) || quantity < 1) return;
  const coinKey = message.coin && (["po", "pl", "pp", "pc"] as string[]).includes(message.coin) ? message.coin as TradeCoinKey : null;
  const item = message.transferKind === "item" && message.item ? message.item as ItemEntry : null;
  if (!item && !coinKey) return;
  try {
    await OBR.scene.items.updateItems([recipientTokenId, sourceTokenId], (drafts) => {
      const target = drafts.find((draft) => draft.id === recipientTokenId);
      const source = drafts.find((draft) => draft.id === sourceTokenId);
      if (!target) throw new Error("Token da caravana não encontrado.");
      if (!source) throw new Error("Token de origem não encontrado.");
      if (!target.metadata[CARAVAN_DATA_KEY] && target.metadata[CARAVAN_KEY] !== true) throw new Error("A caravana não está mais disponível neste token.");
      const latestSource = hydrateCharacter(source.metadata[TOKEN_META_KEY] as CicatrizesCharacter);
      if (item) {
        const sourceItemId = String(message.sourceItemId || item.id || "");
        const sourceItem = latestSource.items.find((entry) => entry.id === sourceItemId) || latestSource.items.find((entry) => entry.name === item.name);
        if (!sourceItem || sourceItem.qty < quantity) throw new Error("O inventário de origem não possui mais a quantidade pedida.");
        sourceItem.qty -= quantity;
        if (sourceItem.qty <= 0) latestSource.items = latestSource.items.filter((entry) => entry.id !== sourceItem.id);
        applyCaravanTransfer(target, item, null, quantity);
      } else if (coinKey) {
        const balance = Number(latestSource.coins[coinKey] || 0);
        if (balance < quantity) throw new Error("O saldo de origem não possui mais a quantidade pedida.");
        latestSource.coins[coinKey] = balance - quantity;
        applyCaravanTransfer(target, null, coinKey, quantity);
      }
      source.metadata[TOKEN_META_KEY] = JSON.parse(JSON.stringify(latestSource));
    });
    await refreshSceneTokens();
    const labels: Record<TradeCoinKey, string> = { pl: "PL ◆", po: "PO ●", pp: "PP ◐", pc: "PC ○" };
    const detail = item ? `${quantity}x ${item.name}` : `${quantity} ${labels[coinKey!]}`;
    showSimpleToast("Transferência à caravana aplicada", `${message.fromCharacterName || "Jogador"} enviou ${detail} para "${message.recipientName || "Caravana"}".`);
    try {
      await OBR.broadcast.sendMessage(CARAVAN_TRANSFER_CHANNEL, { kind: "caravan-transfer-done", sourceTokenId, transactionId: message.transactionId }, { destination: "LOCAL" });
    } catch { /* ignora */ }
    if (currentTab === "itens" && tradeDraft) renderTabContent();
  } catch (error) {
    console.error("[Cicatrizes] Falha ao aplicar transferência de caravana pedida por jogador:", error);
  }
}

async function receiveTrade(raw: unknown): Promise<void> {
  const message = raw as {
    transactionId?: string;
    toPlayerId?: string;
    kind?: "item" | "money";
    item?: ItemEntry;
    coin?: TradeCoinKey;
    amount?: number;
    fromPlayerName?: string;
    fromCharacterName?: string;
  } | undefined;
  if (!message || message.toPlayerId !== OBR.player.id || !message.transactionId) return;

  try {
    let targetTokenId: string | null = null;
    const tokens = await OBR.scene.items.getItems((item: Item) =>
      item.layer === "CHARACTER" && Boolean(item.metadata[TOKEN_META_KEY])
    );
    const owned = tokens.find((token) => {
      const rawSheet = token.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
      if (!rawSheet) return false;
      const sheet = hydrateCharacter(rawSheet);
      return sheet.characterType === "PLAYER"
        && Boolean(playerName)
        && sheet.player.trim().toLowerCase() === playerName.trim().toLowerCase();
    });
    if (!owned) {
      console.warn("[Cicatrizes] Transferência recebida sem token de jogador vinculado ao participante.", {
        playerName,
        transactionId: message.transactionId
      });
      showSimpleToast(
        "Token de jogador não encontrado",
        "Marque um token como Jogador e confira se o campo Jogador da ficha corresponde ao nome do participante no Owlbear. O item/dinheiro não foi aplicado."
      );
      return;
    }
    targetTokenId = owned.id;

    const targetToken = tokens.find((entry) => entry.id === targetTokenId);
    if (!targetToken) return;
    const targetCharacter = hydrateCharacter(targetToken.metadata[TOKEN_META_KEY] as CicatrizesCharacter);

    if (message.kind === "item" && message.item) {
      targetCharacter.items.push({
        ...message.item,
        id: `${message.transactionId}_received`,
        qty: Math.max(1, Math.floor(Number(message.item.qty) || 1)),
        equipped: false,
        traits: message.item.traits ? [...message.item.traits] : []
      });
    } else if (message.kind === "money" && message.coin && ["po", "pl", "pp", "pc"].includes(message.coin)) {
      const amount = Math.floor(Number(message.amount));
      if (!Number.isFinite(amount) || amount < 1) return;
      targetCharacter.coins[message.coin] = Number(targetCharacter.coins[message.coin] || 0) + amount;
    } else {
      return;
    }

    if (targetTokenId) {
      await OBR.scene.items.updateItems([targetTokenId], (items) => {
        for (const item of items) item.metadata[TOKEN_META_KEY] = JSON.parse(JSON.stringify(targetCharacter));
      });
      if (activeTokenId === targetTokenId) character = targetCharacter;
      await refreshSceneTokens();
    } else {
      saveLocalSheet(targetCharacter);
      if (!activeTokenId) {
        character = targetCharacter;
        renderAll();
      }
    }

    const detail = message.kind === "item"
      ? `${message.item?.qty || 1}x ${message.item?.name || "item"}`
      : `${message.amount} ${String(message.coin || "").toUpperCase()}`;
    showSimpleToast("Transferência recebida", `${detail} recebido de ${message.fromCharacterName || message.fromPlayerName || "outro jogador"}.`);
  } catch (error) {
    console.error("[Cicatrizes] Falha ao receber transferência.", error);
    showSimpleToast("Erro ao receber", "A transferência chegou, mas não foi possível atualizar a ficha. Avise o Mestre.");
  }
}

function getCatalogItemPickerEntry(it: CatalogItem): CatalogPickerEntry {
  const traits = it.weaponData?.traits || [];
  const cleanValue = (value?: string) => {
    const text = String(value || "").trim();
    return /^[-–—\s]+$/.test(text) ? "" : text;
  };
  const price = cleanValue(it.price);
  const weight = cleanValue(it.weight);
  const charges = cleanValue(it.charges);
  const detailTags: string[] = [it.subcategory];
  if (weight) detailTags.push(`Peso: ${weight}`);
  if (price) detailTags.push(`Preço: ${price}`);
  if (charges) detailTags.push(`Cargas/Doses: ${charges}`);
  const weightPrice = [price, weight].filter(Boolean).join(" • ");
  const withTail = (head: string) => [head, weightPrice].filter(Boolean).join(" • ");
  let meta = withTail(it.subcategory);
  if (it.itemType === "Arma" && it.weaponData) {
    meta = withTail(`Dano ${it.weaponData.damage} (${it.weaponData.damageType})`);
    detailTags.push(`Dano: ${it.weaponData.damage} (${it.weaponData.damageType})`);
    detailTags.push(`Alcance: ${it.weaponData.range}`);
    detailTags.push(`Atributo: ${it.weaponData.attr}`);
    if (traits.length) detailTags.push(`Traços: ${traits.join(", ")}`);
  } else if (it.itemType === "Armadura" && it.armorData) {
    meta = withTail(`+${it.armorData.defBonus} Defesa • RD ${it.armorData.rd}`);
    detailTags.push(`Defesa +${it.armorData.defBonus}`, `RD ${it.armorData.rd}`);
    detailTags.push(`Penal. Iniciativa ${it.armorData.initPenalty}`, `Movimento ${it.armorData.movePenalty} m`, `Furtividade ${it.armorData.stealthPenalty}`);
  } else if (it.itemType === "Escudo" && it.shieldData) {
    meta = withTail(`+${it.shieldData.defBonus} Defesa`);
    detailTags.push(`Defesa +${it.shieldData.defBonus}`);
    if (it.shieldData.blockReaction) detailTags.push(`Reação: ${it.shieldData.blockReaction}`);
    if (it.shieldData.familyAbility) detailTags.push(`Habilidade: ${it.shieldData.familyAbility}`);
    detailTags.push(`Movimento ${it.shieldData.movePenalty} m`);
  }
  return {
    id: it.id,
    name: it.name,
    tag: it.itemType,
    meta,
    summary: it.notes || `${it.subcategory}${price ? ` • ${price}` : ""}`,
    details: it.notes || `${it.name} (${it.itemType} — ${it.subcategory}).`,
    detailTags
  };
}

function canUseManualCatalog(): boolean {
  // Em modo local (sem Owlbear) o editor é do próprio usuário; conectado à sala,
  // apenas o Mestre pode usar os catálogos do manual e ajustar moedas manualmente.
  return !OBR.isAvailable || (obrReady && playerRole === "GM");
}

function canUseBookItemCatalog(): boolean {
  return canUseManualCatalog();
}

function canEditSheetCoins(): boolean {
  // Jogadores começam com o Feito de Dinheiro e só alteram moedas gastando,
  // ganhando ou transferindo durante o jogo. Ajuste manual fica com o Mestre.
  return canUseManualCatalog();
}

function renderTabItens(): string {
  const bookCatalogAllowed = canUseBookItemCatalog();
  const coinsEditable = canEditSheetCoins();
  const itemPickerVisible = bookCatalogAllowed && itemPickerOpen;
  const itemPickerPills: CatalogPickerPill[] = (["Todos", "Arma", "Armadura", "Escudo", "Geral", "Notas"] as Array<"Todos" | ItemKind>).map((type) => ({
    value: type,
    label: type,
    count: type === "Todos" ? ITEM_CATALOG.length : ITEM_CATALOG.filter((item) => item.itemType === type).length
  }));
  const activeItemType: "Todos" | ItemKind = itemPickerPills.some((pill) => pill.value === itemPickerTypeFilter)
    ? itemPickerTypeFilter
    : "Todos";
  const itemQuery = normalizeCatalogSearch(itemCatalogQuery);
  const filteredBookItems = ITEM_CATALOG.filter((it) => {
    const matchesType = activeItemType === "Todos" || it.itemType === activeItemType;
    if (!matchesType) return false;
    if (!itemQuery) return true;
    return normalizeCatalogSearch(it.name).includes(itemQuery)
      || normalizeCatalogSearch(it.subcategory).includes(itemQuery)
      || normalizeCatalogSearch(it.notes).includes(itemQuery)
      || normalizeCatalogSearch(it.price).includes(itemQuery);
  });
  const itemPicker = renderCatalogPicker({
    rootId: "item-catalog-picker",
    icon: "🎒",
    title: "Equipamentos do manual",
    subtitle: "Pesquise por nome, tipo ou descrição e adicione o item à mochila com os campos da ficha.",
    searchId: "it-cat-search",
    query: itemCatalogQuery,
    placeholder: "Buscar arma, armadura, escudo, poção...",
    pills: itemPickerPills,
    activePill: activeItemType,
    pillAttr: "data-it-picker-type",
    entries: filteredBookItems.map(getCatalogItemPickerEntry),
    selectedId: selectedItemCatalogId,
    emptyMessage: "Nenhum item encontrado com esse filtro.",
    totalCount: ITEM_CATALOG.length,
    cardAttr: "data-item-card",
    addBtnId: "btn-add-book-item",
    addLabel: "+ Adicionar ao inventário",
    addHint: "O item entra com quantidade 1, peso, preço e propriedades específicas do tipo."
  });
  selectedItemCatalogId = itemPicker.resolvedSelectedId;

  const equipStats = calculateDerivedStats(character);
  const equippedItemsHtml = equipStats.equipped.equippedArmor
    .concat(equipStats.equipped.equippedShields, equipStats.equipped.equippedWeapons)
    .map((it) => {
      const parts: string[] = [];
      if (it.itemType === "Armadura") {
        parts.push(`Def +${it.armorDefBonus ?? 0}`);
        if (it.armorRD) parts.push(`RD ${it.armorRD}`);
        if (it.armorInitPenalty) parts.push(`Inic ${it.armorInitPenalty}`);
        if (it.armorMovePenalty) parts.push(`Mov ${it.armorMovePenalty} m`);
      } else if (it.itemType === "Escudo") {
        parts.push(`Def +${it.shieldDefBonus ?? 0}`);
        if (it.shieldBlockReaction) parts.push(it.shieldBlockReaction);
        if (it.shieldMovePenalty) parts.push(`Mov ${it.shieldMovePenalty} m`);
      } else if (it.itemType === "Arma") {
        parts.push(it.damage || "dano não definido");
        if (it.traits?.length) parts.push(it.traits.slice(0, 4).join(", "));
      }
      return `<span class="equipped-item-chip"><strong>${escapeHtml(it.name || "Item")}</strong> <small>${escapeHtml(it.itemType)} · ${escapeHtml(parts.join(" • "))}</small></span>`;
    }).join("");
  const equippedSection = `
    <section class="panel-card equipped-panel">
      <div class="panel-header">
        <div>
          <h2 class="section-title">ITENS EQUIPADOS</h2>
          <p class="section-sub">Armas, armaduras e escudos marcados como equipados aplicam automaticamente bônus e penalidades à ficha — inclusive na Defesa Total, RD, Iniciativa e Movimento.</p>
        </div>
      </div>
      <div class="equipped-summary">
        <span class="equipped-stat">🛡 Armadura: <strong>+${equipStats.equipped.armorDef} Def</strong>${equipStats.equipped.armorRD ? ` · <strong>RD ${equipStats.equipped.armorRD}</strong>` : ""}</span>
        <span class="equipped-stat">🛡 Escudo: <strong>+${equipStats.equipped.shieldDef} Def</strong></span>
        <span class="equipped-stat">❤ Defesa Total: <strong>${equipStats.defesaTotal}</strong></span>
        <span class="equipped-stat">⚡ Iniciativa: <strong>${equipStats.iniciativa}</strong></span>
        <span class="equipped-stat">👣 Movimento: <strong>${equipStats.movimento.toLocaleString("pt-BR")} m</strong></span>
      </div>
      ${equipStats.equipped.equippedArmor.length || equipStats.equipped.equippedShields.length || equipStats.equipped.equippedWeapons.length
        ? `<div class="equipped-item-list">${equippedItemsHtml}</div>`
        : '<p class="section-sub">Nenhum item equipado ainda. Use o botão “🛡 Equipar” em uma arma, armadura ou escudo do inventário.</p>'}
      ${equipStats.equipped.equippedShields.length ? `<p class="section-hint equipped-reaction-hint">Reação de escudo disponível: <strong>${escapeHtml(equipStats.equipped.equippedShields[0].shieldBlockReaction || "Reação de bloqueio")}</strong> — ao ser alvo de um ataque, o sistema pergunta antes da rolagem se a reação será usada.</p>` : ""}
    </section>`;

  const itemsHtml = character.items
    .map((it) => {
      const badgeClass =
        it.itemType === "Arma"
          ? "badge-arma"
          : it.itemType === "Armadura"
          ? "badge-armadura"
          : it.itemType === "Escudo"
          ? "badge-escudo"
          : it.itemType === "Notas"
          ? "badge-notas"
          : "badge-geral";

      const isCollapsed = collapsedItemIds.has(it.id);
      const isEquipable = it.itemType === "Armadura" || it.itemType === "Escudo" || it.itemType === "Arma";

      return `
        <div class="list-card${it.equipped ? " item-equipped" : ""}">
          <div class="list-card-header">
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="item-type-badge ${badgeClass}">${escapeHtml(it.itemType)}</span>
              <strong style="font-size:0.84rem;">${escapeHtml(it.name || "Item sem nome")}</strong>
              ${it.equipped ? '<span class="panel-tag item-equipped-tag">EQUIPADO</span>' : ""}
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
              ${
                isEquipable
                  ? `<button type="button" class="mini-d100${it.equipped ? " is-equipped" : ""}" data-equip-item="${it.id}" aria-pressed="${it.equipped ? "true" : "false"}" title="${it.equipped ? "Desequipar e remover os bônus automáticos" : "Equipar e aplicar automaticamente os bônus à ficha"}">
                      ${it.equipped ? "✓ Equipado — Desequipar" : "🛡 Equipar"}
                    </button>`
                  : ""
              }
              ${it.itemType === "Arma" ? `<button type="button" class="mini-d100" data-send-weapon-to-craft="${it.id}" title="Enviar nome e dano para Perícias">⚔ Enviar para Perícias</button>` : ""}
              <button type="button" class="mini-d100" data-send-item="${it.id}" title="Enviar este item para outro jogador">↗ Enviar</button>
              <button type="button" class="btn-danger-mini" data-del-it="${it.id}">✕ Remover</button>
              <button type="button" class="mini-d100" data-toggle-item-details="${it.id}" aria-expanded="${!isCollapsed}">${isCollapsed ? "＋ Mostrar propriedades" : "－ Ocultar propriedades"}</button>
            </div>
          </div>

          <div class="item-properties" ${isCollapsed ? "hidden" : ""}>
          <div class="grid-4">
            <div class="field-group">
              <label>NOME DO ITEM</label>
              <input type="text" data-it-field="name" data-it-id="${it.id}" value="${escapeHtml(it.name)}" />
            </div>
            <div class="field-group">
              <label>TIPO DE ITEM</label>
              <select data-it-field="itemType" data-it-id="${it.id}">
                <option value="Arma" ${it.itemType === "Arma" ? "selected" : ""}>Arma</option>
                <option value="Armadura" ${it.itemType === "Armadura" ? "selected" : ""}>Armadura</option>
                <option value="Escudo" ${it.itemType === "Escudo" ? "selected" : ""}>Escudo</option>
                <option value="Geral" ${it.itemType === "Geral" ? "selected" : ""}>Geral / Suporte / Relíquia</option>
                <option value="Notas" ${it.itemType === "Notas" ? "selected" : ""}>Notas / Carta / Livro</option>
              </select>
            </div>
            <div class="field-group">
              <label>QTD / PESO / CARGAS</label>
              <div style="display:flex; gap:6px;">
                <input type="number" data-it-field="qty" data-it-id="${it.id}" value="${it.qty}" style="width:56px;" />
                <input type="text" data-it-field="weight" data-it-id="${it.id}" value="${escapeHtml(it.weight)}" placeholder="Peso" />
                <input type="text" data-it-field="charges" data-it-id="${it.id}" value="${escapeHtml(it.charges)}" placeholder="Doses" />
              </div>
            </div>
            <div class="field-group">
              <label>OBSERVAÇÕES / DESCRIÇÃO</label>
              <textarea class="resizable-description item-description" rows="3" data-it-field="notes" data-it-id="${it.id}">${escapeHtml(it.notes)}</textarea>
            </div>
          </div>

          ${renderItemSpecificFields(it)}
          </div>
        </div>
      `;
    })
    .join("");

  return `
    ${equippedSection}

    <section class="panel-card">
      <div class="panel-header">
        <div>
          <h2 class="section-title">MOEDAS &amp; INVENTÁRIO DO MERCENÁRIO</h2>
          <p class="section-sub">${bookCatalogAllowed
            ? "Abra a lista do livro e clique no item desejado para adicioná-lo com seus campos específicos (Arma, Armadura, Escudo ou Geral)."
            : "Adicione itens manualmente ou peça ao Mestre para enviar equipamentos do livro."}${coinsEditable ? "" : " As moedas são alteradas apenas por gastos, ganhos e transferências durante o jogo."}</p>
        </div>
        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">
          <label class="bonus-inline" title="${coinsEditable ? "Peça de Platina (PL)" : "Somente o Mestre pode ajustar moedas manualmente"}">PL ◆ <input id="coin-pl" type="number" min="0" value="${character.coins.pl ?? 0}" ${coinsEditable ? "" : 'disabled aria-readonly="true"'} /></label>
          <label class="bonus-inline" title="${coinsEditable ? "Peça de Ouro (PO)" : "Somente o Mestre pode ajustar moedas manualmente"}">PO ● <input id="coin-po" type="number" min="0" value="${character.coins.po}" ${coinsEditable ? "" : 'disabled aria-readonly="true"'} /></label>
          <label class="bonus-inline" title="${coinsEditable ? "Peça de Prata (PP)" : "Somente o Mestre pode ajustar moedas manualmente"}">PP ◐ <input id="coin-pp" type="number" min="0" value="${character.coins.pp}" ${coinsEditable ? "" : 'disabled aria-readonly="true"'} /></label>
          <label class="bonus-inline" title="${coinsEditable ? "Peça de Cobre (PC)" : "Somente o Mestre pode ajustar moedas manualmente"}">PC ○ <input id="coin-pc" type="number" min="0" value="${character.coins.pc}" ${coinsEditable ? "" : 'disabled aria-readonly="true"'} /></label>
          <button id="btn-send-money" type="button" class="btn btn-dark" title="Enviar dinheiro para outro jogador">↗ Enviar Dinheiro</button>
          ${bookCatalogAllowed ? `<button id="btn-toggle-item-picker" type="button" class="btn btn-amber">
            ${itemPickerVisible ? "▲ Fechar Lista do Livro" : "📖 Escolher Item do Livro"}
          </button>` : ""}
          <button id="btn-add-item" type="button" class="btn btn-dark">+ Criar Item Manual</button>
        </div>
      </div>

      ${renderTransferPanel()}

      ${itemPickerVisible ? itemPicker.html : ""}

      ${itemsHtml
        ? `<div class="item-list">${itemsHtml}</div>`
        : renderEmptyState({
            icon: "🎒",
            title: "Inventário vazio",
            description: bookCatalogAllowed
              ? "Escolha um equipamento no catálogo do livro ou crie um item manual para começar."
              : "Seu inventário está vazio. Crie um item manual ou peça ao Mestre para enviar equipamentos do livro.",
            action: bookCatalogAllowed ? { label: "📖 Escolher Item do Livro", id: "btn-empty-pick-item" } : undefined
          })}
    </section>

    <section class="panel-card">
      <div class="panel-header">
        <div>
          <h2 class="section-title">MONTARIA &amp; RESERVA DE ALFORJE</h2>
          <p class="section-sub">Capacidade padrão: 15 kg carregados + até 45 kg na reserva de montaria/alforje.</p>
        </div>
      </div>

      <div class="grid-3" style="margin-bottom: 10px;">
        <div class="field-group">
          <label>NOME DA MONTARIA</label>
          <input id="mt-name" type="text" value="${escapeHtml(character.mount.name)}" placeholder="Ex: Trovão" />
        </div>
        <div class="field-group">
          <label>ESPÉCIE / PORTE</label>
          <input id="mt-type" type="text" value="${escapeHtml(character.mount.type)}" placeholder="Ex: Cavalo de Guerra / Mula" />
        </div>
        <div class="field-group">
          <label>DESLOCAMENTO</label>
          <input id="mt-move" type="text" value="${escapeHtml(character.mount.move)}" />
        </div>
      </div>

      <div class="grid-4">
        <div class="field-group">
          <label>VIDA ATUAL MONTARIA</label>
          <input id="mt-hp-cur" type="number" value="${character.mount.hpCurrent}" />
        </div>
        <div class="field-group">
          <label>VIDA MÁXIMA MONTARIA</label>
          <input id="mt-hp-max" type="number" value="${character.mount.hpMax}" />
        </div>
        <div class="field-group">
          <label>RD MONTARIA</label>
          <input id="mt-rd" type="number" value="${character.mount.rd}" />
        </div>
        <div class="field-group">
          <label>CARGA NO ALFORJE (kg)</label>
          <input id="mt-saddle" type="number" value="${character.mount.saddleReserve}" />
        </div>
      </div>
    </section>
  `;
}

function addCatalogItemToInventory(catItem: CatalogItem) {
  if (!canUseBookItemCatalog()) {
    showSimpleToast("Acesso restrito", "Somente o Mestre pode adicionar itens do livro ao inventário dos jogadores.");
    return;
  }
  const newEntry: ItemEntry = {
    id: `it_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    name: catItem.name,
    itemType: catItem.itemType,
    qty: 1,
    weight: catItem.weight,
    charges: catItem.charges,
    notes: catItem.notes,
    equipped: false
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
    newEntry.shieldDefBonus = catItem.shieldData.defBonus;
    newEntry.shieldBlockReaction = catItem.shieldData.blockReaction;
    newEntry.shieldFamilyAbility = catItem.shieldData.familyAbility;
    newEntry.shieldMovePenalty = catItem.shieldData.movePenalty;
  } else if (catItem.itemType === "Notas") {
    const kindMatch = String(catItem.subcategory || "").match(/(Carta|Livro|Diário|Nota)/i);
    newEntry.noteKind = kindMatch ? kindMatch[1] : "Nota";
    newEntry.noteContent = "";
    newEntry.craftValuePo = 0;
  }

  character.items.push(newEntry);
  renderTabContent();
  scheduleSave();
  recordAudit("ADD", "Inventário", `Item "${catItem.name}" (${catItem.itemType}) escolhido e adicionado`);
  showSimpleToast("Item Adicionado", `${catItem.name} (${catItem.itemType}) adicionado à mochila.`);
}

function bindTabItensEvents() {
  const bindCoin = (id: string, key: TradeCoinKey) => {
    const el = document.getElementById(id) as HTMLInputElement | null;
    el?.addEventListener("input", () => {
      if (!canEditSheetCoins()) {
        el.value = String(character.coins[key] ?? 0);
        return;
      }
      character.coins[key] = Math.max(0, parseInt(el.value, 10) || 0);
      scheduleSave();
    });
  };
  bindCoin("coin-po", "po");
  bindCoin("coin-pl", "pl");
  bindCoin("coin-pp", "pp");
  bindCoin("coin-pc", "pc");

  document.getElementById("btn-send-money")?.addEventListener("click", () => openTradePanel({ kind: "money" }));
  document.querySelectorAll<HTMLButtonElement>("[data-send-item]").forEach((button) => {
    button.addEventListener("click", () => {
      const itemId = button.dataset.sendItem;
      if (itemId) openTradePanel({ kind: "item", itemId });
    });
  });
  document.getElementById("btn-cancel-trade")?.addEventListener("click", () => {
    tradeDraft = null;
    renderTabContent();
  });
  document.getElementById("btn-confirm-trade")?.addEventListener("click", () => void sendTrade());

  document.getElementById("btn-toggle-item-picker")?.addEventListener("click", () => {
    if (!canUseBookItemCatalog()) {
      showSimpleToast("Acesso restrito", "Somente o Mestre pode adicionar itens do livro ao inventário.");
      return;
    }
    itemPickerOpen = !itemPickerOpen;
    renderTabContent();
  });
  document.getElementById("btn-empty-pick-item")?.addEventListener("click", () => {
    if (!canUseBookItemCatalog()) {
      showSimpleToast("Acesso restrito", "Somente o Mestre pode adicionar itens do livro ao inventário.");
      return;
    }
    itemPickerOpen = true;
    renderTabContent();
    window.requestAnimationFrame(() => document.getElementById("item-catalog-picker")?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  });

  document.querySelectorAll<HTMLButtonElement>("[data-toggle-item-details]").forEach((button) => {
    button.addEventListener("click", () => {
      const itemId = button.dataset.toggleItemDetails;
      if (!itemId) return;
      if (collapsedItemIds.has(itemId)) collapsedItemIds.delete(itemId);
      else collapsedItemIds.add(itemId);
      renderTabContent();
    });
  });

  bindCatalogPicker({
    rootId: "item-catalog-picker",
    searchId: "it-cat-search",
    pillAttr: "data-it-picker-type",
    cardAttr: "data-item-card",
    addBtnId: "btn-add-book-item",
    onQueryChange: (value) => { itemCatalogQuery = value; },
    onPillChange: (value) => {
      itemPickerTypeFilter = (value || "Todos") as "Todos" | ItemKind;
      selectedItemCatalogId = "";
    },
    onSelect: (id) => { selectedItemCatalogId = id; },
    onAdd: () => {
      if (!canUseBookItemCatalog()) {
        showSimpleToast("Acesso restrito", "Somente o Mestre pode adicionar itens do livro ao inventário.");
        return;
      }
      const found = ITEM_CATALOG.find((i) => i.id === selectedItemCatalogId);
      if (found) addCatalogItemToInventory(found);
    }
  });

  document.getElementById("btn-add-item")?.addEventListener("click", () => {
    character.items.push({
      id: `it_${Date.now()}`,
      name: "",
      itemType: "Arma",
      qty: 1,
      weight: "1 kg",
      charges: "—",
      notes: "",
      equipped: false,
      damage: "1d6 + BD",
      damageType: "Corte",
      range: "Corpo a corpo",
      weaponAttr: "FOR",
      traits: [],
      weaponAbility1: "",
      weaponAbility2: "",
      weaponFamilyAbility: ""
    });
    renderTabContent();
    scheduleSave();
    recordAudit("ADD", "Inventário", "Novo item manual criado");
  });

  document.querySelectorAll<HTMLElement>("[data-it-field]").forEach((el) => {
    const handler = () => {
      const it = character.items.find((i) => i.id === el.dataset.itId);
      if (!it) return;
      const field = el.dataset.itField!;
      const val = (el as HTMLInputElement).value;

      if (field === "itemType") {
        const itemType = (["Arma", "Armadura", "Escudo", "Geral", "Notas"] as const).find((type) => type === val);
        if (!itemType) return;
        it.itemType = itemType;
        if (it.itemType === "Arma" && !it.traits) it.traits = [];
        if (it.itemType === "Notas") {
          if (!it.noteKind) it.noteKind = "Nota";
          if (typeof it.noteContent !== "string") it.noteContent = "";
        }
        renderTabContent();
      } else {
        switch (field) {
          case "qty":
            it.qty = parseFloat(val) || 0;
            break;
          case "armorDefBonus":
            it.armorDefBonus = parseFloat(val) || 0;
            break;
          case "armorRD":
            it.armorRD = parseFloat(val) || 0;
            break;
          case "armorInitPenalty":
            it.armorInitPenalty = parseFloat(val) || 0;
            break;
          case "armorMovePenalty":
            it.armorMovePenalty = parseFloat(val) || 0;
            break;
          case "armorStealthPenalty":
            it.armorStealthPenalty = parseFloat(val) || 0;
            break;
          case "shieldDefBonus":
            it.shieldDefBonus = parseFloat(val) || 0;
            break;
          case "shieldMovePenalty":
            it.shieldMovePenalty = parseFloat(val) || 0;
            break;
          case "damage":
            it.damage = val;
            break;
          case "damageType":
            it.damageType = val;
            break;
          case "range":
            it.range = val;
            break;
          case "weaponAttr":
            it.weaponAttr = ATTRIBUTE_META.find(({ key }) => key === val)?.key ?? it.weaponAttr;
            break;
          case "weaponAbility1":
            it.weaponAbility1 = val;
            break;
          case "weaponAbility2":
            it.weaponAbility2 = val;
            break;
          case "weaponFamilyAbility":
            it.weaponFamilyAbility = val;
            break;
          case "shieldBlockReaction":
            it.shieldBlockReaction = val;
            break;
          case "shieldFamilyAbility":
            it.shieldFamilyAbility = val;
            break;
          case "name":
            it.name = val;
            break;
          case "weight":
            it.weight = val;
            break;
          case "charges":
            it.charges = val;
            break;
          case "notes":
            it.notes = val;
            break;
          case "noteKind":
            it.noteKind = val || "Nota";
            break;
          case "noteContent": {
            it.noteContent = val;
            const card = el.closest(".list-card");
            const reader = card?.querySelector<HTMLElement>("[data-note-reader]");
            if (reader) reader.innerHTML = val ? escapeHtml(val).replace(/\n/g, "<br>") : "<em>Documento em branco.</em>";
            break;
          }
          case "craftValuePo":
            it.craftValuePo = Math.max(0, parseFloat(val) || 0);
            break;
          default:
            return;
        }
      }
      scheduleSave();
      if (field === "weaponAbility1" || field === "weaponAbility2") {
        const preview = document.querySelector<HTMLElement>(
          `[data-weapon-ability-preview="${it.id}-${field}"]`
        );
        const option = (el as HTMLSelectElement).selectedOptions[0];
        if (preview) preview.textContent = option?.dataset.description ?? "";
      }
    };

    if (el.tagName === "SELECT") {
      el.addEventListener("change", handler);
    } else {
      el.addEventListener("input", handler);
    }
  });

  document.querySelectorAll<HTMLButtonElement>("[data-send-weapon-to-craft]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = character.items.find((entry) => entry.id === btn.dataset.sendWeaponToCraft && entry.itemType === "Arma");
      if (!item) return;
      const existing = character.crafts.find((entry) => entry.type === "Arma" && entry.name.trim().toLowerCase() === item.name.trim().toLowerCase());
      if (existing) {
        existing.notes = item.damage || existing.notes || "";
        showSimpleToast("Perícia atualizada", `${item.name}: dano sincronizado.`);
      } else {
        character.crafts.push({
          id: `cr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: item.name, type: "Arma", attr: item.weaponAttr || "FOR",
          points: 10, bonus: 0, notes: item.damage || ""
        });
        showSimpleToast("Arma enviada", `${item.name} adicionada à seção de Perícias.`);
      }
      scheduleSave();
      recordAudit("ADD", "Perícias de Arma", `Arma enviada do inventário: ${item.name} • Dano: ${item.damage || "não definido"}`);
      currentTab = "base";
      renderAll();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-weapon-ability-choice]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const it = character.items.find((item) => item.id === btn.dataset.itId);
      const abilityName = btn.dataset.weaponAbilityName || "";
      const choice = btn.dataset.weaponAbilityChoice;
      if (!it || !abilityName || (choice !== "first" && choice !== "second")) return;

      const currentFirst = it.weaponAbility1 || "";
      const currentSecond = it.weaponAbility2 || "";
      if (choice === "first") {
        if (currentFirst === abilityName) {
          it.weaponAbility1 = "";
          if (currentSecond) it.weaponAbility1 = currentSecond;
          it.weaponAbility2 = "";
        } else {
          it.weaponAbility1 = abilityName;
          it.weaponAbility2 = currentFirst && currentFirst !== abilityName ? currentFirst : (currentSecond !== abilityName ? currentSecond : "");
        }
      } else {
        if (!currentFirst) {
          showSimpleToast("Escolha a primeira habilidade", "Aprenda uma habilidade como primeira escolha (60+) antes da segunda (80+).");
          return;
        }
        if (currentFirst === abilityName) return;
        it.weaponAbility2 = currentSecond === abilityName ? "" : abilityName;
      }
      renderTabContent();
      scheduleSave();
      recordAudit("MODIFY", "Habilidades de arma", `Habilidade "${abilityName}" atualizada para ${choice === "first" ? "primeira" : "segunda"} escolha em "${it.name}".`);
    });
  });

  document.querySelectorAll<HTMLInputElement>("[data-it-trait]").forEach((chk) => {
    chk.addEventListener("change", () => {
      const it = character.items.find((i) => i.id === chk.dataset.itId);
      if (!it) return;
      const trait = chk.dataset.itTrait!;
      if (!Array.isArray(it.traits)) it.traits = [];
      if (chk.checked) {
        if (!it.traits.includes(trait)) it.traits.push(trait);
      } else {
        it.traits = it.traits.filter((t) => t !== trait);
      }
      renderTabContent();
      scheduleSave();
    });
  });

  document.querySelectorAll<HTMLElement>("[data-equip-item]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const it = character.items.find((i) => i.id === btn.dataset.equipItem);
      if (!it) return;
      if (it.itemType !== "Armadura" && it.itemType !== "Escudo" && it.itemType !== "Arma") return;
      it.equipped = !it.equipped;
      const stats = calculateDerivedStats(character);
      updateKPIs();
      renderTabContent();
      scheduleSave();
      if (it.equipped) {
        const details = it.itemType === "Armadura"
          ? `Def +${it.armorDefBonus ?? 0}${it.armorRD ? `, RD ${it.armorRD}` : ""}`
          : it.itemType === "Escudo"
            ? `Def +${it.shieldDefBonus ?? 0}${it.shieldBlockReaction ? ` · ${it.shieldBlockReaction}` : ""}`
            : (it.damage || "arma equipada");
        recordAudit("MODIFY", "Equipamento", `Item "${it.name}" equipado (${details})`);
        showSimpleToast("Item Equipado", `${it.name || it.itemType}: ${details}. Defesa Total ${stats.defesaTotal}.`);
      } else {
        recordAudit("MODIFY", "Equipamento", `Item "${it.name}" desequipado`);
        showSimpleToast("Item Desequipado", `${it.name || it.itemType} removido dos Itens Equipados. Defesa Total ${stats.defesaTotal}.`);
      }
    });
  });

  document.querySelectorAll<HTMLElement>("[data-del-it]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const it = character.items.find((i) => i.id === btn.dataset.delIt);
      character.items = character.items.filter((i) => i.id !== btn.dataset.delIt);
      renderTabContent();
      scheduleSave();
      recordAudit("REMOVE", "Inventário", `Item removido: "${it?.name || "Sem nome"}"`);
    });
  });

  const bindMountStr = (id: string, key: "name" | "type" | "move") => {
    const el = document.getElementById(id) as HTMLInputElement | null;
    el?.addEventListener("input", () => {
      character.mount[key] = el.value;
      scheduleSave();
    });
  };
  bindMountStr("mt-name", "name");
  bindMountStr("mt-type", "type");
  bindMountStr("mt-move", "move");

  const bindMountNum = (id: string, key: "hpCurrent" | "hpMax" | "rd" | "saddleReserve") => {
    const el = document.getElementById(id) as HTMLInputElement | null;
    el?.addEventListener("input", () => {
      character.mount[key] = parseFloat(el.value) || 0;
      scheduleSave();
    });
  };
  bindMountNum("mt-hp-cur", "hpCurrent");
  bindMountNum("mt-hp-max", "hpMax");
  bindMountNum("mt-rd", "rd");
  bindMountNum("mt-saddle", "saddleReserve");
}


/* ---------------------------------------------------------
   ABA: GRUPO — fichas escolhidas pelo Mestre
--------------------------------------------------------- */
async function syncSavedGroupMembersToCurrentScene(showFeedback = false): Promise<number> {
  if (!obrReady || !savedGroupRosters.length) {
    if (showFeedback) showSimpleToast("Nenhum grupo salvo", "Salve um modelo de grupo antes de sincronizar as fichas da mesa.");
    return 0;
  }
  try {
    const canonical = new Map<string, { sheet: CicatrizesCharacter; updatedAt: number }>();
    const orderedGroups = [...savedGroupRosters].sort((a, b) => (Number(a.updatedAt) || 0) - (Number(b.updatedAt) || 0));
    for (const group of orderedGroups) for (const member of group.members) {
      const id = sheetCopyIdentity(member);
      const sheet = member.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
      if (!sheet) continue;
      const groupAt = Number(group.updatedAt) || 0;
      const existing = canonical.get(id);
      // Em caso de conflito entre grupos, vale a versão do grupo atualizado mais recentemente.
      if (!existing || groupAt >= existing.updatedAt) canonical.set(id, { sheet, updatedAt: groupAt });
    }
    if (!canonical.size) return 0;
    const current = await OBR.scene.items.getItems(item => item.layer === "CHARACTER");
    const changed = current.filter(item => {
      const id = sheetCopyIdentity(item);
      const latest = canonical.get(id)?.sheet;
      const existing = item.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
      return Boolean(latest && existing && JSON.stringify(existing) !== JSON.stringify(latest));
    });
    if (!changed.length) {
      if (showFeedback) showSimpleToast("Fichas já sincronizadas", "Todos os tokens da cena já estão com a versão mais recente dos grupos salvos.");
      return 0;
    }
    await OBR.scene.items.updateItems(changed, drafts => {
      for (const draft of drafts) {
        const latest = canonical.get(sheetCopyIdentity(draft))?.sheet;
        if (latest) draft.metadata[TOKEN_META_KEY] = JSON.parse(JSON.stringify(latest));
      }
    });
    await refreshSceneTokens();
    if (showFeedback) showSimpleToast("Fichas sincronizadas", `${changed.length} token(s) da cena atualizados com a versão mais recente dos grupos salvos.`);
    return changed.length;
  } catch (error) {
    console.warn("[Cicatrizes] Não foi possível sincronizar as fichas da cena:", error);
    if (showFeedback) showSimpleToast("Falha ao sincronizar", "Não foi possível atualizar as cópias da cena. Verifique se você tem permissão de edição nos tokens.");
    return 0;
  }
}

function renderTabGrupo(): string {
  const members = sceneTokens.filter(token => token.hasSheet && token.inGroup && token.sheet);
  const cards = members.map(token => {
    const sheet = hydrateCharacter(token.sheet!);
    const stats = calculateDerivedStats(sheet);
    const portrait = sheet.notes.portraitImage || "";
    const safePortrait = /^(https?:\/\/|data:image\/)/i.test(portrait) ? portrait : "";
    const about = (sheet.notes.concept || sheet.notes.backstory || "").trim();
    const kind = sheet.characterType === "NPC" ? "NPC" : "JOGADOR";
    const hpPercent = Math.max(0, Math.min(100, stats.hpMax > 0 ? (sheet.hpCurrent / stats.hpMax) * 100 : 0));
    return `
      <article class="group-member-card">
        <div class="group-member-portrait">
          ${safePortrait ? `<img src="${escapeHtml(safePortrait)}" alt="Retrato de ${escapeHtml(sheet.name)}"/>` : `<span>${escapeHtml((sheet.name || "?").trim().charAt(0).toUpperCase())}</span>`}
        </div>
        <div class="group-member-main">
          <div class="group-member-heading">
            <h3>${escapeHtml(sheet.name || token.name)}</h3>
            <span class="group-member-kind ${kind === "NPC" ? "npc" : "player"}">${kind}</span>
          </div>
          <p class="group-member-meta">${escapeHtml(sheet.archetype || "Sem arquétipo")} · ${escapeHtml(sheet.subrace ? `${sheet.race} — ${sheet.subrace}` : sheet.race || "Raça não definida")}</p>
          <div class="group-member-hp"><div class="group-member-hp-track"><span style="width:${hpPercent}%"></span></div><strong>${sheet.hpCurrent} / ${stats.hpMax} PV</strong></div>
          <div class="group-member-about"><strong>SOBRE MIM</strong><p>${about ? escapeHtml(about) : '<span class="group-empty-about">Nenhuma apresentação cadastrada.</span>'}</p></div>
          ${playerRole !== "GM" && canAccessCharacterSheet(sheet, token.ownerId, token.editAccessIds) ? `<button type="button" class="btn btn-secondary group-edit-own-sheet" data-open-current-group-member="${escapeHtml(token.id)}">EDITAR MINHA FICHA</button>` : ""}
        </div>
      </article>`;
  }).join("");
  // A lista de grupos salvos e seus controles são exclusivos do Mestre.
  const savedGroupBrowser = "";
  const selectedSavedGroup = playerRole === "GM"
    ? savedGroupRosters.find(group => group.id === selectedSavedGroupId)
    : undefined;
  const manager = playerRole === "GM" ? `
    <section class="panel-card group-manager">
      <div class="panel-header"><div><h2 class="section-title">GERENCIAR MEMBROS</h2><p class="section-sub">Marque jogadores e NPCs para montar a formação atual. Depois salve como um grupo ou atualize um modelo existente.</p></div></div>
      <div class="group-manager-list">
        ${sceneTokens.filter(token => token.hasSheet && token.sheet).map(token => `
          <label class="group-manager-row">
            <input type="checkbox" data-group-token="${escapeHtml(token.id)}" ${token.inGroup ? "checked" : ""}/>
            <span><strong>${escapeHtml(token.sheet!.name || token.name)}</strong><small>${token.sheet!.characterType === "NPC" ? "NPC" : "Jogador"} · ${escapeHtml(token.sheet!.archetype || "Sem arquétipo")}</small></span>
            <em>${token.inGroup ? "No grupo" : "Fora do grupo"}</em>
          </label>`).join("") || renderEmptyState({ icon: "🎭", title: "Nenhum token com ficha na cena", description: "Adicione fichas aos tokens no mapa para incluí-los em grupos salvos.", className: "empty-state-compact" })}
      </div>
      <div class="saved-group-tools">
        <h3 class="section-title">GRUPOS SALVOS</h3>
        <div class="saved-group-create"><input id="saved-group-name" type="text" maxlength="48" placeholder="Nome do novo grupo (ex.: Companhia da Fenda)"/><button class="btn btn-amber" id="btn-save-new-group" type="button">SALVAR GRUPO</button></div>
        <div class="saved-group-select-row">
          <select id="saved-group-select"><option value="">Selecione um grupo salvo</option>${savedGroupRosters.map(group => `<option value="${escapeHtml(group.id)}" ${group.id === selectedSavedGroupId ? "selected" : ""}>${escapeHtml(group.name)} · ${group.members.length} tokens</option>`).join("")}</select>
          <button class="btn btn-secondary" id="btn-paste-saved-group" type="button" ${selectedSavedGroup ? "" : "disabled"}>COLAR NA MESA</button>
        </div>
        <button class="btn btn-secondary saved-group-github-sync" id="btn-sync-github-groups" type="button">↻ RECUPERAR GRUPOS DO GITHUB</button>
        <div class="saved-group-actions">
          <button class="btn btn-secondary" id="btn-sync-scene-sheets" type="button" ${savedGroupRosters.length ? "" : "disabled"}>↻ SINCRONIZAR FICHAS DA MESA</button>
          <button class="btn btn-secondary" id="btn-update-saved-group" type="button" ${selectedSavedGroup ? "" : "disabled"}>ATUALIZAR COM SELEÇÃO ATUAL</button>
          <button class="btn btn-danger" id="btn-delete-saved-group" type="button" ${selectedSavedGroup ? "" : "disabled"}>EXCLUIR GRUPO</button>
        </div>
        ${selectedSavedGroup ? `<div class="saved-group-member-editor"><strong>MEMBROS DO MODELO: ${escapeHtml(selectedSavedGroup.name)}</strong><p class="section-sub">Remova integrantes salvos individualmente ou atualize o modelo usando a seleção de tokens presentes na cena.</p><div class="saved-group-member-list">${selectedSavedGroup.members.map((item,index) => { const sheet=item.metadata[TOKEN_META_KEY] as CicatrizesCharacter|undefined; const allowedIds=Array.isArray(item.metadata[EDIT_ACCESS_KEY]) ? item.metadata[EDIT_ACCESS_KEY] as string[] : []; const knownPlayerIds=Array.from(new Set([...roomPlayers.map(player=>player.id),...allowedIds])); const playerOptions=knownPlayerIds.map(id=>{const player=roomPlayers.find(entry=>entry.id===id); const label=player?.name || `Jogador desconectado (${id.slice(0,8)})`; return `<option value="${escapeHtml(id)}" ${allowedIds.includes(id) ? "selected" : ""}>${escapeHtml(label)}</option>`;}).join(""); return `<div class="saved-group-member saved-group-permission-row"><div><strong>${escapeHtml(sheet?.name || item.name || "Token sem nome")}</strong> <small>${sheet?.characterType === "NPC" ? "NPC" : "Jogador"}</small><label class="saved-group-permission-label">JOGADORES AUTORIZADOS<select multiple size="3" data-member-edit-access="${index}" aria-label="Jogadores autorizados" ${sheet?.characterType === "NPC" ? "disabled" : ""}>${playerOptions}</select></label></div><span class="saved-group-member-actions"><button type="button" class="btn btn-secondary" data-save-member-access="${index}" ${sheet?.characterType === "NPC" ? "disabled" : ""}>SALVAR ACESSO</button><button type="button" class="btn btn-secondary" data-open-saved-member="${index}">ABRIR FICHA</button><button type="button" class="btn-icon" data-remove-saved-member="${index}" title="Remover deste grupo">×</button></span></div>`; }).join("") || renderEmptyState({ icon: "📦", title: "Grupo sem integrantes", description: "Atualize o modelo com a seleção atual de tokens da cena.", className: "empty-state-compact" })}</div></div>` : ""}
        <p class="section-sub saved-group-note">Os modelos ficam salvos na sala, mesmo quando os tokens são removidos da cena. Colar cria tokens vinculados ao mesmo integrante: ao salvar a ficha em qualquer cópia (ou no token original), a versão mais recente é propagada para as demais cópias da cena e para os grupos salvos. Use "Sincronizar fichas da mesa" para reaplicar os modelos salvos aos tokens já presentes.</p>
      </div>
    </section>` : "";
  return `
    <section class="group-roster">
      <div class="group-roster-header"><div><h2 class="section-title">O GRUPO</h2><p class="section-sub">Sobreviventes, aliados e criaturas que acompanham a companhia.</p></div><span class="group-member-count">${members.length} ${members.length === 1 ? "MEMBRO" : "MEMBROS"}</span></div>
      ${cards ? `<div class="group-member-grid">${cards}</div>` : renderEmptyState({ icon: "👥", title: "O grupo ainda está vazio", description: "O Mestre pode adicionar personagens e NPCs pelo gerenciamento de membros." })}
      ${manager}
      ${savedGroupBrowser}
    </section>`;
}

function renderTabMeusPersonagens(): string {
  if (playerRole === "GM") return '<section class="panel-card"><h2 class="section-title">ÁREA DOS JOGADORES</h2></section>';
  const unique = new Map<string, { group: SavedGroupRoster; member: Item; sheet: CicatrizesCharacter; memberId: string }>();
  for (const group of savedGroupRosters) for (const member of group.members) {
    const sheet = member.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
    if (!sheet || sheet.characterType !== "PLAYER") continue;
    const grants = Array.isArray(member.metadata[EDIT_ACCESS_KEY]) ? member.metadata[EDIT_ACCESS_KEY] as string[] : [];
    if (!canAccessCharacterSheet(sheet, member.createdUserId, grants)) continue;
    const memberId = String(member.metadata[GROUP_MEMBER_ID_KEY] || member.id);
    if (!unique.has(memberId)) unique.set(memberId, { group, member, sheet, memberId });
  }
  const entries = Array.from(unique.values()).sort((a,b) => (a.sheet.name || "").localeCompare(b.sheet.name || "", "pt-BR"));
  const cards = entries.map(entry => {
    const sheet = hydrateCharacter(entry.sheet), stats = calculateDerivedStats(sheet);
    const portrait = sheet.notes.portraitImage || "", safePortrait = /^(https?:\/\/|data:image\/)/i.test(portrait) ? portrait : "";
    const hpPercent = Math.max(0, Math.min(100, stats.hpMax > 0 ? (sheet.hpCurrent / stats.hpMax) * 100 : 0));
    return `<article class="my-character-card"><div class="group-member-portrait">${safePortrait ? `<img src="${escapeHtml(safePortrait)}" alt="Retrato"/>` : `<span>${escapeHtml((sheet.name || "?").trim().charAt(0).toUpperCase())}</span>`}</div><div class="group-member-main"><div class="group-member-heading"><h3>${escapeHtml(sheet.name || entry.member.name || "Personagem")}</h3><span class="group-member-kind player">PERSONAGEM</span></div><p class="group-member-meta">${escapeHtml(sheet.archetype || "Sem arquétipo")} · ${escapeHtml(sheet.subrace ? `${sheet.race} — ${sheet.subrace}` : sheet.race || "Raça não definida")}</p><div class="group-member-hp"><div class="group-member-hp-track"><span style="width:${hpPercent}%"></span></div><strong>${sheet.hpCurrent} / ${stats.hpMax} PV</strong></div><p class="my-character-group">Salvo em: ${escapeHtml(entry.group.name)}</p><button type="button" class="btn btn-amber" data-open-my-character-group="${escapeHtml(entry.group.id)}" data-open-my-character-id="${escapeHtml(entry.memberId)}">ABRIR FICHA</button></div></article>`;
  }).join("");
  return `<section class="my-characters"><div class="group-roster-header"><div><h2 class="section-title">MEUS PERSONAGENS</h2><p class="section-sub">Fichas suas armazenadas nos grupos salvos, mesmo quando os tokens não estão na mesa.</p></div><span class="group-member-count">${entries.length} ${entries.length === 1 ? "FICHA" : "FICHAS"}</span></div>${cards ? `<div class="my-character-grid">${cards}</div>` : renderEmptyState({ icon: "🧙", title: "Nenhum personagem salvo disponível", description: "Peça ao Mestre para conceder acesso à sua ficha em um grupo salvo.", action: { label: "Atualizar lista", id: "btn-refresh-my-characters", className: "btn-secondary" } })}</section>`;
}
function bindTabMeusPersonagensEvents() {
  document.querySelectorAll<HTMLButtonElement>("[data-open-my-character-group]").forEach(button => button.addEventListener("click", () => openSavedGroupMemberById(button.dataset.openMyCharacterGroup || "", button.dataset.openMyCharacterId || "", "meus-personagens")));
  document.getElementById("btn-refresh-my-characters")?.addEventListener("click", () => void restoreSavedGroupsFromGithub(true));
}

function createSavedGroupId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `group-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,10)}`;
}

async function backupSavedGroupRosterToGithub(group: SavedGroupRoster) {
  const backendUrl = (localStorage.getItem(STORAGE_BACKEND_URL) || "").trim().replace(/\/$/, "");
  if (!backendUrl) throw new Error("Configure o endereço do backend nas configurações para salvar grupos no GitHub.");
  const members = group.members.map(member => {
    const sheet = member.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
    const memberId = String(member.metadata[GROUP_MEMBER_ID_KEY] || member.id);
    const tokenName = String((member as Item & { name?: string }).name || sheet?.name || "Personagem");
    const playerName = String(sheet?.player || (member.metadata[PLAYER_META_KEY] as { name?: string } | undefined)?.name || "");
    return { memberId, tokenId: member.id, tokenName, playerName, characterName: String(sheet?.name || tokenName), characterType: sheet?.characterType || "UNKNOWN", sheet: sheet || null, token: member };
  });
  const response = await fetch(backendUrl + "/api/group-backup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ group: { id: group.id, name: group.name, createdAt: group.createdAt, updatedAt: group.updatedAt }, members }) });
  const result = await response.json().catch(() => ({})) as { ok?: boolean; path?: string; error?: string; files?: number };
  if (!response.ok || !result.ok) throw new Error(result.error || "O backend não conseguiu salvar o grupo no GitHub.");
  return { path: result.path || "", files: result.files || members.length };
}
async function restoreSavedGroupsFromGithub(showFeedback = false) {
  const backendUrl = (localStorage.getItem(STORAGE_BACKEND_URL) || "").trim().replace(/\/$/, "");
  if (!backendUrl) {
    if (showFeedback) showSimpleToast("Backend não configurado", "Configure o endereço do backend nas configurações para recuperar grupos do GitHub.");
    return;
  }
  try {
    const response = await fetch(backendUrl + "/api/group-backups", { headers: { "Accept": "application/json" } });
    const result = await response.json().catch(() => ({})) as { ok?: boolean; groups?: SavedGroupRoster[]; error?: string };
    if (!response.ok || !result.ok || !Array.isArray(result.groups)) throw new Error(result.error || "Não foi possível recuperar os grupos do GitHub.");
    const merged = new Map<string, SavedGroupRoster>();
    for (const group of savedGroupRosters) if (group?.id) merged.set(group.id, group);
    for (const remote of result.groups) {
      if (!remote?.id || !remote.name || !Array.isArray(remote.members) || !remote.members.length) continue;
      const normalizedMembers = remote.members.filter(member => member && typeof member === "object" && member.metadata && typeof member.metadata === "object").map(member => {
        const copy = JSON.parse(JSON.stringify(member)) as Item;
        const memberId = String(copy.metadata[GROUP_MEMBER_ID_KEY] || copy.id);
        copy.metadata[GROUP_MEMBER_ID_KEY] = memberId;
        return copy;
      });
      if (!normalizedMembers.length) continue;
      const normalized = { ...remote, members: normalizedMembers };
      const local = merged.get(normalized.id);
      if (!local || (Number(normalized.updatedAt) || 0) > (Number(local.updatedAt) || 0)) merged.set(normalized.id, normalized);
    }
    const next = Array.from(merged.values()).sort((a,b) => a.name.localeCompare(b.name, "pt-BR"));
    const changed = JSON.stringify(next) !== JSON.stringify(savedGroupRosters);
    savedGroupRosters = next;
    if (!savedGroupRosters.some(group => group.id === selectedSavedGroupId)) selectedSavedGroupId = savedGroupRosters[0]?.id || "";
    if (changed && playerRole === "GM" && obrReady) {
      // O Mestre replica os modelos recuperados na metadata da sala atual;
      // jogadores apenas leem o backup e não sobrescrevem a sala.
      await persistSharedValue(ROOM_SAVED_GROUPS_KEY, savedGroupRosters);
    }
    if (currentTab === "grupo" || currentTab === "meus-personagens") renderTabContent();
    if (showFeedback) showSimpleToast("Grupos recuperados", `${savedGroupRosters.length} grupo(s) disponíveis, incluindo os backups do GitHub.`);
  } catch (error) {
    console.warn("[Cicatrizes] Falha ao recuperar grupos do GitHub:", error);
    if (showFeedback) showSimpleToast("Falha ao recuperar grupos", error instanceof Error ? error.message : "Verifique o backend e tente novamente.");
  }
}

async function persistSavedGroupRosters(next: SavedGroupRoster[]) {
  if (playerRole !== "GM" || !obrReady) throw new Error("Somente o Mestre pode salvar grupos.");
  // Evita gravar modelos vazios ou estruturas corrompidas.
  if (next.length > 30 || next.some(group => !group.id || !group.name || !Array.isArray(group.members) || group.members.length > 50)) {
    throw new Error("Limite ou estrutura inválida dos grupos salvos.");
  }
  const previous = savedGroupRosters;
  await persistSharedValue(ROOM_SAVED_GROUPS_KEY, next);
  savedGroupRosters = next;
  if (!savedGroupRosters.some(group => group.id === selectedSavedGroupId)) selectedSavedGroupId = savedGroupRosters[0]?.id || "";
  if (currentTab === "grupo" || currentTab === "meus-personagens") renderTabContent();
  const changedGroups = next.filter(group => JSON.stringify(previous.find(old => old.id === group.id)) !== JSON.stringify(group));
  for (const group of changedGroups) {
    try { const result = await backupSavedGroupRosterToGithub(group); console.info("[Cicatrizes] Grupo e integrantes salvos no GitHub:", result.path, result.files); }
    catch (error) { console.warn("[Cicatrizes] Backup do grupo pendente:", group.name, error); showSimpleToast("Grupo salvo na sala; backup pendente", error instanceof Error ? error.message : "Não foi possível enviar o grupo ao GitHub."); }
  }
}

async function saveSavedMemberEditAccess(memberIndex: number) {
  if (playerRole !== "GM" || !obrReady) return;
  const group = savedGroupRosters.find(entry => entry.id === selectedSavedGroupId);
  const member = group?.members[memberIndex];
  const select = document.querySelector<HTMLSelectElement>(`[data-member-edit-access="${memberIndex}"]`);
  if (!group || !member || !select) return;
  const allowedIds = Array.from(select.selectedOptions).map(option => option.value).filter(Boolean);
  const memberId = String(member.metadata[GROUP_MEMBER_ID_KEY] || member.id);
  const next = savedGroupRosters.map(entry => { const hasMember = entry.members.some(saved => String(saved.metadata[GROUP_MEMBER_ID_KEY] || saved.id) === memberId); return hasMember ? { ...entry, updatedAt: Date.now(), members: entry.members.map(saved => String(saved.metadata[GROUP_MEMBER_ID_KEY] || saved.id) === memberId ? { ...saved, metadata: { ...saved.metadata, [EDIT_ACCESS_KEY]: allowedIds } } as Item : saved) } : entry; });
  try {
    await persistSavedGroupRosters(next);
    const copies = await OBR.scene.items.getItems(item => item.layer === "CHARACTER" && String(item.metadata[GROUP_MEMBER_ID_KEY] || item.id) === memberId);
    if (copies.length) await OBR.scene.items.updateItems(copies, drafts => { for (const draft of drafts) draft.metadata[EDIT_ACCESS_KEY] = [...allowedIds]; });
    await refreshSceneTokens();
    showSimpleToast("Permissões salvas", allowedIds.length ? `${allowedIds.length} jogador(es) agora podem editar esta ficha, mesmo sem o token na cena.` : "Nenhum jogador adicional está autorizado a editar esta ficha.");
  } catch (error) { showSimpleToast("Falha ao salvar permissões", error instanceof Error ? error.message : "Não foi possível gravar as permissões na sala."); }
}

async function saveNewGroupRoster() {
  const nameInput = document.getElementById("saved-group-name") as HTMLInputElement | null;
  const name = nameInput?.value.trim();
  if (!name) { showSimpleToast("Nome obrigatório", "Informe um nome para o grupo antes de salvar."); nameInput?.focus(); return; }
  const tokens = await OBR.scene.items.getItems(item => item.layer === "CHARACTER" && item.metadata[TOKEN_GROUP_KEY] === true && Boolean(item.metadata[TOKEN_META_KEY]));
  if (!tokens.length) { showSimpleToast("Grupo vazio", "Marque ao menos um jogador ou NPC na lista de membros."); return; }
  if (savedGroupRosters.length >= 30) { showSimpleToast("Limite atingido", "A sala pode manter até 30 grupos salvos."); return; }
  const members = tokens.map(item => {
    const copy = JSON.parse(JSON.stringify(item)) as Item;
    copy.metadata[GROUP_MEMBER_ID_KEY] = String(item.metadata[GROUP_MEMBER_ID_KEY] || item.id);
    return copy;
  });
  const next: SavedGroupRoster = { id:createSavedGroupId(), name, createdAt:Date.now(), updatedAt:Date.now(), members };
  try {
    await persistSavedGroupRosters([...savedGroupRosters,next]);
    selectedSavedGroupId = next.id;
    renderTabContent();
    showSimpleToast("Grupo salvo", `“${name}” foi salvo com ${members.length} token(s), incluindo fichas e retratos.`);
  } catch (error) { showSimpleToast("Falha ao salvar", error instanceof Error ? error.message : "Não foi possível salvar os tokens nos metadados da sala."); }
}

async function updateSelectedSavedGroup() {
  const selected = savedGroupRosters.find(group => group.id === selectedSavedGroupId);
  if (!selected) return;
  const tokens = await OBR.scene.items.getItems(item => item.layer === "CHARACTER" && item.metadata[TOKEN_GROUP_KEY] === true && Boolean(item.metadata[TOKEN_META_KEY]));
  if (!tokens.length) { showSimpleToast("Grupo vazio", "Marque os integrantes desejados antes de atualizar o modelo."); return; }
  const next = savedGroupRosters.map(group => group.id === selected.id
    ? { ...group, members:tokens.map(item => { const copy=JSON.parse(JSON.stringify(item)) as Item; const memberId=String(item.metadata[GROUP_MEMBER_ID_KEY] || item.id); const previous=selected.members.find(saved=>String(saved.metadata[GROUP_MEMBER_ID_KEY] || saved.id)===memberId); copy.metadata[GROUP_MEMBER_ID_KEY]=memberId; if (previous && Array.isArray(previous.metadata[EDIT_ACCESS_KEY])) copy.metadata[EDIT_ACCESS_KEY]=[...(previous.metadata[EDIT_ACCESS_KEY] as string[])]; return copy; }), updatedAt:Date.now() }
    : group);
  try {
    await persistSavedGroupRosters(next);
    showSimpleToast("Grupo atualizado", `“${selected.name}” agora possui ${tokens.length} integrante(s).`);
  } catch (error) { showSimpleToast("Falha ao atualizar", error instanceof Error ? error.message : "Não foi possível atualizar o grupo."); }
}

async function pasteSelectedSavedGroup() {
  const selected = savedGroupRosters.find(group => group.id === selectedSavedGroupId);
  if (!selected || !selected.members.length) { showSimpleToast("Grupo vazio", "Este modelo não possui tokens para colar."); return; }
  try {
    // Usa o centro exato da área visível do Mestre como ponto de inserção.
    // inverseTransformPoint converte o centro em coordenadas do mundo da cena.
    const [viewportWidth, viewportHeight] = await Promise.all([
      OBR.viewport.getWidth(),
      OBR.viewport.getHeight()
    ]);
    const placementPoint = await OBR.viewport.inverseTransformPoint({
      x: viewportWidth / 2,
      y: viewportHeight / 2
    });
    const copies = selected.members.map(saved => ({
      ...JSON.parse(JSON.stringify(saved)),
      id: createSavedGroupId(),
      // Mantém o identificador lógico do integrante para sincronizar edições entre grupos e cenas.
      // Todos os integrantes são inseridos no mesmo ponto, sem espaçamento automático.
      position: { x: placementPoint.x, y: placementPoint.y },
      metadata: { ...saved.metadata, [GROUP_MEMBER_ID_KEY]: String(saved.metadata[GROUP_MEMBER_ID_KEY] || saved.id), [TOKEN_GROUP_KEY]: true }
    } as Item));
    // A formação colada passa a ser a formação atual da aba Grupo.
    const currentTokens = await OBR.scene.items.getItems(item => item.layer === "CHARACTER");
    if (currentTokens.length) await OBR.scene.items.updateItems(currentTokens, drafts => {
      for (const draft of drafts) draft.metadata[TOKEN_GROUP_KEY] = false;
    });
    await OBR.scene.items.addItems(copies);
    for (const item of copies) lastKnownTokenPositions.set(item.id,{ ...item.position });
    await refreshSceneTokens();
    showSimpleToast("Grupo colado na mesa", `Foram inseridos ${copies.length} token(s) de “${selected.name}”. As cópias possuem fichas independentes.`);
  } catch (error) {
    console.error("[Cicatrizes] Falha ao colar grupo salvo.",error);
    showSimpleToast("Não foi possível colar", "O Owlbear recusou a inserção dos tokens. Confira se os itens salvos ainda possuem imagens acessíveis.");
  }
}

async function deleteSelectedSavedGroup() {
  const selected = savedGroupRosters.find(group => group.id === selectedSavedGroupId);
  if (!selected) return;
  const confirmed = await confirmDialog({
    title: "EXCLUIR MODELO DE GRUPO",
    message: `Excluir o modelo “${selected.name}”? Os tokens que já estão na mesa não serão removidos.`,
    confirmLabel: "Excluir modelo",
    danger: true
  });
  if (!confirmed) return;
  try {
    await persistSavedGroupRosters(savedGroupRosters.filter(group => group.id !== selected.id));
    showSimpleToast("Grupo excluído","Somente o modelo salvo foi removido; os tokens da cena foram preservados.");
  } catch { showSimpleToast("Falha ao excluir","Não foi possível atualizar os grupos salvos."); }
}

function openSavedGroupMemberById(groupId: string, memberId: string, returnTab: "grupo" | "meus-personagens") {
  const group = savedGroupRosters.find(entry => entry.id === groupId);
  const member = group?.members.find(entry => String(entry.metadata[GROUP_MEMBER_ID_KEY] || entry.id) === memberId);
  if (!group || !member) { showSimpleToast("Personagem indisponível", "O modelo salvo não contém mais este personagem."); return; }
  const sheet = member.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
  if (!sheet) { showSimpleToast("Ficha ausente", "Este integrante salvo não contém uma ficha Cicatrizes."); return; }
  const grants = Array.isArray(member.metadata[EDIT_ACCESS_KEY]) ? member.metadata[EDIT_ACCESS_KEY] as string[] : [];
  if (!canAccessCharacterSheet(sheet, member.createdUserId, grants)) { showSimpleToast("Acesso negado", "O Mestre não concedeu acesso a esta ficha."); return; }
  editingSavedGroupMember = { groupId: group.id, memberId, displayName: sheet.name || member.name || "Integrante", returnTab };
  activeTokenId = null;
  character = hydrateCharacter(JSON.parse(JSON.stringify(sheet)) as CicatrizesCharacter);
  resetHistoryBaseline();
  currentTab = "base";
  document.querySelectorAll<HTMLButtonElement>(".tab-btn").forEach(tab => tab.classList.toggle("active", tab.dataset.tab === "base"));
  ensureSavedGroupEditBanner(); renderAll();
  showSimpleToast("Editando ficha salva", "As alterações serão salvas no grupo e sincronizadas com cópias presentes na cena.");
}
function openSavedGroupMember(index: number) {
  const group = savedGroupRosters.find(entry => entry.id === selectedSavedGroupId);
  const member = group?.members[index];
  if (group && member) openSavedGroupMemberById(group.id, String(member.metadata[GROUP_MEMBER_ID_KEY] || member.id), "grupo");
}

function ensureSavedGroupEditBanner() {
  let banner = document.getElementById("saved-group-edit-banner");
  if (!banner) {
    banner = document.createElement("div");
    banner.id = "saved-group-edit-banner";
    banner.className = "saved-group-edit-banner";
    const layout = document.getElementById("sheet-layout");
    layout?.parentElement?.insertBefore(banner, layout);
  }
  const tokenSelector = document.getElementById("token-selector") as HTMLSelectElement | null;
  if (tokenSelector) tokenSelector.disabled = true;
  const returnTab = editingSavedGroupMember?.returnTab || "grupo";
  banner.innerHTML = `<strong>EDITANDO FICHA SALVA — ${escapeHtml(editingSavedGroupMember?.displayName || character.name)}</strong><span>Salvamento automático nos grupos salvos.</span><button type="button" id="btn-exit-saved-group-edit">VOLTAR</button>`;
  document.getElementById("btn-exit-saved-group-edit")?.addEventListener("click", () => {
    if (saveTimer) window.clearTimeout(saveTimer);
    void persistSavedGroupMemberSheet(true);
    editingSavedGroupMember = null;
    const tokenSelector = document.getElementById("token-selector") as HTMLSelectElement | null;
    if (tokenSelector) tokenSelector.disabled = false;
    currentTab = returnTab;
    document.querySelectorAll<HTMLButtonElement>(".tab-btn").forEach(tab => tab.classList.toggle("active", tab.dataset.tab === returnTab));
    banner?.remove();
    renderAll();
  });
}

async function removeSavedGroupMember(index: number) {
  const selected = savedGroupRosters.find(group => group.id === selectedSavedGroupId);
  if (!selected || !selected.members[index]) return;
  const next = savedGroupRosters.map(group => group.id === selected.id
    ? { ...group, members:group.members.filter((_,memberIndex)=>memberIndex!==index), updatedAt:Date.now() }
    : group);
  try { await persistSavedGroupRosters(next); showSimpleToast("Integrante removido","O token foi removido apenas do modelo salvo."); }
  catch { showSimpleToast("Falha ao editar","Não foi possível atualizar o modelo."); }
}

function bindTabGrupoEvents() {
  document.querySelectorAll<HTMLButtonElement>("[data-open-current-group-member]").forEach(button=>button.addEventListener("click",()=>{
    const token=sceneTokens.find(entry=>entry.id===button.dataset.openCurrentGroupMember);
    if(!token?.sheet || !canAccessCharacterSheet(token.sheet,token.ownerId,token.editAccessIds)) { showSimpleToast("Acesso negado","Você só pode editar sua própria ficha."); return; }
    activeTokenId=token.id; editingSavedGroupMember=null; character=hydrateCharacter(JSON.parse(JSON.stringify(token.sheet)) as CicatrizesCharacter); currentTab="base";
    document.querySelectorAll<HTMLButtonElement>(".tab-btn").forEach(tab=>tab.classList.toggle("active",tab.dataset.tab==="base")); renderAll();
  }));
  document.querySelectorAll<HTMLButtonElement>("[data-open-saved-member]").forEach(button=>button.addEventListener("click",()=>openSavedGroupMember(Number(button.dataset.openSavedMember))));
  document.getElementById("saved-group-select")?.addEventListener("change",event=>{ selectedSavedGroupId=(event.currentTarget as HTMLSelectElement).value; renderTabContent(); });
  if (playerRole !== "GM") return;
  document.querySelectorAll<HTMLInputElement>("[data-group-token]").forEach(input => {
    input.addEventListener("change", async () => {
      const tokenId = input.dataset.groupToken;
      if (!tokenId) return;
      input.disabled = true;
      try {
        await OBR.scene.items.updateItems([tokenId], items => { for (const item of items) item.metadata[TOKEN_GROUP_KEY] = input.checked; });
        await refreshSceneTokens();
        showSimpleToast(input.checked ? "Adicionado à formação atual" : "Removido da formação atual", "Salve um novo modelo ou atualize o selecionado para registrar esta composição.");
      } catch {
        input.checked = !input.checked;
        showSimpleToast("Não foi possível atualizar", "Verifique se o token ainda está na cena.");
      } finally { input.disabled = false; }
    });
  });
  document.getElementById("btn-save-new-group")?.addEventListener("click",()=>void saveNewGroupRoster());
  document.getElementById("btn-sync-scene-sheets")?.addEventListener("click",()=>void syncSavedGroupMembersToCurrentScene(true));
  document.getElementById("btn-sync-github-groups")?.addEventListener("click",()=>void restoreSavedGroupsFromGithub(true));
  document.getElementById("btn-update-saved-group")?.addEventListener("click",()=>void updateSelectedSavedGroup());
  document.getElementById("btn-paste-saved-group")?.addEventListener("click",()=>void pasteSelectedSavedGroup());
  document.getElementById("btn-delete-saved-group")?.addEventListener("click",()=>void deleteSelectedSavedGroup());
  document.querySelectorAll<HTMLButtonElement>("[data-remove-saved-member]").forEach(button=>button.addEventListener("click",()=>void removeSavedGroupMember(Number(button.dataset.removeSavedMember))));
  document.querySelectorAll<HTMLButtonElement>("[data-save-member-access]").forEach(button=>button.addEventListener("click",()=>void saveSavedMemberEditAccess(Number(button.dataset.saveMemberAccess))));
  document.querySelectorAll<HTMLButtonElement>("[data-open-saved-member]").forEach(button=>button.addEventListener("click",()=>openSavedGroupMember(Number(button.dataset.openSavedMember))));
}

/* ---------------------------------------------------------
   ABA 9: ORIGEM & NOTAS
--------------------------------------------------------- */
function renderTabOrigem(): string {
  const portrait = character.notes.portraitImage || "";
  const safePortrait = /^(https?:\/\/|data:image\/)/i.test(portrait) ? portrait : "";
  return `
    <section class="panel-card character-portrait-panel">
      <div class="panel-header">
        <div><h2 class="section-title">RETRATO DO PERSONAGEM</h2><p class="section-sub">Importe uma imagem ou informe um link para identificar visualmente seu mercenário.</p></div>
      </div>
      <div class="character-portrait-layout">
        <div class="character-portrait-preview">${safePortrait ? `<img src="${escapeHtml(safePortrait)}" alt="Retrato de ${escapeHtml(character.name || "personagem")}" />` : '<span class="portrait-placeholder">Sem retrato</span>'}</div>
        <div class="character-portrait-controls">
          <label class="field-group"><span>LINK DA IMAGEM</span><input id="nt-portrait-url" type="url" value="${safePortrait.startsWith("http") ? escapeHtml(safePortrait) : ""}" placeholder="https://site.com/imagem.jpg" /></label>
          <div class="portrait-actions">
            <label class="btn btn-amber portrait-file-label" for="nt-portrait-file">Importar arquivo</label>
            <input id="nt-portrait-file" type="file" accept="image/*" hidden />
            <button id="nt-portrait-apply-url" type="button" class="btn btn-dark">Usar link</button>
            <button id="nt-portrait-remove" type="button" class="btn-danger-mini" ${safePortrait ? "" : "disabled"}>Remover foto</button>
          </div>
          <p class="section-sub">Arquivos são redimensionados e comprimidos antes de serem salvos na ficha. Imagens por link dependem de permanecerem disponíveis no endereço informado.</p>
          <p id="nt-portrait-status" class="section-sub" role="status"></p>
        </div>
      </div>
    </section>
    <div class="grid-2">
      <section class="panel-card">
        <div class="panel-header">
          <h2 class="section-title">CONCEITO, JURAMENTOS &amp; TABUS</h2>
        </div>
        <div class="field-group" style="margin-bottom: 10px;">
          <label>CONCEITO DO MERCENÁRIO &amp; MOTIVAÇÃO EM FILLY</label>
          <textarea id="nt-concept" rows="4" placeholder="Quem é você, por que aceita contratos arriscados...">${escapeHtml(character.notes.concept)}</textarea>
        </div>
        <div class="field-group">
          <label>JURAMENTOS, TABUS &amp; REGRAS DE CONDUTA</label>
          <textarea id="nt-vows" rows="4" placeholder="Votos religiosos, cláusulas de pacto, dívidas...">${escapeHtml(character.notes.vowsAndTaboos)}</textarea>
        </div>
      </section>

      <section class="panel-card">
        <div class="panel-header">
          <h2 class="section-title">CONTATOS, FACÇÕES &amp; HISTÓRICO</h2>
        </div>
        <div class="field-group" style="margin-bottom: 10px;">
          <label>ALIADOS, CONTRATANTES &amp; INIMIGOS</label>
          <textarea id="nt-contacts" rows="4" placeholder="Guildas, mercadores, nobres, inimigos jurados...">${escapeHtml(character.notes.contacts)}</textarea>
        </div>
        <div class="field-group">
          <label>CRÔNICA &amp; ANOTAÇÕES DE SESSÃO</label>
          <textarea id="nt-backstory" rows="4" placeholder="Anotações livres da campanha...">${escapeHtml(character.notes.backstory)}</textarea>
        </div>
      </section>
    </div>
    ${character.characterType === "NPC" ? `
    <section class="panel-card creature-dossier-panel">
      <div class="panel-header"><div><h2 class="section-title">DOSSIÊ &amp; LORE</h2><p class="section-sub">Descrição, natureza, comportamento e origem. Para criaturas do manual, o texto respeita o que está estabelecido; lacunas ficam identificadas para o Mestre.</p></div><span class="panel-tag">REGISTRO NARRATIVO</span></div>
      <div class="field-grid">
        <label class="field-group"><span>O QUE É / DESCRIÇÃO</span><textarea id="nt-creature-description" rows="4" placeholder="Aparência, porte, características e o que torna esta criatura reconhecível...">${escapeHtml(character.notes.creatureDescription || "")}</textarea></label>
        <label class="field-group"><span>NATUREZA / CLASSIFICAÇÃO</span><textarea id="nt-creature-nature" rows="4" placeholder="Espécie, natureza, relação com magia, Eixos, Calamidades ou mundo natural...">${escapeHtml(character.notes.creatureNature || "")}</textarea></label>
        <label class="field-group"><span>COMPORTAMENTO / COMO AGE</span><textarea id="nt-creature-behavior" rows="4" placeholder="Instintos, motivações, hábitos, relações sociais e sinais de alerta...">${escapeHtml(character.notes.creatureBehavior || "")}</textarea></label>
        <label class="field-group"><span>ORIGEM / HABITAT</span><textarea id="nt-creature-origin" rows="4" placeholder="Onde surgiu, onde vive, como se reproduz e o que se sabe sobre sua história...">${escapeHtml(character.notes.creatureOrigin || "")}</textarea></label>
        <label class="field-group span-2"><span>INTELIGÊNCIA &amp; TÁTICAS DE COMBATE</span><textarea id="nt-creature-tactics" rows="5" placeholder="Objetivos em combate, uso do terreno, prioridades, recuo, emboscadas e como reage a mudanças...">${escapeHtml(character.notes.creatureTactics || "")}</textarea></label>
      </div>
      <p class="section-sub">As táticas são orientações de interpretação para o Mestre, não regras novas nem bônus automáticos.</p>
    </section>
    <section class="panel-card creature-ecology-panel">
      <div class="panel-header"><div><h2 class="section-title">ECOLOGIA &amp; VIDA COTIDIANA</h2><p class="section-sub">Como vive quando não está enfrentando os personagens: necessidades, relações e sinais de presença.</p></div><span class="panel-tag">DOSSIÊ DE CAMPO</span></div>
      <div class="field-grid">
        <label class="field-group"><span>ROTINA &amp; COMPORTAMENTO FORA DE COMBATE</span><textarea id="nt-creature-daily-life" rows="5" placeholder="Como ocupa o tempo, descansa, procura recursos, reage a estranhos e resolve problemas sem lutar...">${escapeHtml(character.notes.creatureDailyLife || "")}</textarea></label>
        <label class="field-group"><span>ALIMENTAÇÃO &amp; NECESSIDADES</span><textarea id="nt-creature-diet" rows="4" placeholder="O que consome, como obtém água e alimento, o que precisa para sobreviver...">${escapeHtml(character.notes.creatureDiet || "")}</textarea></label>
        <label class="field-group"><span>REPRODUÇÃO &amp; CICLO DE VIDA</span><textarea id="nt-creature-reproduction" rows="4" placeholder="Como nasce ou surge, ciclo de vida, filhotes, esporos ou criação — se conhecido...">${escapeHtml(character.notes.creatureReproduction || "")}</textarea></label>
        <label class="field-group"><span>VIDA SOCIAL &amp; RELAÇÕES</span><textarea id="nt-creature-social" rows="4" placeholder="Vive só ou em grupos? Tem hierarquia, família, alianças, rivais ou relação com outras espécies?">${escapeHtml(character.notes.creatureSocial || "")}</textarea></label>
        <label class="field-group"><span>TERRITÓRIO &amp; HABITAT</span><textarea id="nt-creature-territory" rows="4" placeholder="Onde vive, que recursos procura, como marca ou defende território e quando migra...">${escapeHtml(character.notes.creatureTerritory || "")}</textarea></label>
        <label class="field-group"><span>RASTROS &amp; SINAIS DE PRESENÇA</span><textarea id="nt-creature-signs" rows="4" placeholder="Pegadas, odores, sons, ninhos, restos, marcas e alterações no ambiente...">${escapeHtml(character.notes.creatureSigns || "")}</textarea></label>
      </div>
    </section>
    <section class="panel-card creature-image-prompt-panel">
      <div class="panel-header"><div><h2 class="section-title">PROMPT PARA GERAR IMAGEM</h2><p class="section-sub">Prompt preparado para arte de referência da criatura. A geração de imagem é independente do Owlbear.</p></div><span class="panel-tag">REFERÊNCIA VISUAL</span></div>
      <label class="field-group"><span>PROMPT DA CRIATURA / PERSONAGEM</span><textarea id="nt-image-prompt" rows="7" placeholder="Descreva a arte desejada...">${escapeHtml(character.notes.imagePrompt || "")}</textarea></label>
      <div class="panel-actions"><button id="nt-copy-image-prompt" type="button" class="btn btn-amber">Copiar prompt</button><span id="nt-image-prompt-status" class="section-sub" role="status"></span></div>
    </section>
    ` : ""}
  `;
}

function bindTabOrigemEvents() {
  const fileInput = document.getElementById("nt-portrait-file") as HTMLInputElement | null;
  const urlInput = document.getElementById("nt-portrait-url") as HTMLInputElement | null;
  const status = document.getElementById("nt-portrait-status");
  const setPortrait = (value: string) => {
    character.notes.portraitImage = value;
    scheduleSave();
    renderTabContent();
  };
  document.getElementById("nt-portrait-apply-url")?.addEventListener("click", () => {
    const value = urlInput?.value.trim() || "";
    if (!/^https?:\/\//i.test(value)) {
      if (status) status.textContent = "Informe um endereço de imagem iniciado por http:// ou https://.";
      return;
    }
    setPortrait(value);
  });
  fileInput?.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      if (status) status.textContent = "Selecione um arquivo de imagem.";
      fileInput.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => { if (status) status.textContent = "Não foi possível ler o arquivo."; };
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => { if (status) status.textContent = "Imagem inválida ou não suportada."; };
      image.onload = () => {
        const maxDimension = 900;
        const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        if (!context) { if (status) status.textContent = "Não foi possível processar a imagem."; return; }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL("image/jpeg", 0.78);
        if (compressed.length > 900_000) {
          if (status) status.textContent = "A imagem ainda ficou muito grande. Escolha uma imagem menor.";
          return;
        }
        setPortrait(compressed);
      };
      image.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
  document.getElementById("nt-portrait-remove")?.addEventListener("click", () => setPortrait(""));
  const bindNote = (id: string, key: keyof CicatrizesCharacter["notes"]) => {
    const el = document.getElementById(id) as HTMLTextAreaElement | null;
    el?.addEventListener("input", () => {
      character.notes[key] = el.value;
      scheduleSave();
    });
  };
  bindNote("nt-concept", "concept");
  bindNote("nt-vows", "vowsAndTaboos");
  bindNote("nt-contacts", "contacts");
  bindNote("nt-backstory", "backstory");
  bindNote("nt-creature-description", "creatureDescription");
  bindNote("nt-creature-nature", "creatureNature");
  bindNote("nt-creature-behavior", "creatureBehavior");
  bindNote("nt-creature-origin", "creatureOrigin");
  bindNote("nt-creature-tactics", "creatureTactics");
  bindNote("nt-creature-daily-life", "creatureDailyLife");
  bindNote("nt-creature-diet", "creatureDiet");
  bindNote("nt-creature-reproduction", "creatureReproduction");
  bindNote("nt-creature-social", "creatureSocial");
  bindNote("nt-creature-territory", "creatureTerritory");
  bindNote("nt-creature-signs", "creatureSigns");
  bindNote("nt-image-prompt", "imagePrompt");
  document.getElementById("nt-copy-image-prompt")?.addEventListener("click", async () => {
    const prompt = (document.getElementById("nt-image-prompt") as HTMLTextAreaElement | null)?.value || "";
    const status = document.getElementById("nt-image-prompt-status");
    try {
      await navigator.clipboard.writeText(prompt);
      if (status) status.textContent = "Prompt copiado.";
    } catch {
      if (status) status.textContent = "Não foi possível copiar automaticamente. Selecione o texto e copie manualmente.";
    }
  });
}

/* ---------------------------------------------------------
   ABA 10: MESA & PAINEL DO MESTRE
--------------------------------------------------------- */
function updateGmButtonVisibility() {
  document.getElementById("btn-mestre")?.classList.toggle("hidden", !obrReady || playerRole !== "GM");
}

function parseHpAdjustment(expression: string): { delta: number; formula: string; rolls: number[] } | null {
  const clean = expression.replace(/\s+/g, "").toLowerCase();
  if (!clean) return null;
  const sign = clean.startsWith("-") ? -1 : 1;
  const unsigned = clean.startsWith("+") || clean.startsWith("-") ? clean.slice(1) : clean;
  if (/^\\d+$/.test(unsigned)) {
    const amount = Number(unsigned);
    return Number.isSafeInteger(amount) ? { delta: sign * amount, formula: clean, rolls: [] } : null;
  }
  const rolled = parseAndRollDice(unsigned);
  if (!rolled) return null;
  return { delta: sign * rolled.total, formula: clean, rolls: rolled.rolls };
}

const AREA_TEMPLATE_PREVIEW_KEY = `${EXT_ID}/area-template-preview`;
const AREA_SAVED_KEY = `${EXT_ID}/area-template-saved`;
const AREA_TEMPLATE_SAVED_LIMIT = 40;
const DRAW_TOOL_ID = "rodeo.owlbear.tool/drawing";
const AREA_TEMPLATE_MODE_ID = `${EXT_ID}/area-template/draw`;
const AREA_TEMPLATE_PANEL_ID = `${EXT_ID}/area-template-panel`;
const AREA_TEMPLATE_COMMAND_CHANNEL = `${EXT_ID}/area-template-command`;
const AREA_TEMPLATE_STATE_CHANNEL = `${EXT_ID}/area-template-state`;
let areaTemplateKind: AreaTemplateKind = "cone";
let areaTemplateSize = 6;
let areaTemplateDirection = 0;
let areaTemplateAngle = 90;
let areaTemplateWidth = 1.5;
let areaTemplateOriginTokenId = "";
let areaTemplatePointOrigin: { x: number; y: number } | null = null;
let areaTemplateSkill = "Visão";
let areaToolActive = false;
let lastAreaTemplateResult: { result: AreaTemplateResult; originName: string; gridMeters: number; totalTokens: number } | null = null;
let lastAreaTemplateFeedback: AreaToolFeedbackPayload | null = null;
let savedAreaTemplates: SavedAreaTemplate[] = [];

interface SavedAreaTemplate {
  id: string;
  name: string;
  kind: AreaTemplateKind;
  size: number;
  direction: number;
  angle: number;
  width: number;
  originTokenId: string;
  pointOrigin: { x: number; y: number } | null;
  originName: string;
  summary: string;
  createdAt: number;
}

interface AreaToolFeedbackPayload {
  title: string;
  lines: string[];
  tone?: "ok" | "warn" | "danger";
}

interface AreaToolResultPayload {
  label: string;
  originName: string;
  gridMeters: number;
  totalAffected: number;
  totalTokens: number;
  affected: Array<{ id: string; name: string; distanceMeters: number }>;
}

interface AreaToolStatePayload {
  active: boolean;
  kind: AreaTemplateKind;
  size: number;
  direction: number;
  angle: number;
  width: number;
  originTokenId: string;
  pointOrigin: { x: number; y: number } | null;
  tokens: Array<{ id: string; name: string }>;
  result: AreaToolResultPayload | null;
  skills: string[];
  skill: string;
  feedback: AreaToolFeedbackPayload | null;
  savedAreas: Array<{ id: string; name: string; summary: string; kind: AreaTemplateKind; size: number; direction: number; angle: number; width: number; originName: string }>;
  updatedAt: number;
}

async function readSceneGrid(): Promise<{ gridMeters: number; cellSizeWorld: number; metric: GridMetric }> {
  let cellSizeWorld = 100;
  let gridMeters = 1.5;
  let metric: GridMetric = "chebyshev";
  try {
    const dpi = await OBR.scene.grid.getDpi();
    if (Number.isFinite(dpi) && dpi > 0) cellSizeWorld = dpi;
  } catch { /* usa padrão */ }
  try {
    const scale = await OBR.scene.grid.getScale();
    const unit = String(scale?.parsed?.unit || "").toLowerCase();
    const factors: Record<string, number> = { m: 1, meter: 1, meters: 1, metro: 1, metros: 1, km: 1000, cm: 0.01, mm: 0.001, ft: 0.3048, feet: 0.3048, foot: 0.3048, in: 0.0254 };
    const mult = Number(scale?.parsed?.multiplier) || 0;
    if (mult > 0) gridMeters = mult * (factors[unit] ?? 1);
  } catch { /* usa padrão */ }
  try {
    const measurement = await OBR.scene.grid.getMeasurement();
    if (measurement === "EUCLIDEAN" || measurement === "ALTERNATING") metric = "euclidean";
    else if (measurement === "MANHATTAN") metric = "manhattan";
  } catch { /* usa padrão */ }
  return { gridMeters, cellSizeWorld, metric };
}

function buildAreaTemplateSpec(origin: { x: number; y: number }, grid: { gridMeters: number; cellSizeWorld: number; metric: GridMetric }): AreaTemplateSpec {
  return {
    kind: areaTemplateKind,
    origin,
    sizeMeters: Math.max(0.5, Number(areaTemplateSize) || 0.5),
    directionDeg: Number(areaTemplateDirection) || 0,
    angleDeg: Math.max(1, Math.min(360, Number(areaTemplateAngle) || 90)),
    widthMeters: Math.max(0, Number(areaTemplateWidth) || grid.gridMeters),
    gridMeters: grid.gridMeters,
    cellSizeWorld: grid.cellSizeWorld,
    metric: grid.metric
  };
}

function areaTemplatePointLabel(point: { x: number; y: number }): string {
  return `Ponto no mapa (${Math.round(point.x)}, ${Math.round(point.y)})`;
}

async function readAreaTemplateTokens(): Promise<Array<{ id: string; name: string }>> {
  try {
    const items = await OBR.scene.items.getItems((item: Item) => item.layer === "CHARACTER");
    return items.map(item => {
      const sheet = item.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
      return { id: item.id, name: sheet?.name || item.name || item.id };
    });
  } catch {
    return sceneTokens.map(t => ({ id: t.id, name: t.name || t.id }));
  }
}

async function sendAreaTemplateState(tokens?: Array<{ id: string; name: string }>): Promise<void> {
  if (!OBR.isAvailable) return;
  try {
    let items: Item[] = [];
    try { items = await OBR.scene.items.getItems((item: Item) => item.layer === "CHARACTER"); } catch { items = []; }
    const list = tokens || (items.length
      ? items.map(item => {
          const sheet = item.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
          return { id: item.id, name: sheet?.name || item.name || item.id };
        })
      : await readAreaTemplateTokens());
    const skills = areaSkillNames(items);
    if (!skills.length) skills.push(areaTemplateSkill || "Visão");
    if (!skills.some(name => areaNorm(name) === areaNorm(areaTemplateSkill))) areaTemplateSkill = skills[0];
    const payload: AreaToolStatePayload = {
      active: areaToolActive,
      kind: areaTemplateKind,
      size: areaTemplateSize,
      direction: areaTemplateDirection,
      angle: areaTemplateAngle,
      width: areaTemplateWidth,
      originTokenId: areaTemplateOriginTokenId,
      pointOrigin: areaTemplatePointOrigin ? { ...areaTemplatePointOrigin } : null,
      tokens: list,
      result: lastAreaTemplateResult ? {
        label: lastAreaTemplateResult.result.label,
        originName: lastAreaTemplateResult.originName,
        gridMeters: lastAreaTemplateResult.gridMeters,
        totalAffected: lastAreaTemplateResult.result.totalAffected,
        totalTokens: lastAreaTemplateResult.totalTokens,
        affected: lastAreaTemplateResult.result.affected.map(t => ({ id: t.id, name: t.name, distanceMeters: t.distanceMeters }))
      } : null,
      skills,
      skill: areaTemplateSkill,
      feedback: lastAreaTemplateFeedback ? { ...lastAreaTemplateFeedback, lines: [...lastAreaTemplateFeedback.lines] } : null,
      savedAreas: savedAreaTemplates.map(template => ({
        id: template.id,
        name: template.name,
        summary: template.summary,
        kind: template.kind,
        size: template.size,
        direction: template.direction,
        angle: template.angle,
        width: template.width,
        originName: template.originName
      })),
      updatedAt: Date.now()
    };
    await OBR.broadcast.sendMessage(AREA_TEMPLATE_STATE_CHANNEL, payload, { destination: "LOCAL" });
  } catch { /* painel pode estar fechado */ }
}

const areaNorm = (value: unknown) => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

function areaSkillNames(items: Item[] = []): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  const add = (value: unknown) => {
    const clean = String(value ?? "").trim();
    if (!clean) return;
    const key = areaNorm(clean);
    if (seen.has(key)) return;
    seen.add(key);
    names.push(clean);
  };
  for (const skill of createDefaultSkills()) add(skill.name);
  for (const item of items) {
    const raw = item.metadata?.[TOKEN_META_KEY] as Partial<CicatrizesCharacter> | undefined;
    if (!raw) continue;
    const sheet = hydrateCharacter(raw);
    for (const skill of sheet.skills || []) add(skill.name);
    for (const craft of sheet.crafts || []) add(craft.name);
  }
  return names;
}

function normalizeSavedAreaTemplates(raw: unknown): SavedAreaTemplate[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap(entry => {
    if (!entry || typeof entry !== "object") return [];
    const value = entry as Record<string, unknown>;
    const kind = (["cone", "circle", "line", "cube"] as AreaTemplateKind[]).find(k => k === value.kind);
    if (!kind) return [];
    const name = String(value.name ?? "").trim().slice(0, 60);
    if (!name) return [];
    const rawPoint = value.pointOrigin as { x?: unknown; y?: unknown } | null | undefined;
    const pointOrigin = rawPoint && Number.isFinite(Number(rawPoint.x)) && Number.isFinite(Number(rawPoint.y))
      ? { x: Number(rawPoint.x), y: Number(rawPoint.y) } : null;
    const size = Math.max(0.5, Number(value.size) || 6);
    const direction = Number.isFinite(Number(value.direction)) ? Number(value.direction) : 0;
    const angle = Math.max(1, Math.min(360, Number(value.angle) || 90));
    const width = Math.max(0, Number(value.width) || 1.5);
    const originName = String(value.originName ?? "").trim();
    const label = areaTemplateLabel({ kind, sizeMeters: size, angleDeg: angle, widthMeters: width, gridMeters: 1.5 });
    return [{
      id: String(value.id || `area_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`),
      name,
      kind,
      size,
      direction,
      angle,
      width,
      originTokenId: String(value.originTokenId || ""),
      pointOrigin,
      originName,
      summary: String(value.summary || `${label}${originName ? ` • ${originName}` : ""}`),
      createdAt: Number(value.createdAt) || Date.now()
    }];
  }).slice(0, AREA_TEMPLATE_SAVED_LIMIT);
}

async function loadSavedAreaTemplates(): Promise<void> {
  if (!OBR.isAvailable) return;
  try {
    const meta = await OBR.room.getMetadata();
    savedAreaTemplates = normalizeSavedAreaTemplates(await readSharedValue(AREA_SAVED_KEY, meta));
  } catch { /* mantém lista local */ }
}

async function persistSavedAreaTemplates(list: SavedAreaTemplate[]): Promise<void> {
  savedAreaTemplates = list.slice(0, AREA_TEMPLATE_SAVED_LIMIT);
  if (!OBR.isAvailable) return;
  await persistSharedValue(AREA_SAVED_KEY, savedAreaTemplates);
}

function setAreaFeedback(title: string, lines: string[], tone: AreaToolFeedbackPayload["tone"] = "ok") {
  lastAreaTemplateFeedback = { title, lines, tone };
}

async function ensureAreaTemplateResult(): Promise<AreaTemplateResult | null> {
  if (!lastAreaTemplateResult) {
    const pointOrigin = areaTemplatePointOrigin && !areaTemplateOriginTokenId ? { ...areaTemplatePointOrigin } : undefined;
    await previewAreaTemplate(pointOrigin);
  }
  return lastAreaTemplateResult?.result || null;
}

async function handleAreaSaveTemplate(rawName: string, originName: string): Promise<void> {
  const label = areaTemplateLabel({ kind: areaTemplateKind, sizeMeters: areaTemplateSize, angleDeg: areaTemplateAngle, widthMeters: areaTemplateWidth, gridMeters: lastAreaTemplateResult?.gridMeters || 1.5 });
  const fallbackName = `${label}${originName ? ` — ${originName}` : ""}`;
  const name = String(rawName || "").trim().slice(0, 60) || fallbackName.slice(0, 60);
  const cleanOrigin = String(originName || "").trim();
  const entry: SavedAreaTemplate = {
    id: `area_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name,
    kind: areaTemplateKind,
    size: areaTemplateSize,
    direction: areaTemplateDirection,
    angle: areaTemplateAngle,
    width: areaTemplateWidth,
    originTokenId: areaTemplateOriginTokenId || "",
    pointOrigin: areaTemplatePointOrigin ? { ...areaTemplatePointOrigin } : null,
    originName: cleanOrigin,
    summary: `${label}${cleanOrigin ? ` • ${cleanOrigin}` : ""}`,
    createdAt: Date.now()
  };
  try {
    await loadSavedAreaTemplates();
    const next = [entry, ...savedAreaTemplates.filter(template => areaNorm(template.name) !== areaNorm(name))].slice(0, AREA_TEMPLATE_SAVED_LIMIT);
    await persistSavedAreaTemplates(next);
    setAreaFeedback("Área salva", [`"${name}" está disponível para reaplicar.`], "ok");
    showSimpleToast("Área salva", `${name} foi guardada nos metadados da sala.`);
  } catch (error) {
    console.error("[Cicatrizes] Falha ao salvar template de área:", error);
    setAreaFeedback("Salvar área", ["Não foi possível salvar a área na sala. Verifique se você é o Mestre."], "danger");
  }
  await sendAreaTemplateState();
}

async function handleAreaApplySaved(id: string): Promise<void> {
  await loadSavedAreaTemplates();
  const template = savedAreaTemplates.find(entry => entry.id === id);
  if (!template) {
    setAreaFeedback("Abrir área salva", ["Área salva não encontrada."], "warn");
    await sendAreaTemplateState();
    return;
  }
  areaTemplateKind = template.kind;
  areaTemplateSize = template.size;
  areaTemplateDirection = template.direction;
  areaTemplateAngle = template.angle;
  areaTemplateWidth = template.width;
  let originTokenId = template.originTokenId || "";
  if (originTokenId) {
    try {
      const found = await OBR.scene.items.getItems([originTokenId]);
      if (!found.length) originTokenId = "";
    } catch { originTokenId = ""; }
  }
  areaTemplateOriginTokenId = originTokenId;
  areaTemplatePointOrigin = !originTokenId && template.pointOrigin ? { ...template.pointOrigin } : null;
  lastAreaTemplateFeedback = null;
  await previewAreaTemplate(areaTemplatePointOrigin ? { ...areaTemplatePointOrigin } : undefined);
  setAreaFeedback("Área carregada", [`"${template.name}" aplicada ao template atual.`], "ok");
  await sendAreaTemplateState();
}

async function handleAreaDeleteSaved(id: string): Promise<void> {
  try {
    await loadSavedAreaTemplates();
    const next = savedAreaTemplates.filter(entry => entry.id !== id);
    await persistSavedAreaTemplates(next);
    setAreaFeedback("Área removida", ["O template salvo foi removido da sala."], "ok");
  } catch (error) {
    console.error("[Cicatrizes] Falha ao remover área salva:", error);
    setAreaFeedback("Remover área", ["Não foi possível remover a área salva."], "danger");
  }
  await sendAreaTemplateState();
}

async function handleAreaForceTest(rawSkill?: string): Promise<void> {
  const requested = String(rawSkill || areaTemplateSkill || "Visão").trim();
  areaTemplateSkill = requested;
  const result = await ensureAreaTemplateResult();
  if (!result || !result.affected.length) {
    setAreaFeedback(`Forçar teste — ${requested}`, ["Nenhum token dentro da área. Posicione o template sobre os alvos."], "warn");
    await sendAreaTemplateState();
    return;
  }
  const affectedIds = [...new Set(result.affected.map(token => token.id))];
  let targetItems: Item[] = [];
  try { targetItems = await OBR.scene.items.getItems(affectedIds); } catch { targetItems = []; }
  const lines: string[] = [];
  let rolled = 0;
  const orderedItems = result.affected
    .map(affected => targetItems.find(item => item.id === affected.id))
    .filter((item): item is Item => Boolean(item));
  for (const item of orderedItems) {
    const raw = item.metadata[TOKEN_META_KEY] as Partial<CicatrizesCharacter> | undefined;
    if (!raw) { lines.push(`${item.name || item.id}: sem ficha`); continue; }
    const sheet = hydrateCharacter(raw);
    const displayName = sheet.name || item.name || "Personagem";
    const skill = (sheet.skills || []).find(entry => areaNorm(entry.name) === areaNorm(requested));
    const craft = (sheet.crafts || []).find(entry => areaNorm(entry.name) === areaNorm(requested));
    let targetValue: number | null = null;
    if (skill) targetValue = getSkillTotal(skill, sheet);
    else if (craft) targetValue = getCraftTotal(craft, sheet);
    if (targetValue === null) { lines.push(`${displayName}: sem ${requested} na ficha`); continue; }
    const clamped = Math.max(1, Math.min(100, targetValue));
    const roll = Math.floor(Math.random() * 100) + 1;
    const outcome = evaluateD100(roll, clamped);
    lines.push(`${displayName}: ${roll} (Alvo ${clamped}%) — ${outcome}`);
    rolled++;
    await triggerRoll({
      characterName: displayName,
      playerName: sheet.player || playerName || "Mestre",
      label: `Teste em área: ${requested}`,
      formula: `1d100 (Alvo ${clamped})`,
      rolls: [roll],
      total: roll,
      target: clamped,
      outcome
    });
  }
  if (!lines.length) lines.push("Nenhum alvo com ficha para rolar o teste.");
  setAreaFeedback(`Forçar teste — ${requested} (${rolled} rolagem(ns))`, lines, rolled ? "ok" : "warn");
  await sendAreaTemplateState();
}

async function handleAreaRollDamage(rawFormula?: string): Promise<void> {
  const formula = String(rawFormula || "").trim() || "1d6";
  const result = await ensureAreaTemplateResult();
  if (!result || !result.affected.length) {
    setAreaFeedback("Rolar dano", ["Nenhum token dentro da área. Posicione o template sobre os alvos."], "warn");
    await sendAreaTemplateState();
    return;
  }
  const rolledDamage = rollWeaponDamage(formula, character) || (() => {
    const simple = parseAndRollDice(formula);
    return simple ? { total: simple.total, rolls: simple.rolls, formula: simple.clean } : null;
  })();
  if (!rolledDamage) {
    setAreaFeedback("Rolar dano", [`Fórmula inválida: ${formula}. Use algo como 1d6, 2d6+2 ou 1d8 BD.`], "danger");
    await sendAreaTemplateState();
    return;
  }
  const affectedIds = [...new Set(result.affected.map(token => token.id))];
  let targetItems: Item[] = [];
  try { targetItems = await OBR.scene.items.getItems(affectedIds); } catch { targetItems = []; }
  const lines: string[] = [];
  const updates = new Map<string, CicatrizesCharacter>();
  const scarNotifications: Array<{ name: string; player: string; damage: number; hpMax: number; reason: string }> = [];
  const orderedItems = result.affected
    .map(affected => targetItems.find(item => item.id === affected.id))
    .filter((item): item is Item => Boolean(item));
  for (const targetItem of orderedItems) {
    const raw = targetItem.metadata[TOKEN_META_KEY] as Partial<CicatrizesCharacter> | undefined;
    if (!raw) { lines.push(`${targetItem.name || targetItem.id}: ficha não encontrada`); continue; }
    const targetSheet = hydrateCharacter(raw);
    const rd = Math.max(0, calculateDerivedStats(targetSheet).rdTotal || 0);
    const appliedDamage = Math.max(0, rolledDamage.total - rd);
    const scar = evaluateAndMarkScarTrigger(targetItem, targetSheet, appliedDamage);
    if (scar) scarNotifications.push({ name: targetSheet.name || targetItem.name || "Personagem", player: targetSheet.player || "Jogador", damage: appliedDamage, hpMax: scar.hpMax, reason: scar.reason });
    targetSheet.hpCurrent -= appliedDamage;
    updates.set(targetItem.id, targetSheet);
    const hpMax = calculateDerivedStats(targetSheet).hpMax;
    lines.push(`${targetSheet.name || targetItem.name || "Alvo"}: ${appliedDamage} dano (RD ${rd}) → PV ${targetSheet.hpCurrent}/${hpMax}${scar ? " ⚠ CICATRIZ" : ""}`);
  }
  if (updates.size) {
    try {
      await OBR.scene.items.updateItems([...updates.keys()], (drafts) => {
        for (const draft of drafts) {
          const updated = updates.get(draft.id);
          if (!updated) continue;
          draft.metadata[TOKEN_META_KEY] = JSON.parse(JSON.stringify(updated));
          const source = targetItems.find(item => item.id === draft.id);
          if (source?.metadata[TOKEN_SCAR_STATE_KEY]) draft.metadata[TOKEN_SCAR_STATE_KEY] = source.metadata[TOKEN_SCAR_STATE_KEY];
        }
      });
      await syncAllHpBars();
      await refreshSceneTokens();
      broadcastHpBarRefresh();
      for (const id of updates.keys()) await syncAutomaticLifeConditions(id);
      for (const scar of scarNotifications) void notifyScarTrigger(scar.name, scar.player, scar.damage, scar.hpMax, scar.reason);
    } catch (error) {
      console.error("[Cicatrizes] Falha ao aplicar dano em área:", error);
      lines.push("Não foi possível atualizar os tokens da cena.");
    }
  }
  if (!lines.length) lines.push("Nenhum alvo com ficha para receber o dano.");
  const scarMessage = scarNotifications.length
    ? ` | ⚠ GATILHO DE CICATRIZ: ${scarNotifications.map(s => `${s.name} sofreu ${s.damage} PV (limiar ${Math.ceil(s.hpMax * 2 / 3)} PV)`).join("; ")}`
    : "";
  await triggerRoll({
    characterName: character.name || "Mestre",
    playerName: playerName || "Mestre",
    label: `Dano em área (${result.affected.length} alvo(s))${scarNotifications.length ? " ⚠ CICATRIZ" : ""}`,
    formula: `${rolledDamage.formula} = ${rolledDamage.total}${lines.length ? ` | ${lines.join("; ")}` : ""}${scarMessage}`,
    rolls: rolledDamage.rolls,
    total: rolledDamage.total
  });
  if (scarNotifications.length) showSimpleToast("Gatilho de Cicatriz", `${scarNotifications.map(s => s.name).join(", ")} sofreu dano suficiente para gerar cicatriz. O Mestre deve conduzir o restante.`);
  setAreaFeedback(`Rolar dano — ${rolledDamage.formula} = ${rolledDamage.total}`, lines, scarNotifications.length ? "danger" : "ok");
  await sendAreaTemplateState();
}

async function clearAreaTemplatePreview() {
  if (!obrReady || !OBR.scene?.local) return;
  try {
    const existing = await OBR.scene.local.getItems((item: Item) => Boolean(item.metadata[AREA_TEMPLATE_PREVIEW_KEY]));
    if (existing.length) await OBR.scene.local.deleteItems(existing.map(item => item.id));
  } catch { /* pré-visualização local opcional */ }
}

async function clearAreaTemplateState(): Promise<void> {
  lastAreaTemplateResult = null;
  lastAreaTemplateFeedback = null;
  areaTemplatePointOrigin = null;
  await clearAreaTemplatePreview();
  await sendAreaTemplateState();
}

async function previewAreaTemplate(originOverride?: { x: number; y: number }): Promise<boolean> {
  if (!OBR.isAvailable) return false;
  let items: Item[] = [];
  try {
    items = await OBR.scene.items.getItems((item: Item) => item.layer === "CHARACTER");
  } catch { items = []; }
  let originPos: { x: number; y: number };
  let originName: string;
  if (originOverride) {
    originPos = { x: Number(originOverride.x) || 0, y: Number(originOverride.y) || 0 };
    areaTemplatePointOrigin = { ...originPos };
    areaTemplateOriginTokenId = "";
    originName = areaTemplatePointLabel(originPos);
  } else if (areaTemplatePointOrigin && !areaTemplateOriginTokenId) {
    originPos = { ...areaTemplatePointOrigin };
    originName = areaTemplatePointLabel(originPos);
  } else {
    const originId = areaTemplateOriginTokenId || activeTokenId || sceneTokens.find(t => t.hasSheet)?.id || sceneTokens[0]?.id || "";
    const originItem = items.find(item => item.id === originId) || items[0];
    if (!originItem) {
      showSimpleToast("Sem origem", "Adicione um token ao mapa ou clique no mapa para posicionar o template.");
      await sendAreaTemplateState();
      return false;
    }
    originPos = { x: originItem.position.x, y: originItem.position.y };
    const originSheet = originItem.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
    originName = originSheet?.name || originItem.name || originItem.id;
  }
  const grid = await readSceneGrid();
  const spec = buildAreaTemplateSpec(originPos, grid);
  const tokens = items.map(item => {
    const sheet = item.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
    return { id: item.id, name: sheet?.name || item.name || item.id, position: item.position };
  });
  const result = evaluateAreaTemplate(spec, tokens);
  lastAreaTemplateResult = { result, originName, gridMeters: grid.gridMeters, totalTokens: tokens.length };
  lastAreaTemplateFeedback = null;
  await sendAreaTemplateState(tokens.map(t => ({ id: t.id, name: t.name })));
  if (!OBR.scene?.local) return true;
  try {
    await clearAreaTemplatePreview();
    const outline = templateOutlineWorld(spec);
    const additions: Item[] = [];
    if (outline.length >= 3) {
      const origin = outline[0];
      const points = outline.map(p => ({ x: p.x - origin.x, y: p.y - origin.y }));
      additions.push(buildCurve()
        .id(`${EXT_ID}-area-template-outline`)
        .position(origin)
        .points(points)
        .closed(true)
        .fillColor("#f5c451")
        .fillOpacity(0.18)
        .strokeColor("#f7d774")
        .strokeOpacity(0.95)
        .strokeWidth(4)
        .strokeDash([12, 8])
        .tension(0)
        .layer("DRAWING")
        .locked(true)
        .disableHit(true)
        .disableAutoZIndex(true)
        .visible(true)
        .metadata({ [AREA_TEMPLATE_PREVIEW_KEY]: "outline" })
        .build());
    }
    for (const affected of result.affected) {
      let bounds: ItemBoundsLike;
      try { bounds = await OBR.scene.items.getItemBounds([affected.id]); } catch { continue; }
      if (!bounds || !Number.isFinite(bounds.width) || bounds.width <= 0) continue;
      const size = Math.max(bounds.width, bounds.height) * 1.22;
      additions.push(buildShape()
        .id(`${EXT_ID}-area-template-ring-${affected.id}`)
        .shapeType("CIRCLE")
        .width(size)
        .height(size)
        .position({ x: bounds.center.x, y: bounds.center.y })
        .fillColor("#e0492f")
        .fillOpacity(0.14)
        .strokeColor("#ff8a70")
        .strokeOpacity(0.95)
        .strokeWidth(Math.max(4, Math.min(12, size * 0.05)))
        .layer("RULER")
        .locked(true)
        .disableHit(true)
        .visible(true)
        .metadata({ [AREA_TEMPLATE_PREVIEW_KEY]: `ring:${affected.id}` })
        .build());
    }
    if (additions.length) await OBR.scene.local.addItems(additions);
  } catch {
    // O resultado em texto permanece disponível mesmo se o desenho local falhar.
  }
  return true;
}

async function openAreaTemplatePanel(): Promise<void> {
  if (!OBR.isAvailable) return;
  const url = new URL("./area-tool.html", window.location.href);
  url.searchParams.set("popoverId", AREA_TEMPLATE_PANEL_ID);
  let viewportHeight = window.innerHeight || 800;
  try {
    const vh = await OBR.viewport.getHeight();
    if (Number.isFinite(vh) && vh > 0) viewportHeight = vh;
  } catch { /* usa a altura local */ }
  const width = 372;
  const height = Math.max(340, Math.min(640, viewportHeight - 110));
  const popover = {
    id: AREA_TEMPLATE_PANEL_ID,
    url: url.toString(),
    width,
    height,
    anchorReference: "POSITION" as const,
    anchorPosition: { left: 16, top: 72 },
    anchorOrigin: { horizontal: "LEFT" as const, vertical: "TOP" as const },
    transformOrigin: { horizontal: "LEFT" as const, vertical: "TOP" as const },
    disableClickAway: true
  };
  try {
    await OBR.popover.open(popover);
  } catch (error) {
    try { await OBR.popover.close(AREA_TEMPLATE_PANEL_ID); } catch { /* ainda não aberto */ }
    try {
      await OBR.popover.open(popover);
    } catch (retryError) {
      console.error("[Cicatrizes] Não foi possível abrir o painel de templates de área:", retryError || error);
    }
  }
  await sendAreaTemplateState();
}

async function activateAreaTemplateMode(): Promise<void> {
  try {
    await OBR.tool.activateTool(DRAW_TOOL_ID);
  } catch (error) {
    console.error("[Cicatrizes] Não foi possível ativar a ferramenta de desenho nativa:", error);
  }
  try {
    await OBR.tool.activateMode(DRAW_TOOL_ID, AREA_TEMPLATE_MODE_ID);
  } catch (error) {
    console.error("[Cicatrizes] Não foi possível ativar o modo Template de Área:", error);
    await new Promise(resolve => window.setTimeout(resolve, 150));
    try {
      await OBR.tool.activateMode(DRAW_TOOL_ID, AREA_TEMPLATE_MODE_ID);
    } catch {
      void OBR.notification.show("Abra a ferramenta de desenho e escolha o modo \"Template de Área\".", "INFO");
    }
  }
}

async function registerAreaTemplateTool(): Promise<void> {
  const iconUrl = new URL("./icon.svg", window.location.href).href;
  await OBR.tool.createMode({
    id: AREA_TEMPLATE_MODE_ID,
    // Aparece como um modo dentro da ferramenta de desenho nativa, como a Régua
    // de Viagem aparece dentro da ferramenta de medida (régua).
    icons: [{ icon: iconUrl, label: "Template de Área", filter: { activeTools: [DRAW_TOOL_ID] } }],
    cursors: [{ cursor: "crosshair", filter: { activeTools: [DRAW_TOOL_ID] } }],
    onActivate: () => {
      areaToolActive = true;
      void openAreaTemplatePanel();
    },
    onDeactivate: () => {
      areaToolActive = false;
      void OBR.popover.close(AREA_TEMPLATE_PANEL_ID).catch(() => {});
      lastAreaTemplateResult = null;
      areaTemplatePointOrigin = null;
      void clearAreaTemplatePreview();
      void sendAreaTemplateState();
    },
    onToolClick: (_context, event) => {
      void previewAreaTemplate(event.pointerPosition);
      return false;
    },
    onKeyDown: (_context, event) => {
      if (event.key === "Escape") void clearAreaTemplateState();
    }
  });
}

function initAreaTemplateTool(): void {
  if (!OBR.isAvailable || IS_AUXILIARY_WINDOW) return;
  OBR.onReady(() => {
    void registerAreaTemplateTool().catch(error => {
      console.error("[Cicatrizes] Falha ao registrar o modo Template de Área:", error);
    });
    void loadSavedAreaTemplates().then(() => sendAreaTemplateState()).catch(() => {});
    const reloadAreaTemplates = () => {
      if (!areaToolActive) return;
      void loadSavedAreaTemplates().then(() => sendAreaTemplateState()).catch(() => {});
    };
    try { OBR.room.onMetadataChange(reloadAreaTemplates); } catch { /* opcional */ }
    try { (OBR.scene as any)?.onMetadataChange?.(reloadAreaTemplates); } catch { /* opcional */ }
    try { OBR.scene.onReadyChange((ready) => { if (ready) { void loadSavedAreaTemplates().then(() => sendAreaTemplateState()).catch(() => {}); } }); } catch { /* opcional */ }
    OBR.broadcast.onMessage(AREA_TEMPLATE_COMMAND_CHANNEL, (event) => {
      const data = (event?.data || {}) as { cmd?: string; patch?: Record<string, unknown>; skill?: string; formula?: string; name?: string; id?: string };
      const cmd = data.cmd;
      if (cmd === "ready" || cmd === "refresh") {
        void loadSavedAreaTemplates().then(() => sendAreaTemplateState()).catch(() => sendAreaTemplateState());
      } else if (cmd === "update") {
        const patch = data.patch || {};
        const kind = (["cone", "circle", "line", "cube"] as AreaTemplateKind[]).find(k => k === patch.kind);
        if (kind) areaTemplateKind = kind;
        const size = Number(patch.size);
        if (Number.isFinite(size)) areaTemplateSize = Math.max(0.5, size);
        const direction = Number(patch.direction);
        if (Number.isFinite(direction)) areaTemplateDirection = direction;
        const angle = Number(patch.angle);
        if (Number.isFinite(angle)) areaTemplateAngle = Math.max(1, Math.min(360, angle));
        const width = Number(patch.width);
        if (Number.isFinite(width)) areaTemplateWidth = Math.max(0, width);
        if (typeof patch.originTokenId === "string") {
          areaTemplateOriginTokenId = patch.originTokenId;
          if (areaTemplateOriginTokenId) areaTemplatePointOrigin = null;
        }
        if (typeof patch.skill === "string" && patch.skill.trim()) {
          areaTemplateSkill = patch.skill.trim();
          void sendAreaTemplateState();
          return;
        }
        const pointOrigin = areaTemplatePointOrigin && !areaTemplateOriginTokenId ? { ...areaTemplatePointOrigin } : undefined;
        if (pointOrigin || areaTemplateOriginTokenId || lastAreaTemplateResult) void previewAreaTemplate(pointOrigin);
        else void sendAreaTemplateState();
      } else if (cmd === "apply") {
        void previewAreaTemplate(areaTemplatePointOrigin && !areaTemplateOriginTokenId ? { ...areaTemplatePointOrigin } : undefined);
      } else if (cmd === "clear") {
        void clearAreaTemplateState();
      } else if (cmd === "force-test") {
        void handleAreaForceTest(typeof data.skill === "string" ? data.skill : undefined);
      } else if (cmd === "roll-damage") {
        void handleAreaRollDamage(typeof data.formula === "string" ? data.formula : undefined);
      } else if (cmd === "save-area") {
        const originName = lastAreaTemplateResult?.originName || "";
        void handleAreaSaveTemplate(typeof data.name === "string" ? data.name : "", originName);
      } else if (cmd === "apply-saved") {
        if (typeof data.id === "string" && data.id) void handleAreaApplySaved(data.id);
      } else if (cmd === "delete-saved") {
        if (typeof data.id === "string" && data.id) void handleAreaDeleteSaved(data.id);
      } else if (cmd === "activate") {
        void activateAreaTemplateMode();
      }
    });
  });
}

function initiativeHpPercent(tokenId: string): number {
  const token = sceneTokens.find(entry => entry.id === tokenId);
  if (!token?.sheet) return -1;
  const sheet = hydrateCharacter(token.sheet);
  const stats = calculateDerivedStats(sheet);
  if (!Number.isFinite(stats.hpMax) || stats.hpMax <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((Number(sheet.hpCurrent) || 0) / stats.hpMax * 100)));
}

/** Barra de vida compacta ao lado do nome na janela de iniciativa (sem exibir o valor). */
function renderInitiativeHpBar(tokenId: string): string {
  const pct = initiativeHpPercent(tokenId);
  if (pct < 0) return "";
  const tone = pct <= 25 ? "is-low" : pct <= 50 ? "is-mid" : "is-high";
  return `<span class="initiative-hp-bar" role="img" aria-label="Barra de vida"><span class="initiative-hp-fill ${tone}" style="width:${pct}%"></span></span>`;
}

function renderInitiativeWindow(): string {
  const view = buildCombatInitiativeView();
  const activeIds = view.active ? currentGroupIds(combatTurnState) : [];
  const canPass = playerRole !== "GM" && canPlayerPassTurn(combatTurnState, accessibleTokenIdsForCurrentPlayer());
  const compactButton = `<button type="button" class="btn-icon" data-initiative-compact title="${initiativeWindowCompact ? "Expandir janela" : "Deixar compacta"}" aria-label="${initiativeWindowCompact ? "Expandir janela" : "Deixar compacta"}" aria-pressed="${initiativeWindowCompact ? "true" : "false"}">${initiativeWindowCompact ? "⤢" : "▭"}</button>`;
  const closeButton = `<button type="button" class="btn-icon" data-initiative-close title="Fechar janela" aria-label="Fechar janela">✕</button>`;
  const groupsHtml = view.groups.map(group => `
    <li class="initiative-window-group${group.active ? " is-active" : ""}${group.enemyGroup ? " is-enemy" : ""}">
      <span class="initiative-window-index">${group.index + 1}</span>
      <div class="initiative-window-names">
        ${group.ids.map((id, idx) => {
          const name = group.names[idx] || "Sem nome";
          const youTag = group.active && playerRole !== "GM" && activeIds.includes(id) ? ' <span class="panel-tag">VOCÊ</span>' : "";
          return `<div class="initiative-window-member"><strong>${escapeHtml(name)}${youTag}</strong>${renderInitiativeHpBar(id)}</div>`;
        }).join("")}
      </div>
      <span class="initiative-window-side"><span class="panel-tag">${group.enemyGroup ? "INIMIGOS" : "JOGADORES"}</span><span class="initiative-window-init" title="Iniciativa">⚡ ${group.initiative}</span>${group.active ? '<span class="turn-active-tag">VEZ</span>' : ""}</span>
    </li>`).join("");
  const actionsHtml = view.active
    ? playerRole === "GM"
      ? '<button type="button" class="btn btn-amber" data-initiative-next>Encerrar turno / Próximo</button><button type="button" class="btn btn-dark" data-initiative-stop>Encerrar combate</button>'
      : `<button type="button" class="btn btn-amber" data-initiative-next ${canPass ? "" : "disabled"}>Passar meu turno</button>${initiativeWindowCompact ? "" : `<span class="section-hint">${canPass ? "Você está no grupo ativo e pode encerrar o próprio turno." : "Aguarde a sua vez para agir."}</span>`}`
    : playerRole === "GM"
      ? `<button type="button" class="btn btn-amber" data-initiative-start>Iniciar combate</button>${initiativeWindowCompact ? "" : '<span class="section-hint">Somente o Mestre inicia e encerra os turnos.</span>'}`
      : '<p class="section-sub">Aguardando o Mestre iniciar o combate.</p>';
  if (initiativeWindowCompact) {
    const activeNames = view.active && view.activeGroup ? view.activeGroup.names.filter(Boolean).join(", ") : "";
    const summary = view.active
      ? `Rodada ${view.round} · ${activeNames || "sem combatentes"}`
      : "Combate não iniciado";
    return `
      <div class="initiative-window is-compact">
        <header class="initiative-window-header">
          <div class="initiative-compact-title" title="${escapeHtml(describeInitiativeTurn(view))}">
            <span class="bestiary-kicker">CICATRIZES • COMBATE</span>
            <strong class="initiative-compact-turn">${escapeHtml(summary)}</strong>
          </div>
          <div class="initiative-window-head-actions">${compactButton}${closeButton}</div>
        </header>
        <footer class="initiative-window-actions">${actionsHtml}</footer>
      </div>`;
  }
  return `
    <div class="initiative-window">
      <header class="initiative-window-header">
        <div>
          <span class="bestiary-kicker">CICATRIZES • COMBATE</span>
          <h2 class="section-title">ORDEM DE INICIATIVA</h2>
          <p class="section-sub">${escapeHtml(describeInitiativeTurn(view))}</p>
        </div>
        <div class="initiative-window-head-actions">${compactButton}${closeButton}</div>
      </header>
      ${view.groups.length ? `<ol class="initiative-window-list">${groupsHtml}</ol>` : '<p class="section-sub">Nenhum combatente na iniciativa. O Mestre deve adicionar tokens à batalha.</p>'}
      <footer class="initiative-window-actions">${actionsHtml}</footer>
    </div>`;
}

function bindInitiativeWindowEvents() {
  document.querySelector("[data-initiative-close]")?.addEventListener("click", () => {
    const windowId = PAGE_QUERY.get("popoverId") || PAGE_QUERY.get("windowId");
    if (windowId && obrReady) void OBR.popover.close(windowId).catch(() => {});
    else {
      currentTab = "mesa";
      document.querySelectorAll<HTMLButtonElement>(".tab-btn").forEach(tab => tab.classList.toggle("active", tab.dataset.tab === "mesa"));
      renderAll();
    }
  });
  document.querySelector("[data-initiative-compact]")?.addEventListener("click", async () => {
    initiativeWindowCompact = !initiativeWindowCompact;
    document.body.classList.toggle("initiative-window-compact", initiativeWindowCompact);
    const popoverId = PAGE_QUERY.get("popoverId");
    renderTabContent();
    if (popoverId && obrReady) {
      const width = initiativeWindowCompact ? INITIATIVE_POPOVER_COMPACT_WIDTH : INITIATIVE_POPOVER_WIDTH;
      const height = initiativeWindowCompact ? INITIATIVE_POPOVER_COMPACT_HEIGHT : INITIATIVE_POPOVER_HEIGHT;
      try {
        await OBR.popover.setWidth(popoverId, width);
        await OBR.popover.setHeight(popoverId, height);
      } catch { /* a janela pode estar aberta fora de um popover do Owlbear */ }
    }
  });
  document.querySelector("[data-initiative-start]")?.addEventListener("click", () => void startCombatTurns());
  document.querySelector("[data-initiative-next]")?.addEventListener("click", () => void advanceCombatTurn());
  document.querySelector("[data-initiative-stop]")?.addEventListener("click", () => void stopCombatTurns());
}

function renderTabMesa(): string {
  if (playerRole === "GM" && !bestiaryCatalogLoaded && !bestiaryCatalogLoading) void loadDynamicBestiaryOptions();
  const activeGroup = currentGroupIds(combatTurnState);
  const canPassTurn = playerRole !== "GM" && canPlayerPassTurn(combatTurnState, accessibleTokenIdsForCurrentPlayer());
  const rows = sceneTokens.filter(t => t.inBattle && t.hasSheet && t.sheet).map(t => {
    const s=t.sheet!;
    const st=calculateDerivedStats(s);
    const npc=s.characterType==="NPC";
    const canSee=playerRole==="GM" || !npc;
    const canEditHp=playerRole==="GM" || canAccessCharacterSheet(s,t.ownerId,t.editAccessIds);
    const hpControl = canEditHp
      ? `<label class="initiative-hp-edit">PV <input type="number" step="1" data-initiative-hp="${escapeHtml(t.id)}" value="${s.hpCurrent}" aria-label="HP atual de ${escapeHtml(s.name || t.name)}"/> / ${st.hpMax}</label>
         <span class="initiative-hp-adjust"><input type="text" data-hp-adjustment="${escapeHtml(t.id)}" placeholder="+5 ou -1d8" aria-label="Fórmula de ajuste de HP"/><select data-hp-healing-source="${escapeHtml(t.id)}" aria-label="Origem da cura"><option value="mundana">Cura mundana</option><option value="natural">Natural</option><option value="magica">Magia/ritual/milagre</option></select><button type="button" class="mini-d100" data-apply-hp-adjustment="${escapeHtml(t.id)}">Aplicar</button></span>`
      : `Vida: ${s.hpCurrent}/${st.hpMax}`;
    const conditionHtml = (t.conditions || []).map(c => { const stage = getConditionEffects(c); const effects = [...(stage?.effects || []), ...(c.customEffects || [])].join(" • "); return `<span class="condition-chip" title="${escapeHtml(effects)}">${escapeHtml(c.emoji)} ${escapeHtml(c.name)}${(c.level || 1) > 1 ? ` ${c.level}` : ""}${c.remainingTurns === null ? " • permanente" : ` • ${c.remainingTurns} turno(s)`}${playerRole === "GM" ? ` <button type="button" data-remove-condition="${escapeHtml(t.id)}:${escapeHtml(c.id)}">×</button>` : ""}</span>`; }).join("");
    const conditionControl = playerRole === "GM" ? `<div class="condition-controls"><select data-condition-name="${escapeHtml(t.id)}">${CONDITION_PRESETS.map(c => `<option value="${escapeHtml(c.name)}">${c.emoji} ${escapeHtml(c.name)}</option>`).join("")}<option value="custom">Personalizada…</option></select><input type="number" min="1" max="99" value="1" data-condition-duration="${escapeHtml(t.id)}" aria-label="Duração em turnos"/><input type="number" min="1" max="6" value="1" data-condition-level="${escapeHtml(t.id)}" aria-label="Nível da condição"/><button type="button" class="mini-d100" data-add-condition="${escapeHtml(t.id)}">Aplicar</button></div>` : "";
    const active = activeGroup.includes(t.id);
    return { initiative:st.iniciativa, html:`
      <div class="derived-row initiative-row ${combatTurnState.active && active ? "initiative-active-turn" : ""}">
        <div class="initiative-info"><span class="derived-title">${escapeHtml(t.name || s.name)} <span class="panel-tag">${npc ? "NPC" : "JOGADOR"}</span>${combatTurnState.active && active ? '<span class="turn-active-tag">TURNO ATIVO</span>' : ""}</span>
        <span class="derived-formula">Iniciativa: <strong>${st.iniciativa}</strong>${canSee ? ` | ${hpControl} | Defesa: ${st.defesaTotal} | RD: ${st.rdTotal || 0}${s.rdDamageType ? ` (${escapeHtml(s.rdDamageType)})` : ""}` : " | Dados vitais ocultos"}</span>
        ${conditionHtml ? `<div class="condition-list">${conditionHtml}</div>` : ""}${conditionControl}</div>
        ${playerRole === "GM" || !npc ? `<button type="button" class="mini-d100" data-open-party-token="${escapeHtml(t.id)}">Abrir Ficha</button>` : ""}
      </div>`};
  }).sort((a,b)=>b.initiative-a.initiative).map(x=>x.html).join("");
  const logRows=rollLog.map(r=>`
    <div class="derived-row"><div><span class="derived-title">[${r.timestamp}] ${escapeHtml(r.characterName)} — ${escapeHtml(r.label)}</span>
    <span class="derived-formula">${escapeHtml(r.playerName || "Jogador")} • ${escapeHtml(r.formula)} • Dados: [${r.rolls.join(", ")}]</span></div>
    <div style="display:flex;align-items:center;gap:8px"><strong style="font-size:1rem;color:var(--gold-bright)">${r.total}</strong>${r.outcome ? `<span class="panel-tag">${r.outcome}</span>` : ""}</div></div>`).join("");
  return `
    <section class="panel-card"><div class="panel-header"><div><h2 class="section-title">INICIATIVA DA MESA</h2><p class="section-sub">Jogadores consecutivos agem juntos; inimigos interrompem a sequência. Condições expiram no fim do turno do próprio alvo.</p></div><button id="btn-refresh-party" type="button" class="btn btn-dark">↻ Atualizar</button></div>
    ${playerRole === "GM"
      ? `<div class="turn-controls"><div><strong>${combatTurnState.active ? `Rodada ${combatTurnState.round} — turno ${combatTurnState.groupIndex + 1}/${combatTurnState.groups.length}` : "Combate não iniciado"}</strong><small>${combatTurnState.active ? `Em ação: ${activeGroup.map(id => sceneTokens.find(t => t.id === id)?.name || id).join(", ")}` : "Inicie o combate para ativar os turnos e restringir o movimento dos jogadores."}</small></div><div class="turn-buttons">${combatTurnState.active ? '<button id="btn-next-turn" type="button" class="btn btn-amber">Encerrar turno / Próximo</button><button id="btn-stop-combat" type="button" class="btn btn-dark">Encerrar combate</button>' : '<button id="btn-start-combat" type="button" class="btn btn-amber">Iniciar combate</button>'}<button id="btn-open-initiative-window" type="button" class="btn btn-dark">🪟 Janela de iniciativa</button></div></div>`
      : `<div class="turn-status"><span>${combatTurnState.active ? `Rodada ${combatTurnState.round} — turno de ${activeGroup.map(id => sceneTokens.find(t => t.id === id)?.name || id).join(", ")}` : "Aguardando o Mestre iniciar o combate."}</span><span class="turn-buttons">${combatTurnState.active ? `<button id="btn-player-pass-turn" type="button" class="btn btn-amber" ${canPassTurn ? "" : "disabled"}>Passar meu turno</button>` : ""}<button id="btn-open-initiative-window" type="button" class="btn btn-dark">🪟 Janela de iniciativa</button></span></div>`}
    ${rows ? `<div class="derived-list">${rows}</div>` : renderEmptyState({ icon: "⚔", title: "Nenhum token na batalha", description: "O Mestre pode adicionar tokens à iniciativa pelo menu de contexto do mapa.", className: "empty-state-compact" })}</section>
    <section class="panel-card"><div class="panel-header"><div><h2 class="section-title">APLICAR CONDIÇÕES</h2><p class="section-sub">O Mestre pode aplicar condições em qualquer token com ficha, mesmo fora da iniciativa. Sangrando e Caído são condições personalizadas; seus efeitos devem ser descritos conforme a regra usada pela mesa.</p></div></div>
    <div class="derived-list">${sceneTokens.filter(t=>t.hasSheet).map(t=>'<div class="derived-row"><div style="flex:1;min-width:140px"><strong class="derived-title">'+escapeHtml(t.name)+'</strong><div class="condition-list">'+((t.conditions||[]).map(c=>'<span class="condition-chip">'+escapeHtml(c.emoji)+' '+escapeHtml(c.name)+'</span>').join(''))+'</div></div>'+(playerRole==="GM"?'<div class="condition-controls"><select data-condition-name="'+escapeHtml(t.id)+'">'+CONDITION_PRESETS.map(c=>'<option value="'+escapeHtml(c.name)+'">'+c.emoji+' '+escapeHtml(c.name)+'</option>').join('')+'<option value="Sangrando">🩸 Sangrando</option><option value="Caído">⬇️ Caído</option><option value="custom">Outra condição…</option></select><input type="number" min="1" max="99" value="1" data-condition-duration="'+escapeHtml(t.id)+'" aria-label="Duração em turnos"/><input type="number" min="1" max="6" value="1" data-condition-level="'+escapeHtml(t.id)+'" aria-label="Nível da condição"/><button type="button" class="mini-d100" data-add-condition="'+escapeHtml(t.id)+'">Aplicar</button></div>':'')+'</div>').join('')||renderEmptyState({ icon: "🎭", title: "Nenhum token com ficha na cena", description: "Adicione tokens com ficha para aplicar condições pela mesa.", className: "empty-state-compact" })}</div></section>
    <section class="panel-card"><div class="panel-header"><div><h2 class="section-title">ROLADOR DE DADOS LIVRE</h2><p class="section-sub">As rolagens são compartilhadas com a sala.</p></div></div>
    <div style="display:flex;gap:8px;margin-bottom:10px"><input id="free-dice-expr" type="text" value="1d8+2" placeholder="Ex: 2d6+3, 1d10, 1d100"/><input id="free-dice-label" type="text" value="Rolagem Livre" placeholder="Descrição"/><button id="btn-roll-free" type="button" class="btn btn-amber">Rolar</button></div>
    <div style="display:flex;flex-wrap:wrap;gap:6px">${["1d4","1d6","1d8","1d10","1d12","2d6","1d100"].map(d=>`<button type="button" class="mini-d100" data-quick-dice="${d}">${d}</button>`).join("")}</div></section>
    <section class="panel-card"><div class="panel-header"><div><h2 class="section-title">HISTÓRICO DE ROLAGENS DA SALA</h2><p class="section-sub">Últimas 25 rolagens sincronizadas entre participantes.</p></div>${playerRole === "GM" ? '<button id="btn-clear-log" type="button" class="btn btn-dark">Limpar Histórico</button>' : ""}</div>
    ${logRows ? `<div class="derived-list">${logRows}</div>` : renderEmptyState({ icon: "🎲", title: "Nenhuma rolagem registrada", description: "As rolagens desta sessão aparecerão aqui automaticamente.", className: "empty-state-compact" })}</section>
    ${playerRole === "GM" ? `${renderGmGeneratorSections()}` : ""}`;
}


function bestiaryTokenAssetKey(enemy: EnemyPreset): string {
  const meta = MANUAL_ENEMY_METADATA[enemy.id];
  const name = String(enemy.name || "").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase();
  const type = String(enemy.creatureType || meta?.creatureType || enemy.classification || "").toLowerCase();
  const category = String(enemy.category || meta?.category || "").toLowerCase();
  const source = enemy.id.toLowerCase() + " " + name + " " + type + " " + category;
  if (/urso|bear/.test(source)) return "urso";
  if (/lobo|wolf|canideo|canino|canina|lupino|matilha|animal|besta|fauna/.test(source)) return "lobo";
  if (/leao|lion|felino/.test(source)) return "leao";
  if (/wyvern|draco|dragao|dragon/.test(source)) return "draco";
  if (/zumbi|zombie|apodrecido|ghoul/.test(source)) return "zumbi";
  if (/esqueleto|vagante|morto-vivo|undead|necrot/.test(source)) return "esqueleto-soldado";
  if (/brilhalume|feerico|feérico|fada|fey/.test(source)) return "feerico";
  if (/flora|planta|vegetal|fungo|parasita|verdejante|cavaleiro-das-flores/.test(source)) return "flora-parasita";
  if (/abiss|tita|horror|aberr|monstruosidade|tentac|vazio/.test(source)) return "aberracao-abissal";
  if (/elemental|incendi|fogo|chama|infernal/.test(source)) return "elemental-fogo";
  if (/inseto|aracn|aranha|besouro|verme|insect/.test(source)) return "inseto";
  if (/goblin|kobold|gnoll|orc/.test(source)) return "goblin";
  if (/golem|construto|construct|pedra|metal/.test(source)) return "golem";
  if (/humano|soldado|cultista|campon|mercenario|bandido|guarda|povo|humanoid|npc/.test(source)) return "humanoide";
  return "humanoide";
}

function bestiaryTokenImage(enemy: EnemyPreset): string {
  const key = bestiaryTokenAssetKey(enemy);
  return `https://rosaalvesfabricio-stack.github.io/Fichas-cicatrizes/tokens/${key}.svg?v=0.9.62`;
}

function buildEnemyCombatActions(enemy: EnemyPreset, sheet: CicatrizesCharacter): NonNullable<CicatrizesCharacter["combatActions"]> {
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  return (enemy.actions || []).flatMap(([name, effect], index) => {
    const text = String(effect || "");
    const accuracyMatch = text.match(/Acerto\s*[:=]?\s*(\d+)/i);
    const damageMatch = text.match(/dano\s+(?:de\s+[\p{L}]+\s+)?((?:\d+d(?:2|4|6|8|10|12|20|100)|\d+)(?:\s*[+-]\s*(?:\d+d(?:2|4|6|8|10|12|20|100)|\d+|BD))*)/iu);
    const damageFormula = damageMatch?.[1].replace(/\s+/g, "") || "";
    const validDamage = Boolean(damageFormula);
    const rangeMatch = text.match(/(?:alcance|distância|distancia)\s*:?[ ]*(\d+(?:[,.]\d+)?)\s*m/i);
    const attackSkillMatch = text.match(/Teste de ([^,.;]+)/i);
    const skillName = attackSkillMatch?.[1]?.trim() || "";
    const skill = skillName ? sheet.skills.find(entry => normalize(entry.name) === normalize(skillName)) : undefined;
    const isMagic = /magia|milagre|feitiço|conjura|ritual|pacto|arcano|sigilo|encantamento|raio|invocação|místico/i.test(name + " " + text);
    const automatic = /acerto automático|sem teste de acerto|100% de acerto/i.test(text);
    const isCombatAction = Boolean(accuracyMatch || validDamage || isMagic || automatic || /ataque|golpe|mordida|garras|disparo|estocada|investida|sopro/i.test(name + " " + text));
    if (!isCombatAction) return [];
    const damageTypeMatch = text.match(/dano\s+[^,.;]+?\s+(?:de\s+)?(cortante|perfurante|contundente|fogo|frio|veneno|ácido|elétrico|necrótico|arcano)/i);
    const attacksMatch = text.match(/(\d+)\s+ataques?/i);
    return [{
      id: "enemy_action_" + enemy.id + "_" + index,
      name: String(name || "Ação sem nome"),
      kind: isMagic ? "Magia" as const : "Ataque" as const,
      skillValue: accuracyMatch ? Math.max(0, Math.min(100, Number(accuracyMatch[1]))) : skill ? getSkillTotal(skill, sheet) : 0,
      bonus: 0,
      attacks: attacksMatch ? Math.max(1, Math.min(20, Number(attacksMatch[1]))) : 1,
      rollMode: "normal" as const,
      advantageCount: 0,
      disadvantageCount: 0,
      damageFormula: validDamage ? damageFormula : "",
      rangeMeters: rangeMatch ? Number(rangeMatch[1].replace(",", ".")) : /corpo a corpo|adjacente|toque/i.test(text) ? 1.5 : 0,
      damageType: damageTypeMatch?.[1] || "",
      description: text,
      automatic
    }];
  });
}

type EnemyLore = { description: string; nature: string; behavior: string; origin: string; tactics: string };

const MANUAL_CREATURE_LORE: Record<string, EnemyLore> = {
  lobo:{description:"Predador quadrúpede de porte médio, com faro, audição e rastreamento apurados. O manual o classifica como ameaça menor, perigosa sobretudo em matilha.",nature:"Animal comum da fauna de Cicatrizes; não é mágico nem possui inteligência avançada.",behavior:"Fareja trilhas, observa a presa e procura atacar em conjunto, cercando e derrubando alvos.",origin:"O manual não fixa região de origem. Adapte alcateias ao clima, às presas e à proximidade de assentamentos.",tactics:"Usa cobertura e superioridade numérica; pressiona alvos isolados e recua se perde a vantagem da matilha."},
  "lobo-alfa":{description:"Lobo mais robusto e experiente, com rastreamento superior e capacidade de coordenar a alcateia.",nature:"Animal dominante; lidera por postura, sinais e vocalizações, não por magia ou linguagem humana.",behavior:"Mantém aliados próximos, escolhe alvos vulneráveis e sincroniza investidas com uivos.",origin:"O manual não define região exclusiva; aparece em áreas selvagens com caça suficiente para sustentar uma alcateia.",tactics:"Fica protegido atrás dos demais, coordena ataques contra isolados e foge quando a matilha é dispersada."},
  urso:{description:"Animal de grande porte, força e resistência excepcionais. Massa, pele espessa e golpes capazes de derrubar tornam perigoso o combate próximo.",nature:"Predador territorial natural; reage sobretudo a ameaça, fome e invasão de território.",behavior:"Pode ignorar viajantes distantes, mas reage violentamente quando acuado ou quando seu espaço é invadido.",origin:"O manual não estabelece habitat único. Matas e encostas com abrigo e alimento são opções ecológicas, não cânone fechado.",tactics:"Bloqueia rotas, usa força para afastar ameaças e ataca quem se aproxima. Ferido, torna-se mais agressivo."},
  leao:{description:"Felino predador veloz e furtivo, especializado em emboscadas, botes e ataques precisos.",nature:"Animal selvagem; sua ameaça vem de sentidos, anatomia e comportamento predatório, não de poderes sobrenaturais.",behavior:"Observa a presa, aproxima-se sem ser notado e escolhe indivíduos afastados do grupo.",origin:"O manual não determina habitat específico; escolha regiões compatíveis com grandes felinos e suas presas.",tactics:"Inicia de surpresa, ataca a retaguarda e derruba isolados. Evita uma linha defensiva compacta."},
  wyvern:{description:"Draco alado de grande porte, especializado em caça aérea e dotado de ferrão venenoso.",nature:"Predador animal, sem linguagem ou raciocínio complexo; não deve ser confundido com dragão verdadeiro.",behavior:"Patrulha áreas de caça do alto e mergulha quando encontra oportunidade.",origin:"O manual não define ninho ou região fixa; penhascos e escarpas são sugestões de habitat.",tactics:"Mantém altitude, força inimigos a gastar recursos contra alvo aéreo e mergulha sobre isolados."},
  draco:{description:"Grande predador reptiliano semelhante a um dragão, mas sem magia, fala ou inteligência avançada.",nature:"Animal colossal, equivalente ecológico de grandes predadores, não um dragão verdadeiro.",behavior:"Defende ninho e território com agressividade e caça por instinto.",origin:"O manual não indica origem sobrenatural nem região única; ninho e território ficam a cargo da campanha.",tactics:"Rompe bloqueios com o corpo maciço, investe contra ameaças ao ninho e usa mordida e cauda."},
  esqueleto:{description:"Restos mortais reanimados, frágeis e persistentes, capazes de empunhar armas simples e avançar contra criaturas próximas.",nature:"Vagante morto-vivo, imune a medo, sono, fome e necessidade de respirar.",behavior:"Segue instinto necromântico simples e ataca sempre o alvo mais próximo.",origin:"A causa da reanimação não é especificada pelo manual; necromancia ou calamidade local são possibilidades narrativas.",tactics:"Avança pelo caminho direto, sem recuar nem proteger posições. É previsível e vulnerável a dano contundente."},
  "zumbi-apodrecido":{description:"Cadáver reanimado, lento e deteriorado, resistente a ferimentos comuns e perigoso quando agarra ou morde.",nature:"Vagante morto-vivo, sem medo, fome, sono ou necessidade de respirar.",behavior:"Avança de forma lenta e direta, insistindo apesar dos ferimentos; não executa manobras complexas.",origin:"A origem da reanimação não é definida no manual; pode ser vinculada a infestação, ritual ou desastre da campanha.",tactics:"Pressiona em espaços apertados, tenta agarrar e infectar e ameaça por saturação e bloqueio de rotas."},
  "esqueleto-soldado":{description:"Vagante que conserva parte do treinamento militar que possuía em vida, usando espada, escudo e formação.",nature:"Morto-vivo com resíduos de memória motora; técnica preservada não significa personalidade preservada.",behavior:"Mantém posição, repete rotinas de patrulha e aproveita a presença de outros mortos-vivos aliados.",origin:"O manual não revela a origem de cada soldado; antigos campos de batalha ou guarnições são hipóteses narrativas.",tactics:"Ocupa gargalos, segura passagens, usa escudo para abrir espaço e protege aliados próximos."},
  "flor-parasita":{description:"Organismo vegetal hostil que captura criaturas com tentáculos e libera esporos nocivos; cadáveres podem tornar-se hospedeiros floridos.",nature:"Flora parasitária que usa matéria orgânica e esporos para ampliar sua presença.",behavior:"Captura presas, contamina o ambiente e mantém hospedeiros sob comando da planta-mãe.",origin:"O manual descreve a reprodução por esporos necróticos, mas não sua origem histórica.",tactics:"Controla terreno com tentáculos e esporos, separa o grupo e torna perigoso destruí-la de perto."},
  "mandibula-errante":{description:"Predador vegetal móvel de mandíbula serrilhada e cipós capazes de prender e dilacerar presas.",nature:"Flora predatória, camuflada entre vegetação, com carapaça e recuperação em luz solar ou terreno fértil.",behavior:"Espera imóvel, observa a aproximação e ataca quando a presa entra no alcance.",origin:"O manual não define região ou causa de origem; vegetação alterada é apenas uma possibilidade de cenário.",tactics:"Usa furtividade, salta sobre isolados e mantém vítimas agarradas com cipós."},
  "incendiario-primevo":{description:"Encarnado associado às grandes chamas, com corpo de brasas e combustão instável que pune quem se aproxima.",nature:"Criatura Encarnada ligada ao fogo, imune a fogo, calor extremo e fumaça, com resistência física extraordinária.",behavior:"Libera fagulhas quando sofre golpes pesados e torna perigoso o ambiente ao redor.",origin:"O manual o chama de Nascido das Grandes Chamas, mas não define um evento único de criação.",tactics:"Pune combatentes corpo a corpo e usa magma e explosões para controlar distância e área. Evite tratá-lo como alvo para troca física simples."},
  "guardiao-verdejante":{description:"Grande Encarnado de aspecto vegetal que protege a mata e regenera-se em contato com solo natural.",nature:"Guardião territorial ligado à natureza, raízes e vegetação.",behavior:"Reage especialmente contra criaturas que destroem a floresta; não precisa ser hostil a todo viajante.",origin:"O manual não nomeia floresta, criador ou região; esses vínculos podem ser definidos pelo Mestre.",tactics:"Separa o grupo com raízes, transforma a área em terreno difícil e protege aliados com cobertura."},
  brilhalume:{description:"Pequeno ser feérico, veloz e furtivo, capaz de luz suave, pó encantador, raios prismáticos e teleporte curto.",nature:"Feérico travesso, ágil e difícil de prender.",behavior:"Cria distrações, brinca com a atenção de viajantes e evita confronto direto.",origin:"O manual não fixa reino, corte ou patrono; clareiras e jardins encantados são sugestões, não fatos canônicos.",tactics:"Evita alcance, usa ilusões e teleporte e tenta encantar um alvo para quebrar a coordenação do grupo."},
  "cavaleiro-das-flores":{description:"Grande guerreiro feérico envolto em armadura floral viva, cuja presença fortalece aliados e faz flores brotarem.",nature:"Feérico de posição marcial ou nobre, com proteção natural e aura de suporte.",behavior:"Age como defensor ou representante de um domínio feérico; pode responder formalmente a invasões.",origin:"O manual não nomeia corte, soberano ou território; deixe esses detalhes para a campanha.",tactics:"Coordena aliados, sustenta a linha de frente e reserva seu julgamento para grupos de inimigos."},
  "devorador-de-carne":{description:"Monstruosidade grande, forte e faminta, que persegue criaturas feridas e recupera vitalidade ao derrubar presas.",nature:"Predador monstruoso descrito por fome e persistência; origem mágica não é estabelecida no manual.",behavior:"Segue rastros de sangue, escolhe presas debilitadas e abandona a cautela quando a fome domina.",origin:"O manual não explica sua origem; espécie rara ou resultado de condições extremas são ganchos opcionais.",tactics:"Rompe formação com investidas, derruba e finaliza alvos caídos ou agarrados e pressiona feridos."},
  "horror-do-abismo":{description:"Monstruosidade de grande porte, muitos olhos, pinças e cauda espinhosa, cuja presença provoca medo.",nature:"Aberração profunda, imune a doenças, venenos e efeitos de medo, com percepção difícil de surpreender pelos flancos.",behavior:"Reage violentamente a ameaças próximas; sua presença antinatural pode desorganizar criaturas comuns.",origin:"O manual não explica a origem do Abismo nem a espécie; não atribua culto ou divindade sem decisão do Mestre.",tactics:"Agarra com pinças, pune aproximações com a cauda e ataca vários alvos com espinhos; esmaga quem prende."},
  "tita-abissal":{description:"Construto Abissal de dezenas de metros, feito de pedra negra e força devastadora. É uma Desgraça comparável a desastre natural.",nature:"Construto colossal, imune a efeitos ligados a metabolismo e impossível de derrubar ou agarrar por meios normais.",behavior:"Avança como catástrofe em movimento, destruindo estruturas frágeis; sua visão provoca pânico em criaturas comuns.",origin:"O manual não revela construtor, procedência ou fonte de energia. Preserve esse mistério até o Mestre decidir sua relação com o Abismo.",tactics:"Não o conduza como combate convencional. Os objetivos são evacuar, proteger artefatos, selar, alterar sua rota ou sobreviver — como recomenda o manual."}
};

function buildEnemyLore(enemy: EnemyPreset): EnemyLore {
  const known = MANUAL_CREATURE_LORE[enemy.id];
  if (known) return known;
  const type = String(enemy.creatureType || enemy.classification || "Criatura");
  const category = String(enemy.category || "ameaça");
  const actions = (enemy.actions || []).slice(0, 3).map(entry => entry[0]).join(", ");
  const passives = (enemy.passives || []).slice(0, 2).map(entry => entry[0]).join(", ");
  const description = String(enemy.description || (enemy.name + " é uma criatura classificada como " + type + ", da categoria " + category + "."));
  let behavior = "Age segundo os instintos, necessidades e capacidades descritas na ficha. Observa oportunidades, reage ao ambiente e evita riscos sem propósito.";
  if (/soldad|guarda|cultista|humanoide|civil|povo/i.test(type + " " + category)) behavior = "Avalia ameaças, usa cobertura e coopera com aliados quando seus objetivos permitem. Medo, lealdade, treinamento e interesse próprio influenciam suas decisões.";
  else if (/vagante|morto|zumbi|esqueleto/i.test(type + " " + category)) behavior = "Age conforme impulsos de morto-vivo e tende a avançar sobre alvos próximos. Não presuma planejamento sofisticado sem apoio na ficha.";
  else if (/flora|planta/i.test(type + " " + category)) behavior = "Relaciona-se ao ambiente e pode explorar camuflagem, raízes, esporos ou estruturas vegetais conforme as habilidades registradas.";
  else if (/encarnado|elemental/i.test(type + " " + category)) behavior = "Manifesta sua natureza Encarnada por meio das capacidades registradas e reage a ameaças e ao ambiente conforme seu vínculo.";
  return {
    description,
    nature: "A ficha classifica esta criatura como " + type + " (" + category + "). As características mecânicas registradas em Passivas, Ações e Reações são a referência principal. Detalhes não definidos no Manual dos Mercenários v0.9 permanecem abertos.",
    behavior,
    origin: "O Manual dos Mercenários v0.9 não fornece uma origem individual detalhada para esta ficha. Região, ciclo de vida e causa de sua presença devem ser definidos pelo Mestre conforme a lore da campanha; não são apresentados como fatos canônicos.",
    tactics: "Dê à criatura um objetivo concreto e use terreno, cobertura, distância e aliados de acordo com suas capacidades. Ações registradas: " + (actions || "consultar a ficha") + ". Passivas relevantes: " + (passives || "consultar a ficha") + ". Não invente bônus ou ações além dos cadastrados."
  };
}

function buildCreatureImagePrompt(enemy: EnemyPreset, lore: EnemyLore): string {
  return "Arte de token para RPG de fantasia sombria do cenário Cicatrizes. Criatura: " + enemy.name + ". Tipo: " + (enemy.creatureType || enemy.classification) + ". Aparência: " + lore.description + " Postura: " + lore.behavior + ". Corpo inteiro visto diretamente de cima (top-down 90 graus, câmera ortográfica, sem perspectiva isométrica), pose legível, anatomia coerente e silhueta clara. Personagem centralizado, ocupando a maior parte do quadro, estilo semi-realista pintado, fantasia medieval sombria, detalhes nítidos. Fundo totalmente transparente, sem círculo, base, moldura, sombra projetada, texto, letras, interface, cenário ou partes cortadas. PNG com transparência, legível quando reduzido ao tamanho de um token de mesa.";
}

function buildEnemyEcology(enemy: EnemyPreset): {
  dailyLife: string; diet: string; reproduction: string; social: string; territory: string; signs: string;
} {
  const profile=(String(enemy.creatureType||"")+" "+String(enemy.category||"")+" "+String(enemy.name||"")).toLowerCase();
  const isUndead=/vagante|zumbi|esqueleto|morto|espectro|retornado|noiva da ronda|cavaleiro sem rosto/.test(profile);
  const isPlant=/flora|planta|fungo|trepadeira|flor|mandíbula errante/.test(profile);
  const isConstruct=/construto|golem|objeto|sentinela de pedra/.test(profile);
  const isHumanoid=/humanoide|soldado|civil|povo|cultista|mercen|guarda|acólito|devoto|ritualista|arcanista|pregador/.test(profile);
  const isBeast=/falna|besta|animal|lobo|urso|leão|leao|javali|serpente|cervo|hiena|cavalo|ave|krorot|wyvern|draco/.test(profile);
  const isInfernal=/infernal|diabo|demônio|demonio|abissal/.test(profile);
  const isFairy=/feérico|feerico|brilhalume|flores/.test(profile);
  const isIncarnate=/encarnado|elemental|eixo|espírito|espirito/.test(profile);
  const uncertainty="O Manual dos Mercenários v0.9 não estabelece esse detalhe para esta criatura; o texto abaixo é uma proposta de interpretação, não cânone obrigatório.";
  let dailyLife="Fora de combate, observa o ambiente, procura condições favoráveis à sua sobrevivência e reage a estímulos de acordo com suas capacidades. O Mestre pode mostrar seus hábitos antes de qualquer confronto.";
  let diet="A alimentação não está definida. Determine-a a partir do habitat, da anatomia e dos recursos disponíveis na região.";
  let reproduction="O ciclo reprodutivo não está documentado. Não presuma reprodução, ciclo de vida ou origem sem decidir isso para a campanha.";
  let social="A organização social não está estabelecida. Observe se indivíduos toleram a presença de semelhantes, disputam recursos ou cooperam por necessidade.";
  let territory="O território não é fixado pelo manual. Use água, abrigo, alimento, rotas e locais de repouso para definir a área que frequenta.";
  let signs="Procure rastros, odores, restos de alimento, marcas em árvores/paredes, ninhos, abrigos, ruídos e alterações no ambiente. Escolha sinais coerentes com o corpo e as habilidades da criatura.";
  if(isHumanoid){
    dailyLife="Fora de combate, cumpre rotinas e objetivos: patrulha, trabalha, negocia, descansa, cuida de equipamento, mantém relações e procura segurança. A profissão, cultura, lealdade, medo e interesses pessoais devem orientar suas escolhas; nem todo encontro com um humanoide precisa terminar em luta.";
    diet="Alimentação compatível com a espécie, cultura e região. Soldados precisam de provisões e água; viajantes podem caçar, cozinhar, negociar ou saquear quando o abastecimento falha.";
    reproduction="O manual não detalha o ciclo familiar ou reprodutivo deste indivíduo/povo. Trate parentesco, descendência e costumes como elementos culturais a definir, não como regra biológica universal.";
    social="Pode integrar família, patrulha, companhia, povoado, culto, guilda ou cadeia de comando. Lealdades e rivalidades podem ser mais importantes que a hostilidade imediata.";
    territory="Costuma circular por rotas de trabalho, moradia, patrulha, comércio ou culto. Postos, fogueiras, trilhas e pontos de observação ajudam a revelar sua presença.";
    signs="Pegadas, fogueiras, restos de refeição, ferramentas, munição, marcas de patrulha, sinais de chamada, abrigos e objetos pessoais.";
  } else if(isUndead){
    dailyLife="Não mantém uma rotina biológica comum. Pode repetir movimentos, vigiar um lugar, seguir um som, rondar uma área ou obedecer ao impulso que o anima. A ausência de fome, sono ou medo não significa que todos os mortos-vivos tenham inteligência.";
    diet="Não precisa comer ou beber, salvo se uma habilidade específica da ficha disser o contrário.";
    reproduction="Não se reproduz biologicamente. A origem de novos mortos-vivos depende da causa da reanimação; o manual não autoriza presumir contágio ou criação automática.";
    social="Pode agir sozinho ou em agrupamentos atraídos pelo mesmo estímulo. Cooperação tática só deve ser atribuída quando houver memória, comando ou capacidade descrita na ficha.";
    territory="Permanece perto do local de morte, sepultamento, reanimação ou de um estímulo persistente — possibilidades narrativas, não regra universal.";
    signs="Odor de decomposição, silêncio animal, solo revolvido, restos mortais, vestígios de arrasto, objetos de sepultamento e trilhas repetitivas.";
  } else if(isPlant){
    dailyLife="Pode permanecer imóvel por longos períodos, reagir a vibração, luz, umidade ou aproximação e alterar lentamente o espaço ao redor. Observe se caça ativamente ou apenas defende uma área.";
    diet="Pode obter energia de luz, água, solo e matéria orgânica, conforme sua natureza. Parasitas podem depender de hospedeiros; isso só é fato quando a ficha ou o manual o estabelece.";
    reproduction="Esporos, sementes, raízes ou fragmentação são possibilidades para flora fantástica. Use apenas o método descrito na ficha como fato; os demais são opções para o Mestre.";
    social="Indivíduos podem ser organismos isolados ou partes de uma colônia conectada. Comunicação por raízes, esporos ou sinais químicos é uma hipótese, salvo indicação explícita.";
    territory="Tende a depender de solo, umidade, luz, hospedeiros ou matéria em decomposição. A área de influência pode crescer lentamente.";
    signs="Vegetação deformada, esporos, raízes fora do lugar, fungos, cheiro orgânico, insetos mortos e trilhas interrompidas.";
  } else if(isConstruct){
    dailyLife="Não possui necessidades biológicas comuns. Pode cumprir uma ordem, guardar uma passagem, repetir uma rotina ou permanecer inativo até que uma condição seja acionada. Sua finalidade deve orientar a interpretação.";
    diet="Não se alimenta biologicamente. Energia, manutenção e reparo não são definidos, a menos que a ficha ou o cenário os descrevam.";
    reproduction="Não se reproduz. A criação de unidades semelhantes depende de construtores, oficinas ou forças específicas ainda não estabelecidas.";
    social="A interação tende a seguir ordens, protocolos, sinais ou vínculo com seu criador. Não presuma emoções ou iniciativa independente sem evidência.";
    territory="Sua área costuma corresponder ao local ou objeto que recebeu a ordem de proteger, vigiar ou operar.";
    signs="Marcas de construção, peças substituídas, trilhas pesadas, ruídos mecânicos, runas, ferramentas e padrões de patrulha repetidos.";
  } else if(isBeast){
    dailyLife="Fora de combate, procura alimento, água, abrigo e descanso. Pode farejar, pastar, caçar, limpar o corpo, cuidar de filhotes ou evitar predadores. Uma criatura ferida tende a esconder-se ou procurar local seguro, se sua natureza permitir.";
    diet="Defina a dieta pelo nome e anatomia: predadores seguem presas; herbívoros procuram vegetação; onívoros exploram recursos variados. Não atribua hábitos específicos sem base no animal descrito.";
    reproduction="O manual não detalha época de acasalamento, gestação, ninhada ou cuidado parental. Ninhos, tocas e filhotes podem ser ganchos ecológicos opcionais, não dados canônicos.";
    social="Pode ser solitária, formar casal, grupo familiar, bando ou matilha. Para espécies gregárias, vocalizações, postura e hierarquia ajudam a coordenar o grupo.";
    territory="Água, alimento, abrigo, rotas de migração e locais de reprodução podem definir a área percorrida. Marcas de cheiro e vocalizações podem sinalizar domínio.";
    signs="Pegadas, pelos, penas, escamas, fezes, marcas de garras, carcaças, trilhas, tocas, ninhos, vocalizações e vegetação pisoteada.";
  } else if(isInfernal){
    dailyLife="Fora de combate, pode negociar, tentar, observar fraquezas, cumprir pactos ou perseguir objetivos próprios. Não precisa atacar imediatamente: promessas, barganhas e manipulação podem ser mais úteis.";
    diet="A alimentação ou fonte de sustento infernal não é especificada. Não presuma que consuma almas, sangue ou emoções sem apoio na ficha ou na lore da campanha.";
    reproduction="Origem, criação e reprodução não estão definidas de forma geral. Cada linhagem infernal pode ter uma lógica própria, a ser estabelecida pelo Mestre.";
    social="Pode integrar hierarquias, contratos, rivalidades e relações de dívida. A posição social deve ser inferida de títulos e comportamentos apresentados, não presumida para todos.";
    territory="Pode preferir locais associados a contratos, ruína, corrupção ou influência sobrenatural; a ligação exata precisa ser definida para cada criatura.";
    signs="Marcas de pacto, símbolos, odores incomuns, animais inquietos, contratos, promessas repetidas e alterações ambientais discretas.";
  } else if(isFairy){
    dailyLife="Fora de combate, pode brincar, negociar favores, testar etiqueta, proteger um lugar ou observar viajantes. Curiosidade e regras próprias podem motivar ações que parecem caprichosas aos mortais.";
    diet="Necessidades alimentares não são estabelecidas de modo universal. Comida, néctar ou oferendas podem ter valor cultural, mas não devem ser tratados como necessidade mecânica sem fonte.";
    reproduction="Ciclo de vida e reprodução não estão definidos de forma universal para seres feéricos.";
    social="Pode pertencer a corte, círculo, família, bando ou domínio. Títulos, promessas, etiqueta e favores podem estruturar relações.";
    territory="Clareiras, ruínas tomadas pela natureza, fontes e passagens escondidas são habitats possíveis, não localizações canônicas.";
    signs="Flores fora de estação, luzes, música distante, círculos de cogumelos, trilhas que mudam e pequenas oferendas.";
  } else if(isIncarnate){
    dailyLife="Fora de combate, manifesta seu vínculo com o Eixo ou elemento: pode alterar o ambiente, observar ciclos naturais ou reagir a desequilíbrios. A personalidade e a rotina dependem do vínculo específico.";
    diet="Necessidades materiais ou energéticas não são universais entre Encarnados; descreva-as conforme o Eixo e as capacidades registradas.";
    reproduction="Não há um ciclo reprodutivo geral estabelecido para Encarnados. Surgimento, manifestação e sucessão dependem da lore de cada Eixo.";
    social="Pode reconhecer semelhantes pelo Eixo, mas alianças, hierarquias e conflitos precisam ser definidos individualmente.";
    territory="Pode ser atraído por locais onde seu Eixo se manifesta com intensidade; não presuma vínculo territorial sem suporte narrativo.";
    signs="Mudanças no ambiente relacionadas ao Eixo, temperatura, vento, água, vegetação, minerais, luz ou fenômenos incomuns.";
  }
  const caution="\n\n"+uncertainty;
  return {
    dailyLife,
    diet: diet+(isHumanoid||isUndead||isPlant||isConstruct||isBeast||isInfernal||isFairy||isIncarnate?"":" "+uncertainty),
    reproduction: reproduction+caution,
    social,
    territory: territory+caution,
    signs
  };
}

function applyEnemyLoreToSheet(sheet: CicatrizesCharacter, enemy: EnemyPreset): CicatrizesCharacter {
  const lore=buildEnemyLore(enemy);
  const fallbackEcology=buildEnemyEcology(enemy);
  const ecology=enemy.ecology||{};
  sheet.notes.creatureDescription=sheet.notes.creatureDescription||enemy.description||lore.description;
  sheet.notes.creatureNature=sheet.notes.creatureNature||[enemy.creatureType,enemy.category,enemy.classification].filter(Boolean).join(" • ")||lore.nature;
  sheet.notes.creatureBehavior=sheet.notes.creatureBehavior||enemy.behaviorLore||(lore.behavior+"\n\nFORA DE COMBATE: "+(ecology.dailyLife||fallbackEcology.dailyLife));
  sheet.notes.creatureOrigin=sheet.notes.creatureOrigin||enemy.originLore||lore.origin;
  sheet.notes.creatureTactics=sheet.notes.creatureTactics||lore.tactics;
  sheet.notes.creatureDailyLife=sheet.notes.creatureDailyLife||ecology.dailyLife||fallbackEcology.dailyLife;
  sheet.notes.creatureDiet=sheet.notes.creatureDiet||ecology.diet||fallbackEcology.diet;
  sheet.notes.creatureReproduction=sheet.notes.creatureReproduction||ecology.reproduction||fallbackEcology.reproduction;
  sheet.notes.creatureSocial=sheet.notes.creatureSocial||ecology.social||fallbackEcology.social;
  sheet.notes.creatureTerritory=sheet.notes.creatureTerritory||ecology.territory||fallbackEcology.territory;
  sheet.notes.creatureSigns=sheet.notes.creatureSigns||ecology.signs||fallbackEcology.signs;
  sheet.notes.imagePrompt=sheet.notes.imagePrompt||buildCreatureImagePrompt(enemy,lore);
  return sheet;
}
function createEnemyCharacter(enemy: EnemyPreset): CicatrizesCharacter {
  const sheet = createBlankCharacter("Personalizada");
  const savedPortrait = (enemy as EnemyPreset & { portraitImage?: string }).portraitImage || "";
  sheet.notes.portraitImage = savedPortrait;
  sheet.name = enemy.name;
  sheet.player = "";
  sheet.characterType = "NPC";
  sheet.race = "Personalizada";
  sheet.subrace = "";
  sheet.origin = enemy.classification;
  sheet.attributes = { ...enemy.attributes };
  sheet.porteMode = enemy.size === "Pequeno" ? "Pequeno" : enemy.size === "Médio" ? "Médio" : "Grande";
  sheet.armorRD = enemy.rd;
  sheet.rdDamageType = "Conforme bestiário";
  sheet.defBonus = enemy.defense - Math.floor(enemy.attributes.DES / 20);
  const divisor = sheet.porteMode === "Pequeno" ? 12 : sheet.porteMode === "Grande" ? 8 : 10;
  sheet.hpBonus = enemy.hp - Math.max(1, Math.floor((enemy.attributes.CON + enemy.attributes.TAM) / divisor));
  const moveMatch = enemy.move.match(/[0-9]+(?:[,.][0-9]+)?/);
  const targetMove = moveMatch ? Number(moveMatch[0].replace(",", ".")) : 9;
  const baseMove = sheet.porteMode === "Pequeno" ? 7.5 : sheet.porteMode === "Grande" ? 10.5 : 9;
  const dexMove = enemy.attributes.DES <= 20 ? -1.5 : enemy.attributes.DES <= 40 ? 0 : enemy.attributes.DES <= 60 ? 1.5 : enemy.attributes.DES <= 80 ? 3 : 4.5;
  sheet.moveBonus = targetMove - baseMove - dexMove;
  sheet.skills = sheet.skills.map(skill => {
    const manualValue = enemy.skills[skill.name];
    if (manualValue === undefined) return { ...skill, points: 0, tempBonus: 0 };
    const purchasedIncrease = manualValue - skill.base - getAttributeBonus(enemy.attributes[skill.attr]);
    return { ...skill, points: getPointsSpentForIncrease(skill.base, purchasedIncrease), tempBonus: 0 };
  });
  sheet.crafts = (enemy.crafts || []).map(([name, value], index) => ({
    id: "enemy_craft_" + enemy.id + "_" + index, name, type: "Ofício" as const,
    attr: "", points: getPointsSpentForIncrease(0, value), bonus: 0, notes: "Valor transcrito do Manual dos Mercenários v0.9."
  }));
  const entries: CicatrizesCharacter["feats"] = [];
  const addEntries = (group: string, list: Array<[string, string]>) => {
    list.forEach(([name, effect], index) => entries.push({
      id: "enemy_" + enemy.id + "_" + group.toLowerCase() + "_" + index,
      name, category: "Geral", prereq: group, effect
    }));
  };
  addEntries("Passiva", enemy.passives);
  addEntries("Ação", enemy.actions);
  addEntries("Reação", enemy.reactions || []);
  sheet.feats = entries;
  sheet.combatActions = buildEnemyCombatActions(enemy, sheet);
  sheet.hpCurrent = enemy.hp;
  sheet.showHpBar = false;
  sheet.hideHpBarForPlayers = true;
  sheet.notes.portraitImage = enemy.portraitImage || "";
  const lore = buildEnemyLore(enemy);
  sheet.notes.concept = "Classificação: " + enemy.classification + ". Tipo: " + (enemy.creatureType || "Não especificado") + ". Categoria: " + (enemy.category || "Personalizada") + ". Calamidade: " + enemy.calamity + ". Porte no bestiário: " + enemy.size + ".";
  sheet.notes.backstory = (enemy.description ? enemy.description + "\n\n" : "") + "Movimento original do bestiário: " + enemy.move + ". Defesa total original: " + enemy.defense + ". RD original: " + enemy.rd + ". Fonte: Manual dos Mercenários — Cicatrizes v0.9 e catálogo da extensão. Características, ações e reações foram preservadas em Feitos por categoria.";
  sheet.notes.creatureDescription = lore.description;
  sheet.notes.creatureNature = lore.nature;
  sheet.notes.creatureBehavior = lore.behavior;
  sheet.notes.creatureOrigin = lore.origin;
  sheet.notes.creatureTactics = lore.tactics;
  sheet.notes.imagePrompt = buildCreatureImagePrompt(enemy, lore);
  applyEnemyLoreToSheet(sheet, enemy);
  return hydrateCharacter(sheet);
}

let selectedBestiaryDocument: (EnemyCatalogDocument & { character?: CicatrizesCharacter; savedAt?: string }) | null = null;
let selectedBestiaryId = "";
let bestiaryPortraitDraft = "";
let selectedBestiaryImage: { url: string; width: number; height: number; mime: string } | null = null;
function renderBestiaryWindow(): string {
  if (!obrReady) return '<section class="panel-card"><p class="section-sub">Autenticando acesso ao bestiário...</p></section>';
  if (playerRole !== "GM") return '<section class="panel-card"><h2 class="section-title">ACESSO RESTRITO</h2><p class="section-sub">O bestiário é exclusivo do Mestre.</p></section>';
  const entries=getBestiaryOptions();
  const activeBestiaryId = selectedBestiaryDocument?.enemy.id || selectedBestiaryId || entries[0]?.id || "";
  const options=entries.map(entry=>'<option value="'+escapeHtml(entry.id)+'"'+(entry.id===activeBestiaryId?' selected':'')+'>'+escapeHtml(entry.name)+'</option>').join("");
  const activeDoc = selectedBestiaryDocument && selectedBestiaryDocument.enemy.id === activeBestiaryId ? selectedBestiaryDocument : null;
  const selectedBestiaryName = activeDoc ? escapeHtml(activeDoc.enemy.name) : "Selecione uma criatura";
  const selectedBestiaryMeta = activeDoc
    ? escapeHtml([activeDoc.enemy.classification, activeDoc.enemy.creatureType || "Tipo não informado", activeDoc.enemy.category || "Categoria não informada", "Calamidade: " + activeDoc.enemy.calamity].join(" • "))
    : "A ficha e o retrato aparecerão aqui.";
  const draftPreview = bestiaryPortraitDraft || "";
  const previewImg = draftPreview
    ? '<img id="bestiary-preview-img" alt="Retrato da criatura" src="'+escapeHtml(draftPreview)+'"/>'
    : '<img id="bestiary-preview-img" alt="Retrato da criatura" hidden/>';
  const previewEmpty = draftPreview
    ? '<span id="bestiary-preview-empty" hidden>SEM RETRATO</span>'
    : '<span id="bestiary-preview-empty">SEM RETRATO</span>';
  const portraitUrlValue = draftPreview.startsWith("http") ? escapeHtml(draftPreview) : "";
  const spawnDisabledAttr = draftPreview ? "" : " disabled";
  const targets=sceneTokens.filter(token=>!token.sheet||token.sheet.characterType==="NPC").map(token=>'<label class="hp-bar-setting"><input type="checkbox" data-enemy-target="'+escapeHtml(token.id)+'"/><span><strong>'+escapeHtml(token.name)+'</strong><small>'+(token.sheet?"NPC — ficha será substituída":"Sem ficha")+'</small></span></label>').join("");
  return '<div class="bestiary-window"><header class="bestiary-window-header"><div><span class="bestiary-kicker">CICATRIZES • FERRAMENTAS DO MESTRE</span><h1 class="section-title">BESTIÁRIO</h1><p class="section-sub">Consulte, importe, atualize retratos e invoque criaturas diretamente na cena.</p></div><div class="bestiary-header-actions"><span class="panel-tag">SOMENTE MESTRE</span><button id="btn-bestiary-settings" class="btn btn-dark" type="button">⚙ Configurar GitHub</button><button id="btn-close-bestiary" class="btn-close-sheet" type="button">✕ Fechar</button></div></header>'+
  '<section class="panel-card bestiary-search-panel"><div class="panel-header"><div><h2 class="section-title">CATÁLOGO DE CRIATURAS</h2><p class="section-sub">Pesquise por nome, categoria, tipo ou calamidade.</p></div><span class="panel-tag" id="gm-enemy-total">'+entries.length+' FICHAS</span></div>'+
  '<div class="field-grid bestiary-filter-grid"><label class="field-group"><span>PESQUISAR FICHA</span><input id="gm-enemy-search" type="search" placeholder="Nome, criatura ou termo..." autocomplete="off"/></label>'+
  '<label class="field-group"><span>CATEGORIA</span><select id="gm-enemy-category"><option value="Todos">Todas</option><option value="Soldado">Soldados</option><option value="Civil">Civis e profissionais</option><option value="Povo">Povos de Filly</option><option value="Besta">Bestas</option><option value="Vagante">Vagantes</option><option value="Encarnado">Encarnados</option><option value="Feérico">Feéricos</option><option value="Infernal">Infernais</option><option value="Flora">Flora</option><option value="Monstruosidade">Monstruosidades</option><option value="Construto">Construtos</option><option value="Cultista">Cultistas e conjuradores</option><option value="Personalizada">Personalizadas</option></select></label>'+
  '<label class="field-group"><span>TIPO DE CRIATURA</span><select id="gm-enemy-type"><option value="Todos">Todos os tipos</option><option value="Dracos">Dracos</option><option value="Humanoides">Humanoides</option><option value="Falna">Falna</option><option value="Vagante">Vagante</option><option value="Encarnado">Encarnado</option><option value="Feérico">Feérico</option><option value="Flora">Flora</option><option value="Monstruosidade">Monstruosidade</option><option value="Objeto">Objeto</option><option value="Não classificado">Sem classificação</option></select></label>'+
  '<label class="field-group"><span>CALAMIDADE</span><select id="gm-enemy-calamity"><option value="Todos">Todas</option><option value="Menor">Menor</option><option value="Maior">Maior</option><option value="Avançada">Avançada</option><option value="Superior">Superior</option><option value="Desgraça">Desgraça</option><option value="Não classificada">Não classificada</option><option value="Não especificada">Não especificada</option></select></label></div>'+
  '<div class="panel-actions bestiary-filter-actions"><span id="gm-enemy-count">'+entries.length+' de '+entries.length+' fichas encontradas</span><button id="btn-clear-bestiary-filters" type="button" class="btn btn-dark">Limpar filtros</button></div>'+
  '<div class="bestiary-workspace"><div class="bestiary-picker-column"><label class="field-group"><span>FICHA DO BESTIÁRIO</span><select id="gm-enemy-preset" size="12">'+options+'</select></label>'+
  '<section class="panel-card bestiary-existing-import"><h3 class="section-title">IMPORTAR EM TOKENS EXISTENTES</h3><p class="section-sub">Substitui apenas NPCs marcados abaixo. Tokens de jogadores são protegidos.</p><div class="derived-list bestiary-target-list">'+(targets||'<p class="section-sub">Nenhum token NPC disponível.</p>')+'</div><button id="btn-import-bestiary" type="button" class="btn btn-dark">Importar nos tokens selecionados</button></section></div>'+
  '<div class="bestiary-detail-column"><section class="panel-card bestiary-creature-preview"><div class="panel-header"><div><h2 id="bestiary-selected-name" class="section-title">'+selectedBestiaryName+'</h2><p id="bestiary-selected-meta" class="section-sub">'+selectedBestiaryMeta+'</p></div></div>'+
  '<div class="bestiary-preview-layout"><div class="bestiary-image-preview">'+previewImg+previewEmpty+'</div><div class="bestiary-portrait-editor">'+
  '<label class="field-group"><span>LINK DIRETO DA IMAGEM (HTTPS)</span><input id="bestiary-portrait-url" type="url" value="'+portraitUrlValue+'" placeholder="https://site.com/imagem.jpg"/></label><p class="section-sub">Use um endereço direto de imagem (JPG, PNG, WebP ou GIF). A imagem fica vinculada à ficha, sem precisar ser enviada ao Owlbear.</p><p class="section-sub" id="bestiary-image-search-wrap"></p>'+
  '<div class="panel-actions"><label for="bestiary-portrait-file" class="btn btn-dark">Importar imagem do computador</label><input id="bestiary-portrait-file" type="file" accept="image/png,image/webp,image/jpeg" hidden/><button id="btn-bestiary-pick-library" type="button" class="btn btn-dark">Escolher da biblioteca Owlbear</button></div>'+
  '<div class="panel-actions"><button id="btn-bestiary-use-url" type="button" class="btn btn-dark">Usar link HTTPS</button><a class="btn btn-dark" href="https://forgottenadventures.piwigo.com/index?/category/1351-fa_topdown_tokens" target="_blank" rel="noopener noreferrer">Abrir Forgotten Adventures</a></div>'+
  '<div class="panel-actions"><button id="btn-bestiary-save-portrait" type="button" class="btn btn-amber">Salvar retrato na ficha</button><button id="btn-bestiary-remove-portrait" type="button" class="btn-danger-mini">Remover retrato</button></div><p id="bestiary-portrait-status" class="section-sub" role="status">A imagem salva será usada no retrato da ficha e no token spawnado.</p></div></div></section>'+
  '<section class="panel-card bestiary-spawn-panel"><div class="panel-header"><div><h2 class="section-title">ADICIONAR À MESA</h2><p class="section-sub">Cria tokens NPC vinculados à ficha e usando exatamente o retrato salvo acima.</p></div><span class="panel-tag">SPAWN DIRETO</span></div>'+
  '<div class="field-grid" style="grid-template-columns:minmax(120px,180px) 1fr;align-items:end"><label class="field-group"><span>QUANTIDADE</span><input id="bestiary-spawn-count" type="number" min="1" max="5" step="1" value="1"/></label><button id="btn-spawn-bestiary" type="button" class="btn btn-amber"'+spawnDisabledAttr+'>✦ Spawnar criatura na mesa</button></div><p class="section-sub">Os tokens serão colocados próximos ao centro da sua visão. Cada um recebe uma ficha NPC independente.</p></section>'+
  '<section class="panel-card bestiary-save-panel"><div class="panel-header"><div><h2 class="section-title">SALVAR TOKEN NO BESTIÁRIO</h2><p class="section-sub">Selecione exatamente um token NPC no mapa para criar uma cópia no catálogo do GitHub.</p></div></div><button id="btn-save-selected-bestiary" type="button" class="btn btn-dark">Salvar token selecionado no GitHub</button></section></div></div></section></div>' + renderTabMestre();
}
function normalizeBestiaryDocument(raw: EnemyCatalogDocument | null): EnemyCatalogDocument | null {
  if (!raw?.enemy) return null;
  // O catálogo ampliado guarda os retratos no nível do documento, não dentro de "enemy".
  // Normalizamos os dois formatos para manter compatibilidade com fichas antigas e com a API.
  const portraitImage = String(raw.enemy.portraitImage || raw.portraitImage || raw.character?.notes?.portraitImage || "");
  const imageSearchUrl = String(raw.enemy.imageSearchUrl || raw.imageSearchUrl || "");
  return {
    ...raw,
    portraitImage,
    imageSearchUrl,
    enemy: { ...raw.enemy, portraitImage, imageSearchUrl },
    character: raw.character ? {
      ...raw.character,
      notes: { ...raw.character.notes, portraitImage: raw.character.notes?.portraitImage || portraitImage }
    } : raw.character
  };
}
async function loadBestiaryDocument(id: string): Promise<EnemyCatalogDocument | null> {
  const backendUrl=(localStorage.getItem(STORAGE_BACKEND_URL)||"").trim().replace(/\/$/,"");
  if(backendUrl){
    const response=await fetch(backendUrl+"/api/bestiary/"+encodeURIComponent(id),{cache:"no-cache"}).catch(()=>null);
    if(response?.ok) return normalizeBestiaryDocument(await response.json() as EnemyCatalogDocument);
  }
  const staticResponse=await fetch(import.meta.env.BASE_URL+"fichas/inimigos/"+encodeURIComponent(id)+".json",{cache:"no-cache"}).catch(()=>null);
  if(staticResponse?.ok) return normalizeBestiaryDocument(await staticResponse.json() as EnemyCatalogDocument);
  return normalizeBestiaryDocument(staticBestiaryEntries.find(entry=>entry.enemy.id===id)||null);
}
async function showBestiarySelection() {
  const id=(document.getElementById("gm-enemy-preset") as HTMLSelectElement|null)?.value||"",name=document.getElementById("bestiary-selected-name"),meta=document.getElementById("bestiary-selected-meta");
  const image=document.getElementById("bestiary-preview-img") as HTMLImageElement|null,empty=document.getElementById("bestiary-preview-empty"),url=document.getElementById("bestiary-portrait-url") as HTMLInputElement|null,spawn=document.getElementById("btn-spawn-bestiary") as HTMLButtonElement|null;
  selectedBestiaryId=id;
  if(!id){selectedBestiaryDocument=null;bestiaryPortraitDraft="";if(name)name.textContent="Nenhuma ficha encontrada";if(image)image.hidden=true;if(empty)empty.hidden=false;if(spawn)spawn.disabled=true;return;}
  if(name)name.textContent="Carregando criatura…";
  try{const doc=await loadBestiaryDocument(id);if(!doc||doc.schemaVersion!==1||doc.enemy?.id!==id)throw new Error("Ficha não encontrada ou inválida.");selectedBestiaryDocument=doc;
    const savedPortrait=String(doc.character?.notes?.portraitImage||doc.enemy.portraitImage||"");
    const legacySvg=/rosaalvesfabricio-stack\.github\.io\/Fichas-cicatrizes\/tokens\/.*\.svg/i.test(savedPortrait);
    bestiaryPortraitDraft=legacySvg?"":savedPortrait;if(selectedBestiaryImage?.url!==bestiaryPortraitDraft)selectedBestiaryImage=null;
    if(name)name.textContent=doc.enemy.name;if(meta)meta.textContent=[doc.enemy.classification,doc.enemy.creatureType||"Tipo não informado",doc.enemy.category||"Categoria não informada","Calamidade: "+doc.enemy.calamity].join(" • ");
    if(url)url.value=bestiaryPortraitDraft.startsWith("http")?bestiaryPortraitDraft:"";if(image&&bestiaryPortraitDraft){image.src=bestiaryPortraitDraft;image.hidden=false;}else if(image)image.hidden=true;if(empty)empty.hidden=Boolean(bestiaryPortraitDraft);if(spawn)spawn.disabled=!bestiaryPortraitDraft;
    const searchWrap=document.getElementById("bestiary-image-search-wrap");if(searchWrap){const searchUrl=String(doc.enemy.imageSearchUrl||"");searchWrap.innerHTML=searchUrl?'<a href="'+escapeHtml(searchUrl)+'" target="_blank" rel="noopener noreferrer">Pesquisar imagens de '+escapeHtml(doc.enemy.name)+' na internet ↗</a>':"";} const status=document.getElementById("bestiary-portrait-status");if(status)status.textContent=bestiaryPortraitDraft?"Link de imagem carregado e associado à ficha.":"Cole um link direto de imagem ou use a pesquisa visual da criatura. A busca abre fora do Owlbear.";
  }catch(error){selectedBestiaryDocument=null;bestiaryPortraitDraft="";if(name)name.textContent="Falha ao carregar ficha";if(meta)meta.textContent=error instanceof Error?error.message:"Não foi possível abrir a ficha.";if(image)image.hidden=true;if(empty)empty.hidden=false;if(spawn)spawn.disabled=true;}
}
function setBestiaryPortraitDraft(value: string) {
  bestiaryPortraitDraft=value;const image=document.getElementById("bestiary-preview-img") as HTMLImageElement|null,empty=document.getElementById("bestiary-preview-empty"),spawn=document.getElementById("btn-spawn-bestiary") as HTMLButtonElement|null,url=document.getElementById("bestiary-portrait-url") as HTMLInputElement|null;
  if(image){image.src=value;image.hidden=!value;}if(empty)empty.hidden=Boolean(value);if(spawn)spawn.disabled=!value;if(url&&url.value!==value)url.value=value.startsWith("http")?value:"";
}
async function compressBestiaryPortrait(file: File): Promise<{ dataUrl: string; width: number; height: number }> {
  if(!file.type.startsWith("image/"))throw new Error("Selecione um arquivo de imagem.");
  const source=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(new Error("Não foi possível ler a imagem."));reader.onload=()=>resolve(String(reader.result||""));reader.readAsDataURL(file);});
  const image=new Image();await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error("Imagem inválida ou não suportada."));image.src=source;});
  const max=700,scale=Math.min(1,max/Math.max(image.width,image.height)),canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
  const context=canvas.getContext("2d");if(!context)throw new Error("Não foi possível processar a imagem.");context.drawImage(image,0,0,canvas.width,canvas.height);
  const dataUrl=canvas.toDataURL("image/jpeg",0.7);if(dataUrl.length>500000)throw new Error("Imagem muito grande após compressão. Escolha uma imagem menor.");return { dataUrl, width: canvas.width, height: canvas.height };
}
async function getViewportCenterWorldPoint(): Promise<{ x: number; y: number }> {
  let width = typeof window !== "undefined" && Number(window.innerWidth) > 0 ? Number(window.innerWidth) : 1200;
  let height = typeof window !== "undefined" && Number(window.innerHeight) > 0 ? Number(window.innerHeight) : 800;
  try {
    const [vw, vh] = await Promise.all([OBR.viewport.getWidth(), OBR.viewport.getHeight()]);
    if (Number.isFinite(Number(vw)) && Number(vw) > 0) width = Number(vw);
    if (Number.isFinite(Number(vh)) && Number(vh) > 0) height = Number(vh);
  } catch { /* usa dimensões locais como fallback */ }
  const screenCenter = { x: width / 2, y: height / 2 };
  // A transformação do viewport é: tela = mundo × escala + posição.
  // O centro da visão do Mestre é o inverso aplicado ao centro da tela.
  try {
    const inverse = await OBR.viewport.inverseTransformPoint(screenCenter);
    if (Number.isFinite(Number(inverse?.x)) && Number.isFinite(Number(inverse?.y))) {
      return { x: Number(inverse.x), y: Number(inverse.y) };
    }
  } catch { /* fallback manual abaixo */ }
  try {
    const [position, scaleRaw] = await Promise.all([OBR.viewport.getPosition(), OBR.viewport.getScale()]);
    const scale = Number(scaleRaw) > 0 ? Number(scaleRaw) : 1;
    return {
      x: (screenCenter.x - Number(position?.x || 0)) / scale,
      y: (screenCenter.y - Number(position?.y || 0)) / scale
    };
  } catch {
    return { x: 0, y: 0 };
  }
}
type BestiaryPreparedImage = { url: string; width: number; height: number; mime: string };
const bestiaryPreparedImageCache = new Map<string, BestiaryPreparedImage>();
function detectImageMime(portrait: string): string {
  if (portrait.startsWith("data:")) return portrait.match(/^data:([^;]+)/)?.[1] || "image/png";
  if (/\.webp(?:$|\?)/i.test(portrait)) return "image/webp";
  if (/\.jpe?g(?:$|\?)/i.test(portrait)) return "image/jpeg";
  if (/\.gif(?:$|\?)/i.test(portrait)) return "image/gif";
  if (/\.avif(?:$|\?)/i.test(portrait)) return "image/avif";
  return "image/png";
}
function probeBestiaryImageDimensions(src: string, timeoutMs = 8000): Promise<{ width: number; height: number } | null> {
  return new Promise(resolve => {
    const probe = new Image();
    let settled = false;
    const finish = (loaded: boolean) => {
      if (settled) return;
      settled = true;
      const width = loaded ? (probe.naturalWidth || probe.width) : 0;
      const height = loaded ? (probe.naturalHeight || probe.height) : 0;
      resolve(width > 0 && height > 0 ? { width, height } : null);
    };
    probe.onload = () => finish(true);
    probe.onerror = () => finish(false);
    window.setTimeout(() => finish(false), timeoutMs);
    probe.src = src;
  });
}
async function resolveBestiaryPortraitDimensions(portrait: string): Promise<{ width: number; height: number; mime: string }> {
  const mime = detectImageMime(portrait);
  if (selectedBestiaryImage?.url === portrait && selectedBestiaryImage.width > 0 && selectedBestiaryImage.height > 0) {
    return { width: selectedBestiaryImage.width, height: selectedBestiaryImage.height, mime: selectedBestiaryImage.mime || mime };
  }
  // Sem crossOrigin: links externos sem CORS continuam válidos para exibir o token.
  // Se a imagem não carregar, usa dimensões padrão em vez de impedir o spawn.
  const measured = await probeBestiaryImageDimensions(portrait);
  return measured ? { ...measured, mime } : { width: 100, height: 100, mime };
}
function hashBestiaryPortrait(value: string): string {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}
function isCorsFriendlyBestiaryImageHost(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (!/^https?:$/i.test(parsed.protocol)) return false;
    const host = parsed.hostname.toLowerCase();
    return host === "raw.githubusercontent.com"
      || host === "github.io" || host.endsWith(".github.io")
      || host === "api.github.com"
      || host === "owlbear.rodeo" || host.endsWith(".owlbear.rodeo")
      || host === "owlbear.app" || host.endsWith(".owlbear.app");
  } catch {
    return false;
  }
}
async function resolveBestiaryTokenImageUrl(portrait: string): Promise<{ url: string; mime: string }> {
  const backendUrl = (localStorage.getItem(STORAGE_BACKEND_URL) || "").trim().replace(/\/$/, "");
  const mime = detectImageMime(portrait);
  if (/^data:image\//i.test(portrait)) {
    // O Owlbear rejeita data URLs em image.url (o token nem é criado). Se o
    // retrato veio do computador e já foi salvo na ficha, o backend serve os
    // bytes em uma URL HTTPS com CORS.
    const id = selectedBestiaryDocument?.enemy?.id || "";
    const saved = String(
      selectedBestiaryDocument?.portraitImage
      || selectedBestiaryDocument?.enemy?.portraitImage
      || selectedBestiaryDocument?.character?.notes?.portraitImage
      || ""
    );
    if (backendUrl && id && saved === portrait) {
      return {
        url: backendUrl + "/api/bestiary/" + encodeURIComponent(id) + "/portrait-image?v=" + hashBestiaryPortrait(portrait),
        mime
      };
    }
    throw new Error("Este retrato foi importado do computador e ainda não foi salvo na ficha. Clique em Salvar retrato na ficha (com o backend configurado) ou use um link HTTPS para spawnar.");
  }
  let resolved = portrait;
  try { resolved = new URL(portrait, window.location.href).href; } catch { /* mantém valor original */ }
  if (!/^https?:\/\//i.test(resolved)) {
    throw new Error("O retrato precisa ser uma imagem HTTPS acessível pelo Owlbear.");
  }
  if (isCorsFriendlyBestiaryImageHost(resolved)) {
    return { url: resolved, mime };
  }
  // Hosts externos sem CORS (ex.: Forgotten Adventures/Piwigo) são servidos
  // pelo proxy GET do backend, que devolve a própria imagem com ACAO * em uma
  // URL HTTPS aceita pelo Owlbear. A URL original continua salva na ficha.
  if (backendUrl) {
    return { url: backendUrl + "/api/image-proxy?url=" + encodeURIComponent(resolved), mime };
  }
  // Sem backend configurado, mantém a URL original: o token é criado e a
  // imagem aparece se o host liberar CORS futuramente; nunca envia data URL.
  return { url: resolved, mime };
}
async function prepareBestiaryPortraitForToken(portrait: string): Promise<BestiaryPreparedImage> {
  const cached = bestiaryPreparedImageCache.get(portrait);
  if (cached) return cached;
  const dimensions = await resolveBestiaryPortraitDimensions(portrait);
  const hosted = await resolveBestiaryTokenImageUrl(portrait);
  if (!/^https?:\/\//i.test(hosted.url)) {
    throw new Error("Não foi possível obter uma URL HTTPS válida para o retrato da criatura.");
  }
  const prepared: BestiaryPreparedImage = {
    url: hosted.url,
    width: dimensions.width,
    height: dimensions.height,
    mime: dimensions.mime || hosted.mime
  };
  bestiaryPreparedImageCache.set(portrait, prepared);
  return prepared;
}
async function saveBestiaryPortrait() {
  if(playerRole!=="GM"||!selectedBestiaryDocument)return;
  const status=document.getElementById("bestiary-portrait-status"),button=document.getElementById("btn-bestiary-save-portrait") as HTMLButtonElement|null;
  const backendUrl=(localStorage.getItem(STORAGE_BACKEND_URL)||"").trim().replace(/\/$/,""),key=(localStorage.getItem(STORAGE_BESTIARY_UPLOAD_KEY)||"").trim();
  if(!backendUrl||!key){if(status)status.textContent="Configure a URL do backend e a chave do bestiário nas Configurações da ficha.";return;}
  if(button)button.disabled=true;
  try{const id=selectedBestiaryDocument.enemy.id;const response=await fetch(backendUrl+"/api/bestiary/"+encodeURIComponent(id)+"/portrait",{method:"PUT",headers:{"Content-Type":"application/json","Authorization":"Bearer "+key},body:JSON.stringify({portraitImage:bestiaryPortraitDraft})});
    const result=await response.json().catch(()=>({})) as {ok?:boolean;error?:string};if(!response.ok||!result.ok)throw new Error(result.error||"Não foi possível atualizar o retrato no GitHub.");
    selectedBestiaryDocument=await loadBestiaryDocument(id);await showBestiarySelection();const fresh=document.getElementById("bestiary-portrait-status");if(fresh)fresh.textContent="Retrato salvo no GitHub. Os próximos spawns usarão esta imagem.";
  }catch(error){if(status)status.textContent=error instanceof Error?error.message:"Falha ao salvar retrato.";}finally{if(button)button.disabled=false;}
}
function describeBestiaryError(error: unknown, fallback: string): string {
  if (typeof error === "string" && error.trim()) return error.trim();
  if (error && typeof error === "object") {
    const value = error as {
      message?: unknown;
      error?: unknown;
      data?: { message?: unknown };
      cause?: unknown;
    };
    if (typeof value.message === "string" && value.message.trim()) return value.message.trim();
    if (typeof value.error === "string" && value.error.trim()) return value.error.trim();
    if (value.error && typeof value.error === "object") {
      const nested = value.error as { message?: unknown };
      if (typeof nested.message === "string" && nested.message.trim()) return nested.message.trim();
    }
    if (value.data && typeof value.data.message === "string" && value.data.message.trim()) return value.data.message.trim();
    if (value.cause && typeof value.cause === "object") {
      const cause = value.cause as { message?: unknown };
      if (typeof cause.message === "string" && cause.message.trim()) return cause.message.trim();
    }
    try {
      const serialized = JSON.stringify(error);
      if (serialized && serialized !== "{}" && serialized.length <= 320) return serialized;
    } catch { /* usa a mensagem padrão */ }
  }
  return fallback;
}
async function spawnBestiaryCreature() {
  if(playerRole!=="GM"||!obrReady)return;
  const doc=selectedBestiaryDocument;
  if(!doc){showSimpleToast("Selecione uma criatura","Escolha uma ficha do bestiário antes de spawnar.");return;}
  const enemy=doc.enemy;
  try {
    const baseSheet=doc.character?hydrateCharacter(doc.character):createEnemyCharacter(enemy);
    const sheet=applyEnemyLoreToSheet(baseSheet,enemy);
    const portrait=String(bestiaryPortraitDraft||sheet.notes.portraitImage||enemy.portraitImage||"").trim();
    if(!portrait||/rosaalvesfabricio-stack\.github\.io\/Fichas-cicatrizes\/tokens\/.*\.svg/i.test(portrait)){
      showSimpleToast("Imagem necessária","Importe uma imagem do computador, selecione na biblioteca Owlbear ou informe um link HTTPS.");
      return;
    }
    sheet.notes.portraitImage=portrait;
    const countInput=document.getElementById("bestiary-spawn-count") as HTMLInputElement|null,count=Math.max(1,Math.min(5,Math.floor(Number(countInput?.value)||1)));
    const {url:tokenImageUrl,width,height,mime}=await prepareBestiaryPortraitForToken(portrait);
    const center=await getViewportCenterWorldPoint();
    const tokenSheet=hydrateCharacter({...sheet,name:enemy.name,characterType:"NPC",notes:{...sheet.notes,portraitImage:portrait},showHpBar:false,hideHpBarForPlayers:true});
    const items:Item[]=[];
    const cols=Math.ceil(Math.sqrt(count)),rows=Math.ceil(count/cols),step=165;
    for(let i=0;i<count;i++){
      const label=enemy.name+(count>1?" "+(i+1):"");
      const col=i%cols,row=Math.floor(i/cols);
      const offsetX=count>1?(col-(cols-1)/2)*step:0;
      const offsetY=count>1?(row-(rows-1)/2)*step:0;
      items.push(buildImage({width,height,mime,url:tokenImageUrl},{dpi:Math.max(width,height),offset:{x:width/2,y:height/2}})
        .name(label).plainText(label).textItemType("LABEL")
        .position({x:center.x+offsetX,y:center.y+offsetY})
        .layer("CHARACTER")
        .metadata({[TOKEN_META_KEY]:JSON.parse(JSON.stringify(tokenSheet)),[TOKEN_GROUP_KEY]:false})
        .build());
    }
    await OBR.scene.items.addItems(items);
    await OBR.player.select(items.map(item=>item.id),true);
    await refreshSceneTokens();await syncAllHpBars();
    void recordAudit("ADD","Spawn do bestiário",count+" token(s) de "+enemy.name+" adicionados ao centro da visão do Mestre.");
    showSimpleToast("Criatura adicionada",count+" token(s) de "+enemy.name+" criados no centro da sua visão, usando o retrato da ficha.");
  } catch(error) {
    console.error("[Cicatrizes] Falha no spawn do bestiário:", error);
    showSimpleToast("Falha no spawn",describeBestiaryError(error,"Não foi possível adicionar a criatura."));
  }
}
async function chooseBestiaryImageFromLibrary(defaultSearch = ""): Promise<void> {
  const status=document.getElementById("bestiary-portrait-status");
  try {
    const selected=await OBR.assets.downloadImages(false,defaultSearch,"CHARACTER");
    if(!selected.length)return;
    const image=selected[0].image;
    if(!image?.url||!image.width||!image.height)throw new Error("A imagem selecionada não possui URL ou dimensões válidas.");
    selectedBestiaryImage={url:image.url,width:image.width,height:image.height,mime:image.mime||"image/png"};
    setBestiaryPortraitDraft(image.url);
    if(status)status.textContent="Imagem da biblioteca Owlbear selecionada. Salve o retrato para reutilizá-lo em futuros spawns.";
  } catch(error) {
    if(status)status.textContent=error instanceof Error?error.message:"Não foi possível abrir a biblioteca de imagens do Owlbear.";
  }
}

async function importBestiaryImageToOwlbear(file: File): Promise<void> {
  if(!file.type.startsWith("image/"))throw new Error("Selecione um PNG, WebP ou JPEG.");
  // Guarda a imagem comprimida diretamente na ficha (data URL), sem depender
  // da biblioteca do Owlbear nem de CORS para conseguir spawnar o token.
  const compressed=await compressBestiaryPortrait(file);
  selectedBestiaryImage={url:compressed.dataUrl,width:compressed.width,height:compressed.height,mime:"image/jpeg"};
  setBestiaryPortraitDraft(compressed.dataUrl);
  const status=document.getElementById("bestiary-portrait-status");
  if(status)status.textContent="Imagem do computador carregada. Clique em Salvar retrato na ficha (com o backend configurado) para publicá-la e usá-la no spawn.";
}

function bindBestiaryWindowEvents() {
  if(playerRole!=="GM"&&obrReady)return;
  document.getElementById("btn-close-bestiary")?.addEventListener("click",()=>{
    const windowId = new URLSearchParams(window.location.search).get("windowId");
    if (windowId) void OBR.modal.close(windowId);
  });
  document.getElementById("btn-bestiary-settings")?.addEventListener("click",()=>{
    const url=document.getElementById("discord-backend-url") as HTMLInputElement|null;
    const key=document.getElementById("bestiary-upload-key") as HTMLInputElement|null;
    if(url)url.value=localStorage.getItem(STORAGE_BACKEND_URL)||"";
    if(key)key.value=localStorage.getItem(STORAGE_BESTIARY_UPLOAD_KEY)||"";
    document.getElementById("settings-modal")?.classList.remove("hidden");
  });
  document.getElementById("btn-save-selected-bestiary")?.addEventListener("click",()=>void saveSelectedTokenToBestiary());
  document.getElementById("btn-import-bestiary")?.addEventListener("click",()=>void importBestiaryEnemy());
  document.getElementById("btn-spawn-bestiary")?.addEventListener("click",()=>void spawnBestiaryCreature());
  document.getElementById("btn-bestiary-save-portrait")?.addEventListener("click",()=>void saveBestiaryPortrait());
  document.getElementById("gm-enemy-preset")?.addEventListener("change",()=>void showBestiarySelection());
  document.getElementById("gm-enemy-search")?.addEventListener("input",()=>refreshBestiarySelect());
  document.getElementById("gm-enemy-category")?.addEventListener("change",()=>refreshBestiarySelect());
  document.getElementById("gm-enemy-type")?.addEventListener("change",()=>refreshBestiarySelect());
  document.getElementById("gm-enemy-calamity")?.addEventListener("change",()=>refreshBestiarySelect());
  document.getElementById("btn-clear-bestiary-filters")?.addEventListener("click",()=>{for(const id of ["gm-enemy-search","gm-enemy-category","gm-enemy-type","gm-enemy-calamity"]){const el=document.getElementById(id) as HTMLInputElement|HTMLSelectElement|null;if(el)el.value=id==="gm-enemy-search"?"":"Todos";}refreshBestiarySelect();});
  document.getElementById("btn-bestiary-use-url")?.addEventListener("click",()=>{const value=(document.getElementById("bestiary-portrait-url") as HTMLInputElement|null)?.value.trim()||"";if(!/^https:\/\//i.test(value)){const status=document.getElementById("bestiary-portrait-status");if(status)status.textContent="Informe um link HTTPS para a imagem.";return;}setBestiaryPortraitDraft(value);});
  document.getElementById("btn-bestiary-pick-library")?.addEventListener("click",()=>void chooseBestiaryImageFromLibrary(selectedBestiaryDocument?.enemy.name||""));
  document.getElementById("bestiary-portrait-file")?.addEventListener("change",async event=>{const input=event.currentTarget as HTMLInputElement,file=input.files?.[0];if(!file)return;const status=document.getElementById("bestiary-portrait-status");try{await importBestiaryImageToOwlbear(file);}catch(error){if(status)status.textContent=error instanceof Error?error.message:"Não foi possível importar a imagem para o Owlbear.";}input.value="";});
  document.getElementById("btn-bestiary-remove-portrait")?.addEventListener("click",()=>{setBestiaryPortraitDraft("");const status=document.getElementById("bestiary-portrait-status");if(status)status.textContent="Retrato personalizado marcado para remoção. Salve para voltar ao token circular padrão.";});
  if (bestiaryCatalogLoaded && !bestiaryCatalogLoading) void showBestiarySelection();
  else void loadDynamicBestiaryOptions().then(()=>void showBestiarySelection());
}

function normalizeBestiaryText(value: string): string {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function getBestiaryOptions(): BestiaryOption[] {
  const base: BestiaryOption[] = ENEMY_PRESET_OPTIONS.map(([id, name]) => {
    const meta = MANUAL_ENEMY_METADATA[id] || { creatureType:"Não classificado", category:"Bestiário do Manual", calamity:"Não especificada" };
    return { id, name, ...meta };
  });
  const extra = staticBestiaryEntries.map(({ enemy }) => ({
    id:enemy.id, name:enemy.name, creatureType:enemy.creatureType || "Não classificado",
    category:enemy.category || "Personalizada", calamity:enemy.calamity || "Não especificada"
  }));
  const known = new Set([...base, ...extra].map(entry => entry.id));
  const remote = dynamicBestiaryOptions.filter(([id]) => !known.has(id) && id !== "catalogo-extra").map(([id, name]) => ({
    id, name, creatureType:"Não classificado", category:"Personalizada", calamity:"Não especificada"
  }));
  return [...base, ...extra, ...remote];
}

function refreshBestiarySelect(): void {
  const select = document.getElementById("gm-enemy-preset") as HTMLSelectElement | null;
  if (!select) return;
  const all = getBestiaryOptions();
  const query = normalizeBestiaryText((document.getElementById("gm-enemy-search") as HTMLInputElement | null)?.value || "");
  const category = (document.getElementById("gm-enemy-category") as HTMLSelectElement | null)?.value || "Todos";
  const creatureType = (document.getElementById("gm-enemy-type") as HTMLSelectElement | null)?.value || "Todos";
  const calamity = (document.getElementById("gm-enemy-calamity") as HTMLSelectElement | null)?.value || "Todos";
  const filtered = all.filter(entry => {
    const haystack = normalizeBestiaryText([entry.name,entry.id,entry.category,entry.creatureType,entry.calamity].join(" "));
    return (!query || haystack.includes(query)) &&
      (category === "Todos" || entry.category === category) &&
      (creatureType === "Todos" || entry.creatureType === creatureType) &&
      (calamity === "Todos" || entry.calamity === calamity);
  });
  const selected = select.value;
  select.innerHTML = filtered.map(entry => '<option value="' + escapeHtml(entry.id) + '">' + escapeHtml(entry.name) + ' — ' + escapeHtml(entry.creatureType) + ' / ' + escapeHtml(entry.calamity) + '</option>').join("");
  select.value = filtered.some(entry => entry.id === selected) ? selected : (filtered[0]?.id || "");
  const count = document.getElementById("gm-enemy-count");
  if (count) count.textContent = filtered.length + " de " + all.length + " fichas encontradas";
  const badge = document.getElementById("gm-enemy-total");
  if (badge) badge.textContent = all.length + " FICHAS";
  void showBestiarySelection();
}

async function loadDynamicBestiaryOptions(force = false) {
  const backendUrl = (localStorage.getItem(STORAGE_BACKEND_URL) || "").trim().replace(/\/$/, "");
  const select = document.getElementById("gm-enemy-preset") as HTMLSelectElement | null;
  if (bestiaryCatalogLoading) return;
  if (bestiaryCatalogLoaded && !force && !select) {
    return;
  }
  bestiaryCatalogLoading = true;
  try {
    const staticResponse = await fetch(import.meta.env.BASE_URL + "fichas/inimigos/catalogo-extra.json", { cache: "no-cache" });
    if (staticResponse.ok) {
      const data = await staticResponse.json() as { schemaVersion?: number; entries?: EnemyCatalogDocument[] };
      if (data.schemaVersion === 1 && Array.isArray(data.entries)) {
        staticBestiaryEntries = data.entries
          .filter(entry => entry?.schemaVersion === 1 && entry.enemy?.id && entry.enemy.name)
          .map(entry => normalizeBestiaryDocument(entry)!)
          .filter((entry): entry is EnemyCatalogDocument => Boolean(entry));
      }
    }
  } catch (error) {
    console.warn("[Cicatrizes] Catálogo ampliado estático indisponível:", error);
  }
  if (backendUrl) {
    try {
      const response = await fetch(backendUrl + "/api/bestiary", { cache: "no-cache" });
      if (response.ok) {
        const data = await response.json() as { files?: Array<{ id: string; name: string }> };
        dynamicBestiaryOptions = (data.files || []).filter(file => file.id && file.name && file.id !== "catalogo-extra").map(file => [file.id, file.name] as [string, string]);
      }
    } catch (error) {
      console.warn("[Cicatrizes] Não foi possível atualizar fichas personalizadas do GitHub:", error);
    }
  }
  bestiaryCatalogLoaded = true;
  bestiaryCatalogLoading = false;
  if (select) refreshBestiarySelect();
  else if ((currentTab === "mestre" || currentTab === "mesa") && playerRole === "GM") renderTabContent();
}

async function saveSelectedTokenToBestiary() {
  if (!obrReady || playerRole !== "GM") {
    showSimpleToast("Acesso restrito", "Somente o Mestre pode salvar fichas no bestiário.");
    return;
  }
  const backendUrl = (localStorage.getItem(STORAGE_BACKEND_URL) || "").trim().replace(/\/$/, "");
  const uploadKey = (localStorage.getItem(STORAGE_BESTIARY_UPLOAD_KEY) || "").trim();
  if (!backendUrl || !uploadKey) {
    showSimpleToast("Integração incompleta", "Configure a URL do Render e a chave do bestiário nas Configurações.");
    return;
  }
  try {
    const selection = await OBR.player.getSelection();
    if (!selection || selection.length !== 1) {
      showSimpleToast("Seleção inválida", "Selecione exatamente um token no mapa antes de salvar.");
      return;
    }
    const selectedItems = await OBR.scene.items.getItems(item => item.id === selection[0] && item.layer === "CHARACTER");
    const token = selectedItems[0];
    if (!token) {
      showSimpleToast("Token não encontrado", "A seleção atual não contém um token de personagem.");
      return;
    }
    const rawSheet = token.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
    if (!rawSheet) {
      showSimpleToast("Ficha ausente", "O token selecionado ainda não possui uma ficha Cicatrizes.");
      return;
    }
    const sheet = hydrateCharacter(rawSheet);
    if (sheet.characterType !== "NPC") {
      showSimpleToast("Ficha de jogador protegida", "Por segurança, somente fichas classificadas como NPC podem ser publicadas no bestiário.");
      return;
    }
    const tokenName = String(token.name || sheet.name || "Inimigo");
    const tokenImageUrl = (token as Item & { image?: { url?: string } }).image?.url || "";
    const sheetPortrait = /^(https?:\/\/|data:image\/)/i.test(String(sheet.notes.portraitImage || "")) ? String(sheet.notes.portraitImage) : "";
    let tokenPortrait = "";
    if (tokenImageUrl.includes("/api/image-proxy?") && /^https?:\/\//i.test(tokenImageUrl)) {
      try {
        const proxiedOriginal = new URL(tokenImageUrl).searchParams.get("url") || "";
        if (/^https?:\/\//i.test(proxiedOriginal)) tokenPortrait = proxiedOriginal;
      } catch { /* usa a URL do token */ }
    }
    if (!tokenPortrait && /\/api\/bestiary\/[^/]+\/portrait-image(?:\?|$)/i.test(tokenImageUrl) && sheetPortrait) {
      tokenPortrait = sheetPortrait;
    }
    if (!tokenPortrait && /^(https?:\/\/|data:image\/)/i.test(tokenImageUrl)) tokenPortrait = tokenImageUrl;
    if (!tokenPortrait && sheetPortrait) tokenPortrait = sheetPortrait;
    const sheetForSave: CicatrizesCharacter = tokenPortrait
      ? { ...sheet, notes: { ...sheet.notes, portraitImage: tokenPortrait } }
      : sheet;
    const stats = calculateDerivedStats(sheetForSave);
    const skillTotals = Object.fromEntries(sheetForSave.skills.map(skill => [skill.id, getSkillTotal(skill, sheetForSave)]));
    const craftTotals = Object.fromEntries(sheetForSave.crafts.map(craft => [craft.id, getCraftTotal(craft, sheetForSave)]));
    const displayName = sheetForSave.name || tokenName;
    const confirmed = await confirmDialog({
      title: "SALVAR NPC NO GITHUB",
      message: `Salvar a ficha NPC "${displayName}" na pasta public/fichas/inimigos do GitHub?\n\nUma cópia completa será criada. A ficha no token permanecerá intacta.`,
      confirmLabel: "Salvar no GitHub"
    });
    if (!confirmed) return;
    const button = document.getElementById("btn-save-selected-bestiary") as HTMLButtonElement | null;
    if (button) button.disabled = true;
    try {
      const response = await fetch(backendUrl + "/api/bestiary", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + uploadKey },
        body: JSON.stringify({ tokenName, character: sheetForSave, stats, skillTotals, craftTotals })
      });
      const result = await response.json().catch(() => ({})) as { ok?: boolean; name?: string; path?: string; error?: string };
      if (!response.ok || !result.ok) throw new Error(result.error || "O backend recusou a gravação.");
      void recordAudit("ADD", "Bestiário do GitHub", "Ficha NPC \"" + (result.name || displayName) + "\" salva em " + result.path + ".");
      showSimpleToast("Ficha salva no GitHub", (result.name || displayName) + " foi adicionado ao bestiário.");
      await loadDynamicBestiaryOptions();
    } finally {
      if (button) button.disabled = false;
    }
  } catch (error) {
    console.error("[Cicatrizes] Falha ao salvar token no bestiário:", error);
    showSimpleToast("Erro ao salvar", error instanceof Error ? error.message : "Não foi possível gravar a ficha no GitHub.");
  }
}

async function importBestiaryEnemy() {
  if (!obrReady || playerRole !== "GM") {
    showSimpleToast("Acesso restrito", "Somente o Mestre pode importar fichas do bestiário.");
    return;
  }
  const presetSelect = document.getElementById("gm-enemy-preset") as HTMLSelectElement | null;
  const presetId = presetSelect?.value || "";
  const targetIds = Array.from(document.querySelectorAll<HTMLInputElement>("[data-enemy-target]:checked"))
    .map(input => input.dataset.enemyTarget || "").filter(Boolean);
  if (!presetId || !targetIds.length) {
    showSimpleToast("Seleção incompleta", "Escolha uma ficha e pelo menos um token NPC.");
    return;
  }
  const preset = getBestiaryOptions().find(entry => entry.id === presetId);
  if (!preset) {
    showSimpleToast("Ficha não encontrada", "Atualize a lista do bestiário e tente novamente.");
    return;
  }
  const targetNames = targetIds.map(id => sceneTokens.find(token => token.id === id)?.name || "token").join(", ");
  const confirmed = await confirmDialog({
    title: "IMPORTAR FICHA DO BESTIÁRIO",
    message: `Importar ${preset.name} para ${targetIds.length} token(s)? As fichas NPC selecionadas serão substituídas. Jogadores não são alterados.\n\nDestino: ${targetNames}`,
    confirmLabel: "Importar e substituir",
    danger: true
  });
  if (!confirmed) return;
  try {
    const backendUrl = (localStorage.getItem(STORAGE_BACKEND_URL) || "").trim().replace(/\/$/, "");
    let ficha: { schemaVersion: number; source?: string; enemy: EnemyPreset; character?: CicatrizesCharacter } | null = null;
    if (backendUrl) {
      const remoteResponse = await fetch(backendUrl + "/api/bestiary/" + encodeURIComponent(presetId), { cache: "no-cache" }).catch(() => null);
      if (remoteResponse?.ok) ficha = await remoteResponse.json();
    }
    if (!ficha) {
      const staticResponse = await fetch(import.meta.env.BASE_URL + "fichas/inimigos/" + presetId + ".json", { cache: "no-cache" }).catch(() => null);
      if (staticResponse?.ok) ficha = await staticResponse.json();
    }
    if (!ficha) ficha = staticBestiaryEntries.find(entry => entry.enemy.id === presetId) || null;
    if (!ficha || ficha.schemaVersion !== 1 || !ficha.enemy || ficha.enemy.id !== presetId) {
      throw new Error("Arquivo de ficha inválido ou indisponível.");
    }
    const enemy = ficha.enemy;
    const sheet = applyEnemyLoreToSheet(ficha.character ? hydrateCharacter(ficha.character) : createEnemyCharacter(enemy), enemy);
    await OBR.scene.items.updateItems(targetIds, drafts => {
      for (const draft of drafts) {
        const current = draft.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
        if (current && current.characterType === "PLAYER") continue;
        draft.metadata[TOKEN_META_KEY] = JSON.parse(JSON.stringify(sheet));
      }
    });
    await refreshSceneTokens();
    await syncAllHpBars();
    void recordAudit("ADD", "Importação do bestiário", enemy.name + " importado para " + targetIds.length + " token(s) NPC.");
    showSimpleToast("Ficha importada", enemy.name + " aplicado a " + targetIds.length + " token(s).");
  } catch (error) {
    console.error("[Cicatrizes] Falha ao importar ficha do bestiário:", error);
    showSimpleToast("Erro na importação", error instanceof Error ? error.message : "Não foi possível carregar o catálogo ou salvar as fichas nos tokens.");
  }
}


async function applyMechanismAction(config: MechanismConfig, action: MechanismAction, sourcePropId: string) {
  if (action === "none") return;
  const ids = config.targetPropIds.length ? config.targetPropIds : [sourcePropId];
  await OBR.scene.items.updateItems(ids, drafts => {
    for (const draft of drafts) {
      const item = draft as Item & { visible?: boolean };
      if (action === "show") item.visible = true;
      else if (action === "hide") item.visible = false;
      else item.visible = item.visible === false;
    }
  });
}

async function activateMechanism(propId: string, actorTokenId?: string) {
  if (playerRole !== "GM" || !obrReady) return;
  const prop = sceneProps.find(item => item.id === propId);
  const config = prop ? normalizeMechanism(prop.metadata[PROP_MECHANISM_KEY]) : null;
  if (!prop || !config || !config.active) { showSimpleToast("Mecanismo indisponível", "Configure e ative o mecanismo primeiro."); return; }
  const actor = sceneTokens.find(item => item.id === (actorTokenId || activeTokenId));
  const skill = actor?.sheet?.skills.find(item => item.name.trim().toLowerCase() === config.testSkill.trim().toLowerCase());
  const testTarget = config.testTarget > 0 ? config.testTarget : (skill && actor?.sheet ? getSkillTotal(skill, actor.sheet) : 0);
  const roll = testTarget > 0 ? Math.floor(Math.random() * 100) + 1 : 0;
  const result = testTarget > 0 ? rollMechanismTest(testTarget, roll) : { success: true, target: 100, roll: 0 };
  await applyMechanismAction(config, result.success ? config.successAction : config.failureAction, prop.id);
  const next = { ...config, uses: config.uses + 1, active: config.reusable ? config.active : false, updatedAt: Date.now() };
  await OBR.scene.items.updateItems([prop.id], drafts => { for (const draft of drafts) draft.metadata[PROP_MECHANISM_KEY] = next; });
  const detail = result.roll ? 'Teste ' + (config.testSkill || 'd100') + ': ' + result.roll + ' ≤ ' + result.target + ' — ' + (result.success ? 'SUCESSO. ' : 'FALHA. ') : '';
  const message = detail + (result.success ? config.successText : config.failureText);
  if (config.secret) showSimpleToast(config.name, message || "Mecanismo acionado.");
  else {
    const entry: RollLogEntry = { id: "mechanism_" + Date.now(), timestamp: new Date().toLocaleTimeString("pt-BR", {hour:"2-digit",minute:"2-digit"}), characterName: config.name, playerName: "Mestre", label: "MECANISMO ATIVADO", formula: message || "Mecanismo acionado.", total: result.roll, rolls: result.roll ? [result.roll] : [], outcome: result.success ? "SUCESSO" : "FALHA" };
    await OBR.broadcast.sendMessage(BROADCAST_CHANNEL, entry);
  }
  await refreshSceneTokens();
}

async function checkAutomaticMechanisms(items: Item[]) {
  if (playerRole !== "GM" || !obrReady) return;
  sceneProps = items.filter(item => item.layer === "PROP");
  const tokens = items.filter(item => item.layer === "CHARACTER");
  for (const prop of items.filter(item => item.layer === "PROP")) {
    const config = normalizeMechanism(prop.metadata[PROP_MECHANISM_KEY]);
    if (!config || config.kind !== "trap" || !config.active || config.activation !== "automatic" || config.triggerRadius <= 0) continue;
    const inside = tokens.filter(token => Math.hypot(token.position.x - prop.position.x, token.position.y - prop.position.y) <= config.triggerRadius).map(token => token.id);
    const entered = inside.find(id => !config.insideTokenIds.includes(id));
    if (entered) await activateMechanism(prop.id, entered);
    const freshProps = await OBR.scene.items.getItems(item => item.id === prop.id);
    const latest = normalizeMechanism(freshProps[0]?.metadata[PROP_MECHANISM_KEY]) || config;
    if (JSON.stringify(latest.insideTokenIds) !== JSON.stringify(inside)) {
      const next = { ...latest, insideTokenIds: inside, updatedAt: Date.now() };
      await OBR.scene.items.updateItems([prop.id], drafts => { for (const draft of drafts) draft.metadata[PROP_MECHANISM_KEY] = next; });
    }
  }
}



async function recordFailedScarTest() {
  if (playerRole !== "GM" || !obrReady) return;
  const tokenId = (document.getElementById("scar-failed-token") as HTMLSelectElement | null)?.value || "";
  const items = await OBR.scene.items.getItems(item => item.id === tokenId);
  const item = items[0];
  const raw = item?.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
  if (!item || !raw) { showSimpleToast("Token sem ficha", "Selecione um personagem válido."); return; }
  const sheet = hydrateCharacter(raw);
  const result = evaluateAndMarkScarTrigger(item, sheet, 0, true);
  if (!result) { showSimpleToast("Gatilho já utilizado", "Este personagem já sofreu um gatilho nesta cena ou combate."); return; }
  await OBR.scene.items.updateItems([tokenId], drafts => { for (const draft of drafts) draft.metadata[TOKEN_SCAR_STATE_KEY] = item.metadata[TOKEN_SCAR_STATE_KEY]; });
  await notifyScarTrigger(sheet.name || item.name || "Personagem", sheet.player || "Jogador", 0, result.hpMax, result.reason);
}

async function startTraumaTreatment() {
  if (playerRole !== "GM" || !obrReady) return;
  const tokenId = (document.getElementById("trauma-token") as HTMLSelectElement | null)?.value || "";
  const category = (document.getElementById("trauma-category") as HTMLSelectElement | null)?.value as TraumaTreatment["category"] | undefined;
  const name = ((document.getElementById("trauma-name") as HTMLInputElement | null)?.value || "").trim();
  const token = sceneTokens.find(item => item.id === tokenId);
  if (!token || !category || !name) { showSimpleToast("Tratamento incompleto", "Selecione um personagem, o tipo de trauma e informe o nome da lesão."); return; }
  if ((token.treatments || []).some(item => item.active)) { showSimpleToast("Tratamento já ativo", "O manual permite tratar apenas uma ferida por vez."); return; }
  const daysRequired = category === "hp" ? TRAUMA_TREATMENT_DAYS.hp : category === "skill" ? TRAUMA_TREATMENT_DAYS.skill : category === "movement" ? TRAUMA_TREATMENT_DAYS.movement : TRAUMA_TREATMENT_DAYS.impossibility;
  const treatment: TraumaTreatment = { id: "trauma_" + Date.now(), name, category, daysRequired, daysElapsed: 0, successes: 0, active: true, notes: category === "impossibility" ? "Após os 10 dias tratando, o manual indica cura em 2d4 dias com testes; duração final ainda precisa ser registrada pelo Mestre." : "A dificuldade do teste de Medicina não é especificada no trecho do Manual v0.9." };
  await OBR.scene.items.updateItems([tokenId], drafts => { for (const draft of drafts) { const current = Array.isArray(draft.metadata[TOKEN_TRAUMA_TREATMENTS_KEY]) ? draft.metadata[TOKEN_TRAUMA_TREATMENTS_KEY] as TraumaTreatment[] : []; draft.metadata[TOKEN_TRAUMA_TREATMENTS_KEY] = [...current, treatment]; } });
  await refreshSceneTokens(); showSimpleToast("Tratamento iniciado", "O contador de dias foi iniciado. Registre os testes de Medicina manualmente.");
}
async function updateTraumaTreatment(tokenId: string, treatmentId: string, update: Partial<TraumaTreatment>) {
  if (playerRole !== "GM" || !obrReady) return;
  await OBR.scene.items.updateItems([tokenId], drafts => { for (const draft of drafts) { const current = Array.isArray(draft.metadata[TOKEN_TRAUMA_TREATMENTS_KEY]) ? draft.metadata[TOKEN_TRAUMA_TREATMENTS_KEY] as TraumaTreatment[] : []; draft.metadata[TOKEN_TRAUMA_TREATMENTS_KEY] = current.map(item => item.id === treatmentId ? { ...item, ...update } : item); } });
  await refreshSceneTokens();
}

function renderGmEncounterResult(result: EncounterResult | null): string {
  if (!result) {
    const total = getBestiaryOptions().length;
    return `<div class="gm-gen-empty">Escolha o bioma e a dificuldade (ou deixe em sorteio) e clique em <strong>Sortear combate</strong>. ${total} criaturas disponíveis no bestiário${bestiaryCatalogLoading ? " (carregando catálogo ampliado…)" : ""}.</div>`;
  }
  const enemies = result.enemies.map(enemy => `<div class="gm-gen-enemy">
    <div class="gm-gen-enemy-main"><strong>${escapeHtml(enemy.name)}</strong> <span class="gm-gen-count">×${enemy.count}</span><span class="gm-gen-role">${escapeHtml(enemy.role)}</span></div>
    <small>${escapeHtml(enemy.note)}</small>
    ${enemy.bestiaryId ? `<button type="button" class="btn btn-dark gm-gen-mini" data-gen-open-bestiary="${escapeHtml(enemy.bestiaryId)}">Abrir no bestiário</button>` : ""}
  </div>`).join("");
  return `<div class="gm-gen-result">
    <div class="gm-gen-result-head"><div><span class="gm-gen-tag">${escapeHtml(result.biomeName)}</span><span class="gm-gen-tag is-difficulty">${escapeHtml(result.difficultyName)} · d100 ${result.difficultyRoll}</span><h3>${escapeHtml(result.title)}</h3></div><span class="gm-gen-badge">${escapeHtml(result.budgetLabel)}</span></div>
    <p class="gm-gen-summary">${escapeHtml(result.summary)}</p>
    <div class="gm-gen-block"><h4>INIMIGOS</h4>${enemies || "<p class=\"section-sub\">Nenhum inimigo sorteado.</p>"}</div>
    <div class="gm-gen-details">
      <div><h4>OBJETIVO</h4><p>${escapeHtml(result.objective)}</p></div>
      <div><h4>TERRENO</h4><p>${escapeHtml(result.terrain)}</p></div>
      <div><h4>TÁTICAS</h4><p>${escapeHtml(result.tactics)}</p></div>
      <div><h4>COMPLICAÇÃO</h4><p>${escapeHtml(result.complication)}</p></div>
      <div><h4>RECOMPENSA</h4><p>${escapeHtml(result.reward)}</p></div>
    </div>
  </div>`;
}

function renderGmHazardResult(result: HazardResult | null): string {
  if (!result) return `<div class="gm-gen-empty">Sorteie um perigo geral (clima, terreno, armadilha, sobrenatural, viagem, descanso, recursos, cidade, ruínas ou doença). ${ALL_HAZARD_COUNT} perigos na tabela.</div>`;
  const severityLabel = result.severity === "danger" ? "Perigo" : result.severity === "warn" ? "Atenção" : "Detalhe";
  return `<div class="gm-gen-result gm-gen-hazard is-${escapeHtml(result.severity)}">
    <div class="gm-gen-result-head"><div><span class="gm-gen-tag">${escapeHtml(HAZARD_CATEGORY_LABEL[result.category])}</span><span class="gm-gen-tag is-difficulty">${escapeHtml(result.environmentLabel)}</span><h3>${escapeHtml(result.name)}</h3></div><span class="gm-gen-badge is-${escapeHtml(result.severity)}">${severityLabel}</span></div>
    <p class="gm-gen-summary">${escapeHtml(result.description)}</p>
    <div class="gm-gen-details">
      <div><h4>GATILHO</h4><p>${escapeHtml(result.trigger)}</p></div>
      <div><h4>TESTE</h4><p>${escapeHtml(result.test)}</p></div>
      <div><h4>CONSEQUÊNCIA</h4><p>${escapeHtml(result.consequence)}</p></div>
    </div>
  </div>`;
}

function renderGmGeneratorSections(): string {
  const biomeOptions = BIOMES.map(biome => `<option value="${escapeHtml(biome.id)}" ${gmEncounterBiome === biome.id ? "selected" : ""}>${escapeHtml(biome.icon + " " + biome.name)}</option>`).join("");
  const encounterEnvOptions = `<option value="aleatorio" ${gmEncounterBiome === "aleatorio" ? "selected" : ""}>🎲 Aleatório (qualquer bioma)</option>${biomeOptions}`;
  const difficultyOptions = `<option value="sorteio" ${gmEncounterDifficulty === "sorteio" ? "selected" : ""}>🎲 Sortear dificuldade (d100)</option>` + DIFFICULTY_TIERS.map(tier => `<option value="${escapeHtml(tier.id)}" ${gmEncounterDifficulty === tier.id ? "selected" : ""}>${escapeHtml(tier.name)} — ${escapeHtml(tier.description)}</option>`).join("");
  const hazardEnvOptions = `<option value="qualquer" ${gpHazardEnv === "qualquer" ? "selected" : ""}>Qualquer ambiente</option>` + BIOMES.map(biome => `<option value="${escapeHtml(biome.id)}" ${gpHazardEnv === biome.id ? "selected" : ""}>${escapeHtml(biome.icon + " " + biome.name)}</option>`).join("");
  const hazardCatOptions = HAZARD_CATEGORIES.map(category => `<option value="${escapeHtml(category.id)}" ${gmHazardCategory === category.id ? "selected" : ""}>${escapeHtml(category.name)}</option>`).join("");
  const eventEnvOptions = `<option value="qualquer" ${gmEventEnv === "qualquer" ? "selected" : ""}>Qualquer ambiente</option>` + BIOMES.map(biome => `<option value="${escapeHtml(biome.id)}" ${gmEventEnv === biome.id ? "selected" : ""}>${escapeHtml(biome.icon + " " + biome.name)}</option>`).join("");
  const eventCatOptions = EVENT_CATEGORIES.map(category => `<option value="${escapeHtml(category.id)}" ${gmEventCategory === category.id ? "selected" : ""}>${escapeHtml(category.name)}</option>`).join("");
  const eventHistory = gmEventHistory.length
    ? gmEventHistory.slice(0, 10).map((event, index) => `<div class="gm-gen-event ${index === 0 ? "is-latest" : ""}">
        <div class="gm-gen-event-head"><span class="gm-gen-tag">${escapeHtml(EVENT_CATEGORY_LABEL[event.category])}</span><span class="gm-gen-tone is-${escapeHtml(event.tone)}">${escapeHtml(EVENT_TONE_LABEL[event.tone])}</span><small>${escapeHtml(event.environmentLabel)}</small></div>
        <strong>${escapeHtml(event.title)}</strong>
        <p>${escapeHtml(event.description)}</p>
        <p class="gm-gen-hook"><em>Gancho:</em> ${escapeHtml(event.hook)}</p>
      </div>`).join("")
    : `<div class="gm-gen-empty">Nenhum evento sorteado ainda. ${ALL_EVENT_COUNT} eventos variados na tabela — de encontros sociais e comércio a maravilhas, presságios, festas, acidentes e mistérios.</div>`;
  return `<section class="panel-card gm-gen-card" style="border-color:var(--border-gold)">
    <div class="panel-header"><div><h2 class="section-title">GERADOR DE COMBATES</h2><p class="section-sub">Encontros por bioma com dificuldade sorteada em d100 (ou escolhida manualmente), usando as criaturas do bestiário.</p></div><span class="gm-gen-badge">d100</span></div>
    <div class="gm-gen-controls">
      <label class="field-group"><span>BIOMA</span><select id="gm-gen-biome">${encounterEnvOptions}</select></label>
      <label class="field-group"><span>DIFICULDADE</span><select id="gm-gen-difficulty">${difficultyOptions}</select></label>
      <button id="btn-gm-roll-encounter" type="button" class="btn btn-amber">Sortear combate</button>
    </div>
    ${renderGmEncounterResult(gmLastEncounter)}
  </section>
  <section class="panel-card gm-gen-card" style="border-color:var(--border-gold)">
    <div class="panel-header"><div><h2 class="section-title">PERIGOS GERAIS</h2><p class="section-sub">Clima, terreno, armadilhas, sobrenatural, viagem, descanso, recursos, cidade, ruínas e doenças — com gatilho, teste e consequência.</p></div><span class="gm-gen-badge">${ALL_HAZARD_COUNT} perigos</span></div>
    <div class="gm-gen-controls">
      <label class="field-group"><span>AMBIENTE</span><select id="gm-gen-hazard-env">${hazardEnvOptions}</select></label>
      <label class="field-group"><span>CATEGORIA</span><select id="gm-gen-hazard-category">${hazardCatOptions}</select></label>
      <button id="btn-gm-roll-hazard" type="button" class="btn btn-amber">Sortear perigo</button>
    </div>
    ${renderGmHazardResult(gmLastHazard)}
  </section>
  <section class="panel-card gm-gen-card" style="border-color:var(--border-gold)">
    <div class="panel-header"><div><h2 class="section-title">EVENTOS ALEATÓRIOS</h2><p class="section-sub">Eventos variados para estradas, cidades, masmorras e acampamentos: nada de só combate. Sorteie um ou vários e mantenha um histórico na sessão.</p></div><span class="gm-gen-badge">${ALL_EVENT_COUNT} eventos</span></div>
    <div class="gm-gen-controls">
      <label class="field-group"><span>AMBIENTE</span><select id="gm-gen-event-env">${eventEnvOptions}</select></label>
      <label class="field-group"><span>CATEGORIA</span><select id="gm-gen-event-category">${eventCatOptions}</select></label>
      <div class="gm-gen-button-row">
        <button id="btn-gm-roll-event" type="button" class="btn btn-amber">Sortear evento</button>
        <button id="btn-gm-roll-events-3" type="button" class="btn btn-dark">Sortear 3</button>
        <button id="btn-gm-clear-events" type="button" class="btn btn-dark" ${gmEventHistory.length ? "" : "disabled"}>Limpar histórico</button>
      </div>
    </div>
    <div class="gm-gen-events">${eventHistory}</div>
  </section>`;
}

/* =========================================================
   PLACAS DE PRESSÃO / MECANISMOS POR FORMA DESENHADA (v0.23.6)
   ========================================================= */
const plateKey = (plateId: string, tokenId: string) => `${plateId}|${tokenId}`;

function isPlateShapeItem(item: Item): boolean {
  if (!item || item.layer !== "DRAWING") return false;
  if (!PLATE_SHAPE_TYPES.has(String(item.type || "").toUpperCase())) return false;
  const meta = item.metadata || {};
  return !meta[AREA_TEMPLATE_PREVIEW_KEY] && !meta[HP_BAR_META_KEY] && !meta[CONDITION_LABEL_META_KEY];
}

function isPressurePlateTargetItem(item: Item): boolean {
  if (!item) return false;
  if (!["CHARACTER", "PROP", "DRAWING", "MOUNT"].includes(String(item.layer || ""))) return false;
  const meta = item.metadata || {};
  return !meta[HP_BAR_META_KEY] && !meta[CONDITION_LABEL_META_KEY] && !meta[DEATH_MARKER_META_KEY]
    && !meta[AREA_TEMPLATE_PREVIEW_KEY] && !meta[INITIATIVE_HIGHLIGHT_KEY];
}

function plateTokenPose(token: Item): PlateTokenLike {
  const raw = token as unknown as {
    id?: string; type?: string; layer?: string; position?: { x?: number; y?: number };
    rotation?: number; scale?: { x?: number; y?: number }; width?: number; height?: number;
    image?: { width?: number; height?: number };
  };
  return {
    id: raw.id,
    type: raw.type,
    layer: raw.layer,
    position: { x: Number(raw.position?.x) || 0, y: Number(raw.position?.y) || 0 },
    rotation: Number(raw.rotation) || 0,
    scale: { x: Number(raw.scale?.x) || 1, y: Number(raw.scale?.y) || 1 },
    width: Number(raw.width) || Number(raw.image?.width) || 100,
    height: Number(raw.height) || Number(raw.image?.height) || 100
  };
}

function plateShapeSnapshot(shape: Item): PlateShapeLike {
  const raw = shape as unknown as {
    type?: string; position?: { x?: number; y?: number }; rotation?: number;
    scale?: { x?: number; y?: number }; width?: number; height?: number; shapeType?: string;
    points?: Array<{ x?: number; y?: number }>; commands?: unknown; closed?: boolean;
    startPosition?: { x?: number; y?: number }; endPosition?: { x?: number; y?: number };
    style?: { strokeWidth?: number };
  };
  return {
    type: raw.type,
    position: { x: Number(raw.position?.x) || 0, y: Number(raw.position?.y) || 0 },
    rotation: Number(raw.rotation) || 0,
    scale: { x: Number(raw.scale?.x) || 1, y: Number(raw.scale?.y) || 1 },
    width: Number(raw.width) || undefined,
    height: Number(raw.height) || undefined,
    shapeType: raw.shapeType,
    points: Array.isArray(raw.points) ? raw.points.map(point => ({ x: Number(point?.x) || 0, y: Number(point?.y) || 0 })) : undefined,
    commands: raw.commands,
    closed: raw.closed,
    startPosition: raw.startPosition ? { x: Number(raw.startPosition.x) || 0, y: Number(raw.startPosition.y) || 0 } : undefined,
    endPosition: raw.endPosition ? { x: Number(raw.endPosition.x) || 0, y: Number(raw.endPosition.y) || 0 } : undefined,
    style: { strokeWidth: Number(raw.style?.strokeWidth) || 0 }
  };
}

function syncPressurePlateSceneItems(items: Item[]): { shapesChanged: boolean; targetsChanged: boolean } {
  const shapes = items.filter(isPlateShapeItem);
  const targets = items.filter(isPressurePlateTargetItem);
  const shapeIds = new Set(shapes.map(shape => shape.id));
  for (const id of [...pressurePlateConfigs.keys()]) {
    if (!shapeIds.has(id)) pressurePlateConfigs.delete(id);
  }
  for (const shape of shapes) {
    const parsed = normalizePressurePlate(shape.metadata[PRESSURE_PLATE_META_KEY]);
    if (!parsed) continue;
    const cached = pressurePlateConfigs.get(shape.id);
    if (!cached || (parsed.updatedAt || 0) >= (cached.updatedAt || 0)) pressurePlateConfigs.set(shape.id, parsed);
  }
  pressurePlateShapes = shapes;
  pressurePlateTargets = targets;

  // Garante estado inicial para formas ou tokens novos sem disparar efeitos.
  const tokens = items.filter(item => item.layer === "CHARACTER");
  const tokenIds = new Set(tokens.map(token => token.id));
  for (const key of [...plateOverlapState.keys()]) {
    const [shapeId, tokenId] = key.split("|");
    if (!shapeIds.has(shapeId) || !tokenIds.has(tokenId)) plateOverlapState.delete(key);
  }
  for (const shape of shapes) {
    const snapshot = plateShapeSnapshot(shape);
    for (const token of tokens) {
      const key = plateKey(shape.id, token.id);
      if (!plateOverlapState.has(key)) {
        plateOverlapState.set(key, { overlapped: tokenTouchesPressurePlate(snapshot, plateTokenPose(token)), triggered: false });
      }
    }
  }

  const shapeSignature = shapes.map(shape => {
    const raw = shape as unknown as { shapeType?: string; name?: string; visible?: boolean };
    return [shape.id, shape.type, raw.shapeType || "", raw.name || "", getTokenText(shape), raw.visible === false ? 0 : 1].join("~");
  }).sort().join("|");
  const targetSignature = targets.map(item => [item.id, item.name || "", getTokenText(item), item.visible === false ? 0 : 1].join("~")).sort().join("|");
  const shapesChanged = shapeSignature !== pressurePlateSceneSignature;
  const targetsChanged = targetSignature !== pressurePlateTargetSignature;
  pressurePlateSceneSignature = shapeSignature;
  pressurePlateTargetSignature = targetSignature;
  syncPressurePlateDragModeAvailability();
  return { shapesChanged, targetsChanged };
}

function primePressurePlates(items: Item[]): void {
  lastPlateTokenPositions.clear();
  plateOverlapState.clear();
  pressurePlateConfigs.clear();
  pressurePlateSceneSignature = "";
  pressurePlateTargetSignature = "";
  syncPressurePlateSceneItems(items);
  const tokens = items.filter(item => item.layer === "CHARACTER");
  for (const token of tokens) {
    const pose = plateTokenPose(token);
    lastPlateTokenPositions.set(token.id, { x: pose.position!.x, y: pose.position!.y });
  }
  for (const shape of pressurePlateShapes) {
    const snapshot = plateShapeSnapshot(shape);
    for (const token of tokens) {
      plateOverlapState.set(plateKey(shape.id, token.id), {
        overlapped: tokenTouchesPressurePlate(snapshot, plateTokenPose(token)),
        triggered: false
      });
    }
  }
  pressurePlatePrimed = true;
  syncPressurePlateDragModeAvailability();
}

function schedulePressurePlateRender(): void {
  if (pressurePlateRenderTimer !== null) return;
  pressurePlateRenderTimer = window.setTimeout(() => {
    pressurePlateRenderTimer = null;
    if (obrReady && playerRole === "GM" && currentTab === "mestre") renderTabContent();
  }, 120);
}

function queuePressurePlateCheck(items: Item[]): void {
  if (!obrReady || playerRole !== "GM" || !pressurePlatePrimed) return;
  const tokens = items.filter(item => item.layer === "CHARACTER");
  const moves: Array<{ token: PlateTokenLike; previous?: { x: number; y: number } }> = [];
  const seen = new Set<string>();
  for (const token of tokens) {
    const pose = plateTokenPose(token);
    if (!pose.id) continue;
    seen.add(pose.id);
    const current = { x: pose.position!.x, y: pose.position!.y };
    const previous = lastPlateTokenPositions.get(pose.id);
    lastPlateTokenPositions.set(pose.id, { ...current });
    moves.push({ token: pose, previous });
  }
  for (const id of [...lastPlateTokenPositions.keys()]) {
    if (!seen.has(id)) lastPlateTokenPositions.delete(id);
  }
  const plates = pressurePlateShapes.map(shape => ({ id: shape.id, shape: plateShapeSnapshot(shape) }));
  if (!plates.length) return;
  pressurePlateQueue = pressurePlateQueue
    .then(() => evaluatePressurePlateMoves(plates, moves))
    .catch(error => console.warn("[Cicatrizes] Falha ao verificar placas de pressão:", error));
}

async function evaluatePressurePlateMoves(
  plates: Array<{ id: string; shape: PlateShapeLike }>,
  moves: Array<{ token: PlateTokenLike; previous?: { x: number; y: number } }>
): Promise<void> {
  if (!pressurePlatePrimed) return;
  for (const { id: plateId, shape } of plates) {
    for (const move of moves) {
      const tokenId = move.token.id;
      if (!tokenId) continue;
      const key = plateKey(plateId, tokenId);
      const current = move.token.position!;
      const nowOn = tokenTouchesPressurePlate(shape, move.token);
      let state = plateOverlapState.get(key);
      if (!state) {
        state = { overlapped: nowOn, triggered: false };
        plateOverlapState.set(key, state);
        if (!move.previous) continue;
      }
      const moved = Boolean(move.previous && (Math.abs(move.previous.x - current.x) > 0.01 || Math.abs(move.previous.y - current.y) > 0.01));
      const touched = moved && move.previous ? tokenTouchesPressurePlate(shape, move.token, move.previous) : nowOn;
      const touching = nowOn || touched;
      const next: PlateOverlapState = { overlapped: nowOn, triggered: state.triggered };
      const config = pressurePlateConfigs.get(plateId) || null;
      const allowedTurn = !combatTurnState.active || currentGroupIds(combatTurnState).includes(tokenId);
      const shouldTrigger = Boolean(config && config.active && moved && touching && !state.overlapped && !state.triggered && allowedTurn);
      if (shouldTrigger && config) {
        next.triggered = true;
        plateOverlapState.set(key, next);
        const result = await triggerPressurePlateEffect(plateId, tokenId, config);
        await applyPressurePlateTriggerResult(plateId, config, result);
      }
      if (!touching) next.triggered = false;
      plateOverlapState.set(key, next);
    }
  }
}

async function applyPressurePlateTriggerResult(plateId: string, config: PressurePlateConfig, result: PressurePlateTriggerResult): Promise<void> {
  if (result.ok) {
    const updated: PressurePlateConfig = {
      ...config,
      uses: config.uses + 1,
      lastTriggeredAt: Date.now(),
      active: config.reusable ? config.active : false,
      updatedAt: Math.max(Date.now(), config.updatedAt + 1)
    };
    pressurePlateConfigs.set(plateId, updated);
    try { await persistPressurePlateConfig(plateId, updated); } catch (error) { console.warn("[Cicatrizes] Falha ao salvar estado da placa:", error); }
    announcePressurePlate(`Placa de pressão: ${config.name}`, result.message);
    if (result.rollEntry) void triggerRoll(result.rollEntry);
  } else {
    showSimpleToast(`Placa de pressão: ${config.name}`, result.message || "Não foi possível acionar a placa.");
  }
}

/* =========================================================
   ARRASTE SEGURO DAS PLACAS DE PRESSÃO (v0.23.17)
========================================================= */
function canUsePressurePlateDragMode(): boolean {
  // A página raiz da Action continua viva mesmo quando os popovers fecham;
  // por isso o modo de ferramenta é registrado só nela, como os demais
  // registros globais da extensão (atalhos, menus e ferramentas).
  return Boolean(OBR.isAvailable && obrReady && playerRole === "GM" && !IS_AUXILIARY_WINDOW);
}

function pressurePlateDragHasActivePlate(): boolean {
  for (const config of pressurePlateConfigs.values()) {
    if (config && config.active) return true;
  }
  return false;
}

function initPressurePlateDragMode(): void {
  if (!canUsePressurePlateDragMode() || pressurePlateDragModeStarted) return;
  pressurePlateDragModeStarted = true;
  void registerPressurePlateDragMode().catch(error => {
    pressurePlateDragModeStarted = false;
    pressurePlateDragModeRegistered = false;
    console.warn("[Cicatrizes] Não foi possível registrar o modo de arraste das placas:", error);
  });
}

async function registerPressurePlateDragMode(): Promise<void> {
  const iconUrl = new URL("./icon.svg", window.location.href).href;
  try { await OBR.tool.removeMode(PRESSURE_PLATE_DRAG_MODE_ID); } catch { /* modo ainda não existia */ }
  await OBR.tool.createMode({
    id: PRESSURE_PLATE_DRAG_MODE_ID,
    icons: [{
      icon: iconUrl,
      label: "Arraste seguro (Cicatrizes)",
      filter: { activeTools: [`${EXT_ID}/modo-oculto`] }
    }],
    // O filtro indica quando o arraste nativo deve ser usado. Fora da camada
    // CHARACTER (formas, props, mapas, luzes...) o Owlbear continua arrastando
    // normalmente; apenas os tokens passam pelo nosso acompanhamento.
    preventDrag: { target: PRESSURE_PLATE_DEFAULT_DRAG_FILTER },
    onActivate: () => {
      pressurePlateDragModeActive = true;
    },
    onDeactivate: () => {
      pressurePlateDragModeActive = false;
      const state = pressurePlateDragState;
      if (state) void cancelPressurePlateDrag(state);
      cleanupPressurePlateMarquee(true);
    },
    onToolDragStart: (_context, event) => {
      handlePressurePlateDragStart(event);
    },
    onToolDragMove: (_context, event) => {
      handlePressurePlateDragMove(event);
    },
    onToolDragEnd: (_context, event) => {
      handlePressurePlateDragEnd(event);
    },
    onToolDragCancel: () => {
      handlePressurePlateDragCancel();
    }
  });
  pressurePlateDragModeRegistered = true;
  try {
    pressurePlateDragSelection = (await OBR.player.getSelection()) || [];
  } catch {
    pressurePlateDragSelection = [];
  }
  try {
    OBR.player.onChange((player) => {
      const selection = (player as { selection?: string[] } | undefined)?.selection;
      if (Array.isArray(selection)) pressurePlateDragSelection = selection;
    });
  } catch { /* opcional */ }
  try {
    OBR.tool.onToolChange((toolId) => {
      if (toolId !== SELECT_TOOL_ID) {
        const state = pressurePlateDragState;
        if (state) void cancelPressurePlateDrag(state);
        cleanupPressurePlateMarquee(true);
        return;
      }
      if (pressurePlateDragWanted) void activatePressurePlateDragMode();
      else if (pressurePlateDragPrevMode) void restorePressurePlateDragMode();
    });
  } catch { /* opcional */ }
  try {
    OBR.tool.onToolModeChange((modeId) => {
      pressurePlateDragModeActive = modeId === PRESSURE_PLATE_DRAG_MODE_ID;
      if (modeId !== PRESSURE_PLATE_DRAG_MODE_ID) {
        const state = pressurePlateDragState;
        if (state) void cancelPressurePlateDrag(state);
      }
    });
  } catch { /* opcional */ }
  syncPressurePlateDragModeAvailability();
}

function syncPressurePlateDragModeAvailability(): void {
  if (!canUsePressurePlateDragMode()) return;
  if (!pressurePlateDragModeRegistered) {
    if (pressurePlateDragHasActivePlate()) initPressurePlateDragMode();
    return;
  }
  const wanted = pressurePlateDragHasActivePlate();
  const changed = wanted !== pressurePlateDragWanted;
  pressurePlateDragWanted = wanted;
  if (wanted) {
    if (changed) void activatePressurePlateDragMode();
  } else if (changed) {
    void restorePressurePlateDragMode();
  }
}

async function activatePressurePlateDragMode(): Promise<void> {
  if (!canUsePressurePlateDragMode() || !pressurePlateDragModeRegistered || !pressurePlateDragWanted || pressurePlateDragActivating) return;
  pressurePlateDragActivating = true;
  try {
    const activeTool = await OBR.tool.getActiveTool();
    if (activeTool !== SELECT_TOOL_ID) return;
    let currentMode: string | undefined;
    try { currentMode = await OBR.tool.getActiveToolMode(); } catch { currentMode = undefined; }
    if (currentMode === PRESSURE_PLATE_DRAG_MODE_ID) {
      pressurePlateDragModeActive = true;
      return;
    }
    if (currentMode) pressurePlateDragPrevMode = currentMode;
    await OBR.tool.activateMode(SELECT_TOOL_ID, PRESSURE_PLATE_DRAG_MODE_ID);
    pressurePlateDragModeActive = true;
  } catch (error) {
    console.warn("[Cicatrizes] Não foi possível ativar o modo de arraste das placas:", error);
  } finally {
    pressurePlateDragActivating = false;
  }
}

async function restorePressurePlateDragMode(): Promise<void> {
  const state = pressurePlateDragState;
  if (state) await cancelPressurePlateDrag(state);
  cleanupPressurePlateMarquee(true);
  const previous = pressurePlateDragPrevMode;
  if (previous === PRESSURE_PLATE_DRAG_MODE_ID) {
    pressurePlateDragPrevMode = null;
    return;
  }
  try {
    const activeTool = await OBR.tool.getActiveTool();
    // Se o Mestre trocou de ferramenta, mantém o modo anterior guardado para
    // restaurá-lo quando ele voltar para a ferramenta Selecionar.
    if (activeTool !== SELECT_TOOL_ID) return;
    let current: string | undefined;
    try { current = await OBR.tool.getActiveToolMode(); } catch { current = undefined; }
    if (current && current !== PRESSURE_PLATE_DRAG_MODE_ID) {
      pressurePlateDragPrevMode = null;
      return;
    }
    const candidates: string[] = [];
    if (previous) candidates.push(previous);
    for (const candidate of PRESSURE_PLATE_RESTORE_MODE_CANDIDATES) {
      if (!candidates.includes(candidate)) candidates.push(candidate);
    }
    for (const candidate of candidates) {
      try {
        await OBR.tool.activateMode(SELECT_TOOL_ID, candidate);
        pressurePlateDragPrevMode = null;
        return;
      } catch { /* tenta o próximo modo conhecido */ }
    }
  } catch { /* mantém o modo atual */ }
}

function pressurePlateDragTokenAllowed(item: Item): boolean {
  if (!item || item.layer !== "CHARACTER" || item.type !== "IMAGE") return false;
  if (item.locked === true) return false;
  const conditions = normalizeAppliedConditions(item.metadata?.[TOKEN_CONDITIONS_KEY]);
  if (conditions.some(condition => conditionImmobilizes(condition))) return false;
  if (combatTurnState.active) {
    const activeIds = currentGroupIds(combatTurnState);
    if (!activeIds.includes(item.id)) return false;
    const rawSheet = item.metadata?.[TOKEN_META_KEY] as Partial<CicatrizesCharacter> | undefined;
    const grants = Array.isArray(item.metadata?.[EDIT_ACCESS_KEY])
      ? item.metadata?.[EDIT_ACCESS_KEY] as string[]
      : [];
    const accessible = Boolean(rawSheet && canAccessCharacterSheet(rawSheet as CicatrizesCharacter, item.createdUserId, grants));
    const permission = canMoveTokenDuringCombat({
      state: combatTurnState,
      token: {
        id: item.id,
        isNpc: rawSheet?.characterType === "NPC",
        accessible,
        immobilized: false
      },
      player: { id: playerId, role: playerRole }
    });
    if (!permission.allowed) return false;
  }
  return true;
}

async function getPressurePlateGridSnap(item: Item): Promise<PressurePlateGridSnap> {
  try {
    const [dpi, measurement, gridType] = await Promise.all([
      OBR.scene.grid.getDpi(),
      OBR.scene.grid.getMeasurement(),
      OBR.scene.grid.getType()
    ]);
    const sensitivity = measurement === "EUCLIDEAN" ? 0 : 1;
    let toCorners = false;
    let toCenter = true;
    if (gridType === "SQUARE" && item.type === "IMAGE") {
      const raw = item as unknown as {
        width?: number; height?: number; scale?: { x?: number; y?: number };
        image?: { width?: number; height?: number; dpi?: number };
      };
      const imageWidth = Number(raw.image?.width) || Number(raw.width) || 0;
      const imageHeight = Number(raw.image?.height) || Number(raw.height) || 0;
      const scaleX = Math.abs(Number(raw.scale?.x) || 1) || 1;
      const scaleY = Math.abs(Number(raw.scale?.y) || 1) || 1;
      const itemDpi = Number(raw.image?.dpi) || Number(dpi) || 100;
      if (imageWidth > 0 && imageHeight > 0 && itemDpi > 0) {
        const units = Math.max(imageWidth * scaleX, imageHeight * scaleY) / itemDpi;
        const odd = (Math.round(units) & 1) === 1;
        toCenter = odd;
        toCorners = !odd;
      }
    }
    return { sensitivity, toCorners, toCenter };
  } catch {
    return { sensitivity: 1, toCorners: false, toCenter: true };
  }
}

function pressurePlateFirstContactT(
  shape: PlateShapeLike,
  pose: PlateTokenLike,
  from: { x: number; y: number },
  to: { x: number; y: number }
): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= 0.01) return 1;
  const poseAt = (t: number): PlateTokenLike => ({
    ...pose,
    position: { x: from.x + dx * t, y: from.y + dy * t }
  });
  if (tokenTouchesPressurePlate(shape, poseAt(0))) return 0;
  const steps = Math.max(16, Math.min(400, Math.ceil(distance / 3)));
  let lastFalse = 0;
  let firstTrue = -1;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (tokenTouchesPressurePlate(shape, poseAt(t))) {
      firstTrue = t;
      break;
    }
    lastFalse = t;
  }
  if (firstTrue < 0) return 1;
  let lo = lastFalse;
  let hi = firstTrue;
  for (let i = 0; i < 10; i++) {
    const mid = (lo + hi) / 2;
    if (tokenTouchesPressurePlate(shape, poseAt(mid))) hi = mid;
    else lo = mid;
  }
  return hi;
}

function pressurePlateDragPositionsAt(
  state: PressurePlateDragState,
  entries: PressurePlateDragEntry[],
  positions: Map<string, { x: number; y: number }>,
  t: number
): Map<string, { x: number; y: number }> {
  const result = new Map<string, { x: number; y: number }>();
  for (const entry of entries) {
    const to = positions.get(entry.id);
    if (!to) continue;
    result.set(entry.id, {
      x: entry.current.x + (to.x - entry.current.x) * t,
      y: entry.current.y + (to.y - entry.current.y) * t
    });
  }
  return result;
}

function pressurePlateDragApplyInteractionPositions(
  state: PressurePlateDragState,
  positions: Map<string, { x: number; y: number }>
): void {
  if (!state.interaction) return;
  try {
    state.interaction.update((draft: any) => {
      if (Array.isArray(draft)) {
        for (const item of draft) {
          const pos = positions.get(item?.id);
          if (pos) item.position = { x: pos.x, y: pos.y };
        }
        return;
      }
      const pos = positions.get(draft?.id);
      if (pos) draft.position = { x: pos.x, y: pos.y };
    });
  } catch (error) {
    console.warn("[Cicatrizes] Falha ao atualizar a visualização do arraste:", error);
  }
}

async function stopPressurePlateDragInteraction(
  state: PressurePlateDragState,
  positions: Map<string, { x: number; y: number }>
): Promise<void> {
  const interaction = state.interaction;
  state.interaction = null;
  if (interaction) {
    try { interaction.stop(); } catch { /* interação já encerrada */ }
  }
  const ids = [...positions.keys()];
  if (!ids.length) return;
  try {
    await OBR.scene.items.updateItems(ids, drafts => {
      for (const draft of drafts) {
        const pos = positions.get(draft.id);
        if (pos) draft.position = { x: pos.x, y: pos.y };
      }
    });
  } catch { /* posição final já foi confirmada pela interação */ }
}

function seedPressurePlateDragLocalStates(state: PressurePlateDragState): void {
  state.localOverlap.clear();
  for (const plate of state.plates) {
    for (const id of state.order) {
      const entry = state.entries.get(id);
      if (!entry) continue;
      const key = plateKey(plate.id, id);
      const startPose = { ...entry.pose, position: { ...entry.start } };
      const nowOn = tokenTouchesPressurePlate(plate.shape, startPose);
      const existing = plateOverlapState.get(key);
      state.localOverlap.set(key, {
        overlapped: nowOn,
        triggered: Boolean(existing?.triggered && nowOn)
      });
    }
  }
}

function pressurePlateDragFindTrigger(
  state: PressurePlateDragState,
  positions: Map<string, { x: number; y: number }>
): { plateId: string; tokenId: string; config: PressurePlateConfig; t: number } | null {
  for (const plate of state.plates) {
    const config = pressurePlateConfigs.get(plate.id);
    if (!config || !config.active) continue;
    for (const id of state.order) {
      const entry = state.entries.get(id);
      if (!entry) continue;
      const to = positions.get(id);
      if (!to) continue;
      const from = entry.current;
      const moved = Math.abs(to.x - from.x) > 0.01 || Math.abs(to.y - from.y) > 0.01;
      if (!moved) continue;
      const key = plateKey(plate.id, id);
      const currentState = state.localOverlap.get(key) || {
        overlapped: tokenTouchesPressurePlate(plate.shape, { ...entry.pose, position: from }),
        triggered: false
      };
      const poseTo: PlateTokenLike = { ...entry.pose, position: to };
      const nowOn = tokenTouchesPressurePlate(plate.shape, poseTo);
      const touching = tokenTouchesPressurePlate(plate.shape, poseTo, from);
      const allowedTurn = !combatTurnState.active || currentGroupIds(combatTurnState).includes(id);
      if (config.active && moved && touching && !currentState.overlapped && !currentState.triggered && allowedTurn) {
        return {
          plateId: plate.id,
          tokenId: id,
          config,
          t: pressurePlateFirstContactT(plate.shape, entry.pose, from, to)
        };
      }
      void nowOn;
    }
  }
  return null;
}

function pressurePlateDragUpdateLocalStates(
  state: PressurePlateDragState,
  positions: Map<string, { x: number; y: number }>
): void {
  for (const plate of state.plates) {
    for (const id of state.order) {
      const entry = state.entries.get(id);
      if (!entry) continue;
      const to = positions.get(id);
      if (!to) continue;
      const from = entry.current;
      const key = plateKey(plate.id, id);
      const existing = state.localOverlap.get(key) || {
        overlapped: tokenTouchesPressurePlate(plate.shape, { ...entry.pose, position: from }),
        triggered: false
      };
      const poseTo: PlateTokenLike = { ...entry.pose, position: to };
      const nowOn = tokenTouchesPressurePlate(plate.shape, poseTo);
      const touching = tokenTouchesPressurePlate(plate.shape, poseTo, from);
      const next: PlateOverlapState = { overlapped: nowOn, triggered: existing.triggered };
      if (!nowOn && !touching) next.triggered = false;
      state.localOverlap.set(key, next);
    }
  }
}

async function triggerAndStopPressurePlateDrag(
  state: PressurePlateDragState,
  trigger: { plateId: string; tokenId: string; config: PressurePlateConfig; t: number },
  candidatePositions: Map<string, { x: number; y: number }>
): Promise<void> {
  if (state.stopped) return;
  state.stopped = true;
  if (pressurePlateDragState === state) pressurePlateDragState = null;
  const entries = state.order.map(id => state.entries.get(id)).filter((entry): entry is PressurePlateDragEntry => Boolean(entry));
  const finalPositions = pressurePlateDragPositionsAt(state, entries, candidatePositions, Math.max(0, Math.min(1, trigger.t)));
  // A condição imobilizadora é aplicada logo após o commit; registramos antes
  // a posição final como conhecida para que a verificação de movimento não
  // interprete o próprio ponto de contato como um deslocamento indevido.
  for (const [id, pos] of finalPositions) lastKnownTokenPositions.set(id, { ...pos });
  // Marca a placa antes de confirmar a posição para que o onChange do commit
  // não dispare o mesmo efeito duas vezes.
  plateOverlapState.set(plateKey(trigger.plateId, trigger.tokenId), { overlapped: true, triggered: true });
  pressurePlateDragApplyInteractionPositions(state, finalPositions);
  await stopPressurePlateDragInteraction(state, finalPositions);
  const result = await triggerPressurePlateEffect(trigger.plateId, trigger.tokenId, trigger.config);
  await applyPressurePlateTriggerResult(trigger.plateId, trigger.config, result);
  try { await syncCombatTurnLocks(); } catch { /* trava já sincronizada pelo efeito */ }
}

async function applyPressurePlateDragPointer(
  state: PressurePlateDragState,
  pointer: { x: number; y: number }
): Promise<"ok" | "triggered" | "stopped"> {
  if (state.stopped) return "stopped";
  const delta = {
    x: pointer.x - state.pointerStart.x,
    y: pointer.y - state.pointerStart.y
  };
  const positions = new Map<string, { x: number; y: number }>();
  for (const entry of state.entries.values()) {
    const raw = { x: entry.start.x + delta.x, y: entry.start.y + delta.y };
    let snapped = raw;
    try {
      const result = await OBR.scene.grid.snapPosition(raw, entry.snap.sensitivity, entry.snap.toCorners, entry.snap.toCenter);
      if (result && Number.isFinite(result.x) && Number.isFinite(result.y)) snapped = { x: result.x, y: result.y };
    } catch { /* usa posição sem encaixe */ }
    positions.set(entry.id, { x: snapped.x, y: snapped.y });
  }
  if (state.stopped) return "stopped";
  const trigger = pressurePlateDragFindTrigger(state, positions);
  if (trigger) {
    await triggerAndStopPressurePlateDrag(state, trigger, positions);
    return "triggered";
  }
  pressurePlateDragUpdateLocalStates(state, positions);
  pressurePlateDragApplyInteractionPositions(state, positions);
  for (const entry of state.entries.values()) {
    const pos = positions.get(entry.id);
    if (pos) entry.current = { x: pos.x, y: pos.y };
  }
  return "ok";
}

async function finishPressurePlateDrag(state: PressurePlateDragState): Promise<void> {
  if (state.stopped) return;
  state.stopped = true;
  if (pressurePlateDragState === state) pressurePlateDragState = null;
  const finalPositions = new Map<string, { x: number; y: number }>();
  for (const entry of state.entries.values()) finalPositions.set(entry.id, { ...entry.current });
  await stopPressurePlateDragInteraction(state, finalPositions);
}

async function cancelPressurePlateDrag(state: PressurePlateDragState): Promise<void> {
  if (!state || state.stopped) return;
  state.stopped = true;
  if (pressurePlateDragState === state) pressurePlateDragState = null;
  const startPositions = new Map<string, { x: number; y: number }>();
  for (const entry of state.entries.values()) startPositions.set(entry.id, { ...entry.start });
  if (state.interaction) {
    pressurePlateDragApplyInteractionPositions(state, startPositions);
    await stopPressurePlateDragInteraction(state, startPositions);
  }
}

function schedulePressurePlateDragTick(state: PressurePlateDragState): void {
  if (state.stopped || !state.ready) return;
  if (state.tickRunning) {
    state.tickDirty = true;
    return;
  }
  void runPressurePlateDragTicks(state);
}

async function runPressurePlateDragTicks(state: PressurePlateDragState): Promise<void> {
  if (state.tickRunning || state.stopped) return;
  state.tickRunning = true;
  try {
    while (!state.stopped) {
      state.tickDirty = false;
      const pointer = { ...state.pointer };
      const outcome = await applyPressurePlateDragPointer(state, pointer);
      if (outcome !== "ok") return;
      if (state.endRequested) {
        if (state.tickDirty) continue;
        await finishPressurePlateDrag(state);
        return;
      }
      if (!state.tickDirty) return;
    }
  } catch (error) {
    console.warn("[Cicatrizes] Falha no arraste seguro das placas de pressão:", error);
    if (!state.stopped) {
      state.stopped = true;
      if (pressurePlateDragState === state) pressurePlateDragState = null;
      const interaction = state.interaction;
      state.interaction = null;
      if (interaction) { try { interaction.stop(); } catch { /* ignora */ } }
    }
  } finally {
    state.tickRunning = false;
  }
}

async function preparePressurePlateDrag(
  state: PressurePlateDragState,
  target: Item,
  ids: string[]
): Promise<void> {
  try {
    let items: Item[] = [];
    if (ids.length > 1) {
      try { items = await OBR.scene.items.getItems(ids); } catch { items = []; }
    } else {
      items = [target];
    }
    const entries = new Map<string, PressurePlateDragEntry>();
    const ordered: string[] = [];
    for (const id of ids) {
      const item = items.find(entry => entry.id === id) || (id === target.id ? target : null);
      if (!item || !pressurePlateDragTokenAllowed(item)) continue;
      const pose = plateTokenPose(item);
      const start = { x: Number(pose.position?.x) || 0, y: Number(pose.position?.y) || 0 };
      const snap = await getPressurePlateGridSnap(item);
      entries.set(id, {
        id,
        item,
        pose,
        start: { ...start },
        current: { ...start },
        snap
      });
      ordered.push(id);
    }
    if (state.stopped) {
      if (pressurePlateDragState === state) pressurePlateDragState = null;
      return;
    }
    if (!entries.size) {
      state.stopped = true;
      if (pressurePlateDragState === state) pressurePlateDragState = null;
      return;
    }
    state.entries = entries;
    state.order = ordered;
    state.plates = pressurePlateShapes.map(shape => ({ id: shape.id, shape: plateShapeSnapshot(shape) }));
    seedPressurePlateDragLocalStates(state);
    const baseItems = ordered.map(id => entries.get(id)!.item);
    const manager = await OBR.interaction.startItemInteraction(baseItems);
    if (state.stopped) {
      try { manager[1](); } catch { /* ignora */ }
      if (pressurePlateDragState === state) pressurePlateDragState = null;
      return;
    }
    state.interaction = { update: manager[0], stop: manager[1] };
    state.ready = true;
    schedulePressurePlateDragTick(state);
  } catch (error) {
    console.warn("[Cicatrizes] Não foi possível iniciar o arraste seguro do token:", error);
    state.stopped = true;
    if (pressurePlateDragState === state) pressurePlateDragState = null;
    const interaction = state.interaction;
    state.interaction = null;
    if (interaction) { try { interaction.stop(); } catch { /* ignora */ } }
  }
}

function isPressurePlateMovableImage(item: Item | undefined): boolean {
  return Boolean(item && item.type === "IMAGE" && PRESSURE_PLATE_MOVABLE_LAYERS.has(item.layer));
}

function cleanupPressurePlateMarquee(deleteRect: boolean): void {
  const marquee = pressurePlateMarqueeState;
  pressurePlateMarqueeState = null;
  if (!marquee || !deleteRect || !marquee.rectId) return;
  const rectId = marquee.rectId;
  try {
    const local = (OBR.scene as unknown as { local?: { deleteItems?: (ids: string[]) => Promise<void> } }).local;
    void local?.deleteItems?.([rectId])?.catch?.(() => {});
  } catch { /* seleção visual indisponível */ }
}

function updatePressurePlateMarquee(pointer: { x: number; y: number }): void {
  const marquee = pressurePlateMarqueeState;
  if (!marquee) return;
  const start = marquee.pointerStart;
  const dx = pointer.x - start.x;
  const dy = pointer.y - start.y;
  if (!marquee.rectId && dx * dx + dy * dy < PRESSURE_PLATE_MARQUEE_THRESHOLD_SQ) return;
  const x0 = Math.min(start.x, pointer.x);
  const y0 = Math.min(start.y, pointer.y);
  const width = Math.abs(dx);
  const height = Math.abs(dy);
  try {
    const local = (OBR.scene as unknown as {
      local?: {
        addItems?: (items: Item[]) => Promise<void>;
        updateItems?: (ids: string[], updater: (drafts: any[]) => void) => Promise<void>;
      };
    }).local;
    if (!local) return;
    if (!marquee.rectId) {
      const rect = buildShape()
        .name("Seleção (Cicatrizes)")
        .shapeType("RECTANGLE")
        .position({ x: x0, y: y0 })
        .width(width)
        .height(height)
        .strokeColor("#4dabf7")
        .strokeOpacity(0.95)
        .strokeWidth(2)
        .fillColor("#4dabf7")
        .fillOpacity(0.12)
        .layer("CONTROL")
        .locked(true)
        .disableHit(true)
        .visible(true)
        .build();
      marquee.rectId = rect.id;
      void local.addItems?.([rect])?.catch?.(() => {});
    } else {
      const rectId = marquee.rectId;
      void local.updateItems?.([rectId], drafts => {
        const draft = drafts[0] as any;
        if (!draft) return;
        draft.position = { x: x0, y: y0 };
        draft.width = width;
        draft.height = height;
      })?.catch?.(() => {});
    }
  } catch { /* seleção visual indisponível */ }
}

async function finishPressurePlateMarquee(event: ToolEvent): Promise<void> {
  const marquee = pressurePlateMarqueeState;
  if (!marquee) return;
  const pointer = event?.pointerPosition || marquee.pointerStart;
  const start = marquee.pointerStart;
  const x0 = Math.min(start.x, pointer.x);
  const y0 = Math.min(start.y, pointer.y);
  const x1 = Math.max(start.x, pointer.x);
  const y1 = Math.max(start.y, pointer.y);
  cleanupPressurePlateMarquee(true);
  if (x1 - x0 < 2 && y1 - y0 < 2) return;
  try {
    const items = await OBR.scene.items.getItems();
    const inside: string[] = [];
    for (const item of items) {
      if (!isPressurePlateMovableImage(item) || item.locked === true) continue;
      const position = item.position;
      if (position && position.x >= x0 && position.x <= x1 && position.y >= y0 && position.y <= y1) inside.push(item.id);
    }
    if (inside.length) {
      await OBR.player.select(inside, true);
      pressurePlateDragSelection = inside;
    } else {
      await OBR.player.deselect();
      pressurePlateDragSelection = [];
    }
  } catch { /* mantém a seleção atual */ }
}

function handlePressurePlateDragStart(event: ToolEvent): void {
  if (pressurePlateDragState) {
    const previous = pressurePlateDragState;
    pressurePlateDragState = null;
    previous.stopped = true;
    if (previous.interaction) {
      try { previous.interaction.stop(); } catch { /* ignora */ }
      previous.interaction = null;
    }
  }
  if (event.transformer) return;
  const pointer = event.pointerPosition || { x: 0, y: 0 };
  const pointerStart = { x: Number(pointer.x) || 0, y: Number(pointer.y) || 0 };
  cleanupPressurePlateMarquee(true);
  const target = event.target;
  if (!target) {
    // Arraste começando no vazio: mantém a seleção em área da ferramenta
    // Selecionar, já que o modo personalizado assume os arrastes nesse caso.
    pressurePlateMarqueeState = { pointerStart, rectId: null };
    return;
  }
  if (target.layer !== "CHARACTER" || target.type !== "IMAGE") return;
  if (!pressurePlateDragTokenAllowed(target)) {
    void syncCombatTurnLocks();
    return;
  }
  const ids: string[] = [];
  if (pressurePlateDragSelection.includes(target.id)) {
    for (const id of pressurePlateDragSelection) {
      if (id && !ids.includes(id)) ids.push(id);
    }
  }
  if (!ids.includes(target.id)) ids.push(target.id);
  const state: PressurePlateDragState = {
    pointerStart,
    pointer: { ...pointerStart },
    entries: new Map(),
    order: ids.slice(),
    interaction: null,
    ready: false,
    stopped: false,
    endRequested: false,
    tickRunning: false,
    tickDirty: false,
    localOverlap: new Map(),
    plates: []
  };
  pressurePlateDragState = state;
  void preparePressurePlateDrag(state, target, ids);
}

function handlePressurePlateDragMove(event: ToolEvent): void {
  const pointer = event.pointerPosition || { x: 0, y: 0 };
  const point = { x: Number(pointer.x) || 0, y: Number(pointer.y) || 0 };
  if (pressurePlateMarqueeState) {
    updatePressurePlateMarquee(point);
    return;
  }
  const state = pressurePlateDragState;
  if (!state || state.stopped) return;
  state.pointer = point;
  if (state.ready) schedulePressurePlateDragTick(state);
}

function handlePressurePlateDragEnd(event: ToolEvent): void {
  if (pressurePlateMarqueeState) {
    void finishPressurePlateMarquee(event);
    return;
  }
  const state = pressurePlateDragState;
  if (!state || state.stopped) return;
  const pointer = event?.pointerPosition;
  if (pointer) state.pointer = { x: Number(pointer.x) || 0, y: Number(pointer.y) || 0 };
  state.endRequested = true;
  if (state.ready) schedulePressurePlateDragTick(state);
}

function handlePressurePlateDragCancel(): void {
  const state = pressurePlateDragState;
  if (state) void cancelPressurePlateDrag(state);
  cleanupPressurePlateMarquee(true);
}

async function persistPressurePlateConfig(plateId: string, config: PressurePlateConfig | null): Promise<void> {
  if (!plateId) return;
  if (config) pressurePlateConfigs.set(plateId, config);
  else pressurePlateConfigs.delete(plateId);
  const localShape = pressurePlateShapes.find(shape => shape.id === plateId);
  if (localShape) {
    if (config) localShape.metadata[PRESSURE_PLATE_META_KEY] = JSON.parse(JSON.stringify(config));
    else delete localShape.metadata[PRESSURE_PLATE_META_KEY];
  }
  syncPressurePlateDragModeAvailability();
  if (!obrReady) return;
  await OBR.scene.items.updateItems([plateId], drafts => {
    for (const draft of drafts) {
      if (config) draft.metadata[PRESSURE_PLATE_META_KEY] = JSON.parse(JSON.stringify(config));
      else delete draft.metadata[PRESSURE_PLATE_META_KEY];
    }
  });
  syncPressurePlateDragModeAvailability();
}

function announcePressurePlate(title: string, message: string): void {
  showSimpleToast(title, message);
  if (!obrReady) return;
  try {
    void OBR.broadcast.sendMessage(PLATE_EVENT_CHANNEL, {
      senderId: EXTENSION_INSTANCE_ID,
      title,
      message
    }).catch(() => {});
  } catch { /* broadcast opcional */ }
}

type PressurePlateRoll = {
  label: string;
  formula: string;
  rolls: number[];
  total: number;
  characterName?: string;
  playerName?: string;
  outcome?: RollLogEntry["outcome"];
};

type PressurePlateTriggerResult = {
  ok: boolean;
  message: string;
  rollEntry?: PressurePlateRoll;
};

async function triggerPressurePlateEffect(plateId: string, tokenId: string, config: PressurePlateConfig): Promise<PressurePlateTriggerResult> {
  if (!obrReady) return { ok: false, message: "A cena não está pronta." };
  if (config.effect === "show" || config.effect === "hide" || config.effect === "toggle") {
    if (!config.targetItemIds.length) return { ok: false, message: "Nenhum alvo configurado para mostrar/esconder." };
    let targetItems: Item[] = [];
    try { targetItems = await OBR.scene.items.getItems(config.targetItemIds); } catch { targetItems = []; }
    if (!targetItems.length) return { ok: false, message: "Os alvos configurados não estão mais na cena." };
    const labels = targetItems.map(plateItemLabel).join(", ");
    await OBR.scene.items.updateItems(targetItems.map(item => item.id), drafts => {
      for (const draft of drafts) {
        if (config.effect === "show") draft.visible = true;
        else if (config.effect === "hide") draft.visible = false;
        else draft.visible = draft.visible === false;
      }
    });
    const verb = config.effect === "show" ? "revelado(s)" : config.effect === "hide" ? "ocultado(s)" : "alternado(s)";
    return { ok: true, message: `Alvo(s) ${verb}: ${labels}.` };
  }

  let tokenItem: Item | undefined;
  try { const found = await OBR.scene.items.getItems([tokenId]); tokenItem = found[0]; } catch { tokenItem = undefined; }
  if (!tokenItem) return { ok: false, message: "O token que acionou a placa não está mais na cena." };
  const rawSheet = tokenItem.metadata[TOKEN_META_KEY] as Partial<CicatrizesCharacter> | undefined;
  const tokenName = (rawSheet && rawSheet.name) || getTokenText(tokenItem) || tokenItem.name || "Token";

  if (config.effect === "none") {
    return { ok: true, message: `${tokenName} acionou a placa.` };
  }

  if (config.effect === "damage") {
    if (!rawSheet) return { ok: false, message: `${tokenName} não possui ficha para receber dano.` };
    const rolled = rollWeaponDamage(config.damageFormula, character) || (() => {
      const simple = parseAndRollDice(config.damageFormula);
      return simple ? { total: simple.total, rolls: simple.rolls, formula: simple.clean } : null;
    })();
    if (!rolled) return { ok: false, message: `Fórmula de dano inválida: ${config.damageFormula}.` };
    const sheet = hydrateCharacter(rawSheet);
    const rd = config.ignoreRD ? 0 : Math.max(0, calculateDerivedStats(sheet).rdTotal || 0);
    const applied = Math.max(0, rolled.total - rd);
    const scar = evaluateAndMarkScarTrigger(tokenItem, sheet, applied);
    sheet.hpCurrent -= applied;
    try {
      await OBR.scene.items.updateItems([tokenId], drafts => {
        for (const draft of drafts) {
          draft.metadata[TOKEN_META_KEY] = JSON.parse(JSON.stringify(sheet));
          if (tokenItem?.metadata[TOKEN_SCAR_STATE_KEY]) draft.metadata[TOKEN_SCAR_STATE_KEY] = tokenItem.metadata[TOKEN_SCAR_STATE_KEY];
        }
      });
      await syncAllHpBars();
      await refreshSceneTokens();
      broadcastHpBarRefresh();
      await syncAutomaticLifeConditions(tokenId);
    } catch (error) {
      console.warn("[Cicatrizes] Falha ao aplicar dano da placa de pressão:", error);
      return { ok: false, message: "Não foi possível aplicar o dano da placa." };
    }
    if (scar) void notifyScarTrigger(tokenName, sheet.player || "Jogador", applied, scar.hpMax, scar.reason);
    const scarNote = scar ? " ⚠ CICATRIZ" : "";
    return {
      ok: true,
      message: `${tokenName} sofreu ${applied} de dano (${rolled.formula} = ${rolled.total}${rd ? `, RD ${rd}` : ""})${scar ? " — gatilho de cicatriz!" : ""}.`,
      rollEntry: {
        label: `Placa de pressão: ${config.name}`,
        formula: `${rolled.formula} = ${rolled.total}${rd ? ` | RD ${rd}` : ""} | ${tokenName}: ${applied} dano${scarNote}`,
        rolls: rolled.rolls,
        total: rolled.total,
        characterName: tokenName,
        playerName: sheet.player || "Jogador"
      }
    };
  }

  if (config.effect === "restrain") {
    const definition = OFFICIAL_CONDITIONS.find(condition => condition.id === config.restrainCondition)
      || OFFICIAL_CONDITIONS.find(condition => condition.id === "agarrado");
    if (!definition) return { ok: false, message: "Condição de imobilização não encontrada." };
    const current = Array.isArray(tokenItem.metadata[TOKEN_CONDITIONS_KEY])
      ? tokenItem.metadata[TOKEN_CONDITIONS_KEY] as CombatCondition[]
      : [];
    const condition: CombatCondition = {
      id: `cond_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      definitionId: definition.id,
      name: definition.name,
      emoji: definition.emoji,
      level: 1,
      remainingTurns: config.restrainTurns > 0 ? config.restrainTurns : null,
      createdAt: Date.now()
    };
    const conditions = consolidateConditions([...current, condition]);
    try {
      await OBR.scene.items.updateItems([tokenId], drafts => {
        for (const draft of drafts) draft.metadata[TOKEN_CONDITIONS_KEY] = JSON.parse(JSON.stringify(conditions));
      });
      await refreshSceneTokens();
      const updated = await OBR.scene.items.getItems([tokenId]);
      await syncConditionLabels(updated);
      await syncCombatTurnLocks();
    } catch (error) {
      console.warn("[Cicatrizes] Falha ao prender token pela placa de pressão:", error);
      return { ok: false, message: "Não foi possível aplicar a condição de imobilização." };
    }
    const durationText = config.restrainTurns > 0 ? ` por ${config.restrainTurns} turno(s)` : " (duração manual)";
    return { ok: true, message: `${tokenName} ficou ${String(definition.name).toLowerCase()}${durationText}.` };
  }

  return { ok: false, message: "Efeito de placa inválido." };
}

function pressurePlateShapeLabel(shape: Item): string {
  const text = getTokenText(shape);
  if (text) return text;
  const rawName = String(shape.name || "").trim();
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawName);
  if (rawName && !isUuid) return rawName;
  const shapeType = String((shape as unknown as { shapeType?: string }).shapeType || shape.type || "forma").toLowerCase();
  return `${shapeType} ${shape.id.slice(0, 6)}`;
}

function plateItemLabel(item: Item): string {
  const sheet = item.metadata[TOKEN_META_KEY] as Partial<CicatrizesCharacter> | undefined;
  const text = getTokenText(item);
  const rawName = String(item.name || "").trim();
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawName);
  const friendly = text || (sheet && sheet.name) || (!isUuid ? rawName : "");
  const kind = item.layer === "CHARACTER" ? "Token" : item.layer === "PROP" ? "Prop" : item.layer === "DRAWING" ? "Forma" : "Item";
  const hidden = item.visible === false ? " — oculto" : "";
  return `${friendly ? `${friendly} (${kind})` : `${kind} ${item.id.slice(0, 6)}`}${hidden}`;
}

function plateTargetOptions(shapeId: string, selectedIds: string[]): string {
  const selected = new Set(selectedIds);
  const items = pressurePlateTargets
    .filter(item => item.id !== shapeId)
    .slice()
    .sort((a, b) => {
      const order = (layer?: string) => layer === "CHARACTER" ? 0 : layer === "PROP" ? 1 : layer === "DRAWING" ? 2 : 3;
      return order(a.layer) - order(b.layer) || plateItemLabel(a).localeCompare(plateItemLabel(b), "pt-BR");
    });
  return items.map(item => `<option value="${escapeHtml(item.id)}" ${selected.has(item.id) ? "selected" : ""}>${escapeHtml(plateItemLabel(item))}</option>`).join("");
}

function renderPressurePlateSection(): string {
  const rows = pressurePlateShapes.map(shape => {
    const shapeLabel = pressurePlateShapeLabel(shape);
    const config = pressurePlateConfigs.get(shape.id);
    if (!config) {
      return `<div class="pressure-plate-row is-unconfigured" data-plate-row="${escapeHtml(shape.id)}">
        <div class="pressure-plate-head">
          <strong>${escapeHtml(shapeLabel)}</strong>
          <span class="pressure-plate-tag">Sem placa</span>
        </div>
        <p class="section-sub">Transforme esta forma desenhada em uma placa de pressão.</p>
        <div class="pressure-plate-actions">
          <button type="button" class="btn btn-amber" data-plate-create="${escapeHtml(shape.id)}">Criar placa</button>
        </div>
      </div>`;
    }
    const effectOptions = PRESSURE_PLATE_EFFECTS.map(effect =>
      `<option value="${effect}" ${config.effect === effect ? "selected" : ""}>${escapeHtml(pressurePlateEffectLabel(effect))}</option>`
    ).join("");
    const conditionOptions = PRESSURE_PLATE_CONDITIONS.map(conditionId => {
      const label = conditionId === "restrito" ? "Restrito (TM 0)" : "Agarrado (TM 0)";
      return `<option value="${conditionId}" ${config.restrainCondition === conditionId ? "selected" : ""}>${label}</option>`;
    }).join("");
    const extraFields: string[] = [];
    if (config.effect === "damage") {
      extraFields.push(`<label class="field-group"><span>FÓRMULA DE DANO</span><input type="text" maxlength="120" value="${escapeHtml(config.damageFormula)}" data-plate-field="damageFormula" data-plate-id="${escapeHtml(shape.id)}" placeholder="Ex.: 1d6, 2d6+2"/></label>`);
      extraFields.push(`<label class="hp-bar-setting pressure-plate-check"><input type="checkbox" ${config.ignoreRD ? "checked" : ""} data-plate-field="ignoreRD" data-plate-id="${escapeHtml(shape.id)}"/><span><strong>Ignorar RD</strong><small>O dano atravessa a redução de dano</small></span></label>`);
    } else if (config.effect === "restrain") {
      extraFields.push(`<label class="field-group"><span>CONDIÇÃO</span><select data-plate-field="restrainCondition" data-plate-id="${escapeHtml(shape.id)}">${conditionOptions}</select></label>`);
      extraFields.push(`<label class="field-group"><span>TURNOS (0 = MANUAL)</span><input type="number" min="0" max="99" value="${config.restrainTurns}" data-plate-field="restrainTurns" data-plate-id="${escapeHtml(shape.id)}"/></label>`);
    } else if (config.effect === "show" || config.effect === "hide" || config.effect === "toggle") {
      const options = plateTargetOptions(shape.id, config.targetItemIds);
      extraFields.push(`<label class="field-group pressure-plate-targets"><span>ALVOS (CTRL/⌘ PARA MARCAR VÁRIOS)</span><select multiple size="4" data-plate-field="targets" data-plate-id="${escapeHtml(shape.id)}">${options || '<option value="" disabled>Nenhum item disponível na cena</option>'}</select></label>`);
    }
    const lastTrigger = config.lastTriggeredAt ? new Date(config.lastTriggeredAt).toLocaleString("pt-BR") : "nunca";
    return `<div class="pressure-plate-row" data-plate-row="${escapeHtml(shape.id)}">
      <div class="pressure-plate-head">
        <strong>${escapeHtml(shapeLabel)}</strong>
        <span class="pressure-plate-tag">${escapeHtml(pressurePlateEffectLabel(config.effect))}${config.active ? "" : " · inativa"}</span>
      </div>
      <div class="pressure-plate-grid">
        <label class="field-group"><span>NOME DA PLACA</span><input type="text" maxlength="100" value="${escapeHtml(config.name)}" data-plate-field="name" data-plate-id="${escapeHtml(shape.id)}"/></label>
        <label class="field-group"><span>EFEITO AO PASSAR</span><select data-plate-field="effect" data-plate-id="${escapeHtml(shape.id)}">${effectOptions}</select></label>
        ${extraFields.join("")}
      </div>
      <div class="pressure-plate-flags">
        <label class="hp-bar-setting pressure-plate-check"><input type="checkbox" ${config.active ? "checked" : ""} data-plate-field="active" data-plate-id="${escapeHtml(shape.id)}"/><span><strong>Ativa</strong><small>Desligue para desarmar</small></span></label>
        <label class="hp-bar-setting pressure-plate-check"><input type="checkbox" ${config.reusable ? "checked" : ""} data-plate-field="reusable" data-plate-id="${escapeHtml(shape.id)}"/><span><strong>Reutilizável</strong><small>Desmarque para uso único</small></span></label>
      </div>
      <div class="pressure-plate-meta"><span>Usos: ${config.uses}</span><span>Último acionamento: ${escapeHtml(lastTrigger)}</span></div>
      <div class="pressure-plate-actions">
        <button type="button" class="btn btn-dark" data-plate-test="${escapeHtml(shape.id)}">Testar na ficha ativa</button>
        <button type="button" class="btn btn-dark" data-plate-remove="${escapeHtml(shape.id)}">Remover placa</button>
      </div>
    </div>`;
  }).join("");
  return `<section class="panel-card pressure-plate-card" style="border-color:var(--border-gold)">
    <div class="panel-header">
      <div>
        <h2 class="section-title">PLACAS DE PRESSÃO E MECANISMOS</h2>
        <p class="section-sub">Desenhe uma forma no mapa (retângulo, círculo, curva, caminho ou linha) e transforme-a em uma placa. O efeito dispara quando um token passa por cima — inclusive durante o arraste, sem precisar parar.</p>
      </div>
      <button id="btn-refresh-pressure-plates" type="button" class="btn btn-dark">Atualizar formas</button>
    </div>
    <div class="pressure-plate-list">
      ${rows || '<p class="section-sub">Nenhuma forma desenhada encontrada. Use as ferramentas de desenho do Owlbear na camada Desenho e clique em “Atualizar formas”.</p>'}
    </div>
  </section>`;
}

function renderPressurePlateForm(shape: Item): string {
  const shapeId = shape.id;
  const shapeLabel = pressurePlateShapeLabel(shape);
  const config = pressurePlateConfigs.get(shapeId);
  if (!config) {
    return `<div class="pressure-plate-list"><div class="pressure-plate-row is-unconfigured" data-plate-row="${escapeHtml(shapeId)}">
      <div class="pressure-plate-head">
        <strong>${escapeHtml(shapeLabel)}</strong>
        <span class="pressure-plate-tag">Sem placa</span>
      </div>
      <p class="section-sub">Transforme esta forma desenhada em uma placa de pressão ou mecanismo.</p>
      <div class="pressure-plate-actions">
        <button type="button" class="btn btn-amber" data-plate-create="${escapeHtml(shapeId)}">Criar placa</button>
      </div>
    </div></div>`;
  }
  const effectOptions = PRESSURE_PLATE_EFFECTS.map(effect =>
    `<option value="${effect}" ${config.effect === effect ? "selected" : ""}>${escapeHtml(pressurePlateEffectLabel(effect))}</option>`
  ).join("");
  const conditionOptions = PRESSURE_PLATE_CONDITIONS.map(conditionId => {
    const label = conditionId === "restrito" ? "Restrito (TM 0)" : "Agarrado (TM 0)";
    return `<option value="${conditionId}" ${config.restrainCondition === conditionId ? "selected" : ""}>${label}</option>`;
  }).join("");
  const extraFields: string[] = [];
  if (config.effect === "damage") {
    extraFields.push(`<label class="field-group"><span>FÓRMULA DE DANO</span><input type="text" maxlength="120" value="${escapeHtml(config.damageFormula)}" data-plate-field="damageFormula" data-plate-id="${escapeHtml(shapeId)}" placeholder="Ex.: 1d6, 2d6+2"/></label>`);
    extraFields.push(`<label class="hp-bar-setting pressure-plate-check"><input type="checkbox" ${config.ignoreRD ? "checked" : ""} data-plate-field="ignoreRD" data-plate-id="${escapeHtml(shapeId)}"/><span><strong>Ignorar RD</strong><small>O dano atravessa a redução de dano</small></span></label>`);
  } else if (config.effect === "restrain") {
    extraFields.push(`<label class="field-group"><span>CONDIÇÃO</span><select data-plate-field="restrainCondition" data-plate-id="${escapeHtml(shapeId)}">${conditionOptions}</select></label>`);
    extraFields.push(`<label class="field-group"><span>TURNOS (0 = MANUAL)</span><input type="number" min="0" max="99" value="${config.restrainTurns}" data-plate-field="restrainTurns" data-plate-id="${escapeHtml(shapeId)}"/></label>`);
  } else if (config.effect === "show" || config.effect === "hide" || config.effect === "toggle") {
    const options = plateTargetOptions(shapeId, config.targetItemIds);
    extraFields.push(`<label class="field-group pressure-plate-targets"><span>ALVOS (CTRL/⌘ PARA MARCAR VÁRIOS)</span><select multiple size="4" data-plate-field="targets" data-plate-id="${escapeHtml(shapeId)}">${options || '<option value="" disabled>Nenhum item disponível na cena</option>'}</select></label>`);
  }
  const lastTrigger = config.lastTriggeredAt ? new Date(config.lastTriggeredAt).toLocaleString("pt-BR") : "nunca";
  return `<div class="pressure-plate-list"><div class="pressure-plate-row" data-plate-row="${escapeHtml(shapeId)}">
    <div class="pressure-plate-head">
      <strong>${escapeHtml(shapeLabel)}</strong>
      <span class="pressure-plate-tag">${escapeHtml(pressurePlateEffectLabel(config.effect))}${config.active ? "" : " — inativa"}</span>
    </div>
    <div class="pressure-plate-grid">
      <label class="field-group"><span>NOME DA PLACA</span><input type="text" maxlength="100" value="${escapeHtml(config.name)}" data-plate-field="name" data-plate-id="${escapeHtml(shapeId)}"/></label>
      <label class="field-group"><span>EFEITO AO PASSAR</span><select data-plate-field="effect" data-plate-id="${escapeHtml(shapeId)}">${effectOptions}</select></label>
      ${extraFields.join("")}
    </div>
    <div class="pressure-plate-flags">
      <label class="hp-bar-setting pressure-plate-check"><input type="checkbox" ${config.active ? "checked" : ""} data-plate-field="active" data-plate-id="${escapeHtml(shapeId)}"/><span><strong>Ativa</strong><small>Desligue para desarmar</small></span></label>
      <label class="hp-bar-setting pressure-plate-check"><input type="checkbox" ${config.reusable ? "checked" : ""} data-plate-field="reusable" data-plate-id="${escapeHtml(shapeId)}"/><span><strong>Reutilizável</strong><small>Desmarque para uso único</small></span></label>
    </div>
    <div class="pressure-plate-meta"><span>Usos: ${config.uses}</span><span>Último acionamento: ${escapeHtml(lastTrigger)}</span></div>
    <div class="pressure-plate-actions">
      <button type="button" class="btn btn-dark" data-plate-test="${escapeHtml(shapeId)}">Testar na forma</button>
      <button type="button" class="btn btn-dark" data-plate-remove="${escapeHtml(shapeId)}">Remover placa</button>
    </div>
  </div></div>`;
}

async function refreshPressurePlateData(): Promise<void> {
  if (!obrReady) return;
  try {
    const items = await OBR.scene.items.getItems();
    syncPressurePlateSceneItems(items);
  } catch (error) {
    console.warn("[Cicatrizes] Não foi possível atualizar as formas das placas:", error);
  }
}

async function manualTriggerPressurePlate(plateId: string, tokenId: string): Promise<void> {
  const config = pressurePlateConfigs.get(plateId);
  if (!config) return;
  const result = await triggerPressurePlateEffect(plateId, tokenId, config);
  if (!result.ok) {
    showSimpleToast(`Placa de pressão: ${config.name}`, result.message || "Não foi possível acionar a placa.");
    return;
  }
  const updated: PressurePlateConfig = {
    ...config,
    uses: config.uses + 1,
    lastTriggeredAt: Date.now(),
    active: config.reusable ? config.active : false,
    updatedAt: Math.max(Date.now(), config.updatedAt + 1)
  };
  try { await persistPressurePlateConfig(plateId, updated); } catch (error) { console.warn("[Cicatrizes] Falha ao salvar placa:", error); }
  announcePressurePlate(`Placa de pressão: ${config.name}`, result.message);
  if (result.rollEntry) void triggerRoll(result.rollEntry);
  if (currentTab === "mestre") renderTabContent();
}

function bindPressurePlateEvents(): void {
  if (playerRole !== "GM") return;
  document.getElementById("btn-refresh-pressure-plates")?.addEventListener("click", async () => {
    await refreshPressurePlateData();
    renderTabContent();
  });
  document.querySelectorAll<HTMLInputElement | HTMLSelectElement>("[data-plate-field]").forEach(control => {
    control.addEventListener("change", async () => {
      const plateId = control.dataset.plateId || "";
      const field = control.dataset.plateField || "";
      const current = pressurePlateConfigs.get(plateId);
      if (!current) return;
      const next: PressurePlateConfig = { ...current, updatedAt: Math.max(Date.now(), current.updatedAt + 1) };
      if (field === "name") {
        next.name = String((control as HTMLInputElement).value || "").trim().slice(0, 100) || "Placa de pressão";
      } else if (field === "effect") {
        next.effect = (PRESSURE_PLATE_EFFECTS.includes(control.value as PressurePlateEffect) ? control.value : "none") as PressurePlateEffect;
      } else if (field === "damageFormula") {
        next.damageFormula = String((control as HTMLInputElement).value || "").trim().slice(0, 120) || "1d6";
      } else if (field === "ignoreRD") {
        next.ignoreRD = (control as HTMLInputElement).checked;
      } else if (field === "restrainCondition") {
        next.restrainCondition = control.value === "restrito" ? "restrito" : "agarrado";
      } else if (field === "restrainTurns") {
        next.restrainTurns = Math.max(0, Math.min(99, Math.floor(Number((control as HTMLInputElement).value) || 0)));
      } else if (field === "targets") {
        next.targetItemIds = Array.from((control as HTMLSelectElement).selectedOptions)
          .map(option => option.value)
          .filter(value => Boolean(value));
      } else if (field === "reusable") {
        next.reusable = (control as HTMLInputElement).checked;
      } else if (field === "active") {
        next.active = (control as HTMLInputElement).checked;
      }
      const normalized = normalizePressurePlate(next);
      if (!normalized) return;
      try {
        await persistPressurePlateConfig(plateId, normalized);
        if (field === "effect") renderTabContent();
      } catch (error) {
        console.error("[Cicatrizes] Falha ao salvar configuração da placa:", error);
        showSimpleToast("Erro ao salvar placa", "Não foi possível gravar a configuração na forma desenhada.");
      }
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-plate-create]").forEach(button => button.addEventListener("click", async () => {
    const plateId = button.dataset.plateCreate || "";
    const shape = pressurePlateShapes.find(item => item.id === plateId);
    if (!shape) return;
    const shapeLabel = pressurePlateShapeLabel(shape);
    const now = Date.now();
    const config = normalizePressurePlate({
      schemaVersion: 1,
      id: `plate_${now}_${Math.random().toString(36).slice(2, 7)}`,
      name: `Placa — ${shapeLabel}`,
      shapeId: plateId,
      effect: "damage",
      damageFormula: "1d6",
      ignoreRD: false,
      restrainCondition: "agarrado",
      restrainTurns: 0,
      targetItemIds: [],
      reusable: true,
      active: true,
      uses: 0,
      lastTriggeredAt: 0,
      createdAt: now,
      updatedAt: now
    });
    if (!config) return;
    try {
      await persistPressurePlateConfig(plateId, config);
      renderTabContent();
      showSimpleToast("Placa de pressão criada", "Escolha o efeito e passe um token por cima para acionar.");
    } catch (error) {
      console.error("[Cicatrizes] Falha ao criar placa de pressão:", error);
      showSimpleToast("Erro ao criar placa", "Não foi possível gravar a placa na forma desenhada.");
    }
  }));
  document.querySelectorAll<HTMLButtonElement>("[data-plate-remove]").forEach(button => button.addEventListener("click", async () => {
    const plateId = button.dataset.plateRemove || "";
    if (!plateId) return;
    try {
      await persistPressurePlateConfig(plateId, null);
      for (const key of [...plateOverlapState.keys()]) {
        if (key.startsWith(`${plateId}|`)) plateOverlapState.delete(key);
      }
      renderTabContent();
      showSimpleToast("Placa removida", "A forma desenhada foi mantida no mapa.");
    } catch (error) {
      console.error("[Cicatrizes] Falha ao remover placa de pressão:", error);
      showSimpleToast("Erro ao remover placa", "Não foi possível remover a placa da forma desenhada.");
    }
  }));
  document.querySelectorAll<HTMLButtonElement>("[data-plate-test]").forEach(button => button.addEventListener("click", async () => {
    const plateId = button.dataset.plateTest || "";
    if (!plateId) return;
    const targetId = activeTokenId && sceneTokens.some(token => token.id === activeTokenId)
      ? activeTokenId
      : sceneTokens.find(token => token.hasSheet)?.id;
    if (!targetId) {
      showSimpleToast("Sem alvo para testar", "Abra uma ficha/token ativo ou tenha um token com ficha na cena.");
      return;
    }
    await manualTriggerPressurePlate(plateId, targetId);
  }));
}

function renderTabMestre(): string {
  if (obrReady && playerRole!=="GM") return '<section class="panel-card"><p class="section-sub">Acesso exclusivo do Mestre.</p></section>';
  if (!bestiaryCatalogLoaded && !bestiaryCatalogLoading) void loadDynamicBestiaryOptions();
  const auditRows=auditLog.map(a=>{
    const verb=a.actionType==="ADD"?"ADICIONOU":a.actionType==="REMOVE"?"REMOVEU":"ALTEROU";
  return `<div class="audit-entry ${a.actionType==="ADD"?"audit-add":a.actionType==="REMOVE"?"audit-del":"audit-mod"}"><div class="audit-top"><span>[${a.timestamp}] ${escapeHtml(a.actor)} (${escapeHtml(a.characterName)}) — ${verb} em ${escapeHtml(a.section)}</span></div><div class="audit-detail">${escapeHtml(a.detail)}</div></div>`;
  }).join("");
  const bestiaryEntries = getBestiaryOptions();
  const enemyOptions = bestiaryEntries.map(entry => '<option value="' + escapeHtml(entry.id) + '">' + escapeHtml(entry.name) + '</option>').join("");
  const importTargets = sceneTokens.filter(token => !token.sheet || token.sheet.characterType === "NPC").map(token =>
    '<label class="hp-bar-setting"><input type="checkbox" data-enemy-target="' + token.id + '"/><span><strong>' + escapeHtml(token.name) + '</strong><small>' + (token.sheet ? "NPC — ficha será substituída" : "Sem ficha") + '</small></span></label>'
  ).join("");
  const primaryRows = roomPlayers.map(p => { const allPlayerSheets = sceneTokens.filter(t => t.hasSheet && t.sheet?.characterType === "PLAYER"); const matched = allPlayerSheets.filter(t => t.ownerId === p.id || normalizePlayerName(t.sheet?.player || "") === normalizePlayerName(p.name)); const ordered = [...matched, ...allPlayerSheets.filter(t => !matched.some(m => m.id === t.id))]; const selected = primarySheetAssignments[p.id] || ""; return `<div class="derived-row"><strong class="derived-title" style="flex:1">${escapeHtml(p.name)}</strong><select data-primary-player="${escapeHtml(p.id)}"><option value="">Sem ficha principal</option>${ordered.map(t => `<option value="${escapeHtml(t.id)}" ${selected === t.id ? "selected" : ""}>${escapeHtml(t.name)}${matched.some(m => m.id === t.id) ? " · vinculada" : " · selecionar manualmente"}</option>`).join("")}</select></div>`; }).join("");
  const tokenRows=sceneTokens.filter(t=>t.hasSheet&&t.sheet).map(t=>{
    const s=t.sheet!;
    return `<div class="derived-row"><div style="min-width:160px;flex:1"><span class="derived-title">${escapeHtml(s.name||t.name)}</span><span class="derived-formula">Vida: ${s.hpCurrent}/${calculateDerivedStats(s).hpMax}</span></div>
      <label class="field-group" style="min-width:120px"><span>TIPO DE FICHA</span><select data-character-type="${t.id}"><option value="PLAYER" ${s.characterType!=="NPC"?"selected":""}>JOGADOR</option><option value="NPC" ${s.characterType==="NPC"?"selected":""}>NPC</option></select></label>
      <label class="hp-bar-setting"><input type="checkbox" data-show-hp-bar="${t.id}" ${s.showHpBar?"checked":""}/><span><strong>Barra ativa</strong><small>Exibir no mapa</small></span></label>
      <label class="hp-bar-setting"><input type="checkbox" data-hide-hp-bar="${t.id}" ${s.hideHpBarForPlayers?"checked":""}/><span><strong>Ocultar dos jogadores</strong><small>Somente Mestre vê</small></span></label></div>`;
  }).join("");
  return `    <section class="panel-card" style="border-color:var(--border-gold)"><div class="panel-header"><div><h2 class="section-title">CONTROLE DAS FICHAS</h2><p class="section-sub">Classifique tokens e controle a exibição das barras de vida.</p></div><button id="btn-refresh-gm" type="button" class="btn btn-dark">↻ Atualizar</button></div>
    <div class="derived-list">${tokenRows||'<p class="section-sub">Nenhuma ficha vinculada à cena.</p>'}</div>
    <label class="hp-bar-setting" style="margin-top:10px"><input id="setting-hide-hp-bars" type="checkbox" ${hideHpBarsForPlayers?"checked":""}/><span><strong>Ocultar todas as barras dos jogadores</strong><small>O Mestre continua vendo as barras locais.</small></span></label></section>
    <section class="panel-card" style="border-color:var(--border-gold)"><div class="panel-header"><div><h2 class="section-title">FICHAS PRINCIPAIS</h2><p class="section-sub">Defina uma ficha central por jogador; as outras fichas autorizadas continuam acessíveis.</p></div></div><div class="derived-list">${primaryRows || '<p class="section-sub">Nenhum jogador com ficha identificada.</p>'}</div></section>
    <section class="panel-card" style="border-color:var(--border-gold)"><div class="panel-header"><div><h2 class="section-title">REGISTRO DE ALTERAÇÕES — MESTRE</h2><p class="section-sub">Histórico de modificações nas fichas.</p></div><button id="btn-clear-audit" type="button" class="btn btn-dark">Limpar histórico</button></div>
    <div class="derived-list" style="max-height:360px;overflow-y:auto">${auditRows||'<p class="section-sub">Nenhuma alteração registrada.</p>'}</div></section>
    <section class="panel-card" style="border-color:var(--border-gold)">
      <div class="panel-header"><div><h2 class="section-title">RECUPERAÇÃO DE TRAUMAS</h2><p class="section-sub">Controle repouso e testes de Medicina sem inventar CD ou cura automática.</p></div></div>
      <div class="media-add-grid">
        <label class="field-group"><span>PERSONAGEM</span><select id="trauma-token">${sceneTokens.filter(t=>t.sheet).map(t=>'<option value="'+escapeHtml(t.id)+'">'+escapeHtml(t.name)+'</option>').join("")}</select></label>
        <label class="field-group"><span>TIPO</span><select id="trauma-category"><option value="hp">Redução de PV máximos (4 dias)</option><option value="skill">Redução de perícia (4 dias)</option><option value="movement">Redução de movimento (7 dias)</option><option value="impossibility">Impossibilidade (10 dias + 2d4 dias indicados)</option></select></label>
        <label class="field-group"><span>FERIMENTO / EFEITO</span><input id="trauma-name" placeholder="Descreva o trauma a tratar"/></label>
        <button id="btn-trauma-start" type="button" class="btn btn-amber">Iniciar tratamento</button>
      </div>
      <div class="derived-list">${sceneTokens.flatMap(t=>(t.treatments||[]).map(tr=>'<div class="derived-row"><div style="flex:1"><strong>'+escapeHtml(t.name)+' — '+escapeHtml(tr.name)+'</strong><small class="derived-formula">'+tr.daysElapsed+'/'+tr.daysRequired+' dias · '+tr.successes+' sucesso(s) em Medicina · '+(tr.active?'Em tratamento':'Encerrado')+'</small></div><button type="button" class="btn btn-dark" data-trauma-day="'+escapeHtml(t.id)+':'+escapeHtml(tr.id)+'">+1 dia</button><button type="button" class="btn btn-dark" data-trauma-success="'+escapeHtml(t.id)+':'+escapeHtml(tr.id)+'">Registrar sucesso</button><button type="button" class="btn btn-dark" data-trauma-finish="'+escapeHtml(t.id)+':'+escapeHtml(tr.id)+'">Encerrar</button></div>')).join("") || '<p class="section-sub">Nenhum tratamento registrado.</p>'}</div>
      <p class="section-sub">A CD e a quantidade de sucessos necessários não estão claramente definidas no manual. O painel registra dias e sucessos confirmados pelo Mestre; não remove automaticamente efeitos permanentes nem altera atributos-base.</p>
    </section>
    ${renderGmGeneratorSections()}
    `;
}

async function saveGmSheetSetting(tokenId:string, patch:Partial<CicatrizesCharacter>, description:string) {
  if(playerRole!=="GM"||!obrReady)return;
  const token=sceneTokens.find(t=>t.id===tokenId);
  if(!token?.sheet)return;
  const updated=hydrateCharacter({...token.sheet,...patch});
  await OBR.scene.items.updateItems([tokenId],items=>{for(const item of items)item.metadata[TOKEN_META_KEY]=JSON.parse(JSON.stringify(updated));});
  token.sheet=updated;
  if(activeTokenId===tokenId)character=hydrateCharacter(updated);
  await syncAllHpBars();
  if(description)void recordAudit("MODIFY","Configuração da ficha",description);
  renderTabContent();
}

function bindTabMestreEvents() {
  if (playerRole !== "GM") return;
  document.getElementById("btn-scar-failed-test")?.addEventListener("click", () => void recordFailedScarTest());
  document.getElementById("btn-trauma-start")?.addEventListener("click", () => void startTraumaTreatment());
  document.querySelectorAll<HTMLButtonElement>("[data-trauma-day],[data-trauma-success],[data-trauma-finish]").forEach(button => button.addEventListener("click", () => {
    const [tokenId, treatmentId] = (button.dataset.traumaDay || button.dataset.traumaSuccess || button.dataset.traumaFinish || "").split(":");
    const token = sceneTokens.find(item => item.id === tokenId);
    const treatment = token?.treatments?.find(item => item.id === treatmentId);
    if (!token || !treatment) return;
    if (button.dataset.traumaDay) void updateTraumaTreatment(tokenId, treatmentId, { daysElapsed: treatment.daysElapsed + 1 });
    else if (button.dataset.traumaSuccess) void updateTraumaTreatment(tokenId, treatmentId, { successes: treatment.successes + 1 });
    else void updateTraumaTreatment(tokenId, treatmentId, { active: false });
  }));
  document.getElementById("btn-refresh-gm")?.addEventListener("click",()=>void refreshSceneTokens());
  document.querySelectorAll<HTMLSelectElement>("[data-primary-player]").forEach(select => select.addEventListener("change", async () => {
    const id = (select.dataset.primaryPlayer || "").trim();
    const tokenId = select.value.trim();
    if (!id) { showSimpleToast("Erro ao salvar", "Identificador do jogador inválido."); return; }
    try {
      // Mescla com o valor mais recente para não sobrescrever vínculos gravados por outra janela.
      const latestRoom = await OBR.room.getMetadata();
      const latest = (await readSharedValue(ROOM_PRIMARY_SHEETS_KEY, latestRoom) || {}) as Record<string, string>;
      const next = { ...latest };
      if (tokenId) next[id] = tokenId; else delete next[id];
      await persistSharedValue(ROOM_PRIMARY_SHEETS_KEY, next);
      const saved = (await readSharedValue(ROOM_PRIMARY_SHEETS_KEY) || {}) as Record<string, string>;
      if ((saved[id] || "") !== tokenId) throw new Error("A sala não confirmou a ficha principal.");
      primarySheetAssignments = saved;
      showSimpleToast("Ficha principal salva", "Vínculo confirmado e sincronizado com a sala.");
    } catch (error) {
      select.value = primarySheetAssignments[id] || "";
      showSimpleToast("Erro ao salvar", error instanceof Error ? error.message : "Não foi possível definir a ficha principal.");
    }
  }));
  
  const globalHide=document.getElementById("setting-hide-hp-bars") as HTMLInputElement|null;
  globalHide?.addEventListener("change",async()=>{
    hideHpBarsForPlayers=globalHide.checked;
    try{await persistSharedValue(ROOM_HP_BAR_SETTINGS_KEY,{hideForPlayers:hideHpBarsForPlayers});await syncAllHpBars();}
    catch{hideHpBarsForPlayers=!globalHide.checked;globalHide.checked=hideHpBarsForPlayers;showSimpleToast("Erro ao salvar","Não foi possível atualizar as barras.");}
  });
  document.querySelectorAll<HTMLSelectElement>("[data-character-type]").forEach(el=>el.addEventListener("change",()=>void saveGmSheetSetting(el.dataset.characterType!,{characterType:el.value as "PLAYER"|"NPC",hideHpBarForPlayers:el.value==="NPC"},`Classificação alterada para ${el.value}.`)));
  document.querySelectorAll<HTMLInputElement>("[data-show-hp-bar]").forEach(el=>el.addEventListener("change",()=>void saveGmSheetSetting(el.dataset.showHpBar!,{showHpBar:el.checked},`Barra de vida ${el.checked?"ativada":"desativada"}.`)));
  document.querySelectorAll<HTMLInputElement>("[data-hide-hp-bar]").forEach(el=>el.addEventListener("change",()=>void saveGmSheetSetting(el.dataset.hideHpBar!,{hideHpBarForPlayers:el.checked},`Barra ocultada dos jogadores: ${el.checked?"sim":"não"}.`)));
  document.getElementById("btn-clear-audit")?.addEventListener("click",async()=>{auditLog=[];saveLocalAudit([]);if(obrReady)await persistSharedValue(ROOM_AUDIT_KEY,[]).catch(()=>{});renderTabContent();});

  bindGmGeneratorEvents();
}

function bindGmGeneratorEvents() {
  if (playerRole !== "GM") return;
  // Geradores do Mestre (v0.20.0): combate por bioma, perigos e eventos aleatórios.
  const genBiome = document.getElementById("gm-gen-biome") as HTMLSelectElement | null;
  const genDifficulty = document.getElementById("gm-gen-difficulty") as HTMLSelectElement | null;
  genBiome?.addEventListener("change", () => { gmEncounterBiome = (genBiome.value || "aleatorio") as BiomeId | "aleatorio"; });
  genDifficulty?.addEventListener("change", () => { gmEncounterDifficulty = (genDifficulty.value || "sorteio") as DifficultyTier | "sorteio"; });
  document.getElementById("btn-gm-roll-encounter")?.addEventListener("click", () => {
    if (genBiome) gmEncounterBiome = (genBiome.value || "aleatorio") as BiomeId | "aleatorio";
    if (genDifficulty) gmEncounterDifficulty = (genDifficulty.value || "sorteio") as DifficultyTier | "sorteio";
    const input: GenerateEncounterInput = { biome: gmEncounterBiome, difficulty: gmEncounterDifficulty, bestiary: getBestiaryOptions() };
    gmLastEncounter = generateEncounter(input);
    renderTabContent();
  });

  const hazardEnv = document.getElementById("gm-gen-hazard-env") as HTMLSelectElement | null;
  const hazardCategory = document.getElementById("gm-gen-hazard-category") as HTMLSelectElement | null;
  hazardEnv?.addEventListener("change", () => { gpHazardEnv = (hazardEnv.value || "qualquer") as BiomeId | "qualquer"; });
  hazardCategory?.addEventListener("change", () => { gmHazardCategory = (hazardCategory.value || "todos") as HazardCategory | "todos"; });
  document.getElementById("btn-gm-roll-hazard")?.addEventListener("click", () => {
    if (hazardEnv) gpHazardEnv = (hazardEnv.value || "qualquer") as BiomeId | "qualquer";
    if (hazardCategory) gmHazardCategory = (hazardCategory.value || "todos") as HazardCategory | "todos";
    gmLastHazard = generateHazard({ environment: gpHazardEnv, category: gmHazardCategory });
    renderTabContent();
  });

  const eventEnv = document.getElementById("gm-gen-event-env") as HTMLSelectElement | null;
  const eventCategory = document.getElementById("gm-gen-event-category") as HTMLSelectElement | null;
  eventEnv?.addEventListener("change", () => { gmEventEnv = (eventEnv.value || "qualquer") as BiomeId | "qualquer"; });
  eventCategory?.addEventListener("change", () => { gmEventCategory = (eventCategory.value || "todos") as EventCategory | "todos"; });
  document.getElementById("btn-gm-roll-event")?.addEventListener("click", () => {
    if (eventEnv) gmEventEnv = (eventEnv.value || "qualquer") as BiomeId | "qualquer";
    if (eventCategory) gmEventCategory = (eventCategory.value || "todos") as EventCategory | "todos";
    const usedIds = gmEventHistory.slice(0, 30).map(entry => entry.id);
    const next = generateEvent({ environment: gmEventEnv, category: gmEventCategory, excludeIds: usedIds });
    gmEventHistory = [next, ...gmEventHistory].slice(0, 30);
    renderTabContent();
  });
  document.getElementById("btn-gm-roll-events-3")?.addEventListener("click", () => {
    if (eventEnv) gmEventEnv = (eventEnv.value || "qualquer") as BiomeId | "qualquer";
    if (eventCategory) gmEventCategory = (eventCategory.value || "todos") as EventCategory | "todos";
    const usedIds = gmEventHistory.slice(0, 30).map(entry => entry.id);
    const sequence = generateEventSequence(3, { environment: gmEventEnv, category: gmEventCategory, excludeIds: usedIds });
    gmEventHistory = [...sequence, ...gmEventHistory].slice(0, 30);
    renderTabContent();
  });
  document.getElementById("btn-gm-clear-events")?.addEventListener("click", () => {
    gmEventHistory = [];
    renderTabContent();
  });
  document.querySelectorAll<HTMLButtonElement>("[data-gen-open-bestiary]").forEach(button => button.addEventListener("click", () => {
    const bestiaryId = button.dataset.genOpenBestiary || "";
    if (!bestiaryId) return;
    currentTab = "bestiary";
    document.querySelectorAll(".tab-btn").forEach(tabButton => tabButton.classList.toggle("active", (tabButton as HTMLElement).dataset.tab === "bestiary"));
    renderTabContent();
    void loadDynamicBestiaryOptions().then(() => {
      const select = document.getElementById("gm-enemy-preset") as HTMLSelectElement | null;
      if (!select) return;
      if (Array.from(select.options).some(option => option.value === bestiaryId)) {
        select.value = bestiaryId;
        select.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
  }));
}

function bindTabMesaEvents() {
  document.getElementById("btn-start-combat")?.addEventListener("click",()=>void startCombatTurns());
  document.getElementById("btn-next-turn")?.addEventListener("click",()=>void advanceCombatTurn());
  document.getElementById("btn-stop-combat")?.addEventListener("click",()=>void stopCombatTurns());
  document.getElementById("btn-player-pass-turn")?.addEventListener("click",()=>void advanceCombatTurn());
  document.getElementById("btn-open-initiative-window")?.addEventListener("click",()=>openInitiativeWindow());
  document.querySelectorAll<HTMLButtonElement>("[data-add-condition]").forEach(button=>button.addEventListener("click",()=>void addCombatCondition(button.dataset.addCondition!)));
  document.querySelectorAll<HTMLButtonElement>("[data-remove-condition]").forEach(button=>button.addEventListener("click",()=>{const [tokenId,conditionId]=button.dataset.removeCondition!.split(":");void removeCombatCondition(tokenId,conditionId);}));
  document.getElementById("btn-roll-free")?.addEventListener("click",()=>{
    const expr=(document.getElementById("free-dice-expr") as HTMLInputElement)?.value||"1d6";
    const label=(document.getElementById("free-dice-label") as HTMLInputElement)?.value||"Rolagem Livre";
    const res=parseAndRollDice(expr);
    if(!res){showSimpleToast("Fórmula Inválida","Use formatos como 1d6, 2d8+3 ou 1d100.");return;}
    triggerRoll({label,formula:res.clean,rolls:res.rolls,total:res.total});
  });
  document.querySelectorAll<HTMLElement>("[data-quick-dice]").forEach(btn=>btn.addEventListener("click",()=>{
    const expr=btn.dataset.quickDice!;const res=parseAndRollDice(expr);
    if(res)triggerRoll({label:`Dado Rápido (${expr})`,formula:res.clean,rolls:res.rolls,total:res.total});
  }));
  document.getElementById("btn-refresh-party")?.addEventListener("click",()=>void refreshSceneTokens());
  document.querySelectorAll<HTMLInputElement>("[data-initiative-hp]").forEach(input=>input.addEventListener("change",async()=>{
    if(playerRole!=="GM" && !sceneTokens.some(t=>t.id===input.dataset.initiativeHp && canAccessCharacterSheet(t.sheet,t.ownerId,t.editAccessIds)))return;
    const token=sceneTokens.find(t=>t.id===input.dataset.initiativeHp);
    if(!token?.sheet)return;
    const current=Number(input.value);
    if(!Number.isFinite(current)){showSimpleToast("HP inválido","Informe um valor numérico.");return;}
    const maximum=calculateDerivedStats(token.sheet).hpMax;
    const normalized=Math.max(0,Math.min(maximum,Math.floor(current)));
    try {
      await updateTokenHp(token.id,normalized,maximum);
      showSimpleToast("HP atualizado",`${token.name}: ${normalized} PV.`);
    } catch { showSimpleToast("Erro ao salvar","Não foi possível atualizar o HP do token."); }
  }));
  document.querySelectorAll<HTMLButtonElement>("[data-apply-hp-adjustment]").forEach(button=>button.addEventListener("click",async()=>{
    const tokenId=button.dataset.applyHpAdjustment!;
    const token=sceneTokens.find(t=>t.id===tokenId);
    if(!token?.sheet || (playerRole!=="GM" && !canAccessCharacterSheet(token.sheet,token.ownerId,token.editAccessIds)))return;
    const field=document.querySelector<HTMLInputElement>(`[data-hp-adjustment="${tokenId}"]`);
    const adjustment=parseHpAdjustment(field?.value || "");
    if(!adjustment){showSimpleToast("Fórmula inválida","Use +5, -8, +1d8 ou -2d6+3.");return;}
    let appliedDelta = adjustment.delta;
    if (appliedDelta > 0) {
      const drained = token.conditions?.find(condition => condition.definitionId === "drenado");
      const source = document.querySelector<HTMLSelectElement>(`[data-hp-healing-source="${tokenId}"]`)?.value || "mundana";
      if (drained?.level === 1 && source === "natural") { showSimpleToast("Cura impedida", "Drenado 1 impede recuperação natural de PV."); return; }
      if (drained?.level === 2) appliedDelta = Math.ceil(appliedDelta / 2);
      if (drained && drained.level >= 3 && source !== "magica") { showSimpleToast("Cura impedida", "Drenado 3 permite recuperação apenas por magia, ritual ou milagre."); return; }
    }
    const next=Math.max(0,Math.min(calculateDerivedStats(token.sheet).hpMax,token.sheet.hpCurrent+appliedDelta));
    try {
      await updateTokenHp(tokenId,next,calculateDerivedStats(token.sheet).hpMax);
      const rollText=adjustment.rolls.length ? ` (dados: ${adjustment.rolls.join(", ")})` : "";
      showSimpleToast("HP ajustado",`${token.name}: ${token.sheet.hpCurrent} → ${next} PV${rollText}.`);
    } catch { showSimpleToast("Erro ao salvar","Não foi possível aplicar o ajuste de HP."); }
  }));
  document.querySelectorAll<HTMLElement>("[data-open-party-token]").forEach(btn=>btn.addEventListener("click",()=>{
    const found=sceneTokens.find(t=>t.id===btn.dataset.openPartyToken);if(!found?.sheet)return;
    activeTokenId=found.id;character=hydrateCharacter(found.sheet);currentTab="base";
    void focusViewportOnToken(found.id);
    document.querySelectorAll(".tab-btn").forEach(b=>b.classList.toggle("active",(b as HTMLElement).dataset.tab==="base"));renderAll();
  }));
  document.getElementById("btn-clear-log")?.addEventListener("click",async()=>{if(playerRole!=="GM")return;rollLog=[];updateLogBadge();renderTabContent();if(obrReady)await persistSharedValue(ROOM_LOG_KEY,[]).catch(()=>{});});
  if (playerRole === "GM") { bindGmGeneratorEvents(); }
}


function escapeHtml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
