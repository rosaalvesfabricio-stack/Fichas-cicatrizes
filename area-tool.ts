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
  affected: Array<{ id?: string; name: string; distanceMeters: number }>;
}

interface AreaPanelFeedback {
  title: string;
  lines: string[];
  tone?: "ok" | "warn" | "danger";
}

interface AreaSavedItem {
  id: string;
  name: string;
  summary: string;
  kind: string;
  size: number;
  direction: number;
  angle: number;
  width: number;
  originName: string;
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
  skills?: string[];
  skill?: string;
  feedback?: AreaPanelFeedback | null;
  savedAreas?: AreaSavedItem[];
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

function renderFeedback(feedback: AreaPanelFeedback | null | undefined) {
  const el = byId("area-action-result");
  if (!el) return;
  if (!feedback || !feedback.lines?.length) {
    el.hidden = true;
    el.innerHTML = "";
    return;
  }
  const tone = feedback.tone || "ok";
  const lines = feedback.lines.map(line => `<li>${esc(line)}</li>`).join("");
  el.hidden = false;
  el.className = `area-action-result is-${tone}`;
  el.innerHTML = `<strong>${esc(feedback.title || "Resultado")}</strong><ul>${lines}</ul>`;
}

function renderSkills(state: AreaPanelState) {
  const sel = byId<HTMLSelectElement>("area-force-skill");
  if (!sel) return;
  const skills = Array.isArray(state.skills) && state.skills.length ? state.skills : ["Visão", "Ouvir", "Atletismo"];
  const selected = state.skill || skills[0];
  const signature = skills.join("|") + "||" + selected;
  if (sel.dataset.signature !== signature) {
    sel.innerHTML = skills.map(skill => `<option value="${esc(skill)}">${esc(skill)}</option>`).join("");
    sel.dataset.signature = signature;
  }
  if (document.activeElement !== sel) sel.value = selected;
}

function renderSavedAreas(list: AreaSavedItem[] | undefined) {
  const root = byId("area-saved-list");
  if (!root) return;
  const items = Array.isArray(list) ? list : [];
  if (!items.length) {
    root.innerHTML = '<li class="area-saved-empty">Nenhuma área salva ainda.</li>';
    return;
  }
  root.innerHTML = items.map(item => `
    <li class="area-saved-item" data-area-saved-id="${esc(item.id)}">
      <div class="area-saved-info"><strong>${esc(item.name)}</strong><small>${esc(item.summary || item.originName || "")}</small></div>
      <div class="area-saved-actions">
        <button type="button" class="area-mini-btn" data-area-apply="${esc(item.id)}" title="Carregar e aplicar este template">Aplicar</button>
        <button type="button" class="area-mini-btn is-danger" data-area-delete="${esc(item.id)}" title="Remover área salva">Excluir</button>
      </div>
    </li>`).join("");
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
  renderSkills(state);
  renderSavedAreas(state.savedAreas);
  renderFeedback(state.feedback);
  const hasTargets = Boolean(state.result && state.result.totalAffected > 0);
  const forceBtn = byId<HTMLButtonElement>("btn-area-force-test");
  const damageBtn = byId<HTMLButtonElement>("btn-area-roll-damage");
  if (forceBtn) forceBtn.disabled = !hasTargets;
  if (damageBtn) damageBtn.disabled = !hasTargets;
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
    byId<HTMLSelectElement>("area-force-skill")?.addEventListener("change", event => {
      const skill = (event.target as HTMLSelectElement).value;
      void send("update", { patch: { skill } });
    });
    byId("btn-area-template-apply")?.addEventListener("click", () => { void send("apply"); });
    byId("btn-area-template-clear")?.addEventListener("click", () => { void send("clear"); });
    byId("btn-area-force-test")?.addEventListener("click", () => {
      const skill = byId<HTMLSelectElement>("area-force-skill")?.value || "";
      void send("force-test", { skill });
    });
    byId("btn-area-roll-damage")?.addEventListener("click", () => {
      const formula = byId<HTMLInputElement>("area-damage-formula")?.value || "1d6";
      void send("roll-damage", { formula });
    });
    byId("btn-area-save")?.addEventListener("click", () => {
      const nameInput = byId<HTMLInputElement>("area-save-name");
      const name = nameInput?.value || "";
      void send("save-area", { name }).then(() => { if (nameInput) nameInput.value = ""; });
    });
    byId("area-saved-list")?.addEventListener("click", event => {
      const target = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>("[data-area-apply],[data-area-delete]");
      if (!target) return;
      const applyId = target.dataset.areaApply;
      const deleteId = target.dataset.areaDelete;
      if (applyId) void send("apply-saved", { id: applyId });
      else if (deleteId) void send("delete-saved", { id: deleteId });
    });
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
