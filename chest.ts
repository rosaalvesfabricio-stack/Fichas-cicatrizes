import OBR from "@owlbear-rodeo/sdk";
import type { CicatrizesCharacter, ItemEntry } from "./character";
import { ITEM_CATALOG } from "./catalogs";

const EXT_ID = "com.rosaalvesfabricio.cicatrizes";
const CHEST_META_KEY = `${EXT_ID}/chest`;
const CHEST_DATA_KEY = `${EXT_ID}/chest-data`;
const TOKEN_META_KEY = `${EXT_ID}/sheet`;
const EDIT_ACCESS_KEY = `${EXT_ID}/edit-access-player-ids`;
const MODAL_ID = new URLSearchParams(location.search).get("windowId") || `${EXT_ID}/chest-window`;
type ChestItem = { id: string; name: string; qty: number; notes: string; catalogId?: string; itemData?: Partial<ItemEntry> };
type Chest = { itemId: string; name: string; description: string; items: ChestItem[]; updatedAt: number };
let role: "GM" | "PLAYER" = "PLAYER";
let playerId = "";
let playerName = "";
let chest: Chest | null = null;
let editItems: ChestItem[] = [];
let busy = false;
let sortMode: "default" | "name" | "qty" = "default";
const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;
const esc = (value: unknown) => String(value ?? "").replace(/[&<>"]/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" }[c]!));
function status(message: string) { const node = el("chest-status"); if (node) node.textContent = message; }
async function getChestToken() {
  const items = await OBR.scene.items.getItems(item => item.id === chest?.itemId && item.layer === "PROP");
  return items[0] || null;
}
function normalizeChest(raw: unknown, itemId: string, itemName: string): Chest {
  const value = raw && typeof raw === "object" ? raw as Partial<Chest> : {};
  return {
    itemId,
    name: typeof value.name === "string" && value.name.trim() ? value.name : itemName,
    description: typeof value.description === "string" ? value.description : "",
    items: Array.isArray(value.items) ? value.items.filter(item => item && typeof item.id === "string" && typeof item.name === "string" && Number.isFinite(item.qty) && item.qty > 0) : [],
    updatedAt: Number(value.updatedAt) || Date.now()
  };
}
async function readChest(): Promise<Chest> {
  const token = await getChestToken();
  if (!token) throw new Error("O token do baú não está mais na cena.");
  return normalizeChest(token.metadata[CHEST_DATA_KEY], token.id, token.name || chest?.name || "Baú");
}
function renderEditor() {
  const root = el("chest-edit-list");
  if (!root) return;
  root.innerHTML = editItems.map(item => `<div class="item"><div><strong>${esc(item.name)} × ${item.qty}</strong><small>${esc(item.notes)}</small></div><button type="button" data-remove="${esc(item.id)}">Remover</button></div>`).join("") || "<p>Nenhum item cadastrado.</p>";
  root.querySelectorAll<HTMLButtonElement>("[data-remove]").forEach(button => button.addEventListener("click", () => {
    editItems = editItems.filter(item => item.id !== button.dataset.remove);
    renderEditor();
    void saveChest();
  }));
}
function renderContents() {
  const root = el("chest-items");
  if (!root) return;
  const allItems = chest?.items || [];
  const totalUnits = allItems.reduce((sum, item) => sum + item.qty, 0);
  const count = el("chest-count");
  if (count) {
    count.textContent = `${totalUnits} ${totalUnits === 1 ? "item" : "itens"}`;
    count.title = `${allItems.length} entrada(s) no baú · ${totalUnits} unidade(s)`;
  }
  const items = [...allItems];
  if (sortMode === "name") items.sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));
  else if (sortMode === "qty") items.sort((a, b) => b.qty - a.qty || a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));
  root.innerHTML = items.length ? items.map(item => `<div class="item"><div><strong>${esc(item.name)} × ${item.qty}</strong><small>${esc(item.notes || "Sem descrição")}</small></div><button type="button" data-take="${esc(item.id)}" ${busy ? "disabled" : ""}>Coletar</button></div>`).join("") : "<p>Este baú está vazio.</p>";
  root.querySelectorAll<HTMLButtonElement>("[data-take]").forEach(button => button.addEventListener("click", () => void collectItem(button.dataset.take!)));
}
async function saveChest() {
  if (role !== "GM" || !chest || busy) return;
  busy = true;
  try {
    const token = await getChestToken();
    if (!token) throw new Error("Token do baú não encontrado.");
    const latest = normalizeChest(token.metadata[CHEST_DATA_KEY], token.id, token.name || chest.name);
    const next: Chest = {
      ...latest,
      name: (el<HTMLInputElement>("chest-name")?.value || latest.name).trim() || "Baú",
      description: el<HTMLTextAreaElement>("chest-description")?.value ?? latest.description,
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
    if (confirmation.updatedAt !== next.updatedAt || confirmation.items.length !== next.items.length ||
      confirmation.items.some((entry, index) => entry.id !== next.items[index]?.id || entry.qty !== next.items[index]?.qty)) {
      throw new Error("O Owlbear não confirmou a gravação no token do baú.");
    }
    chest = confirmation;
    editItems = confirmation.items.map(item => ({ ...item }));
    const title = el("chest-title"); if (title) title.textContent = next.name.toUpperCase();
    const subtitle = el("chest-subtitle"); if (subtitle) subtitle.textContent = next.description || "Conteúdo armazenado neste token";
    status("Baú salvo diretamente no token.");
    renderContents();
  } catch (error) {
    console.error("[Cicatrizes] Falha ao salvar baú no token:", error);
    status(error instanceof Error ? error.message : "Falha ao salvar o baú no token.");
  } finally { busy = false; }
}
async function collectItem(itemId: string) {
  if (!chest || busy) return;
  busy = true;
  try {
    const latest = await readChest();
    const item = latest.items.find(entry => entry.id === itemId);
    if (!item || item.qty < 1) { status("Este item não está mais disponível."); return; }
    const sceneItems = await OBR.scene.items.getItems();
    const ownToken = sceneItems.find(token => {
      if (token.layer !== "CHARACTER" || !token.metadata[TOKEN_META_KEY]) return false;
      const access = token.metadata[EDIT_ACCESS_KEY];
      const sheet = token.metadata[TOKEN_META_KEY] as CicatrizesCharacter;
      return token.createdUserId === playerId || (Array.isArray(access) && access.includes(playerId)) || sheet.player === playerName;
    });
    if (!ownToken) { status("Não encontrei uma ficha sua na cena. Coloque seu personagem na mesa antes de coletar."); return; }
    const raw = ownToken.metadata[TOKEN_META_KEY] as CicatrizesCharacter;
    const updated = JSON.parse(JSON.stringify(raw)) as CicatrizesCharacter;
    const existing = updated.items.find(entry => entry.name.toLocaleLowerCase() === item.name.toLocaleLowerCase() && entry.itemType === (item.itemData?.itemType || "Geral"));
    if (existing) existing.qty += 1;
    else {
      const template = item.itemData;
      const newItem: ItemEntry = { ...(template || {}), id: crypto.randomUUID(), name: item.name, itemType: template?.itemType || "Geral", qty: 1, weight: template?.weight || "", charges: template?.charges || "", notes: item.notes || template?.notes || "", equipped: false } as ItemEntry;
      updated.items.push(newItem);
    }
    const nextChest: Chest = { ...latest, items: latest.items.map(entry => entry.id === itemId ? { ...entry, qty: entry.qty - 1 } : entry).filter(entry => entry.qty > 0), updatedAt: Date.now() };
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
    editItems = chest.items.map(entry => ({ ...entry }));
    status(`Você coletou ${item.name}. O item foi adicionado à ficha de ${ownToken.name || "seu personagem"}.`);
    renderContents();
  } catch (error) {
    console.error("[Cicatrizes] Falha ao coletar item do baú:", error);
    status(error instanceof Error ? error.message : "Não foi possível coletar o item.");
  } finally { busy = false; }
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
      el("chest-close")?.addEventListener("click", () => void OBR.modal.close(MODAL_ID));
      el("item-add")?.addEventListener("click", () => {
        if (role !== "GM") return;
        const selectedId = el<HTMLSelectElement>("item-catalog")?.value || "";
        const customName = (el<HTMLInputElement>("item-name")?.value || "").trim();
        const catalogItem = ITEM_CATALOG.find(entry => entry.id === selectedId);
        const name = catalogItem?.name || customName;
        const qty = Math.max(1, Math.min(999, Math.floor(Number(el<HTMLInputElement>("item-qty")?.value || 1))));
        const notesInput = (el<HTMLInputElement>("item-notes")?.value || "").trim();
        const notes = notesInput || catalogItem?.notes || "";
        if (!name) { status("Informe o nome do item."); return; }
        const itemData: Partial<ItemEntry> | undefined = catalogItem ? {
          itemType: catalogItem.itemType, weight: catalogItem.weight, charges: catalogItem.charges, notes: catalogItem.notes,
          ...(catalogItem.weaponData ? { damage: catalogItem.weaponData.damage, damageType: catalogItem.weaponData.damageType, range: catalogItem.weaponData.range, weaponAttr: catalogItem.weaponData.attr, traits: catalogItem.weaponData.traits } : {}),
          ...(catalogItem.armorData ? { armorDefBonus: catalogItem.armorData.defBonus, armorRD: catalogItem.armorData.rd, armorInitPenalty: catalogItem.armorData.initPenalty, armorMovePenalty: catalogItem.armorData.movePenalty, armorStealthPenalty: catalogItem.armorData.stealthPenalty } : {}),
          ...(catalogItem.shieldData ? { shieldDefBonus: catalogItem.shieldData.defBonus, shieldBlockReaction: catalogItem.shieldData.blockReaction, shieldFamilyAbility: catalogItem.shieldData.familyAbility, shieldMovePenalty: catalogItem.shieldData.movePenalty } : {})
        } : undefined;
        editItems.push({ id: crypto.randomUUID(), name, qty, notes, catalogId: catalogItem?.id, itemData });
        const input = el<HTMLInputElement>("item-name"); if (input) input.value = "";
        const select = el<HTMLSelectElement>("item-catalog"); if (select) select.value = "";
        renderEditor();
        status("Item adicionado. Salvando no token…");
        void saveChest();
      });
      el("chest-save")?.addEventListener("click", () => void saveChest());
    } catch (error) {
      console.error("[Cicatrizes] Falha ao abrir baú:", error);
      status(error instanceof Error ? error.message : "Erro ao abrir baú.");
    }
  });
}
void init();
