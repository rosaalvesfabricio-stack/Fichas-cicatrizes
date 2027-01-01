import OBR from "@owlbear-rodeo/sdk";

const EXT_ID = "com.rosaalvesfabricio.cicatrizes";
const ROOM_TRAVEL_KEY = `${EXT_ID}/travel-state`;
const ROOM_CALENDAR_KEY = `${EXT_ID}/calendar-state`;
const MENU_ID = `${EXT_ID}/mount-travel-menu`;
const WINDOW_ID = `${EXT_ID}/travel-calendar-window`;
const CHEST_WINDOW_ID = `${EXT_ID}/chest-window`;
const CHEST_META_KEY = `${EXT_ID}/chest`;

type CalendarConfig = {
  months: string[];
  daysPerMonth: number;
  weekdays: string[];
  hoursPerDay: number;
  minutesPerHour: number;
  startYear: number;
};
type CampaignDate = { year: number; month: number; day: number; hour: number; minute: number; dayIndex: number };
type TravelPace = "slow" | "normal" | "forced";
type Terrain = "normal" | "difficult" | "very-difficult";
type TripSegment = { id: string; date: string; hours: number; distanceKm: number; cost: number; note: string };
type Trip = {
  id: string; tokenId: string; mountName: string; origin: string; destination: string;
  totalKm: number; coveredKm: number; pace: TravelPace; terrain: Terrain;
  hoursPerSegment: number; costPerTravelerDay: number; travelers: number;
  mountCostPerDay: number; otherCostPerDay: number; segments: TripSegment[];
  status: "active" | "paused" | "completed"; createdAt: number; updatedAt: number;
};
type RoomTravelState = { trips: Trip[] };
const DEFAULT_CONFIG: CalendarConfig = {
  months: ["Aurora","Brumário","Degelo","Florescência","Verdejante","Solário","Estio","Rubra","Colheita","Neblina","Geada","Cinéria"],
  daysPerMonth: 30, weekdays: ["Lunário","Márdio","Merídio","Jovário","Venerário","Saturnário","Dominário"],
  hoursPerDay: 24, minutesPerHour: 60, startYear: 348
};
const DEFAULT_DATE: CampaignDate = { year: 348, month: 0, day: 1, hour: 8, minute: 0, dayIndex: 0 };
let cachedCalendar: { config: CalendarConfig; date: CampaignDate } | null = null;
let cachedTravel: RoomTravelState = { trips: [] };
let currentRole: "GM" | "PLAYER" = "PLAYER";
let calendarWindowBound = false;

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;
const safeNumber = (value: unknown, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const escapeHtml = (value: unknown) => String(value ?? "").replace(/[&<>"]/g, ch => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" }[ch]!));
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function normalizeConfig(raw: any): CalendarConfig {
  const months = Array.isArray(raw?.months) && raw.months.length ? raw.months.map((x: unknown) => String(x).trim()).filter(Boolean) : DEFAULT_CONFIG.months;
  const weekdays = Array.isArray(raw?.weekdays) && raw.weekdays.length ? raw.weekdays.map((x: unknown) => String(x).trim()).filter(Boolean) : DEFAULT_CONFIG.weekdays;
  return {
    months, weekdays,
    daysPerMonth: Math.max(1, Math.min(100, Math.floor(safeNumber(raw?.daysPerMonth, DEFAULT_CONFIG.daysPerMonth)))),
    hoursPerDay: Math.max(1, Math.min(100, Math.floor(safeNumber(raw?.hoursPerDay, DEFAULT_CONFIG.hoursPerDay)))),
    minutesPerHour: Math.max(1, Math.min(100, Math.floor(safeNumber(raw?.minutesPerHour, DEFAULT_CONFIG.minutesPerHour)))),
    startYear: Math.floor(safeNumber(raw?.startYear, DEFAULT_CONFIG.startYear))
  };
}
function normalizeDate(raw: any, config: CalendarConfig): CampaignDate {
  const month = Math.max(0, Math.min(config.months.length - 1, Math.floor(safeNumber(raw?.month, 0))));
  return {
    year: Math.floor(safeNumber(raw?.year, config.startYear)),
    month,
    day: Math.max(1, Math.min(config.daysPerMonth, Math.floor(safeNumber(raw?.day, 1)))),
    hour: Math.max(0, Math.min(config.hoursPerDay - 1, Math.floor(safeNumber(raw?.hour, 8)))),
    minute: Math.max(0, Math.min(config.minutesPerHour - 1, Math.floor(safeNumber(raw?.minute, 0)))),
    dayIndex: Math.max(0, Math.floor(safeNumber(raw?.dayIndex, 0)))
  };
}
function formatDate(config: CalendarConfig, date: CampaignDate) {
  const weekday = config.weekdays.length ? config.weekdays[date.dayIndex % config.weekdays.length] : "";
  return { weekday, month: config.months[date.month] || "Mês", date: `${date.day} de ${config.months[date.month] || "Mês"}`, year: date.year, time: `${String(date.hour).padStart(2,"0")}:${String(date.minute).padStart(2,"0")}` };
}
function advanceDate(config: CalendarConfig, date: CampaignDate, minutes: number): CampaignDate {
  const next = { ...date };
  const perDay = config.hoursPerDay * config.minutesPerHour;
  const total = next.hour * config.minutesPerHour + next.minute + Math.max(0, Math.floor(minutes));
  const days = Math.floor(total / perDay);
  const within = total % perDay;
  next.hour = Math.floor(within / config.minutesPerHour);
  next.minute = within % config.minutesPerHour;
  for (let i = 0; i < days; i++) {
    next.dayIndex++;
    next.day++;
    if (next.day > config.daysPerMonth) {
      next.day = 1;
      next.month++;
      if (next.month >= config.months.length) { next.month = 0; next.year++; }
    }
  }
  return next;
}
function paceDistance(pace: TravelPace) { return pace === "slow" ? 16 : pace === "forced" ? 32 : 24; }
function terrainFactor(terrain: Terrain) { return terrain === "difficult" ? 2 / 3 : terrain === "very-difficult" ? 1 / 2 : 1; }
function tripDailyDistance(trip: Pick<Trip,"pace"|"terrain">) { return paceDistance(trip.pace) * terrainFactor(trip.terrain); }
function tripDailyCost(trip: Pick<Trip,"travelers"|"costPerTravelerDay"|"mountCostPerDay"|"otherCostPerDay">) {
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
    date: `${weekday}${f.date} · Ano ${f.year} às ${f.time}`,
    detail: `${days} dia(s) de viagem · ${remaining.toFixed(1)} km restantes · ${daily.toFixed(1)} km/dia`
  };
}
async function readRoom() {
  const metadata = await OBR.room.getMetadata();
  const rawCalendar = metadata[ROOM_CALENDAR_KEY] as any;
  const config = normalizeConfig(rawCalendar?.config);
  const date = normalizeDate(rawCalendar?.date, config);
  const rawTravel = metadata[ROOM_TRAVEL_KEY] as any;
  cachedCalendar = { config, date };
  cachedTravel = rawTravel && Array.isArray(rawTravel.trips) ? rawTravel as RoomTravelState : { trips: [] };
  return { config, date, travel: cachedTravel };
}
async function saveCalendar(config: CalendarConfig, date: CampaignDate) {
  cachedCalendar = { config, date };
  await OBR.room.setMetadata({ [ROOM_CALENDAR_KEY]: { config, date, updatedAt: Date.now() } });
  renderCalendarStrip();
}
async function saveTravel(state: RoomTravelState) {
  cachedTravel = state;
  await OBR.room.setMetadata({ [ROOM_TRAVEL_KEY]: state });
}
function renderCalendarStrip() {
  const strip = byId("cic-calendar-strip");
  if (!strip || !cachedCalendar) return;
  const { config, date } = cachedCalendar;
  const formatted = formatDate(config, date);
  const weekday = formatted.weekday ? `${formatted.weekday} · ` : "";
  strip.innerHTML = `<span class="cic-calendar-mark">☼</span><span class="cic-calendar-date"><strong>${escapeHtml(weekday + formatted.date)}</strong><small>${escapeHtml("Ano " + formatted.year + " · " + formatted.time)}</small></span><span class="cic-calendar-season">${escapeHtml(config.months[date.month])}</span><button type="button" id="cic-calendar-open" class="cic-calendar-open" title="Abrir calendário">▦</button>`;
  byId<HTMLButtonElement>("cic-calendar-open")?.addEventListener("click", openCalendarWindow);
}
async function openCalendarWindow() {
  const windowId = `${WINDOW_ID}/${crypto.randomUUID()}`;
  const url = new URL("./travel.html?calendar=1", window.location.href);
  url.searchParams.set("windowId", windowId);
  await OBR.modal.open({ id: windowId, url: url.toString(), width: 900, height: 760 });
}
async function openChestWindow(itemId: string, itemName: string, create: boolean) {
  const windowId = `${CHEST_WINDOW_ID}/${crypto.randomUUID()}`;
  const url = new URL("./chest.html", window.location.href);
  url.searchParams.set("itemId", itemId);
  url.searchParams.set("itemName", itemName);
  url.searchParams.set("windowId", windowId);
  if (create) url.searchParams.set("create", "1");
  await OBR.modal.open({ id: windowId, url: url.toString(), width: 620, height: 720 });
}
async function openTripWindow(tokenId: string, tokenName: string) {
  const windowId = `${WINDOW_ID}/${crypto.randomUUID()}`;
  const url = new URL("./travel.html", window.location.href);
  url.searchParams.set("tokenId", tokenId);
  url.searchParams.set("tokenName", tokenName);
  url.searchParams.set("windowId", windowId);
  await OBR.modal.open({ id: windowId, url: url.toString(), width: 960, height: 820 });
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
              icon, label: "Planejar viagem com esta montaria",
              filter: { roles: ["GM"], every: [{ key: "layer", value: "MOUNT" }] }
            },
          ],
          onClick: async context => {
            const item = context.items[0];
            if (!item) return;
            await openTripWindow(item.id, item.name || "Montaria");
          }
        });
        await OBR.contextMenu.create({
          id: `${EXT_ID}/chest-context-menu`,
          icons: [
            {
              icon, label: "Criar baú",
              filter: { roles: ["GM"], every: [
                { key: "layer", value: "PROP" },
                { key: ["metadata", CHEST_META_KEY], value: undefined }
              ] }
            },
            {
              icon, label: "Abrir baú",
              filter: { every: [
                { key: "layer", value: "PROP" },
                { key: ["metadata", CHEST_META_KEY], value: true }
              ] }
            }
          ],
          onClick: async context => {
            const item = context.items[0];
            if (!item || item.layer !== "PROP") return;
            const isChest = Boolean(item.metadata[CHEST_META_KEY]);
            if (!isChest && currentRole !== "GM") return;
            if (!isChest) {
              await OBR.scene.items.updateItems([item.id], items => {
                for (const selected of items) selected.metadata[CHEST_META_KEY] = true;
              });
            }
            await openChestWindow(item.id, item.name || "Baú", !isChest);
          }
        });
      }
      OBR.room.onMetadataChange(() => { void readRoom().then(renderCalendarStrip).catch(() => {}); });
    } catch (error) {
      console.error("[Cicatrizes] Falha ao iniciar calendário e viagens:", error);
    }
  });
}

function setStatus(message: string) { const el = byId("travel-status"); if (el) el.textContent = message; }
function getDateInputValue(date: CampaignDate) {
  return { year: String(date.year), month: String(date.month), day: String(date.day), hour: String(date.hour), minute: String(date.minute) };
}
function renderWindowHeader(config: CalendarConfig, date: CampaignDate) {
  const f = formatDate(config,date);
  const title = byId("travel-current-date");
  if (title) title.textContent = `${f.weekday ? f.weekday + " · " : ""}${f.date} · Ano ${f.year} · ${f.time}`;
}
function renderTripList() {
  const root = byId("travel-trip-list");
  if (!root) return;
  const trips = [...cachedTravel.trips].sort((a,b)=>b.updatedAt-a.updatedAt);
  root.innerHTML = trips.length ? trips.map(trip => {
    const pct = trip.totalKm > 0 ? Math.min(100, trip.coveredKm / trip.totalKm * 100) : 0;
    const label = trip.status === "active" ? "Em andamento" : trip.status === "paused" ? "Pausada" : "Concluída";
    const eta = cachedCalendar ? tripEta(trip, cachedCalendar.config, cachedCalendar.date) : null;
    const etaHtml = eta ? `<div class="travel-eta${eta.done ? " is-done" : ""}"><span class="travel-eta-label">${escapeHtml(eta.label)}</span><strong>${escapeHtml(eta.date)}</strong><small>${escapeHtml(eta.detail)}</small></div>` : "";
    return `<article class="travel-trip"><div class="travel-trip-head"><strong>${escapeHtml(trip.origin)} → ${escapeHtml(trip.destination)}</strong><span class="travel-state">${label}</span></div><small>${escapeHtml(trip.mountName)} · ${trip.coveredKm.toFixed(1)} / ${trip.totalKm.toFixed(1)} km · ${trip.segments.length} trecho(s)</small>${etaHtml}<div class="travel-progress"><i style="width:${pct}%"></i></div><div class="travel-trip-actions"><button data-trip-resume="${trip.id}" class="travel-button">Retomar</button><button data-trip-pause="${trip.id}" class="travel-button">Pausar</button><button data-trip-segment="${trip.id}" class="travel-button primary">Avançar trecho</button></div><details><summary>Histórico de trechos</summary>${trip.segments.map(segment=>`<p>${escapeHtml(segment.date)} · ${segment.distanceKm.toFixed(1)} km · ${segment.hours}h · ${segment.cost.toFixed(2)} PO ${segment.note ? "· "+escapeHtml(segment.note) : ""}</p>`).join("") || "<p>Nenhum trecho registrado.</p>"}</details></article>`;
  }).join("") : '<p class="travel-muted">Nenhuma viagem registrada nesta sala.</p>';
  root.querySelectorAll<HTMLButtonElement>("[data-trip-resume]").forEach(button=>button.addEventListener("click",()=>void changeTripStatus(button.dataset.tripResume!,"active")));
  root.querySelectorAll<HTMLButtonElement>("[data-trip-pause]").forEach(button=>button.addEventListener("click",()=>void changeTripStatus(button.dataset.tripPause!,"paused")));
  root.querySelectorAll<HTMLButtonElement>("[data-trip-segment]").forEach(button=>button.addEventListener("click",()=>void advanceTripSegment(button.dataset.tripSegment!)));
}
async function changeTripStatus(id: string, status: Trip["status"]) {
  if (currentRole !== "GM") return;
  const trip = cachedTravel.trips.find(x=>x.id===id); if (!trip || trip.status==="completed") return;
  trip.status=status; trip.updatedAt=Date.now(); await saveTravel(cachedTravel); renderTripList();
}
async function advanceTripSegment(id: string) {
  if (currentRole !== "GM" || !cachedCalendar) return;
  const trip = cachedTravel.trips.find(x=>x.id===id);
  if (!trip || trip.status!=="active") { setStatus("A viagem precisa estar ativa para avançar."); return; }
  const remaining = Math.max(0,trip.totalKm-trip.coveredKm);
  if (remaining<=0) { trip.status="completed"; await saveTravel(cachedTravel); renderTripList(); return; }
  const daily = tripDailyDistance(trip);
  const distance = Math.min(remaining,daily);
  const cost = tripDailyCost(trip);
  const start = formatDate(cachedCalendar.config,cachedCalendar.date);
  const note = window.prompt("Observação deste trecho (opcional):","") || "";
  const segment: TripSegment = { id: crypto.randomUUID(), date: `${start.date}, Ano ${start.year} · ${start.time}`, hours: trip.hoursPerSegment, distanceKm: distance, cost, note };
  trip.segments.push(segment); trip.coveredKm += distance;
  if (trip.coveredKm >= trip.totalKm) trip.status="completed";
  trip.updatedAt=Date.now();
  await saveTravel(cachedTravel);
  const minutes = cachedCalendar.config.hoursPerDay * cachedCalendar.config.minutesPerHour;
  const nextDate = advanceDate(cachedCalendar.config,cachedCalendar.date,minutes);
  await saveCalendar(cachedCalendar.config,nextDate);
  renderWindowHeader(cachedCalendar.config,nextDate); renderTripList();
  setStatus(`Trecho registrado: ${distance.toFixed(1)} km. Custo estimado: ${cost.toFixed(2)} PO. Calendário avançado um dia completo (incluindo descanso).`);
}
function showCalendarEditor() {
  const config = cachedCalendar!.config, date = cachedCalendar!.date;
  const area = byId("calendar-editor"); if (!area) return;
  area.hidden=false;
  (byId<HTMLInputElement>("cal-month-names")!).value=config.months.join(", ");
  (byId<HTMLInputElement>("cal-days")!).value=String(config.daysPerMonth);
  (byId<HTMLInputElement>("cal-weekdays")!).value=config.weekdays.join(", ");
  (byId<HTMLInputElement>("cal-hours")!).value=String(config.hoursPerDay);
  (byId<HTMLInputElement>("cal-minutes")!).value=String(config.minutesPerHour);
  (byId<HTMLInputElement>("cal-year")!).value=String(date.year);
  (byId<HTMLInputElement>("cal-month")!).value=String(date.month);
  (byId<HTMLInputElement>("cal-day")!).value=String(date.day);
  (byId<HTMLInputElement>("cal-hour")!).value=String(date.hour);
  (byId<HTMLInputElement>("cal-minute")!).value=String(date.minute);
}
function bindWindowEvents(tokenId: string | null, tokenName: string) {
  const windowId = new URLSearchParams(window.location.search).get("windowId") || WINDOW_ID;
  byId<HTMLButtonElement>("travel-close")?.addEventListener("click",()=>void OBR.modal.close(windowId));
  byId<HTMLButtonElement>("calendar-edit-open")?.addEventListener("click",()=>{ if(currentRole==="GM")showCalendarEditor(); });
  byId<HTMLButtonElement>("calendar-save")?.addEventListener("click",async()=>{
    if(currentRole!=="GM"||!cachedCalendar)return;
    const months=(byId<HTMLInputElement>("cal-month-names")?.value||"").split(",").map(x=>x.trim()).filter(Boolean);
    const weekdays=(byId<HTMLInputElement>("cal-weekdays")?.value||"").split(",").map(x=>x.trim()).filter(Boolean);
    if(!months.length||!weekdays.length){setStatus("Informe ao menos um mês e um dia da semana.");return;}
    const config=normalizeConfig({months,weekdays,daysPerMonth:byId<HTMLInputElement>("cal-days")?.value,hoursPerDay:byId<HTMLInputElement>("cal-hours")?.value,minutesPerHour:byId<HTMLInputElement>("cal-minutes")?.value,startYear:byId<HTMLInputElement>("cal-year")?.value});
    const date=normalizeDate({year:byId<HTMLInputElement>("cal-year")?.value,month:byId<HTMLInputElement>("cal-month")?.value,day:byId<HTMLInputElement>("cal-day")?.value,hour:byId<HTMLInputElement>("cal-hour")?.value,minute:byId<HTMLInputElement>("cal-minute")?.value,dayIndex:cachedCalendar.date.dayIndex},config);
    try {
      await saveCalendar(config,date);
      const verify = await OBR.room.getMetadata();
      const saved = verify[ROOM_CALENDAR_KEY] as any;
      if (!saved?.config || !saved?.date || saved.config.months?.join("|") !== config.months.join("|") || saved.date.year !== date.year || saved.date.month !== date.month || saved.date.day !== date.day) throw new Error("A sala não confirmou os dados gravados.");
      cachedCalendar = { config: normalizeConfig(saved.config), date: normalizeDate(saved.date, config) };
      renderWindowHeader(cachedCalendar.config,cachedCalendar.date); setStatus("Calendário salvo e confirmado na sala.");
    } catch (error) { console.error("[Cicatrizes] Falha ao salvar calendário:",error); setStatus("ERRO: não foi possível salvar o calendário na sala. Verifique se você é Mestre e tente novamente."); }
  });
  byId<HTMLButtonElement>("calendar-advance")?.addEventListener("click",async()=>{
    if(currentRole!=="GM"||!cachedCalendar)return;
    const hours=Math.max(0,Math.floor(safeNumber(byId<HTMLInputElement>("calendar-advance-hours")?.value,8)));
    const next=advanceDate(cachedCalendar.config,cachedCalendar.date,hours*cachedCalendar.config.minutesPerHour);
    try { await saveCalendar(cachedCalendar.config,next); const verify=await OBR.room.getMetadata(); const saved=(verify[ROOM_CALENDAR_KEY] as any)?.date; if(!saved || saved.year!==next.year || saved.month!==next.month || saved.day!==next.day || saved.hour!==next.hour || saved.minute!==next.minute) throw new Error("Gravação não confirmada."); cachedCalendar.date=next; renderWindowHeader(cachedCalendar.config,next); setStatus(`Tempo avançado em ${hours} hora(s) e confirmado na sala.`); } catch(error) { console.error("[Cicatrizes] Falha ao avançar calendário:",error); setStatus("ERRO: não foi possível salvar o avanço do relógio."); }
  });
  byId<HTMLButtonElement>("travel-create")?.addEventListener("click",async()=>{
    if(currentRole!=="GM"||!tokenId)return;
    const totalKm=Math.max(0,safeNumber(byId<HTMLInputElement>("trip-distance")?.value));
    const origin=(byId<HTMLInputElement>("trip-origin")?.value||"").trim();
    const destination=(byId<HTMLInputElement>("trip-destination")?.value||"").trim();
    if(!totalKm||!origin||!destination){setStatus("Preencha origem, destino e distância válida.");return;}
    const pace=(byId<HTMLSelectElement>("trip-pace")?.value||"normal") as TravelPace;
    const terrain=(byId<HTMLSelectElement>("trip-terrain")?.value||"normal") as Terrain;
    const trip:Trip={id:crypto.randomUUID(),tokenId,mountName:tokenName,origin,destination,totalKm,coveredKm:0,pace,terrain,hoursPerSegment:Math.max(1,Math.min(24,safeNumber(byId<HTMLInputElement>("trip-hours")?.value,8))),travelers:Math.max(1,Math.floor(safeNumber(byId<HTMLInputElement>("trip-travelers")?.value,1))),costPerTravelerDay:Math.max(0,safeNumber(byId<HTMLInputElement>("trip-person-cost")?.value)),mountCostPerDay:Math.max(0,safeNumber(byId<HTMLInputElement>("trip-mount-cost")?.value)),otherCostPerDay:Math.max(0,safeNumber(byId<HTMLInputElement>("trip-other-cost")?.value)),segments:[],status:"active",createdAt:Date.now(),updatedAt:Date.now()};
    cachedTravel.trips.push(trip);await saveTravel(cachedTravel);renderTripList();setStatus(`Viagem criada. Deslocamento estimado: ${tripDailyDistance(trip).toFixed(1)} km por trecho diário; custo: ${tripDailyCost(trip).toFixed(2)} PO por dia.`);
  });
  const create = byId("travel-create");
  if (create) create.hidden=!tokenId||currentRole!=="GM";
  if (currentRole!=="GM") {
    byId("calendar-edit-open")?.setAttribute("hidden","");
    byId("calendar-editor")?.setAttribute("hidden","");
    byId("calendar-advance")?.setAttribute("hidden","");
    byId("travel-create")?.setAttribute("hidden","");
  }
}
export function initTravelWindow() {
  if (!OBR.isAvailable || calendarWindowBound) return;
  calendarWindowBound=true;
  OBR.onReady(async()=>{
    try {
      currentRole=await OBR.player.getRole();
      const params=new URLSearchParams(window.location.search);
      const tokenId=params.get("tokenId");
      const tokenName=params.get("tokenName")||"Montaria";
      const state=await readRoom();
      renderWindowHeader(state.config,state.date);
      bindWindowEvents(tokenId,tokenName);
      if(tokenId){
        const create=byId("travel-create");
        if(create)create.hidden=currentRole!=="GM";
        const title=byId("travel-token-title");if(title)title.textContent=tokenName;
      }
      if(currentRole!=="GM")byId("travel-gm-only")?.setAttribute("hidden","");
      renderTripList();
      OBR.room.onMetadataChange(()=>{void readRoom().then(next=>{renderWindowHeader(next.config,next.date);renderTripList();}).catch(()=>{});});
      if(!params.has("calendar"))byId("travel-planner")?.removeAttribute("hidden");
    }catch(error){setStatus("Não foi possível carregar os dados compartilhados da sala.");console.error(error);}
  });
}
