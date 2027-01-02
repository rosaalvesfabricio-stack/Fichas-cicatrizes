import OBR from "@owlbear-rodeo/sdk";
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

const EXT_ID = "com.rosaalvesfabricio.cicatrizes";
const ROOM_TRAVEL_KEY = `${EXT_ID}/travel-state`;
const ROOM_CALENDAR_KEY = `${EXT_ID}/calendar-state`;
const RULER_COMMAND_CHANNEL = `${EXT_ID}/ruler-command`;
const MENU_ID = `${EXT_ID}/mount-travel-menu`;
const WINDOW_ID = `${EXT_ID}/travel-calendar-window`;

/* ---------- Tema do calendário igual ao da ficha ---------- */
const THEME_STORAGE_KEY = "cicatrizes_sheet_theme";
const THEME_CHANNEL_NAME = "cicatrizes-sheet-theme";
const SHEET_THEME_NAMES = ["ember", "forest", "steel", "parchment", "blood", "abyss", "violet", "ashen"] as const;
const SYSTEM_THEME_PREF = "system";
let travelThemeChannel: BroadcastChannel | null = null;
let travelThemeBound = false;
let activeTravelThemePreference: string | null = null;

function isSheetThemePreference(value: unknown): value is string {
  return typeof value === "string" && (value === SYSTEM_THEME_PREF || (SHEET_THEME_NAMES as readonly string[]).includes(value));
}

function resolveSheetThemeName(preference: string): string {
  if (preference === SYSTEM_THEME_PREF) {
    try { return window.matchMedia("(prefers-color-scheme: light)").matches ? "parchment" : "ember"; } catch { return "ember"; }
  }
  return (SHEET_THEME_NAMES as readonly string[]).includes(preference) ? preference : "ember";
}

function readStoredSheetThemePreference(): string {
  if (isSheetThemePreference(activeTravelThemePreference)) return activeTravelThemePreference;
  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get("theme");
  if (isSheetThemePreference(fromQuery)) return fromQuery;
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY) || "";
    if (isSheetThemePreference(stored)) return stored;
  } catch { /* armazenamento indisponível */ }
  return "ember";
}

function applyTravelTheme(preference?: string): void {
  const pref = isSheetThemePreference(preference) ? preference : readStoredSheetThemePreference();
  const resolved = resolveSheetThemeName(pref);
  activeTravelThemePreference = pref;
  document.documentElement.dataset.theme = resolved;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    const palette: Record<string, string> = { ember: "#120d0a", forest: "#080e0b", steel: "#090c12", parchment: "#e8dec9", blood: "#080405", abyss: "#050b12", violet: "#0d0915", ashen: "#111315" };
    meta.setAttribute("content", palette[resolved] || palette.ember);
  }
  // Quando o tema muda ao vivo (BroadcastChannel/storage), guarda a preferência
  // para que novas janelas abertas a partir daqui herdem o mesmo tema.
  if (preference !== undefined && isSheetThemePreference(preference)) {
    try { localStorage.setItem(THEME_STORAGE_KEY, preference); } catch { /* armazenamento indisponível */ }
  }
}

export function initTravelTheme(): void {
  applyTravelTheme();
  if (travelThemeBound) return;
  travelThemeBound = true;
  const refreshFromStorage = (event?: StorageEvent) => {
    if (event && event.key && event.key !== THEME_STORAGE_KEY) return;
    if (event && isSheetThemePreference(event.newValue)) applyTravelTheme(event.newValue);
    else applyTravelTheme();
  };
  window.addEventListener("storage", refreshFromStorage);
  try { window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => applyTravelTheme()); } catch { /* sem suporte */ }
  try {
    if (typeof BroadcastChannel !== "undefined") {
      travelThemeChannel = new BroadcastChannel(THEME_CHANNEL_NAME);
      travelThemeChannel.onmessage = (event) => {
        const data = event.data as { theme?: string } | string | null;
        const theme = typeof data === "string" ? data : data?.theme;
        if (isSheetThemePreference(theme)) applyTravelTheme(theme);
      };
    }
  } catch { travelThemeChannel = null; }
}

export type CalendarMonth = { name: string; days: number };
export type CalendarSeason = { name: string; icon: string; startMonth: number; length: number; note: string };
export type CalendarPico = { name: string; month: number; startDay: number; endDay: number; description: string };
export type CalendarFestival = { month: number; day: number; name: string; description: string };
export type CalendarConfig = {
  version: 2;
  months: CalendarMonth[];
  weekdays: string[];
  hoursPerDay: number;
  minutesPerHour: number;
  startYear: number;
  seasons: CalendarSeason[];
  picos: CalendarPico[];
  festivals: CalendarFestival[];
};
export type CampaignDate = { year: number; month: number; day: number; hour: number; minute: number; dayIndex: number };
type TravelPace = string;
type Terrain = "normal" | "difficult" | "very-difficult";
type TripSegment = { id: string; date: string; hours: number; distanceKm: number; cost: number; note: string };
type Trip = {
  id: string; tokenId: string; mountName: string; origin: string; destination: string;
  totalKm: number; coveredKm: number; pace: TravelPace; terrain: Terrain;
  hoursPerSegment: number; costPerTravelerDay: number; travelers: number;
  mountCostPerDay: number; otherCostPerDay: number; segments: TripSegment[];
  status: "active" | "paused" | "completed"; createdAt: number; updatedAt: number;
};
type RoomTravelState = { trips: Trip[]; updatedAt?: number; schemaVersion?: number };

/**
 * Calendário Onairad (Filly) — 24 meses, 668 dias por ano, quatro estações
 * de seis meses, semana de 7 dias, Pico do Verão em Carneiro e Pico do
 * Inverno em Lobo (provisório: o Cofre ainda não nomeia o mês do Pico do
 * Inverno). Sete nomes de meses não constam no Cofre e estão marcados com
 * asterisco na documentação; todos podem ser editados pelo Mestre.
 */
export const ONAIRAD_WEEKDAYS = ["Primeiro Sol", "Segundo Sol", "Terceiro Sol", "Quarto Sol", "Quinto Sol", "Sexto Sol", "Sétimo Sol"];
const LEGACY_WEEKDAY_NAMES: Record<string, string> = {
  "Lunário": "Primeiro Sol",
  "Márdio": "Segundo Sol",
  "Merídio": "Terceiro Sol",
  "Jovário": "Quarto Sol",
  "Venerário": "Quinto Sol",
  "Saturnário": "Sexto Sol",
  "Dominário": "Sétimo Sol"
};
const weekdayKey = (value: string) => String(value ?? "").trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
const LEGACY_WEEKDAY_BY_KEY = new Map(Object.entries(LEGACY_WEEKDAY_NAMES).map(([name, replacement]) => [weekdayKey(name), replacement]));
/** Migra os nomes antigos dos dias da semana (Lunário…Dominário) para Primeiro Sol…Sétimo Sol. */
export function migrateLegacyWeekdays(list: string[]): string[] {
  return list.map(day => {
    const clean = String(day ?? "").trim();
    if (!clean) return clean;
    return LEGACY_WEEKDAY_NAMES[clean] || LEGACY_WEEKDAY_BY_KEY.get(weekdayKey(clean)) || clean;
  });
}
export const ONAIRAD_MONTHS: CalendarMonth[] = [
  // Primavera (1–6)
  { name: "Sagitário", days: 28 }, { name: "Capricórnio", days: 28 }, { name: "Aquário", days: 28 },
  { name: "Peixes", days: 27 }, { name: "Virgem", days: 28 }, { name: "Cumba", days: 28 },
  // Verão (7–12)
  { name: "Tula", days: 28 }, { name: "Rixaba", days: 28 }, { name: "Leão", days: 28 },
  { name: "Carneiro", days: 28 }, { name: "Gêmeos", days: 28 }, { name: "Touro", days: 28 },
  // Outono (13–18)
  { name: "Balança", days: 28 }, { name: "Escorpião", days: 28 }, { name: "Carca", days: 28 },
  { name: "Câncer", days: 27 }, { name: "Foice", days: 27 }, { name: "Brasa", days: 28 },
  // Inverno (19–24)
  { name: "Cânia", days: 28 }, { name: "Véu", days: 28 }, { name: "Coroa", days: 28 },
  { name: "Lobo", days: 28 }, { name: "Corvo", days: 28 }, { name: "Névoa", days: 27 }
];
export const ONAIRAD_SEASONS: CalendarSeason[] = [
  { name: "Primavera", icon: "✿", startMonth: 0, length: 6, note: "Estação do plantio e das festividades; o Semeamento abre os trabalhos nos campos." },
  { name: "Verão", icon: "☀", startMonth: 6, length: 6, note: "Estação quente e longa; o Pico do Verão traz calor mortal em Carneiro." },
  { name: "Outono", icon: "🍂", startMonth: 12, length: 6, note: "Tempo de colheita e preparação para o inverno; a Grande Colheita marca o fim do plantio." },
  { name: "Inverno", icon: "❄", startMonth: 18, length: 6, note: "Estação fria e escura; o Pico do Inverno traz frio avassalador e estradas perigosas." }
];
export const ONAIRAD_PICOS: CalendarPico[] = [
  { name: "Pico do Verão", month: 9, startDay: 22, endDay: 28, description: "Semana de calor extremo em Carneiro: risco de insolação, exaustão e falta de água. Viagens e esforço físico são perigosos." },
  { name: "Pico do Inverno", month: 21, startDay: 22, endDay: 28, description: "Semana de frio avassalador (mês provisório: Lobo): risco de hipotermia, neve e estradas bloqueadas." }
];
export const ONAIRAD_FESTIVALS: CalendarFestival[] = [
  { month: 0, day: 1, name: "Dia da Paz", description: "Ano novo em Onairad: hostilidades cessam e todo o mundo celebra tréguas, desfiles e banquetes." },
  { month: 0, day: 15, name: "O Semeamento", description: "Terceira semana da primavera: votos e orações por uma boa colheita." },
  { month: 1, day: 19, name: "Marés Luminosas", description: "Águas costeiras bioluminescentes, mercados e rituais aos deuses marinhos." },
  { month: 2, day: 12, name: "Artesãos Errantes", description: "Feira de artesãos viajantes, artefatos encantados e trocas culturais." },
  { month: 4, day: 1, name: "Peregrinação das Luminárias", description: "A cada década, devotos do Deus das Chamas sobem ao Pico da Lança." },
  { month: 4, day: 9, name: "Espadas Cruzadas", description: "Torneios, justas e juramentos solenes de cavaleiros." },
  { month: 5, day: 27, name: "As Máscaras Eternas", description: "A cada década, festa de máscaras mágicas na última noite da primavera." },
  { month: 6, day: 23, name: "Torneio dos Arcanos", description: "A cada cinco anos, conjuradores de todas as terras competem em Alhahí." },
  { month: 7, day: 17, name: "Ascensão de Lében", description: "Banquetes em família celebram a mortal que ascendeu à divindade." },
  { month: 8, day: 28, name: "Dia da Reminiscência", description: "Período temido em que mortos retornam; rituais de proteção são realizados." },
  { month: 9, day: 26, name: "Dragões Marinhos", description: "Corrida de barcos com esculturas de dragões nas cidades costeiras." },
  { month: 9, day: 27, name: "Ventos Sussurrantes", description: "Três dias de dança e rituais ao poder dos ventos, no auge do verão." },
  { month: 12, day: 3, name: "O Dragão de Ferro", description: "A cada década, torneio em fortaleza antiga com prêmio dado por Adapse." },
  { month: 13, day: 13, name: "A Queda das Luzes", description: "Três dias de estrelas cadentes; a magia atinge seu auge em todo o continente." },
  { month: 14, day: 7, name: "A Grande Colheita", description: "Última grande colheita antes do inverno, vivida em cooperação." },
  { month: 18, day: 22, name: "Sombras Inquietas", description: "Noite de céu avermelhado em que as sombras se desprendem das pessoas." }
];
export const DEFAULT_CONFIG: CalendarConfig = {
  version: 2,
  months: ONAIRAD_MONTHS.map(month => ({ ...month })),
  weekdays: [...ONAIRAD_WEEKDAYS],
  hoursPerDay: 24,
  minutesPerHour: 60,
  startYear: 418,
  seasons: ONAIRAD_SEASONS.map(season => ({ ...season })),
  picos: ONAIRAD_PICOS.map(pico => ({ ...pico })),
  festivals: ONAIRAD_FESTIVALS.map(festival => ({ ...festival }))
};
export const DEFAULT_DATE: CampaignDate = { year: 418, month: 0, day: 1, hour: 8, minute: 0, dayIndex: 0 };
let cachedCalendar: { config: CalendarConfig; date: CampaignDate } | null = null;
let cachedTravel: RoomTravelState = { trips: [] };
let cachedPaces: CustomPace[] = [];
/** Maior `updatedAt` gravado localmente para o calendário; leituras antigas da sala são ignoradas. */
let lastCalendarSavedAt = 0;
let lastTravelSavedAt = 0;
let lastPacesSavedAt = 0;
let calendarGridView: { year: number; month: number } | null = null;
let calendarGridDateKey = "";
let currentRole: "GM" | "PLAYER" = "PLAYER";
let calendarWindowBound = false;
let editingTravelPaceId: string | null = null;
let currentWindowTokenId: string | null = null;
let currentWindowTokenName = "";

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;
const safeNumber = (value: unknown, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const escapeHtml = (value: unknown) => String(value ?? "").replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]!));
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const mod = (value: number, divisor: number) => ((value % divisor) + divisor) % divisor;

export function monthDays(config: CalendarConfig, monthIndex: number): number {
  const month = config.months[mod(monthIndex, Math.max(1, config.months.length))];
  return Math.max(1, Math.min(100, Math.floor(month?.days || 28)));
}
export function daysInYear(config: CalendarConfig): number {
  return config.months.reduce((sum, month) => sum + Math.max(1, Math.min(100, Math.floor(month.days || 1))), 0);
}
function dayOfYearIndex(config: CalendarConfig, date: Pick<CampaignDate, "month" | "day">): number {
  const month = Math.max(0, Math.min(config.months.length - 1, Math.floor(date.month)));
  let total = 0;
  for (let i = 0; i < month; i++) total += monthDays(config, i);
  return total + Math.max(1, Math.min(monthDays(config, month), Math.floor(date.day))) - 1;
}
export function weekdayIndex(config: CalendarConfig, date: Pick<CampaignDate, "year" | "month" | "day">): number {
  const weekdays = config.weekdays.length ? config.weekdays.length : 7;
  const dayCount = (Math.floor(date.year) - config.startYear) * daysInYear(config) + dayOfYearIndex(config, date);
  return mod(dayCount, weekdays);
}
function normalizeMonthList(raw: unknown): CalendarMonth[] {
  if (!Array.isArray(raw) || !raw.length) return DEFAULT_CONFIG.months.map(month => ({ ...month }));
  const parsed = raw.flatMap(entry => {
    if (typeof entry === "string") {
      const name = entry.trim();
      return name ? [{ name, days: 28 }] : [];
    }
    if (entry && typeof entry === "object") {
      const value = entry as Partial<CalendarMonth>;
      const name = String(value.name ?? "").trim();
      if (!name) return [];
      return [{ name: name.slice(0, 40), days: Math.max(1, Math.min(100, Math.floor(safeNumber(value.days, 28)))) }];
    }
    return [];
  });
  return parsed.length ? parsed : DEFAULT_CONFIG.months.map(month => ({ ...month }));
}
function normalizeConfig(raw: unknown): CalendarConfig {
  const value = raw && typeof raw === "object" ? raw as Partial<CalendarConfig> & { months?: unknown; daysPerMonth?: unknown } : {};
  const legacy = !Array.isArray(value.months) || value.months.some(month => typeof month === "string");
  if (legacy) {
    // Configuração antiga (12 meses de 30 dias): migra para Onairad preservando relógio e semana.
    return {
      ...clone(DEFAULT_CONFIG),
      weekdays: Array.isArray(value.weekdays) && value.weekdays.length ? migrateLegacyWeekdays(value.weekdays.map(day => String(day).trim()).filter(Boolean)) : clone(DEFAULT_CONFIG.weekdays),
      hoursPerDay: Math.max(1, Math.min(100, Math.floor(safeNumber(value.hoursPerDay, DEFAULT_CONFIG.hoursPerDay)))),
      minutesPerHour: Math.max(1, Math.min(100, Math.floor(safeNumber(value.minutesPerHour, DEFAULT_CONFIG.minutesPerHour)))),
      startYear: Math.floor(safeNumber(value.startYear, DEFAULT_CONFIG.startYear))
    };
  }
  const months = normalizeMonthList(value.months);
  const weekdays = migrateLegacyWeekdays(Array.isArray(value.weekdays) && value.weekdays.length
    ? value.weekdays.map(day => String(day).trim()).filter(Boolean).slice(0, 14)
    : [...DEFAULT_CONFIG.weekdays]);
  const seasons = Array.isArray(value.seasons) && value.seasons.length
    ? value.seasons.map((season, index) => {
      const item = season as Partial<CalendarSeason> | null;
      const fallback = DEFAULT_CONFIG.seasons[index] || ONAIRAD_SEASONS[0];
      return {
        name: String(item?.name || fallback.name).slice(0, 30),
        icon: String(item?.icon || fallback.icon).slice(0, 4),
        startMonth: Math.max(0, Math.min(months.length - 1, Math.floor(safeNumber(item?.startMonth, fallback.startMonth)))),
        length: Math.max(1, Math.min(months.length, Math.floor(safeNumber(item?.length, fallback.length)))),
        note: String(item?.note || fallback.note).slice(0, 220)
      };
    })
    : clone(DEFAULT_CONFIG.seasons);
  const picos = Array.isArray(value.picos) && value.picos.length
    ? value.picos.map((pico, index) => {
      const item = pico as Partial<CalendarPico> | null;
      const fallback = DEFAULT_CONFIG.picos[index] || ONAIRAD_PICOS[0];
      const month = Math.max(0, Math.min(months.length - 1, Math.floor(safeNumber(item?.month, fallback.month))));
      const maxDay = monthDays({ ...DEFAULT_CONFIG, months }, month);
      const startDay = Math.max(1, Math.min(maxDay, Math.floor(safeNumber(item?.startDay, fallback.startDay))));
      const endDay = Math.max(startDay, Math.min(maxDay, Math.floor(safeNumber(item?.endDay, fallback.endDay))));
      return {
        name: String(item?.name || fallback.name).slice(0, 40),
        month, startDay, endDay,
        description: String(item?.description || fallback.description).slice(0, 240)
      };
    })
    : clone(DEFAULT_CONFIG.picos);
  const festivals = Array.isArray(value.festivals) && value.festivals.length
    ? value.festivals.flatMap(festival => {
      if (!festival || typeof festival !== "object") return [];
      const item = festival as Partial<CalendarFestival>;
      const month = Math.floor(safeNumber(item.month, -1));
      const name = String(item.name || "").trim();
      if (month < 0 || month >= months.length || !name) return [];
      const day = Math.max(1, Math.min(months[month].days, Math.floor(safeNumber(item.day, 1))));
      return [{ month, day, name: name.slice(0, 60), description: String(item.description || "").slice(0, 220) }];
    })
    : clone(DEFAULT_CONFIG.festivals);
  return {
    version: 2,
    months,
    weekdays: weekdays.length ? weekdays : [...DEFAULT_CONFIG.weekdays],
    hoursPerDay: Math.max(1, Math.min(100, Math.floor(safeNumber(value.hoursPerDay, DEFAULT_CONFIG.hoursPerDay)))),
    minutesPerHour: Math.max(1, Math.min(100, Math.floor(safeNumber(value.minutesPerHour, DEFAULT_CONFIG.minutesPerHour)))),
    startYear: Math.floor(safeNumber(value.startYear, DEFAULT_CONFIG.startYear)),
    seasons, picos, festivals
  };
}
function normalizeDate(raw: unknown, config: CalendarConfig): CampaignDate {
  const value = raw && typeof raw === "object" ? raw as Partial<CampaignDate> : {};
  const month = Math.max(0, Math.min(config.months.length - 1, Math.floor(safeNumber(value.month, 0))));
  const date: CampaignDate = {
    year: Math.floor(safeNumber(value.year, config.startYear)),
    month,
    day: Math.max(1, Math.min(monthDays(config, month), Math.floor(safeNumber(value.day, 1)))),
    hour: Math.max(0, Math.min(config.hoursPerDay - 1, Math.floor(safeNumber(value.hour, 8)))),
    minute: Math.max(0, Math.min(config.minutesPerHour - 1, Math.floor(safeNumber(value.minute, 0)))),
    dayIndex: Math.max(0, Math.floor(safeNumber(value.dayIndex, 0)))
  };
  date.dayIndex = weekdayIndex(config, date);
  return date;
}
/** Migra dates do calendário antigo (meses de 30 dias) preservando ano, relógio e dia do ano. */
function migrateLegacyDate(raw: any, newConfig: CalendarConfig): CampaignDate {
  const oldDays = Math.max(1, Math.min(100, Math.floor(safeNumber(raw?.daysPerMonth, 30))));
  const oldMonths = Math.max(1, Math.floor(safeNumber(raw?.months?.length, 12)));
  const oldMonth = Math.max(0, Math.min(oldMonths - 1, Math.floor(safeNumber(raw?.month, 0))));
  const oldDay = Math.max(1, Math.min(oldDays, Math.floor(safeNumber(raw?.day, 1))));
  const oldDayOfYear = oldMonth * oldDays + (oldDay - 1);
  const newTotal = daysInYear(newConfig);
  let remaining = mod(oldDayOfYear, newTotal);
  let month = 0;
  while (month < newConfig.months.length - 1 && remaining >= monthDays(newConfig, month)) {
    remaining -= monthDays(newConfig, month);
    month++;
  }
  const date: CampaignDate = {
    year: Math.floor(safeNumber(raw?.year, newConfig.startYear)),
    month,
    day: Math.max(1, Math.min(monthDays(newConfig, month), remaining + 1)),
    hour: Math.max(0, Math.min(newConfig.hoursPerDay - 1, Math.floor(safeNumber(raw?.hour, 8)))),
    minute: Math.max(0, Math.min(newConfig.minutesPerHour - 1, Math.floor(safeNumber(raw?.minute, 0)))),
    dayIndex: 0
  };
  date.dayIndex = weekdayIndex(newConfig, date);
  return date;
}
export function getSeason(config: CalendarConfig, monthIndex: number): CalendarSeason | null {
  return config.seasons.find(season => monthIndex >= season.startMonth && monthIndex < season.startMonth + season.length) || null;
}
export function getPico(config: CalendarConfig, date: Pick<CampaignDate, "month" | "day">): CalendarPico | null {
  return config.picos.find(pico => pico.month === date.month && date.day >= pico.startDay && date.day <= pico.endDay) || null;
}
export function getFestivalsOn(config: CalendarConfig, date: Pick<CampaignDate, "month" | "day">): CalendarFestival[] {
  return config.festivals.filter(festival => festival.month === date.month && festival.day === date.day);
}
export type CalendarGridCell = {
  day: number;
  weekday: number;
  festivals: CalendarFestival[];
  pico: CalendarPico | null;
  isToday: boolean;
};
export type CalendarMonthGrid = {
  year: number;
  month: number;
  leading: number;
  totalCells: number;
  weeks: number;
  weekdayCount: number;
  cells: CalendarGridCell[];
};
/** Monta a grade visual de um mês: dias organizados em semanas a partir do dia da semana do dia 1. */
export function buildMonthGrid(
  config: CalendarConfig,
  year: number,
  month: number,
  today?: Pick<CampaignDate, "year" | "month" | "day"> | null
): CalendarMonthGrid {
  const safeMonth = Math.max(0, Math.min(config.months.length - 1, Math.floor(Number(month) || 0)));
  const safeYear = Math.floor(Number(year) || config.startYear);
  const weekdayCount = Math.max(1, config.weekdays.length || 7);
  const leading = weekdayIndex(config, { year: safeYear, month: safeMonth, day: 1 });
  const days = monthDays(config, safeMonth);
  const cells: CalendarGridCell[] = Array.from({ length: days }, (_, index) => {
    const day = index + 1;
    return {
      day,
      weekday: mod(leading + index, weekdayCount),
      festivals: getFestivalsOn(config, { month: safeMonth, day }),
      pico: getPico(config, { month: safeMonth, day }),
      isToday: Boolean(today && today.year === safeYear && today.month === safeMonth && today.day === day)
    };
  });
  const trailing = mod(weekdayCount - ((leading + days) % weekdayCount), weekdayCount);
  const totalCells = leading + days + trailing;
  return { year: safeYear, month: safeMonth, leading, totalCells, weeks: Math.ceil(totalCells / weekdayCount), weekdayCount, cells };
}
export function formatDate(config: CalendarConfig, date: CampaignDate) {
  const weekday = config.weekdays.length ? config.weekdays[mod(date.dayIndex, config.weekdays.length)] : "";
  const month = config.months[date.month] || { name: "Mês", days: 28 };
  const season = getSeason(config, date.month);
  const pico = getPico(config, date);
  const festivals = getFestivalsOn(config, date);
  return {
    weekday,
    month: month.name,
    date: `${date.day} de ${month.name}`,
    year: date.year,
    yearLabel: `Ano ${date.year} DA`,
    time: `${String(date.hour).padStart(2, "0")}:${String(date.minute).padStart(2, "0")}`,
    season,
    pico,
    festivals,
    full: `${weekday ? weekday + ", " : ""}${date.day} de ${month.name} de ${date.year} DA · ${String(date.hour).padStart(2, "0")}:${String(date.minute).padStart(2, "0")}`
  };
}
export function advanceDate(config: CalendarConfig, date: CampaignDate, minutes: number): CampaignDate {
  const next = { ...date };
  const perDay = config.hoursPerDay * config.minutesPerHour;
  const total = next.hour * config.minutesPerHour + next.minute + Math.max(0, Math.floor(minutes));
  const days = Math.floor(total / perDay);
  const within = total % perDay;
  next.hour = Math.floor(within / config.minutesPerHour);
  next.minute = within % config.minutesPerHour;
  for (let i = 0; i < days; i++) {
    next.day++;
    if (next.day > monthDays(config, next.month)) {
      next.day = 1;
      next.month++;
      if (next.month >= config.months.length) { next.month = 0; next.year++; }
    }
  }
  next.dayIndex = weekdayIndex(config, next);
  return next;
}
function upcomingFestivals(config: CalendarConfig, date: CampaignDate, limit = 4) {
  const total = daysInYear(config);
  const now = dayOfYearIndex(config, date);
  const list = config.festivals.map(festival => {
    const index = dayOfYearIndex(config, festival);
    const delta = mod(index - now, total);
    return { ...festival, delta };
  }).sort((a, b) => a.delta - b.delta || a.name.localeCompare(b.name, "pt-BR"));
  const seen = new Set<string>();
  const unique = list.filter(entry => {
    const key = entry.name.toLocaleLowerCase("pt-BR");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return unique.slice(0, limit);
}
function paceDistance(pace: TravelPace, paces: CustomPace[] = cachedPaces) { return findPace(pace, paces).kmPerDay; }
function terrainFactor(terrain: Terrain) { return terrain === "difficult" ? 2 / 3 : terrain === "very-difficult" ? 1 / 2 : 1; }
function tripDailyDistance(trip: Pick<Trip, "pace" | "terrain">, paces: CustomPace[] = cachedPaces) { return paceDistance(trip.pace, paces) * terrainFactor(trip.terrain); }
function tripDailyCost(trip: Pick<Trip, "travelers" | "costPerTravelerDay" | "mountCostPerDay" | "otherCostPerDay">) {
  return Math.max(0, trip.travelers * trip.costPerTravelerDay + trip.mountCostPerDay + trip.otherCostPerDay);
}
function tripEta(trip: Trip, config: CalendarConfig, date: CampaignDate) {
  if (trip.status === "completed" || trip.coveredKm >= trip.totalKm) {
    return { done: true, label: "Viagem concluída", date: "Destino alcançado", detail: "Nenhum trecho restante." };
  }
  const remaining = Math.max(0, trip.totalKm - trip.coveredKm);
  const daily = Math.max(0.01, tripDailyDistance(trip));
  const days = Math.max(1, Math.ceil(remaining / daily));
  const arrival = advanceDate(config, date, days * config.hoursPerDay * config.minutesPerHour);
  const f = formatDate(config, arrival);
  const weekday = f.weekday ? `${f.weekday}, ` : "";
  return {
    done: false,
    label: trip.status === "paused" ? "Chegada prevista (se retomar)" : "Chegada prevista",
    date: `${weekday}${f.date} · ${f.yearLabel} às ${f.time}`,
    detail: `${days} dia(s) de viagem · ${remaining.toFixed(1)} km restantes · ${daily.toFixed(1)} km/dia${f.pico ? ` · ${f.pico.name}` : ""}`
  };
}
const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/**
 * v0.23.10: o metadata da sala inteira precisa ficar abaixo de 16 kB. O
 * calendário padrão de Onairad sozinho ocupa ~4,5 kB; guardamos apenas as
 * diferenças em relação ao padrão (na prática, ~100 bytes para o calendário
 * padrão). Configurações antigas continuam sendo lidas sem migração manual.
 */
function compactCalendarConfig(config: CalendarConfig): Record<string, unknown> | null {
  const base = DEFAULT_CONFIG;
  const out: Record<string, unknown> = {};
  if (!Array.isArray(config.months) || !sameJson(config.months, base.months)) out.months = config.months;
  if (!Array.isArray(config.weekdays) || !sameJson(config.weekdays, base.weekdays)) out.weekdays = config.weekdays;
  if (config.hoursPerDay !== base.hoursPerDay) out.hoursPerDay = config.hoursPerDay;
  if (config.minutesPerHour !== base.minutesPerHour) out.minutesPerHour = config.minutesPerHour;
  if (config.startYear !== base.startYear) out.startYear = config.startYear;
  if (!Array.isArray(config.seasons) || !sameJson(config.seasons, base.seasons)) out.seasons = config.seasons;
  if (!Array.isArray(config.picos) || !sameJson(config.picos, base.picos)) out.picos = config.picos;
  if (!Array.isArray(config.festivals) || !sameJson(config.festivals, base.festivals)) out.festivals = config.festivals;
  return Object.keys(out).length ? out : null;
}
function encodeCalendarPayload(config: CalendarConfig, date: CampaignDate, updatedAt: number) {
  const normalizedConfig = normalizeConfig(config);
  const compact = compactCalendarConfig(normalizedConfig);
  const payload: Record<string, unknown> = { v: 2, date: normalizeDate(date, normalizedConfig), updatedAt };
  if (compact) payload.config = compact;
  return payload;
}
function parseCalendarState(rawCalendar: any): { config: CalendarConfig; date: CampaignDate; updatedAt: number } {
  if (!rawCalendar || typeof rawCalendar !== "object") {
    return { config: normalizeConfig(undefined), date: { ...DEFAULT_DATE }, updatedAt: 0 };
  }
  const isCompactV2 = rawCalendar.v === 2;
  const storedConfig = rawCalendar.config;
  let config: CalendarConfig;
  if (isCompactV2) {
    const patch = storedConfig && typeof storedConfig === "object" ? storedConfig : {};
    config = normalizeConfig({ ...JSON.parse(JSON.stringify(DEFAULT_CONFIG)), ...patch });
  } else {
    config = normalizeConfig(storedConfig);
  }
  const legacyConfig = !isCompactV2 && storedConfig && (!Array.isArray(storedConfig.months) || storedConfig.months.some((month: unknown) => typeof month === "string"));
  const date = rawCalendar.date
    ? (legacyConfig ? migrateLegacyDate({ ...rawCalendar.date, daysPerMonth: storedConfig?.daysPerMonth, months: storedConfig?.months }, config) : normalizeDate(rawCalendar.date, config))
    : { ...DEFAULT_DATE };
  return { config, date, updatedAt: Number(rawCalendar.updatedAt) || 0 };
}
async function readCalendarRaw(roomMetadata: Record<string, unknown>): Promise<any> {
  let rawCalendar = roomMetadata[ROOM_CALENDAR_KEY] as any;
  // v0.23.14: quando o valor grande é movido para a cena, a sala guarda um
  // ponteiro com o MESMO updatedAt do payload da cena. Nesse caso a cena é a
  // fonte real; sem isto o ponteiro (sem `date`) fazia o calendário voltar à
  // data padrão após recarregar a página.
  const roomIsPointer = Boolean(rawCalendar && typeof rawCalendar === "object" && rawCalendar[SCOPED_ROOM_POINTER_KEY] === 1);
  const roomStamp = Number(rawCalendar?.updatedAt) || 0;
  try {
    const sceneMeta = await (OBR.scene as any)?.getMetadata?.();
    const stored = readSceneStoredValue(sceneMeta as Record<string, any>, ROOM_CALENDAR_KEY);
    if (stored && stored.value !== undefined) {
      const sceneStamp = Number(stored.updatedAt) || 0;
      if (roomIsPointer || sceneStamp > roomStamp) rawCalendar = stored.value;
    }
  } catch { /* cena ainda não disponível */ }
  if (rawCalendar && typeof rawCalendar === "object" && rawCalendar[SCOPED_ROOM_POINTER_KEY] === 1) return null;
  return rawCalendar;
}
async function writeCalendarScenePayload(payload: Record<string, unknown>, stamp: number, serialized: string): Promise<void> {
  // v0.23.16: calendários pequenos continuam crus na cena (formato compatível
  // com a v0.23.14). Calendários grandes vão em partes de até 16 mil caracteres
  // para nunca estourar o limite de registro/mensagem da cena do Owlbear.
  if (serialized.length <= SCENE_SINGLE_MAX_CHARS) {
    await setSceneMetadataWithRetry({ [ROOM_CALENDAR_KEY]: payload });
    void removeObsoleteSceneParts(ROOM_CALENDAR_KEY, new Set<string>(), stamp);
    return;
  }
  await writeSceneStoredValue(ROOM_CALENDAR_KEY, payload, stamp, serialized);
}
async function writeCalendarPayload(payload: Record<string, unknown>): Promise<void> {
  const stamp = Number(payload.updatedAt) || Date.now();
  let serialized = "";
  try { serialized = JSON.stringify(payload) || ""; } catch { serialized = ""; }
  const pointer = { [SCOPED_ROOM_POINTER_KEY]: 1, updatedAt: stamp };
  if (serialized.length > SCOPED_ROOM_MAX_CHARS) {
    // Calendário grande: a cena guarda o payload completo (em partes, se preciso)
    // e a sala fica apenas com um ponteiro pequeno.
    await writeCalendarScenePayload(payload, stamp, serialized);
    try { await OBR.room.setMetadata({ [ROOM_CALENDAR_KEY]: pointer }); } catch { /* a cena já basta */ }
    return;
  }
  let roomError: unknown = null;
  let roomSaved = false;
  try {
    await OBR.room.setMetadata({ [ROOM_CALENDAR_KEY]: payload });
    roomSaved = true;
  } catch (error) {
    roomError = error;
  }
  if (roomSaved) {
    // Mantém a cópia da cena em dia para sobreviver a trocas de cena e ao
    // limite de 16 kB do metadata da sala; falha aqui não invalida a gravação.
    try { await writeCalendarScenePayload(payload, stamp, serialized); } catch { /* opcional */ }
    return;
  }
  try {
    await writeCalendarScenePayload(payload, stamp, serialized);
  } catch (sceneError) {
    throw roomError instanceof Error ? roomError : (sceneError instanceof Error ? sceneError : new Error("Falha ao gravar o calendário da sala."));
  }
}

/**
 * Armazenamento auxiliar (v0.23.10): pequenos dados da sala podem ir para o
 * metadata da sala ou, se ele estiver cheio (limite de 16 kB do Owlbear), para
 * o metadata da cena como espelho. O envelope guarda updatedAt para que uma
 * cópia mais nova da cena prevaleça sobre uma cópia antiga da sala.
 */
const SCOPED_SCENE_WRAPPER_KEY = "__cicatrizesScopedV1";
const SCOPED_ROOM_POINTER_KEY = "__cicatrizesScopedPointerV1";
const SCOPED_SCENE_MANIFEST_KEY = "__cicatrizesScopedManifestV2";
const SCOPED_SCENE_PART_KEY = "__cicatrizesScopedPartV2";
const SCOPED_SCENE_PART_SEPARATOR = "__cicpart__";
/** Acima deste tamanho o valor completo sai da metadata da sala (limite total 16 kB) e fica só na cena, com um ponteiro pequeno na sala. */
const SCOPED_ROOM_MAX_CHARS = 3000;
/**
 * v0.23.16: o protocolo de cena do Owlbear valida cada registro (até ~1 MB) e
 * fragmenta mensagens acima de 128 kB; um registro grande demais ou uma
 * mensagem fragmentada inválida derruba a conexão da cena com
 * "Scene error: 4002 Decode error" para todos os participantes.
 * Para nunca chegar perto disso, cada escrita no metadata da cena fica abaixo
 * de 16 mil caracteres (no pior caso, ~64 kB em UTF-8) e valores maiores são
 * divididos em partes versionadas + um manifesto pequeno.
 */
const SCENE_SINGLE_MAX_CHARS = 16 * 1024;
const SCENE_PART_MAX_CHARS = 16 * 1024;
const SCENE_VALUE_MAX_CHARS = 1_400_000;
const SCENE_PART_CLEANUP_GRACE_MS = 10_000;
const SCOPED_JSON_MAX_DEPTH = 32;
const SCOPED_JSON_MAX_KEYS = 1000;
const SCOPED_JSON_MAX_ARRAY = 8000;

function scopedJsonShapeIssue(serialized: string): string | null {
  let parsed: unknown;
  try { parsed = JSON.parse(serialized); } catch { return "JSON inválido"; }
  const stack: Array<{ value: unknown; depth: number }> = [{ value: parsed, depth: 0 }];
  while (stack.length) {
    const entry = stack.pop()!;
    if (entry.depth > SCOPED_JSON_MAX_DEPTH) return "estrutura profunda demais";
    if (Array.isArray(entry.value)) {
      if (entry.value.length > SCOPED_JSON_MAX_ARRAY) return "lista longa demais";
      for (let index = entry.value.length - 1; index >= 0; index--) stack.push({ value: entry.value[index], depth: entry.depth + 1 });
      continue;
    }
    if (entry.value && typeof entry.value === "object") {
      const record = entry.value as Record<string, unknown>;
      const keys = Object.keys(record);
      if (keys.length > SCOPED_JSON_MAX_KEYS) return "objeto com chaves demais";
      for (let index = keys.length - 1; index >= 0; index--) stack.push({ value: record[keys[index]], depth: entry.depth + 1 });
    }
  }
  return null;
}
/** Serializa e valida o valor antes de gravar: nunca envia JSON inválido nem acima dos limites seguros do Owlbear. */
export function serializeScopedValue(value: unknown, label = "dados da sala"): string {
  let serialized: string | undefined;
  try { serialized = JSON.stringify(value); } catch { throw new Error(`Não foi possível serializar os ${label}: estrutura inválida.`); }
  if (typeof serialized !== "string") throw new Error(`Não foi possível serializar os ${label}: valor inválido.`);
  if (serialized.length > SCENE_VALUE_MAX_CHARS) {
    throw new Error(`Os ${label} passaram do limite seguro da cena (${SCENE_VALUE_MAX_CHARS} caracteres). Remova itens antigos ou reduza as imagens/retratos salvos.`);
  }
  const issue = scopedJsonShapeIssue(serialized);
  if (issue) throw new Error(`Não foi possível gravar os ${label}: ${issue}.`);
  return serialized;
}
function unpackScopedValue(raw: unknown): { value: unknown; updatedAt: number } {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const record = raw as Record<string, unknown>;
    if (record[SCOPED_ROOM_POINTER_KEY] === 1) {
      return { value: undefined, updatedAt: Number(record.updatedAt) || 0 };
    }
    if (record[SCOPED_SCENE_WRAPPER_KEY] === 1 && "value" in record) {
      const outer = Number(record.updatedAt) || 0;
      const innerValue = record.value;
      const inner = innerValue && typeof innerValue === "object" && !Array.isArray(innerValue)
        ? Number((innerValue as Record<string, unknown>).updatedAt) || 0
        : 0;
      return { value: innerValue, updatedAt: Math.max(outer, inner) };
    }
    return { value: raw, updatedAt: Number(record.updatedAt) || 0 };
  }
  return { value: raw, updatedAt: 0 };
}
function scenePartKey(key: string, nonce: string, index: number): string {
  return `${key}${SCOPED_SCENE_PART_SEPARATOR}${nonce}_${index}`;
}
function scenePartRecordStamp(record: unknown): number {
  return record && typeof record === "object" ? Number((record as Record<string, unknown>).updatedAt) || 0 : 0;
}
function collectManifestPartKeys(key: string, manifest: unknown): string[] {
  if (!manifest || typeof manifest !== "object") return [];
  const record = manifest as Record<string, unknown>;
  if (record[SCOPED_SCENE_MANIFEST_KEY] !== 1) return [];
  const nonce = typeof record.nonce === "string" ? record.nonce : "";
  const total = Number(record.total) || 0;
  if (!nonce || total < 1) return [];
  const keys: string[] = [];
  for (let index = 0; index < total; index++) keys.push(scenePartKey(key, nonce, index));
  return keys;
}
/**
 * Lê um valor guardado no metadata da cena nos formatos:
 * - manifesto + partes (v0.23.16, valores grandes);
 * - envelope único (v0.23.14, valores pequenos/médios);
 * - valor cru (compatibilidade com calendário e dados antigos);
 * - ponteiro (sem valor).
 */
function readSceneStoredValue(sceneMeta: Record<string, any> | undefined | null, key: string): { value: unknown; updatedAt: number } | null {
  if (!sceneMeta || typeof sceneMeta !== "object") return null;
  const raw = sceneMeta[key];
  if (raw === undefined || raw === null) return null;
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const record = raw as Record<string, any>;
    if (record[SCOPED_ROOM_POINTER_KEY] === 1) return null;
    if (record[SCOPED_SCENE_MANIFEST_KEY] === 1) {
      const updatedAt = Number(record.updatedAt) || 0;
      const total = Number(record.total) || 0;
      const nonce = typeof record.nonce === "string" ? record.nonce : "";
      const maxParts = Math.ceil(SCENE_VALUE_MAX_CHARS / SCENE_PART_MAX_CHARS) + 4;
      if (!nonce || total < 1 || total > maxParts) return null;
      let joined = "";
      for (let index = 0; index < total; index++) {
        const partRaw = sceneMeta[scenePartKey(key, nonce, index)];
        if (!partRaw || typeof partRaw !== "object") return null;
        const part = partRaw as Record<string, any>;
        if (part[SCOPED_SCENE_PART_KEY] !== 1 || Number(part.index) !== index || Number(part.total) !== total) return null;
        if (Number(part.updatedAt) !== updatedAt) return null;
        if (typeof part.data !== "string") return null;
        joined += part.data;
      }
      if (typeof record.chars === "number" && joined.length !== record.chars) return null;
      try { return { value: JSON.parse(joined), updatedAt }; } catch { return null; }
    }
    if (record[SCOPED_SCENE_WRAPPER_KEY] === 1 && "value" in record) {
      const outer = Number(record.updatedAt) || 0;
      const innerValue = record.value;
      const inner = innerValue && typeof innerValue === "object" && !Array.isArray(innerValue)
        ? Number((innerValue as Record<string, unknown>).updatedAt) || 0
        : 0;
      return { value: innerValue, updatedAt: Math.max(outer, inner) };
    }
    return { value: raw, updatedAt: Number(record.updatedAt) || 0 };
  }
  return { value: raw, updatedAt: 0 };
}
export async function readScopedRoomValueWithStamp(key: string, roomMetadata?: Record<string, unknown>): Promise<{ value: any; updatedAt: number }> {
  let meta: Record<string, unknown> = roomMetadata || {};
  if (!roomMetadata) {
    try { meta = await OBR.room.getMetadata() as Record<string, unknown>; } catch { meta = {}; }
  }
  const hasRoomKey = Object.prototype.hasOwnProperty.call(meta, key) && meta[key] !== undefined;
  const room = unpackScopedValue(meta[key]);
  const hasRoom = hasRoomKey && room.value !== undefined;
  let scene: { value: unknown; updatedAt: number } = { value: undefined, updatedAt: -1 };
  try {
    const sceneMeta = await (OBR.scene as any)?.getMetadata?.();
    const stored = readSceneStoredValue(sceneMeta as Record<string, any>, key);
    if (stored && stored.value !== undefined) scene = { value: stored.value, updatedAt: stored.updatedAt };
  } catch { /* cena ainda não disponível */ }
  if (scene.value !== undefined && (!hasRoom || scene.updatedAt > room.updatedAt)) {
    return { value: scene.value, updatedAt: Math.max(scene.updatedAt, room.updatedAt) };
  }
  if (hasRoom) return { value: room.value, updatedAt: room.updatedAt };
  return { value: undefined, updatedAt: 0 };
}
export async function readScopedRoomValue(key: string, roomMetadata?: Record<string, unknown>): Promise<any> {
  const result = await readScopedRoomValueWithStamp(key, roomMetadata);
  return result.value;
}
/** Indica se a sala ainda guarda o valor grande inteiro (formato v0.23.13) e precisa migrar para a cena + ponteiro. */
export function roomNeedsScopedMigration(key: string, roomMetadata?: Record<string, unknown>): boolean {
  const meta = roomMetadata || {};
  if (!Object.prototype.hasOwnProperty.call(meta, key) || meta[key] === undefined) return false;
  const raw = meta[key];
  if (raw && typeof raw === "object" && !Array.isArray(raw) && (raw as Record<string, unknown>)[SCOPED_ROOM_POINTER_KEY] === 1) return false;
  try { return (JSON.stringify(raw) || "").length > SCOPED_ROOM_MAX_CHARS; } catch { return false; }
}
async function setSceneMetadataWithRetry(update: Record<string, unknown>): Promise<void> {
  const scene = OBR.scene as any;
  if (!scene || typeof scene.setMetadata !== "function") throw new Error("Metadata da cena indisponível.");
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await new Promise(resolve => window.setTimeout(resolve, 120 * attempt));
    try {
      await scene.setMetadata(update);
      return;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Não foi possível gravar no metadata da cena.");
}
async function readSceneMetadataSnapshot(): Promise<Record<string, any>> {
  try {
    const scene = OBR.scene as any;
    if (!scene || typeof scene.getMetadata !== "function") return {};
    const meta = await scene.getMetadata();
    return meta && typeof meta === "object" ? meta as Record<string, any> : {};
  } catch { return {}; }
}
async function removeObsoleteSceneParts(key: string, keepKeys: Set<string>, maxStamp: number): Promise<void> {
  const fresh = await readSceneMetadataSnapshot();
  const protectedKeys = new Set(keepKeys);
  for (const partKey of collectManifestPartKeys(key, fresh[key])) protectedKeys.add(partKey);
  const prefix = key + SCOPED_SCENE_PART_SEPARATOR;
  const deletion: Record<string, undefined> = {};
  let count = 0;
  for (const entry of Object.keys(fresh)) {
    if (!entry.startsWith(prefix) || protectedKeys.has(entry)) continue;
    if (scenePartRecordStamp(fresh[entry]) > maxStamp) continue;
    deletion[entry] = undefined;
    count++;
  }
  if (!count) return;
  try { await setSceneMetadataWithRetry(deletion); } catch { /* partes antigas ficam para a próxima gravação */ }
}
function scheduleScenePartCleanup(key: string, keepKeys: Set<string>, stamp: number): void {
  // Primeira limpeza só remove partes mais antigas que a janela de segurança
  // (evita apagar partes de outra janela do Mestre gravando ao mesmo tempo).
  const immediateKeep = new Set(keepKeys);
  void (async () => {
    const fresh = await readSceneMetadataSnapshot();
    const protectedKeys = new Set(immediateKeep);
    for (const partKey of collectManifestPartKeys(key, fresh[key])) protectedKeys.add(partKey);
    const prefix = key + SCOPED_SCENE_PART_SEPARATOR;
    const deletion: Record<string, undefined> = {};
    let count = 0;
    for (const entry of Object.keys(fresh)) {
      if (!entry.startsWith(prefix) || protectedKeys.has(entry)) continue;
      if (scenePartRecordStamp(fresh[entry]) >= stamp - SCENE_PART_CLEANUP_GRACE_MS) continue;
      deletion[entry] = undefined;
      count++;
    }
    if (count) { try { await setSceneMetadataWithRetry(deletion); } catch { /* tenta depois */ } }
  })();
  try {
    window.setTimeout(() => { void removeObsoleteSceneParts(key, keepKeys, stamp); }, SCENE_PART_CLEANUP_GRACE_MS + 500);
  } catch { /* ambiente sem timers */ }
}
async function writeSceneStoredValue(key: string, value: unknown, updatedAt: number, serializedValue?: string): Promise<void> {
  const stamp = Number.isFinite(Number(updatedAt)) && Number(updatedAt) > 0 ? Number(updatedAt) : Date.now();
  const serialized = serializedValue !== undefined ? serializedValue : serializeScopedValue(value);
  const wrapper = { [SCOPED_SCENE_WRAPPER_KEY]: 1, updatedAt: stamp, value };
  const wrapperSerialized = JSON.stringify(wrapper);
  if (serialized.length <= SCENE_SINGLE_MAX_CHARS && wrapperSerialized.length <= SCENE_SINGLE_MAX_CHARS) {
    await setSceneMetadataWithRetry({ [key]: wrapper });
    scheduleScenePartCleanup(key, new Set<string>(), stamp);
    return;
  }
  const total = Math.ceil(serialized.length / SCENE_PART_MAX_CHARS);
  const maxParts = Math.ceil(SCENE_VALUE_MAX_CHARS / SCENE_PART_MAX_CHARS) + 4;
  if (total > maxParts) throw new Error("Os dados passaram do limite seguro da cena.");
  const nonce = `${stamp}_${Math.random().toString(36).slice(2, 10)}`;
  const keepKeys = new Set<string>();
  for (let index = 0; index < total; index++) {
    const partKey = scenePartKey(key, nonce, index);
    keepKeys.add(partKey);
    const part = {
      [SCOPED_SCENE_PART_KEY]: 1,
      updatedAt: stamp,
      index,
      total,
      data: serialized.slice(index * SCENE_PART_MAX_CHARS, (index + 1) * SCENE_PART_MAX_CHARS)
    };
    await setSceneMetadataWithRetry({ [partKey]: part });
  }
  const manifest = {
    [SCOPED_SCENE_MANIFEST_KEY]: 1,
    updatedAt: stamp,
    total,
    nonce,
    chars: serialized.length
  };
  await setSceneMetadataWithRetry({ [key]: manifest });
  scheduleScenePartCleanup(key, keepKeys, stamp);
}
export async function writeScopedRoomValue(key: string, value: unknown, updatedAt: number): Promise<void> {
  const stamp = Number.isFinite(Number(updatedAt)) && Number(updatedAt) > 0 ? Number(updatedAt) : Date.now();
  const serialized = serializeScopedValue(value);
  const pointer = { [SCOPED_ROOM_POINTER_KEY]: 1, updatedAt: stamp };
  if (serialized.length > SCOPED_ROOM_MAX_CHARS) {
    // Valor grande: grava primeiro na cena (fonte completa, em partes se
    // necessário) e deixa na sala apenas um ponteiro pequeno, liberando
    // espaço do limite de 16 kB.
    await writeSceneStoredValue(key, value, stamp, serialized);
    try { await OBR.room.setMetadata({ [key]: pointer }); } catch { /* a cópia da cena já é suficiente */ }
    return;
  }
  let roomError: unknown = null;
  let roomSaved = false;
  try {
    await OBR.room.setMetadata({ [key]: value });
    roomSaved = true;
  } catch (error) {
    roomError = error;
  }
  if (roomSaved) {
    try { await writeSceneStoredValue(key, value, stamp, serialized); } catch { /* espelho opcional */ }
    return;
  }
  try {
    await writeSceneStoredValue(key, value, stamp, serialized);
    // Se a sala esfriou por causa desta chave antiga grande, tenta trocá-la por um ponteiro.
    try { await OBR.room.setMetadata({ [key]: pointer }); } catch { /* sem permissão ou sala ainda cheia */ }
  } catch (sceneError) {
    throw sceneError instanceof Error ? sceneError : (roomError instanceof Error ? roomError : new Error("Falha ao gravar os dados da sala."));
  }
}
async function readRoom() {
  const metadata = await OBR.room.getMetadata();
  const rawCalendar = await readCalendarRaw(metadata as Record<string, unknown>);
  const parsedCalendar = parseCalendarState(rawCalendar);
  const config = parsedCalendar.config;
  const date = parsedCalendar.date;
  const rawTravel = await readScopedRoomValue(ROOM_TRAVEL_KEY, metadata);
  // v0.23.2: leituras assíncronas disparadas antes da gravação podem chegar
  // depois de um avanço local e trazer a data antiga. Só aceita a data remota
  // quando ela é mais nova que a última gravação confirmada neste cliente.
  const remoteStamp = parsedCalendar.updatedAt;
  const keepLocalCalendar = Boolean(cachedCalendar && lastCalendarSavedAt && remoteStamp < lastCalendarSavedAt);
  if (!keepLocalCalendar) cachedCalendar = { config, date };
  cachedPaces = normalizeCustomPaces(await readScopedRoomValue(PACES_KEY, metadata));
  cachedTravel = rawTravel && Array.isArray(rawTravel.trips)
    ? { trips: rawTravel.trips as Trip[], updatedAt: Number(rawTravel.updatedAt) || 0 }
    : { trips: [] };
  return { config: cachedCalendar!.config, date: cachedCalendar!.date, travel: cachedTravel, paces: cachedPaces };
}
async function saveCalendar(config: CalendarConfig, date: CampaignDate) {
  const normalizedConfig = normalizeConfig(config);
  const safeDate = normalizeDate(date, normalizedConfig);
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) await new Promise(resolve => window.setTimeout(resolve, 120 * attempt));
    const stamp = Math.max(Date.now(), lastCalendarSavedAt + 1);
    try {
      await writeCalendarPayload(encodeCalendarPayload(normalizedConfig, safeDate, stamp));
      // v0.23.10: só confirma o carimbo local depois que a sala (ou o fallback
      // da cena) aceitou a gravação. Se falhar, a UI mostra o erro de verdade.
      lastCalendarSavedAt = stamp;
      cachedCalendar = { config: normalizedConfig, date: safeDate };
      renderCalendarStrip();
      return safeDate;
    } catch (error) {
      lastError = error;
      console.warn("[Cicatrizes] Gravação do calendário falhou; tentando novamente.", error);
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Falha ao gravar o calendário da sala.");
}
/** Relê a sala algumas vezes até o calendário gravado aparecer (eventos do SDK podem chegar com atraso). */
async function waitForSavedCalendar(expectedDate: CampaignDate, expectedConfig?: CalendarConfig): Promise<{ config: CalendarConfig; date: CampaignDate } | null> {
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt > 0) await new Promise(resolve => window.setTimeout(resolve, 150 * attempt));
    try {
      const verify = await OBR.room.getMetadata();
      const saved = await readCalendarRaw(verify as Record<string, unknown>);
      if (!saved?.date) continue;
      const savedState = parseCalendarState(saved);
      const savedConfig = savedState.config;
      const savedDate = savedState.date;
      const dateOk = savedDate.year === expectedDate.year
        && savedDate.month === expectedDate.month
        && savedDate.day === expectedDate.day
        && savedDate.hour === expectedDate.hour
        && savedDate.minute === expectedDate.minute;
      const configOk = !expectedConfig
        || (savedConfig.months.length === expectedConfig.months.length
          && savedConfig.months.every((month, index) => month.name === expectedConfig.months[index].name && month.days === expectedConfig.months[index].days)
          && savedConfig.weekdays.join("|") === expectedConfig.weekdays.join("|"));
      if (dateOk && configOk) return { config: savedConfig, date: savedDate };
    } catch { /* tenta novamente */ }
  }
  return null;
}
async function saveTravel(state: RoomTravelState) {
  const stamp = Math.max(Date.now(), lastTravelSavedAt + 1);
  const trips = JSON.parse(JSON.stringify(state.trips)) as Trip[];
  const payload = { schemaVersion: 2, updatedAt: stamp, trips };
  await writeScopedRoomValue(ROOM_TRAVEL_KEY, payload, stamp);
  lastTravelSavedAt = stamp;
  cachedTravel = { trips, updatedAt: stamp, schemaVersion: 2 };
  return cachedTravel;
}
function renderCalendarStrip() {
  const strip = byId("cic-calendar-strip");
  if (!strip || !cachedCalendar) return;
  const { config, date } = cachedCalendar;
  const formatted = formatDate(config, date);
  const weekday = formatted.weekday ? `${formatted.weekday} · ` : "";
  const special = formatted.festivals[0]?.name || formatted.pico?.name || "";
  const seasonLabel = formatted.season ? `${formatted.season.icon} ${formatted.season.name}` : "";
  const title = [formatted.full, formatted.pico ? `${formatted.pico.name}: ${formatted.pico.description}` : "", ...formatted.festivals.map(festival => `${festival.name}: ${festival.description}`)].filter(Boolean).join("\n");
  strip.title = `${title}\nClique para abrir o calendário da campanha`;
  strip.innerHTML = `<span class="cic-calendar-mark">☼</span><span class="cic-calendar-date"><strong>${escapeHtml(weekday + formatted.date)}</strong><small>${escapeHtml(formatted.yearLabel + " · " + formatted.time + (special ? " · " + special : ""))}</small></span><span class="cic-calendar-season">${escapeHtml(seasonLabel)}</span><span class="cic-calendar-open-hint" aria-hidden="true">Abrir calendário ›</span>`;
  // A faixa inteira abre o calendário; assim não existe um segundo botão "▦"
  // idêntico ao do modo compacto na barra superior (v0.23.1).
  strip.setAttribute("role", "button");
  strip.setAttribute("tabindex", "0");
  strip.setAttribute("aria-label", `Calendário da campanha: ${weekday}${formatted.date}, ${formatted.yearLabel}, ${formatted.time}. Abrir calendário.`);
  strip.onclick = () => { void openCalendarWindow(); };
  strip.onkeydown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      void openCalendarWindow();
    }
  };
}
async function openCalendarWindow() {
  const windowId = `${WINDOW_ID}/${crypto.randomUUID()}`;
  const url = new URL("./travel.html?calendar=1", window.location.href);
  url.searchParams.set("windowId", windowId);
  url.searchParams.set("theme", readStoredSheetThemePreference());
  await OBR.modal.open({ id: windowId, url: url.toString(), width: 940, height: 860 });
}
async function openTripWindow(tokenId: string, tokenName: string) {
  const windowId = `${WINDOW_ID}/${crypto.randomUUID()}`;
  const url = new URL("./travel.html", window.location.href);
  url.searchParams.set("tokenId", tokenId);
  url.searchParams.set("tokenName", tokenName);
  url.searchParams.set("windowId", windowId);
  url.searchParams.set("theme", readStoredSheetThemePreference());
  await OBR.modal.open({ id: windowId, url: url.toString(), width: 960, height: 860 });
}
/** Abre o painel da Régua de Viagem (distância, tempo, terreno, caravana) ancorado ao token de montaria. */
async function openRulerPanel(elementId = "") {
  const popoverId = `${EXT_ID}/ruler-popover`;
  const url = new URL("./ruler.html", window.location.href);
  url.searchParams.set("popoverId", popoverId);
  const popover: any = {
    id: popoverId,
    url: url.toString(),
    width: 410,
    height: 780
  };
  if (elementId) {
    popover.anchorElementId = elementId;
    popover.anchorOrigin = { horizontal: "RIGHT", vertical: "TOP" };
    popover.transformOrigin = { horizontal: "LEFT", vertical: "TOP" };
  } else {
    popover.anchorReference = "POSITION";
    popover.anchorPosition = { left: 380, top: 90 };
    popover.anchorOrigin = { horizontal: "LEFT", vertical: "TOP" };
    popover.transformOrigin = { horizontal: "LEFT", vertical: "TOP" };
  }
  try {
    await OBR.popover.open(popover);
  } catch {
    try { await OBR.popover.close(popoverId); } catch { /* ainda não aberto */ }
    await OBR.popover.open(popover);
  }
}
/** Abre o menu do grupo (caravana) vinculado ao token de montaria. */
async function openCaravanWindow(itemId: string, tokenName = "") {
  const windowId = `${WINDOW_ID}/${crypto.randomUUID()}`;
  const url = new URL("./caravan.html", window.location.href);
  url.searchParams.set("itemId", itemId);
  if (tokenName) url.searchParams.set("tokenName", tokenName);
  url.searchParams.set("windowId", windowId);
  await OBR.modal.open({ id: windowId, url: url.toString(), width: 960, height: 900 });
}
export function initTravelCalendar(options: { registerContextMenus?: boolean } = {}) {
  // Somente a página raiz da extensão pode registrar menus de contexto.
  // Popovers/modais auxiliares também exibem o calendário, mas se registrassem
  // os menus aqui, ao fechar seriam os botões da extensão que deixariam de
  // responder no Owlbear.
  const registerContextMenus = options.registerContextMenus !== false;
  if (!OBR.isAvailable) return;
  OBR.onReady(async () => {
    try {
      currentRole = await OBR.player.getRole();
      await readRoom();
      renderCalendarStrip();
      if (registerContextMenus) {
        const icon = new URL("./icon.svg", window.location.href).href;
        await OBR.contextMenu.create({
          id: MENU_ID,
          icons: [
            {
              icon, label: "Planejar viagem / calcular com esta montaria",
              filter: { every: [{ key: "layer", value: "MOUNT" }] }
            }
          ],
          onClick: async context => {
            const item = context.items[0];
            if (!item) return;
            await openTripWindow(item.id, item.name || "Montaria");
          }
        });
        // v0.21.0: tokens de montaria recebem o botão "Criar caravana", que abre o
        // menu do grupo (itens, moedas, descrição e custo diário da caravana).
        try {
          await OBR.contextMenu.create({
            id: `${EXT_ID}/mount-caravan-menu`,
            icons: [
              {
                icon, label: "Criar caravana",
                filter: { every: [{ key: "layer", value: "MOUNT" }] }
              }
            ],
            onClick: async context => {
              const item = context.items[0];
              if (!item) return;
              await openCaravanWindow(item.id, item.name || "Montaria");
            }
          });
        } catch (error) {
          console.error("[Cicatrizes] Não foi possível registrar o menu Criar caravana:", error);
        }
        // v0.22.1: o painel da Régua de Viagem (distância, tempo, terreno,
        // riscos e caravana) também fica disponível no token de montaria.
        try {
          await OBR.contextMenu.create({
            id: `${EXT_ID}/mount-ruler-panel-menu`,
            icons: [
              {
                icon, label: "Painel de viagem (Régua de Viagem)",
                filter: { every: [{ key: "layer", value: "MOUNT" }] }
              }
            ],
            onClick: async (context, elementId) => {
              const item = context.items[0];
              if (!item) return;
              await openRulerPanel(elementId || item.id);
            }
          });
        } catch (error) {
          console.error("[Cicatrizes] Não foi possível registrar o menu Painel de viagem:", error);
        }
      }
      const refreshCalendar = () => { void readRoom().then(renderCalendarStrip).catch(() => {}); };
      OBR.room.onMetadataChange(refreshCalendar);
      try { (OBR.scene as any)?.onMetadataChange?.(refreshCalendar); } catch { /* versão sem scene metadata */ }
      try { OBR.scene.onReadyChange((ready) => { if (ready) refreshCalendar(); }); } catch { /* opcional */ }
    } catch (error) {
      console.error("[Cicatrizes] Falha ao iniciar calendário e viagens:", error);
    }
  });
}

function setStatus(message: string) { const el = byId("travel-status"); if (el) el.textContent = message; }
function setCalendarFeedback(message: string, isError = false) {
  const el = byId("calendar-feedback");
  if (!el) return;
  el.textContent = message;
  el.hidden = !message;
  el.classList.toggle("is-error", Boolean(isError));
}
function formatDuration(days: number) {
  if (days <= 0) return "hoje";
  if (days === 1) return "amanhã";
  return `em ${days} dias`;
}
function renderCalendarGrid() {
  const root = byId("calendar-grid");
  if (!root || !cachedCalendar) return;
  const { config, date } = cachedCalendar;
  // Sempre que o dia atual muda (avançar horas, salvar data, caravana, metadata),
  // a grade volta a exibir o mês do novo "hoje" para o dia marcado não ficar preso
  // a um mês navegado anteriormente.
  const dateKey = `${date.year}-${date.month}-${date.day}`;
  if (calendarGridDateKey && calendarGridDateKey !== dateKey) calendarGridView = null;
  calendarGridDateKey = dateKey;
  if (calendarGridView && !config.months[calendarGridView.month]) calendarGridView = null;
  const view = calendarGridView ? { ...calendarGridView } : { year: date.year, month: date.month };
  const grid = buildMonthGrid(config, view.year, view.month, date);
  const monthName = config.months[view.month]?.name || "Mês";
  const season = getSeason(config, view.month);
  const leadingCells = Array.from({ length: grid.leading }, () => `<span class="cal-grid-blank" aria-hidden="true"></span>`).join("");
  const dayCells = grid.cells.map(cell => {
    const classes = ["cal-grid-day"];
    if (cell.isToday) classes.push("is-today");
    if (cell.pico) classes.push("has-pico");
    if (cell.festivals.length) classes.push("has-festival");
    const labelParts: string[] = [];
    if (cell.isToday) labelParts.push("Hoje");
    for (const festival of cell.festivals) labelParts.push(`${festival.name}: ${festival.description}`);
    if (cell.pico) labelParts.push(`${cell.pico.name}: ${cell.pico.description}`);
    const tag = cell.pico?.name || cell.festivals[0]?.name || "";
    const markers = `${cell.festivals.length ? `<span class="cal-grid-mark is-festival" aria-hidden="true">✦</span>` : ""}${cell.pico ? `<span class="cal-grid-mark is-pico" aria-hidden="true">🔥</span>` : ""}`;
    return `<div class="${classes.join(" ")}" data-cal-day="${cell.day}" data-cal-weekday="${cell.weekday}" title="${escapeHtml(labelParts.join("\n"))}">
      <span class="cal-grid-num">${cell.day}</span>
      <span class="cal-grid-marks">${markers}</span>
      ${tag ? `<small class="cal-grid-tag">${escapeHtml(tag)}</small>` : ""}
    </div>`;
  }).join("");
  const trailing = Math.max(0, grid.totalCells - grid.leading - grid.cells.length);
  const trailingCells = Array.from({ length: trailing }, () => `<span class="cal-grid-blank" aria-hidden="true"></span>`).join("");
  root.innerHTML = `<div class="cal-grid-head">
      <button type="button" class="cal-grid-nav" data-cal-nav="prev" aria-label="Mês anterior">‹</button>
      <div class="cal-grid-title">
        <strong>${escapeHtml(monthName)}</strong>
        <span>${escapeHtml(`Ano ${view.year} DA · Mês ${view.month + 1} de ${config.months.length}`)}${season ? ` · ${escapeHtml(`${season.icon} ${season.name}`)}` : ""}</span>
      </div>
      <button type="button" class="cal-grid-nav" data-cal-nav="next" aria-label="Próximo mês">›</button>
      <button type="button" class="cal-grid-nav cal-grid-today-btn" data-cal-nav="today">Hoje</button>
    </div>
    <div class="cal-grid-weekdays" style="grid-template-columns:repeat(${grid.weekdayCount},minmax(0,1fr))">
      ${config.weekdays.map((day, index) => `<span class="cal-grid-weekday" data-cal-weekday-head="${index}">${escapeHtml(day)}</span>`).join("")}
    </div>
    <div class="cal-grid-days" style="grid-template-columns:repeat(${grid.weekdayCount},minmax(0,1fr))" role="grid" aria-label="${escapeHtml(`${monthName} de ${view.year} DA`)}">
      ${leadingCells}${dayCells}${trailingCells}
    </div>`;
  root.querySelectorAll<HTMLButtonElement>("[data-cal-nav]").forEach(button => {
    button.addEventListener("click", () => {
      const action = button.dataset.calNav;
      if (action === "today") {
        calendarGridView = null;
      } else {
        let year = view.year;
        let month = view.month + (action === "next" ? 1 : -1);
        if (month < 0) { month = config.months.length - 1; year--; }
        if (month >= config.months.length) { month = 0; year++; }
        calendarGridView = { year, month };
      }
      renderCalendarGrid();
    });
  });
}
function renderTodayPanel() {
  if (!cachedCalendar) return;
  renderCalendarGrid();
  const { config, date } = cachedCalendar;
  const f = formatDate(config, date);
  const current = byId("calendar-today");
  if (current) {
    const chips: string[] = [];
    if (f.season) chips.push(`<span class="cal-chip cal-chip-season">${escapeHtml(f.season.icon + " " + f.season.name)}</span>`);
    if (f.season) chips.push(`<span class="cal-chip">Mês ${date.month + 1} de ${config.months.length} · Dia ${date.day}/${monthDays(config, date.month)}</span>`);
    if (f.pico) chips.push(`<span class="cal-chip cal-chip-pico">🔥 ${escapeHtml(f.pico.name)} (dias ${f.pico.startDay}–${f.pico.endDay})</span>`);
    for (const festival of f.festivals) chips.push(`<span class="cal-chip cal-chip-festival">✦ ${escapeHtml(festival.name)}</span>`);
    current.innerHTML = `<div class="cal-today-main"><strong>${escapeHtml(`${f.weekday}, ${f.date}`)}</strong><span>${escapeHtml(`${f.yearLabel} · ${f.time}`)}</span></div><div class="cal-today-chips">${chips.join("")}</div>`;
  }
  const details = byId("calendar-day-details");
  if (details) {
    const notes: string[] = [];
    if (f.season) notes.push(`<p><strong>${escapeHtml(f.season.icon + " " + f.season.name)}</strong> — ${escapeHtml(f.season.note)}</p>`);
    if (f.pico) notes.push(`<p class="cal-note-pico"><strong>${escapeHtml(f.pico.name)}</strong> — ${escapeHtml(f.pico.description)}</p>`);
    for (const festival of f.festivals) notes.push(`<p class="cal-note-festival"><strong>${escapeHtml(festival.name)}</strong> — ${escapeHtml(festival.description)}</p>`);
    if (!notes.length) notes.push(`<p class="travel-muted">Nenhuma festividade ou Pico sazonal hoje em Filly.</p>`);
    details.innerHTML = notes.join("");
  }
  const upcoming = byId("calendar-upcoming");
  if (upcoming) {
    const list = upcomingFestivals(config, date, 5);
    upcoming.innerHTML = `<h3>Próximas festividades</h3>` + (list.length ? `<ul>${list.map(entry => {
      const month = config.months[entry.month]?.name || "Mês";
      return `<li><span class="cal-upcoming-date">${entry.day} de ${escapeHtml(month)}</span><span class="cal-upcoming-name">${escapeHtml(entry.name)}</span><span class="cal-upcoming-when">${escapeHtml(formatDuration(entry.delta))}</span></li>`;
    }).join("")}</ul>` : `<p class="travel-muted">Nenhuma festividade no calendário atual.</p>`);
  }
}
function renderWindowHeader(config: CalendarConfig, date: CampaignDate) {
  const f = formatDate(config, date);
  const title = byId("travel-current-date");
  if (title) title.textContent = f.full;
  renderTodayPanel();
}
function renderTripList() {
  const root = byId("travel-trip-list");
  if (!root) return;
  const trips = [...cachedTravel.trips].sort((a, b) => b.updatedAt - a.updatedAt);
  root.innerHTML = trips.length ? trips.map(trip => {
    const pct = trip.totalKm > 0 ? Math.min(100, trip.coveredKm / trip.totalKm * 100) : 0;
    const label = trip.status === "active" ? "Em andamento" : trip.status === "paused" ? "Pausada" : "Concluída";
    const eta = cachedCalendar ? tripEta(trip, cachedCalendar.config, cachedCalendar.date) : null;
    const etaHtml = eta ? `<div class="travel-eta${eta.done ? " is-done" : ""}"><span class="travel-eta-label">${escapeHtml(eta.label)}</span><strong>${escapeHtml(eta.date)}</strong><small>${escapeHtml(eta.detail)}</small></div>` : "";
    return `<article class="travel-trip"><div class="travel-trip-head"><strong>${escapeHtml(trip.origin)} → ${escapeHtml(trip.destination)}</strong><span class="travel-state">${label}</span></div><small>${escapeHtml(trip.mountName)} · ${trip.coveredKm.toFixed(1)} / ${trip.totalKm.toFixed(1)} km · ${trip.segments.length} trecho(s)</small>${etaHtml}<div class="travel-progress"><i style="width:${pct}%"></i></div><div class="travel-trip-actions"><button data-trip-resume="${trip.id}" class="travel-button">Retomar</button><button data-trip-pause="${trip.id}" class="travel-button">Pausar</button><button data-trip-segment="${trip.id}" class="travel-button primary">Avançar trecho</button></div><details><summary>Histórico de trechos</summary>${trip.segments.map(segment => `<p>${escapeHtml(segment.date)} · ${segment.distanceKm.toFixed(1)} km · ${segment.hours}h · ${segment.cost.toFixed(2)} PO ${segment.note ? "· " + escapeHtml(segment.note) : ""}</p>`).join("") || "<p>Nenhum trecho registrado.</p>"}</details></article>`;
  }).join("") : '<p class="travel-muted">Nenhuma viagem registrada nesta sala.</p>';
  root.querySelectorAll<HTMLButtonElement>("[data-trip-resume]").forEach(button => button.addEventListener("click", () => void changeTripStatus(button.dataset.tripResume!, "active")));
  root.querySelectorAll<HTMLButtonElement>("[data-trip-pause]").forEach(button => button.addEventListener("click", () => void changeTripStatus(button.dataset.tripPause!, "paused")));
  root.querySelectorAll<HTMLButtonElement>("[data-trip-segment]").forEach(button => button.addEventListener("click", () => void advanceTripSegment(button.dataset.tripSegment!)));
}
async function changeTripStatus(id: string, status: Trip["status"]) {
  if (currentRole !== "GM") return;
  const currentTrip = cachedTravel.trips.find(x => x.id === id); if (!currentTrip || currentTrip.status === "completed") return;
  const trips = cachedTravel.trips.map(trip => trip.id === id ? { ...trip, status, updatedAt: Date.now() } : trip);
  try {
    await saveTravel({ trips });
    renderTripList();
  } catch (error) {
    console.error("[Cicatrizes] Falha ao salvar o estado da viagem:", error);
    setStatus("ERRO: não foi possível salvar o estado da viagem na sala.");
  }
}
async function advanceTripSegment(id: string) {
  if (currentRole !== "GM" || !cachedCalendar) return;
  const currentTrip = cachedTravel.trips.find(x => x.id === id);
  if (!currentTrip || currentTrip.status !== "active") { setStatus("A viagem precisa estar ativa para avançar."); return; }
  const baseCalendar = cachedCalendar;
  const trips = cachedTravel.trips.map(entry => entry.id === id ? JSON.parse(JSON.stringify(entry)) as Trip : entry);
  const trip = trips.find(entry => entry.id === id)!;
  const remaining = Math.max(0, trip.totalKm - trip.coveredKm);
  if (remaining <= 0) {
    trip.status = "completed";
    trip.updatedAt = Date.now();
    try { await saveTravel({ trips }); renderTripList(); } catch (error) { console.error("[Cicatrizes] Falha ao concluir viagem:", error); setStatus("ERRO: não foi possível salvar a viagem na sala."); }
    return;
  }
  const daily = tripDailyDistance(trip);
  const distance = Math.min(remaining, daily);
  const cost = tripDailyCost(trip);
  const start = formatDate(baseCalendar.config, baseCalendar.date);
  const note = window.prompt("Observação deste trecho (opcional):", "") || "";
  const segment: TripSegment = { id: crypto.randomUUID(), date: `${start.date}, ${start.yearLabel} · ${start.time}`, hours: trip.hoursPerSegment, distanceKm: distance, cost, note };
  trip.segments.push(segment);
  trip.coveredKm += distance;
  if (trip.coveredKm >= trip.totalKm) trip.status = "completed";
  trip.updatedAt = Date.now();
  try {
    await saveTravel({ trips });
  } catch (error) {
    console.error("[Cicatrizes] Falha ao registrar trecho da viagem:", error);
    setStatus("ERRO: não foi possível gravar o trecho da viagem na sala.");
    return;
  }
  const minutes = baseCalendar.config.hoursPerDay * baseCalendar.config.minutesPerHour;
  const nextDate = advanceDate(baseCalendar.config, baseCalendar.date, minutes);
  try {
    await saveCalendar(baseCalendar.config, nextDate);
  } catch (error) {
    console.error("[Cicatrizes] Falha ao avançar calendário após trecho:", error);
    renderTripList();
    setCalendarFeedback("ERRO: o trecho foi salvo, mas não foi possível gravar o avanço do calendário na sala.", true);
    setStatus("ERRO: trecho registrado, mas o calendário não foi salvo.");
    return;
  }
  const saved = cachedCalendar || { config: baseCalendar.config, date: nextDate };
  renderWindowHeader(saved.config, saved.date);
  renderTripList();
  setStatus(`Trecho registrado: ${distance.toFixed(1)} km. Custo estimado: ${cost.toFixed(2)} PO. Calendário avançado um dia completo (incluindo descanso).`);
}
function populateMonthSelect(select: HTMLSelectElement | null, config: CalendarConfig, selectedMonth: number) {
  if (!select) return;
  select.innerHTML = config.months.map((month, index) => `<option value="${index}">${escapeHtml(`${index + 1}. ${month.name} (${month.days} dias)`)}</option>`).join("");
  select.value = String(Math.max(0, Math.min(config.months.length - 1, selectedMonth)));
}
function populateDaySelect(select: HTMLSelectElement | null, config: CalendarConfig, monthIndex: number, selectedDay: number) {
  if (!select) return;
  const days = monthDays(config, monthIndex);
  select.innerHTML = Array.from({ length: days }, (_, index) => `<option value="${index + 1}">${index + 1}</option>`).join("");
  select.value = String(Math.max(1, Math.min(days, selectedDay)));
}
function renderMonthsEditor(config: CalendarConfig) {
  const root = byId("cal-months-editor");
  if (!root) return;
  root.innerHTML = config.months.map((month, index) => {
    const season = getSeason(config, index);
    return `<div class="cal-month-row" data-month-index="${index}">
      <span class="cal-month-number">${index + 1}</span>
      <input data-month-name="${index}" maxlength="40" value="${escapeHtml(month.name)}" aria-label="Nome do mês ${index + 1}">
      <input data-month-days="${index}" type="number" min="1" max="100" value="${month.days}" aria-label="Dias do mês ${index + 1}">
      <span class="cal-month-season">${escapeHtml(season ? season.icon + " " + season.name : "—")}</span>
    </div>`;
  }).join("");
  root.querySelectorAll<HTMLInputElement>("[data-month-days]").forEach(input => input.addEventListener("change", () => {
    const value = Math.max(1, Math.min(100, Math.floor(Number(input.value) || 28)));
    input.value = String(value);
    syncEditorDateSelectsFromInputs();
  }));
}
function readMonthsFromEditor(baseConfig: CalendarConfig): CalendarMonth[] {
  const rows = Array.from(document.querySelectorAll<HTMLElement>("#cal-months-editor [data-month-index]"));
  if (!rows.length) return baseConfig.months.map(month => ({ ...month }));
  return rows.map((row, index) => {
    const nameInput = row.querySelector<HTMLInputElement>("[data-month-name]");
    const daysInput = row.querySelector<HTMLInputElement>("[data-month-days]");
    const fallback = baseConfig.months[index] || { name: `Mês ${index + 1}`, days: 28 };
    return {
      name: (nameInput?.value || fallback.name).trim().slice(0, 40) || fallback.name,
      days: Math.max(1, Math.min(100, Math.floor(Number(daysInput?.value) || fallback.days || 28)))
    };
  });
}
function readEditorConfig(): CalendarConfig {
  const base = cachedCalendar?.config || DEFAULT_CONFIG;
  const months = readMonthsFromEditor(base);
  const weekdays = (byId<HTMLInputElement>("cal-weekdays")?.value || "").split(",").map(value => value.trim()).filter(Boolean);
  const startYear = Math.floor(safeNumber(byId<HTMLInputElement>("cal-start-year")?.value, base.startYear));
  const picos = base.picos.map(pico => {
    const month = Math.min(pico.month, months.length - 1);
    const maxDay = months[month]?.days || 28;
    return { ...pico, month, startDay: Math.min(pico.startDay, maxDay), endDay: Math.min(pico.endDay, maxDay) };
  });
  const festivals = base.festivals.flatMap(festival => {
    const month = Math.min(festival.month, months.length - 1);
    if (month < 0) return [];
    const maxDay = months[month]?.days || 28;
    return [{ ...festival, month, day: Math.max(1, Math.min(festival.day, maxDay)) }];
  });
  return normalizeConfig({
    version: 2,
    months,
    weekdays,
    hoursPerDay: byId<HTMLInputElement>("cal-hours")?.value,
    minutesPerHour: byId<HTMLInputElement>("cal-minutes")?.value,
    startYear,
    seasons: base.seasons,
    picos,
    festivals
  });
}
function syncEditorDateSelectsFromInputs(full = false) {
  const config = readEditorConfig();
  const monthSelect = byId<HTMLSelectElement>("cal-month");
  const daySelect = byId<HTMLSelectElement>("cal-day");
  const currentMonth = Math.max(0, Math.min(config.months.length - 1, Math.floor(Number(monthSelect?.value) || 0)));
  populateMonthSelect(monthSelect, config, full ? (monthSelect ? Math.floor(Number(monthSelect.value) || 0) : 0) : currentMonth);
  const currentDay = Math.max(1, Math.floor(Number(daySelect?.value) || 1));
  populateDaySelect(daySelect, config, currentMonth, currentDay);
  const weekdaySelect = byId<HTMLSelectElement>("cal-weekday-preview");
  if (weekdaySelect) {
    const preview = weekdayIndex(config, {
      year: Math.floor(safeNumber(byId<HTMLInputElement>("cal-year")?.value, config.startYear)),
      month: currentMonth,
      day: Math.max(1, Math.floor(Number(daySelect?.value) || 1))
    });
    weekdaySelect.innerHTML = config.weekdays.map((day, index) => `<option value="${index}">${escapeHtml(day)}</option>`).join("");
    weekdaySelect.value = String(preview);
  }
  const totalDays = byId("cal-year-total");
  if (totalDays) totalDays.textContent = `${daysInYear(config)} dias · ${config.months.length} meses · semana de ${config.weekdays.length || 0} dias`;
}
function showCalendarEditor() {
  if (!cachedCalendar) return;
  const config = cachedCalendar.config, date = cachedCalendar.date;
  const area = byId("calendar-editor"); if (!area) return;
  area.hidden = false;
  const monthSelect = byId<HTMLSelectElement>("cal-month");
  const daySelect = byId<HTMLSelectElement>("cal-day");
  populateMonthSelect(monthSelect, config, date.month);
  populateDaySelect(daySelect, config, date.month, date.day);
  const yearInput = byId<HTMLInputElement>("cal-year"); if (yearInput) yearInput.value = String(date.year);
  const hourInput = byId<HTMLInputElement>("cal-hour"); if (hourInput) hourInput.value = String(date.hour);
  const minuteInput = byId<HTMLInputElement>("cal-minute"); if (minuteInput) minuteInput.value = String(date.minute);
  const weekdaysInput = byId<HTMLInputElement>("cal-weekdays"); if (weekdaysInput) weekdaysInput.value = config.weekdays.join(", ");
  const hoursInput = byId<HTMLInputElement>("cal-hours"); if (hoursInput) hoursInput.value = String(config.hoursPerDay);
  const minutesInput = byId<HTMLInputElement>("cal-minutes"); if (minutesInput) minutesInput.value = String(config.minutesPerHour);
  const startYearInput = byId<HTMLInputElement>("cal-start-year"); if (startYearInput) startYearInput.value = String(config.startYear);
  renderMonthsEditor(config);
  syncEditorDateSelectsFromInputs();
}
function fillEditorDefaults(config: CalendarConfig) {
  const monthSelect = byId<HTMLSelectElement>("cal-month");
  const daySelect = byId<HTMLSelectElement>("cal-day");
  const yearInput = byId<HTMLInputElement>("cal-year");
  const hourInput = byId<HTMLInputElement>("cal-hour");
  const minuteInput = byId<HTMLInputElement>("cal-minute");
  const weekdaysInput = byId<HTMLInputElement>("cal-weekdays");
  const hoursInput = byId<HTMLInputElement>("cal-hours");
  const minutesInput = byId<HTMLInputElement>("cal-minutes");
  const startYearInput = byId<HTMLInputElement>("cal-start-year");
  populateMonthSelect(monthSelect, config, 0);
  populateDaySelect(daySelect, config, 0, 1);
  if (yearInput) yearInput.value = String(config.startYear);
  if (hourInput) hourInput.value = "8";
  if (minuteInput) minuteInput.value = "0";
  if (weekdaysInput) weekdaysInput.value = config.weekdays.join(", ");
  if (hoursInput) hoursInput.value = String(config.hoursPerDay);
  if (minutesInput) minutesInput.value = String(config.minutesPerHour);
  if (startYearInput) startYearInput.value = String(config.startYear);
  renderMonthsEditor(config);
  syncEditorDateSelectsFromInputs();
}
function populateTripPaceSelect(selected?: string) {
  const select = byId<HTMLSelectElement>("trip-pace");
  if (!select) return;
  const desired = normalizePaceId(selected ?? select.value, cachedPaces);
  const options = allPaceOptions(cachedPaces);
  select.innerHTML = PACE_CATEGORY_ORDER.map(category => {
    const list = options.filter(option => option.category === category);
    if (!list.length) return "";
    return `<optgroup label="${escapeHtml(PACE_CATEGORY_LABEL[category])}">${list.map(option =>
      `<option value="${escapeHtml(option.id)}" ${option.id === desired ? "selected" : ""}>${escapeHtml(option.name)} — ${escapeHtml(option.kmPerDay.toLocaleString("pt-BR"))} km/dia</option>`
    ).join("")}</optgroup>`;
  }).join("");
  select.value = desired;
}

function renderTravelPaces() {
  const list = byId("travel-pace-list");
  if (!list) return;
  list.innerHTML = cachedPaces.length
    ? cachedPaces.map(entry => `<div class="travel-pace-row" data-travel-pace-row="${escapeHtml(entry.id)}">
        <div><strong>${escapeHtml(entry.name)}</strong><small>${escapeHtml(PACE_CATEGORY_LABEL[entry.category])} · ${escapeHtml(entry.kmPerDay.toLocaleString("pt-BR"))} km/dia${entry.description ? ` · ${escapeHtml(entry.description)}` : ""}</small></div>
        <button type="button" class="travel-mini-btn" data-travel-pace-edit="${escapeHtml(entry.id)}">Editar</button>
        <button type="button" class="travel-mini-btn is-danger" data-travel-pace-delete="${escapeHtml(entry.id)}">Excluir</button>
      </div>`).join("")
    : `<p class="travel-muted">Nenhum ritmo personalizado cadastrado. Crie ritmos para veículos (montarias, carroças, barcos) ou condições especiais.</p>`;
  list.querySelectorAll<HTMLButtonElement>("[data-travel-pace-edit]").forEach(button => button.addEventListener("click", () => {
    const entry = cachedPaces.find(item => item.id === button.dataset.travelPaceEdit);
    if (!entry) return;
    editingTravelPaceId = entry.id;
    const name = byId<HTMLInputElement>("travel-pace-name");
    const category = byId<HTMLSelectElement>("travel-pace-category");
    const km = byId<HTMLInputElement>("travel-pace-km");
    const desc = byId<HTMLInputElement>("travel-pace-desc");
    const save = byId<HTMLButtonElement>("travel-pace-save");
    const cancel = byId<HTMLButtonElement>("travel-pace-cancel");
    if (name) name.value = entry.name;
    if (category) category.value = entry.category;
    if (km) km.value = String(entry.kmPerDay);
    if (desc) desc.value = entry.description;
    if (save) save.textContent = "Salvar alterações";
    if (cancel) cancel.hidden = false;
    name?.focus();
  }));
  list.querySelectorAll<HTMLButtonElement>("[data-travel-pace-delete]").forEach(button => button.addEventListener("click", () => {
    void deleteTravelPace(button.dataset.travelPaceDelete || "");
  }));
}

function resetTravelPaceForm() {
  editingTravelPaceId = null;
  const name = byId<HTMLInputElement>("travel-pace-name");
  const category = byId<HTMLSelectElement>("travel-pace-category");
  const km = byId<HTMLInputElement>("travel-pace-km");
  const desc = byId<HTMLInputElement>("travel-pace-desc");
  const save = byId<HTMLButtonElement>("travel-pace-save");
  const cancel = byId<HTMLButtonElement>("travel-pace-cancel");
  if (name) name.value = "";
  if (category) category.value = "vehicle";
  if (km) km.value = "24";
  if (desc) desc.value = "";
  if (save) save.textContent = "＋ Adicionar ritmo";
  if (cancel) cancel.hidden = true;
}

async function saveTravelPace() {
  if (currentRole !== "GM") { setStatus("Somente o Mestre pode alterar os ritmos personalizados."); return; }
  const status = byId("travel-pace-status");
  const name = (byId<HTMLInputElement>("travel-pace-name")?.value || "").trim();
  const categoryRaw = byId<HTMLSelectElement>("travel-pace-category")?.value || "vehicle";
  const category: PaceCategory = categoryRaw === "vehicle" || categoryRaw === "condition" || categoryRaw === "general" ? categoryRaw : "condition";
  const km = Number(byId<HTMLInputElement>("travel-pace-km")?.value || 0);
  const description = (byId<HTMLInputElement>("travel-pace-desc")?.value || "").trim();
  if (!name) { if (status) status.textContent = "Informe o nome do ritmo."; return; }
  if (!Number.isFinite(km) || km <= 0) { if (status) status.textContent = "Informe uma distância diária maior que zero (km/dia)."; return; }
  const next = upsertCustomPace(cachedPaces, { id: editingTravelPaceId || undefined, name, kmPerDay: km, category, description });
  const stored = customPacesForStorage(next);
  try {
    if (status) status.textContent = "Salvando ritmo…";
    const stamp = Math.max(Date.now(), lastPacesSavedAt + 1);
    await writeScopedRoomValue(PACES_KEY, { schemaVersion: 2, updatedAt: stamp, paces: stored }, stamp);
    const saved = normalizeCustomPaces(await readScopedRoomValue(PACES_KEY));
    if (!saved.some(entry => entry.name.toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR") && Math.abs(entry.kmPerDay - Math.round(km * 10) / 10) < 0.001)) {
      throw new Error("A sala não confirmou o ritmo personalizado.");
    }
    lastPacesSavedAt = stamp;
    cachedPaces = saved;
    resetTravelPaceForm();
    populateTripPaceSelect();
    renderTravelPaces();
    calculateTripPreview();
    if (status) status.textContent = `Ritmo "${name}" salvo (${km.toLocaleString("pt-BR")} km/dia).`;
    setStatus(`Ritmo personalizado "${name}" disponível para toda a sala.`);
  } catch (error) {
    console.error("[Cicatrizes] Falha ao salvar ritmo personalizado:", error);
    if (status) status.textContent = "Não foi possível salvar o ritmo. Verifique se você é o Mestre.";
  }
}

async function deleteTravelPace(id: string) {
  if (currentRole !== "GM" || !id) return;
  const status = byId("travel-pace-status");
  const next = cachedPaces.filter(entry => entry.id !== id);
  try {
    const stamp = Math.max(Date.now(), lastPacesSavedAt + 1);
    await writeScopedRoomValue(PACES_KEY, { schemaVersion: 2, updatedAt: stamp, paces: customPacesForStorage(next) }, stamp);
    const saved = normalizeCustomPaces(await readScopedRoomValue(PACES_KEY));
    if (saved.length !== normalizeCustomPaces(next).length) throw new Error("A sala não confirmou a remoção do ritmo.");
    lastPacesSavedAt = stamp;
    cachedPaces = saved;
    if (editingTravelPaceId === id) resetTravelPaceForm();
    populateTripPaceSelect();
    renderTravelPaces();
    calculateTripPreview();
    if (status) status.textContent = "Ritmo personalizado removido.";
    setStatus("Ritmo personalizado removido da sala.");
  } catch (error) {
    console.error("[Cicatrizes] Falha ao remover ritmo personalizado:", error);
    if (status) status.textContent = "Não foi possível remover o ritmo.";
  }
}

function calculateTripPreview(): boolean {
  const distanceInput = byId<HTMLInputElement>("trip-distance");
  const output = byId("travel-calc-result");
  const totalKm = Math.max(0, safeNumber(distanceInput?.value, 0));
  const paceId = normalizePaceId(byId<HTMLSelectElement>("trip-pace")?.value, cachedPaces);
  const pace = findPace(paceId, cachedPaces);
  const terrainRaw = byId<HTMLSelectElement>("trip-terrain")?.value || "normal";
  const terrain: Terrain = terrainRaw === "difficult" || terrainRaw === "very-difficult" ? terrainRaw : "normal";
  const dailyKm = Math.max(0.01, pace.kmPerDay * terrainFactor(terrain));
  const travelers = Math.max(1, Math.floor(safeNumber(byId<HTMLInputElement>("trip-travelers")?.value, 1)));
  const costPerTravelerDay = Math.max(0, safeNumber(byId<HTMLInputElement>("trip-person-cost")?.value, 0));
  const mountCostPerDay = Math.max(0, safeNumber(byId<HTMLInputElement>("trip-mount-cost")?.value, 0));
  const otherCostPerDay = Math.max(0, safeNumber(byId<HTMLInputElement>("trip-other-cost")?.value, 0));
  const costPerDay = travelers * costPerTravelerDay + mountCostPerDay + otherCostPerDay;
  if (!totalKm) {
    if (output) {
      output.innerHTML = `<p class="travel-calc-empty">Informe a distância total para calcular a viagem.</p>`;
      output.hidden = false;
    }
    return false;
  }
  const daysExact = totalKm / dailyKm;
  const fullDays = Math.max(1, Math.ceil(daysExact - 1e-9));
  const totalCost = daysExact * costPerDay;
  let arrivalLabel = "Calendário indisponível";
  if (cachedCalendar) {
    const arrival = advanceDate(cachedCalendar.config, cachedCalendar.date, daysExact * cachedCalendar.config.hoursPerDay * cachedCalendar.config.minutesPerHour);
    const formatted = formatDate(cachedCalendar.config, arrival);
    arrivalLabel = `${formatted.weekday ? formatted.weekday + ", " : ""}${formatted.date} · ${formatted.yearLabel} às ${formatted.time}`;
  }
  const terrainLabel = terrain === "very-difficult" ? "Muito difícil (×1/2)" : terrain === "difficult" ? "Difícil (×2/3)" : "Normal (100%)";
  if (output) {
    output.hidden = false;
    output.innerHTML = `<div class="travel-calc-grid">
      <div><small>DISTÂNCIA</small><strong>${escapeHtml(totalKm.toLocaleString("pt-BR", { maximumFractionDigits: 2 }))} km</strong></div>
      <div><small>RITMO</small><strong>${escapeHtml(pace.name)} · ${escapeHtml(pace.kmPerDay.toLocaleString("pt-BR"))} km/dia</strong></div>
      <div><small>TERRENO</small><strong>${escapeHtml(terrainLabel)}</strong></div>
      <div><small>AVANÇO DIÁRIO</small><strong>${escapeHtml(dailyKm.toLocaleString("pt-BR", { maximumFractionDigits: 2 }))} km/dia</strong></div>
      <div><small>TEMPO ESTIMADO</small><strong>${escapeHtml(fullDays === 1 ? "1 dia" : `${fullDays} dias`)}</strong></div>
      <div><small>CHEGADA PREVISTA</small><strong>${escapeHtml(arrivalLabel)}</strong></div>
      <div><small>CUSTO POR DIA</small><strong>${escapeHtml(costPerDay.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }))} PO</strong></div>
      <div><small>CUSTO TOTAL ESTIMADO</small><strong>${escapeHtml(totalCost.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }))} PO</strong></div>
    </div><p class="travel-calc-note">Cálculo local: ${currentRole === "GM" ? "use “Iniciar expedição” para registrar a viagem na sala." : "peça ao Mestre para registrar a expedição oficial; você já pode usar este resultado para planejar o trajeto."}</p>`;
  }
  return true;
}

function bindWindowEvents(tokenId: string | null, tokenName: string) {
  const windowId = new URLSearchParams(window.location.search).get("windowId") || WINDOW_ID;
  byId<HTMLButtonElement>("travel-close")?.addEventListener("click", () => void OBR.modal.close(windowId));
  byId<HTMLButtonElement>("calendar-edit-open")?.addEventListener("click", () => {
    if (currentRole !== "GM" || !cachedCalendar) return;
    const area = byId("calendar-editor");
    if (area && !area.hidden) {
      area.hidden = true;
      setStatus("Editor de calendário fechado.");
      return;
    }
    showCalendarEditor();
    byId("calendar-editor")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  byId<HTMLSelectElement>("cal-month")?.addEventListener("change", () => syncEditorDateSelectsFromInputs());
  byId<HTMLInputElement>("cal-year")?.addEventListener("input", () => syncEditorDateSelectsFromInputs());
  byId<HTMLSelectElement>("cal-day")?.addEventListener("change", () => syncEditorDateSelectsFromInputs());
  ["cal-weekdays", "cal-start-year", "cal-hours", "cal-minutes"].forEach(id => byId<HTMLInputElement>(id)?.addEventListener("input", () => syncEditorDateSelectsFromInputs()));
  byId<HTMLButtonElement>("calendar-restore-onairad")?.addEventListener("click", () => {
    if (currentRole !== "GM") return;
    fillEditorDefaults(DEFAULT_CONFIG);
    setStatus("Padrão Onairad restaurado no editor. Clique em “Salvar calendário da sala” para aplicar.");
  });
  byId<HTMLButtonElement>("calendar-save")?.addEventListener("click", async () => {
    if (currentRole !== "GM" || !cachedCalendar) return;
    const config = readEditorConfig();
    if (!config.months.length || !config.weekdays.length) { setStatus("Informe ao menos um mês e um dia da semana."); return; }
    if (config.months.some(month => !month.name.trim())) { setStatus("Todos os meses precisam de um nome."); return; }
    const date = normalizeDate({
      year: byId<HTMLInputElement>("cal-year")?.value,
      month: byId<HTMLSelectElement>("cal-month")?.value,
      day: byId<HTMLSelectElement>("cal-day")?.value,
      hour: byId<HTMLInputElement>("cal-hour")?.value,
      minute: byId<HTMLInputElement>("cal-minute")?.value
    }, config);
    try {
      const savedDate = await saveCalendar(config, date);
      cachedCalendar = { config: normalizeConfig(config), date: savedDate };
      renderWindowHeader(cachedCalendar.config, cachedCalendar.date);
      renderTripList();
      showCalendarEditor();
      setCalendarFeedback(`Calendário salvo: ${formatDate(cachedCalendar.config, cachedCalendar.date).full}`);
      setStatus("Calendário Onairad salvo na sala.");
    } catch (error) { console.error("[Cicatrizes] Falha ao salvar calendário:", error); setStatus("ERRO: não foi possível salvar o calendário na sala. Verifique se você é Mestre e tente novamente."); setCalendarFeedback("ERRO: não foi possível salvar o calendário na sala. Verifique se você é Mestre e tente novamente.", true); }
  });
  byId<HTMLButtonElement>("calendar-set-today")?.addEventListener("click", () => {
    if (currentRole !== "GM" || !cachedCalendar) return;
    const editor = byId("calendar-editor");
    if (editor) editor.hidden = true;
    showCalendarEditor();
    byId<HTMLButtonElement>("calendar-save")?.focus();
    setStatus("Editor posicionado na data atual. Ajuste os campos e clique em Salvar.");
  });
  const advanceCalendarByMinutes = async (minutes: number, hoursLabel: string) => {
    if (currentRole !== "GM" || !cachedCalendar) return;
    const baseCalendar = cachedCalendar;
    const next = advanceDate(baseCalendar.config, baseCalendar.date, minutes);
    const advanceBtn = byId<HTMLButtonElement>("calendar-advance");
    const dayBtn = byId<HTMLButtonElement>("calendar-advance-day");
    if (advanceBtn) advanceBtn.disabled = true;
    if (dayBtn) dayBtn.disabled = true;
    try {
      const savedDate = await saveCalendar(baseCalendar.config, next);
      cachedCalendar = { config: baseCalendar.config, date: savedDate };
      // A grade volta a exibir o mês do novo dia atual e o destaque "Hoje" muda na hora.
      calendarGridView = null;
      renderWindowHeader(cachedCalendar.config, cachedCalendar.date);
      renderTripList();
      const editor = byId("calendar-editor");
      if (editor && !editor.hidden) showCalendarEditor();
      const formatted = formatDate(cachedCalendar.config, cachedCalendar.date);
      setCalendarFeedback(`Relógio avançado em ${hoursLabel}: ${formatted.full}`);
      setStatus(`Tempo avançado em ${hoursLabel} e gravado na sala.`);
    } catch (error) {
      console.error("[Cicatrizes] Falha ao avançar calendário:", error);
      // v0.23.10: se a gravação falhou, o relógio NÃO avança localmente. Antes
      // a UI mostrava a data nova e ela sumia ao recarregar, parecendo que o
      // avanço não tinha sido salvo.
      cachedCalendar = { config: baseCalendar.config, date: baseCalendar.date };
      renderWindowHeader(baseCalendar.config, baseCalendar.date);
      renderTripList();
      const formatted = formatDate(baseCalendar.config, baseCalendar.date);
      setCalendarFeedback(`ERRO: não foi possível gravar o avanço de ${hoursLabel} na sala. O relógio permaneceu em ${formatted.full}.`, true);
      setStatus("ERRO: não foi possível salvar o avanço do relógio.");
    } finally {
      if (advanceBtn) advanceBtn.disabled = false;
      if (dayBtn) dayBtn.disabled = false;
    }
  };
  byId<HTMLButtonElement>("calendar-advance")?.addEventListener("click", async () => {
    if (currentRole !== "GM" || !cachedCalendar) return;
    const hours = Math.max(0, Math.floor(safeNumber(byId<HTMLInputElement>("calendar-advance-hours")?.value, 8)));
    await advanceCalendarByMinutes(hours * cachedCalendar.config.minutesPerHour, `${hours} hora(s)`);
  });
  byId<HTMLButtonElement>("calendar-advance-day")?.addEventListener("click", async () => {
    if (currentRole !== "GM" || !cachedCalendar) return;
    const minutesPerDay = cachedCalendar.config.hoursPerDay * cachedCalendar.config.minutesPerHour;
    await advanceCalendarByMinutes(minutesPerDay, "1 dia");
  });
  byId<HTMLButtonElement>("travel-create")?.addEventListener("click", async () => {
    if (currentRole !== "GM" || !tokenId) return;
    const totalKm = Math.max(0, safeNumber(byId<HTMLInputElement>("trip-distance")?.value));
    const origin = (byId<HTMLInputElement>("trip-origin")?.value || "").trim();
    const destination = (byId<HTMLInputElement>("trip-destination")?.value || "").trim();
    if (!totalKm || !origin || !destination) { setStatus("Preencha origem, destino e distância válida."); return; }
    const pace = normalizePaceId(byId<HTMLSelectElement>("trip-pace")?.value, cachedPaces);
    const terrain = (byId<HTMLSelectElement>("trip-terrain")?.value || "normal") as Terrain;
    const trip: Trip = { id: crypto.randomUUID(), tokenId, mountName: tokenName, origin, destination, totalKm, coveredKm: 0, pace, terrain, hoursPerSegment: Math.max(1, Math.min(24, safeNumber(byId<HTMLInputElement>("trip-hours")?.value, 8))), travelers: Math.max(1, Math.floor(safeNumber(byId<HTMLInputElement>("trip-travelers")?.value, 1))), costPerTravelerDay: Math.max(0, safeNumber(byId<HTMLInputElement>("trip-person-cost")?.value)), mountCostPerDay: Math.max(0, safeNumber(byId<HTMLInputElement>("trip-mount-cost")?.value)), otherCostPerDay: Math.max(0, safeNumber(byId<HTMLInputElement>("trip-other-cost")?.value)), segments: [], status: "active", createdAt: Date.now(), updatedAt: Date.now() };
    try {
      await saveTravel({ trips: [...cachedTravel.trips, trip] });
      renderTripList();
      setStatus(`Viagem criada. Deslocamento estimado: ${tripDailyDistance(trip).toFixed(1)} km por trecho diário; custo: ${tripDailyCost(trip).toFixed(2)} PO por dia.`);
    } catch (error) {
      console.error("[Cicatrizes] Falha ao criar viagem:", error);
      setStatus("ERRO: não foi possível gravar a viagem na sala.");
    }
  });
  const create = byId("travel-create");
  if (create) create.hidden = !tokenId || currentRole !== "GM";
  if (currentRole !== "GM") {
    byId("calendar-edit-open")?.setAttribute("hidden", "");
    byId("calendar-editor")?.setAttribute("hidden", "");
    byId("calendar-advance")?.setAttribute("hidden", "");
    byId("calendar-advance-hours")?.closest("label")?.setAttribute("hidden", "");
    byId("travel-create")?.setAttribute("hidden", "");
    byId("calendar-gm-stamp")?.setAttribute("hidden", "");
    byId("travel-paces-card")?.setAttribute("hidden", "");
    byId("travel-planner-stamp")?.setAttribute("hidden", "");
  }
  populateTripPaceSelect();
  renderTravelPaces();
  byId<HTMLButtonElement>("travel-calc")?.addEventListener("click", () => {
    if (calculateTripPreview()) setStatus("Cálculo atualizado (estimativa local, sem gravar viagem).");
  });
  byId<HTMLButtonElement>("travel-pace-save")?.addEventListener("click", () => void saveTravelPace());
  byId<HTMLButtonElement>("travel-pace-cancel")?.addEventListener("click", () => {
    resetTravelPaceForm();
    const status = byId("travel-pace-status");
    if (status) status.textContent = "";
  });
  byId<HTMLButtonElement>("travel-open-ruler")?.addEventListener("click", async () => {
    try {
      await OBR.broadcast.sendMessage(RULER_COMMAND_CHANNEL, { cmd: "activate" }, { destination: "LOCAL" });
      setStatus("Ativando a Régua de Viagem no mapa…");
      const windowId = new URLSearchParams(window.location.search).get("windowId") || WINDOW_ID;
      await OBR.modal.close(windowId).catch(() => {});
    } catch {
      setStatus("Não foi possível acionar a régua agora. Abra a ferramenta de medida e escolha o modo Régua de Viagem.");
    }
  });
}
export function initTravelWindow() {
  initTravelTheme();
  if (!OBR.isAvailable || calendarWindowBound) return;
  calendarWindowBound = true;
  OBR.onReady(async () => {
    try {
      currentRole = await OBR.player.getRole();
      const params = new URLSearchParams(window.location.search);
      const tokenId = params.get("tokenId");
      const tokenName = params.get("tokenName") || "Montaria";
      currentWindowTokenId = tokenId;
      currentWindowTokenName = tokenName;
      const state = await readRoom();
      renderWindowHeader(state.config, state.date);
      bindWindowEvents(tokenId, tokenName);
      if (tokenId) {
        const create = byId("travel-create");
        if (create) create.hidden = currentRole !== "GM";
        const title = byId("travel-token-title"); if (title) title.textContent = tokenName;
      }
      if (currentRole !== "GM") byId("travel-gm-only")?.setAttribute("hidden", "");
      const openCalc = byId<HTMLButtonElement>("travel-open-calc");
      if (openCalc) {
        if (params.has("calendar")) {
          openCalc.hidden = false;
          openCalc.addEventListener("click", async () => {
            const calcWindowId = `${WINDOW_ID}/${crypto.randomUUID()}`;
            const calcUrl = new URL("./travel.html", window.location.href);
            calcUrl.searchParams.set("windowId", calcWindowId);
            calcUrl.searchParams.set("theme", readStoredSheetThemePreference());
            await OBR.modal.open({ id: calcWindowId, url: calcUrl.toString(), width: 960, height: 860 });
          });
        } else {
          openCalc.hidden = true;
        }
      }
      calculateTripPreview();
      renderTripList();
      const refreshWindow = () => {
        void readRoom().then(next => {
          renderWindowHeader(next.config, next.date);
          populateTripPaceSelect();
          renderTravelPaces();
          calculateTripPreview();
          renderTripList();
        }).catch(() => {});
      };
      OBR.room.onMetadataChange(refreshWindow);
      try { (OBR.scene as any)?.onMetadataChange?.(refreshWindow); } catch { /* versão sem scene metadata */ }
      try { OBR.scene.onReadyChange((ready) => { if (ready) refreshWindow(); }); } catch { /* opcional */ }
      if (!params.has("calendar")) byId("travel-planner")?.removeAttribute("hidden");
    } catch (error) { setStatus("Não foi possível carregar os dados compartilhados da sala."); console.error(error); }
  });
}

/** Integração com a régua do mapa: lê o calendário compartilhado sem alterar o cache local. */
export async function loadCalendarForRuler(): Promise<{ config: CalendarConfig; date: CampaignDate }> {
  if (!OBR.isAvailable) return { config: normalizeConfig(DEFAULT_CONFIG), date: normalizeDate(DEFAULT_DATE, DEFAULT_CONFIG) };
  const metadata = await OBR.room.getMetadata();
  const rawCalendar = await readCalendarRaw(metadata as Record<string, unknown>);
  const parsed = parseCalendarState(rawCalendar);
  return { config: parsed.config, date: parsed.date };
}
export function shiftCalendarDate(config: CalendarConfig, date: CampaignDate, minutes: number): CampaignDate {
  return advanceDate(config, date, minutes);
}

/**
 * Avança o calendário compartilhado da sala em `minutes` e grava em
 * `calendar-state` (v0.21.0) — usado pela confirmação de paradas da caravana
 * na régua para que cada trecho percorrido faça o dia passar na mesa.
 */
export async function advanceRoomCalendar(minutes: number): Promise<{ config: CalendarConfig; date: CampaignDate }> {
  const loaded = await loadCalendarForRuler();
  const safeMinutes = Math.max(0, Math.round(Number.isFinite(minutes) ? minutes : 0));
  const nextDate = normalizeDate(advanceDate(loaded.config, loaded.date, safeMinutes), loaded.config);
  if (!OBR.isAvailable) {
    cachedCalendar = { config: loaded.config, date: nextDate };
    try { renderCalendarStrip(); } catch { /* página sem faixa de calendário */ }
    return { config: loaded.config, date: nextDate };
  }
  // v0.23.10: usa o mesmo gravador compacto/confirmado do calendário.
  const savedDate = await saveCalendar(loaded.config, nextDate);
  return { config: normalizeConfig(loaded.config), date: savedDate };
}
