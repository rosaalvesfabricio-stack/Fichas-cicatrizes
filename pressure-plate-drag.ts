/**
 * Arraste seguro das placas de pressão (v0.23.19).
 *
 * O modo de ferramenta precisa viver na página de fundo (persistente). A página
 * da Action é fechada quando a ficha abre no popover grande e, além disso, o
 * Owlbear arrasta tokens tanto pela ferramenta "Mover" quanto por "Selecionar".
 * Aqui registramos um modo para cada uma dessas ferramentas e assumimos o
 * arraste dos tokens: cada movimento atualiza o token via interação e verifica
 * a entrada na área das placas. O critério (v0.23.19) é o CENTRO do token:
 * a borda pode encostar/sobrepor a placa sem acionar; quando o centro do token
 * entra na área, o gesto para naquele ponto (já dentro da área) e o efeito é
 * aplicado pela janela principal da ficha via broadcast, travando o token ali.
 */
import OBR, { Item, ToolEvent, buildShape } from "@owlbear-rodeo/sdk";
import {
  normalizePressurePlate,
  pressurePlateContainsPoint,
  tokenCenterEntersPressurePlate,
  type PlateShapeLike,
  type PlateTokenLike,
  type PressurePlateConfig
} from "./pressure-plates";
import { conditionImmobilizes, normalizeAppliedConditions } from "./rules-engine";

const EXT_ID = "com.rosaalvesfabricio.cicatrizes";
const SELECT_TOOL_ID = "rodeo.owlbear.tool/select";
const MOVE_TOOL_ID = "rodeo.owlbear.tool/move";
const BUILTIN_DEFAULT_MODE_BY_TOOL: Record<string, string> = {
  [SELECT_TOOL_ID]: "rodeo.owlbear.tool-mode/select",
  [MOVE_TOOL_ID]: "rodeo.owlbear.tool-mode/move"
};
// O Owlbear pode reaplicar o modo padrão logo depois de uma troca de
// ferramenta (corrida assíncrona). Verificamos e reativamos algumas vezes.
const MODE_VERIFY_MAX_RETRIES = 6;
const LEGACY_MODE_ID = `${EXT_ID}/pressure-plate-drag`;
const MODE_SELECT_ID = `${EXT_ID}/pressure-plate-drag-select`;
const MODE_MOVE_ID = `${EXT_ID}/pressure-plate-drag-move`;
const PRESSURE_PLATE_META_KEY = `${EXT_ID}/pressure-plate`;
const TOKEN_CONDITIONS_KEY = `${EXT_ID}/conditions`;
const HP_BAR_META_KEY = `${EXT_ID}/hp-bar`;
const DEATH_MARKER_META_KEY = `${EXT_ID}/death-marker`;
const CONDITION_LABEL_META_KEY = `${EXT_ID}/condition-label`;
const AREA_TEMPLATE_PREVIEW_KEY = `${EXT_ID}/area-template-preview`;
export const PRESSURE_PLATE_DRAG_TRIGGER_CHANNEL = `${EXT_ID}/pressure-plate-drag-trigger`;
export const PRESSURE_PLATE_DRAG_STATE_CHANNEL = `${EXT_ID}/pressure-plate-drag-state`;
const PLATE_SHAPE_TYPES = new Set(["SHAPE", "CURVE", "PATH", "LINE"]);
const PRESSURE_PLATE_MOVABLE_LAYERS = new Set(["CHARACTER", "MOUNT", "PROP"]);
const PRESSURE_PLATE_MARQUEE_THRESHOLD_SQ = 16;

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
  localOverlap: Map<string, { overlapped: boolean; triggered: boolean }>;
  plates: Array<{ id: string; shape: PlateShapeLike }>;
  broadcastStarted: boolean;
};
type PressurePlateMarqueeState = {
  pointerStart: { x: number; y: number };
  rectId: string | null;
};

let obrReady = false;
let isGM = false;
let activeTool = "";
let activeMode: string | undefined;
let modesRegistered = false;
let modeQueue: Promise<void> = Promise.resolve();
let modeVerifyTimer: ReturnType<typeof setTimeout> | null = null;
let modeRetryCount = 0;
const previousModeByTool = new Map<string, string>();
let plateShapes: Array<{ id: string; shape: PlateShapeLike }> = [];
let pressurePlateConfigs = new Map<string, PressurePlateConfig>();
let selection: string[] = [];
let dragState: PressurePlateDragState | null = null;
let marqueeState: PressurePlateMarqueeState | null = null;
let initialized = false;

function plateKey(plateId: string, tokenId: string): string {
  return `${plateId}|${tokenId}`;
}

function isOurModeId(modeId: string | undefined): boolean {
  return Boolean(modeId && (modeId === MODE_SELECT_ID || modeId === MODE_MOVE_ID || modeId === LEGACY_MODE_ID));
}

function modeIdForTool(toolId: string): string {
  return toolId === MOVE_TOOL_ID ? MODE_MOVE_ID : MODE_SELECT_ID;
}

function isPlateShapeItem(item: Item): boolean {
  if (!item || item.layer !== "DRAWING") return false;
  if (!PLATE_SHAPE_TYPES.has(String(item.type || "").toUpperCase())) return false;
  const meta = item.metadata || {};
  return !meta[AREA_TEMPLATE_PREVIEW_KEY] && !meta[HP_BAR_META_KEY] && !meta[CONDITION_LABEL_META_KEY];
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
    style?: { strokeWidth?: number; closed?: boolean };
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
    style: { strokeWidth: Number(raw.style?.strokeWidth) || 0, closed: raw.style?.closed }
  };
}

function updateFromItems(items: Item[]): void {
  const shapes = items.filter(isPlateShapeItem);
  const configs = new Map<string, PressurePlateConfig>();
  for (const shape of shapes) {
    const parsed = normalizePressurePlate(shape.metadata?.[PRESSURE_PLATE_META_KEY]);
    if (parsed) configs.set(shape.id, parsed);
  }
  plateShapes = shapes.map(shape => ({ id: shape.id, shape: plateShapeSnapshot(shape) }));
  pressurePlateConfigs = configs;
  queueModeSync();
}

function hasActivePlate(): boolean {
  for (const config of pressurePlateConfigs.values()) {
    if (config && config.active) return true;
  }
  return false;
}

function sendState(kind: "drag-start" | "drag-end", tokenIds: string[], reason?: string): void {
  try {
    void OBR.broadcast.sendMessage(PRESSURE_PLATE_DRAG_STATE_CHANNEL, {
      kind,
      tokenIds: tokenIds.slice(),
      reason: reason || "",
      at: Date.now()
    }, { destination: "LOCAL" }).catch(() => {});
  } catch { /* broadcast opcional */ }
}

function sendTrigger(plateId: string, tokenId: string, config: PressurePlateConfig, position: { x: number; y: number }): void {
  const triggerId = `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  try {
    void OBR.broadcast.sendMessage(PRESSURE_PLATE_DRAG_TRIGGER_CHANNEL, {
      triggerId,
      plateId,
      tokenId,
      position: { x: position.x, y: position.y },
      config: JSON.parse(JSON.stringify(config)),
      at: Date.now()
    }, { destination: "LOCAL" }).catch(() => {});
  } catch { /* broadcast opcional */ }
}

function queueModeSync(): void {
  modeQueue = modeQueue
    .then(() => syncModesNow())
    .catch(error => console.warn("[Cicatrizes] Falha ao sincronizar o modo de arraste das placas:", error));
}

async function registerDragModes(): Promise<void> {
  const iconUrl = new URL("./icon.svg", window.location.href).href;
  for (const id of [LEGACY_MODE_ID, MODE_SELECT_ID, MODE_MOVE_ID]) {
    try { await OBR.tool.removeMode(id); } catch { /* modo ainda não existia */ }
  }
  const makeMode = (id: string, toolId: string) => ({
    id,
    icons: [{
      icon: iconUrl,
      label: "Arraste seguro (Cicatrizes)",
      filter: { activeTools: [toolId] }
    }],
    // Fora da camada CHARACTER (formas, props, mapas, luzes...) o Owlbear
    // continua arrastando nativamente; apenas os tokens passam pelo modo.
    preventDrag: { target: [{ key: "layer", operator: "!=" as const, value: "CHARACTER" }] },
    onActivate: () => {
      void OBR.tool.getActiveToolMode().then(modeId => { activeMode = modeId; }).catch(() => {});
    },
    onDeactivate: () => {
      const state = dragState;
      if (state) void cancelDrag(state);
      cleanupMarquee(true);
    },
    onToolDragStart: (_context: unknown, event: ToolEvent) => {
      handleDragStart(event);
    },
    onToolDragMove: (_context: unknown, event: ToolEvent) => {
      handleDragMove(event);
    },
    onToolDragEnd: (_context: unknown, event: ToolEvent) => {
      handleDragEnd(event);
    },
    onToolDragCancel: () => {
      handleDragCancel();
    }
  });
  await OBR.tool.createMode(makeMode(MODE_SELECT_ID, SELECT_TOOL_ID) as any);
  await OBR.tool.createMode(makeMode(MODE_MOVE_ID, MOVE_TOOL_ID) as any);
  modesRegistered = true;
}

function cancelModeVerification(): void {
  if (modeVerifyTimer !== null) {
    clearTimeout(modeVerifyTimer);
    modeVerifyTimer = null;
  }
}

function scheduleModeVerification(toolId: string, modeId: string): void {
  cancelModeVerification();
  if (modeRetryCount > MODE_VERIFY_MAX_RETRIES) return;
  const delay = 100 + modeRetryCount * 140;
  modeVerifyTimer = setTimeout(() => {
    modeVerifyTimer = null;
    void (async () => {
      if (!obrReady || !modesRegistered) return;
      let tool = activeTool;
      let mode: string | undefined;
      try { tool = await OBR.tool.getActiveTool(); } catch { /* usa a última conhecida */ }
      try { mode = await OBR.tool.getActiveToolMode(); } catch { mode = activeMode; }
      if (tool !== toolId) return;
      if (!(isGM && hasActivePlate())) return;
      if (mode === modeId) {
        modeRetryCount = 0;
        return;
      }
      // O host reverteu para o modo padrão (ex.: logo após trocar para a
      // ferramenta Mover) ou a ativação não teve efeito: tenta de novo.
      activeTool = tool;
      if (mode && !isOurModeId(mode)) previousModeByTool.set(tool, mode);
      modeRetryCount += 1;
      if (modeRetryCount > MODE_VERIFY_MAX_RETRIES) {
        console.warn("[Cicatrizes] O Owlbear não manteve o modo de arraste das placas ativo; usando o fluxo padrão.");
        return;
      }
      queueModeSync();
    })();
  }, delay);
}

async function syncModesNow(): Promise<void> {
  if (!obrReady || !modesRegistered) return;
  try {
    const tool = await OBR.tool.getActiveTool();
    activeTool = tool || "";
  } catch { /* mantém a última ferramenta conhecida */ }
  try {
    activeMode = await OBR.tool.getActiveToolMode();
  } catch { activeMode = undefined; }
  const targetTool = activeTool === MOVE_TOOL_ID ? MOVE_TOOL_ID : activeTool === SELECT_TOOL_ID ? SELECT_TOOL_ID : "";
  if (!targetTool) {
    cancelModeVerification();
    modeRetryCount = 0;
    const state = dragState;
    if (state) void cancelDrag(state);
    cleanupMarquee(true);
    return;
  }
  const wanted = isGM && hasActivePlate();
  const modeId = modeIdForTool(targetTool);
  if (wanted) {
    if (activeMode === modeId) {
      modeRetryCount = 0;
      cancelModeVerification();
      return;
    }
    if (activeMode && !isOurModeId(activeMode)) previousModeByTool.set(targetTool, activeMode);
    try {
      await OBR.tool.activateMode(targetTool, modeId);
      activeMode = modeId;
    } catch (error) {
      console.warn("[Cicatrizes] Não foi possível ativar o modo de arraste das placas:", error);
    }
    scheduleModeVerification(targetTool, modeId);
    return;
  }
  cancelModeVerification();
  modeRetryCount = 0;
  if (isOurModeId(activeMode)) await restoreModeNow(targetTool);
}

async function restoreModeNow(toolId: string): Promise<void> {
  const candidates: string[] = [];
  const stored = previousModeByTool.get(toolId);
  if (stored && !isOurModeId(stored)) candidates.push(stored);
  const builtinDefault = BUILTIN_DEFAULT_MODE_BY_TOOL[toolId];
  if (builtinDefault && !candidates.includes(builtinDefault)) candidates.push(builtinDefault);
  const fallback = `${toolId}/default`;
  if (!candidates.includes(fallback)) candidates.push(fallback);
  for (const candidate of candidates) {
    try {
      await OBR.tool.activateMode(toolId, candidate);
      let now: string | undefined;
      try { now = await OBR.tool.getActiveToolMode(); } catch { now = candidate; }
      if (now === candidate) {
        previousModeByTool.delete(toolId);
        activeMode = candidate;
        return;
      }
    } catch { /* tenta o próximo candidato */ }
  }
  // Último recurso: remover os modos personalizados força o Owlbear a sair
  // deles; em seguida eles são recriados para uma próxima placa ativa.
  try {
    await OBR.tool.removeMode(MODE_SELECT_ID);
    await OBR.tool.removeMode(MODE_MOVE_ID);
    modesRegistered = false;
    previousModeByTool.delete(toolId);
    await registerDragModes();
    try { activeMode = await OBR.tool.getActiveToolMode(); } catch { activeMode = undefined; }
  } catch (error) {
    console.warn("[Cicatrizes] Não foi possível restaurar o modo de arraste das placas:", error);
  }
}

function tokenAllowed(item: Item): boolean {
  if (!item || item.layer !== "CHARACTER" || item.type !== "IMAGE") return false;
  if (item.locked === true) return false;
  const conditions = normalizeAppliedConditions(item.metadata?.[TOKEN_CONDITIONS_KEY]);
  if (conditions.some(condition => conditionImmobilizes(condition))) return false;
  return true;
}

async function getGridSnap(item: Item): Promise<PressurePlateGridSnap> {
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

function firstCenterContactT(
  shape: PlateShapeLike,
  from: { x: number; y: number },
  to: { x: number; y: number }
): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= 0.01) return pressurePlateContainsPoint(shape, to) ? 0 : 1;
  const centerAt = (t: number) => ({ x: from.x + dx * t, y: from.y + dy * t });
  if (pressurePlateContainsPoint(shape, centerAt(0))) return 0;
  const steps = Math.max(24, Math.min(600, Math.ceil(distance / 2)));
  let lastFalse = 0;
  let firstTrue = -1;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (pressurePlateContainsPoint(shape, centerAt(t))) {
      firstTrue = t;
      break;
    }
    lastFalse = t;
  }
  if (firstTrue < 0) return 1;
  let lo = lastFalse;
  let hi = firstTrue;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    if (pressurePlateContainsPoint(shape, centerAt(mid))) hi = mid;
    else lo = mid;
  }
  return hi;
}

function dragPositionsAt(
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

function applyInteractionPositions(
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

async function stopInteraction(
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

function seedLocalStates(state: PressurePlateDragState): void {
  state.localOverlap.clear();
  for (const plate of state.plates) {
    for (const id of state.order) {
      const entry = state.entries.get(id);
      if (!entry) continue;
      const key = plateKey(plate.id, id);
      const nowOn = pressurePlateContainsPoint(plate.shape, entry.start);
      state.localOverlap.set(key, { overlapped: nowOn, triggered: nowOn });
    }
  }
}

function findTrigger(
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
        overlapped: pressurePlateContainsPoint(plate.shape, from),
        triggered: false
      };
      const entered = tokenCenterEntersPressurePlate(plate.shape, { ...entry.pose, position: to }, from);
      if (entered && !currentState.overlapped && !currentState.triggered) {
        return {
          plateId: plate.id,
          tokenId: id,
          config,
          t: firstCenterContactT(plate.shape, from, to)
        };
      }
    }
  }
  return null;
}

function updateLocalStates(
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
        overlapped: pressurePlateContainsPoint(plate.shape, from),
        triggered: false
      };
      const nowOn = pressurePlateContainsPoint(plate.shape, to);
      const next = { overlapped: nowOn, triggered: nowOn ? existing.triggered : false };
      state.localOverlap.set(key, next);
    }
  }
}

function finishBroadcast(state: PressurePlateDragState, reason: string): void {
  if (!state.broadcastStarted) return;
  state.broadcastStarted = false;
  sendState("drag-end", state.order, reason);
}

async function triggerAndStop(
  state: PressurePlateDragState,
  trigger: { plateId: string; tokenId: string; config: PressurePlateConfig; t: number },
  candidatePositions: Map<string, { x: number; y: number }>
): Promise<void> {
  if (state.stopped) return;
  state.stopped = true;
  if (dragState === state) dragState = null;
  const entries = state.order.map(id => state.entries.get(id)).filter((entry): entry is PressurePlateDragEntry => Boolean(entry));
  const finalPositions = dragPositionsAt(entries, candidatePositions, Math.max(0, Math.min(1, trigger.t)));
  applyInteractionPositions(state, finalPositions);
  await stopInteraction(state, finalPositions);
  const tokenPosition = finalPositions.get(trigger.tokenId)
    || { x: entries.find(entry => entry.id === trigger.tokenId)?.current.x || 0, y: entries.find(entry => entry.id === trigger.tokenId)?.current.y || 0 };
  sendTrigger(trigger.plateId, trigger.tokenId, trigger.config, tokenPosition);
  finishBroadcast(state, "triggered");
}

async function applyPointer(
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
  const trigger = findTrigger(state, positions);
  if (trigger) {
    await triggerAndStop(state, trigger, positions);
    return "triggered";
  }
  updateLocalStates(state, positions);
  applyInteractionPositions(state, positions);
  for (const entry of state.entries.values()) {
    const pos = positions.get(entry.id);
    if (pos) entry.current = { x: pos.x, y: pos.y };
  }
  return "ok";
}

async function finishDrag(state: PressurePlateDragState): Promise<void> {
  if (state.stopped) return;
  state.stopped = true;
  if (dragState === state) dragState = null;
  const finalPositions = new Map<string, { x: number; y: number }>();
  for (const entry of state.entries.values()) finalPositions.set(entry.id, { ...entry.current });
  await stopInteraction(state, finalPositions);
  finishBroadcast(state, "finish");
}

async function cancelDrag(state: PressurePlateDragState): Promise<void> {
  if (!state || state.stopped) return;
  state.stopped = true;
  if (dragState === state) dragState = null;
  const startPositions = new Map<string, { x: number; y: number }>();
  for (const entry of state.entries.values()) startPositions.set(entry.id, { ...entry.start });
  if (state.interaction) {
    applyInteractionPositions(state, startPositions);
    await stopInteraction(state, startPositions);
  }
  finishBroadcast(state, "cancel");
}

function scheduleTick(state: PressurePlateDragState): void {
  if (state.stopped || !state.ready) return;
  if (state.tickRunning) {
    state.tickDirty = true;
    return;
  }
  void runTicks(state);
}

async function runTicks(state: PressurePlateDragState): Promise<void> {
  if (state.tickRunning || state.stopped) return;
  state.tickRunning = true;
  try {
    while (!state.stopped) {
      state.tickDirty = false;
      const pointer = { ...state.pointer };
      const outcome = await applyPointer(state, pointer);
      if (outcome !== "ok") return;
      if (state.endRequested) {
        if (state.tickDirty) continue;
        await finishDrag(state);
        return;
      }
      if (!state.tickDirty) return;
    }
  } catch (error) {
    console.warn("[Cicatrizes] Falha no arraste seguro das placas de pressão:", error);
    if (!state.stopped) {
      state.stopped = true;
      if (dragState === state) dragState = null;
      const interaction = state.interaction;
      state.interaction = null;
      if (interaction) { try { interaction.stop(); } catch { /* ignora */ } }
      finishBroadcast(state, "error");
    }
  } finally {
    state.tickRunning = false;
  }
}

async function prepareDrag(state: PressurePlateDragState, target: Item, ids: string[]): Promise<void> {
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
      if (!item || !tokenAllowed(item)) continue;
      const pose = plateTokenPose(item);
      const start = { x: Number(pose.position?.x) || 0, y: Number(pose.position?.y) || 0 };
      const snap = await getGridSnap(item);
      entries.set(id, { id, item, pose, start: { ...start }, current: { ...start }, snap });
      ordered.push(id);
    }
    if (state.stopped) {
      if (dragState === state) dragState = null;
      finishBroadcast(state, "stopped");
      return;
    }
    if (!entries.size) {
      state.stopped = true;
      if (dragState === state) dragState = null;
      finishBroadcast(state, "no-entries");
      return;
    }
    state.entries = entries;
    state.order = ordered;
    state.plates = plateShapes.slice();
    seedLocalStates(state);
    const baseItems = ordered.map(id => entries.get(id)!.item);
    const manager = await OBR.interaction.startItemInteraction(baseItems);
    if (state.stopped) {
      try { manager[1](); } catch { /* ignora */ }
      if (dragState === state) dragState = null;
      finishBroadcast(state, "stopped");
      return;
    }
    state.interaction = { update: manager[0], stop: manager[1] };
    state.ready = true;
    scheduleTick(state);
  } catch (error) {
    console.warn("[Cicatrizes] Não foi possível iniciar o arraste seguro do token:", error);
    state.stopped = true;
    if (dragState === state) dragState = null;
    const interaction = state.interaction;
    state.interaction = null;
    if (interaction) { try { interaction.stop(); } catch { /* ignora */ } }
    finishBroadcast(state, "error");
  }
}

function isMovableImage(item: Item | undefined): boolean {
  return Boolean(item && item.type === "IMAGE" && PRESSURE_PLATE_MOVABLE_LAYERS.has(item.layer));
}

function cleanupMarquee(deleteRect: boolean): void {
  const marquee = marqueeState;
  marqueeState = null;
  if (!marquee || !deleteRect || !marquee.rectId) return;
  const rectId = marquee.rectId;
  try {
    const local = (OBR.scene as unknown as { local?: { deleteItems?: (ids: string[]) => Promise<void> } }).local;
    void local?.deleteItems?.([rectId])?.catch?.(() => {});
  } catch { /* seleção visual indisponível */ }
}

function updateMarquee(pointer: { x: number; y: number }): void {
  const marquee = marqueeState;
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

async function finishMarquee(event: ToolEvent): Promise<void> {
  const marquee = marqueeState;
  if (!marquee) return;
  const pointer = event?.pointerPosition || marquee.pointerStart;
  const start = marquee.pointerStart;
  const x0 = Math.min(start.x, pointer.x);
  const y0 = Math.min(start.y, pointer.y);
  const x1 = Math.max(start.x, pointer.x);
  const y1 = Math.max(start.y, pointer.y);
  cleanupMarquee(true);
  if (x1 - x0 < 2 && y1 - y0 < 2) return;
  try {
    const items = await OBR.scene.items.getItems();
    const inside: string[] = [];
    for (const item of items) {
      if (!isMovableImage(item) || item.locked === true) continue;
      const position = item.position;
      if (position && position.x >= x0 && position.x <= x1 && position.y >= y0 && position.y <= y1) inside.push(item.id);
    }
    if (inside.length) {
      await OBR.player.select(inside, true);
      selection = inside;
    } else {
      await OBR.player.deselect();
      selection = [];
    }
  } catch { /* mantém a seleção atual */ }
}

function handleDragStart(event: ToolEvent): void {
  if (dragState) {
    const previous = dragState;
    dragState = null;
    previous.stopped = true;
    if (previous.interaction) {
      try { previous.interaction.stop(); } catch { /* ignora */ }
      previous.interaction = null;
    }
    finishBroadcast(previous, "replaced");
  }
  if ((event as any)?.transformer) return;
  const pointer = event.pointerPosition || { x: 0, y: 0 };
  const pointerStart = { x: Number(pointer.x) || 0, y: Number(pointer.y) || 0 };
  cleanupMarquee(true);
  const target = event.target;
  if (!target) {
    marqueeState = { pointerStart, rectId: null };
    return;
  }
  if (target.layer !== "CHARACTER" || target.type !== "IMAGE") return;
  if (!tokenAllowed(target)) return;
  const ids: string[] = [];
  if (selection.includes(target.id)) {
    for (const id of selection) {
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
    plates: [],
    broadcastStarted: true
  };
  dragState = state;
  sendState("drag-start", ids, "start");
  void prepareDrag(state, target, ids);
}

function handleDragMove(event: ToolEvent): void {
  const pointer = event.pointerPosition || { x: 0, y: 0 };
  const point = { x: Number(pointer.x) || 0, y: Number(pointer.y) || 0 };
  if (marqueeState) {
    updateMarquee(point);
    return;
  }
  const state = dragState;
  if (!state || state.stopped) return;
  state.pointer = point;
  if (state.ready) scheduleTick(state);
}

function handleDragEnd(event: ToolEvent): void {
  if (marqueeState) {
    void finishMarquee(event);
    return;
  }
  const state = dragState;
  if (!state || state.stopped) return;
  const pointer = event?.pointerPosition;
  if (pointer) state.pointer = { x: Number(pointer.x) || 0, y: Number(pointer.y) || 0 };
  state.endRequested = true;
  if (state.ready) scheduleTick(state);
}

function handleDragCancel(): void {
  const state = dragState;
  if (state) void cancelDrag(state);
  cleanupMarquee(true);
}

async function refreshSceneItems(): Promise<void> {
  try {
    if (!(await OBR.scene.isReady())) {
      plateShapes = [];
      pressurePlateConfigs = new Map();
      queueModeSync();
      return;
    }
    const items = await OBR.scene.items.getItems();
    updateFromItems(items);
  } catch {
    plateShapes = [];
    pressurePlateConfigs = new Map();
    queueModeSync();
  }
}

export async function initPressurePlateDragController(): Promise<void> {
  if (initialized || !OBR.isAvailable) return;
  initialized = true;
  try {
    isGM = (await OBR.player.getRole()) === "GM";
  } catch { isGM = false; }
  try { activeTool = await OBR.tool.getActiveTool(); } catch { activeTool = ""; }
  try { selection = (await OBR.player.getSelection()) || []; } catch { selection = []; }
  try {
    await registerDragModes();
  } catch (error) {
    console.warn("[Cicatrizes] Não foi possível registrar o modo de arraste das placas:", error);
  }
  try {
    OBR.player.onChange(player => {
      const p = player as { role?: string; selection?: string[] } | undefined;
      if (p?.role) {
        const nextGM = p.role === "GM";
        if (nextGM !== isGM) {
          isGM = nextGM;
          queueModeSync();
        }
      }
      if (Array.isArray(p?.selection)) selection = p.selection;
    });
  } catch { /* opcional */ }
  try {
    OBR.tool.onToolChange(toolId => {
      if (toolId) activeTool = toolId;
      modeRetryCount = 0;
      queueModeSync();
    });
  } catch { /* opcional */ }
  try {
    OBR.tool.onToolModeChange(modeId => {
      activeMode = modeId;
      if (modeId && isOurModeId(modeId)) return;
      const state = dragState;
      if (state) void cancelDrag(state);
      cleanupMarquee(true);
      // Se o Owlbear voltou para o modo padrão da ferramenta Mover/Selecionar
      // mesmo com placa ativa (ex.: logo após a troca de ferramenta), reassume
      // o modo de arraste seguro para o comportamento valer na ferramenta normal.
      if (!modeId || !obrReady || !modesRegistered || !isGM || !hasActivePlate()) return;
      if (modeRetryCount > MODE_VERIFY_MAX_RETRIES) return;
      const reactivateForTool = (tool: string) => {
        if (tool !== MOVE_TOOL_ID && tool !== SELECT_TOOL_ID) return;
        if (!isGM || !hasActivePlate()) return;
        if (modeRetryCount > MODE_VERIFY_MAX_RETRIES) return;
        modeRetryCount += 1;
        queueModeSync();
      };
      if (activeTool === MOVE_TOOL_ID || activeTool === SELECT_TOOL_ID) {
        reactivateForTool(activeTool);
      } else {
        void OBR.tool.getActiveTool().then(tool => {
          activeTool = tool || activeTool;
          reactivateForTool(tool);
        }).catch(() => {});
      }
    });
  } catch { /* opcional */ }
  try {
    OBR.scene.onReadyChange(ready => {
      if (!ready) {
        plateShapes = [];
        pressurePlateConfigs = new Map();
        const state = dragState;
        if (state) void cancelDrag(state);
        cleanupMarquee(true);
        queueModeSync();
      } else {
        void refreshSceneItems();
      }
    });
  } catch { /* opcional */ }
  try {
    OBR.scene.items.onChange(items => {
      if (!obrReady) return;
      updateFromItems(items);
    });
  } catch { /* opcional */ }
  obrReady = true;
  await refreshSceneItems();
}

export function startPressurePlateDragController(): void {
  void initPressurePlateDragController().catch(error => {
    console.warn("[Cicatrizes] Falha ao iniciar o modo de arraste das placas:", error);
  });
}
