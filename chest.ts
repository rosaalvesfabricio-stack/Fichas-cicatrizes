import OBR from "@owlbear-rodeo/sdk";
import type { Item } from "@owlbear-rodeo/sdk";
import type { CicatrizesCharacter, ItemEntry } from "./character";
import { ITEM_CATALOG } from "./catalogs";
import { PRIMARY_SHEETS_KEY, resolvePrimaryCharacterToken, tokensAreAdjacent } from "./proximity";

const EXT_ID = "com.rosaalvesfabricio.cicatrizes";
const CHEST_META_KEY = `${EXT_ID}/chest`;
const CHEST_DATA_KEY = `${EXT_ID}/chest-data`;
const TOKEN_META_KEY = `${EXT_ID}/sheet`;
const EDIT_ACCESS_KEY = `${EXT_ID}/edit-access-player-ids`;
const MODAL_ID = new URLSearchParams(location.search).get("windowId") || `${EXT_ID}/chest-window`;
type CoinKey = "pl" | "po" | "pp" | "pc";
type Coins = Record<CoinKey, number>;
type ChestItem = { id: string; name: string; qty: number; notes: string; catalogId?: string; itemData?: Partial<ItemEntry> };
type Chest = { itemId: string; name: string; description: string; items: ChestItem[]; coins: Coins; locked: boolean; updatedAt: number };
const COIN_META: Array<{ key: CoinKey; label: string; symbol: string; name: string }> = [
  { key: "pl", label: "PL", symbol: "◆", name: "Platina" },
  { key: "po", label: "PO", symbol: "●", name: "Ouro" },
  { key: "pp", label: "PP", symbol: "◐", name: "Prata" },
  { key: "pc", label: "PC", symbol: "○", name: "Cobre" }
];
let role: "GM" | "PLAYER" = "PLAYER";
let playerId = "";
let playerName = "";
let chest: Chest | null = null;
let editItems: ChestItem[] = [];
let busy = false;
let pendingSave = false;
let saveTimer: number | null = null;
let sortMode: "default" | "name" | "qty" = "default";
const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;
const esc = (value: unknown) => String(value ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
function status(message: string) { const node = el("chest-status"); if (node) node.textContent = message; }
const emptyCoins = (): Coins => ({ pl: 0, po: 0, pp: 0, pc: 0 });
function normalizeCoins(raw: unknown): Coins {
  const value = raw && typeof raw === "object" ? raw as Partial<Coins> : {};
  const out = emptyCoins();
  for (const key of Object.keys(out) as CoinKey[]) out[key] = Math.max(0, Math.floor(Number(value[key]) || 0));
  return out;
}
async function getChestToken() {
  const items = await OBR.scene.items.getItems(item => item.id === chest?.itemId && item.layer === "PROP");
  return items[0] || null;
}
function normalizeItem(raw: unknown): ChestItem | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Partial<ChestItem>;
  if (typeof value.id !== "string" || typeof value.name !== "string" || !value.name.trim()) return null;
  const qty = Math.max(1, Math.floor(Number(value.qty) || 1));
  return {
    id: value.id,
    name: value.name.trim().slice(0, 120),
    qty,
    notes: typeof value.notes === "string" ? value.notes.slice(0, 400) : "",
    ...(typeof value.catalogId === "string" ? { catalogId: value.catalogId } : {}),
    ...(value.itemData && typeof value.itemData === "object" ? { itemData: value.itemData } : {})
  };
}
function normalizeChest(raw: unknown, itemId: string, itemName: string): Chest {
  const value = raw && typeof raw === "object" ? raw as Partial<Chest> : {};
  return {
    itemId,
    name: typeof value.name === "string" && value.name.trim() ? value.name : itemName,
    description: typeof value.description === "string" ? value.description : "",
    items: Array.isArray(value.items) ? value.items.map(normalizeItem).filter((item): item is ChestItem => Boolean(item)) : [],
    coins: normalizeCoins(value.coins),
    locked: value.locked === true,
    updatedAt: Number(value.updatedAt) || Date.now()
  };
}
async function readChest(): Promise<Chest> {
  const token = await getChestToken();
  if (!token) throw new Error("O token do baú não está mais na cena.");
  return normalizeChest(token.metadata[CHEST_DATA_KEY], token.id, token.name || chest?.name || "Baú");
}
function itemDataFromCatalog(catalogItem: typeof ITEM_CATALOG[number]): Partial<ItemEntry> {
  return {
    itemType: catalogItem.itemType, weight: catalogItem.weight, charges: catalogItem.charges, notes: catalogItem.notes,
    ...(catalogItem.weaponData ? { damage: catalogItem.weaponData.damage, damageType: catalogItem.weaponData.damageType, range: catalogItem.weaponData.range, weaponAttr: catalogItem.weaponData.attr, traits: [...catalogItem.weaponData.traits] } : {}),
    ...(catalogItem.armorData ? { armorDefBonus: catalogItem.armorData.defBonus, armorRD: catalogItem.armorData.rd, armorInitPenalty: catalogItem.armorData.initPenalty, armorMovePenalty: catalogItem.armorData.movePenalty, armorStealthPenalty: catalogItem.armorData.stealthPenalty } : {}),
    ...(catalogItem.shieldData ? { shieldDefBonus: catalogItem.shieldData.defBonus, shieldBlockReaction: catalogItem.shieldData.blockReaction, shieldFamilyAbility: catalogItem.shieldData.familyAbility, shieldMovePenalty: catalogItem.shieldData.movePenalty } : {})
  };
}
function renderEditor() {
  const root = el("chest-edit-list");
  if (!root) return;
  root.innerHTML = editItems.map(item => `<div class="item edit-item" data-edit-row="${esc(item.id)}">
    <div class="edit-fields">
      <label>NOME<input data-edit-id="${esc(item.id)}" data-field="name" maxlength="120" value="${esc(item.name)}"></label>
      <label>QTD<input data-edit-id="${esc(item.id)}" data-field="qty" type="number" min="1" max="999" value="${item.qty}"></label>
      <label>OBSERVAÇÃO<input data-edit-id="${esc(item.id)}" data-field="notes" maxlength="400" value="${esc(item.notes)}"></label>
    </div>
    <button type="button" data-remove="${esc(item.id)}">Remover</button>
  </div>`).join("") || "<p>Nenhum item cadastrado.</p>";
  root.querySelectorAll<HTMLButtonElement>("[data-remove]").forEach(button => button.addEventListener("click", () => {
    editItems = editItems.filter(item => item.id !== button.dataset.remove);
    renderEditor();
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
      status("Alteração registrada. Salvando no token…");
      queueSave(200);
    });
  });
}
function renderLockState() {
  const locked = Boolean(chest?.locked);
  const effectiveLocked = locked && role !== "GM";
  const badge = el("chest-lock-badge");
  if (badge) { badge.hidden = !locked; badge.textContent = role === "GM" ? "🔒 Trancado (Mestre)" : "🔒 Trancado"; }
  const notice = el("chest-lock-notice");
  if (notice) notice.hidden = !effectiveLocked;
  const lockedInput = el<HTMLInputElement>("chest-locked");
  if (lockedInput) lockedInput.checked = locked;
  return effectiveLocked;
}
function renderCoins(effectiveLocked: boolean) {
  const root = el("chest-coins");
  if (!root) return;
  const coins = chest?.coins || emptyCoins();
  const visible = COIN_META.filter(meta => coins[meta.key] > 0);
  if (!visible.length) { root.innerHTML = ""; root.hidden = true; return; }
  root.hidden = false;
  root.innerHTML = `<h3>Moedas no baú</h3>` + visible.map(meta => `<div class="coin-row" data-coin-row="${meta.key}">
    <strong>${meta.label} ${meta.symbol} <span>${coins[meta.key].toLocaleString("pt-BR")}</span></strong>
    <small>${meta.name}</small>
    <input data-coin-qty="${meta.key}" type="number" min="1" max="${coins[meta.key]}" value="${coins[meta.key]}" aria-label="Quantidade de ${meta.name} a pegar" ${effectiveLocked || busy ? "disabled" : ""}>
    <button type="button" data-take-coin="${meta.key}" ${effectiveLocked || busy ? "disabled" : ""}>Pegar</button>
  </div>`).join("");
  root.querySelectorAll<HTMLButtonElement>("[data-take-coin]").forEach(button => button.addEventListener("click", () => {
    const key = button.dataset.takeCoin as CoinKey;
    const input = root.querySelector<HTMLInputElement>(`[data-coin-qty="${key}"]`);
    void collectCoins(key, Math.floor(Number(input?.value) || 0));
  }));
}
function renderContents() {
  const root = el("chest-items");
  if (!root) return;
  const effectiveLocked = renderLockState();
  const allItems = chest?.items || [];
  const coins = chest?.coins || emptyCoins();
  const totalUnits = allItems.reduce((sum, item) => sum + item.qty, 0);
  const coinKinds = COIN_META.filter(meta => coins[meta.key] > 0).length;
  const count = el("chest-count");
  if (count) {
    const parts = [`${totalUnits} ${totalUnits === 1 ? "item" : "itens"}`];
    if (coinKinds) parts.push(`${coinKinds} ${coinKinds === 1 ? "moeda" : "moedas"}`);
    count.textContent = parts.join(" · ");
    count.title = `${allItems.length} entrada(s) no baú · ${totalUnits} unidade(s)`;
  }
  renderCoins(effectiveLocked);
  const items = [...allItems];
  if (sortMode === "name") items.sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));
  else if (sortMode === "qty") items.sort((a, b) => b.qty - a.qty || a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));
  root.innerHTML = items.length ? items.map(item => `<div class="item"><div><strong>${esc(item.name)} × ${item.qty}</strong><small>${esc(item.notes || item.itemData?.notes || "Sem descrição")}</small></div><div class="take-controls"><input data-take-qty="${esc(item.id)}" type="number" min="1" max="${item.qty}" value="1" aria-label="Quantidade de ${esc(item.name)} a coletar" ${effectiveLocked || busy ? "disabled" : ""}><button type="button" data-take="${esc(item.id)}" ${effectiveLocked || busy ? "disabled" : ""}>Coletar</button></div></div>`).join("") : "<p>Este baú está vazio.</p>";
  root.querySelectorAll<HTMLButtonElement>("[data-take]").forEach(button => button.addEventListener("click", () => {
    const id = button.dataset.take!;
    const input = root.querySelector<HTMLInputElement>(`[data-take-qty="${CSS.escape(id)}"]`);
    void collectItem(id, Math.floor(Number(input?.value) || 1));
  }));
}
function queueSave(delay = 200) {
  pendingSave = true;
  if (saveTimer !== null) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    if (!pendingSave) return;
    if (busy) { queueSave(250); return; }
    pendingSave = false;
    void saveChest();
  }, delay);
}
async function saveChest() {
  if (role !== "GM" || !chest) return;
  if (busy) { pendingSave = true; return; }
  busy = true;
  try {
    const token = await getChestToken();
    if (!token) throw new Error("Token do baú não encontrado.");
    const latest = normalizeChest(token.metadata[CHEST_DATA_KEY], token.id, token.name || chest.name);
    const coins = emptyCoins();
    for (const meta of COIN_META) {
      const input = el<HTMLInputElement>(`chest-coin-${meta.key}`);
      coins[meta.key] = Math.max(0, Math.min(99999999, Math.floor(Number(input?.value ?? latest.coins[meta.key]) || 0)));
      if (input) input.value = String(coins[meta.key]);
    }
    const next: Chest = {
      ...latest,
      name: (el<HTMLInputElement>("chest-name")?.value || latest.name).trim().slice(0, 80) || "Baú",
      description: (el<HTMLTextAreaElement>("chest-description")?.value ?? latest.description).slice(0, 400),
      locked: Boolean(el<HTMLInputElement>("chest-locked")?.checked),
      coins,
      items: editItems.map(item => ({ ...item })),
      updatedAt: Date.now()
    };
    await OBR.scene.items.updateItems([token.id], items => {
      for (const selected of items) {
        selected.metadata[CHEST_META_KEY] = true;
        selected.metadata[CHEST_DATA_KEY] = next;
      }
    });
    const confirmation = await readChest();
    if (confirmation.updatedAt !== next.updatedAt || confirmation.locked !== next.locked || confirmation.items.length !== next.items.length ||
      confirmation.items.some((entry, index) => entry.id !== next.items[index]?.id || entry.qty !== next.items[index]?.qty || entry.name !== next.items[index]?.name) ||
      COIN_META.some(meta => confirmation.coins[meta.key] !== next.coins[meta.key])) {
      throw new Error("O Owlbear não confirmou a gravação no token do baú.");
    }
    chest = confirmation;
    const title = el("chest-title"); if (title) title.textContent = next.name.toUpperCase();
    const subtitle = el("chest-subtitle"); if (subtitle) subtitle.textContent = next.description || "Conteúdo armazenado neste token";
    status("Baú salvo diretamente no token.");
    renderContents();
  } catch (error) {
    console.error("[Cicatrizes] Falha ao salvar baú no token:", error);
    status(error instanceof Error ? error.message : "Falha ao salvar o baú no token.");
  } finally {
    busy = false;
    renderContents();
    if (pendingSave && saveTimer === null) queueSave(150);
  }
}
/**
 * Token que recebe os itens/moedas do baú.
 * - Jogadores: somente o token principal definido pelo Mestre (com fallback
 *   compatível para um único token de personagem controlado pelo jogador).
 * - Mestre: mantém o comportamento anterior (primeiro token acessível).
 */
async function findOwnCharacterToken(): Promise<Item | null> {
  const sceneItems = await OBR.scene.items.getItems();
  if (role === "GM") {
    return sceneItems.find(token => {
      if (token.layer !== "CHARACTER" || !token.metadata[TOKEN_META_KEY]) return false;
      const access = token.metadata[EDIT_ACCESS_KEY];
      const sheet = token.metadata[TOKEN_META_KEY] as CicatrizesCharacter;
      return token.createdUserId === playerId || (Array.isArray(access) && access.includes(playerId)) || sheet.player === playerName;
    }) || null;
  }
  const room = await OBR.room.getMetadata().catch(() => ({} as Record<string, unknown>));
  const mapping = (room[PRIMARY_SHEETS_KEY] || {}) as Record<string, string>;
  return resolvePrimaryCharacterToken(sceneItems, mapping, playerId, playerName);
}

async function validatePlayerChestAccess(chestToken?: Item | null): Promise<string> {
  if (role === "GM") return "";
  const token = chestToken || await getChestToken();
  if (!token) return "Token do baú não encontrado na cena.";
  const primary = await findOwnCharacterToken();
  if (!primary) return "Você só pode usar baús com sua ficha principal. Peça ao Mestre para defini-la.";
  const adjacent = await tokensAreAdjacent(primary, token);
  if (!adjacent) return "Seu token principal precisa estar adjacente ao baú para abrir e coletar o conteúdo.";
  return "";
}
async function collectItem(itemId: string, amount: number) {
  if (!chest || busy) return;
  busy = true;
  try {
    const latest = await readChest();
    if (latest.locked && role !== "GM") { status("Este baú está trancado. Peça ao Mestre para destrancá-lo."); return; }
    const accessError = await validatePlayerChestAccess();
    if (accessError) { status(accessError); return; }
    const item = latest.items.find(entry => entry.id === itemId);
    if (!item || item.qty < 1) { status("Este item não está mais disponível."); return; }
    const takeQty = Math.max(1, Math.min(item.qty, Math.floor(amount) || 1));
    const ownToken = await findOwnCharacterToken();
    if (!ownToken) { status("Não encontrei sua ficha principal na cena. Coloque seu personagem na mesa antes de coletar."); return; }
    const raw = ownToken.metadata[TOKEN_META_KEY] as CicatrizesCharacter;
    const updated = JSON.parse(JSON.stringify(raw)) as CicatrizesCharacter;
    updated.items = Array.isArray(updated.items) ? updated.items : [];
    const existing = updated.items.find(entry => entry.name.toLocaleLowerCase() === item.name.toLocaleLowerCase() && entry.itemType === (item.itemData?.itemType || "Geral"));
    if (existing) existing.qty = (Number(existing.qty) || 0) + takeQty;
    else {
      const template = item.itemData;
      const newItem: ItemEntry = { ...(template || {}), id: crypto.randomUUID(), name: item.name, itemType: template?.itemType || "Geral", qty: takeQty, weight: template?.weight || "", charges: template?.charges || "", notes: item.notes || template?.notes || "", equipped: false } as ItemEntry;
      updated.items.push(newItem);
    }
    const nextChest: Chest = { ...latest, items: latest.items.map(entry => entry.id === itemId ? { ...entry, qty: entry.qty - takeQty } : entry).filter(entry => entry.qty > 0), updatedAt: Date.now() };
    await OBR.scene.items.updateItems([ownToken.id], selected => {
      for (const token of selected) token.metadata[TOKEN_META_KEY] = updated;
    });
    const verifyPlayer = (await OBR.scene.items.getItems(token => token.id === ownToken.id))[0];
    const verifySheet = verifyPlayer?.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
    if (!verifySheet?.items?.some(entry => entry.name === item.name)) throw new Error("Não foi possível confirmar o item no inventário do personagem.");
    const chestToken = await getChestToken();
    if (!chestToken) throw new Error("Token do baú não encontrado após atualizar o inventário.");
    await OBR.scene.items.updateItems([chestToken.id], selected => {
      for (const token of selected) token.metadata[CHEST_DATA_KEY] = nextChest;
    });
    chest = await readChest();
    if (role === "GM") { editItems = chest.items.map(entry => ({ ...entry })); renderEditor(); }
    status(`Você coletou ${item.name} × ${takeQty}. O item foi adicionado à ficha de ${ownToken.name || "seu personagem"}.`);
    renderContents();
  } catch (error) {
    console.error("[Cicatrizes] Falha ao coletar item do baú:", error);
    status(error instanceof Error ? error.message : "Não foi possível coletar o item.");
  } finally { busy = false; renderContents(); }
}
async function collectCoins(key: CoinKey, amount: number) {
  if (!chest || busy) return;
  const meta = COIN_META.find(entry => entry.key === key);
  if (!meta) return;
  busy = true;
  try {
    const latest = await readChest();
    if (latest.locked && role !== "GM") { status("Este baú está trancado. Peça ao Mestre para destrancá-lo."); return; }
    const accessError = await validatePlayerChestAccess();
    if (accessError) { status(accessError); return; }
    const available = latest.coins[key] || 0;
    if (available < 1) { status("Não há moedas dessa denominação no baú."); return; }
    const take = Math.max(1, Math.min(available, Math.floor(amount) || available));
    const ownToken = await findOwnCharacterToken();
    if (!ownToken) { status("Não encontrei sua ficha principal na cena. Coloque seu personagem na mesa antes de coletar."); return; }
    const raw = ownToken.metadata[TOKEN_META_KEY] as CicatrizesCharacter;
    const updated = JSON.parse(JSON.stringify(raw)) as CicatrizesCharacter;
    const existingCoins = (updated.coins || {}) as Partial<Coins>;
    updated.coins = { ...emptyCoins(), ...existingCoins };
    updated.coins[key] = (Number(updated.coins[key]) || 0) + take;
    const nextChest: Chest = { ...latest, coins: { ...latest.coins, [key]: available - take }, updatedAt: Date.now() };
    await OBR.scene.items.updateItems([ownToken.id], selected => {
      for (const token of selected) token.metadata[TOKEN_META_KEY] = updated;
    });
    const verifyPlayer = (await OBR.scene.items.getItems(token => token.id === ownToken.id))[0];
    const verifySheet = verifyPlayer?.metadata[TOKEN_META_KEY] as CicatrizesCharacter | undefined;
    if ((Number(verifySheet?.coins?.[key]) || 0) < (Number(updated.coins[key]) || 0)) throw new Error("Não foi possível confirmar as moedas no personagem.");
    const chestToken = await getChestToken();
    if (!chestToken) throw new Error("Token do baú não encontrado após atualizar o inventário.");
    await OBR.scene.items.updateItems([chestToken.id], selected => {
      for (const token of selected) token.metadata[CHEST_DATA_KEY] = nextChest;
    });
    chest = await readChest();
    if (role === "GM") {
      editItems = chest.items.map(entry => ({ ...entry }));
      const input = el<HTMLInputElement>(`chest-coin-${key}`);
      if (input) input.value = String(chest.coins[key]);
    }
    status(`Você pegou ${take.toLocaleString("pt-BR")} ${meta.label} ${meta.symbol}. As moedas foram adicionadas à ficha de ${ownToken.name || "seu personagem"}.`);
    renderContents();
  } catch (error) {
    console.error("[Cicatrizes] Falha ao coletar moedas do baú:", error);
    status(error instanceof Error ? error.message : "Não foi possível coletar as moedas.");
  } finally { busy = false; renderContents(); }
}
function addChestItem(entry: { name: string; qty: number; notes: string; catalogItem?: typeof ITEM_CATALOG[number] }) {
  const catalogItem = entry.catalogItem || ITEM_CATALOG.find(candidate => candidate.name.toLocaleLowerCase("pt-BR") === entry.name.toLocaleLowerCase("pt-BR"));
  editItems.push({
    id: crypto.randomUUID(),
    name: catalogItem?.name || entry.name,
    qty: Math.max(1, Math.min(999, Math.floor(entry.qty) || 1)),
    notes: entry.notes || catalogItem?.notes || "",
    catalogId: catalogItem?.id,
    itemData: catalogItem ? itemDataFromCatalog(catalogItem) : undefined
  });
}
function refreshImportTokens(tokens: Array<{ id: string; name: string }>) {
  const select = el<HTMLSelectElement>("import-token");
  if (!select) return;
  select.innerHTML = `<option value="">Selecione um personagem…</option>` + tokens.map(token => `<option value="${esc(token.id)}">${esc(token.name || "Sem nome")}</option>`).join("");
}
async function loadImportTokens() {
  if (role !== "GM") return [];
  try {
    const tokens = (await OBR.scene.items.getItems(item => item.layer === "CHARACTER" && Boolean(item.metadata[TOKEN_META_KEY])))
      .map(item => ({ id: item.id, name: item.name || "Personagem" }));
    refreshImportTokens(tokens);
    return tokens;
  } catch { return []; }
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
      editItems.push({ id: crypto.randomUUID(), name, qty, notes: String(item.notes || "").slice(0, 400), itemData: copy });
    }
    renderEditor();
    status(`${items.length} item(ns) importado(s) do inventário de ${token?.name || "personagem"}. Salvando no token…`);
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
  for (const entry of entries) addChestItem(entry);
  if (input) input.value = "";
  renderEditor();
  status(`${entries.length} item(ns) importado(s) da lista. Salvando no token…`);
  queueSave(0);
}
async function init() {
  if (!OBR.isAvailable) { status("Abra este baú dentro do Owlbear Rodeo."); return; }
  await OBR.onReady(async () => {
    try {
      role = await OBR.player.getRole();
      playerId = await OBR.player.getId();
      playerName = await OBR.player.getName();
      const params = new URLSearchParams(location.search);
      const itemId = params.get("itemId");
      const itemName = params.get("itemName") || "Baú";
      if (!itemId) throw new Error("Objeto do baú não identificado.");
      const tokens = await OBR.scene.items.getItems(item => item.id === itemId && item.layer === "PROP");
      const token = tokens[0];
      if (!token) throw new Error("O token do baú não foi encontrado na cena.");
      const existing = token.metadata[CHEST_DATA_KEY];
      chest = normalizeChest(existing, itemId, itemName);
      if (!existing && params.has("create") && role === "GM") {
        await OBR.scene.items.updateItems([itemId], items => {
          for (const selected of items) {
            selected.metadata[CHEST_META_KEY] = true;
            selected.metadata[CHEST_DATA_KEY] = chest;
          }
        });
      }
      const title = el("chest-title"); if (title) title.textContent = chest.name.toUpperCase();
      const subtitle = el("chest-subtitle"); if (subtitle) subtitle.textContent = chest.description || "Conteúdo armazenado neste token";
      const editor = el("chest-editor");
      if (editor) editor.hidden = role !== "GM";
      const name = el<HTMLInputElement>("chest-name"); if (name) name.value = chest.name;
      const desc = el<HTMLTextAreaElement>("chest-description"); if (desc) desc.value = chest.description;
      const locked = el<HTMLInputElement>("chest-locked"); if (locked) locked.checked = chest.locked;
      for (const meta of COIN_META) {
        const input = el<HTMLInputElement>(`chest-coin-${meta.key}`);
        if (input) input.value = String(chest.coins[meta.key] || 0);
      }
      const catalogSelect = el<HTMLSelectElement>("item-catalog");
      if (catalogSelect) catalogSelect.innerHTML = `<option value="">Item personalizado…</option>` + ITEM_CATALOG.map(entry => `<option value="${esc(entry.id)}">[${esc(entry.itemType)}] ${esc(entry.name)}</option>`).join("");
      editItems = chest.items.map(item => ({ ...item }));
      el<HTMLSelectElement>("chest-sort")?.addEventListener("change", event => {
        const value = (event.target as HTMLSelectElement).value;
        sortMode = value === "name" || value === "qty" ? value : "default";
        renderContents();
      });
      renderEditor();
      renderContents();
      if (role !== "GM") {
        const accessError = await validatePlayerChestAccess(token);
        if (accessError) status(accessError);
      }
      await loadImportTokens();
      el("chest-close")?.addEventListener("click", () => void OBR.modal.close(MODAL_ID));
      el("item-add")?.addEventListener("click", () => {
        if (role !== "GM") return;
        const selectedId = el<HTMLSelectElement>("item-catalog")?.value || "";
        const customName = (el<HTMLInputElement>("item-name")?.value || "").trim();
        const catalogItem = ITEM_CATALOG.find(entry => entry.id === selectedId);
        const nameValue = catalogItem?.name || customName;
        const qty = Math.max(1, Math.min(999, Math.floor(Number(el<HTMLInputElement>("item-qty")?.value || 1))));
        const notesInput = (el<HTMLInputElement>("item-notes")?.value || "").trim();
        if (!nameValue) { status("Informe o nome do item."); return; }
        addChestItem({ name: nameValue, qty, notes: notesInput, catalogItem });
        const input = el<HTMLInputElement>("item-name"); if (input) input.value = "";
        const notes = el<HTMLInputElement>("item-notes"); if (notes) notes.value = "";
        const select = el<HTMLSelectElement>("item-catalog"); if (select) select.value = "";
        renderEditor();
        status("Item adicionado. Salvando no token…");
        queueSave(0);
      });
      el("import-character")?.addEventListener("click", () => void importFromCharacter());
      el("import-list-btn")?.addEventListener("click", importFromList);
      el("chest-save")?.addEventListener("click", () => { pendingSave = false; if (saveTimer !== null) { window.clearTimeout(saveTimer); saveTimer = null; } void saveChest(); });
    } catch (error) {
      console.error("[Cicatrizes] Falha ao abrir baú:", error);
      status(error instanceof Error ? error.message : "Erro ao abrir baú.");
    }
  });
}
void init();
