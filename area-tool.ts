import OBR from "@owlbear-rodeo/sdk";

const EXT_ID = "com.rosaalvesfabricio.cicatrizes";
const COMMAND_CHANNEL = `${EXT_ID}/area-template-command`;
const STATE_CHANNEL = `${EXT_ID}/area-template-state`;

interface AreaPanelResult {
  label: string;
  originName: string;
  gridMeters: number;
  totalAffected: number;
  totalTokens: number;
  affected: Array<{ name: string; distanceMeters: number }>;
}

interface AreaPanelState {
  active: boolean;
  kind: "cone" | "circle" | "line" | "cube";
  size: number;
  direction: number;
  angle: number;
  width: number;
  originTokenId: string;
  pointOrigin: { x: number; y: number } | null;
  tokens: Array<{ id: string; name: string }>;
  result: AreaPanelResult | null;
}

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;
const esc = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]!));

function send(cmd: string, extra: Record<string, unknown> = {}) {
  return OBR.broadcast.sendMessage(COMMAND_CHANNEL, { cmd, ...extra }, { destination: "LOCAL" }).catch(() => {});
}

function formatMeters(value: number): string {
  return `${(Number(value) || 0).toFixed(1).replace(".", ",")} m`;
}

function syncKindFields(kind: string) {
  document.querySelectorAll<HTMLElement>("[data-area-field]").forEach(el => {
    const field = el.dataset.areaField;
    el.hidden = !(field === "angle" && kind === "cone" || field === "width" && kind === "line");
  });
}

function renderResult(result: AreaPanelResult | null) {
  const el = byId("area-template-result");
  if (!el) return;
  if (!result) {
    el.innerHTML = '<span class="area-hint">Clique no mapa para posicionar a origem do template ou escolha um token de origem acima.</span>';
    return;
  }
  const victims = result.affected.map(t => `<li><span>${esc(t.name)}</span><span class="area-tag">${esc(formatMeters(t.distanceMeters))}</span></li>`).join("");
  el.innerHTML = `<div class="area-result-head"><strong>${esc(result.label)}</strong><span class="area-tag">${result.totalAffected} de ${result.totalTokens} token(s)</span></div>
    <p class="area-result-sub">Origem: ${esc(result.originName)} • grade ${esc(formatMeters(result.gridMeters))}</p>
    ${victims ? `<ul class="area-victims">${victims}</ul>` : '<p class="area-hint">Nenhum token dentro da área.</p>'}`;
}

function renderState(state: AreaPanelState) {
  if (!state || typeof state !== "object") return;
  const kindSel = byId<HTMLSelectElement>("area-template-kind");
  if (kindSel && state.kind && kindSel.value !== state.kind) kindSel.value = state.kind;
  syncKindFields(state.kind || "cone");
  const setNumber = (id: string, value: number) => {
    const input = byId<HTMLInputElement>(id);
    if (input && document.activeElement !== input && String(value) !== input.value) input.value = String(value);
  };
  setNumber("area-template-size", state.size);
  setNumber("area-template-direction", state.direction);
  setNumber("area-template-angle", state.angle);
  setNumber("area-template-width", state.width);
  const originSel = byId<HTMLSelectElement>("area-template-origin");
  if (originSel) {
    const tokens = Array.isArray(state.tokens) ? state.tokens : [];
    const signature = tokens.map(t => `${t.id}:${t.name}`).join("|");
    if (originSel.dataset.signature !== signature) {
      originSel.innerHTML = `<option value="">Ponto clicado no mapa</option>` + tokens.map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join("");
      originSel.dataset.signature = signature;
    }
    originSel.value = state.originTokenId || "";
  }
  renderResult(state.result || null);
  const status = byId("area-tool-status");
  if (status) {
    status.textContent = state.result
      ? "Template posicionado no mapa. Clique em outro ponto para mover a origem."
      : "Clique no mapa para posicionar a origem do template.";
  }
}

export function initAreaToolWindow(): void {
  if (!OBR.isAvailable) return;
  OBR.onReady(() => {
    const kindSel = byId<HTMLSelectElement>("area-template-kind");
    kindSel?.addEventListener("change", () => {
      syncKindFields(kindSel.value);
      void send("update", { patch: { kind: kindSel.value } });
    });
    const bindNumber = (id: string, field: string) => {
      byId<HTMLInputElement>(id)?.addEventListener("input", event => {
        const value = Number((event.target as HTMLInputElement).value);
        if (Number.isFinite(value)) void send("update", { patch: { [field]: value } });
      });
    };
    bindNumber("area-template-size", "size");
    bindNumber("area-template-direction", "direction");
    bindNumber("area-template-angle", "angle");
    bindNumber("area-template-width", "width");
    byId<HTMLSelectElement>("area-template-origin")?.addEventListener("change", event => {
      void send("update", { patch: { originTokenId: (event.target as HTMLSelectElement).value || "" } });
    });
    byId("btn-area-template-apply")?.addEventListener("click", () => { void send("apply"); });
    byId("btn-area-template-clear")?.addEventListener("click", () => { void send("clear"); });
    byId("area-tool-close")?.addEventListener("click", () => {
      const popoverId = new URLSearchParams(window.location.search).get("popoverId") || `${EXT_ID}/area-template-panel`;
      void OBR.popover.close(popoverId).catch(() => {});
    });
    OBR.broadcast.onMessage(STATE_CHANNEL, event => {
      const data = event?.data as AreaPanelState | undefined;
      if (data && typeof data === "object" && typeof data.active === "boolean") renderState(data);
    });
    const ask = () => { void send("ready"); };
    ask();
    for (const delay of [60, 180, 400, 900, 1800, 3200]) window.setTimeout(ask, delay);
  });
}
