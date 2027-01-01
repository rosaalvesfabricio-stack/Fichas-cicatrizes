/**
 * Templates de área (v0.23.0): cone, círculo, linha e cubo.
 *
 * Toda a geometria é resolvida em células da grade para que a área atingida e
 * a distância de cada token sigam a grade da cena, e não pixels arbitrários.
 * O módulo é puro (sem SDK) para ser testável isoladamente.
 */

export interface AreaPoint {
  x: number;
  y: number;
}

export type AreaTemplateKind = "cone" | "circle" | "line" | "cube";
export type GridMetric = "euclidean" | "chebyshev" | "manhattan";

export interface AreaTemplateSpec {
  kind: AreaTemplateKind;
  /** Ponto de origem em coordenadas de mundo (o centro da célula que o contém é usado). */
  origin: AreaPoint;
  /** Raio (círculo), comprimento (cone/linha) ou lado (cubo), em metros. */
  sizeMeters: number;
  /** Direção em graus, sentido horário a partir do leste (+x), no sistema de mundo (y para baixo). */
  directionDeg?: number;
  /** Abertura do cone em graus (padrão 90). */
  angleDeg?: number;
  /** Largura da linha em metros (padrão: uma célula da grade). */
  widthMeters?: number;
  /** Metros por célula da grade. */
  gridMeters: number;
  /** Tamanho da célula em unidades de mundo (DPI da grade). */
  cellSizeWorld: number;
  /** Métrica de distância pela grade (padrão: Chebyshev, como na grade padrão). */
  metric?: GridMetric;
}

export interface AreaCell {
  /** Coordenada absoluta da célula (inteiro, chão). */
  cx: number;
  cy: number;
  /** Deslocamento em células a partir da célula de origem. */
  dx: number;
  dy: number;
  /** Distância pela grade até a origem, em metros. */
  distanceMeters: number;
}

export interface AreaTemplateToken {
  id: string;
  name?: string;
  position: AreaPoint;
}

export interface AreaAffectedToken {
  id: string;
  name: string;
  cell: { cx: number; cy: number };
  distanceMeters: number;
}

export interface AreaTemplateResult {
  kind: AreaTemplateKind;
  originCell: { cx: number; cy: number };
  originWorld: AreaPoint;
  cells: AreaCell[];
  affected: AreaAffectedToken[];
  totalAffected: number;
  label: string;
}

export const AREA_TEMPLATE_LIMIT_CELLS = 900;
const MAX_CELLS_PER_AXIS = 80;

export function areaTemplateKindLabel(kind: AreaTemplateKind): string {
  switch (kind) {
    case "cone": return "Cone";
    case "circle": return "Círculo";
    case "line": return "Linha";
    case "cube": return "Cubo";
  }
}

function fmtMeters(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return `${String(rounded).replace(".", ",")} m`;
}

export function areaTemplateLabel(spec: Pick<AreaTemplateSpec, "kind" | "sizeMeters" | "angleDeg" | "widthMeters" | "gridMeters">): string {
  const size = fmtMeters(Math.max(0, Number(spec.sizeMeters) || 0));
  switch (spec.kind) {
    case "circle": return `Círculo · raio ${size}`;
    case "cone": return `Cone · ${size} (${Math.round(Number(spec.angleDeg) || 90)}°)`;
    case "line": return `Linha · ${size} × ${fmtMeters(Number(spec.widthMeters) > 0 ? Number(spec.widthMeters) : (Number(spec.gridMeters) || 1.5))}`;
    case "cube": return `Cubo · lado ${size}`;
  }
}

function safeCellSize(spec: AreaTemplateSpec): number {
  return Number(spec.cellSizeWorld) > 0 ? Number(spec.cellSizeWorld) : 100;
}

function safeGridMeters(spec: AreaTemplateSpec): number {
  return Number(spec.gridMeters) > 0 ? Number(spec.gridMeters) : 1.5;
}

export function worldToCell(point: AreaPoint, cellSizeWorld: number): { cx: number; cy: number } {
  const size = cellSizeWorld > 0 ? cellSizeWorld : 100;
  return {
    cx: Math.floor((Number(point?.x) || 0) / size),
    cy: Math.floor((Number(point?.y) || 0) / size)
  };
}

export function cellCenterWorld(cell: { cx: number; cy: number }, cellSizeWorld: number): AreaPoint {
  const size = cellSizeWorld > 0 ? cellSizeWorld : 100;
  return {
    x: cell.cx * size + size / 2,
    y: cell.cy * size + size / 2
  };
}

export function gridDistanceMeters(dx: number, dy: number, metric: GridMetric = "chebyshev"): number {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (metric === "euclidean") return Math.hypot(ax, ay);
  if (metric === "manhattan") return ax + ay;
  return Math.max(ax, ay);
}

function roundMeters(value: number): number {
  return Math.round(value * 10) / 10;
}

interface CellOffset {
  dx: number;
  dy: number;
  distanceCells: number;
}

function buildOffsets(spec: AreaTemplateSpec): CellOffset[] {
  const grid = safeGridMeters(spec);
  const metric: GridMetric = spec.metric || "chebyshev";
  const sizeMeters = Math.max(0, Number(spec.sizeMeters) || 0);
  const offsets = new Map<string, CellOffset>();
  const add = (dx: number, dy: number) => {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    if (Math.abs(dx) > MAX_CELLS_PER_AXIS || Math.abs(dy) > MAX_CELLS_PER_AXIS) return;
    const key = `${dx},${dy}`;
    if (offsets.has(key)) return;
    offsets.set(key, { dx, dy, distanceCells: gridDistanceMeters(dx, dy, metric) });
  };

  if (spec.kind === "circle") {
    const radiusCells = sizeMeters / grid;
    const reach = Math.ceil(radiusCells);
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        if (Math.hypot(dx, dy) <= radiusCells + 1e-6) add(dx, dy);
      }
    }
    add(0, 0);
  } else if (spec.kind === "cube") {
    const sideCells = Math.max(1, Math.round(sizeMeters / grid));
    const start = -Math.floor((sideCells - 1) / 2);
    const end = start + sideCells - 1;
    for (let dy = start; dy <= end; dy++) {
      for (let dx = start; dx <= end; dx++) add(dx, dy);
    }
  } else if (spec.kind === "line") {
    const lengthCells = Math.max(0, sizeMeters / grid);
    const widthMeters = Number(spec.widthMeters) > 0 ? Number(spec.widthMeters) : grid;
    const halfWidthCells = Math.max(0.5, widthMeters / grid / 2);
    const angle = ((Number(spec.directionDeg) || 0) * Math.PI) / 180;
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    const reach = Math.ceil(lengthCells + halfWidthCells) + 1;
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const along = dx * ux + dy * uy;
        const across = Math.abs(-dx * uy + dy * ux);
        if (along >= -1e-6 && along <= lengthCells + 1e-6 && across <= halfWidthCells + 1e-6) add(dx, dy);
      }
    }
    add(0, 0);
  } else {
    // Cone: setor circular com abertura configurável (padrão 90°).
    const lengthCells = Math.max(0, sizeMeters / grid);
    const halfAngle = (Math.max(1, Math.min(360, Number(spec.angleDeg) || 90)) * Math.PI) / 360;
    const angle = ((Number(spec.directionDeg) || 0) * Math.PI) / 180;
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    const reach = Math.ceil(lengthCells);
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const dist = Math.hypot(dx, dy);
        if (dist <= 1e-6) { add(dx, dy); continue; }
        if (dist > lengthCells + 1e-6) continue;
        const dot = (dx * ux + dy * uy) / dist;
        const clamped = Math.max(-1, Math.min(1, dot));
        const cellAngle = Math.acos(clamped);
        if (cellAngle <= halfAngle + 1e-6) add(dx, dy);
      }
    }
    add(0, 0);
  }

  const list = Array.from(offsets.values()).sort((a, b) => a.dy - b.dy || a.dx - b.dx);
  return list.length > AREA_TEMPLATE_LIMIT_CELLS ? list.slice(0, AREA_TEMPLATE_LIMIT_CELLS) : list;
}

/** Células (deslocamentos a partir da origem) cobertas pelo template. */
export function templateCellOffsets(spec: AreaTemplateSpec): Array<{ dx: number; dy: number; distanceMeters: number }> {
  const grid = safeGridMeters(spec);
  return buildOffsets(spec).map(cell => ({ dx: cell.dx, dy: cell.dy, distanceMeters: roundMeters(cell.distanceCells * grid) }));
}

/** Verifica se um ponto do mundo (pela célula que o contém) está dentro do template. */
export function templateContainsPoint(spec: AreaTemplateSpec, point: AreaPoint): boolean {
  const cellSize = safeCellSize(spec);
  const originCell = worldToCell(spec.origin, cellSize);
  const target = worldToCell(point, cellSize);
  const dx = target.cx - originCell.cx;
  const dy = target.cy - originCell.cy;
  const grid = safeGridMeters(spec);
  const metric: GridMetric = spec.metric || "chebyshev";
  if (spec.kind === "circle") {
    return Math.hypot(dx, dy) <= Math.max(0, Number(spec.sizeMeters) || 0) / grid + 1e-6;
  }
  if (spec.kind === "cube") {
    const sideCells = Math.max(1, Math.round((Number(spec.sizeMeters) || 0) / grid));
    const start = -Math.floor((sideCells - 1) / 2);
    const end = start + sideCells - 1;
    return dx >= start && dx <= end && dy >= start && dy <= end;
  }
  if (spec.kind === "line") {
    const lengthCells = Math.max(0, (Number(spec.sizeMeters) || 0) / grid);
    const widthMeters = Number(spec.widthMeters) > 0 ? Number(spec.widthMeters) : grid;
    const halfWidthCells = Math.max(0.5, widthMeters / grid / 2);
    const angle = ((Number(spec.directionDeg) || 0) * Math.PI) / 180;
    const along = dx * Math.cos(angle) + dy * Math.sin(angle);
    const across = Math.abs(-dx * Math.sin(angle) + dy * Math.cos(angle));
    return along >= -1e-6 && along <= lengthCells + 1e-6 && across <= halfWidthCells + 1e-6;
  }
  const lengthCells = Math.max(0, (Number(spec.sizeMeters) || 0) / grid);
  const halfAngle = (Math.max(1, Math.min(360, Number(spec.angleDeg) || 90)) * Math.PI) / 360;
  const angle = ((Number(spec.directionDeg) || 0) * Math.PI) / 180;
  const dist = Math.hypot(dx, dy);
  if (dist <= 1e-6) return true;
  if (dist > lengthCells + 1e-6) return false;
  const dot = (dx * Math.cos(angle) + dy * Math.sin(angle)) / dist;
  const cellAngle = Math.acos(Math.max(-1, Math.min(1, dot)));
  void metric;
  return cellAngle <= halfAngle + 1e-6;
}

/** Avalia o template contra os tokens da cena (posição em coordenadas de mundo). */
export function evaluateAreaTemplate(spec: AreaTemplateSpec, tokens: AreaTemplateToken[]): AreaTemplateResult {
  const cellSize = safeCellSize(spec);
  const grid = safeGridMeters(spec);
  const metric: GridMetric = spec.metric || "chebyshev";
  const originCell = worldToCell(spec.origin, cellSize);
  const offsets = buildOffsets(spec);
  const cells: AreaCell[] = offsets.map(offset => ({
    cx: originCell.cx + offset.dx,
    cy: originCell.cy + offset.dy,
    dx: offset.dx,
    dy: offset.dy,
    distanceMeters: roundMeters(offset.distanceCells * grid)
  }));
  const cellIndex = new Map<string, AreaCell>();
  for (const cell of cells) cellIndex.set(`${cell.dx},${cell.dy}`, cell);
  const affected: AreaAffectedToken[] = [];
  for (const token of tokens || []) {
    if (!token || typeof token.id !== "string" || !token.id) continue;
    const cell = worldToCell(token.position, cellSize);
    const dx = cell.cx - originCell.cx;
    const dy = cell.cy - originCell.cy;
    if (!cellIndex.has(`${dx},${dy}`)) continue;
    affected.push({
      id: token.id,
      name: String(token.name || token.id),
      cell,
      distanceMeters: roundMeters(gridDistanceMeters(dx, dy, metric) * grid)
    });
  }
  affected.sort((a, b) => a.distanceMeters - b.distanceMeters || a.name.localeCompare(b.name, "pt-BR"));
  return {
    kind: spec.kind,
    originCell,
    originWorld: cellCenterWorld(originCell, cellSize),
    cells,
    affected,
    totalAffected: affected.length,
    label: areaTemplateLabel(spec)
  };
}

/** Contorno aproximado do template em coordenadas de mundo (para desenhar no mapa). */
export function templateOutlineWorld(spec: AreaTemplateSpec): AreaPoint[] {
  const cellSize = safeCellSize(spec);
  const grid = safeGridMeters(spec);
  const origin = cellCenterWorld(worldToCell(spec.origin, cellSize), cellSize);
  const sizeMeters = Math.max(0, Number(spec.sizeMeters) || 0);
  const toWorld = (dxCells: number, dyCells: number): AreaPoint => ({
    x: origin.x + dxCells * cellSize,
    y: origin.y + dyCells * cellSize
  });
  if (spec.kind === "circle") {
    const radiusCells = sizeMeters / grid;
    const points: AreaPoint[] = [];
    const steps = 36;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      points.push(toWorld(Math.cos(a) * radiusCells, Math.sin(a) * radiusCells));
    }
    return points;
  }
  if (spec.kind === "cube") {
    const sideCells = Math.max(1, Math.round(sizeMeters / grid));
    const start = -Math.floor((sideCells - 1) / 2);
    const end = start + sideCells;
    return [toWorld(start, start), toWorld(end, start), toWorld(end, end), toWorld(start, end)];
  }
  const lengthCells = sizeMeters / grid;
  const angle = ((Number(spec.directionDeg) || 0) * Math.PI) / 180;
  if (spec.kind === "line") {
    const widthMeters = Number(spec.widthMeters) > 0 ? Number(spec.widthMeters) : grid;
    const half = Math.max(0.5, widthMeters / grid / 2);
    const ux = Math.cos(angle), uy = Math.sin(angle);
    const px = -uy, py = ux;
    const corner = (t: number, p: number) => toWorld(ux * t + px * p, uy * t + py * p);
    return [corner(0, half), corner(lengthCells, half), corner(lengthCells, -half), corner(0, -half)];
  }
  // Cone: origem + arco.
  const halfAngle = (Math.max(1, Math.min(360, Number(spec.angleDeg) || 90)) * Math.PI) / 360;
  const points: AreaPoint[] = [toWorld(0, 0)];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const a = angle - halfAngle + (i / steps) * (halfAngle * 2);
    points.push(toWorld(Math.cos(a) * lengthCells, Math.sin(a) * lengthCells));
  }
  return points;
}
