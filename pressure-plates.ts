/**
 * Placas de pressão / mecanismos por forma desenhada (v0.23.6).
 *
 * A placa é uma forma da camada DRAWING (SHAPE, CURVE, PATH ou LINE) que
 * carrega a metadata `pressure-plate` em seu próprio item. Toda a geometria
 * abaixo é pura (sem SDK) para permitir testes unitários e reutilização pelo
 * detector de passagem no main.ts.
 */

export type PlatePoint = { x: number; y: number };

export type PressurePlateEffect = "none" | "damage" | "restrain" | "show" | "hide" | "toggle";
export type PressurePlateConditionId = "agarrado" | "restrito";

export type PressurePlateConfig = {
  schemaVersion: 1;
  id: string;
  name: string;
  shapeId: string;
  effect: PressurePlateEffect;
  damageFormula: string;
  ignoreRD: boolean;
  restrainCondition: PressurePlateConditionId;
  restrainTurns: number;
  targetItemIds: string[];
  reusable: boolean;
  active: boolean;
  uses: number;
  lastTriggeredAt: number;
  createdAt: number;
  updatedAt: number;
};

export const PRESSURE_PLATE_EFFECTS: PressurePlateEffect[] = ["none", "damage", "restrain", "show", "hide", "toggle"];
export const PRESSURE_PLATE_CONDITIONS: PressurePlateConditionId[] = ["agarrado", "restrito"];

export function normalizePressurePlate(value: unknown): PressurePlateConfig | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<PressurePlateConfig>;
  if (raw.schemaVersion !== 1 || typeof raw.id !== "string" || !raw.id) return null;
  const effect = PRESSURE_PLATE_EFFECTS.includes(raw.effect as PressurePlateEffect) ? raw.effect as PressurePlateEffect : "none";
  const condition = PRESSURE_PLATE_CONDITIONS.includes(raw.restrainCondition as PressurePlateConditionId)
    ? raw.restrainCondition as PressurePlateConditionId
    : "agarrado";
  return {
    schemaVersion: 1,
    id: raw.id,
    name: String(raw.name || "Placa de pressão").slice(0, 100),
    shapeId: String(raw.shapeId || ""),
    effect,
    damageFormula: String(raw.damageFormula || "1d6").slice(0, 120),
    ignoreRD: raw.ignoreRD === true,
    restrainCondition: condition,
    restrainTurns: Math.max(0, Math.min(99, Math.floor(Number(raw.restrainTurns) || 0))),
    targetItemIds: Array.isArray(raw.targetItemIds)
      ? [...new Set(raw.targetItemIds.filter((id): id is string => typeof id === "string" && Boolean(id)))].slice(0, 80)
      : [],
    reusable: raw.reusable !== false,
    active: raw.active !== false,
    uses: Math.max(0, Math.floor(Number(raw.uses) || 0)),
    lastTriggeredAt: Math.max(0, Number(raw.lastTriggeredAt) || 0),
    createdAt: Math.max(0, Number(raw.createdAt) || Date.now()),
    updatedAt: Math.max(0, Number(raw.updatedAt) || Date.now())
  };
}

export function pressurePlateEffectLabel(effect: PressurePlateEffect): string {
  switch (effect) {
    case "damage": return "Dano";
    case "restrain": return "Prender";
    case "show": return "Mostrar";
    case "hide": return "Esconder";
    case "toggle": return "Alternar visibilidade";
    default: return "Somente aviso";
  }
}

/* ---------------------------------------------------------
   GEOMETRIA DAS FORMAS
--------------------------------------------------------- */

export type PlateShapeLike = {
  type?: string;
  position?: PlatePoint;
  rotation?: number;
  scale?: PlatePoint;
  width?: number;
  height?: number;
  shapeType?: string;
  points?: PlatePoint[];
  commands?: unknown;
  closed?: boolean;
  startPosition?: PlatePoint;
  endPosition?: PlatePoint;
  style?: { strokeWidth?: number; closed?: boolean };
};

const toNumber = (value: unknown, fallback = 0): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

export function rotatePlatePoint(point: PlatePoint, degrees: number): PlatePoint {
  const rad = (degrees * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return { x: point.x * cos - point.y * sin, y: point.x * sin + point.y * cos };
}

export function plateWorldToLocal(item: PlateShapeLike, world: PlatePoint): PlatePoint {
  const dx = world.x - toNumber(item.position?.x);
  const dy = world.y - toNumber(item.position?.y);
  const unrotated = rotatePlatePoint({ x: dx, y: dy }, -toNumber(item.rotation));
  const sx = toNumber(item.scale?.x, 1) || 1;
  const sy = toNumber(item.scale?.y, 1) || 1;
  return { x: unrotated.x / sx, y: unrotated.y / sy };
}

function quadPoint(p0: PlatePoint, cp: PlatePoint, p1: PlatePoint, t: number): PlatePoint {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * cp.x + t * t * p1.x,
    y: mt * mt * p0.y + 2 * mt * t * cp.y + t * t * p1.y
  };
}

function conicPoint(p0: PlatePoint, cp: PlatePoint, p1: PlatePoint, weight: number, t: number): PlatePoint {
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

function cubicPoint(p0: PlatePoint, c1: PlatePoint, c2: PlatePoint, p1: PlatePoint, t: number): PlatePoint {
  const mt = 1 - t;
  return {
    x: mt * mt * mt * p0.x + 3 * mt * mt * t * c1.x + 3 * mt * t * t * c2.x + t * t * t * p1.x,
    y: mt * mt * mt * p0.y + 3 * mt * mt * t * c1.y + 3 * mt * t * t * c2.y + t * t * t * p1.y
  };
}

export function parsePlatePathSubpaths(commands: unknown): PlatePoint[][] {
  const subpaths: PlatePoint[][] = [];
  if (!Array.isArray(commands)) return subpaths;
  let current: PlatePoint[] = [];
  const pushCurrent = () => {
    if (current.length > 1) subpaths.push(current);
    current = [];
  };
  for (const raw of commands) {
    if (!Array.isArray(raw)) continue;
    const code = Number(raw[0]);
    if (code === 0) {
      pushCurrent();
      current = [{ x: toNumber(raw[1]), y: toNumber(raw[2]) }];
    } else if (code === 1) {
      if (!current.length) current = [{ x: 0, y: 0 }];
      current.push({ x: toNumber(raw[1]), y: toNumber(raw[2]) });
    } else if (code === 2) {
      const prev = current[current.length - 1] || { x: 0, y: 0 };
      const cp = { x: toNumber(raw[1]), y: toNumber(raw[2]) };
      const end = { x: toNumber(raw[3]), y: toNumber(raw[4]) };
      for (let i = 1; i <= 8; i++) current.push(quadPoint(prev, cp, end, i / 8));
    } else if (code === 3) {
      const prev = current[current.length - 1] || { x: 0, y: 0 };
      const cp = { x: toNumber(raw[1]), y: toNumber(raw[2]) };
      const end = { x: toNumber(raw[3]), y: toNumber(raw[4]) };
      const weight = Number(raw[5]);
      for (let i = 1; i <= 12; i++) current.push(conicPoint(prev, cp, end, weight, i / 12));
    } else if (code === 4) {
      const prev = current[current.length - 1] || { x: 0, y: 0 };
      const c1 = { x: toNumber(raw[1]), y: toNumber(raw[2]) };
      const c2 = { x: toNumber(raw[3]), y: toNumber(raw[4]) };
      const end = { x: toNumber(raw[5]), y: toNumber(raw[6]) };
      for (let i = 1; i <= 10; i++) current.push(cubicPoint(prev, c1, c2, end, i / 10));
    } else if (code === 5) {
      pushCurrent();
    }
  }
  pushCurrent();
  return subpaths;
}

export function platePointInPolygon(polygon: PlatePoint[], point: PlatePoint): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;
    if (((yi > point.y) !== (yj > point.y)) && (point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}

export function platePointInSubpaths(subpaths: PlatePoint[][], point: PlatePoint): boolean {
  let inside = false;
  for (const poly of subpaths) {
    if (platePointInPolygon(poly, point)) inside = !inside;
  }
  return inside;
}

export function plateDistanceToSegment(point: PlatePoint, a: PlatePoint, b: PlatePoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-9) return Math.hypot(point.x - a.x, point.y - a.y);
  const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lenSq));
  return Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy));
}

function pointInPolygonOrNear(polygon: PlatePoint[], point: PlatePoint, tolerance: number): boolean {
  if (platePointInPolygon(polygon, point)) return true;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    if (plateDistanceToSegment(point, a, b) <= tolerance) return true;
  }
  return false;
}

function nearSubpaths(subpaths: PlatePoint[][], point: PlatePoint, tolerance: number): boolean {
  for (const poly of subpaths) {
    for (let i = 1; i < poly.length; i++) {
      if (plateDistanceToSegment(point, poly[i - 1], poly[i]) <= tolerance) return true;
    }
    if (poly.length === 1 && Math.hypot(point.x - poly[0].x, point.y - poly[0].y) <= tolerance) return true;
  }
  return false;
}

function pointsBoundsCenter(points: PlatePoint[]): { center: PlatePoint; extent: number } {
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

function usesAbsolutePoints(points: PlatePoint[], item: PlateShapeLike, worldTolerance: number): boolean {
  const pos = { x: toNumber(item.position?.x), y: toNumber(item.position?.y) };
  if (Math.hypot(pos.x, pos.y) < 1e-6) return false;
  const { center, extent } = pointsBoundsCenter(points);
  return Math.hypot(pos.x - center.x, pos.y - center.y) <= extent * 0.55 + worldTolerance;
}

type PlateGeometry = {
  containsLocal?: (point: PlatePoint) => boolean;
  containsWorld: (point: PlatePoint) => boolean;
  subpaths?: PlatePoint[][];
  absolute?: boolean;
  tolerance?: number;
  extent: number;
  kind: "shape" | "polygon" | "line";
};

function buildPlateGeometry(item: PlateShapeLike): PlateGeometry | null {
  const type = String(item.type || "").toUpperCase();
  const style = item.style || {};
  const strokeWidth = Math.max(0, toNumber(style.strokeWidth));
  const baseTolerance = strokeWidth / 2 + 4;
  const itemScale = item.scale;
  const minScale = Math.max(0.0001, Math.min(Math.abs(toNumber(itemScale?.x, 1)) || 1, Math.abs(toNumber(itemScale?.y, 1)) || 1));
  const localTolerance = (worldTol: number) => worldTol / minScale;

  if (type === "SHAPE") {
    const width = Math.max(1, toNumber(item.width, 1));
    const height = Math.max(1, toNumber(item.height, 1));
    const halfW = width / 2;
    const shapeType = String(item.shapeType || "RECTANGLE").toUpperCase();
    const absSx = Math.abs(toNumber(item.scale?.x, 1)) || 1;
    const absSy = Math.abs(toNumber(item.scale?.y, 1)) || 1;
    const tol = localTolerance(baseTolerance);
    const pos = { x: toNumber(item.position?.x), y: toNumber(item.position?.y) };
    const extent = Math.max(width * absSx, height * absSy);
    // No OBR a origem local varia por tipo de forma:
    // - RECTANGLE: position é o canto superior esquerdo (0..width, 0..height);
    // - CIRCLE: position é o centro; raio = menor dimensão / 2;
    // - HEXAGON: position é o centro (hexágono regular apontando para cima);
    // - TRIANGLE: position é o vértice superior (topo-centro), base abaixo.
    if (shapeType === "CIRCLE") {
      const radius = Math.min(width * absSx, height * absSy) / 2 + baseTolerance;
      const containsWorld = (world: PlatePoint): boolean => {
        const dx = world.x - pos.x;
        const dy = world.y - pos.y;
        return dx * dx + dy * dy <= radius * radius;
      };
      return { kind: "shape", extent, containsWorld };
    }
    let polygon: PlatePoint[];
    if (shapeType === "TRIANGLE") {
      polygon = [
        { x: 0, y: 0 },
        { x: halfW, y: height },
        { x: -halfW, y: height }
      ];
    } else if (shapeType === "HEXAGON") {
      polygon = [
        Math.PI / 2,
        Math.PI / 6,
        -Math.PI / 6,
        -Math.PI / 2,
        (-5 * Math.PI) / 6,
        (5 * Math.PI) / 6
      ].map(angle => ({ x: Math.cos(angle) * halfW, y: Math.sin(angle) * halfW }));
    } else {
      polygon = [
        { x: 0, y: 0 },
        { x: width, y: 0 },
        { x: width, y: height },
        { x: 0, y: height }
      ];
    }
    const containsWorld = (world: PlatePoint): boolean => {
      const local = plateWorldToLocal(item, world);
      return pointInPolygonOrNear(polygon, local, tol);
    };
    return { kind: "shape", extent, containsWorld };
  }

  let subpaths: PlatePoint[][] = [];
  if (type === "LINE") {
    const rawPoly: PlatePoint[] = Array.isArray(item.points) && item.points.length > 1
      ? item.points.map(point => ({ x: toNumber(point.x), y: toNumber(point.y) }))
      : [
          { x: toNumber(item.startPosition?.x), y: toNumber(item.startPosition?.y) },
          { x: toNumber(item.endPosition?.x), y: toNumber(item.endPosition?.y) }
        ];
    subpaths = [rawPoly];
  } else if (type === "PATH") {
    subpaths = parsePlatePathSubpaths(item.commands);
  } else if (type === "CURVE") {
    const points = Array.isArray(item.points) ? item.points : [];
    if (points.length > 1) {
      const mapped = points.map(point => ({ x: toNumber(point.x), y: toNumber(point.y) }));
      const curveBounds = pointsBoundsCenter(mapped);
      // No OBR a CURVE gira/escala em torno do centro do próprio traçado e
      // `position` é a posição final desse centro; os pontos são relativos a ele.
      subpaths = [mapped.map(point => ({ x: point.x - curveBounds.center.x, y: point.y - curveBounds.center.y }))];
    }
  }
  if (!subpaths.length) return null;
  const allPoints = subpaths.flat();
  const bounds = pointsBoundsCenter(allPoints);
  const curveTol = type === "CURVE" ? baseTolerance + Math.max(8, strokeWidth) : baseTolerance;
  // CURVE já está no referencial local (relativo ao centro do traçado).
  const absolute = type === "CURVE" ? false : usesAbsolutePoints(allPoints, item, curveTol + 8);
  const tol = localTolerance(curveTol);
  const closed =
    type === "CURVE"
      ? item.closed !== false && item.style?.closed !== false
      : true;
  const containsWorld = (world: PlatePoint): boolean => {
    if (absolute) {
      return (closed && platePointInSubpaths(subpaths, world)) || nearSubpaths(subpaths, world, curveTol);
    }
    const local = plateWorldToLocal(item, world);
    return (closed && platePointInSubpaths(subpaths, local)) || nearSubpaths(subpaths, local, tol);
  };
  return {
    kind: type === "LINE" ? "line" : "polygon",
    subpaths,
    absolute,
    tolerance: curveTol,
    extent: bounds.extent,
    containsWorld
  };
}

export function pressurePlateContainsPoint(item: PlateShapeLike, world: PlatePoint): boolean {
  const geometry = buildPlateGeometry(item);
  return geometry ? geometry.containsWorld(world) : false;
}

/**
 * Testa se o segmento a→b toca a forma. Além dos extremos, amostra o caminho
 * para capturar o token atravessando a placa entre dois quadros de arraste.
 */
export function pressurePlateIntersectsSegment(item: PlateShapeLike, a: PlatePoint, b: PlatePoint): boolean {
  const geometry = buildPlateGeometry(item);
  if (!geometry) return false;
  if (geometry.containsWorld(a) || geometry.containsWorld(b)) return true;
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length <= 0.001) return false;
  const worldExtent = Math.max(1, geometry.extent);
  const step = Math.max(2, worldExtent / 10);
  const samples = Math.max(4, Math.min(160, Math.ceil(length / step)));
  for (let i = 1; i < samples; i++) {
    const t = i / samples;
    const point = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    if (geometry.containsWorld(point)) return true;
  }
  return false;
}

export type PlateTokenLike = {
  id?: string;
  position?: PlatePoint;
  rotation?: number;
  scale?: PlatePoint;
  width?: number;
  height?: number;
  type?: string;
  layer?: string;
};

function tokenFootprintPoints(token: PlateTokenLike): PlatePoint[] {
  const center = { x: toNumber(token.position?.x), y: toNumber(token.position?.y) };
  const width = Math.max(1, toNumber(token.width, 100));
  const height = Math.max(1, toNumber(token.height, 100));
  const sx = Math.abs(toNumber(token.scale?.x, 1)) || 1;
  const sy = Math.abs(toNumber(token.scale?.y, 1)) || 1;
  const halfW = (width * sx) / 2;
  const halfH = (height * sy) / 2;
  const rotation = toNumber(token.rotation);
  // Grade 3×3: centro, cantos e pontos médios das bordas. Isso detecta
  // sobreposição mesmo quando nenhum canto do token cai dentro da placa.
  const offsetsX = [-halfW, 0, halfW];
  const offsetsY = [-halfH, 0, halfH];
  const points: PlatePoint[] = [center];
  for (const oy of offsetsY) {
    for (const ox of offsetsX) {
      if (ox === 0 && oy === 0) continue;
      const rotated = rotatePlatePoint({ x: ox, y: oy }, rotation);
      points.push({ x: center.x + rotated.x, y: center.y + rotated.y });
    }
  }
  return points;
}

/**
 * Critério de "entrar na área" (v0.23.19): verdadeiro quando o CENTRO do
 * token está dentro da área da placa ou cruza a área no caminho entre
 * `previousCenter` e a posição atual. A borda/corpo do token pode encostar
 * ou sobrepor a placa sem acionar; o acionamento acontece quando o centro
 * do token entra na área, para o token atravessar a borda e ficar preso
 * dentro dela (e não parado do lado de fora, só encostando).
 */
export function tokenCenterEntersPressurePlate(
  plateItem: PlateShapeLike,
  token: PlateTokenLike,
  previousCenter?: PlatePoint
): boolean {
  const center = { x: toNumber(token.position?.x), y: toNumber(token.position?.y) };
  if (pressurePlateContainsPoint(plateItem, center)) return true;
  if (previousCenter && (Math.abs(previousCenter.x - center.x) > 0.01 || Math.abs(previousCenter.y - center.y) > 0.01)) {
    return pressurePlateIntersectsSegment(plateItem, previousCenter, center);
  }
  return false;
}

/**
 * Verdadeiro quando o token está sobre a placa ou cruza a placa no caminho
 * entre `previousCenter` e a posição atual (arraste contínuo).
 */
export function tokenTouchesPressurePlate(
  plateItem: PlateShapeLike,
  token: PlateTokenLike,
  previousCenter?: PlatePoint
): boolean {
  const geometry = buildPlateGeometry(plateItem);
  if (!geometry) return false;
  const center = { x: toNumber(token.position?.x), y: toNumber(token.position?.y) };
  if (geometry.containsWorld(center)) return true;
  for (const point of tokenFootprintPoints(token)) {
    if (geometry.containsWorld(point)) return true;
  }
  if (previousCenter && (Math.abs(previousCenter.x - center.x) > 0.01 || Math.abs(previousCenter.y - center.y) > 0.01)) {
    if (pressurePlateIntersectsSegment(plateItem, previousCenter, center)) return true;
    // O corpo do token também varre o mapa durante o arraste: verifica os cantos.
    const footprint = tokenFootprintPoints(token).slice(1);
    const prevCenter = { x: previousCenter.x, y: previousCenter.y };
    for (const corner of footprint) {
      const offset = { x: corner.x - center.x, y: corner.y - center.y };
      if (pressurePlateIntersectsSegment(plateItem, { x: prevCenter.x + offset.x, y: prevCenter.y + offset.y }, corner)) return true;
    }
  }
  return false;
}
