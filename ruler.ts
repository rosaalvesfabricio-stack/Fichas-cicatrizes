import OBR, { buildLabel, buildPath, Command, Label, Path, PathCommand } from "@owlbear-rodeo/sdk";
import type { Item, Popover, Vector2 } from "@owlbear-rodeo/sdk";
import {
  DEFAULT_CONFIG,
  DEFAULT_DATE,
  advanceRoomCalendar,
  formatDate,
  getFestivalsOn,
  getPico,
  loadCalendarForRuler,
  readScopedRoomValue,
  shiftCalendarDate,
  writeScopedRoomValue,
  type CalendarConfig,
  type CampaignDate
} from "./travel-calendar";
import {
  CARAVAN_ACTIVE_KEY,
  CARAVAN_DATA_KEY,
  CARAVAN_KEY,
  caravanLegCost,
  coinsToPo,
  deductCoins,
  formatCoins,
  formatPo,
  normalizeCaravanData,
  payCaravanCost,
  type CaravanData,
  type Coins
} from "./caravan-data";
import {
  PACES_KEY,
  PACE_CATEGORY_LABEL,
  PACE_CATEGORY_ORDER,
  allPaceOptions,
  customPacesForStorage,
  findPace,
  normalizeCustomPaces,
  normalizePaceId,
  upsertCustomPace,
  type CustomPace,
  type PaceCategory,
  type PaceOption
} from "./travel-paces";

/**
 * Régua de Viagem (v0.18.0)
 * - Ferramenta de mapa que mede a distância em km usando a grade da cena.
 * - Compara com o ritmo diário do grupo (16/24/32 km) e com a expedição ativa.
 * - Calcula tempo e chegada com o calendário Onairad compartilhado.
 * - Considera áreas de terreno difícil marcadas em formas do pincel.
 * - Mostra riscos de viagem quando o Mestre ativa a opção.
 */

const EXT_ID = "com.rosaalvesfabricio.cicatrizes";
const TERRAIN_KEY = `${EXT_ID}/terrain`;
const SETTINGS_KEY = `${EXT_ID}/ruler-state`;
const ROUTES_KEY = `${EXT_ID}/ruler-saved-routes`;
const PREVIEW_KEY = `${EXT_ID}/ruler-preview`;
const TRAVEL_KEY = `${EXT_ID}/travel-state`;
const POPOVER_ID = `${EXT_ID}/ruler-popover`;
/** Ferramenta de medida nativa do Owlbear Rodeo (régua). */
const MEASURE_TOOL_ID = "rodeo.owlbear.tool/measure";
/** Modo da Régua de Viagem exibido dentro da ferramenta de medida nativa. */
const MODE_ID = `${EXT_ID}/travel-ruler/measure`;
const MEASURE_CHANNEL = `${EXT_ID}/ruler-measure`;
const READY_CHANNEL = `${EXT_ID}/ruler-ready`;
const COMMAND_CHANNEL = `${EXT_ID}/ruler-command`;

/** Id de ritmo: os três do livro (slow/normal/forced) ou um ritmo personalizado. */
type TravelPace = string;
type TerrainLevel = "normal" | "difficult" | "very-difficult";
type ZoneLevel = "difficult" | "very-difficult";
type Severity = "info" | "warn" | "danger";

export interface RulerSettings {
  risksEnabled: boolean;
  riskChance: number;
  pace: TravelPace;
  terrain: TerrainLevel;
  followTrip: boolean;
  updatedAt: number;
}

export interface RulerPayload {
  active: boolean;
  measuring: boolean;
  hasMeasurement: boolean;
  /** Quantidade de pontos do traço atual (2 = segmento simples; 3+ = rota multipontos). */
  pointCount?: number;
  distanceKm: number;
  gridLabel: string;
  gridError: string;
  settings: RulerSettings;
  /** Ritmos disponíveis: base do livro + personalizados da sala. */
  paces?: PaceOption[];
  isGM: boolean;
  startDateFull: string;
  startDateShort: string;
  pace: TravelPace;
  paceKmDay: number;
  paceLabel: string;
  terrain: TerrainLevel;
  terrainLabel: string;
  paceSource: string;
  days: number;
  durationLabel: string;
  arrivalLabel: string;
  arrivalShort: string;
  terrainKm: { normal: number; difficult: number; veryDifficult: number };
  zones: Array<{ id: string; name: string; level: ZoneLevel; km: number }>;
  trip: null | {
    name: string;
    remainingKm: number;
    totalKm: number;
    coveredKm: number;
    diffKm: number;
    statusLabel: string;
  };
  risks: {
    enabled: boolean;
    factors: Array<{ title: string; detail: string; severity: Severity }>;
    checks: number;
    chance: number;
    expected: number;
    days: Array<{ day: number; label: string }>;
  };
  /** Caravana ativa vinculada a um token de montaria (v0.21.0). */
  caravan?: RulerCaravanPayload | null;
  /** Rota da caravana criada pela régua e suas paradas pendentes. */
  caravanRoute?: RulerCaravanRoutePayload | null;
  /** Última mensagem da caravana (confirmações/erros) para o painel. */
  caravanNotice?: string;
  /** Rotas nomeadas salvas na metadata da sala (v0.23.0). */
  savedRoutes?: SavedRouteSummary[];
  /** Rota atualmente aberta na régua (para retomada). */
  activeRoute?: { id: string; name: string; pointCount: number } | null;
  /** Última mensagem sobre rotas salvas/retomadas. */
  routesNotice?: string;
  updatedAt: number;
}

export interface SavedRouteSummary {
  id: string;
  name: string;
  pointsCount: number;
  distanceKm: number;
  updatedAt: number;
  active: boolean;
}

export interface SavedRoute {
  id: string;
  name: string;
  points: Pt[];
  distanceKm: number;
  createdAt: number;
  updatedAt: number;
}

export interface RulerCaravanOption {
  tokenId: string;
  name: string;
  moneyPo: number;
  coins: Coins;
  costPerDay: number;
}

export interface RulerCaravanPayload {
  tokenId: string;
  name: string;
  moneyPo: number;
  coins: Coins;
  costPerDay: number;
  options: RulerCaravanOption[];
}

export interface RulerCaravanRoutePayload {
  active: boolean;
  completed: boolean;
  totalStops: number;
  nextStop: number;
  completedStops: number;
  nextLegKm: number;
  nextLegDays: number;
  nextLegDurationLabel: string;
  nextLegCostPo: number;
  nextLegCostPerDay: number;
  nextLegCostSource: "caravan" | "trip" | "free";
  sufficient: boolean;
  shortfallPo: number;
  nextArrivalShort: string;
  nextArrivalFull: string;
  caravanTokenId: string;
  caravanName: string;
  canConfirm: boolean;
}

interface TerrainMeta {
  terrain: true;
  level: ZoneLevel;
  factor: number;
  label: string;
  originalStyle?: Record<string, unknown>;
  updatedAt: number;
}

const DEFAULT_SETTINGS: RulerSettings = {
  risksEnabled: false,
  riskChance: 25,
  pace: "normal",
  terrain: "normal",
  followTrip: true,
  updatedAt: 0
};

const PACE_KM: Record<string, number> = { slow: 16, normal: 24, forced: 32 };
const PACE_LABEL: Record<string, string> = { slow: "Lento", normal: "Normal", forced: "Forçado" };
const TERRAIN_FACTOR: Record<TerrainLevel, number> = { normal: 1, difficult: 2 / 3, "very-difficult": 1 / 2 };
const TERRAIN_LABEL: Record<TerrainLevel, string> = {
  normal: "Normal (100%)",
  difficult: "Difícil (×2/3)",
  "very-difficult": "Muito difícil (×1/2)"
};
const UNIT_FACTORS: Record<string, number> = {
  m: 1, meter: 1, meters: 1, metro: 1, metros: 1,
  km: 1000, quilometro: 1000, quilometros: 1000, "km.": 1000,
  cm: 0.01, mm: 0.001,
  ft: 0.3048, feet: 0.3048, foot: 0.3048, pes: 0.3048, pe: 0.3048,
  in: 0.0254, inch: 0.0254, inches: 0.0254, polegada: 0.0254, polegadas: 0.0254
};

interface Pt { x: number; y: number; }

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const fmtKm = (value: number, digits = 1) => {
  if (!Number.isFinite(value)) return "—";
  return value.toLocaleString("pt-BR", { minimumFractionDigits: value > 0 && value < 10 ? digits : 0, maximumFractionDigits: digits });
};
const fmtPercent = (value: number) => `${Math.round(clamp(value, 0, 100))}%`;

function normalizeSettings(raw: unknown): RulerSettings {
  const value = (raw && typeof raw === "object" ? raw : {}) as Partial<RulerSettings>;
  const rawPace = typeof value.pace === "string" ? value.pace.trim() : "";
  const pace: TravelPace = rawPace === "slow" || rawPace === "normal" || rawPace === "forced" || /^custom_[A-Za-z0-9_-]{1,80}$/.test(rawPace)
    ? rawPace
    : "normal";
  const terrain: TerrainLevel = value.terrain === "difficult" || value.terrain === "very-difficult" ? value.terrain : "normal";
  const chanceRaw = Number(value.riskChance);
  return {
    risksEnabled: value.risksEnabled === true,
    riskChance: Number.isFinite(chanceRaw) ? clamp(Math.round(chanceRaw), 0, 100) : DEFAULT_SETTINGS.riskChance,
    pace,
    terrain,
    followTrip: value.followTrip !== false,
    updatedAt: Number(value.updatedAt) || 0
  };
}

/* ---------------------------------------------------------
   GEOMETRIA DAS ÁREAS DE TERRENO
--------------------------------------------------------- */
interface TerrainZone {
  id: string;
  name: string;
  level: ZoneLevel;
  factor: number;
  contains: (world: Pt) => boolean;
}

function rotatePoint(point: Pt, degrees: number): Pt {
  const rad = (degrees * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return { x: point.x * cos - point.y * sin, y: point.x * sin + point.y * cos };
}

function toLocalPoint(item: Item, world: Pt): Pt {
  const dx = world.x - (item.position?.x || 0);
  const dy = world.y - (item.position?.y || 0);
  const unrotated = rotatePoint({ x: dx, y: dy }, -(Number(item.rotation) || 0));
  const sx = Number(item.scale?.x) || 1;
  const sy = Number(item.scale?.y) || 1;
  return { x: unrotated.x / sx, y: unrotated.y / sy };
}

function quadPoint(p0: Pt, cp: Pt, p1: Pt, t: number): Pt {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * cp.x + t * t * p1.x,
    y: mt * mt * p0.y + 2 * mt * t * cp.y + t * t * p1.y
  };
}

/** Curva cônica racional (usada pelo PATH para arcos e elipses). */
function conicPoint(p0: Pt, cp: Pt, p1: Pt, weight: number, t: number): Pt {
  const w = Number.isFinite(weight) && weight > 0 ? weight : 1;
  const mt = 1 - t;
  const a = mt * mt;
  const b = 2 * mt * t * w;
  const c = t * t;
  const den = a + b + c || 1;
  return {
    x: (a * p0.x + b * cp.x + c * p1.x) / den,
    y: (a * p0.y + b * cp.y + c * p1.y) / den
  };
}

function cubicPoint(p0: Pt, c1: Pt, c2: Pt, p1: Pt, t: number): Pt {
  const mt = 1 - t;
  return {
    x: mt * mt * mt * p0.x + 3 * mt * mt * t * c1.x + 3 * mt * t * t * c2.x + t * t * t * p1.x,
    y: mt * mt * mt * p0.y + 3 * mt * mt * t * c1.y + 3 * mt * t * t * c2.y + t * t * t * p1.y
  };
}

/** Converte os comandos de um PATH em subcaminhos de pontos locais. */
function parsePathSubpaths(commands: unknown): Pt[][] {
  const subpaths: Pt[][] = [];
  if (!Array.isArray(commands)) return subpaths;
  let current: Pt[] = [];
  const pushCurrent = () => {
    if (current.length > 1) subpaths.push(current);
    current = [];
  };
  for (const raw of commands) {
    if (!Array.isArray(raw)) continue;
    const code = Number(raw[0]);
    if (code === 0) {
      pushCurrent();
      current = [{ x: Number(raw[1]) || 0, y: Number(raw[2]) || 0 }];
    } else if (code === 1) {
      if (!current.length) current = [{ x: 0, y: 0 }];
      current.push({ x: Number(raw[1]) || 0, y: Number(raw[2]) || 0 });
    } else if (code === 2) {
      const prev = current[current.length - 1] || { x: 0, y: 0 };
      const cp = { x: Number(raw[1]) || 0, y: Number(raw[2]) || 0 };
      const end = { x: Number(raw[3]) || 0, y: Number(raw[4]) || 0 };
      for (let i = 1; i <= 8; i++) current.push(quadPoint(prev, cp, end, i / 8));
    } else if (code === 3) {
      // ConicCommand: arco cônico racional (peso em raw[5], ex.: elipses e círculos).
      const prev = current[current.length - 1] || { x: 0, y: 0 };
      const cp = { x: Number(raw[1]) || 0, y: Number(raw[2]) || 0 };
      const end = { x: Number(raw[3]) || 0, y: Number(raw[4]) || 0 };
      const weight = Number(raw[5]);
      for (let i = 1; i <= 12; i++) current.push(conicPoint(prev, cp, end, weight, i / 12));
    } else if (code === 4) {
      const prev = current[current.length - 1] || { x: 0, y: 0 };
      const c1 = { x: Number(raw[1]) || 0, y: Number(raw[2]) || 0 };
      const c2 = { x: Number(raw[3]) || 0, y: Number(raw[4]) || 0 };
      const end = { x: Number(raw[5]) || 0, y: Number(raw[6]) || 0 };
      for (let i = 1; i <= 10; i++) current.push(cubicPoint(prev, c1, c2, end, i / 10));
    } else if (code === 5) {
      pushCurrent();
    }
  }
  pushCurrent();
  return subpaths;
}

function pointInSubpaths(subpaths: Pt[][], point: Pt): boolean {
  let inside = false;
  for (const poly of subpaths) {
    if (poly.length < 3) continue;
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x;
      const yi = poly[i].y;
      const xj = poly[j].x;
      const yj = poly[j].y;
      if (((yi > point.y) !== (yj > point.y)) && (point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi)) hit = !hit;
    }
    if (hit) inside = !inside;
  }
  return inside;
}

function distanceToSegment(point: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-9) return Math.hypot(point.x - a.x, point.y - a.y);
  const t = clamp(((point.x - a.x) * dx + (point.y - a.y) * dy) / lenSq, 0, 1);
  return Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy));
}

function nearSubpaths(subpaths: Pt[][], point: Pt, tolerance: number): boolean {
  for (const poly of subpaths) {
    for (let i = 1; i < poly.length; i++) {
      if (distanceToSegment(point, poly[i - 1], poly[i]) <= tolerance) return true;
    }
    if (poly.length === 1 && Math.hypot(point.x - poly[0].x, point.y - poly[0].y) <= tolerance) return true;
  }
  return false;
}

function pointsBoundsCenter(points: Pt[]): { center: Pt; extent: number } {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const point of points) {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) continue;
    if (point.x < minX) minX = point.x;
    if (point.x > maxX) maxX = point.x;
    if (point.y < minY) minY = point.y;
    if (point.y > maxY) maxY = point.y;
  }
  if (!Number.isFinite(minX)) return { center: { x: 0, y: 0 }, extent: 1 };
  return {
    center: { x: (minX + maxX) / 2, y: (minY + maxY) / 2 },
    extent: Math.max(maxX - minX, maxY - minY, 1)
  };
}

/**
 * Descobre se os pontos de CURVE/PATH/WALL/PATH já estão em coordenadas de
 * mundo (alguns itens do Owlbear mantêm `position` no centro e os pontos
 * absolutos) ou em coordenadas locais relativas a `position`.
 */
function usesAbsolutePoints(points: Pt[], item: Item, worldTolerance: number): boolean {
  const pos = { x: Number(item.position?.x) || 0, y: Number(item.position?.y) || 0 };
  if (Math.hypot(pos.x, pos.y) < 1e-6) return false;
  const { center, extent } = pointsBoundsCenter(points);
  return Math.hypot(pos.x - center.x, pos.y - center.y) <= extent * 0.55 + worldTolerance;
}

function buildTerrainZone(item: Item): TerrainZone | null {
  const meta = item.metadata?.[TERRAIN_KEY] as Partial<TerrainMeta> | undefined;
  if (!meta || meta.terrain !== true) return null;
  const level: ZoneLevel = meta.level === "very-difficult" ? "very-difficult" : "difficult";
  const factor = level === "very-difficult" ? 0.5 : 2 / 3;
  const style = ((item as unknown as { style?: Record<string, unknown> }).style) || {};
  const strokeWidth = Math.max(0, Number(style.strokeWidth) || 0);
  const tolerance = strokeWidth / 2 + 4;
  const name = String(item.name || "Área").slice(0, 80);
  const itemScale = (item as unknown as { scale?: Pt }).scale;
  const minScale = Math.max(0.0001, Math.min(Math.abs(Number(itemScale?.x) || 1), Math.abs(Number(itemScale?.y) || 1)));
  const localTolerance = (worldTol: number) => worldTol / minScale;

  if (item.type === "SHAPE") {
    const shape = item as unknown as { width?: number; height?: number; shapeType?: string; position: Vector2 };
    const width = Math.max(1, Number(shape.width) || 1);
    const height = Math.max(1, Number(shape.height) || 1);
    const halfW = width / 2;
    const halfH = height / 2;
    const shapeType = String(shape.shapeType || "RECTANGLE");
    const tol = localTolerance(tolerance);
    return {
      id: item.id,
      name,
      level,
      factor,
      contains: (world: Pt) => {
        const local = toLocalPoint(item, world);
        if (shapeType === "RECTANGLE") return Math.abs(local.x) <= halfW + tol && Math.abs(local.y) <= halfH + tol;
        if (shapeType === "CIRCLE") {
          const nx = local.x / (halfW + tol);
          const ny = local.y / (halfH + tol);
          return nx * nx + ny * ny <= 1;
        }
        if (shapeType === "TRIANGLE") {
          const poly: Pt[] = [
            { x: 0, y: -halfH - tol },
            { x: -halfW - tol, y: halfH + tol },
            { x: halfW + tol, y: halfH + tol }
          ];
          return pointInSubpaths([poly], local);
        }
        if (shapeType === "HEXAGON") {
          // Hexágono regular de ponta para cima inscrito no retângulo do SHAPE.
          const poly: Pt[] = [
            { x: 0, y: -halfH - tol },
            { x: halfW + tol, y: -halfH / 2 },
            { x: halfW + tol, y: halfH / 2 },
            { x: 0, y: halfH + tol },
            { x: -halfW - tol, y: halfH / 2 },
            { x: -halfW - tol, y: -halfH / 2 }
          ];
          return pointInSubpaths([poly], local);
        }
        const nx = local.x / (halfW + tol);
        const ny = local.y / (halfH + tol);
        return nx * nx + ny * ny <= 1;
      }
    };
  }

  if (item.type === "LINE") {
    const line = item as unknown as { startPosition?: Pt; endPosition?: Pt; points?: Pt[] };
    const start = line.startPosition || { x: 0, y: 0 };
    const end = line.endPosition || { x: 0, y: 0 };
    const rawPoly: Pt[] = Array.isArray(line.points) && line.points.length > 1
      ? line.points.map(point => ({ x: Number(point.x) || 0, y: Number(point.y) || 0 }))
      : [{ x: Number(start.x) || 0, y: Number(start.y) || 0 }, { x: Number(end.x) || 0, y: Number(end.y) || 0 }];
    const absolute = usesAbsolutePoints(rawPoly, item, tolerance);
    const tol = localTolerance(tolerance);
    return {
      id: item.id,
      name,
      level,
      factor,
      contains: (world: Pt) => {
        if (absolute) return nearSubpaths([rawPoly], world, tolerance);
        const local = toLocalPoint(item, world);
        return nearSubpaths([rawPoly], local, tol);
      }
    };
  }

  if (item.type === "WALL") {
    const wall = item as unknown as { points?: Pt[]; startPosition?: Pt; endPosition?: Pt };
    const rawPoints: Pt[] = Array.isArray(wall.points) && wall.points.length
      ? wall.points.map(point => ({ x: Number(point.x) || 0, y: Number(point.y) || 0 }))
      : [wall.startPosition || { x: 0, y: 0 }, wall.endPosition || { x: 0, y: 0 }]
          .map(point => ({ x: Number(point.x) || 0, y: Number(point.y) || 0 }));
    if (rawPoints.length < 2) return null;
    const wallTol = Math.max(tolerance, 8);
    const absolute = usesAbsolutePoints(rawPoints, item, wallTol);
    const tol = localTolerance(wallTol);
    return {
      id: item.id,
      name,
      level,
      factor,
      contains: (world: Pt) => {
        if (absolute) return nearSubpaths([rawPoints], world, wallTol);
        const local = toLocalPoint(item, world);
        return nearSubpaths([rawPoints], local, tol);
      }
    };
  }

  let subpaths: Pt[][] = [];
  if (item.type === "PATH") {
    subpaths = parsePathSubpaths((item as unknown as { commands?: unknown }).commands);
  } else if (item.type === "CURVE") {
    const points = (item as unknown as { points?: Pt[] }).points;
    if (Array.isArray(points) && points.length > 1) {
      subpaths = [points.map(point => ({ x: Number(point.x) || 0, y: Number(point.y) || 0 }))];
    }
  }
  if (!subpaths.length) return null;
  const allPoints = subpaths.flat();
  const curveTol = item.type === "CURVE" ? tolerance + Math.max(8, strokeWidth) : tolerance;
  const absolute = usesAbsolutePoints(allPoints, item, curveTol);
  const tol = localTolerance(curveTol);

  return {
    id: item.id,
    name,
    level,
    factor,
    contains: (world: Pt) => {
      if (absolute) {
        return pointInSubpaths(subpaths, world) || nearSubpaths(subpaths, world, curveTol);
      }
      const local = toLocalPoint(item, world);
      return pointInSubpaths(subpaths, local) || nearSubpaths(subpaths, local, tol);
    }
  };
}

function buildTerrainZones(items: Item[]): TerrainZone[] {
  const zones: TerrainZone[] = [];
  for (const item of items) {
    try {
      const zone = buildTerrainZone(item);
      if (zone) zones.push(zone);
    } catch {
      /* ignora formas inválidas */
    }
  }
  return zones;
}

/** Assinatura barata das áreas de terreno para detectar qualquer edição (nível, mover, redimensionar). */
function terrainItemsSignature(items: Item[]): string {
  return items
    .filter(item => Boolean(item.metadata?.[TERRAIN_KEY]))
    .map(item => {
      const meta = item.metadata?.[TERRAIN_KEY] as Partial<TerrainMeta> | undefined;
      const anyItem = item as unknown as Record<string, unknown>;
      return JSON.stringify([
        item.id,
        item.type,
        meta?.level,
        meta?.updatedAt || 0,
        item.position,
        item.rotation,
        anyItem.scale,
        anyItem.width,
        anyItem.height,
        anyItem.shapeType,
        anyItem.startPosition,
        anyItem.endPosition,
        anyItem.points,
        anyItem.commands,
        anyItem.required
      ]);
    })
    .sort()
    .join("|");
}

/* ---------------------------------------------------------
   CÁLCULO DA ROTA
--------------------------------------------------------- */
interface RouteAnalysis {
  distanceKm: number;
  terrainKm: { normal: number; difficult: number; veryDifficult: number };
  weightedDays: number;
  zones: Array<{ id: string; name: string; level: ZoneLevel; km: number }>;
}

/**
 * Analisa a rota (linha reta ou polilinha multipontos) contra as áreas de
 * terreno difícil. `segmentKms` traz a distância em km de cada segmento
 * (medida pela grade da cena); a amostragem é distribuída entre os segmentos
 * proporcionalmente ao km de cada um.
 */
function analyzeRoutePolyline(
  points: Pt[],
  segmentKms: number[],
  baseTerrain: TerrainLevel,
  pace: TravelPace | number,
  zones: TerrainZone[]
): RouteAnalysis {
  const terrainKm = { normal: 0, difficult: 0, veryDifficult: 0 };
  const segments: Array<{ a: Pt; b: Pt; km: number }> = [];
  let distanceKm = 0;
  for (let i = 1; i < points.length; i++) {
    const km = Math.max(0, Number(segmentKms[i - 1]) || 0);
    if (!(km > 0)) continue;
    segments.push({ a: points[i - 1], b: points[i], km });
    distanceKm += km;
  }
  if (!(distanceKm > 0)) {
    return { distanceKm: 0, terrainKm, weightedDays: 0, zones: [] };
  }
  const baseLevel: TerrainLevel = baseTerrain;
  const baseFactor = TERRAIN_FACTOR[baseLevel];
  const totalSamples = 240;
  const zoneHits = new Map<string, number>();
  const zoneById = new Map<string, TerrainZone>();
  for (const zone of zones) zoneById.set(zone.id, zone);
  const single = segments.length === 1;

  for (const segment of segments) {
    const samples = single ? totalSamples : Math.max(4, Math.round(totalSamples * (segment.km / distanceKm)));
    const share = segment.km / samples;
    let normal = 0;
    let difficult = 0;
    let very = 0;
    const localHits = new Map<string, number>();
    // pré-filtra por caixa delimitadora ampla para desempenho
    const minX = Math.min(segment.a.x, segment.b.x);
    const maxX = Math.max(segment.a.x, segment.b.x);
    const minY = Math.min(segment.a.y, segment.b.y);
    const maxY = Math.max(segment.a.y, segment.b.y);
    const span = Math.max(maxX - minX, maxY - minY);
    const pad = Math.max(span * 0.5, 64);
    for (let i = 0; i < samples; i++) {
      const t = (i + 0.5) / samples;
      const point = {
        x: segment.a.x + (segment.b.x - segment.a.x) * t,
        y: segment.a.y + (segment.b.y - segment.a.y) * t
      };
      let factor = baseFactor;
      let level: TerrainLevel = baseLevel;
      let winner: TerrainZone | null = null;
      for (const zone of zones) {
        if (point.x < minX - pad || point.x > maxX + pad || point.y < minY - pad || point.y > maxY + pad) continue;
        if (zone.factor >= factor) continue;
        if (zone.contains(point)) {
          factor = zone.factor;
          level = zone.level;
          winner = zone;
        }
      }
      if (winner) localHits.set(winner.id, (localHits.get(winner.id) || 0) + 1);
      if (level === "normal") normal++;
      else if (level === "difficult") difficult++;
      else very++;
    }
    terrainKm.normal += normal * share;
    terrainKm.difficult += difficult * share;
    terrainKm.veryDifficult += very * share;
    for (const [id, hits] of localHits) {
      zoneHits.set(id, (zoneHits.get(id) || 0) + hits * share);
    }
  }

  const paceKm = typeof pace === "number" && Number.isFinite(pace) && pace > 0
    ? pace
    : (PACE_KM[String(pace)] || 24);
  const weightedDays = (terrainKm.normal / (paceKm * 1)) + (terrainKm.difficult / (paceKm * (2 / 3))) + (terrainKm.veryDifficult / (paceKm * 0.5));
  const zoneResult: Array<{ id: string; name: string; level: ZoneLevel; km: number }> = [];
  for (const [id, km] of zoneHits) {
    const zone = zoneById.get(id);
    if (!zone) continue;
    zoneResult.push({ id, name: zone.name, level: zone.level, km });
  }
  zoneResult.sort((a, b) => b.km - a.km);
  return { distanceKm, terrainKm, weightedDays, zones: zoneResult };
}

function analyzeRoute(
  start: Pt,
  end: Pt,
  distanceKm: number,
  baseTerrain: TerrainLevel,
  pace: TravelPace,
  zones: TerrainZone[]
): RouteAnalysis {
  return analyzeRoutePolyline([start, end], [distanceKm], baseTerrain, typeof pace === "number" ? pace : (PACE_KM[String(pace)] || 24), zones);
}

function formatDurationDays(days: number, hoursPerDay: number): string {
  if (!Number.isFinite(days) || days <= 0) return "0 h";
  const whole = Math.floor(days + 1e-9);
  let hours = Math.round((days - whole) * hoursPerDay);
  let totalWhole = whole;
  if (hours >= hoursPerDay) { totalWhole += 1; hours = 0; }
  const parts: string[] = [];
  if (totalWhole > 0) parts.push(`${totalWhole} ${totalWhole === 1 ? "dia" : "dias"}`);
  if (hours > 0) parts.push(`${hours} h`);
  if (!parts.length) return "menos de 1 h";
  return parts.join(" e ");
}

/* ---------------------------------------------------------
   RISCOS DE VIAGEM
--------------------------------------------------------- */
const RISKY_FESTIVALS: Record<string, { detail: string; severity: Severity }> = {
  "Dia da Reminiscência": { detail: "Período temido em que os mortos retornam; viajar é ainda mais perigoso.", severity: "danger" },
  "A Queda das Luzes": { detail: "Três dias de estrelas cadentes: a magia atinge o seu auge e fica instável.", severity: "warn" },
  "Sombras Inquietas": { detail: "Noite de céu avermelhado em que as sombras se desprendem das pessoas.", severity: "danger" },
  "Ventos Sussurrantes": { detail: "Três dias de ventos fortes e rituais; navegação e marcha ficam mais difíceis.", severity: "info" }
};

function festivalIsDue(description: string, year: number): boolean {
  const text = description.toLowerCase();
  if (text.includes("década") || text.includes("decada")) return ((year % 10) + 10) % 10 === 0;
  if (text.includes("cinco anos") || text.includes("5 anos")) return ((year % 5) + 5) % 5 === 0;
  return true;
}

function buildRisks(params: {
  enabled: boolean;
  chance: number;
  days: number;
  distanceKm: number;
  terrainKm: { normal: number; difficult: number; veryDifficult: number };
  pace: TravelPace;
  paceKm?: number;
  baseTerrain: TerrainLevel;
  config: CalendarConfig;
  date: CampaignDate;
}): RulerPayload["risks"] {
  const chance = clamp(Math.round(params.chance), 0, 100);
  const totalChecks = params.distanceKm > 0.0001 ? Math.max(1, Math.ceil(params.days - 1e-9)) : 0;
  const checks = Math.min(totalChecks, 120);
  const factors: Array<{ title: string; detail: string; severity: Severity }> = [];
  const checkDays: Array<{ day: number; label: string }> = [];
  if (params.distanceKm <= 0.0001) {
    return { enabled: params.enabled, factors, checks: 0, chance, expected: 0, days: [] };
  }
  if (params.terrainKm.veryDifficult > 0.01) {
    factors.push({
      title: "Terreno muito difícil",
      detail: `${fmtKm(params.terrainKm.veryDifficult)} km em travessia exigente (pântanos, montanhas, florestas densas ou ruínas): quase sempre há testes de Sobrevivência, com risco de fadiga, dano e perda de recursos.`,
      severity: "danger"
    });
  }
  if (params.terrainKm.difficult > 0.01) {
    factors.push({
      title: "Terreno difícil",
      detail: `${fmtKm(params.terrainKm.difficult)} km em terreno que reduz o deslocamento a 2/3: a marcha rende menos e o grupo se desgasta mais.`,
      severity: "warn"
    });
  }
  if (params.pace === "forced" || (params.paceKm || 0) >= 32) {
    factors.push({
      title: "Passo forçado",
      detail: "Ritmo de 32 km/dia ou mais: após cada trecho prolongado, os viajantes fazem testes para evitar fadiga; Eixos, campos de batalha e clima extremo aumentam a dificuldade.",
      severity: "warn"
    });
  }
  const dayCount = Math.min(Math.max(1, Math.ceil(params.days - 1e-9)), 90);
  const picoHits = new Map<string, { count: number; firstDay: number; description: string }>();
  const festivalHits = new Map<string, { count: number; firstDay: number; detail: string; severity: Severity }>();
  for (let d = 0; d < dayCount; d++) {
    const dayDate = shiftCalendarDate(params.config, params.date, d * params.config.hoursPerDay * 60);
    const pico = getPico(params.config, dayDate);
    if (pico) {
      const hit = picoHits.get(pico.name);
      if (hit) hit.count++;
      else picoHits.set(pico.name, { count: 1, firstDay: d + 1, description: pico.description });
    }
    for (const festival of getFestivalsOn(params.config, dayDate)) {
      if (!festivalIsDue(festival.description, dayDate.year)) continue;
      const risk = RISKY_FESTIVALS[festival.name];
      if (!risk) continue;
      const hit = festivalHits.get(festival.name);
      if (hit) hit.count++;
      else festivalHits.set(festival.name, { count: 1, firstDay: d + 1, detail: risk.detail, severity: risk.severity });
    }
  }
  for (const [name, hit] of picoHits) {
    factors.push({
      title: `${name} — ${hit.count} ${hit.count === 1 ? "dia" : "dias"} da viagem (a partir do dia ${hit.firstDay})`,
      detail: hit.description,
      severity: "danger"
    });
  }
  for (const [name, hit] of festivalHits) {
    factors.push({
      title: `${name} — ${hit.count} ${hit.count === 1 ? "dia" : "dias"} da viagem (a partir do dia ${hit.firstDay})`,
      detail: hit.detail,
      severity: hit.severity
    });
  }
  const expected = (chance / 100) * params.days;
  if (params.enabled) {
    const capNote = totalChecks > checks ? ` Testes limitados aos primeiros ${checks} dias.` : "";
    factors.push({
      title: "Encontros e imprevistos",
      detail: `${fmtPercent(chance)} de chance por dia de viagem: ${checks} ${checks === 1 ? "teste" : "testes"} de d100 (≈ ${expected.toFixed(1).replace(".", ",")} ${expected === 1 ? "evento esperado" : "eventos esperados"}).${capNote}`,
      severity: chance >= 50 ? "danger" : chance > 0 ? "warn" : "info"
    });
  }
  for (let d = 0; d < checks; d++) {
    const dayDate = shiftCalendarDate(params.config, params.date, d * params.config.hoursPerDay * 60);
    const formatted = formatDate(params.config, dayDate);
    checkDays.push({ day: d + 1, label: `${formatted.weekday ? formatted.weekday + ", " : ""}${formatted.date} · ${formatted.yearLabel}` });
  }
  return { enabled: params.enabled, factors, checks, chance, expected, days: checkDays };
}

function fmtSignedKm(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  if (abs < 0.05) return "0 km";
  const text = `${fmtKm(abs)} km`;
  return value > 0 ? `${text} a mais` : `${text} a menos`;
}

/** Distâncias curtas (mapas em metros) ficam legíveis em metros em vez de "0,0 km". */
function fmtMeters(km: number): string {
  const meters = Math.max(0, km * 1000);
  const maximumFractionDigits = meters >= 100 ? 0 : meters >= 10 ? 1 : 2;
  return new Intl.NumberFormat("pt-BR", { maximumFractionDigits }).format(meters);
}
function fmtDistanceSmart(km: number): string {
  if (Number.isFinite(km) && km > 0 && km < 1) return `${fmtMeters(km)} m`;
  return `${fmtKm(km)} km`;
}

/* ---------------------------------------------------------
   ESTADO DO SERVIDOR (PÁGINA RAIZ)
--------------------------------------------------------- */
interface MeasureState {
  points: Pt[];
  measuring: boolean;
}

interface TripLike {
  id?: string;
  tokenId?: string;
  origin?: string;
  destination?: string;
  totalKm?: number;
  coveredKm?: number;
  pace?: TravelPace;
  terrain?: TerrainLevel;
  status?: string;
  travelers?: number;
  costPerTravelerDay?: number;
  mountCostPerDay?: number;
  otherCostPerDay?: number;
}

let rulerRole: "GM" | "PLAYER" = "PLAYER";
let rulerSettings: RulerSettings = { ...DEFAULT_SETTINGS };
let rulerMeasure: MeasureState | null = null;
let rulerActive = false;
let rulerPopoverWanted = false;
let rulerToolAnchorElementId: string | undefined;
let lastRulerPayload: RulerPayload | null = null;
let recomputeSeq = 0;
let recomputeTimer: number | null = null;
let previewOwnerId = "";
interface GridInfo { ok: boolean; metersPerUnit: number; label: string; error: string; }
interface GridSyncInfo {
  ok: boolean;
  metersPerUnit: number;
  dpi: number;
  measurement: string;
  label: string;
  error: string;
}
let gridCache: { info: GridInfo; at: number } | null = null;
/** Cópia síncrona da grade (dpi, tipo de medição e escala) para a prévia instantânea. */
let gridSync: GridSyncInfo | null = null;
/** Contexto síncrono da última leitura da sala (ritmo, terreno base, zonas e horas/dia). */
let liveRulerContext: { paceKm: number; baseTerrain: TerrainLevel; hoursPerDay: number; zones: TerrainZone[] } | null = null;
let lastTerrainSignature = "";
let zonesCache: { items: Item[]; at: number } | null = null;
interface PreviewIds { line: string; underlay: string; markers: string; label: string; }
function previewOwner(): string {
  if (!previewOwnerId) previewOwnerId = OBR.player.id || "player";
  return previewOwnerId;
}

/* ---------------------------------------------------------
   CARAVANA DO GRUPO E ROTA CONFIRMÁVEL (v0.21.0)
--------------------------------------------------------- */
interface CaravanEntry {
  tokenId: string;
  name: string;
  data: CaravanData;
  position: Pt;
}

interface CaravanRouteState {
  id: string;
  caravanTokenId: string;
  points: Pt[];
  legKm: number[];
  legDays: number[];
  /** Índice do próximo ponto de parada a confirmar (1 = primeira parada). */
  nextStopIndex: number;
  completed: boolean;
  pace: TravelPace;
  terrain: TerrainLevel;
  createdAt: number;
}

let caravanCache: { list: CaravanEntry[]; at: number } | null = null;
let localCaravanSelection = "";
let caravanRouteState: CaravanRouteState | null = null;
let caravanRouteBuildSeq = 0;
let lastCaravanNotice = "";
let keepButtonReady = false;
let cancelButtonReady = false;
let caravanConfirmButtonReady = false;
let saveRouteButtonReady = false;
let saveRouteButtonSaved = false;

function rulerOwnerId(): string {
  if (!previewOwnerId) previewOwnerId = OBR.player.id || "player";
  return previewOwnerId;
}
function keepButtonId(): string { return `${EXT_ID}/ruler-keep-${rulerOwnerId()}`; }
function cancelButtonId(): string { return `${EXT_ID}/ruler-cancel-${rulerOwnerId()}`; }
function caravanConfirmButtonId(): string { return `${EXT_ID}/ruler-caravan-confirm-${rulerOwnerId()}`; }
function saveRouteButtonId(): string { return `${EXT_ID}/ruler-save-route-${rulerOwnerId()}`; }

async function readCaravanList(force = false): Promise<CaravanEntry[]> {
  if (!force && caravanCache && Date.now() - caravanCache.at < 400) return caravanCache.list;
  let list: CaravanEntry[] = [];
  try {
    if (!(await OBR.scene.isReady())) return [];
    const items = await OBR.scene.items.getItems(item => {
      const meta = item.metadata as Record<string, unknown> | undefined;
      return Boolean(meta && (meta[CARAVAN_DATA_KEY] || meta[CARAVAN_KEY] === true));
    });
    list = items
      .map(item => {
        const meta = item.metadata as Record<string, unknown>;
        if (!meta[CARAVAN_DATA_KEY] && meta[CARAVAN_KEY] !== true) return null;
        const data = normalizeCaravanData(meta[CARAVAN_DATA_KEY], item.id, item.name || "Caravana do grupo");
        const pos = item.position || { x: 0, y: 0 };
        return {
          tokenId: item.id,
          name: (item.name || data.name || "Caravana do grupo").slice(0, 80),
          data,
          position: { x: Number(pos.x) || 0, y: Number(pos.y) || 0 }
        } as CaravanEntry;
      })
      .filter((entry): entry is CaravanEntry => Boolean(entry));
  } catch {
    list = [];
  }
  caravanCache = { list, at: Date.now() };
  return list;
}

async function resolveActiveCaravan(meta?: Record<string, unknown>, force = false): Promise<{ list: CaravanEntry[]; active: CaravanEntry | null }> {
  const list = await readCaravanList(force);
  const metadata = meta || await OBR.room.getMetadata().catch(() => ({} as Record<string, unknown>));
  const stored = typeof metadata[CARAVAN_ACTIVE_KEY] === "string" ? metadata[CARAVAN_ACTIVE_KEY] as string : "";
  const desired = localCaravanSelection || stored;
  const active = list.find(entry => entry.tokenId === desired) || list[0] || null;
  return { list, active };
}

function activeTripForCaravan(trips: TripLike[], tokenId: string): TripLike | null {
  return trips.find(trip => Boolean(trip)
    && trip.tokenId === tokenId
    && trip.status !== "completed"
    && Number(trip.totalKm) > 0
    && Number(trip.coveredKm) < Number(trip.totalKm)) || null;
}

function tripDailyCostOf(trip: TripLike | null): number {
  if (!trip) return 0;
  return Math.max(0,
    Math.max(0, Number(trip.travelers) || 0) * Math.max(0, Number(trip.costPerTravelerDay) || 0)
    + Math.max(0, Number(trip.mountCostPerDay) || 0)
    + Math.max(0, Number(trip.otherCostPerDay) || 0));
}

function buildCaravanPayload(list: CaravanEntry[], active: CaravanEntry | null): RulerCaravanPayload | null {
  if (!active) return null;
  return {
    tokenId: active.tokenId,
    name: active.name,
    moneyPo: coinsToPo(active.data.coins),
    coins: { ...active.data.coins },
    costPerDay: active.data.costPerDay,
    options: list.map(entry => ({
      tokenId: entry.tokenId,
      name: entry.name,
      moneyPo: coinsToPo(entry.data.coins),
      coins: { ...entry.data.coins },
      costPerDay: entry.data.costPerDay
    }))
  };
}

function effectiveCaravanDailyCost(active: CaravanEntry, trips: TripLike[]): { dailyCost: number; source: "caravan" | "trip" | "free" } {
  if (active.data.costPerDay > 0) return { dailyCost: active.data.costPerDay, source: "caravan" };
  const trip = activeTripForCaravan(trips, active.tokenId);
  const tripCost = tripDailyCostOf(trip);
  if (tripCost > 0) return { dailyCost: tripCost, source: "trip" };
  return { dailyCost: 0, source: "free" };
}

function buildCaravanRoutePayload(
  route: CaravanRouteState | null,
  active: CaravanEntry | null,
  config: CalendarConfig,
  date: CampaignDate,
  trips: TripLike[],
  isGM: boolean
): RulerCaravanRoutePayload | null {
  if (!route || !active || route.caravanTokenId !== active.tokenId) return null;
  const totalStops = Math.max(1, route.points.length - 1);
  const completed = route.completed || route.nextStopIndex >= route.points.length;
  const stopIndex = completed ? totalStops : clamp(route.nextStopIndex, 1, totalStops);
  const legKm = route.legKm[stopIndex - 1] || 0;
  const legDays = route.legDays[stopIndex - 1] || 0;
  const { dailyCost, source } = effectiveCaravanDailyCost(active, trips);
  const costPo = completed ? 0 : caravanLegCost(dailyCost, legDays);
  const deduction = deductCoins(active.data.coins, costPo);
  let arrivalShort = "—";
  let arrivalFull = "—";
  if (!completed && legDays > 0) {
    const arrival = shiftCalendarDate(config, date, legDays * config.hoursPerDay * 60);
    const formatted = formatDate(config, arrival);
    arrivalShort = `${formatted.date} · ${formatted.yearLabel} · ${formatted.time}`;
    arrivalFull = formatted.full;
  }
  return {
    active: true,
    completed,
    totalStops,
    nextStop: stopIndex,
    completedStops: completed ? totalStops : stopIndex - 1,
    nextLegKm: completed ? 0 : legKm,
    nextLegDays: completed ? 0 : legDays,
    nextLegDurationLabel: completed ? "—" : formatDurationDays(legDays, config.hoursPerDay),
    nextLegCostPo: costPo,
    nextLegCostPerDay: dailyCost,
    nextLegCostSource: source,
    sufficient: deduction.sufficient,
    shortfallPo: deduction.shortfallPo,
    nextArrivalShort: arrivalShort,
    nextArrivalFull: arrivalFull,
    caravanTokenId: route.caravanTokenId,
    caravanName: active.name,
    canConfirm: !completed && isGM && Boolean(active.tokenId)
  };
}

let savedRoutesCache: { list: SavedRoute[]; at: number } | null = null;
let activeRouteId = "";
let routesNotice = "";
let activeRouteSaveTimer: number | null = null;

function cancelActiveRouteAutosave(): void {
  if (activeRouteSaveTimer !== null) {
    window.clearTimeout(activeRouteSaveTimer);
    activeRouteSaveTimer = null;
  }
}

/** Mantém a rota aberta sincronizada na metadata enquanto o usuário continua o traçado. */
function scheduleActiveRouteSnapshot(): void {
  if (!activeRouteId) return;
  cancelActiveRouteAutosave();
  activeRouteSaveTimer = window.setTimeout(() => {
    activeRouteSaveTimer = null;
    void updateActiveSavedRouteSnapshot();
  }, 180);
}

function normalizeSavedRoutes(raw: unknown): SavedRoute[] {
  if (!Array.isArray(raw)) return [];
  const routes: SavedRoute[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    const pointsRaw = Array.isArray(record.points) ? record.points : [];
    const points: Pt[] = [];
    for (const point of pointsRaw) {
      const p = point as { x?: unknown; y?: unknown } | null;
      const x = Number(p?.x);
      const y = Number(p?.y);
      if (Number.isFinite(x) && Number.isFinite(y)) points.push({ x, y });
    }
    if (points.length < 2) continue;
    const now = Date.now();
    routes.push({
      id: String(record.id || `route_${now}_${Math.random().toString(36).slice(2, 7)}`),
      name: String(record.name || "Rota").trim().slice(0, 60) || "Rota",
      points,
      distanceKm: Math.max(0, Number(record.distanceKm) || 0),
      createdAt: Number(record.createdAt) || now,
      updatedAt: Number(record.updatedAt) || now
    });
  }
  return routes;
}

async function readSavedRoutes(force = false): Promise<SavedRoute[]> {
  if (!force && savedRoutesCache && Date.now() - savedRoutesCache.at < 2000) return savedRoutesCache.list;
  let list: SavedRoute[] = [];
  try {
    const meta = await OBR.room.getMetadata();
    list = normalizeSavedRoutes(await readScopedRoomValue(ROUTES_KEY, meta as Record<string, unknown>));
  } catch {
    list = savedRoutesCache?.list || [];
  }
  savedRoutesCache = { list, at: Date.now() };
  return list;
}

function currentRoutePoints(): Pt[] {
  if (!rulerMeasure || rulerMeasure.points.length < 2) return [];
  return rulerMeasure.points.map(point => ({ x: point.x, y: point.y }));
}

function currentRouteDistanceKm(points: Pt[]): number {
  try {
    const live = liveRouteAnalysis(points);
    if (live && Number.isFinite(live.distanceKm)) return live.distanceKm;
  } catch { /* usa o último payload */ }
  return lastRulerPayload?.hasMeasurement ? Number(lastRulerPayload.distanceKm) || 0 : 0;
}

async function saveActiveRoute(name: string): Promise<boolean> {
  const points = currentRoutePoints();
  if (points.length < 2) {
    routesNotice = "Marque ao menos dois pontos na régua para salvar a rota.";
    scheduleRulerRecompute(0);
    return false;
  }
  let stored: SavedRoute[] = [];
  try {
    const meta = await OBR.room.getMetadata();
    stored = normalizeSavedRoutes(await readScopedRoomValue(ROUTES_KEY, meta as Record<string, unknown>));
  } catch {
    stored = savedRoutesCache?.list ? [...savedRoutesCache.list] : [];
  }
  const now = Date.now();
  const requestedName = String(name || "").trim().slice(0, 60);
  const activeIndex = activeRouteId ? stored.findIndex(route => route.id === activeRouteId) : -1;
  const cleanName = requestedName || (activeIndex >= 0 ? stored[activeIndex].name : `Rota ${stored.length + 1}`);
  const distanceKm = currentRouteDistanceKm(points);
  const existingIndex = activeIndex >= 0
    ? activeIndex
    : stored.findIndex(route => route.name.toLocaleLowerCase("pt-BR") === cleanName.toLocaleLowerCase("pt-BR"));
  let saved: SavedRoute;
  if (existingIndex >= 0) {
    saved = { ...stored[existingIndex], name: cleanName, points, distanceKm, updatedAt: now };
    stored[existingIndex] = saved;
  } else {
    saved = {
      id: `route_${now}_${Math.random().toString(36).slice(2, 7)}`,
      name: cleanName,
      points,
      distanceKm,
      createdAt: now,
      updatedAt: now
    };
    stored.push(saved);
  }
  try {
    await writeScopedRoomValue(ROUTES_KEY, stored, Math.max(Date.now(), now + 1));
  } catch {
    routesNotice = "Não foi possível salvar a rota na metadata da sala.";
    scheduleRulerRecompute(0);
    return false;
  }
  savedRoutesCache = { list: stored, at: Date.now() };
  activeRouteId = saved.id;
  const distanceLabel = distanceKm > 0 ? `, ${fmtDistanceSmart(distanceKm)}` : "";
  routesNotice = `Rota "${cleanName}" salva (${points.length} ponto(s)${distanceLabel}).`;
  scheduleRulerRecompute(0);
  return true;
}

async function pauseActiveRoute(name: string): Promise<void> {
  if (!rulerMeasure || rulerMeasure.points.length < 2) {
    routesNotice = "Nada para parar: marque ao menos dois pontos na régua.";
    scheduleRulerRecompute(0);
    return;
  }
  const fallbackName = (() => {
    if (name && name.trim()) return name.trim();
    const list = savedRoutesCache?.list || [];
    return list.find(route => route.id === activeRouteId)?.name || `Rota ${list.length + 1}`;
  })();
  // Fixa o traço no mapa e guarda os pontos para retomar depois.
  await finalizeMeasurement(false);
  const ok = await saveActiveRoute(fallbackName);
  if (ok) {
    saveRouteButtonSaved = true;
    await syncSaveRouteButton();
  }
  routesNotice = `Rota "${fallbackName}" parada e guardada. Use Retomar para continuar de onde parou.`;
  scheduleRulerRecompute(0);
}

async function resumeSavedRoute(routeId: string): Promise<void> {
  const routes = await readSavedRoutes(true);
  const route = routes.find(entry => entry.id === routeId);
  if (!route || route.points.length < 2) {
    routesNotice = "Rota não encontrada para retomar.";
    scheduleRulerRecompute(0);
    return;
  }
  previewGeneration++;
  stopPreviewInteraction();
  persistedPreviewLineId = "";
  previewRouteKey = newPreviewRouteKey();
  rulerActive = true;
  rulerMeasure = { points: route.points.map(point => ({ x: point.x, y: point.y })), measuring: true };
  pointerWorld = null;
  draggingMeasure = false;
  activeRouteId = route.id;
  routesNotice = `Rota "${route.name}" reaberta na régua com ${route.points.length} ponto(s). Clique no mapa para continuar dali.`;
  await removeSaveRouteButton();
  try { await removePersistedPreviewItems(previewRouteKey); } catch { /* ignora */ }
  const last = rulerMeasure.points[rulerMeasure.points.length - 1];
  void syncMeasureButtons(last, true);
  void ensurePreviewInteraction();
  renderPreviewNow();
  void runRulerRecompute();
  void activateTravelMeasureMode();
}

async function deleteSavedRoute(routeId: string): Promise<void> {
  let stored: SavedRoute[] = [];
  try {
    const meta = await OBR.room.getMetadata();
    stored = normalizeSavedRoutes(await readScopedRoomValue(ROUTES_KEY, meta as Record<string, unknown>));
  } catch {
    routesNotice = "Não foi possível ler as rotas salvas.";
    scheduleRulerRecompute(0);
    return;
  }
  const target = stored.find(route => route.id === routeId);
  if (!target) {
    routesNotice = "Rota não encontrada.";
    scheduleRulerRecompute(0);
    return;
  }
  const next = stored.filter(route => route.id !== routeId);
  try {
    await writeScopedRoomValue(ROUTES_KEY, next, Date.now());
  } catch {
    routesNotice = "Não foi possível excluir a rota da sala.";
    scheduleRulerRecompute(0);
    return;
  }
  savedRoutesCache = { list: next, at: Date.now() };
  if (activeRouteId === routeId) {
    activeRouteId = "";
    saveRouteButtonSaved = false;
    void syncSaveRouteButton();
  }
  routesNotice = `Rota "${target.name}" excluída.`;
  scheduleRulerRecompute(0);
}

async function syncMeasureButtons(point: Pt, create = false): Promise<void> {
  if (!OBR.scene?.local) return;
  const keepId = keepButtonId();
  const cancelId = cancelButtonId();
  // Botões menores e ancorados no ponto inicial da rota (v0.23.0).
  const anchor = rulerMeasure?.points?.[0] || point;
  const keepPos = { x: anchor.x - 30, y: anchor.y - 28 };
  const cancelPos = { x: anchor.x + 30, y: anchor.y - 28 };
  try {
    if (create || !keepButtonReady || !cancelButtonReady) {
      const keep = buildLabel()
        .id(keepId)
        .name("Régua de Viagem — concluir rota")
        .layer("CONTROL")
        .position(keepPos)
        .plainText("✅")
        .fontSize(20)
        .pointerHeight(0)
        .pointerWidth(0)
        .build();
      const cancel = buildLabel()
        .id(cancelId)
        .name("Régua de Viagem — cancelar rota")
        .layer("CONTROL")
        .position(cancelPos)
        .plainText("🗑️")
        .fontSize(20)
        .pointerHeight(0)
        .pointerWidth(0)
        .build();
      try { await OBR.scene.local.deleteItems([keepId, cancelId]); } catch { /* ainda não existe */ }
      await OBR.scene.local.addItems([keep, cancel]);
      keepButtonReady = true;
      cancelButtonReady = true;
    } else {
      await OBR.scene.local.updateItems([keepId, cancelId], (drafts) => {
        for (const draft of drafts) {
          draft.position = draft.id === keepId ? keepPos : cancelPos;
        }
      });
    }
  } catch (error) {
    keepButtonReady = false;
    cancelButtonReady = false;
    console.error("[Cicatrizes] Não foi possível posicionar os botões da régua:", error);
  }
}

async function removeMeasureButtons(): Promise<void> {
  const had = keepButtonReady || cancelButtonReady;
  keepButtonReady = false;
  cancelButtonReady = false;
  if (!had) return;
  try {
    if (OBR.scene?.local) await OBR.scene.local.deleteItems([keepButtonId(), cancelButtonId()]);
  } catch { /* ignora */ }
}

/** Remove o botão "Salvar rota" exibido no mapa após concluir uma rota (v0.23.1). */
async function removeSaveRouteButton(): Promise<void> {
  const had = saveRouteButtonReady || saveRouteButtonSaved;
  saveRouteButtonReady = false;
  saveRouteButtonSaved = false;
  if (!had) return;
  try {
    if (OBR.scene?.local) await OBR.scene.local.deleteItems([saveRouteButtonId()]);
  } catch { /* ignora */ }
}

/** Exibe no mapa a opção "Salvar rota" enquanto a rota concluída está ativa. */
async function syncSaveRouteButton(): Promise<void> {
  if (!OBR.scene?.local) return;
  const points = rulerActive && rulerMeasure && !rulerMeasure.measuring ? currentRoutePoints() : [];
  if (points.length < 2) {
    await removeSaveRouteButton();
    return;
  }
  const last = points[points.length - 1];
  const pos = { x: last.x, y: last.y - 62 };
  const text = saveRouteButtonSaved ? "✅ Rota salva" : "💾 Salvar rota";
  const id = saveRouteButtonId();
  try {
    if (saveRouteButtonReady) {
      await OBR.scene.local.updateItems([id], (drafts) => {
        for (const draft of drafts) {
          draft.position = pos;
          const label = draft as unknown as { text?: { plainText?: string } };
          if (label.text) label.text.plainText = text;
        }
      });
    } else {
      const button = buildLabel()
        .id(id)
        .name("Régua de Viagem — salvar rota")
        .layer("CONTROL")
        .position(pos)
        .plainText(text)
        .fontFamily("Inter")
        .fontSize(20)
        .fontWeight(700)
        .fillColor("#fff3cf")
        .backgroundColor("#3a2a12")
        .backgroundOpacity(0.95)
        .cornerRadius(8)
        .padding(6)
        .pointerDirection("DOWN")
        .pointerWidth(8)
        .pointerHeight(8)
        .build();
      try { await OBR.scene.local.deleteItems([id]); } catch { /* ainda não existe */ }
      await OBR.scene.local.addItems([button]);
      saveRouteButtonReady = true;
    }
  } catch (error) {
    saveRouteButtonReady = false;
    console.error("[Cicatrizes] Não foi possível desenhar o botão de salvar rota:", error);
  }
}

/** Salva a rota concluída diretamente pelo botão do mapa, sem abrir o painel. */
async function saveRouteFromMap(): Promise<void> {
  if (!rulerMeasure || rulerMeasure.measuring || rulerMeasure.points.length < 2) return;
  const ok = await saveActiveRoute("");
  if (ok) {
    saveRouteButtonSaved = true;
    await syncSaveRouteButton();
    if (routesNotice) void OBR.notification.show(routesNotice, "SUCCESS");
  } else {
    if (routesNotice) void OBR.notification.show(routesNotice, "ERROR");
    scheduleRulerRecompute(0);
  }
}

async function removeCaravanConfirmButton(): Promise<void> {
  const had = caravanConfirmButtonReady;
  caravanConfirmButtonReady = false;
  if (!had) return;
  try {
    if (OBR.scene?.local) await OBR.scene.local.deleteItems([caravanConfirmButtonId()]);
  } catch { /* ignora */ }
}

async function syncCaravanConfirmButton(): Promise<void> {
  const route = caravanRouteState;
  const show = rulerActive
    && rulerRole === "GM"
    && Boolean(route)
    && route!.nextStopIndex >= 1
    && route!.nextStopIndex < route!.points.length
    && !route!.completed
    && Boolean(OBR.scene?.local);
  if (!show || !route) {
    await removeCaravanConfirmButton();
    return;
  }
  const stop = route.points[route.nextStopIndex];
  const totalStops = route.points.length - 1;
  const text = `✅ Confirmar viagem (${route.nextStopIndex}/${totalStops})`;
  const pos = { x: stop.x, y: stop.y - 72 };
  try {
    if (caravanConfirmButtonReady) {
      await OBR.scene.local.updateItems([caravanConfirmButtonId()], (drafts) => {
        for (const draft of drafts) {
          draft.position = pos;
          const label = draft as unknown as { text?: { plainText?: string } };
          if (label.text) label.text.plainText = text;
        }
      });
    } else {
      const button = buildLabel()
        .id(caravanConfirmButtonId())
        .name("Caravana — confirmar viagem")
        .layer("CONTROL")
        .position(pos)
        .plainText(text)
        .fontFamily("Inter")
        .fontSize(24)
        .fontWeight(800)
        .fillColor("#eafff0")
        .backgroundColor("#143a22")
        .backgroundOpacity(0.96)
        .cornerRadius(9)
        .padding(8)
        .pointerDirection("DOWN")
        .pointerWidth(10)
        .pointerHeight(10)
        .build();
      try { await OBR.scene.local.deleteItems([caravanConfirmButtonId()]); } catch { /* ainda não existe */ }
      await OBR.scene.local.addItems([button]);
      caravanConfirmButtonReady = true;
    }
  } catch (error) {
    caravanConfirmButtonReady = false;
    console.error("[Cicatrizes] Não foi possível desenhar o botão de confirmar viagem:", error);
  }
}

/** Cria a rota da caravana a partir dos pontos concluídos na régua. */
async function beginCaravanRoute(): Promise<void> {
  const seq = ++caravanRouteBuildSeq;
  if (rulerRole !== "GM") return;
  if (!rulerMeasure || rulerMeasure.measuring || rulerMeasure.points.length < 2) return;
  const points = rulerMeasure.points.map(point => ({ x: point.x, y: point.y }));
  try {
    const meta = await OBR.room.getMetadata().catch(() => ({} as Record<string, unknown>));
    const { active } = await resolveActiveCaravan(meta, true);
    if (seq !== caravanRouteBuildSeq) return;
    if (!active) return;
    const grid = await readGridInfo();
    if (!grid.ok) return;
    const segmentPairs: Array<[Pt, Pt]> = [];
    for (let i = 1; i < points.length; i++) segmentPairs.push([points[i - 1], points[i]]);
    const gridDistances = await Promise.all(segmentPairs.map(async ([a, b]) => {
      try { return Number(await OBR.scene.grid.getDistance(a, b)) || 0; } catch { return 0; }
    }));
    const segmentKms = gridDistances.map(distance => Math.max(0, distance * grid.metersPerUnit) / 1000);
    const totalKm = segmentKms.reduce((sum, km) => sum + km, 0);
    if (!(totalKm > 0.00001)) return;
    const settings = normalizeSettings(await readScopedRoomValue(SETTINGS_KEY, meta));
    const customPaces = normalizeCustomPaces(await readScopedRoomValue(PACES_KEY, meta));
    const travelRaw = await readScopedRoomValue(TRAVEL_KEY, meta) as { trips?: TripLike[] } | undefined;
    const trips = Array.isArray(travelRaw?.trips) ? travelRaw!.trips! : [];
    const activeTrip = trips.find(trip => Boolean(trip) && trip.status !== "completed" && Number(trip.totalKm) > 0 && Number(trip.coveredKm) < Number(trip.totalKm)) || null;
    let paceId: string = normalizePaceId(settings.pace, customPaces);
    let baseTerrain: TerrainLevel = settings.terrain;
    if (activeTrip && settings.followTrip) {
      paceId = normalizePaceId(activeTrip.pace, customPaces);
      baseTerrain = activeTrip.terrain === "difficult" || activeTrip.terrain === "very-difficult" ? activeTrip.terrain : "normal";
    }
    const paceKm = findPace(paceId, customPaces).kmPerDay;
    let zoneItems: Item[] = [];
    try {
      if (await OBR.scene.isReady()) {
        zoneItems = await OBR.scene.items.getItems(item => Boolean(item.metadata?.[TERRAIN_KEY]));
      }
    } catch { zoneItems = []; }
    const zones = buildTerrainZones(zoneItems);
    const legDays = segmentKms.map((km, index) => analyzeRoutePolyline([points[index], points[index + 1]], [km], baseTerrain, paceKm, zones).weightedDays);
    if (seq !== caravanRouteBuildSeq) return;
    if (!rulerMeasure || rulerMeasure.measuring || rulerMeasure.points.length !== points.length) return;
    caravanRouteState = {
      id: crypto.randomUUID(),
      caravanTokenId: active.tokenId,
      points,
      legKm: segmentKms,
      legDays,
      nextStopIndex: 1,
      completed: false,
      pace: paceId,
      terrain: baseTerrain,
      createdAt: Date.now()
    };
    lastCaravanNotice = `Rota pronta para ${active.name}: ${segmentKms.length === 1 ? "1 parada" : `${segmentKms.length} paradas`}. Confirme cada parada no mapa ou aqui no painel.`;
    await syncCaravanConfirmButton();
    await runRulerRecompute();
  } catch (error) {
    console.error("[Cicatrizes] Não foi possível preparar a rota da caravana:", error);
  }
}

/** Confirma a próxima parada: move a caravana, desconta o custo e faz o calendário avançar. */
async function confirmCaravanLeg(): Promise<boolean> {
  if (rulerRole !== "GM") {
    lastCaravanNotice = "Somente o Mestre pode confirmar a viagem da caravana.";
    void OBR.notification.show(lastCaravanNotice, "WARNING");
    return false;
  }
  const route = caravanRouteState;
  if (!route || route.completed) return false;
  const stopIndex = route.nextStopIndex;
  if (stopIndex < 1 || stopIndex >= route.points.length) return false;
  const stopPoint = route.points[stopIndex];
  const legKm = route.legKm[stopIndex - 1] || 0;
  const legDays = route.legDays[stopIndex - 1] || 0;
  try {
    if (!(await OBR.scene.isReady())) throw new Error("A cena ainda não está pronta.");
    const token = (await OBR.scene.items.getItems(item => item.id === route.caravanTokenId))[0];
    if (!token) throw new Error("O token da caravana não está mais na cena.");
    const data = normalizeCaravanData(token.metadata[CARAVAN_DATA_KEY], token.id, token.name || "Caravana do grupo");
    const meta = await OBR.room.getMetadata().catch(() => ({} as Record<string, unknown>));
    const travelRaw = await readScopedRoomValue(TRAVEL_KEY, meta) as { trips?: TripLike[] } | undefined;
    const trips = Array.isArray(travelRaw?.trips) ? travelRaw!.trips! : [];
    const entry: CaravanEntry = { tokenId: token.id, name: token.name || data.name || "Caravana do grupo", data, position: stopPoint };
    const { dailyCost } = effectiveCaravanDailyCost(entry, trips);
    const costPo = caravanLegCost(dailyCost, legDays);
    const paid = payCaravanCost(data, costPo);
    const paidData = paid.data;
    await OBR.scene.items.updateItems([token.id], (drafts) => {
      for (const draft of drafts) {
        draft.position = { x: stopPoint.x, y: stopPoint.y };
        draft.metadata[CARAVAN_KEY] = true;
        draft.metadata[CARAVAN_DATA_KEY] = paidData;
      }
    });
    const applied = (await OBR.scene.items.getItems(item => item.id === token.id))[0];
    if (applied) {
      const appliedData = normalizeCaravanData(applied.metadata[CARAVAN_DATA_KEY], applied.id, token.name || "Caravana do grupo");
      if (appliedData.updatedAt !== paidData.updatedAt) {
        throw new Error("O Owlbear não confirmou a gravação da caravana.");
      }
    }
    caravanCache = null;
    const calendar = await loadCalendarForRuler();
    const config = calendar.config;
    let arrivalLabel = "";
    if (legDays > 0) {
      const minutes = Math.max(1, Math.round(legDays * config.hoursPerDay * config.minutesPerHour));
      const advanced = await advanceRoomCalendar(minutes);
      arrivalLabel = formatDate(advanced.config, advanced.date).full;
    }
    route.nextStopIndex = stopIndex + 1;
    route.completed = route.nextStopIndex >= route.points.length;
    const totalStops = route.points.length - 1;
    const parts: string[] = [];
    if (costPo > 0) {
      parts.push(paid.result.sufficient
        ? `Caixa: -${formatPo(paid.result.paidPo)} PO`
        : `Caixa insuficiente: pagos ${formatPo(paid.result.paidPo)} PO, faltaram ${formatPo(paid.result.shortfallPo)} PO`);
    } else {
      parts.push("Sem custo diário configurado");
    }
    if (legDays > 0) parts.push(`Calendário avançou ${formatDurationDays(legDays, config.hoursPerDay)}`);
    const endText = route.completed
      ? "Destino final alcançado!"
      : `Próxima parada: ${route.nextStopIndex} de ${totalStops}.`;
    lastCaravanNotice = `${data.name}: parada ${stopIndex} de ${totalStops} confirmada (${fmtDistanceSmart(legKm)}; ${parts.join(" · ")}).${arrivalLabel ? ` Chegada: ${arrivalLabel}.` : ""} ${endText}`;
    void OBR.notification.show(lastCaravanNotice, paid.result.sufficient ? "SUCCESS" : "WARNING");
    await syncCaravanConfirmButton();
    await runRulerRecompute();
    return true;
  } catch (error) {
    console.error("[Cicatrizes] Falha ao confirmar parada da caravana:", error);
    lastCaravanNotice = error instanceof Error ? error.message : "Falha ao confirmar viagem da caravana.";
    void OBR.notification.show(lastCaravanNotice, "ERROR");
    await runRulerRecompute();
    return false;
  }
}

async function cancelCaravanRoute(): Promise<void> {
  if (!caravanRouteState) return;
  caravanRouteState = null;
  caravanRouteBuildSeq++;
  lastCaravanNotice = "Rota da caravana dispensada sem mover o token.";
  await removeCaravanConfirmButton();
  await runRulerRecompute();
}

async function setActiveCaravan(tokenId: string): Promise<void> {
  localCaravanSelection = tokenId || "";
  if (caravanRouteState && caravanRouteState.caravanTokenId !== tokenId) {
    caravanRouteState = null;
    lastCaravanNotice = "Caravana ativa alterada: rota anterior dispensada.";
    await removeCaravanConfirmButton();
  }
  if (rulerRole === "GM") {
    try { await OBR.room.setMetadata({ [CARAVAN_ACTIVE_KEY]: localCaravanSelection }); } catch { /* jogador/erro */ }
  }
  caravanCache = null;
  await runRulerRecompute();
}

async function readGridInfo(useCache = false): Promise<GridInfo> {
  if (useCache && gridCache && Date.now() - gridCache.at < 900) return gridCache.info;
  let info: GridInfo;
  let dpi = 0;
  let measurement = "CHEBYSHEV";
  try {
    const [scale, dpiRaw, measurementRaw] = await Promise.all([
      OBR.scene.grid.getScale(),
      Promise.resolve().then(() => OBR.scene.grid.getDpi()).catch(() => 0),
      Promise.resolve().then(() => OBR.scene.grid.getMeasurement()).catch(() => "CHEBYSHEV")
    ]);
    dpi = Number(dpiRaw) || 0;
    measurement = String(measurementRaw || "CHEBYSHEV").toUpperCase();
    const multiplier = Number(scale?.parsed?.multiplier) || 0;
    const unitRaw = String(scale?.parsed?.unit || "").trim();
    const unit = unitRaw.toLowerCase().replace(/\s+/g, "");
    const factor = UNIT_FACTORS[unit];
    const rawLabel = String(scale?.raw || `${multiplier || "?"} ${unitRaw}`.trim());
    if (!multiplier || factor === undefined) {
      info = {
        ok: false,
        metersPerUnit: 0,
        label: rawLabel,
        error: `A escala da grade (${rawLabel || "não definida"}) não pôde ser convertida em km. Ajuste a escala da cena para metros ou pés (ex.: 1,5 m ou 5 pés).`
      };
    } else {
      const metersPerUnit = multiplier * factor;
      info = {
        ok: true,
        metersPerUnit,
        label: `${rawLabel} → 1 unidade da grade = ${metersPerUnit.toLocaleString("pt-BR", { maximumFractionDigits: 3 })} m`,
        error: ""
      };
    }
  } catch {
    info = { ok: false, metersPerUnit: 0, label: "—", error: "Não foi possível ler a escala da grade da cena." };
  }
  gridSync = {
    ok: info.ok,
    metersPerUnit: info.metersPerUnit,
    dpi,
    measurement,
    label: info.label,
    error: info.error
  };
  gridCache = { info, at: Date.now() };
  return info;
}

/** Distância local (em unidades da grade) usando a mesma regra do Owlbear. */
function localGridUnits(a: Pt, b: Pt): number | null {
  if (!gridSync?.ok || !(gridSync.dpi > 0)) return null;
  const dx = Math.abs((Number(b.x) || 0) - (Number(a.x) || 0)) / gridSync.dpi;
  const dy = Math.abs((Number(b.y) || 0) - (Number(a.y) || 0)) / gridSync.dpi;
  const measurement = gridSync.measurement;
  if (measurement === "EUCLIDEAN") return Math.hypot(dx, dy);
  if (measurement === "MANHATTAN") return dx + dy;
  if (measurement === "ALTERNATING") {
    const max = Math.max(dx, dy);
    const min = Math.min(dx, dy);
    return max + Math.floor(min / 2);
  }
  return Math.max(dx, dy);
}

/** Análise síncrona da rota atual para o rótulo da prévia (sem esperar o SDK). */
function liveRouteAnalysis(points: Pt[]): { distanceKm: number; days: number; hoursPerDay: number } | null {
  if (!gridSync?.ok || !liveRulerContext || points.length < 2) return null;
  const segmentKms: number[] = [];
  let distanceKm = 0;
  for (let i = 1; i < points.length; i++) {
    const units = localGridUnits(points[i - 1], points[i]);
    if (units === null) return null;
    const km = Math.max(0, units * gridSync.metersPerUnit) / 1000;
    segmentKms.push(km);
    distanceKm += km;
  }
  if (!(distanceKm > 0.00001)) return null;
  const analysis = analyzeRoutePolyline(
    points,
    segmentKms,
    liveRulerContext.baseTerrain,
    liveRulerContext.paceKm,
    liveRulerContext.zones
  );
  return { distanceKm: analysis.distanceKm, days: analysis.weightedDays, hoursPerDay: liveRulerContext.hoursPerDay };
}

function buildTripPayload(trip: TripLike | null, distanceKm: number): RulerPayload["trip"] {
  if (!trip) return null;
  const totalKm = Math.max(0, Number(trip.totalKm) || 0);
  const coveredKm = Math.min(totalKm, Math.max(0, Number(trip.coveredKm) || 0));
  const remainingKm = Math.max(0, totalKm - coveredKm);
  return {
    name: `${trip.origin || "Origem"} → ${trip.destination || "Destino"}`,
    remainingKm,
    totalKm,
    coveredKm,
    diffKm: distanceKm - remainingKm,
    statusLabel: trip.status === "paused" ? "Pausada" : "Em andamento"
  };
}

async function computeRulerPayload(): Promise<RulerPayload> {
  const isGM = rulerRole === "GM";
  let config: CalendarConfig = DEFAULT_CONFIG;
  let date: CampaignDate = { ...DEFAULT_DATE };
  try {
    const calendar = await loadCalendarForRuler();
    config = calendar.config;
    date = calendar.date;
  } catch {
    /* usa o calendário Onairad padrão se os metadados da sala ainda não estiverem disponíveis */
  }
  const startFormatted = formatDate(config, date);

  let meta: Record<string, unknown> = {};
  try { meta = await OBR.room.getMetadata(); } catch { meta = {}; }
  const settings = normalizeSettings(await readScopedRoomValue(SETTINGS_KEY, meta));
  rulerSettings = settings;
  const customPaces = normalizeCustomPaces(await readScopedRoomValue(PACES_KEY, meta));
  const availablePaces = allPaceOptions(customPaces);
  const travelRaw = await readScopedRoomValue(TRAVEL_KEY, meta) as { trips?: TripLike[] } | undefined;
  const trips = Array.isArray(travelRaw?.trips) ? travelRaw!.trips! : [];
  const activeTrip = trips.find(trip => trip && trip.status !== "completed" && Number(trip.totalKm) > 0 && Number(trip.coveredKm) < Number(trip.totalKm)) || null;
  const savedRoutes = await readSavedRoutes();
  const activeSavedRoute = activeRouteId ? savedRoutes.find(route => route.id === activeRouteId) || null : null;
  const { list: caravanList, active: activeCaravan } = await resolveActiveCaravan(meta);
  const caravanPayload = buildCaravanPayload(caravanList, activeCaravan);
  const caravanRoutePayload = buildCaravanRoutePayload(caravanRouteState, activeCaravan, config, date, trips, isGM);

  let paceId: string = normalizePaceId(settings.pace, customPaces);
  let baseTerrain: TerrainLevel = settings.terrain;
  let paceSource = "Ritmo do grupo definido pelo Mestre";
  if (activeTrip) {
    const tripPace = normalizePaceId(activeTrip.pace, customPaces);
    const tripTerrain: TerrainLevel = activeTrip.terrain === "difficult" || activeTrip.terrain === "very-difficult" ? activeTrip.terrain : "normal";
    if (settings.followTrip) {
      paceId = tripPace;
      baseTerrain = tripTerrain;
      paceSource = "Ritmo e terreno da expedição ativa";
    } else {
      paceSource = "Ritmo escolhido pelo Mestre (ignorando a expedição ativa)";
    }
  }
  const paceOption = findPace(paceId, customPaces);
  const paceKm = paceOption.kmPerDay;
  const measuringNow = rulerMeasure?.measuring === true;

  const grid = await readGridInfo(measuringNow);
  const base: RulerPayload = {
    active: rulerActive,
    measuring: measuringNow,
    hasMeasurement: false,
    distanceKm: 0,
    gridLabel: grid.label,
    gridError: grid.error,
    settings: { ...settings, pace: paceId },
    paces: availablePaces,
    isGM,
    startDateFull: startFormatted.full,
    startDateShort: `${startFormatted.date} · ${startFormatted.yearLabel} · ${startFormatted.time}`,
    pace: paceId,
    paceKmDay: paceKm * TERRAIN_FACTOR[baseTerrain],
    paceLabel: paceOption.name,
    terrain: baseTerrain,
    terrainLabel: TERRAIN_LABEL[baseTerrain],
    paceSource,
    days: 0,
    durationLabel: "—",
    arrivalLabel: "—",
    arrivalShort: "—",
    terrainKm: { normal: 0, difficult: 0, veryDifficult: 0 },
    zones: [],
    trip: buildTripPayload(activeTrip, 0),
    risks: { enabled: settings.risksEnabled, factors: [], checks: 0, chance: settings.riskChance, expected: 0, days: [] },
    caravan: caravanPayload,
    caravanRoute: caravanRoutePayload,
    caravanNotice: lastCaravanNotice,
    savedRoutes: savedRoutes.map(route => ({
      id: route.id,
      name: route.name,
      pointsCount: route.points.length,
      distanceKm: route.distanceKm,
      updatedAt: route.updatedAt,
      active: route.id === activeRouteId
    })),
    activeRoute: activeSavedRoute
      ? { id: activeSavedRoute.id, name: activeSavedRoute.name, pointCount: activeSavedRoute.points.length }
      : null,
    routesNotice,
    updatedAt: Date.now()
  };

  if (!grid.ok || !rulerMeasure) return base;
  const measurePoints = activeMeasurePoints().filter(point => Number.isFinite(point.x) && Number.isFinite(point.y));

  // Zonas de terreno: lidas antes da checagem de quantidade de pontos para que
  // o contexto síncrono da prévia (rótulo instantâneo) já fique atualizado.
  let zoneItems: Item[] = [];
  try {
    if (measuringNow && zonesCache && Date.now() - zonesCache.at < 350) {
      zoneItems = zonesCache.items;
    } else if (await OBR.scene.isReady()) {
      zoneItems = await OBR.scene.items.getItems(item => Boolean(item.metadata?.[TERRAIN_KEY]));
      zonesCache = { items: zoneItems, at: Date.now() };
    }
  } catch {
    zoneItems = [];
  }
  const zones = buildTerrainZones(zoneItems);
  liveRulerContext = { paceKm, baseTerrain, hoursPerDay: config.hoursPerDay, zones };

  if (measurePoints.length < 2) return { ...base, pointCount: measurePoints.length };

  // Soma a distância de cada segmento pela grade da cena (respeita o tipo de
  // medição da cena: Chebyshev, Euclidiana etc.) para suportar rotas em zigzag.
  // As consultas rodam em paralelo para manter a prévia fluida durante o arraste.
  const segmentPairs: Array<[Pt, Pt]> = [];
  for (let i = 1; i < measurePoints.length; i++) segmentPairs.push([measurePoints[i - 1], measurePoints[i]]);
  const gridDistances = await Promise.all(segmentPairs.map(async ([a, b]) => {
    try {
      return Number(await OBR.scene.grid.getDistance(a, b)) || 0;
    } catch {
      return 0;
    }
  }));
  const segmentKms: number[] = [];
  let distanceKm = 0;
  for (const gridDistance of gridDistances) {
    const segmentKm = Math.max(0, gridDistance * grid.metersPerUnit) / 1000;
    segmentKms.push(segmentKm);
    distanceKm += segmentKm;
  }
  if (!(distanceKm > 0.00001)) {
    return { ...base, hasMeasurement: true, pointCount: measurePoints.length, trip: buildTripPayload(activeTrip, 0), updatedAt: Date.now() };
  }

  const analysis = analyzeRoutePolyline(measurePoints, segmentKms, baseTerrain, paceKm, zones);
  const days = analysis.weightedDays;
  const arrival = shiftCalendarDate(config, date, days * config.hoursPerDay * 60);
  const arrivalFormatted = formatDate(config, arrival);
  const risks = buildRisks({
    enabled: settings.risksEnabled,
    chance: settings.riskChance,
    days,
    distanceKm,
    terrainKm: analysis.terrainKm,
    pace: paceId,
    paceKm,
    baseTerrain,
    config,
    date
  });

  return {
    ...base,
    hasMeasurement: true,
    pointCount: measurePoints.length,
    distanceKm,
    paceKmDay: paceKm * TERRAIN_FACTOR[baseTerrain],
    days,
    durationLabel: formatDurationDays(days, config.hoursPerDay),
    arrivalLabel: arrivalFormatted.full,
    arrivalShort: `${arrivalFormatted.date} · ${arrivalFormatted.yearLabel} · ${arrivalFormatted.time}`,
    terrainKm: analysis.terrainKm,
    zones: analysis.zones,
    trip: buildTripPayload(activeTrip, distanceKm),
    risks,
    updatedAt: Date.now()
  };
}

async function sendRulerPayload(): Promise<void> {
  if (!lastRulerPayload) return;
  try {
    await OBR.broadcast.sendMessage(MEASURE_CHANNEL, lastRulerPayload, { destination: "LOCAL" });
  } catch {
    /* sem popover aberto ou broadcast indisponível */
  }
}

async function runRulerRecompute(): Promise<void> {
  const seq = ++recomputeSeq;
  let payload: RulerPayload;
  try {
    payload = await computeRulerPayload();
  } catch (error) {
    console.error("[Cicatrizes] Erro ao calcular a régua:", error);
    return;
  }
  if (seq !== recomputeSeq) return;
  lastRulerPayload = payload;
  await sendRulerPayload();
  if (rulerMeasure?.measuring) renderPreviewNow();
  else if (persistedPreviewLineId) syncPersistedPreviewFromPayload();
}

function scheduleRulerRecompute(delay = 70): void {
  if (recomputeTimer !== null) window.clearTimeout(recomputeTimer);
  recomputeTimer = window.setTimeout(() => {
    recomputeTimer = null;
    void runRulerRecompute();
  }, delay);
}

async function snapPoint(point: Pt, free = false): Promise<Pt> {
  const raw = { x: Number(point.x) || 0, y: Number(point.y) || 0 };
  if (free) return raw;
  try {
    const snapped = await OBR.scene.grid.snapPosition(raw);
    if (snapped && Number.isFinite(snapped.x) && Number.isFinite(snapped.y)) return { x: snapped.x, y: snapped.y };
  } catch {
    /* usa o ponto bruto se o snap não estiver disponível */
  }
  return raw;
}

/** Pontos usados na prévia: pontos confirmados + cursor (quando medindo). */
function activeMeasurePoints(): Pt[] {
  if (!rulerMeasure) return [];
  const pts = rulerMeasure.points.slice();
  if (rulerMeasure.measuring && pointerWorld && pts.length) {
    const last = pts[pts.length - 1];
    if (!last || Math.hypot(pointerWorld.x - last.x, pointerWorld.y - last.y) > 0.5) {
      pts.push({ x: pointerWorld.x, y: pointerWorld.y });
    }
  }
  return pts;
}

/* ---------------------------------------------------------
   PRÉVIA VISUAL NO MAPA (interação local estilo Bendy Ruler)
   A linha, os pontos e o rótulo são desenhados com a API de
   interação do SDK (OBR.interaction.startItemInteraction), a
   mesma usada pela Bendy Ruler: aparece na hora para quem está
   medindo, sem idas e voltas ao scene.items a cada quadro.
   A geometria é atualizada de forma síncrona a cada clique e a
   cada movimento do mouse; só o cálculo de distância/tempo é
   assíncrono. Ao concluir, os itens finais vão para scene.items.
--------------------------------------------------------- */
let pointerWorld: Pt | null = null;
let draggingMeasure = false;
let previewRouteKey = "";
interface PreviewInteraction {
  update: (mutate: (drafts: any) => void) => [Path, Path, Path, Label];
  stop: () => void;
}
let previewInteraction: PreviewInteraction | null = null;
let previewStarting: Promise<void> | null = null;
let previewGeneration = 0;
let persistedPreviewLineId = "";

function newPreviewRouteKey(): string {
  try {
    return crypto.randomUUID().slice(0, 12);
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }
}
function previewIds(): PreviewIds {
  const owner = previewOwner();
  if (!previewRouteKey) previewRouteKey = newPreviewRouteKey();
  const base = `${EXT_ID}/ruler-${owner}-${previewRouteKey}`;
  return { line: `${base}-line`, underlay: `${base}-underlay`, markers: `${base}-markers`, label: `${base}-label` };
}
function previewMarker(): Record<string, unknown> {
  if (!previewRouteKey) previewRouteKey = newPreviewRouteKey();
  return { [PREVIEW_KEY]: { owner: previewOwner(), routeKey: previewRouteKey, updatedAt: Date.now() } };
}
function circlePathCommands(center: Pt, radius: number): PathCommand[] {
  const { x, y } = center;
  return [
    [Command.MOVE, x, y + radius],
    [Command.CONIC, x + radius, y + radius, x + radius, y, Math.PI / 4],
    [Command.CONIC, x + radius, y - radius, x, y - radius, Math.PI / 4],
    [Command.CONIC, x - radius, y - radius, x - radius, y, Math.PI / 4],
    [Command.CONIC, x - radius, y + radius, x, y + radius, Math.PI / 4]
  ];
}
/** Cria o conjunto base [contorno, rota, pontos, rótulo] na camada RULER. */
function buildPreviewBaseItems(): [Path, Path, Path, Label] {
  const ids = previewIds();
  const marker = previewMarker();
  const base = () => buildPath()
    .id("")
    .position({ x: 0, y: 0 })
    .layer("RULER")
    .commands([[Command.MOVE, 0, 0]])
    .fillOpacity(0)
    .disableHit(true)
    .metadata(marker);
  const underlay = base()
    .id(ids.underlay)
    .name("Régua de Viagem — contorno")
    .strokeColor("#140b05")
    .strokeOpacity(0.78)
    .strokeWidth(14)
    .strokeDash([])
    .build();
  const line = base()
    .id(ids.line)
    .name("Régua de Viagem — rota")
    .strokeColor("#ffc45c")
    .strokeOpacity(1)
    .strokeWidth(7)
    .strokeDash([24, 13])
    .build();
  const markers = base()
    .id(ids.markers)
    .name("Régua de Viagem — pontos")
    .fillColor("#fff3db")
    .fillOpacity(1)
    .strokeColor("#2a1606")
    .strokeOpacity(1)
    .strokeWidth(4)
    .strokeDash([])
    .build();
  const label = buildLabel()
    .id(ids.label)
    .name("Régua de Viagem — rótulo")
    .layer("RULER")
    .position({ x: 0, y: 0 })
    .plainText("…")
    .fontFamily("Inter")
    .fontSize(26)
    .fontWeight(800)
    .fillColor("#ffe6b0")
    .backgroundColor("#120a05")
    .backgroundOpacity(0.96)
    .cornerRadius(10)
    .padding(11)
    .pointerDirection("DOWN")
    .pointerWidth(12)
    .pointerHeight(12)
    .disableHit(true)
    .metadata(marker)
    .build();
  return [underlay, line, markers, label];
}
function applyPreviewVisuals(drafts: any[], committed: Pt[], all: Pt[], anchor: Pt, text: string): void {
  if (!Array.isArray(drafts)) return;
  const [underlay, line, markers, label] = drafts;
  const lineCommands: PathCommand[] = [];
  if (all.length) {
    lineCommands.push([Command.MOVE, all[0].x, all[0].y]);
    for (let i = 1; i < all.length; i++) lineCommands.push([Command.LINE, all[i].x, all[i].y]);
  } else {
    lineCommands.push([Command.MOVE, 0, 0]);
  }
  const copyCommands = () => lineCommands.map(command => command.slice()) as PathCommand[];
  if (underlay) underlay.commands = copyCommands();
  if (line) line.commands = copyCommands();
  if (markers) {
    const markerCommands: PathCommand[] = [];
    for (const point of committed) markerCommands.push(...circlePathCommands(point, 12));
    if (!markerCommands.length) markerCommands.push([Command.MOVE, 0, 0]);
    markers.commands = markerCommands;
  }
  if (label) {
    label.position = { x: anchor.x, y: anchor.y };
    if (label.text) label.text.plainText = text;
  }
}
function previewLabelText(): string {
  // Cálculo síncrono com a grade em cache e as zonas de terreno atuais:
  // o rótulo acompanha o mouse/cliques no mesmo quadro, sem esperar o SDK.
  if (rulerMeasure) {
    const points = activeMeasurePoints();
    if (points.length >= 2) {
      const live = liveRouteAnalysis(points);
      if (live) {
        const distance = fmtDistanceSmart(live.distanceKm);
        const duration = live.days > 0 ? formatDurationDays(live.days, live.hoursPerDay) : "";
        return duration ? `${distance} · ${duration}` : distance;
      }
    }
  }
  const payload = lastRulerPayload;
  if (payload?.hasMeasurement && payload.distanceKm > 0.00001) {
    const distance = fmtDistanceSmart(payload.distanceKm);
    return payload.days > 0 ? `${distance} · ${payload.durationLabel}` : distance;
  }
  if (payload?.gridError || gridSync?.error) return "Configurar escala da grade";
  return "…";
}
function previewAnchor(all: Pt[]): Pt {
  const lastPoint = all[all.length - 1] || { x: 0, y: 0 };
  const prevPoint = all.length > 1 ? all[all.length - 2] : lastPoint;
  return { x: (prevPoint.x + lastPoint.x) / 2, y: (prevPoint.y + lastPoint.y) / 2 - 34 };
}
function stopPreviewInteraction(): void {
  const active = previewInteraction;
  previewInteraction = null;
  if (active) {
    try { active.stop(); } catch { /* interação já encerrada */ }
  }
}
async function ensurePreviewInteraction(): Promise<boolean> {
  if (previewInteraction) return true;
  if (previewStarting) {
    await previewStarting;
    return Boolean(previewInteraction);
  }
  const generation = previewGeneration;
  const start = (async () => {
    try {
      if (!(await OBR.scene.isReady())) return;
      if (generation !== previewGeneration || !rulerMeasure?.points.length) return;
      const base = buildPreviewBaseItems();
      const manager = await OBR.interaction.startItemInteraction(base);
      if (generation !== previewGeneration || !rulerMeasure?.points.length) {
        try { manager[1](); } catch { /* interaction cancelada */ }
        return;
      }
      const update = manager[0] as unknown as (mutate: (drafts: any) => void) => [Path, Path, Path, Label];
      const stop = manager[1];
      previewInteraction = {
        update: (mutate) => update(mutate),
        stop: () => { try { stop(); } catch { /* interação já encerrada */ } }
      };
      renderPreviewNow();
    } catch (error) {
      console.error("[Cicatrizes] Não foi possível iniciar a prévia da régua:", error);
      previewInteraction = null;
    }
  })();
  previewStarting = start;
  try { await start; } finally { if (previewStarting === start) previewStarting = null; }
  return Boolean(previewInteraction);
}

/** Atualiza a prévia AGORA (síncrono): linha e pontos seguem o mouse em tempo real. */
function renderPreviewNow(): void {
  if (!rulerMeasure || !rulerMeasure.points.length) return;
  const committed = rulerMeasure.points.map(point => ({ x: point.x, y: point.y }));
  const all = activeMeasurePoints();
  const anchor = previewAnchor(all);
  const text = previewLabelText();
  if (previewInteraction) {
    try {
      previewInteraction.update(drafts => applyPreviewVisuals(drafts, committed, all, anchor, text));
      return;
    } catch (error) {
      console.error("[Cicatrizes] Não foi possível atualizar a prévia da régua:", error);
      stopPreviewInteraction();
    }
  }
  if (!rulerMeasure.measuring && persistedPreviewLineId) {
    void updatePersistedPreviewItems(committed, anchor, text);
  }
}

async function updatePersistedPreviewItems(committed: Pt[], anchor: Pt, text: string): Promise<void> {
  const ids = previewIds();
  try {
    await OBR.scene.items.updateItems([ids.underlay, ids.line, ids.markers, ids.label], (drafts) => {
      applyPreviewVisuals(drafts as unknown as unknown[], committed, committed, anchor, text);
    });
  } catch {
    /* itens ainda não existem ou foram removidos; o onChange recria */
  }
}

function syncPersistedPreviewFromPayload(): void {
  if (!rulerMeasure || rulerMeasure.measuring || !persistedPreviewLineId) return;
  const committed = rulerMeasure.points.map(point => ({ x: point.x, y: point.y }));
  if (committed.length < 2) return;
  void updatePersistedPreviewItems(committed, previewAnchor(committed), previewLabelText());
}

async function removePersistedPreviewItems(keepRouteKey = ""): Promise<void> {
  try {
    if (!(await OBR.scene.isReady())) return;
    const owner = previewOwner();
    const stale = await OBR.scene.items.getItems(item => {
      const meta = item.metadata?.[PREVIEW_KEY] as { owner?: string; routeKey?: string } | undefined;
      return meta?.owner === owner && (!keepRouteKey || meta.routeKey !== keepRouteKey);
    });
    if (stale.length) await OBR.scene.items.deleteItems(stale.map(item => item.id));
  } catch {
    /* ignora */
  }
}

/** Persiste a rota concluída no scene.items (como a Bendy Ruler). */
async function persistPreviewRouteNow(): Promise<void> {
  if (!rulerMeasure || rulerMeasure.points.length < 2) {
    stopPreviewInteraction();
    return;
  }
  const committed = rulerMeasure.points.map(point => ({ x: point.x, y: point.y }));
  const anchor = previewAnchor(committed);
  const text = previewLabelText();
  const ids = previewIds();
  try {
    if (!previewInteraction) {
      const ready = await ensurePreviewInteraction();
      if (!ready || !previewInteraction) return;
    }
    const live = previewInteraction;
    const items = live.update(drafts => applyPreviewVisuals(drafts, committed, committed, anchor, text));
    try { await OBR.scene.items.deleteItems([ids.underlay, ids.line, ids.markers, ids.label]); } catch { /* ainda não existe */ }
    await OBR.scene.items.addItems(items);
    persistedPreviewLineId = ids.line;
  } catch (error) {
    console.error("[Cicatrizes] Não foi possível fixar a rota da régua no mapa:", error);
  }
  stopPreviewInteraction();
}

/* ---------------------------------------------------------
   MEDIÇÃO MULTIPONTOS E MODO NA FERRAMENTA DE MEDIDA NATIVA
--------------------------------------------------------- */
function startMeasurement(point: Vector2, free = false): void {
  rulerActive = true;
  activeRouteId = "";
  cancelActiveRouteAutosave();
  caravanRouteBuildSeq++;
  if (caravanRouteState) {
    caravanRouteState = null;
    lastCaravanNotice = "Nova medição iniciada: rota anterior dispensada.";
  } else {
    lastCaravanNotice = "";
  }
  void removeCaravanConfirmButton();
  void removeSaveRouteButton();
  saveRouteButtonSaved = false;
  previewGeneration++;
  stopPreviewInteraction();
  persistedPreviewLineId = "";
  previewRouteKey = newPreviewRouteKey();
  const generation = previewGeneration;
  const raw: Pt = { x: Number(point.x) || 0, y: Number(point.y) || 0 };
  rulerMeasure = { points: [raw], measuring: true };
  pointerWorld = null;
  draggingMeasure = false;
  void removePersistedPreviewItems(previewRouteKey);
  void syncMeasureButtons(raw, true);
  void ensurePreviewInteraction();
  void snapPoint(raw, free).then(snapped => {
    if (generation !== previewGeneration || !rulerMeasure?.measuring) return;
    if (Math.hypot(snapped.x - raw.x, snapped.y - raw.y) < 0.01) return;
    rulerMeasure.points[0] = snapped;
    void syncMeasureButtons(snapped);
    renderPreviewNow();
    void runRulerRecompute();
  });
  void runRulerRecompute();
}

function addMeasurementPoint(point: Vector2, free = false): void {
  if (!rulerMeasure || !rulerMeasure.measuring) return;
  const raw: Pt = { x: Number(point.x) || 0, y: Number(point.y) || 0 };
  const pts = rulerMeasure.points;
  const last = pts[pts.length - 1];
  // Clique repetido no mesmo ponto (ex.: segundo clique do duplo clique) é ignorado.
  if (last && Math.hypot(raw.x - last.x, raw.y - last.y) < 0.75) return;
  const index = pts.push(raw) - 1;
  const generation = previewGeneration;
  pointerWorld = null;
  // Rota retomada/salva: guarda os novos pontos na metadata sem esperar o término.
  scheduleActiveRouteSnapshot();
  void syncMeasureButtons(raw);
  renderPreviewNow();
  void snapPoint(raw, free).then(snapped => {
    if (generation !== previewGeneration || !rulerMeasure?.measuring || index >= rulerMeasure.points.length) return;
    if (Math.hypot(snapped.x - raw.x, snapped.y - raw.y) < 0.01) return;
    rulerMeasure.points[index] = snapped;
    if (index === rulerMeasure.points.length - 1) {
      void syncMeasureButtons(snapped);
      renderPreviewNow();
    }
    scheduleActiveRouteSnapshot();
    void runRulerRecompute();
  });
  void runRulerRecompute();
}

async function finalizeMeasurement(buildCaravanRoute: boolean): Promise<void> {
  if (!rulerMeasure || !rulerMeasure.measuring) return;
  if (rulerMeasure.points.length < 2) return;
  cancelActiveRouteAutosave();
  rulerMeasure.measuring = false;
  pointerWorld = null;
  draggingMeasure = false;
  void removeMeasureButtons();
  // Fixa a rota no mapa imediatamente (sem esperar o recálculo do rótulo).
  await persistPreviewRouteNow();
  await updateActiveSavedRouteSnapshot();
  // v0.23.1: após confirmar a rota, oferece "Salvar rota" direto no mapa,
  // sem precisar abrir o painel/menu de rotas salvas.
  await syncSaveRouteButton();
  void runRulerRecompute();
  if (buildCaravanRoute) void beginCaravanRoute();
}

async function updateActiveSavedRouteSnapshot(): Promise<void> {
  if (!activeRouteId) return;
  const points = currentRoutePoints();
  if (points.length < 2) return;
  try {
    const meta = await OBR.room.getMetadata();
    const stored = normalizeSavedRoutes(await readScopedRoomValue(ROUTES_KEY, meta as Record<string, unknown>));
    const index = stored.findIndex(route => route.id === activeRouteId);
    if (index < 0) return;
    const now = Date.now();
    stored[index] = { ...stored[index], points, distanceKm: currentRouteDistanceKm(points), updatedAt: now };
    await writeScopedRoomValue(ROUTES_KEY, stored, Math.max(now + 1, stored[index].updatedAt));
    savedRoutesCache = { list: stored, at: now };
  } catch { /* rota salva permanece com a última versão persistida */ }
}

async function finishMeasurement(): Promise<void> {
  await finalizeMeasurement(true);
}

async function undoMeasurementPoint(): Promise<void> {
  if (!rulerMeasure || !rulerMeasure.measuring) return;
  if (rulerMeasure.points.length > 1) {
    rulerMeasure.points.pop();
    pointerWorld = null;
    const last = rulerMeasure.points[rulerMeasure.points.length - 1];
    if (last) void syncMeasureButtons(last);
    renderPreviewNow();
    scheduleActiveRouteSnapshot();
    await runRulerRecompute();
  } else {
    await clearMeasurement();
  }
}

async function clearMeasurement(): Promise<void> {
  caravanRouteBuildSeq++;
  caravanRouteState = null;
  lastCaravanNotice = "";
  activeRouteId = "";
  routesNotice = "";
  cancelActiveRouteAutosave();
  previewGeneration++;
  stopPreviewInteraction();
  rulerMeasure = null;
  pointerWorld = null;
  draggingMeasure = false;
  persistedPreviewLineId = "";
  await removeMeasureButtons();
  await removeSaveRouteButton();
  await removeCaravanConfirmButton();
  await removePersistedPreviewItems("");
  await runRulerRecompute();
}

/** Ativa a ferramenta de medida nativa e seleciona o modo Régua de Viagem. */
async function activateTravelMeasureMode(): Promise<void> {
  try {
    await OBR.tool.activateTool(MEASURE_TOOL_ID);
  } catch (error) {
    console.error("[Cicatrizes] Não foi possível ativar a ferramenta de medida nativa:", error);
  }
  try {
    await OBR.tool.activateMode(MEASURE_TOOL_ID, MODE_ID);
  } catch (error) {
    console.error("[Cicatrizes] Não foi possível ativar o modo Régua de Viagem:", error);
    await new Promise(resolve => window.setTimeout(resolve, 150));
    try {
      await OBR.tool.activateMode(MEASURE_TOOL_ID, MODE_ID);
    } catch {
      void OBR.notification.show("Abra a ferramenta de medida (régua) e escolha o modo \"Régua de Viagem (km)\".", "INFO");
    }
  }
}

async function registerRulerTool(): Promise<void> {
  const iconUrl = new URL("./icon.svg", window.location.href).href;
  await OBR.tool.createMode({
    id: MODE_ID,
    // Aparece como um modo dentro da ferramenta de medida (régua) nativa.
    icons: [{ icon: iconUrl, label: "Régua de Viagem (km)", filter: { activeTools: [MEASURE_TOOL_ID] } }],
    cursors: [{ cursor: "crosshair", filter: { activeTools: [MEASURE_TOOL_ID] } }],
    onActivate: () => {
      rulerActive = true;
      if (rulerMeasure && !rulerMeasure.measuring && !persistedPreviewLineId) {
        void persistPreviewRouteNow();
      }
      void syncSaveRouteButton();
      void syncCaravanConfirmButton();
      void runRulerRecompute();
    },
    onDeactivate: () => {
      rulerActive = false;
      draggingMeasure = false;
      pointerWorld = null;
      void removeMeasureButtons();
      void removeSaveRouteButton();
      void removeCaravanConfirmButton();
      if (rulerMeasure) {
        if (rulerMeasure.measuring) {
          if (rulerMeasure.points.length < 2) {
            void clearMeasurement();
          } else {
            void finalizeMeasurement(false);
          }
        } else if (!persistedPreviewLineId) {
          void persistPreviewRouteNow();
        }
      } else {
        previewGeneration++;
        stopPreviewInteraction();
      }
      void runRulerRecompute();
    },
    onToolClick: (_context, event) => {
      const targetId = event.target?.id;
      if (targetId) {
        if (targetId === cancelButtonId()) {
          if (rulerMeasure?.measuring) void clearMeasurement();
          return false;
        }
        if (targetId === keepButtonId()) {
          if (rulerMeasure?.measuring) void finishMeasurement();
          return false;
        }
        if (targetId === saveRouteButtonId()) {
          if (rulerMeasure && !rulerMeasure.measuring) void saveRouteFromMap();
          return false;
        }
        if (targetId === caravanConfirmButtonId()) {
          void confirmCaravanLeg();
          return false;
        }
      }
      rulerActive = true;
      if (!rulerMeasure || !rulerMeasure.measuring) {
        startMeasurement(event.pointerPosition, event.altKey);
      } else {
        addMeasurementPoint(event.pointerPosition, event.altKey);
      }
      return false;
    },
    onToolDoubleClick: () => {
      void finishMeasurement();
      return false;
    },
    onToolMove: (_context, event) => {
      if (!rulerMeasure?.measuring || draggingMeasure) return;
      pointerWorld = { x: event.pointerPosition.x, y: event.pointerPosition.y };
      // Desenha a linha até o cursor imediatamente, sem esperar o cálculo.
      renderPreviewNow();
      scheduleRulerRecompute(36);
    },
    onToolDragStart: (_context, event) => {
      rulerActive = true;
      startMeasurement(event.pointerPosition, event.altKey);
      draggingMeasure = true;
      pointerWorld = { x: event.pointerPosition.x, y: event.pointerPosition.y };
      renderPreviewNow();
    },
    onToolDragMove: (_context, event) => {
      if (!rulerMeasure?.measuring) return;
      pointerWorld = { x: event.pointerPosition.x, y: event.pointerPosition.y };
      renderPreviewNow();
      scheduleRulerRecompute(36);
    },
    onToolDragEnd: async (_context, event) => {
      if (!rulerMeasure?.measuring) { draggingMeasure = false; return; }
      const raw: Pt = { x: event.pointerPosition.x, y: event.pointerPosition.y };
      pointerWorld = raw;
      renderPreviewNow();
      const snapped = await snapPoint(raw, event.altKey);
      if (!rulerMeasure?.measuring) { draggingMeasure = false; return; }
      const pts = rulerMeasure.points;
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(snapped.x - last.x, snapped.y - last.y) > 0.75) pts.push(snapped);
      draggingMeasure = false;
      pointerWorld = null;
      renderPreviewNow();
      if (pts.length >= 2) {
        await finishMeasurement();
      } else {
        void runRulerRecompute();
      }
    },
    onToolDragCancel: () => {
      draggingMeasure = false;
      pointerWorld = null;
      if (rulerMeasure?.measuring) {
        if (rulerMeasure.points.length < 2) {
          void clearMeasurement();
        } else {
          void finishMeasurement();
        }
      }
    },
    onKeyDown: (_context, event) => {
      if (event.key === "Escape") {
        void clearMeasurement();
      } else if (event.key === "Enter") {
        void finishMeasurement();
      } else if (event.key === "Backspace" || event.key === "Delete") {
        void undoMeasurementPoint();
      }
    }
  });
}

/* ---------------------------------------------------------
   TERRENO DIFÍCIL EM FORMAS DO PINCEL
--------------------------------------------------------- */
type TerrainAction = "difficult" | "very-difficult" | "remove";

async function applyTerrainAction(item: Item, action: TerrainAction): Promise<void> {
  try {
    await OBR.scene.items.updateItems([item.id], (drafts) => {
      for (const draft of drafts) {
        const metadata = draft.metadata as Record<string, unknown>;
        const existing = metadata[TERRAIN_KEY] as TerrainMeta | undefined;
        const style = (draft as unknown as { style?: Record<string, unknown> }).style;
        if (action === "remove") {
          if (style && existing?.originalStyle) {
            const original = existing.originalStyle;
            if (typeof original.fillColor === "string") style.fillColor = original.fillColor;
            if (typeof original.fillOpacity === "number") style.fillOpacity = original.fillOpacity;
            if (typeof original.strokeColor === "string") style.strokeColor = original.strokeColor;
            if (typeof original.strokeOpacity === "number") style.strokeOpacity = original.strokeOpacity;
          }
          delete metadata[TERRAIN_KEY];
          continue;
        }
        let originalStyle = existing?.originalStyle;
        if (!originalStyle && style) {
          originalStyle = {};
          if (typeof style.fillColor === "string") originalStyle.fillColor = style.fillColor;
          if (typeof style.fillOpacity === "number") originalStyle.fillOpacity = style.fillOpacity;
          if (typeof style.strokeColor === "string") originalStyle.strokeColor = style.strokeColor;
          if (typeof style.strokeOpacity === "number") originalStyle.strokeOpacity = style.strokeOpacity;
        }
        if (style) {
          style.fillColor = action === "difficult" ? "#d98a2b" : "#c0452f";
          style.fillOpacity = action === "difficult" ? 0.22 : 0.34;
          // Também tinge o contorno para que áreas desenhadas só com traço (ex.: elipses com preenchimento 0) fiquem visivelmente marcadas.
          if (typeof style.strokeColor === "string" && Number(style.strokeOpacity ?? 1) > 0) {
            style.strokeColor = action === "difficult" ? "#d98a2b" : "#c0452f";
            style.strokeOpacity = Math.max(0.55, Math.min(1, Number(style.strokeOpacity) || 1));
          }
        }
        const meta: TerrainMeta = {
          terrain: true,
          level: action,
          factor: action === "difficult" ? 2 / 3 : 1 / 2,
          label: action === "difficult" ? "Terreno difícil (×2/3)" : "Terreno muito difícil (×1/2)",
          ...(originalStyle ? { originalStyle } : {}),
          updatedAt: Date.now()
        };
        metadata[TERRAIN_KEY] = meta;
      }
    });
    // Invalida imediatamente o cache de zonas para o próximo cálculo já enxergar a mudança.
    zonesCache = null;
    lastTerrainSignature = "";
    if (rulerMeasure || lastRulerPayload || rulerPopoverWanted) scheduleRulerRecompute(60);
    else void runRulerRecompute();
    void OBR.notification.show(
      action === "remove"
        ? "Terreno difícil removido da forma."
        : action === "difficult"
          ? "Forma marcada como terreno difícil (×2/3)."
          : "Forma marcada como terreno muito difícil (×1/2).",
      "SUCCESS"
    );
  } catch (error) {
    console.error("[Cicatrizes] Erro ao marcar terreno difícil:", error);
    void OBR.notification.show("Não foi possível editar a forma. Verifique se ela está desbloqueada e se você tem permissão de edição na cena.", "ERROR");
  }
}

async function registerTerrainContextMenus(): Promise<void> {
  const iconUrl = new URL("./icon.svg", window.location.href).href;
  const shapeTypes = ["CURVE", "SHAPE", "PATH", "LINE", "WALL"];
  const levelPath = ["metadata", TERRAIN_KEY, "level"];
  // Cada forma recebe menus próprios com filtros simples (um único `every` com
  // tipo + nível). Evita `some`/`value: undefined`, que em algumas versões do
  // Owlbear impedem o botão de aparecer no menu de contexto.
  for (const type of shapeTypes) {
    const slug = type.toLowerCase();
    const typeFilter = { key: "type", value: type };
    const notLevel = (value: string) => ({ key: levelPath, value, operator: "!=" });
    const isLevel = (value: string) => ({ key: levelPath, value });
    const base = { roles: ["GM" as const], max: 1 };
    const menus: Array<{ suffix: string; icons: Array<{ icon: string; label: string; filter: Record<string, unknown> }>; action: TerrainAction }> = [
      {
        suffix: "terrain-set-difficult",
        action: "difficult",
        icons: [
          { icon: iconUrl, label: "Terreno difícil (×2/3)", filter: { ...base, every: [typeFilter, isLevel("difficult")] } },
          { icon: iconUrl, label: "Terreno difícil (×2/3)", filter: { ...base, every: [typeFilter, notLevel("difficult")] } }
        ]
      },
      {
        suffix: "terrain-set-very-difficult",
        action: "very-difficult",
        icons: [
          { icon: iconUrl, label: "Terreno muito difícil (×1/2)", filter: { ...base, every: [typeFilter, isLevel("very-difficult")] } },
          { icon: iconUrl, label: "Terreno muito difícil (×1/2)", filter: { ...base, every: [typeFilter, notLevel("very-difficult")] } }
        ]
      },
      {
        suffix: "terrain-remove",
        action: "remove",
        icons: [
          { icon: iconUrl, label: "Remover terreno difícil", filter: { ...base, every: [typeFilter, isLevel("difficult")] } },
          { icon: iconUrl, label: "Remover terreno difícil", filter: { ...base, every: [typeFilter, isLevel("very-difficult")] } }
        ]
      }
    ];
    for (const menu of menus) {
      try {
        await OBR.contextMenu.create({
          id: `${EXT_ID}/${menu.suffix}-${slug}`,
          icons: menu.icons as Parameters<typeof OBR.contextMenu.create>[0]["icons"],
          onClick: (context) => {
            const item = context.items[0];
            if (!item) return;
            void applyTerrainAction(item, menu.action);
          }
        });
      } catch (error) {
        console.error(`[Cicatrizes] Não foi possível registrar o menu de terreno (${menu.suffix}-${slug}):`, error);
      }
    }
  }
}

async function cleanupStaleRulerPreview(): Promise<void> {
  try {
    if (!(await OBR.scene.isReady())) return;
    const owner = OBR.player.id || "player";
    const items = await OBR.scene.items.getItems(item => {
      const preview = item.metadata?.[PREVIEW_KEY] as { owner?: string } | undefined;
      return preview?.owner === owner;
    });
    if (items.length) await OBR.scene.items.deleteItems(items.map(item => item.id));
  } catch {
    /* ignora */
  }
}

async function cleanupStaleRulerButtons(): Promise<void> {
  keepButtonReady = false;
  cancelButtonReady = false;
  caravanConfirmButtonReady = false;
  saveRouteButtonReady = false;
  saveRouteButtonSaved = false;
  try {
    if (OBR.scene?.local) await OBR.scene.local.deleteItems([keepButtonId(), cancelButtonId(), saveRouteButtonId(), caravanConfirmButtonId()]);
  } catch {
    /* ignora */
  }
}

export function initTravelRuler(options: { register?: boolean } = {}): void {
  if (!OBR.isAvailable) return;
  if (options.register === false) return;
  OBR.onReady(async () => {
    try {
      rulerRole = await OBR.player.getRole();
      await cleanupStaleRulerPreview();
      await cleanupStaleRulerButtons();
      await registerRulerTool();
      await registerTerrainContextMenus();
      OBR.broadcast.onMessage(READY_CHANNEL, () => {
        if (lastRulerPayload) void sendRulerPayload();
        else void runRulerRecompute();
      });
      OBR.broadcast.onMessage(COMMAND_CHANNEL, (event) => {
        const data = (event.data || {}) as { cmd?: string; tokenId?: string; name?: string; routeId?: string };
        const cmd = data.cmd;
        if (cmd === "clear") void clearMeasurement();
        else if (cmd === "activate") void activateTravelMeasureMode();
        else if (cmd === "refresh") scheduleRulerRecompute(0);
        else if (cmd === "confirm-caravan") void confirmCaravanLeg();
        else if (cmd === "cancel-caravan-route") void cancelCaravanRoute();
        else if (cmd === "set-caravan") void setActiveCaravan(typeof data.tokenId === "string" ? data.tokenId : "");
        else if (cmd === "save-route") void saveActiveRoute(typeof data.name === "string" ? data.name : "");
        else if (cmd === "pause-route") void pauseActiveRoute(typeof data.name === "string" ? data.name : "");
        else if (cmd === "resume-route") void resumeSavedRoute(typeof data.routeId === "string" ? data.routeId : "");
        else if (cmd === "delete-route") void deleteSavedRoute(typeof data.routeId === "string" ? data.routeId : "");
      });
      const refreshFromMetadata = () => {
        caravanCache = null;
        savedRoutesCache = null;
        if (lastRulerPayload || rulerMeasure || rulerPopoverWanted) scheduleRulerRecompute(90);
      };
      OBR.room.onMetadataChange(refreshFromMetadata);
      try { (OBR.scene as any)?.onMetadataChange?.(refreshFromMetadata); } catch { /* SDK sem metadata de cena */ }
      try {
        OBR.scene.grid.onChange(() => {
          gridCache = null;
          gridSync = null;
          if (lastRulerPayload || rulerMeasure || rulerPopoverWanted) scheduleRulerRecompute(40);
        });
      } catch {
        /* versão do SDK sem grid.onChange */
      }
      OBR.scene.items.onChange((items) => {
        if (!rulerMeasure?.measuring) caravanCache = null;
        const terrainSignature = terrainItemsSignature(items);
        if (terrainSignature !== lastTerrainSignature) {
          lastTerrainSignature = terrainSignature;
          zonesCache = null;
          if (rulerMeasure || lastRulerPayload || rulerPopoverWanted) scheduleRulerRecompute(90);
        }
        if (rulerMeasure && !rulerMeasure.measuring && persistedPreviewLineId) {
          const lineId = persistedPreviewLineId;
          if (!items.some(item => item.id === lineId)) {
            persistedPreviewLineId = "";
            void persistPreviewRouteNow();
          }
        }
      });
      OBR.scene.onReadyChange((ready) => {
        if (ready) {
          refreshFromMetadata();
          if (rulerMeasure || rulerPopoverWanted) scheduleRulerRecompute(120);
        }
      });
      void runRulerRecompute();
    } catch (error) {
      console.error("[Cicatrizes] Falha ao registrar a Régua de Viagem:", error);
    }
  });
}

/* ---------------------------------------------------------
   PAINEL (POPOVER ruler.html)
--------------------------------------------------------- */
const RISK_EVENTS: Array<{ title: string; detail: string; severity: Severity }> = [
  { title: "Encontro hostil", detail: "Criaturas ou patrulha inimiga cruza o caminho. Role iniciativa ou tente negociar.", severity: "danger" },
  { title: "Clima severo", detail: "Chuva, vento, calor ou frio extremo atrasa o grupo em 1d4 horas e exige teste de Sobrevivência.", severity: "warn" },
  { title: "Terreno bloqueado", detail: "Ponte caída, deslizamento ou pântano obriga a um desvio: +1d4 km ou perda de tempo.", severity: "warn" },
  { title: "Fadiga e suprimentos", detail: "Provisões ou água em falta: teste de Vigor ou ganhe 1 nível de fome, sede ou exaustão.", severity: "warn" },
  { title: "Acidente de viagem", detail: "Montaria, carroça ou equipamento sofre dano; teste de perícia adequada para evitar a perda.", severity: "info" },
  { title: "Sinais e pistas", detail: "Vestígios, ruínas ou viajantes trazem informação útil — ou uma nova ameaça à frente.", severity: "info" }
];

interface RiskRollResult {
  day: number;
  label: string;
  roll: number;
  hit: boolean;
  event: { title: string; detail: string; severity: Severity } | null;
}

const panelEsc = (value: unknown) => String(value ?? "").replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]!));
const byIdPanel = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;

let panelPayload: RulerPayload | null = null;
let panelRole: "GM" | "PLAYER" = "PLAYER";
let panelLocalSettings: RulerSettings | null = null;
let panelRiskRoll: { signature: string; results: RiskRollResult[] } | null = null;
let panelCustomPaces: CustomPace[] = [];
let editingPaceId: string | null = null;

function paceOptionsMarkup(paces: PaceOption[], selected: string): string {
  const selectedId = paces.some(option => option.id === selected) ? selected : "normal";
  const groups = PACE_CATEGORY_ORDER.map(category => {
    const list = paces.filter(option => option.category === category);
    if (!list.length) return "";
    return `<optgroup label="${panelEsc(PACE_CATEGORY_LABEL[category])}">${list.map(option =>
      `<option value="${panelEsc(option.id)}" ${option.id === selectedId ? "selected" : ""}>${panelEsc(option.name)} — ${panelEsc(fmtKm(option.kmPerDay))} km/dia</option>`
    ).join("")}</optgroup>`;
  }).join("");
  return groups;
}

function renderPanelPaces(): void {
  const list = byIdPanel("ruler-pace-list");
  if (!list) return;
  list.innerHTML = panelCustomPaces.length
    ? panelCustomPaces.map(entry => `<div class="ruler-pace-row" data-pace-row="${panelEsc(entry.id)}">
        <div><strong>${panelEsc(entry.name)}</strong><small>${panelEsc(PACE_CATEGORY_LABEL[entry.category])} · ${panelEsc(fmtKm(entry.kmPerDay))} km/dia${entry.description ? ` · ${panelEsc(entry.description)}` : ""}</small></div>
        <button type="button" class="ruler-mini-btn" data-pace-edit="${panelEsc(entry.id)}">Editar</button>
        <button type="button" class="ruler-mini-btn is-danger" data-pace-delete="${panelEsc(entry.id)}">Excluir</button>
      </div>`).join("")
    : `<p class="ruler-hint">Nenhum ritmo personalizado cadastrado. Use o formulário acima para criar ritmos de veículos ou condições especiais.</p>`;
  list.querySelectorAll<HTMLButtonElement>("[data-pace-edit]").forEach(button => button.addEventListener("click", () => {
    const entry = panelCustomPaces.find(item => item.id === button.dataset.paceEdit);
    if (!entry) return;
    editingPaceId = entry.id;
    const name = byIdPanel<HTMLInputElement>("ruler-pace-name");
    const category = byIdPanel<HTMLSelectElement>("ruler-pace-category");
    const km = byIdPanel<HTMLInputElement>("ruler-pace-km");
    const desc = byIdPanel<HTMLInputElement>("ruler-pace-desc");
    const save = byIdPanel<HTMLButtonElement>("ruler-pace-save");
    const cancel = byIdPanel<HTMLButtonElement>("ruler-pace-cancel");
    if (name) name.value = entry.name;
    if (category) category.value = entry.category;
    if (km) km.value = String(entry.kmPerDay);
    if (desc) desc.value = entry.description;
    if (save) save.textContent = "Salvar alterações";
    if (cancel) cancel.hidden = false;
    name?.focus();
  }));
  list.querySelectorAll<HTMLButtonElement>("[data-pace-delete]").forEach(button => button.addEventListener("click", () => {
    void deletePanelPace(button.dataset.paceDelete || "");
  }));
}

function resetPanelPaceForm(): void {
  editingPaceId = null;
  const name = byIdPanel<HTMLInputElement>("ruler-pace-name");
  const category = byIdPanel<HTMLSelectElement>("ruler-pace-category");
  const km = byIdPanel<HTMLInputElement>("ruler-pace-km");
  const desc = byIdPanel<HTMLInputElement>("ruler-pace-desc");
  const save = byIdPanel<HTMLButtonElement>("ruler-pace-save");
  const cancel = byIdPanel<HTMLButtonElement>("ruler-pace-cancel");
  if (name) name.value = "";
  if (category) category.value = "vehicle";
  if (km) km.value = "24";
  if (desc) desc.value = "";
  if (save) save.textContent = "＋ Adicionar ritmo";
  if (cancel) cancel.hidden = true;
}

async function savePanelPace(): Promise<void> {
  if (panelRole !== "GM") return;
  const status = byIdPanel("ruler-pace-status");
  const name = (byIdPanel<HTMLInputElement>("ruler-pace-name")?.value || "").trim();
  const categoryRaw = byIdPanel<HTMLSelectElement>("ruler-pace-category")?.value || "vehicle";
  const category: PaceCategory = categoryRaw === "vehicle" || categoryRaw === "condition" || categoryRaw === "general" ? categoryRaw : "condition";
  const km = Number(byIdPanel<HTMLInputElement>("ruler-pace-km")?.value || 0);
  const description = (byIdPanel<HTMLInputElement>("ruler-pace-desc")?.value || "").trim();
  if (!name) { if (status) status.textContent = "Informe o nome do ritmo."; return; }
  if (!Number.isFinite(km) || km <= 0) { if (status) status.textContent = "Informe uma distância diária maior que zero (km/dia)."; return; }
  const next = upsertCustomPace(panelCustomPaces, { id: editingPaceId || undefined, name, kmPerDay: km, category, description });
  const stored = customPacesForStorage(next);
  try {
    if (status) status.textContent = "Salvando ritmo…";
    const stamp = Date.now();
    await writeScopedRoomValue(PACES_KEY, { schemaVersion: 2, updatedAt: stamp, paces: stored }, stamp);
    const saved = normalizeCustomPaces(await readScopedRoomValue(PACES_KEY));
    if (!saved.some(entry => entry.name.toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR") && Math.abs(entry.kmPerDay - Math.round(km * 10) / 10) < 0.001)) {
      throw new Error("A sala não confirmou o ritmo personalizado.");
    }
    panelCustomPaces = saved;
    resetPanelPaceForm();
    renderPanel();
    sendPanelCommand("refresh");
    if (status) status.textContent = `Ritmo "${name}" salvo (${fmtKm(km)} km/dia).`;
  } catch (error) {
    console.error("[Cicatrizes] Falha ao salvar ritmo personalizado:", error);
    if (status) status.textContent = "Não foi possível salvar o ritmo. Verifique se você é o Mestre.";
  }
}

async function deletePanelPace(id: string): Promise<void> {
  if (panelRole !== "GM" || !id) return;
  const status = byIdPanel("ruler-pace-status");
  const next = panelCustomPaces.filter(entry => entry.id !== id);
  try {
    const stamp = Date.now();
    await writeScopedRoomValue(PACES_KEY, { schemaVersion: 2, updatedAt: stamp, paces: customPacesForStorage(next) }, stamp);
    const savedPaces = normalizeCustomPaces(await readScopedRoomValue(PACES_KEY));
    if (savedPaces.length !== normalizeCustomPaces(next).length) throw new Error("A sala não confirmou a remoção do ritmo.");
    panelCustomPaces = savedPaces;
    if (editingPaceId === id) resetPanelPaceForm();
    const currentSettings = normalizeSettings(await readScopedRoomValue(SETTINGS_KEY));
    if (currentSettings.pace === id) await savePanelSettings({ pace: "normal" });
    renderPanel();
    sendPanelCommand("refresh");
    if (status) status.textContent = "Ritmo personalizado removido.";
  } catch (error) {
    console.error("[Cicatrizes] Falha ao remover ritmo personalizado:", error);
    if (status) status.textContent = "Não foi possível remover o ritmo.";
  }
}

function panelEffectiveSettings(): RulerSettings | null {
  if (!panelPayload) return panelLocalSettings;
  if (panelLocalSettings && panelLocalSettings.updatedAt > panelPayload.settings.updatedAt) return panelLocalSettings;
  return panelPayload.settings;
}

function riskSignature(payload: RulerPayload): string {
  return [payload.risks.enabled, payload.risks.chance, payload.risks.checks, Math.round(payload.distanceKm * 100), payload.arrivalShort].join("|");
}

function rollD100Value(): number {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return 1 + (buffer[0] % 100);
}

function renderRiskResults(): void {
  const container = byIdPanel("ruler-risk-results");
  if (!container) return;
  const roll = panelRiskRoll;
  if (!roll) {
    container.hidden = true;
    container.innerHTML = "";
    return;
  }
  const hits = roll.results.filter(entry => entry.hit);
  const rows = roll.results.map(entry => {
    if (entry.hit && entry.event) {
      return `<div class="ruler-risk-result is-hit"><strong>Dia ${entry.day} (${panelEsc(entry.label)}) — d100 ${entry.roll}: ${panelEsc(entry.event.title)}</strong><br>${panelEsc(entry.event.detail)}</div>`;
    }
    return `<div class="ruler-risk-result is-safe">Dia ${entry.day} (${panelEsc(entry.label)}) — d100 ${entry.roll} · sem evento</div>`;
  }).join("");
  const summary = hits.length
    ? `${hits.length} ${hits.length === 1 ? "evento sorteado" : "eventos sorteados"} em ${roll.results.length} ${roll.results.length === 1 ? "dia testado" : "dias testados"}.`
    : `Nenhum evento sorteado em ${roll.results.length} ${roll.results.length === 1 ? "dia testado" : "dias testados"}.`;
  container.innerHTML = `<div class="ruler-risk-result"><strong>${panelEsc(summary)}</strong></div>${rows}`;
  container.hidden = false;
}

function renderPanel(): void {
  const payload = panelPayload;
  const isGM = panelRole === "GM" || payload?.isGM === true;
  const settings = panelEffectiveSettings();

  const sub = byIdPanel("ruler-sub");
  if (sub) {
    if (payload?.active) {
      const segments = Math.max(0, (payload.pointCount || 2) - 1);
      sub.textContent = payload.measuring
        ? "Clique para adicionar pontos (zigzag) · duplo clique ou Enter conclui · Esc cancela · Backspace desfaz o último ponto."
        : segments > 1
          ? `Rota com ${segments} trechos. Clique no mapa para iniciar outra medição ou limpe para recomeçar.`
          : "Clique no mapa para iniciar uma nova rota; cada clique adiciona um ponto (multipontos).";
    } else {
      sub.textContent = "Abra a ferramenta de medida (régua) nativa e escolha o modo \"Régua de Viagem (km)\", ou toque em Ativar régua.";
    }
  }
  const stamp = byIdPanel("ruler-tool-state");
  if (stamp) {
    stamp.textContent = payload?.active ? "ATIVA" : "INATIVA";
    stamp.classList.toggle("is-inactive", !payload?.active);
  }

  const kmEl = byIdPanel("ruler-km");
  const kmUnitEl = byIdPanel("ruler-km-unit");
  if (kmEl) {
    if (payload?.hasMeasurement) {
      const meters = payload.distanceKm > 0 && payload.distanceKm < 1;
      kmEl.textContent = meters ? fmtMeters(payload.distanceKm) : fmtKm(payload.distanceKm, 2);
      if (kmUnitEl) kmUnitEl.textContent = meters ? "m no mapa" : "km no mapa";
    } else {
      kmEl.textContent = "—";
      if (kmUnitEl) kmUnitEl.textContent = "km no mapa";
    }
  }
  const gridNote = byIdPanel("ruler-grid-note");
  if (gridNote) gridNote.textContent = payload ? `Escala da grade: ${payload.gridLabel}` : "Escala da grade: verificando…";
  const errorEl = byIdPanel("ruler-error");
  if (errorEl) {
    const message = payload?.gridError || "";
    errorEl.textContent = message;
    errorEl.hidden = !message;
  }

  const durationEl = byIdPanel("ruler-duration");
  if (durationEl) durationEl.textContent = payload?.hasMeasurement ? payload.durationLabel : "—";
  const arrivalEl = byIdPanel("ruler-arrival");
  if (arrivalEl) {
    arrivalEl.textContent = payload?.hasMeasurement ? payload.arrivalShort : "—";
    arrivalEl.title = payload?.hasMeasurement ? payload.arrivalLabel : "";
  }
  const playerPaceHint = byIdPanel("ruler-player-pace-hint");
  if (playerPaceHint) playerPaceHint.hidden = isGM;
  const paceLine = byIdPanel("ruler-pace-line");
  if (paceLine) {
    paceLine.innerHTML = payload
      ? `Ritmo do grupo: <strong>${panelEsc(payload.paceLabel)} · ${panelEsc(fmtKm(payload.paceKmDay))} km/dia</strong> — terreno base ${panelEsc(payload.terrainLabel)}. <br><small>${panelEsc(payload.paceSource)}</small>`
      : "Ritmo do grupo: —";
  }
  const departureLine = byIdPanel("ruler-departure-line");
  if (departureLine) {
    departureLine.textContent = payload ? `Partida: ${payload.startDateShort}` : "Partida: —";
    departureLine.title = payload?.startDateFull || "";
  }

  const tripBody = byIdPanel("ruler-trip-body");
  if (tripBody) {
    if (!payload) {
      tripBody.innerHTML = `<p class="ruler-hint">Aguardando dados da sala…</p>`;
    } else {
      const rows: string[] = [];
      if (payload.trip) {
        const trip = payload.trip;
        rows.push(`<div class="ruler-trip-row"><span>Expedição ativa (${panelEsc(trip.statusLabel)})</span><strong>${panelEsc(trip.name)}</strong></div>`);
        rows.push(`<div class="ruler-trip-row"><span>Restante da expedição</span><strong>${panelEsc(fmtKm(trip.remainingKm))} km de ${panelEsc(fmtKm(trip.totalKm))} km</strong></div>`);
        rows.push(`<div class="ruler-trip-row"><span>Distância medida na régua</span><strong>${payload.hasMeasurement ? panelEsc(fmtDistanceSmart(payload.distanceKm)) : "-"}</strong></div>`);
        if (payload.hasMeasurement) {
          const diffClass = trip.diffKm > 0.05 ? "is-positive" : trip.diffKm < -0.05 ? "is-negative" : "";
          rows.push(`<div class="ruler-trip-row ${diffClass}"><span>Comparação com o restante</span><strong>${panelEsc(fmtSignedKm(trip.diffKm))}</strong></div>`);
        }
      } else {
        rows.push(`<p class="ruler-hint">Nenhuma expedição ativa no calendário de viagens. A comparação usa o ritmo diário do grupo.</p>`);
      }
      const effectivePaceKmDay = payload.hasMeasurement && payload.days > 0 && payload.distanceKm > 0 ? payload.distanceKm / payload.days : 0;
      const terrainSlows = effectivePaceKmDay > 0 && effectivePaceKmDay < payload.paceKmDay - 0.05;
      rows.push(`<div class="ruler-trip-row"><span>Km do grupo por dia</span><strong>${panelEsc(fmtKm(payload.paceKmDay))} km/dia${terrainSlows ? ` <small>(na rota: ${panelEsc(fmtKm(effectivePaceKmDay))} km/dia)</small>` : ""}</strong></div>`);
      tripBody.innerHTML = rows.join("");
    }
  }

  const caravanBadge = byIdPanel("ruler-caravan-badge");
  const caravanPicker = byIdPanel("ruler-caravan-picker");
  const caravanSelect = byIdPanel<HTMLSelectElement>("ruler-caravan-select");
  const caravanBody = byIdPanel("ruler-caravan-body");
  const caravanActions = byIdPanel("ruler-caravan-actions");
  const caravanConfirm = byIdPanel<HTMLButtonElement>("ruler-caravan-confirm");
  const caravanCancel = byIdPanel<HTMLButtonElement>("ruler-caravan-cancel");
  const caravanNotice = byIdPanel("ruler-caravan-notice");
  const caravan = payload?.caravan || null;
  const caravanRoute = payload?.caravanRoute || null;
  if (caravanBadge) {
    caravanBadge.textContent = caravan ? "ATIVA" : "SEM CARAVANA";
    caravanBadge.classList.toggle("is-on", Boolean(caravan));
  }
  if (caravanPicker && caravanSelect) {
    const options = caravan?.options || [];
    caravanPicker.hidden = options.length === 0;
    const signature = options.map(option => [option.tokenId, option.name, option.moneyPo, option.costPerDay].join(":")).join("|") + "#" + (caravan?.tokenId || "");
    if (caravanPicker.dataset.signature !== signature) {
      caravanSelect.innerHTML = options.map(option => `<option value="${panelEsc(option.tokenId)}">${panelEsc(option.name)} · ${panelEsc(formatPo(option.moneyPo))} PO</option>`).join("");
      caravanPicker.dataset.signature = signature;
    }
    if (document.activeElement !== caravanSelect) caravanSelect.value = caravan?.tokenId || options[0]?.tokenId || "";
  }
  if (caravanBody) {
    if (!payload) {
      caravanBody.innerHTML = `<p class="ruler-hint">Aguardando dados da sala…</p>`;
    } else if (!caravan) {
      caravanBody.innerHTML = `<p class="ruler-hint">Nenhuma caravana criada. Em um token de montaria, clique com o botão direito e escolha <strong>Criar caravana</strong> para abrir o menu do grupo (itens, dinheiro e custos).</p>`;
    } else {
      const rows: string[] = [];
      rows.push(`<div class="ruler-caravan-row"><span>Caravana</span><strong>${panelEsc(caravan.name)}</strong></div>`);
      rows.push(`<div class="ruler-caravan-row"><span>Caixa</span><strong>${panelEsc(formatPo(caravan.moneyPo))} PO</strong></div>`);
      rows.push(`<div class="ruler-caravan-row"><span>Moedas</span><strong>${panelEsc(formatCoins(caravan.coins))}</strong></div>`);
      rows.push(`<div class="ruler-caravan-row"><span>Custo diário</span><strong>${caravan.costPerDay > 0 ? `${panelEsc(formatPo(caravan.costPerDay))} PO` : "Não definido no token"}</strong></div>`);
      if (caravanRoute) {
        if (caravanRoute.completed) {
          rows.push(`<div class="ruler-caravan-row is-ok"><span>Rota da caravana</span><strong>Viagem concluída (${caravanRoute.totalStops} ${caravanRoute.totalStops === 1 ? "parada" : "paradas"})</strong></div>`);
        } else {
          rows.push(`<div class="ruler-caravan-row"><span>Próxima parada</span><strong>${caravanRoute.nextStop} de ${caravanRoute.totalStops}</strong></div>`);
          rows.push(`<div class="ruler-caravan-row"><span>Trecho até a parada</span><strong>${panelEsc(fmtDistanceSmart(caravanRoute.nextLegKm))} · ${panelEsc(caravanRoute.nextLegDurationLabel)}</strong></div>`);
          rows.push(`<div class="ruler-caravan-row"><span>Chegada prevista</span><strong>${panelEsc(caravanRoute.nextArrivalShort)}</strong></div>`);
          const costSource = caravanRoute.nextLegCostSource === "trip" ? " (custo da expedição)" : "";
          rows.push(`<div class="ruler-caravan-row"><span>Custo automático do trecho${panelEsc(costSource)}</span><strong>${panelEsc(formatPo(caravanRoute.nextLegCostPo))} PO</strong></div>`);
          rows.push(`<div class="ruler-caravan-row ${caravanRoute.sufficient ? "is-ok" : "is-warn"}"><span>Caixa para o trecho</span><strong>${caravanRoute.sufficient ? "Suficiente" : `Insuficiente (faltam ${panelEsc(formatPo(caravanRoute.shortfallPo))} PO)`}</strong></div>`);
        }
      } else {
        rows.push(`<p class="ruler-hint">Desenhe a rota multipontos na régua e conclua com ✅. Cada ponto de parada gera o botão <strong>Confirmar viagem</strong> para mover a caravana, descontar moedas automaticamente e fazer o calendário avançar.</p>`);
      }
      caravanBody.innerHTML = rows.join("");
    }
  }
  if (caravanActions) {
    caravanActions.hidden = !caravanRoute;
    if (caravanConfirm) caravanConfirm.disabled = !caravanRoute || !caravanRoute.canConfirm;
    if (caravanCancel) caravanCancel.disabled = !caravanRoute;
  }
  if (caravanNotice) caravanNotice.textContent = payload?.caravanNotice || "";

  const routesBadge = byIdPanel("ruler-routes-badge");
  const routesList = byIdPanel("ruler-routes-list");
  const routesStatus = byIdPanel("ruler-routes-status");
  const routesPause = byIdPanel<HTMLButtonElement>("ruler-route-pause");
  const routesNameInput = byIdPanel<HTMLInputElement>("ruler-route-name");
  const savedRoutes = payload?.savedRoutes || [];
  if (routesBadge) routesBadge.textContent = String(savedRoutes.length);
  if (routesPause) routesPause.hidden = !(payload?.measuring && (payload?.pointCount || 0) >= 2);
  if (routesList) {
    routesList.innerHTML = savedRoutes.length
      ? savedRoutes.map(route => `<div class="ruler-route-row${route.active ? " is-active" : ""}" data-route-row="${panelEsc(route.id)}">
          <div><strong>${panelEsc(route.name)}</strong><small>${route.pointsCount} ponto(s)${route.distanceKm > 0 ? ` · ${panelEsc(fmtDistanceSmart(route.distanceKm))}` : ""}${route.active ? " · aberta na régua" : ""}</small></div>
          <div class="ruler-route-buttons">
            <button type="button" class="ruler-mini-btn" data-resume-route="${panelEsc(route.id)}">Retomar</button>
            <button type="button" class="ruler-mini-btn is-danger" data-delete-route="${panelEsc(route.id)}">Excluir</button>
          </div>
        </div>`).join("")
      : `<p class="ruler-hint">Nenhuma rota salva ainda. Desenhe uma rota e clique em Salvar rota.</p>`;
    routesList.querySelectorAll<HTMLElement>("[data-resume-route]").forEach(button => {
      button.addEventListener("click", () => sendPanelCommand("resume-route", { routeId: button.dataset.resumeRoute || "" }));
    });
    routesList.querySelectorAll<HTMLElement>("[data-delete-route]").forEach(button => {
      button.addEventListener("click", () => sendPanelCommand("delete-route", { routeId: button.dataset.deleteRoute || "" }));
    });
  }
  if (routesStatus) routesStatus.textContent = payload?.routesNotice || "";
  if (routesNameInput && !routesNameInput.value.trim() && payload?.activeRoute?.name && document.activeElement !== routesNameInput) {
    routesNameInput.value = payload.activeRoute.name;
  }

  const barsEl = byIdPanel("ruler-terrain-bars");
  if (barsEl && payload) {
    const km = payload.terrainKm;
    const total = km.normal + km.difficult + km.veryDifficult;
    const pct = (value: number) => (total > 0 ? Math.round((value / total) * 100) : 0);
    const rows: Array<{ cls: string; label: string; value: number }> = [
      { cls: "normal", label: "Normal", value: km.normal },
      { cls: "difficult", label: "Difícil ×2/3", value: km.difficult },
      { cls: "very", label: "Muito difícil ×1/2", value: km.veryDifficult }
    ];
    barsEl.innerHTML = rows.map(row => `<div class="ruler-bar-row"><span>${panelEsc(row.label)}</span><div class="ruler-bar-track"><div class="ruler-bar-fill ${row.cls}" style="width:${pct(row.value)}%"></div></div><strong>${panelEsc(fmtKm(row.value))} km · ${pct(row.value)}%</strong></div>`).join("");
  }
  const zoneList = byIdPanel("ruler-zone-list");
  if (zoneList && payload) {
    zoneList.innerHTML = payload.zones.length
      ? payload.zones.map(zone => `<span class="ruler-zone-chip"><strong>${panelEsc(zone.name)}</strong> · ${panelEsc(fmtKm(zone.km))} km · ${zone.level === "very-difficult" ? "muito difícil" : "difícil"}</span>`).join("")
      : (payload.hasMeasurement ? `<span class="ruler-hint">A rota não atravessa nenhuma área de terreno difícil marcada.</span>` : "");
  }

  const risksCard = byIdPanel("ruler-risks-card");
  const risksBadge = byIdPanel("ruler-risks-badge");
  const risksOff = byIdPanel("ruler-risks-off");
  const risksBody = byIdPanel("ruler-risks-body");
  const risksEnabled = payload?.risks.enabled === true;
  if (risksCard) risksCard.hidden = !isGM && !risksEnabled;
  if (risksBadge) {
    risksBadge.textContent = risksEnabled ? "ATIVADOS" : "DESATIVADOS";
    risksBadge.classList.toggle("is-on", risksEnabled);
  }
  if (risksOff) {
    risksOff.hidden = risksEnabled;
    risksOff.textContent = isGM
      ? "Riscos desativados para o grupo. Ative em “Opções do Mestre” para que apareçam na régua."
      : "O Mestre ainda não ativou os riscos de viagem para o grupo.";
  }
  if (risksBody) risksBody.hidden = !risksEnabled;
  const factorsEl = byIdPanel("ruler-risk-factors");
  if (factorsEl) {
    if (!risksEnabled || !payload) {
      factorsEl.innerHTML = "";
    } else if (!payload.hasMeasurement) {
      factorsEl.innerHTML = `<p class="ruler-hint">Marque os pontos da rota no mapa com a régua para calcular os riscos.</p>`;
    } else if (!payload.risks.factors.length) {
      factorsEl.innerHTML = `<p class="ruler-hint">Nenhum risco adicional identificado para esta rota.</p>`;
    } else {
      factorsEl.innerHTML = payload.risks.factors.map(factor => `<div class="ruler-risk is-${factor.severity}"><strong>${panelEsc(factor.title)}</strong><small>${panelEsc(factor.detail)}</small></div>`).join("");
    }
  }
  const checksEl = byIdPanel("ruler-risk-checks");
  const rollBtn = byIdPanel<HTMLButtonElement>("ruler-roll-risks");
  if (checksEl) {
    if (!risksEnabled || !payload) {
      checksEl.textContent = "";
    } else if (!payload.hasMeasurement || payload.risks.checks <= 0) {
      checksEl.textContent = "Sem distância medida para testar riscos.";
    } else {
      const expected = payload.risks.expected.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
      checksEl.textContent = `Testes de risco: ${payload.risks.checks} (d100 ≤ ${payload.risks.chance} por dia; ≈ ${expected} ${payload.risks.expected === 1 ? "evento esperado" : "eventos esperados"}).`;
    }
  }
  if (rollBtn) rollBtn.disabled = !risksEnabled || !payload?.hasMeasurement || (payload?.risks.checks || 0) <= 0;
  renderRiskResults();

  const gmCard = byIdPanel("ruler-gm-card");
  if (gmCard) gmCard.hidden = !isGM;
  if (isGM && settings) {
    const risksInput = byIdPanel<HTMLInputElement>("ruler-set-risks");
    const chanceInput = byIdPanel<HTMLInputElement>("ruler-set-chance");
    const paceInput = byIdPanel<HTMLSelectElement>("ruler-set-pace");
    const terrainInput = byIdPanel<HTMLSelectElement>("ruler-set-terrain");
    const followInput = byIdPanel<HTMLInputElement>("ruler-set-followtrip");
    if (risksInput && document.activeElement !== risksInput) risksInput.checked = settings.risksEnabled;
    if (chanceInput && document.activeElement !== chanceInput) chanceInput.value = String(settings.riskChance);
    if (paceInput) {
      const available = allPaceOptions(panelCustomPaces);
      const signature = JSON.stringify(available.map(option => [option.id, option.name, option.kmPerDay, option.category])) + "|" + (payload?.pace || settings.pace);
      if (paceInput.dataset.paceSignature !== signature) {
        paceInput.innerHTML = paceOptionsMarkup(available, payload?.pace || settings.pace);
        paceInput.dataset.paceSignature = signature;
      }
      if (document.activeElement !== paceInput) paceInput.value = payload?.pace || settings.pace;
    }
    if (terrainInput && document.activeElement !== terrainInput) terrainInput.value = settings.terrain;
    if (followInput && document.activeElement !== followInput) followInput.checked = settings.followTrip;
    const followingTrip = settings.followTrip && Boolean(payload?.trip);
    if (paceInput) paceInput.disabled = followingTrip;
    if (terrainInput) terrainInput.disabled = followingTrip;
    const statusEl = byIdPanel("ruler-settings-status");
    if (statusEl && !statusEl.dataset.busy) {
      statusEl.textContent = followingTrip
        ? "Ritmo e terreno seguem a expedição ativa; desative a opção abaixo para escolher manualmente."
        : "As opções são salvas para toda a sala.";
    }
    renderPanelPaces();
  }

  const activateBtn = byIdPanel<HTMLButtonElement>("ruler-activate");
  if (activateBtn) {
    activateBtn.disabled = payload?.active === true;
    activateBtn.textContent = payload?.active ? "Régua ativa" : "Ativar régua";
  }
  const clearBtn = byIdPanel<HTMLButtonElement>("ruler-clear");
  if (clearBtn) clearBtn.disabled = !payload?.hasMeasurement && !payload?.measuring;
}

async function savePanelSettings(patch: Partial<RulerSettings>): Promise<void> {
  const status = byIdPanel("ruler-settings-status");
  if (status) { status.dataset.busy = "1"; status.textContent = "Salvando…"; }
  try {
    const current = normalizeSettings(await readScopedRoomValue(SETTINGS_KEY));
    const stamp = Math.max(Date.now(), current.updatedAt + 1);
    const next: RulerSettings = { ...current, ...patch, updatedAt: stamp };
    panelLocalSettings = next;
    await writeScopedRoomValue(SETTINGS_KEY, next, stamp + 1);
    renderPanel();
    if (status) status.textContent = next.risksEnabled ? "Opções salvas. Riscos ativados para o grupo." : "Opções salvas. Riscos desativados.";
  } catch (error) {
    console.error("[Cicatrizes] Não foi possível salvar as opções da régua:", error);
    if (status) status.textContent = "Não foi possível salvar as opções.";
  } finally {
    if (status) delete status.dataset.busy;
  }
}

function sendPanelCommand(cmd: string, extra: Record<string, unknown> = {}): void {
  void OBR.broadcast.sendMessage(COMMAND_CHANNEL, { cmd, ...extra }, { destination: "LOCAL" }).catch(() => {});
}

function rollPanelRisks(): void {
  const payload = panelPayload;
  if (!payload || !payload.risks.enabled || payload.risks.checks <= 0) return;
  const days = payload.risks.days.length
    ? payload.risks.days
    : Array.from({ length: payload.risks.checks }, (_, index) => ({ day: index + 1, label: `Dia ${index + 1}` }));
  const results: RiskRollResult[] = days.map(entry => {
    const roll = rollD100Value();
    const hit = roll <= payload.risks.chance;
    const event = hit ? RISK_EVENTS[Math.floor(Math.random() * RISK_EVENTS.length)] : null;
    return { day: entry.day, label: entry.label, roll, hit, event };
  });
  panelRiskRoll = { signature: riskSignature(payload), results };
  renderRiskResults();
}

export function initRulerWindow(): void {
  if (!OBR.isAvailable) return;
  OBR.onReady(async () => {
    try {
      panelRole = await OBR.player.getRole();
    } catch {
      panelRole = "PLAYER";
    }
    OBR.broadcast.onMessage(MEASURE_CHANNEL, (event) => {
      const payload = event.data as RulerPayload | null;
      if (!payload || typeof payload !== "object" || typeof payload.updatedAt !== "number") return;
      panelPayload = payload;
      if (Array.isArray(payload.paces)) {
        panelCustomPaces = normalizeCustomPaces(payload.paces.filter(option => !option.builtin).map(option => ({ id: option.id, name: option.name, kmPerDay: option.kmPerDay, category: option.category, description: option.description })));
      }
      if (panelLocalSettings && payload.settings.updatedAt >= panelLocalSettings.updatedAt) panelLocalSettings = null;
      if (panelRiskRoll && panelRiskRoll.signature !== riskSignature(payload)) {
        panelRiskRoll = null;
      }
      renderPanel();
    });
    const ask = () => {
      void OBR.broadcast.sendMessage(READY_CHANNEL, { from: "ruler-panel", at: Date.now() }, { destination: "LOCAL" }).catch(() => {});
    };
    ask();
    for (const delay of [120, 400, 900, 1800, 3200]) window.setTimeout(ask, delay);

    // Painel aberto a partir do token de montaria (popover) ou de uma janela
    // modal: mostra o botão de fechar e encerra a própria janela ao clicar.
    const panelParams = new URLSearchParams(window.location.search);
    const panelPopoverId = panelParams.get("popoverId");
    const panelWindowId = panelParams.get("windowId");
    const closePanel = byIdPanel<HTMLButtonElement>("ruler-close");
    if (closePanel && (panelPopoverId || panelWindowId)) {
      closePanel.hidden = false;
      closePanel.addEventListener("click", () => {
        if (panelPopoverId) void OBR.popover.close(panelPopoverId).catch(() => {});
        else if (panelWindowId) void OBR.modal.close(panelWindowId).catch(() => {});
      });
    }

    byIdPanel("ruler-activate")?.addEventListener("click", () => sendPanelCommand("activate"));
    byIdPanel("ruler-clear")?.addEventListener("click", () => {
      panelRiskRoll = null;
      sendPanelCommand("clear");
    });
    byIdPanel("ruler-roll-risks")?.addEventListener("click", () => rollPanelRisks());
    byIdPanel<HTMLSelectElement>("ruler-caravan-select")?.addEventListener("change", (event) => {
      const tokenId = (event.target as HTMLSelectElement).value || "";
      sendPanelCommand("set-caravan", { tokenId });
    });
    byIdPanel("ruler-caravan-confirm")?.addEventListener("click", () => sendPanelCommand("confirm-caravan"));
    byIdPanel("ruler-caravan-cancel")?.addEventListener("click", () => sendPanelCommand("cancel-caravan-route"));

    const routeNameInput = byIdPanel<HTMLInputElement>("ruler-route-name");
    const sendSaveRoute = () => sendPanelCommand("save-route", { name: routeNameInput?.value || "" });
    byIdPanel("ruler-route-save")?.addEventListener("click", sendSaveRoute);
    routeNameInput?.addEventListener("keydown", (event) => {
      if ((event as KeyboardEvent).key === "Enter") { event.preventDefault(); sendSaveRoute(); }
    });
    byIdPanel("ruler-route-pause")?.addEventListener("click", () => sendPanelCommand("pause-route", { name: routeNameInput?.value || "" }));

    byIdPanel<HTMLInputElement>("ruler-set-risks")?.addEventListener("change", (event) => {
      void savePanelSettings({ risksEnabled: (event.target as HTMLInputElement).checked });
    });
    byIdPanel<HTMLInputElement>("ruler-set-chance")?.addEventListener("change", (event) => {
      const value = clamp(Math.round(Number((event.target as HTMLInputElement).value) || 0), 0, 100);
      (event.target as HTMLInputElement).value = String(value);
      void savePanelSettings({ riskChance: value });
    });
    byIdPanel<HTMLSelectElement>("ruler-set-pace")?.addEventListener("change", (event) => {
      const value = (event.target as HTMLSelectElement).value;
      void savePanelSettings({ pace: normalizePaceId(value, panelCustomPaces) });
    });
    byIdPanel<HTMLSelectElement>("ruler-set-terrain")?.addEventListener("change", (event) => {
      const value = (event.target as HTMLSelectElement).value;
      const terrain: TerrainLevel = value === "difficult" || value === "very-difficult" ? value : "normal";
      void savePanelSettings({ terrain });
    });
    byIdPanel<HTMLInputElement>("ruler-set-followtrip")?.addEventListener("change", (event) => {
      void savePanelSettings({ followTrip: (event.target as HTMLInputElement).checked });
    });
    byIdPanel<HTMLButtonElement>("ruler-pace-save")?.addEventListener("click", () => void savePanelPace());
    byIdPanel<HTMLButtonElement>("ruler-pace-cancel")?.addEventListener("click", () => {
      resetPanelPaceForm();
      const status = byIdPanel("ruler-pace-status");
      if (status) status.textContent = "";
    });
    // primeira pintura com o que já existe na sala (inclui fallback na cena)
    try {
      panelLocalSettings = normalizeSettings(await readScopedRoomValue(SETTINGS_KEY));
      panelCustomPaces = normalizeCustomPaces(await readScopedRoomValue(PACES_KEY));
    } catch { /* ignora */ }
    try {
      (OBR.scene as any)?.onMetadataChange?.(() => {
        if (panelPayload) scheduleRulerRecompute(90);
      });
    } catch { /* SDK sem metadata de cena */ }
    renderPanel();
  });
}


