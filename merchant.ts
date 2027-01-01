import OBR, { Item } from "@owlbear-rodeo/sdk";
import { CicatrizesCharacter, ItemEntry, createBlankCharacter } from "./character";
import { ITEM_CATALOG, type ItemKind } from "./catalogs";
import { getWeaponConfiguration } from "./weapon-rules";

const EXT = "com.rosaalvesfabricio.cicatrizes";
const SHEET_KEY = `${EXT}/sheet`;
const EDIT_KEY = `${EXT}/edit-access-player-ids`;
const PRIMARY_KEY = `${EXT}/primary-player-sheets`;
const STOCK_KEY = `${EXT}/merchant-stock`;
const CUSTOM_JOBS_KEY = `${EXT}/merchant-custom-jobs`;
const PORTRAIT_VISIBILITY_KEY = `${EXT}/merchant-show-portrait`;
const COMMERCE_ENABLED_KEY = `${EXT}/merchant-commerce-enabled`;
type Coin = "po"|"pl"|"pp"|"pc";
type Offer = {id:string;kind:"item"|"service";name:string;description:string;price:number;coin:Coin;itemType:string;itemData?:ItemEntry;image?:string};
type ServiceDef = { id: string; name: string; category: string; role: string; price: number; coin: Coin; priceNote: string; time: string; description: string };
type CustomJob = { id: string; name: string; role: string; price: number; coin: Coin; time: string; description: string };

/**
 * Trabalhos e serviços do livro (Tabelas de Referência — Itens e Serviços)
 * somados a sugestões pertinentes de mesa. Todos os campos são editáveis no
 * formulário antes de registrar a oferta.
 */
const SERVICE_CATALOG: ServiceDef[] = [
  // Melhorias estruturais
  { id: "srv_afiar", name: "Afiar", category: "Melhoria estrutural", role: "Ferreiro", price: 5, coin: "po", priceNote: "5 PO por nível", time: "1 hora", description: "Afia lâminas e armas perfurantes. Valor adicional de 5 PO por nível da melhoria." },
  { id: "srv_reforco", name: "Reforço Estrutural", category: "Melhoria estrutural", role: "Ferreiro", price: 15, coin: "po", priceNote: "15 PO por nível", time: "4 horas", description: "Reforça lâminas, perfurantes, maças e martelos. Valor adicional de 15 PO por nível." },
  { id: "srv_adaptar", name: "Adaptar Arma", category: "Melhoria estrutural", role: "Ferreiro ou Artesão", price: 20, coin: "po", priceNote: "20 PO por nível", time: "1 dia", description: "Adapta uma arma compatível. Valor adicional de 20 PO por nível." },
  { id: "srv_contrapeso", name: "Contrapeso", category: "Melhoria estrutural", role: "Ferreiro", price: 10, coin: "po", priceNote: "10 PO por nível", time: "2 horas", description: "Ajusta o contrapeso de maças e martelos. Valor adicional de 10 PO por nível." },
  { id: "srv_tensao", name: "Tensão Extra", category: "Melhoria estrutural", role: "Artesão", price: 10, coin: "po", priceNote: "10 PO por nível", time: "2 horas", description: "Aumenta a tensão de arcos e bestas. Valor adicional de 10 PO por nível." },
  { id: "srv_peso_extra", name: "Peso Extra", category: "Melhoria estrutural", role: "Ferreiro", price: 20, coin: "po", priceNote: "20 PO por nível", time: "4 horas", description: "Reforça escudos com peso extra. Valor adicional de 20 PO por nível." },
  { id: "srv_bastiao", name: "Bastião Temporário", category: "Melhoria estrutural", role: "Ferreiro", price: 25, coin: "po", priceNote: "25 PO por nível", time: "1 dia", description: "Instala um bastião temporário em escudos. Valor adicional de 25 PO por nível." },
  // Criação, reparo e encantamento
  { id: "srv_criar_mundano", name: "Criar item mundano", category: "Criação e reparo", role: "Ofício adequado", price: 0, coin: "po", priceNote: "Valor do item (mão de obra: 1 dia / 5 PO)", time: "1 dia / 5 PO", description: "Cria um item mundano escolhido. O preço base é o valor do item; a mão de obra custa 1 dia e 5 PO, conforme o livro." },
  { id: "srv_criar_exotico", name: "Criar item de material exótico", category: "Criação e reparo", role: "Ofício adequado", price: 0, coin: "po", priceNote: "Valor do item + material (mão de obra: 2 dias / 5 PO)", time: "2 dias / 5 PO", description: "Cria um item com material exótico. Some o valor do material ao valor do item; mão de obra de 2 dias e 5 PO." },
  { id: "srv_reparo_simples", name: "Reparo simples", category: "Criação e reparo", role: "Ferreiro ou Artesão", price: 0, coin: "po", priceNote: "10% do valor do item", time: "1 hora", description: "Remove dano superficial de um item. Custo adicional de 10% do valor do item." },
  { id: "srv_reparo_danificado", name: "Reparo de item danificado", category: "Criação e reparo", role: "Ferreiro ou Artesão", price: 0, coin: "po", priceNote: "25% do valor do item", time: "1 dia / 5 PO", description: "Restaura um item danificado. Custo de 25% do valor do item e 1 dia de trabalho." },
  { id: "srv_restaurar_otima", name: "Restaurar qualidade Ótima", category: "Criação e reparo", role: "Ofício adequado", price: 0, coin: "po", priceNote: "50% do valor do item", time: "1 dia / 5 PO", description: "Recupera a qualidade Ótima de um item pelo conserto. Custo de 50% do valor do item." },
  { id: "srv_veneno", name: "Aplicar veneno em arma", category: "Criação e reparo", role: "Apotecário", price: 2, coin: "pp", priceNote: "2 PP", time: "1 ação", description: "Aplica 1 dose de veneno em arma ou munições. Custo de 2 PP por aplicação." },
  { id: "srv_encanto_unico", name: "Encantar item de uso único", category: "Encantamento", role: "Ofício Arcano", price: 0, coin: "po", priceNote: "Materiais do encanto", time: "Tempo da conjuração", description: "Armazena uma magia em um item para 1 uso. Custo conforme os materiais do encanto." },
  { id: "srv_bateria_arcana", name: "Criar bateria arcana", category: "Encantamento", role: "Ofício Arcano", price: 100, coin: "po", priceNote: "100 PO + 10 PO por faixa de PPD", time: "Tempo da conjuração", description: "Cria 1 carga recarregável. Custo de 100 PO mais 10 PO por faixa de PPD armazenada." },
  { id: "srv_encanto_permanente", name: "Encantar item permanente", category: "Encantamento", role: "Ofício Arcano", price: 0, coin: "po", priceNote: "Materiais nobres e componentes", time: "Tempo da conjuração", description: "Cria um efeito mágico permanente reduzido. Custo conforme materiais nobres e componentes." },
  // Sugestões pertinentes de mesa
  { id: "srv_hospedagem", name: "Hospedagem simples (1 noite)", category: "Trabalho adicional", role: "Estalagem", price: 1, coin: "po", priceNote: "Sugestão: 1 PO", time: "1 noite", description: "Pernoite simples em estalagem. Sugestão de preço; ajuste conforme a mesa." },
  { id: "srv_refeicao", name: "Refeição quente", category: "Trabalho adicional", role: "Estalagem", price: 2, coin: "pp", priceNote: "Sugestão: 2 PP", time: "—", description: "Refeição preparada em estalagem ou taverna. Sugestão de preço; ajuste conforme a mesa." },
  { id: "srv_mensageiro", name: "Mensageiro local (até 1 dia)", category: "Trabalho adicional", role: "Mensageiro", price: 1, coin: "po", priceNote: "Sugestão: 1 PO", time: "1 dia", description: "Entrega uma mensagem ou pequeno pacote nas redondezas. Sugestão de preço; ajuste conforme a mesa." },
  { id: "srv_guia", name: "Guia local (1 dia)", category: "Trabalho adicional", role: "Guia", price: 5, coin: "po", priceNote: "Sugestão: 5 PO", time: "1 dia", description: "Acompanha o grupo por estradas e trilhas conhecidas durante um dia. Sugestão de preço; ajuste conforme a mesa." },
  { id: "srv_escolta", name: "Escolta armada (1 dia)", category: "Trabalho adicional", role: "Escolta", price: 10, coin: "po", priceNote: "Sugestão: 10 PO", time: "1 dia", description: "Escolta o grupo ou uma carga durante um dia de viagem. Sugestão de preço; ajuste conforme a mesa." },
  { id: "srv_traducao", name: "Tradução de documento (1 página)", category: "Trabalho adicional", role: "Escriba", price: 1, coin: "po", priceNote: "Sugestão: 1 PO", time: "1 hora", description: "Traduz ou copia uma página de documento. Sugestão de preço; ajuste conforme a mesa." },
  { id: "srv_avaliacao", name: "Avaliar item ou relíquia", category: "Trabalho adicional", role: "Avaliador", price: 3, coin: "po", priceNote: "Sugestão: 3 PO", time: "10 minutos", description: "Estima valor, procedência e qualidade de um item. Sugestão de preço; ajuste conforme a mesa." },
  { id: "srv_ferradura", name: "Ferrar montaria", category: "Trabalho adicional", role: "Ferreiro", price: 1, coin: "po", priceNote: "Sugestão: 1 PO", time: "1 hora", description: "Coloca ou troca ferraduras de uma montaria. Sugestão de preço; ajuste conforme a mesa." },
  { id: "srv_montaria", name: "Aluguel de montaria (1 dia)", category: "Trabalho adicional", role: "Estalagem", price: 5, coin: "po", priceNote: "Sugestão: 5 PO", time: "1 dia", description: "Aluga uma montaria treinada por um dia. Sugestão de preço; ajuste conforme a mesa." },
  { id: "srv_costura", name: "Conserto de vestuário", category: "Trabalho adicional", role: "Alfaiate", price: 5, coin: "pp", priceNote: "Sugestão: 5 PP", time: "1 hora", description: "Repara rasgos e desgastes em roupas e capas. Sugestão de preço; ajuste conforme a mesa." }
];

let tokenId = "";
let merchant: Item | null = null;
let role = "PLAYER";
let playerId = "";
let editingOfferId: string | null = null;
const COIN_OPTIONS: Array<[Coin, string]> = [
  ["pl", "PL ◆ — Platina"],
  ["po", "PO ● — Ouro"],
  ["pp", "PP ◐ — Prata"],
  ["pc", "PC ○ — Cobre"]
];
function coinOptions(selected: Coin): string {
  return COIN_OPTIONS.map(([value, label]) => `<option value="${value}" ${value === selected ? "selected" : ""}>${label}</option>`).join("");
}
async function compressOfferImage(file: File): Promise<string> {
  if (!/^image\/(png|jpeg|jpg|webp|gif|avif)$/i.test(file.type)) throw new Error("Escolha uma imagem PNG, JPEG, WebP, GIF ou AVIF.");
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    reader.onload = () => resolve(String(reader.result || ""));
    reader.readAsDataURL(file);
  });
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Arquivo de imagem inválido."));
    img.src = dataUrl;
  });
  const maxDim = 720;
  const scale = Math.min(1, maxDim / Math.max(image.width || 1, image.height || 1));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round((image.width || 1) * scale));
  canvas.height = Math.max(1, Math.round((image.height || 1) * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Não foi possível processar a imagem.");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  let result = canvas.toDataURL("image/jpeg", 0.78);
  if (result.length > 350000) result = canvas.toDataURL("image/jpeg", 0.55);
  if (result.length > 500000) throw new Error("Imagem muito grande após compressão. Escolha uma imagem menor.");
  return result;
}
function wireOfferImageControls(
  urlInput: HTMLInputElement | null,
  fileInput: HTMLInputElement | null,
  clearButton: HTMLButtonElement | null,
  previewBox: HTMLElement | null,
  previewImg: HTMLImageElement | null
): void {
  const refreshPreview = () => {
    const safe = safePortrait(urlInput?.value || "");
    if (previewBox) previewBox.hidden = !safe;
    if (previewImg) {
      if (safe) previewImg.src = safe; else previewImg.removeAttribute("src");
    }
  };
  urlInput?.addEventListener("input", refreshPreview);
  urlInput?.addEventListener("change", () => {
    const raw = (urlInput?.value || "").trim();
    if (raw && !safePortrait(raw)) toast("Use uma URL HTTP/HTTPS ou importe uma imagem válida.");
    refreshPreview();
  });
  clearButton?.addEventListener("click", () => {
    if (urlInput) urlInput.value = "";
    if (fileInput) fileInput.value = "";
    refreshPreview();
  });
  fileInput?.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    void compressOfferImage(file).then(dataUrl => {
      if (urlInput) urlInput.value = dataUrl;
      refreshPreview();
      toast("Imagem comprimida e pronta para salvar.");
    }).catch(error => {
      if (fileInput) fileInput.value = "";
      toast(error instanceof Error ? error.message : "Não foi possível processar a imagem.");
    });
  });
  refreshPreview();
}

const app = document.getElementById("merchant-app")!;
const esc = (v:string) => v.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
function toast(message:string){const el=document.getElementById("merchant-status");if(el)el.textContent=message;else window.alert(message);}
function safePortrait(value: unknown): string {
 if(typeof value!=="string"||!value.trim())return "";
 const raw=value.trim();
 if(/^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,/i.test(raw))return raw;
 try{const url=new URL(raw);return url.protocol==="https:"||url.protocol==="http:"?url.toString():"";}catch{return "";}
}
function formatPrice(value:number,coin:Coin):string{return `${Number(value).toLocaleString("pt-BR")} ${coin.toUpperCase()}`;}
function parseCatalogPrice(raw:string): { price:number; coin:Coin } | null {
 const match = String(raw || "").match(/(\d[\d.,]*)\s*(PL|PO|PP|PC)\b/i);
 if (!match) return null;
 const digits = match[1].replace(/\./g, "").replace(",", ".");
 const price = Math.round(Number(digits));
 if (!Number.isFinite(price) || price < 0) return null;
 return { price, coin: match[2].toLowerCase() as Coin };
}
function getCustomJobs(): CustomJob[] {
 const raw = merchant?.metadata[CUSTOM_JOBS_KEY];
 if (!Array.isArray(raw)) return [];
 return raw.flatMap(entry => {
  if (!entry || typeof entry !== "object") return [];
  const value = entry as Partial<CustomJob>;
  if (typeof value.id !== "string" || typeof value.name !== "string" || !value.name.trim()) return [];
  const price = Math.max(0, Math.round(Number(value.price) || 0));
  const coin: Coin = ["po","pl","pp","pc"].includes(String(value.coin)) ? value.coin as Coin : "po";
  return [{ id: value.id, name: value.name.trim().slice(0, 100), role: String(value.role || "Personalizado").slice(0, 60), price, coin, time: String(value.time || "").slice(0, 60), description: String(value.description || "").slice(0, 500) }];
 });
}
function renderServiceOptions(customJobs: CustomJob[]): string {
 const book = SERVICE_CATALOG.filter(entry => entry.category !== "Trabalho adicional");
 const extra = SERVICE_CATALOG.filter(entry => entry.category === "Trabalho adicional");
 const group = (label: string, list: ServiceDef[]) => list.length
  ? `<optgroup label="${esc(label)}">${list.map(entry => `<option value="${esc(entry.id)}">${esc(entry.name)} — ${esc(entry.priceNote)} · ${esc(entry.time)}</option>`).join("")}</optgroup>`
  : "";
 return `<option value="">Selecione um trabalho…</option>` +
  group("Serviços de Ofício (livro)", book) +
  group("Trabalhos adicionais (sugestões)", extra) +
  (customJobs.length ? `<optgroup label="Trabalhos personalizados">${customJobs.map(entry => `<option value="custom:${esc(entry.id)}">${esc(entry.name)} — ${esc(formatPrice(entry.price, entry.coin))}</option>`).join("")}</optgroup>` : "");
}
function findService(id: string, customJobs: CustomJob[]): ServiceDef | CustomJob | undefined {
 if (id.startsWith("custom:")) return customJobs.find(entry => `custom:${entry.id}` === id);
 return SERVICE_CATALOG.find(entry => entry.id === id);
}
function render(){
 if(!merchant){app.innerHTML='<section class="merchant-error"><span class="merchant-error-mark">✕</span><h1>MERCADOR INDISPONÍVEL</h1><p>Não foi possível encontrar este comerciante na cena.</p></section>';return;}
 const offers=(merchant.metadata[STOCK_KEY] as Offer[]||[]);
 const sheet=merchant.metadata[SHEET_KEY] as CicatrizesCharacter|undefined;
 const portrait=safePortrait(sheet?.notes?.portraitImage);
 const showPortrait=merchant.metadata[PORTRAIT_VISIBILITY_KEY]===true;
 const commerceEnabled=merchant.metadata[COMMERCE_ENABLED_KEY]!==false;
 const displayPortrait=portrait&&showPortrait;
 const items=offers.filter(o=>o.kind==="item"),services=offers.filter(o=>o.kind==="service");
 const customJobs=getCustomJobs();
 const portraitMarkup=displayPortrait?`<div class="merchant-portrait"><img src="${esc(portrait)}" alt="Retrato de ${esc(merchant.name||"Mercador")}" /><span class="merchant-portrait-frame"></span></div>`:'<div class="merchant-portrait merchant-portrait-placeholder"><span>✦</span><small>CASA DE COMÉRCIO</small></div>';
 const offerImage=(o:Offer)=>safePortrait(o.image);
 const offerEditPanel=(o:Offer)=>{
  const image=offerImage(o);
  return `<div class="merchant-offer-edit" data-offer-edit-form="${esc(o.id)}">
   <div class="merchant-offer-edit-head"><strong>Editar oferta</strong><small>${esc(o.name)}</small></div>
   <div class="merchant-form-grid merchant-offer-edit-grid">
    <label class="merchant-field"><span>CATEGORIA</span><select data-edit-field="kind"><option value="item" ${o.kind==="item"?"selected":""}>Mercadoria</option><option value="service" ${o.kind==="service"?"selected":""}>Serviço / trabalho</option></select></label>
    <label class="merchant-field"><span>TIPO / CATEGORIA</span><input data-edit-field="itemType" maxlength="60" value="${esc(o.itemType||"Geral")}"/></label>
    <label class="merchant-field merchant-field-wide"><span>NOME DA OFERTA</span><input data-edit-field="name" maxlength="100" value="${esc(o.name)}"/></label>
    <label class="merchant-field merchant-field-wide"><span>DESCRIÇÃO</span><textarea data-edit-field="description" maxlength="500" rows="2">${esc(o.description||"")}</textarea></label>
    <label class="merchant-field"><span>PREÇO</span><input data-edit-field="price" type="number" min="0" step="1" value="${Math.max(0,Math.round(Number(o.price)||0))}"/></label>
    <label class="merchant-field"><span>MOEDA</span><select data-edit-field="coin">${coinOptions(o.coin)}</select></label>
    <label class="merchant-field merchant-field-wide"><span>IMAGEM DA OFERTA (URL OU ARQUIVO ENVIADO)</span><input data-edit-field="image" type="text" inputmode="url" value="${esc(image)}" placeholder="https://…"/></label>
    <label class="merchant-field merchant-field-wide"><span>OU ENVIE UMA IMAGEM (COMPRIMIDA AUTOMATICAMENTE)</span><input data-offer-file type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif"/></label>
   </div>
   <div class="merchant-offer-edit-image" data-offer-preview ${image?"":"hidden"}><img data-offer-preview-img ${image?`src="${esc(image)}"`:""} alt="Prévia da imagem da oferta"/><button type="button" class="btn btn-dark" data-offer-clear>Remover imagem</button></div>
   <div class="merchant-offer-edit-actions"><button type="button" class="btn btn-dark" data-cancel-offer="${esc(o.id)}">Cancelar</button><button type="button" class="btn btn-amber" data-save-offer="${esc(o.id)}">Salvar alterações</button></div>
  </div>`;
 };
 const offerCard=(o:Offer)=>{
  const image=offerImage(o);
  const isEditing=role==="GM"&&editingOfferId===o.id;
  const thumb=image?`<div class="merchant-offer-thumb"><img src="${esc(image)}" alt="Imagem de ${esc(o.name)}" loading="lazy"/></div>`:"";
  return `<article class="merchant-offer-card ${o.kind==="service"?"is-service":"is-item"}${isEditing?" is-editing":""}"><div class="merchant-offer-main"><div class="merchant-offer-symbol">${o.kind==="service"?"⚒":"◇"}</div><div class="merchant-offer-copy"><span class="merchant-offer-type">${o.kind==="service"?"SERVIÇO":"MERCADORIA"} · ${esc(o.itemType||"Geral")}</span><h3>${esc(o.name)}</h3><p>${esc(o.description|| (o.kind==="item"?"Item disponível para aquisição.":"Serviço disponível mediante pagamento."))}</p><div class="merchant-offer-foot"><strong class="merchant-price">${formatPrice(o.price,o.coin)}</strong>${role==="GM"?`<div class="merchant-offer-gm-actions"><button type="button" class="merchant-edit" data-edit="${esc(o.id)}" title="Editar oferta" aria-label="Editar ${esc(o.name)}" aria-expanded="${isEditing?"true":"false"}">✎</button><button type="button" class="merchant-remove" data-remove="${esc(o.id)}" title="Remover oferta" aria-label="Remover ${esc(o.name)}">×</button></div>`:`<button class="btn btn-amber merchant-buy" data-buy="${esc(o.id)}" ${commerceEnabled?"":"disabled"}>${commerceEnabled?"Adquirir":"Comércio suspenso"} <span>↗</span></button>`}</div></div>${thumb}</div>${isEditing?offerEditPanel(o):""}</article>`;
 };
 app.innerHTML=`<div class="merchant-frame">
  <header class="merchant-topline"><div class="merchant-brand"><span class="merchant-brand-seal">C</span><div><span class="merchant-eyebrow">CICATRIZES · MERCADO & OFÍCIOS</span><strong>REGISTRO COMERCIAL</strong></div></div><div class="merchant-top-actions"><span class="merchant-status"><i class="${commerceEnabled?"":"is-closed"}"></i>${role==="GM"?"GESTÃO DO ESTABELECIMENTO":(commerceEnabled?"ESTABELECIMENTO ABERTO":"COMÉRCIO SUSPENSO")}</span><button id="close" class="merchant-close" type="button">Fechar <b>×</b></button></div></header>
  <section class="merchant-hero">
   ${portraitMarkup}
   <div class="merchant-intro"><span class="merchant-kicker">✦ NEGÓCIOS, SERVIÇOS E PROVISÕES ✦</span><h1>${esc(merchant.name||"Mercador")}</h1><p>${esc(sheet?.notes?.concept?.trim()||"Um estabelecimento à disposição de quem sabe o valor de uma boa negociação.")}</p><div class="merchant-hero-rule"><span></span><small>CATÁLOGO DE OFERTAS</small><span></span></div></div>
   <div class="merchant-summary"><div><strong>${offers.length}</strong><span>OFERTAS</span></div><div><strong>${items.length}</strong><span>ITENS</span></div><div><strong>${services.length}</strong><span>SERVIÇOS</span></div></div>
  </section>
  ${role==="GM"?`<section class="merchant-admin-strip"><div><strong>PAINEL DO COMERCIANTE</strong><small>Gerencie o catálogo, a apresentação e o funcionamento do estabelecimento.</small></div><div class="merchant-admin-controls"><label class="merchant-portrait-toggle"><input id="merchant-commerce-enabled" type="checkbox" ${commerceEnabled?"checked":""}/><span class="merchant-toggle-track"></span><span>Comércio aberto aos jogadores</span></label><label class="merchant-portrait-toggle"><input id="merchant-show-portrait" type="checkbox" ${showPortrait?"checked":""}/><span class="merchant-toggle-track"></span><span>Exibir retrato da biografia aos jogadores</span></label></div></section>`:""}
  <section class="merchant-catalog">
   <div class="merchant-section-heading"><div><span class="merchant-kicker">DISPONÍVEL NESTA CASA</span><h2>Catálogo</h2></div><span class="merchant-count">${offers.length} REGISTRO(S)</span></div>
   ${offers.length?`<div class="merchant-offer-grid">${offers.map(offerCard).join("")}</div>`:'<div class="merchant-empty"><span>◇</span><h3>O balcão ainda está vazio</h3><p>Não há mercadorias ou serviços cadastrados neste estabelecimento.</p></div>'}
  </section>
  ${role==="GM"?`<section class="merchant-editor"><div class="merchant-section-heading"><div><span class="merchant-kicker">IDENTIDADE DO ESTABELECIMENTO</span><h2>Editar apresentação</h2></div><span class="merchant-editor-stamp">ACESSO DO MESTRE</span></div><div class="merchant-form-grid merchant-profile-grid"><label class="merchant-field merchant-field-wide"><span>NOME DO ESTABELECIMENTO</span><input id="merchant-edit-name" maxlength="100" value="${esc(merchant.name||"")}"/></label><label class="merchant-field merchant-field-wide"><span>BIOGRAFIA / DESCRIÇÃO</span><textarea id="merchant-edit-bio" maxlength="1200" rows="3">${esc(sheet?.notes?.concept||"")}</textarea></label><label class="merchant-field merchant-field-wide"><span>LINK DO RETRATO (OPCIONAL)</span><input id="merchant-edit-portrait" type="text" inputmode="url" value="${esc(portrait)}" placeholder="https://…"/></label></div><div class="merchant-editor-actions"><p>O nome, a biografia e o retrato são salvos nos dados do token do estabelecimento.</p><button id="save-profile" class="btn btn-amber">Salvar apresentação</button></div></section><section class="merchant-editor"><div class="merchant-section-heading"><div><span class="merchant-kicker">GESTÃO DO ESTOQUE</span><h2>Registrar nova oferta</h2></div><span class="merchant-editor-stamp">ACESSO DO MESTRE</span></div><div class="merchant-form-grid"><label class="merchant-field"><span>CATEGORIA</span><select id="kind"><option value="item">Mercadoria</option><option value="service">Serviço / trabalho</option></select></label><label class="merchant-field merchant-field-wide" id="item-catalog-field"><span>ITEM DO CATÁLOGO CICATRIZES (OPCIONAL)</span><select id="catalog-item"><option value="">Item personalizado (preencher abaixo)…</option>${ITEM_CATALOG.map(item=>'<option value="'+esc(item.id)+'">'+esc(item.name)+' — '+esc(item.itemType)+' · '+esc(item.price)+'</option>').join("")}</select></label><label class="merchant-field merchant-field-wide" id="service-catalog-field" hidden><span>TRABALHO / SERVIÇO</span><select id="catalog-service">${renderServiceOptions(customJobs)}</select></label><label class="merchant-field"><span>NOME DA OFERTA</span><input id="name" maxlength="100" placeholder="Ex.: Lâmina de campanha"/></label><label class="merchant-field"><span>TIPO / CATEGORIA DA OFERTA</span><input id="item-type" maxlength="60" placeholder="Ex.: Arma, Poção, Serviço…"/></label><label class="merchant-field"><span>DESCRIÇÃO</span><input id="description" maxlength="240" placeholder="Detalhes, condições ou qualidade…"/></label><label class="merchant-field"><span>PREÇO</span><input id="price" type="number" min="0" step="1" value="1"/></label><label class="merchant-field"><span>MOEDA</span><select id="coin"><option value="pl">PL ◆ — Platina</option><option value="po" selected>PO ● — Ouro</option><option value="pp">PP ◐ — Prata</option><option value="pc">PC ○ — Cobre</option></select></label><label class="merchant-field merchant-field-wide"><span>IMAGEM DA OFERTA (OPCIONAL — URL OU ARQUIVO ENVIADO)</span><input id="offer-image" type="text" inputmode="url" placeholder="https://…"/></label><label class="merchant-field merchant-field-wide"><span>OU ENVIE UMA IMAGEM (COMPRIMIDA AUTOMATICAMENTE)</span><input id="offer-image-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif"/></label></div><div class="merchant-offer-edit-image" id="offer-image-preview" hidden><img id="offer-image-preview-img" alt="Prévia da imagem da nova oferta"/><button id="offer-image-clear" type="button" class="btn btn-dark">Remover imagem</button></div><div class="merchant-editor-actions"><div><p id="service-hint" hidden>Escolha um trabalho do livro ou uma sugestão para preencher nome, preço, moeda e descrição automaticamente. Tudo permanece editável — ou preencha os campos manualmente para criar uma oferta nova.</p><div id="custom-job-actions" hidden><button id="save-custom-job" class="btn btn-dark" type="button">＋ Salvar trabalho atual na lista</button> <button id="remove-custom-job" class="btn btn-dark" type="button">Remover trabalho personalizado</button></div></div><button id="add" class="btn btn-amber">＋ Registrar oferta</button></div></section>`:""}
  <footer class="merchant-footer"><span>CICATRIZES · REGISTRO DE COMÉRCIO</span><span>QUE TODA TROCA TENHA SEU PREÇO.</span></footer>
  <p id="merchant-status" class="merchant-status-message" role="status" aria-live="polite"></p>
 </div>`;
 document.getElementById("close")?.addEventListener("click",()=>{const windowId=new URLSearchParams(location.search).get("windowId");if(windowId)void OBR.modal.close(windowId);});
 document.getElementById("add")?.addEventListener("click",()=>void addOffer());
 document.getElementById("save-profile")?.addEventListener("click",()=>void saveProfile());
 document.getElementById("merchant-commerce-enabled")?.addEventListener("change",event=>{const enabled=(event.currentTarget as HTMLInputElement).checked;void OBR.scene.items.updateItems([tokenId],items=>{for(const item of items)item.metadata[COMMERCE_ENABLED_KEY]=enabled;}).then(async()=>{merchant=(await OBR.scene.items.getItems(i=>i.id===tokenId))[0]||null;render();}).catch(()=>toast("Não foi possível alterar o funcionamento do comércio."));});
 const kindSelect = document.getElementById("kind") as HTMLSelectElement | null;
 const syncKindFields = () => {
  const isService = kindSelect?.value === "service";
  const itemField = document.getElementById("item-catalog-field");
  const serviceField = document.getElementById("service-catalog-field");
  const hint = document.getElementById("service-hint");
  const customActions = document.getElementById("custom-job-actions");
  if (itemField) itemField.hidden = isService;
  if (serviceField) serviceField.hidden = !isService;
  if (hint) hint.hidden = !isService;
  if (customActions) customActions.hidden = !isService;
 };
 kindSelect?.addEventListener("change", () => {
  syncKindFields();
  if (kindSelect.value === "service") {
   const defaultCoin = document.getElementById("coin") as HTMLSelectElement | null;
   if (defaultCoin) defaultCoin.value = "po";
  }
 });
 syncKindFields();
 document.getElementById("catalog-item")?.addEventListener("change",event=>{
  const select=event.currentTarget as HTMLSelectElement;
  const selected=ITEM_CATALOG.find(item=>item.id===select.value);
  if(!selected)return;
  const nameInput=document.getElementById("name") as HTMLInputElement|null;
  const priceInput=document.getElementById("price") as HTMLInputElement|null;
  const coinSelect=document.getElementById("coin") as HTMLSelectElement|null;
  const descInput=document.getElementById("description") as HTMLInputElement|null;
  const typeInput=document.getElementById("item-type") as HTMLInputElement|null;
  if(nameInput)nameInput.value=selected.name;
  if(typeInput)typeInput.value=selected.itemType||"Geral";
  const parsed=parseCatalogPrice(selected.price);
  if(parsed){
   if(priceInput)priceInput.value=String(parsed.price);
   if(coinSelect)coinSelect.value=parsed.coin;
  }
  if(descInput && !descInput.value.trim()){
   descInput.value=(selected.notes || selected.subcategory || selected.itemType || "").slice(0,240);
  }
 });
 const applySelectedService = () => {
  const select = document.getElementById("catalog-service") as HTMLSelectElement | null;
  if (!select || !select.value) return;
  const service = findService(select.value, getCustomJobs());
  if (!service) return;
  const nameInput = document.getElementById("name") as HTMLInputElement | null;
  const priceInput = document.getElementById("price") as HTMLInputElement | null;
  const coinSelect = document.getElementById("coin") as HTMLSelectElement | null;
  const descInput = document.getElementById("description") as HTMLInputElement | null;
  const typeInput = document.getElementById("item-type") as HTMLInputElement | null;
  if (nameInput) nameInput.value = service.name;
  if (typeInput) {
   const category = (service as { category?: string }).category;
   typeInput.value = category || service.role || "Serviço";
  }
  if (priceInput) priceInput.value = String(service.price);
  if (coinSelect) coinSelect.value = service.coin;
  if (descInput) {
   const detail = service.description || `${service.role}${service.time ? ` • ${service.time}` : ""}`;
   descInput.value = detail.slice(0, 240);
  }
 };
 document.getElementById("catalog-service")?.addEventListener("change", applySelectedService);
 document.getElementById("save-custom-job")?.addEventListener("click", () => void saveCustomJob());
 document.getElementById("remove-custom-job")?.addEventListener("click", () => void removeCustomJob());
 document.getElementById("merchant-show-portrait")?.addEventListener("change",event=>{const checked=(event.currentTarget as HTMLInputElement).checked;void OBR.scene.items.updateItems([tokenId],items=>{for(const item of items)item.metadata[PORTRAIT_VISIBILITY_KEY]=checked;}).then(async()=>{merchant=(await OBR.scene.items.getItems(i=>i.id===tokenId))[0]||null;render();}).catch(()=>toast("Não foi possível salvar a exibição do retrato."));});
 document.querySelectorAll<HTMLElement>("[data-remove]").forEach(b=>b.addEventListener("click",()=>void removeOffer(b.dataset.remove!)));
 document.querySelectorAll<HTMLElement>("[data-buy]").forEach(b=>b.addEventListener("click",()=>void buy(b.dataset.buy!)));
 // Imagem da nova oferta (opcional)
 wireOfferImageControls(
  document.getElementById("offer-image") as HTMLInputElement|null,
  document.getElementById("offer-image-file") as HTMLInputElement|null,
  document.getElementById("offer-image-clear") as HTMLButtonElement|null,
  document.getElementById("offer-image-preview"),
  document.getElementById("offer-image-preview-img") as HTMLImageElement|null
 );
 // Edição inline de ofertas existentes (somente Mestre)
 if (role === "GM") {
  document.querySelectorAll<HTMLElement>("[data-edit]").forEach(b => b.addEventListener("click", () => {
   const id = b.dataset.edit || "";
   editingOfferId = editingOfferId === id ? null : id;
   render();
   if (editingOfferId === id) {
    const form = app.querySelector<HTMLElement>(`[data-offer-edit-form="${CSS.escape(id)}"]`);
    form?.scrollIntoView({ block: "nearest", behavior: "smooth" });
   }
  }));
  document.querySelectorAll<HTMLElement>("[data-cancel-offer]").forEach(b => b.addEventListener("click", () => {
   editingOfferId = null;
   render();
  }));
  document.querySelectorAll<HTMLElement>("[data-save-offer]").forEach(b => b.addEventListener("click", () => void saveOfferEdit(b.dataset.saveOffer || "")));
  document.querySelectorAll<HTMLElement>("[data-offer-edit-form]").forEach(form => {
   const card = form.closest(".merchant-offer-card") || app;
   const scope = card.querySelector<HTMLElement>(`[data-offer-edit-form="${CSS.escape(form.dataset.offerEditForm || "")}"]`) || form;
   wireOfferImageControls(
    scope.querySelector<HTMLInputElement>('[data-edit-field="image"]'),
    scope.querySelector<HTMLInputElement>("[data-offer-file]"),
    scope.querySelector<HTMLButtonElement>("[data-offer-clear]"),
    scope.querySelector<HTMLElement>("[data-offer-preview]"),
    scope.querySelector<HTMLImageElement>("[data-offer-preview-img]")
   );
  });
 }
}
async function saveProfile(){
 if(role!=="GM"||!merchant)return;
 const name=(document.getElementById("merchant-edit-name") as HTMLInputElement|null)?.value.trim()||"";
 const concept=(document.getElementById("merchant-edit-bio") as HTMLTextAreaElement|null)?.value.trim()||"";
 const portraitValue=(document.getElementById("merchant-edit-portrait") as HTMLInputElement|null)?.value.trim()||"";
 const portrait=safePortrait(portraitValue);
 if(!name){toast("Informe o nome do estabelecimento.");return;}
 if(portraitValue&&!portrait){toast("O retrato precisa ser uma URL HTTP ou HTTPS válida.");return;}
 try{
  await OBR.scene.items.updateItems([tokenId],items=>{for(const item of items){item.name=name;const current=(item.metadata[SHEET_KEY] as CicatrizesCharacter|undefined)||createBlankCharacter();const updated=Object.assign(createBlankCharacter(),current) as CicatrizesCharacter;updated.notes={...updated.notes,concept,portraitImage:portrait};item.metadata[SHEET_KEY]=updated;}});
  merchant=(await OBR.scene.items.getItems(i=>i.id===tokenId))[0]||null;render();toast("Apresentação do estabelecimento salva.");
 }catch{toast("Não foi possível salvar a apresentação.");}
}
async function saveCustomJob(){
 if(role!=="GM"||!merchant)return;
 const name=(document.getElementById("name") as HTMLInputElement|null)?.value.trim()||"";
 const price=Math.max(0, Math.round(Number((document.getElementById("price") as HTMLInputElement|null)?.value)||0));
 if(!name){toast("Preencha o nome do trabalho antes de salvá-lo na lista.");return;}
 const coin=((document.getElementById("coin") as HTMLSelectElement|null)?.value||"po") as Coin;
 const description=(document.getElementById("description") as HTMLInputElement|null)?.value.trim()||"Trabalho personalizado definido pelo Mestre.";
 const customJobs=getCustomJobs();
 const existing=customJobs.find(entry=>entry.name.toLocaleLowerCase("pt-BR")===name.toLocaleLowerCase("pt-BR"));
 const job:CustomJob={id:existing?.id||"job_"+Date.now(),name:name.slice(0,100),role:"Personalizado",price,coin,time:"",description:description.slice(0,500)};
 const next=[...customJobs.filter(entry=>entry.id!==job.id),job];
 try{
  await OBR.scene.items.updateItems([tokenId],items=>{for(const item of items)item.metadata[CUSTOM_JOBS_KEY]=next;});
  merchant=(await OBR.scene.items.getItems(i=>i.id===tokenId))[0]||null;
  render();
  // Mantém o formulário no contexto de serviço e já seleciona o trabalho salvo.
  const kindAfter=document.getElementById("kind") as HTMLSelectElement|null;
  if(kindAfter){kindAfter.value="service";kindAfter.dispatchEvent(new Event("change",{bubbles:true}));}
  const serviceAfter=document.getElementById("catalog-service") as HTMLSelectElement|null;
  if(serviceAfter){serviceAfter.value=`custom:${job.id}`;serviceAfter.dispatchEvent(new Event("change",{bubbles:true}));}
  toast(existing?"Trabalho personalizado atualizado na lista.":"Trabalho adicionado à lista de serviços.");
 }catch{toast("Não foi possível salvar o trabalho personalizado.");}
}
async function removeCustomJob(){
 if(role!=="GM"||!merchant)return;
 const select=document.getElementById("catalog-service") as HTMLSelectElement|null;
 const value=select?.value||"";
 if(!value.startsWith("custom:")){toast("Selecione um trabalho personalizado para remover.");return;}
 const id=value.slice("custom:".length);
 const next=getCustomJobs().filter(entry=>entry.id!==id);
 try{
  await OBR.scene.items.updateItems([tokenId],items=>{for(const item of items)item.metadata[CUSTOM_JOBS_KEY]=next;});
  merchant=(await OBR.scene.items.getItems(i=>i.id===tokenId))[0]||null;
  render();
  const kindAfter=document.getElementById("kind") as HTMLSelectElement|null;
  if(kindAfter){kindAfter.value="service";kindAfter.dispatchEvent(new Event("change",{bubbles:true}));}
  toast("Trabalho personalizado removido da lista.");
 }catch{toast("Não foi possível remover o trabalho personalizado.");}
}
async function saveStock(stock:Offer[]){await OBR.scene.items.updateItems([tokenId],items=>{for(const item of items)item.metadata[STOCK_KEY]=stock;});merchant=(await OBR.scene.items.getItems(i=>i.id===tokenId))[0]||null;render();}
async function addOffer(){
 if(role!=="GM"||!merchant)return;
 const typedName=(document.getElementById("name") as HTMLInputElement|null)?.value.trim()||"";
 const typedDescription=(document.getElementById("description") as HTMLInputElement|null)?.value.trim()||"";
 const typedType=(document.getElementById("item-type") as HTMLInputElement|null)?.value.trim()||"";
 const price=Number((document.getElementById("price") as HTMLInputElement|null)?.value);
 const kind=(document.getElementById("kind") as HTMLSelectElement).value as Offer["kind"];
 const selected=ITEM_CATALOG.find(item=>item.id===(document.getElementById("catalog-item") as HTMLSelectElement|null)?.value);
 const serviceId=(document.getElementById("catalog-service") as HTMLSelectElement|null)?.value||"";
 const service=kind==="service"&&serviceId?findService(serviceId,getCustomJobs()):undefined;
 const name=typedName||(kind==="item"?selected?.name||"":service?.name||"");
 if(!name){toast("Informe o nome da nova oferta (ou escolha um item/serviço do catálogo).");return;}
 if(!Number.isSafeInteger(price)||price<0){toast("Informe um preço inteiro não negativo.");return;}
 let itemData:ItemEntry|undefined;
 let serviceType=typedType||"Geral";
 if(kind==="item"){
  const typedKind=typedType as ItemKind;
  const itemType:ItemKind=typedKind==="Arma"||typedKind==="Armadura"||typedKind==="Escudo"||typedKind==="Geral"
   ? typedKind
   : (selected?.itemType||"Geral");
  const description=typedDescription||selected?.notes||"";
  const entry:ItemEntry={id:"merchant-item-"+Date.now(),name,itemType,qty:1,weight:selected?.weight||"",charges:selected?.charges||"",notes:description,equipped:false};
  if(selected?.weaponData){
   const config=getWeaponConfiguration(selected.id,selected.name);
   Object.assign(entry,{damage:selected.weaponData.damage,damageType:selected.weaponData.damageType,range:selected.weaponData.range,weaponAttr:selected.weaponData.attr,traits:[...selected.weaponData.traits],weaponConfigId:selected.id,weaponFamilyAbility:config?.familyAbility||"",weaponAbility1:"",weaponAbility2:""});
  }
  if(selected?.armorData)Object.assign(entry,{armorDefBonus:selected.armorData.defBonus,armorRD:selected.armorData.rd,armorInitPenalty:selected.armorData.initPenalty,armorMovePenalty:selected.armorData.movePenalty,armorStealthPenalty:selected.armorData.stealthPenalty});
  if(selected?.shieldData)Object.assign(entry,{shieldDefBonus:selected.shieldData.defBonus,shieldBlockReaction:selected.shieldData.blockReaction,shieldFamilyAbility:selected.shieldData.familyAbility,shieldMovePenalty:selected.shieldData.movePenalty});
  itemData=entry;
 } else {
  const category=(service as { category?: string }|undefined)?.category;
  if(category)serviceType=category;
 }
 const imageRaw=(document.getElementById("offer-image") as HTMLInputElement|null)?.value.trim()||"";
 const image=safePortrait(imageRaw);
 if(imageRaw&&!image){toast("A imagem precisa ser uma URL HTTP/HTTPS ou um arquivo de imagem válido.");return;}
 const stock=(merchant.metadata[STOCK_KEY] as Offer[]||[]).slice();
 const description=typedDescription||service?.description||selected?.notes||"";
 const offerType=(typedType||itemData?.itemType||serviceType||"Geral").slice(0,60);
  stock.push({id:"offer_"+Date.now()+"_"+Math.random().toString(36).slice(2,6),kind,name,description:description.slice(0,500),price,coin:(document.getElementById("coin") as HTMLSelectElement).value as Coin,itemType:offerType,itemData,image:image||undefined});
 try{
  await saveStock(stock);
  toast(`Oferta "${name}" registrada no catálogo.`);
 }catch(error){toast(error instanceof Error?error.message:"Não foi possível registrar a oferta.");}
}
async function saveOfferEdit(id:string){
 if(role!=="GM"||!merchant||!id)return;
 const form=app.querySelector<HTMLElement>(`[data-offer-edit-form="${CSS.escape(id)}"]`);
 if(!form){toast("Não foi possível localizar o formulário de edição.");return;}
 const field=(name:string)=>form.querySelector<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>(`[data-edit-field="${name}"]`);
 const name=(field("name")?.value||"").trim();
 const price=Number(field("price")?.value);
 if(!name||!Number.isSafeInteger(price)||price<0){toast("Informe nome e preço inteiro não negativo.");return;}
 const imageRaw=(field("image")?.value||"").trim();
 const image=safePortrait(imageRaw);
 if(imageRaw&&!image){toast("A imagem precisa ser uma URL HTTP/HTTPS ou um arquivo de imagem válido.");return;}
 const stock=(merchant.metadata[STOCK_KEY] as Offer[]||[]).slice();
 const index=stock.findIndex(o=>o.id===id);
 if(index<0){toast("Esta oferta não existe mais no catálogo.");return;}
 const current=stock[index];
 const kind=field("kind")?.value==="service"?"service":"item";
 const itemType=(field("itemType")?.value||"").trim().slice(0,60)||current.itemType||"Geral";
 const coinRaw=field("coin")?.value||"po";
 const coin:Coin=(["pl","po","pp","pc"].includes(coinRaw)?coinRaw:"po") as Coin;
 const updated:Offer={...current,kind,name:name.slice(0,100),description:(field("description")?.value||"").trim().slice(0,500),price,coin,itemType,image:image||undefined};
 if(kind!=="item"){ delete updated.itemData; }
 stock[index]=updated;
 editingOfferId=null;
 try{
  await saveStock(stock);
  toast(`Oferta "${updated.name}" atualizada.`);
 }catch{toast("Não foi possível salvar a oferta editada.");}
}
async function removeOffer(id:string){if(role!=="GM")return;await saveStock((merchant?.metadata[STOCK_KEY] as Offer[]||[]).filter(o=>o.id!==id));}
async function buy(id:string){
 try{
  if(merchant?.metadata[COMMERCE_ENABLED_KEY]===false)throw new Error("Este estabelecimento está com o comércio suspenso.");
  const offer=(merchant?.metadata[STOCK_KEY] as Offer[]||[]).find(o=>o.id===id);if(!offer)throw new Error("Oferta indisponível.");
  const room=await OBR.room.getMetadata();
  const mapping=(room[PRIMARY_KEY]||{}) as Record<string,string>;
  const playerName=await OBR.player.getName();
  const normalized=(value:string)=>value.trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase();
  let primaryId=String(mapping[playerId]||mapping[playerId.toLowerCase()]||"").trim();
  let target:Item|undefined;
  let tokens=await OBR.scene.items.getItems(i=>i.layer==="CHARACTER");
  if(primaryId) target=tokens.find(item=>item.id===primaryId);
  // Compatibilidade: recupera vínculo antigo por proprietário ou nome do jogador
  // quando a chave gravada na sala não corresponde ao ID retornado nesta janela.
  if(!target) {
   const owned=tokens.filter(item=>{
    const raw=item.metadata[SHEET_KEY] as CicatrizesCharacter|undefined;
    return Boolean(raw) && (item.createdUserId===playerId || normalized(String(raw?.player||""))===normalized(playerName));
   });
   if(owned.length===1) target=owned[0];
  }
  if(!target)throw new Error(primaryId ? "A ficha principal salva não está disponível nesta cena." : "O vínculo da ficha principal não foi encontrado para este jogador. Peça ao Mestre para salvar novamente.");
  primaryId=target.id;
  const raw=target.metadata[SHEET_KEY] as CicatrizesCharacter|undefined;if(!raw)throw new Error("A ficha principal está sem dados.");
  const grants=Array.isArray(target.metadata[EDIT_KEY])?target.metadata[EDIT_KEY] as string[]:[];
  if(target.createdUserId!==playerId&&!grants.includes(playerId)&&String(raw.player||"").trim().toLocaleLowerCase()!==String(await OBR.player.getName()).trim().toLocaleLowerCase())throw new Error("Você não tem permissão para usar esta ficha principal.");
  const updated=Object.assign(createBlankCharacter(),raw) as CicatrizesCharacter;updated.coins={...createBlankCharacter().coins,...raw.coins};updated.items=Array.isArray(raw.items)?raw.items:[];if((updated.coins?.[offer.coin]||0)<offer.price)throw new Error("Saldo insuficiente.");
  updated.coins[offer.coin]-=offer.price;
  if(offer.kind==="item"){
   if(!offer.itemData)throw new Error("Mercadoria sem definições. Peça ao Mestre para recadastrá-la.");
   const found=updated.items.find(i=>i.name.toLocaleLowerCase()===offer.itemData!.name.toLocaleLowerCase()&&i.itemType===offer.itemData!.itemType&&i.damage===offer.itemData!.damage);
   if(found)found.qty+=1;else updated.items.push({...offer.itemData,id:"merchant_"+Date.now(),qty:1,equipped:false,traits:offer.itemData.traits?[...offer.itemData.traits]:undefined});
  }
  await OBR.scene.items.updateItems([primaryId],items=>{for(const item of items)item.metadata[SHEET_KEY]=JSON.parse(JSON.stringify(updated));});
  toast(offer.kind==="item"?"Compra concluída; item adicionado à ficha principal.":"Serviço comprado; pagamento descontado.");
 }catch(e){toast(e instanceof Error?e.message:"Não foi possível concluir a compra.");}
}
OBR.onReady(async()=>{tokenId=new URLSearchParams(location.search).get("tokenId")||"";role=await OBR.player.getRole();playerId=await OBR.player.getId();merchant=(await OBR.scene.items.getItems(i=>i.id===tokenId&&i.layer==="CHARACTER"))[0]||null;render();});
