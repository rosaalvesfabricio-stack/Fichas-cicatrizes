import OBR from "@owlbear-rodeo/sdk";
import type { Item } from "@owlbear-rodeo/sdk";
import type { CicatrizesCharacter, ItemEntry } from "./character";
import { ITEM_CATALOG } from "./catalogs";
import {
  CARAVAN_DATA_KEY,
  CARAVAN_KEY,
  COIN_META,
  createCaravanData,
  coinsToPo,
  formatPo,
  normalizeCaravanData,
  type CaravanData,
  type CaravanItem,
  type CoinKey,
  type Coins
} from "./caravan-data";

const EXT_ID = "com.rosaalvesfabricio.cicatrizes";
const TOKEN_META_KEY = `${EXT_ID}/sheet`;
const MODAL_ID = new URLSearchParams(location.search).get("windowId") || `${EXT_ID}/caravan-window`;

let role: "GM" | "PLAYER" = "PLAYER";
let caravan: CaravanData | null = null;
let editItems: CaravanItem[] = [];
let busy = false;
let pendingSave = false;
let saveTimer: number | null = null;
let sortMode: "default" | "name" | "qty" = "default";

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;
const esc = (value: unknown) => String(value ?? "").replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]!));
function status(message: string) { const node = el("caravan-status"); if (node) node.textContent = message; }

async function getCaravanToken(): Promise<Item | null> {
  if (!caravan?.tokenId) return null;
  try {
    const items = await OBR.scene.items.getItems(item => item.id === caravan?.tokenId);
    return items[0] || null;
  } catch {
    return null;
  }
}

async function readCaravan(): Promise<CaravanData> {
  const token = await getCaravanToken();
  if (!token) throw new Error("O token da caravana não está mais na cena.");
  return normalizeCaravanData(token.metadata[CARAVAN_DATA_KEY], token.id, token.name || caravan?.name || "Caravana do grupo");
}

function itemDataFromCatalog(catalogItem: typeof ITEM_CATALOG[number]): Partial<ItemEntry> {
  return {
    itemType: catalogItem.itemType,
    weight: catalogItem.weight,
    charges: catalogItem.charges,
    notes: catalogItem.notes,
    ...(catalogItem.weaponData ? { damage: catalogItem.weaponData.damage, damageType: catalogItem.weaponData.damageType, range: catalogItem.weaponData.range, weaponAttr: catalogItem.weaponData.attr, traits: [...catalogItem.weaponData.traits] } : {}),
    ...(catalogItem.armorData ? { armorDefBonus: catalogItem.armorData.defBonus, armorRD: catalogItem.armorData.rd, armorInitPenalty: catalogItem.armorData.initPenalty, armorMovePenalty: catalogItem.armorData.movePenalty, armorStealthPenalty: catalogItem.armorData.stealthPenalty } : {}),
    ...(catalogItem.shieldData ? { shieldDefBonus: catalogItem.shieldData.defBonus, shieldBlockReaction: catalogItem.shieldData.blockReaction, shieldFamilyAbility: catalogItem.shieldData.familyAbility, shieldMovePenalty: catalogItem.shieldData.movePenalty } : {})
  };
}

function renderEditor() {
  const root = el("caravan-edit-list");
  if (!root) return;
  if (role !== "GM") { root.innerHTML = ""; return; }
  root.innerHTML = editItems.map(item => `<div class="item edit-item" data-edit-row="${esc(item.id)}">
    <div class="edit-fields">
      <label>NOME<input data-edit-id="${esc(item.id)}" data-field="name" maxlength="120" value="${esc(item.name)}"></label>
      <label>QTD<input data-edit-id="${esc(item.id)}" data-field="qty" type="number" min="1" max="999" value="${item.qty}"></label>
      <label>OBSERVAÇÃO<input data-edit-id="${esc(item.id)}" data-field="notes" maxlength="400" value="${esc(item.notes)}"></label>
    </div>
    <button type="button" data-remove="${esc(item.id)}">Remover</button>
  </div>`).join("") || "<p>Nenhum item cadastrado na caravana.</p>";
  root.querySelectorAll<HTMLButtonElement>("[data-remove]").forEach(button => button.addEventListener("click", () => {
    editItems = editItems.filter(item => item.id !== button.dataset.remove);
    renderEditor();
    status("Item removido. Salvando na caravana…");
    queueSave(0);
  }));
  root.querySelectorAll<HTMLInputElement>("[data-edit-id]").forEach(input => {
    input.addEventListener("change", () => {
      const target = editItems.find(item => item.id === input.dataset.editId);
      if (!target) return;
      const field = input.dataset.field;
      if (field === "name") {
        const nextName = input.value.trim();
        if (!nextName) { input.value = target.name; status("O item precisa de um nome."); return; }
        target.name = nextName.slice(0, 120);
      } else if (field === "qty") {
        target.qty = Math.max(1, Math.min(999, Math.floor(Number(input.value) || 1)));
        input.value = String(target.qty);
      } else if (field === "notes") {
        target.notes = input.value.slice(0, 400);
      }
      status("Alteração registrada. Salvando na caravana…");
      queueSave(200);
    });
  });
}

function renderCoins() {
  const root = el("caravan-coins");
  if (!root) return;
  const coins = caravan?.coins;
  if (!coins) { root.innerHTML = ""; root.hidden = true; return; }
  root.hidden = false;
  root.innerHTML = `<h3>Caixa da caravana</h3>` + COIN_META.map(meta => `<div class="coin-row" data-coin-row="${meta.key}">
    <strong>${meta.label} ${meta.symbol} <span>${(coins[meta.key] || 0).toLocaleString("pt-BR")}</span></strong>
    <small>${meta.name}</small>
  </div>`).join("");
}

function renderContents() {
  const root = el("caravan-items");
  if (!root) return;
  const allItems = caravan?.items || [];
  const totalUnits = allItems.reduce((sum, item) => sum + item.qty, 0);
  const count = el("caravan-count");
  if (count) {
    count.textContent = `${totalUnits} ${totalUnits === 1 ? "item" : "itens"}`;
    count.title = `${allItems.length} entrada(s) na caravana · ${totalUnits} unidade(s)`;
  }
  const wealth = el("caravan-wealth");
  if (wealth && caravan) {
    const totalPo = coinsToPo(caravan.coins);
    wealth.textContent = `Valor total da caixa: ${formatPo(totalPo)} PO · Custo diário: ${formatPo(caravan.costPerDay)} PO · Câmbio: 1 PL = 10 PO · 1 PO = 10 PP · 1 PP = 10 PC`;
  }
  renderCoins();
  const items = [...allItems];
  if (sortMode === "name") items.sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));
  else if (sortMode === "qty") items.sort((a, b) => b.qty - a.qty || a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));
  root.innerHTML = items.length
    ? items.map(item => `<div class="item"><div><strong>${esc(item.name)} × ${item.qty}</strong><small>${esc(item.notes || item.itemData?.notes || "Sem descrição")}</small></div></div>`).join("")
    : "<p>A caravana ainda não tem itens.</p>";
}

function queueSave(delay = 200) {
  if (role !== "GM") return;
  pendingSave = true;
  if (saveTimer !== null) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    if (!pendingSave) return;
    if (busy) { queueSave(250); return; }
    pendingSave = false;
    void saveCaravan();
  }, delay);
}

async function saveCaravan() {
  if (role !== "GM" || !caravan) return;
  if (busy) { pendingSave = true; return; }
  busy = true;
  try {
    const token = await getCaravanToken();
    if (!token) throw new Error("Token da caravana não encontrado.");
    const latest = normalizeCaravanData(token.metadata[CARAVAN_DATA_KEY], token.id, token.name || caravan.name);
    const coins = { ...latest.coins };
    for (const meta of COIN_META) {
      const input = el<HTMLInputElement>(`caravan-coin-${meta.key}`);
      const raw = input?.value;
      coins[meta.key] = Math.max(0, Math.min(99999999, Math.floor(Number(raw ?? latest.coins[meta.key]) || 0)));
      if (input) input.value = String(coins[meta.key]);
    }
    const costInput = el<HTMLInputElement>("caravan-cost");
    const costRaw = Number(costInput?.value ?? latest.costPerDay);
    const costPerDay = Number.isFinite(costRaw) ? Math.max(0, Math.min(999999, Math.round(costRaw * 100) / 100)) : latest.costPerDay;
    if (costInput) costInput.value = String(costPerDay);
    const next: CaravanData = {
      ...latest,
      name: (el<HTMLInputElement>("caravan-name")?.value || latest.name).trim().slice(0, 80) || "Caravana do grupo",
      description: (el<HTMLTextAreaElement>("caravan-description")?.value ?? latest.description).slice(0, 400),
      costPerDay,
      coins,
      items: editItems.map(item => ({ ...item })),
      updatedAt: Date.now()
    };
    await OBR.scene.items.updateItems([token.id], items => {
      for (const selected of items) {
        selected.metadata[CARAVAN_KEY] = true;
        selected.metadata[CARAVAN_DATA_KEY] = next;
      }
    });
    const confirmation = await readCaravan();
    if (confirmation.updatedAt !== next.updatedAt ||
      confirmation.name !== next.name ||
      confirmation.costPerDay !== next.costPerDay ||
      confirmation.items.length !== next.items.length ||
      confirmation.items.some((entry, index) => entry.id !== next.items[index]?.id || entry.qty !== next.items[index]?.qty || entry.name !== next.items[index]?.name) ||
      COIN_META.some(meta => confirmation.coins[meta.key] !== next.coins[meta.key])) {
      throw new Error("O Owlbear não confirmou a gravação no token da caravana.");
    }
    caravan = confirmation;
    const title = el("caravan-title"); if (title) title.textContent = next.name.toUpperCase();
    const subtitle = el("caravan-subtitle"); if (subtitle) subtitle.textContent = next.description || "Caixa e carga compartilhadas do grupo";
    status("Caravana salva no token de montaria.");
    renderContents();
  } catch (error) {
    console.error("[Cicatrizes] Falha ao salvar caravana:", error);
    status(error instanceof Error ? error.message : "Falha ao salvar a caravana.");
  } finally {
    busy = false;
    renderContents();
    if (pendingSave && saveTimer === null) queueSave(150);
  }
}

/** Atualiza a janela quando a régua desconta custos ou outra janela altera a caravana. */
async function refreshFromScene() {
  if (!caravan || busy) return;
  try {
    const token = await getCaravanToken();
    if (!token) return;
    const latest = normalizeCaravanData(token.metadata[CARAVAN_DATA_KEY], token.id, token.name || caravan.name);
    if (latest.updatedAt <= (caravan.updatedAt || 0)) return;
    const previous = caravan;
    caravan = latest;
    const title = el("caravan-title"); if (title) title.textContent = latest.name.toUpperCase();
    const subtitle = el("caravan-subtitle"); if (subtitle) subtitle.textContent = latest.description || "Caixa e carga compartilhadas do grupo";
    if (role === "GM" && latest.updatedAt !== previous.updatedAt) {
      const active = document.activeElement as HTMLElement | null;
      const setIfIdle = (id: string, value: string) => {
        const input = el<HTMLInputElement | HTMLTextAreaElement>(id);
        if (input && active !== input) input.value = value;
      };
      setIfIdle("caravan-name", latest.name);
      setIfIdle("caravan-description", latest.description);
      setIfIdle("caravan-cost", String(latest.costPerDay));
      for (const meta of COIN_META) setIfIdle(`caravan-coin-${meta.key}`, String(latest.coins[meta.key]));
      editItems = latest.items.map(item => ({ ...item }));
      renderEditor();
      status("Caravana atualizada (movimento/custos automáticos da viagem).");
    }
    renderContents();
  } catch { /* ignora */ }
}

function parseImportBatch(raw: string): Array<{ name: string; qty: number; notes: string }> {
  const text = raw.trim();
  if (!text) return [];
  const out: Array<{ name: string; qty: number; notes: string }> = [];
  if (text.startsWith("[") || text.startsWith("{")) {
    try {
      const parsed = JSON.parse(text) as unknown;
      const list = Array.isArray(parsed) ? parsed : Array.isArray((parsed as { items?: unknown[] })?.items) ? (parsed as { items: unknown[] }).items : [];
      for (const entry of list) {
        if (typeof entry === "string") { if (entry.trim()) out.push({ name: entry.trim().slice(0, 120), qty: 1, notes: "" }); continue; }
        if (entry && typeof entry === "object") {
          const value = entry as { name?: unknown; qty?: unknown; quantity?: unknown; notes?: unknown };
          const name = String(value.name ?? "").trim();
          if (!name) continue;
          out.push({ name: name.slice(0, 120), qty: Math.max(1, Math.min(999, Math.floor(Number(value.qty ?? value.quantity) || 1))), notes: String(value.notes ?? "").slice(0, 400) });
        }
      }
      return out;
    } catch { /* cai para o formato por linhas */ }
  }
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const parts = trimmed.split(/\s*[;|\t]\s*/);
    const name = (parts[0] || "").trim();
    if (!name) continue;
    const qty = Math.max(1, Math.min(999, Math.floor(Number(parts[1]) || 1)));
    const notes = (parts.slice(2).join(" · ") || "").trim();
    out.push({ name: name.slice(0, 120), qty, notes: notes.slice(0, 400) });
  }
  return out;
}

function addCaravanItem(entry: { name: string; qty: number; notes: string; catalogItem?: typeof ITEM_CATALOG[number] }) {
  const catalogItem = entry.catalogItem || ITEM_CATALOG.find(candidate => candidate.name.toLocaleLowerCase("pt-BR") === entry.name.toLocaleLowerCase("pt-BR"));
  editItems.push({
    id: crypto.randomUUID(),
    name: catalogItem?.name || entry.name,
    qty: Math.max(1, Math.min(999, Math.floor(entry.qty) || 1)),
    notes: entry.notes || catalogItem?.notes || "",
    catalogId: catalogItem?.id,
    itemData: catalogItem ? (itemDataFromCatalog(catalogItem) as Record<string, unknown>) : undefined
  });
}

async function loadImportTokens() {
  if (role !== "GM") return;
  try {
    const tokens = (await OBR.scene.items.getItems(item => item.layer === "CHARACTER" && Boolean(item.metadata[TOKEN_META_KEY])))
      .map(item => ({ id: item.id, name: item.name || "Personagem" }));
    const select = el<HTMLSelectElement>("import-token");
    if (select) select.innerHTML = `<option value="">Selecione um personagem…</option>` + tokens.map(token => `<option value="${esc(token.id)}">${esc(token.name)}</option>`).join("");
  } catch { /* ignora */ }
}

async function importFromCharacter() {
  if (role !== "GM") return;
  const select = el<HTMLSelectElement>("import-token");
  const tokenId = select?.value || "";
  if (!tokenId) { status("Selecione um personagem para importar o inventário."); return; }
  try {
    const token = (await OBR.scene.items.getItems(item => item.id === tokenId))[0];
    const sheet = token?.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
    const items = Array.isArray(sheet?.items) ? sheet.items : [];
    if (!items.length) { status("O inventário desse personagem está vazio."); return; }
    for (const item of items) {
      const name = String(item.name || "").trim();
      if (!name) continue;
      const qty = Math.max(1, Math.min(999, Math.floor(Number(item.qty) || 1)));
      const copy = JSON.parse(JSON.stringify(item)) as ItemEntry;
      delete (copy as Partial<ItemEntry>).id;
      editItems.push({ id: crypto.randomUUID(), name, qty, notes: String(item.notes || "").slice(0, 400), itemData: copy as unknown as Record<string, unknown> });
    }
    renderEditor();
    status(`${items.length} item(ns) importado(s) do inventário de ${token?.name || "personagem"}. Salvando na caravana…`);
    if (select) select.value = "";
    queueSave(0);
  } catch (error) {
    status(error instanceof Error ? error.message : "Não foi possível importar o inventário.");
  }
}

function importFromList() {
  if (role !== "GM") return;
  const input = el<HTMLTextAreaElement>("import-list");
  const entries = parseImportBatch(input?.value || "");
  if (!entries.length) { status("Cole uma lista de itens válida (Nome; quantidade; observação) ou um JSON."); return; }
  for (const entry of entries) addCaravanItem(entry);
  if (input) input.value = "";
  renderEditor();
  status(`${entries.length} item(ns) importado(s) da lista. Salvando na caravana…`);
  queueSave(0);
}

async function init() {
  if (!OBR.isAvailable) { status("Abra a caravana dentro do Owlbear Rodeo."); return; }
  await OBR.onReady(async () => {
    try {
      role = await OBR.player.getRole();
      const params = new URLSearchParams(location.search);
      const itemId = params.get("itemId");
      if (!itemId) throw new Error("Token da caravana não identificado.");
      const token = (await OBR.scene.items.getItems(item => item.id === itemId))[0];
      if (!token) throw new Error("O token da montaria não foi encontrado na cena.");
      let existing = token.metadata[CARAVAN_DATA_KEY];
      if (!existing && role === "GM") {
        const created = createCaravanData(itemId, token.name || "Caravana do grupo");
        await OBR.scene.items.updateItems([itemId], items => {
          for (const selected of items) {
            selected.metadata[CARAVAN_KEY] = true;
            selected.metadata[CARAVAN_DATA_KEY] = created;
          }
        });
        existing = created;
      }
      if (!existing) throw new Error("A caravana ainda não foi criada pelo Mestre neste token.");
      caravan = normalizeCaravanData(existing, itemId, token.name || "Caravana do grupo");
      const badge = el("caravan-role-badge");
      if (badge) badge.hidden = role === "GM";
      const editor = el("caravan-editor");
      if (editor) editor.hidden = role !== "GM";
      const title = el("caravan-title"); if (title) title.textContent = caravan.name.toUpperCase();
      const subtitle = el("caravan-subtitle"); if (subtitle) subtitle.textContent = caravan.description || "Caixa e carga compartilhadas do grupo";
      const name = el<HTMLInputElement>("caravan-name"); if (name) name.value = caravan.name;
      const desc = el<HTMLTextAreaElement>("caravan-description"); if (desc) desc.value = caravan.description;
      const cost = el<HTMLInputElement>("caravan-cost"); if (cost) cost.value = String(caravan.costPerDay ?? 0);
      for (const meta of COIN_META) {
        const input = el<HTMLInputElement>(`caravan-coin-${meta.key}`);
        if (input) input.value = String(caravan.coins[meta.key] || 0);
      }
      const catalogSelect = el<HTMLSelectElement>("item-catalog");
      if (catalogSelect) catalogSelect.innerHTML = `<option value="">Item personalizado…</option>` + ITEM_CATALOG.map(entry => `<option value="${esc(entry.id)}">[${esc(entry.itemType)}] ${esc(entry.name)}</option>`).join("");
      editItems = caravan.items.map(item => ({ ...item }));
      el<HTMLSelectElement>("caravan-sort")?.addEventListener("change", event => {
        const value = (event.target as HTMLSelectElement).value;
        sortMode = value === "name" || value === "qty" ? value : "default";
        renderContents();
      });
      if (role === "GM") {
        ["caravan-name", "caravan-description", "caravan-cost", "caravan-coin-pl", "caravan-coin-po", "caravan-coin-pp", "caravan-coin-pc"].forEach(id => {
          el(id)?.addEventListener("change", () => { status("Alteração registrada. Salvando na caravana…"); queueSave(300); });
        });
      }
      renderEditor();
      renderContents();
      await loadImportTokens();
      if (role !== "GM") status("Visualização somente leitura. O Mestre edita a caravana.");
      else status("Caravana pronta. Alterações são salvas no token de montaria.");
      el("caravan-close")?.addEventListener("click", () => void OBR.modal.close(MODAL_ID));
      el("item-add")?.addEventListener("click", () => {
        if (role !== "GM") return;
        const selectedId = el<HTMLSelectElement>("item-catalog")?.value || "";
        const customName = (el<HTMLInputElement>("item-name")?.value || "").trim();
        const catalogItem = ITEM_CATALOG.find(entry => entry.id === selectedId);
        const nameValue = catalogItem?.name || customName;
        const qty = Math.max(1, Math.min(999, Math.floor(Number(el<HTMLInputElement>("item-qty")?.value || 1))));
        const notesInput = (el<HTMLInputElement>("item-notes")?.value || "").trim();
        if (!nameValue) { status("Informe o nome do item."); return; }
        addCaravanItem({ name: nameValue, qty, notes: notesInput, catalogItem });
        const input = el<HTMLInputElement>("item-name"); if (input) input.value = "";
        const notes = el<HTMLInputElement>("item-notes"); if (notes) notes.value = "";
        const select = el<HTMLSelectElement>("item-catalog"); if (select) select.value = "";
        renderEditor();
        status("Item adicionado. Salvando na caravana…");
        queueSave(0);
      });
      el("import-character")?.addEventListener("click", () => void importFromCharacter());
      el("import-list-btn")?.addEventListener("click", importFromList);
      el("caravan-save")?.addEventListener("click", () => { pendingSave = false; if (saveTimer !== null) { window.clearTimeout(saveTimer); saveTimer = null; } void saveCaravan(); });
      OBR.scene.items.onChange(() => { void refreshFromScene(); });
    } catch (error) {
      console.error("[Cicatrizes] Falha ao abrir caravana:", error);
      status(error instanceof Error ? error.message : "Erro ao abrir a caravana.");
    }
  });
}
void init();
