import OBR, { Item } from "@owlbear-rodeo/sdk";
import { CicatrizesCharacter, ItemEntry, createBlankCharacter } from "./character";
import { ITEM_CATALOG } from "./catalogs";
import { getWeaponConfiguration } from "./weapon-rules";

const EXT = "com.rosaalvesfabricio.cicatrizes";
const SHEET_KEY = `${EXT}/sheet`;
const EDIT_KEY = `${EXT}/edit-access-player-ids`;
const PRIMARY_KEY = `${EXT}/primary-player-sheets`;
const STOCK_KEY = `${EXT}/merchant-stock`;
const PORTRAIT_VISIBILITY_KEY = `${EXT}/merchant-show-portrait`;
const COMMERCE_ENABLED_KEY = `${EXT}/merchant-commerce-enabled`;
type Coin = "po"|"pl"|"pp"|"pc";
type Offer = {id:string;kind:"item"|"service";name:string;description:string;price:number;coin:Coin;itemType:ItemEntry["itemType"];itemData?:ItemEntry};
let tokenId = "";
let merchant: Item | null = null;
let role = "PLAYER";
let playerId = "";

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
function render(){
 if(!merchant){app.innerHTML='<section class="merchant-error"><span class="merchant-error-mark">✕</span><h1>MERCADOR INDISPONÍVEL</h1><p>Não foi possível encontrar este comerciante na cena.</p></section>';return;}
 const offers=(merchant.metadata[STOCK_KEY] as Offer[]||[]);
 const sheet=merchant.metadata[SHEET_KEY] as CicatrizesCharacter|undefined;
 const portrait=safePortrait(sheet?.notes?.portraitImage);
 const showPortrait=merchant.metadata[PORTRAIT_VISIBILITY_KEY]===true;
 const commerceEnabled=merchant.metadata[COMMERCE_ENABLED_KEY]!==false;
 const displayPortrait=portrait&&showPortrait;
 const items=offers.filter(o=>o.kind==="item"),services=offers.filter(o=>o.kind==="service");
 const portraitMarkup=displayPortrait?`<div class="merchant-portrait"><img src="${esc(portrait)}" alt="Retrato de ${esc(merchant.name||"Mercador")}" /><span class="merchant-portrait-frame"></span></div>`:'<div class="merchant-portrait merchant-portrait-placeholder"><span>✦</span><small>CASA DE COMÉRCIO</small></div>';
 const offerCard=(o:Offer)=>`<article class="merchant-offer-card ${o.kind==="service"?"is-service":"is-item"}"><div class="merchant-offer-symbol">${o.kind==="service"?"⚒":"◇"}</div><div class="merchant-offer-copy"><span class="merchant-offer-type">${o.kind==="service"?"SERVIÇO":"MERCADORIA"} · ${esc(o.itemType||"Geral")}</span><h3>${esc(o.name)}</h3><p>${esc(o.description|| (o.kind==="item"?"Item disponível para aquisição.":"Serviço disponível mediante pagamento."))}</p><div class="merchant-offer-foot"><strong class="merchant-price">${formatPrice(o.price,o.coin)}</strong>${role==="GM"?`<button class="merchant-remove" data-remove="${esc(o.id)}" title="Remover oferta" aria-label="Remover ${esc(o.name)}">×</button>`:`<button class="btn btn-amber merchant-buy" data-buy="${esc(o.id)}" ${commerceEnabled?"":"disabled"}>${commerceEnabled?"Adquirir":"Comércio suspenso"} <span>↗</span></button>`}</div></div></article>`;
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
  ${role==="GM"?`<section class="merchant-editor"><div class="merchant-section-heading"><div><span class="merchant-kicker">IDENTIDADE DO ESTABELECIMENTO</span><h2>Editar apresentação</h2></div><span class="merchant-editor-stamp">ACESSO DO MESTRE</span></div><div class="merchant-form-grid merchant-profile-grid"><label class="merchant-field merchant-field-wide"><span>NOME DO ESTABELECIMENTO</span><input id="merchant-edit-name" maxlength="100" value="${esc(merchant.name||"")}"/></label><label class="merchant-field merchant-field-wide"><span>BIOGRAFIA / DESCRIÇÃO</span><textarea id="merchant-edit-bio" maxlength="1200" rows="3">${esc(sheet?.notes?.concept||"")}</textarea></label><label class="merchant-field merchant-field-wide"><span>LINK DO RETRATO (OPCIONAL)</span><input id="merchant-edit-portrait" type="url" value="${esc(portrait)}" placeholder="https://…"/></label></div><div class="merchant-editor-actions"><p>O nome, a biografia e o retrato são salvos nos dados do token do estabelecimento.</p><button id="save-profile" class="btn btn-amber">Salvar apresentação</button></div></section><section class="merchant-editor"><div class="merchant-section-heading"><div><span class="merchant-kicker">GESTÃO DO ESTOQUE</span><h2>Registrar nova oferta</h2></div><span class="merchant-editor-stamp">ACESSO DO MESTRE</span></div><div class="merchant-form-grid"><label class="merchant-field"><span>CATEGORIA</span><select id="kind"><option value="item">Mercadoria</option><option value="service">Serviço</option></select></label><label class="merchant-field merchant-field-wide"><span>ITEM DO CATÁLOGO CICATRIZES</span><select id="catalog-item"><option value="">Selecione um item…</option>${ITEM_CATALOG.map(item=>'<option value="'+esc(item.id)+'">'+esc(item.name)+' — '+esc(item.itemType)+'</option>').join("")}</select></label><label class="merchant-field"><span>NOME DA OFERTA</span><input id="name" maxlength="100" placeholder="Ex.: Lâmina de campanha"/></label><label class="merchant-field"><span>DESCRIÇÃO</span><input id="description" maxlength="240" placeholder="Detalhes, condições ou qualidade…"/></label><label class="merchant-field"><span>PREÇO</span><input id="price" type="number" min="0" step="1" value="1"/></label><label class="merchant-field"><span>MOEDA</span><select id="coin"><option value="po">PO</option><option value="pl">PL</option><option value="pp">PP</option><option value="pc">PC</option></select></label></div><div class="merchant-editor-actions"><p>Itens do catálogo preservam suas definições de arma, armadura e escudo ao serem comprados.</p><button id="add" class="btn btn-amber">＋ Registrar oferta</button></div></section>`:""}
  <footer class="merchant-footer"><span>CICATRIZES · REGISTRO DE COMÉRCIO</span><span>QUE TODA TROCA TENHA SEU PREÇO.</span></footer>
  <p id="merchant-status" class="merchant-status-message" role="status" aria-live="polite"></p>
 </div>`;
 document.getElementById("close")?.addEventListener("click",()=>{const windowId=new URLSearchParams(location.search).get("windowId");if(windowId)void OBR.modal.close(windowId);});
 document.getElementById("add")?.addEventListener("click",()=>void addOffer());
 document.getElementById("save-profile")?.addEventListener("click",()=>void saveProfile());
 document.getElementById("merchant-commerce-enabled")?.addEventListener("change",event=>{const enabled=(event.currentTarget as HTMLInputElement).checked;void OBR.scene.items.updateItems([tokenId],items=>{for(const item of items)item.metadata[COMMERCE_ENABLED_KEY]=enabled;}).then(async()=>{merchant=(await OBR.scene.items.getItems(i=>i.id===tokenId))[0]||null;render();}).catch(()=>toast("Não foi possível alterar o funcionamento do comércio."));});
 document.getElementById("catalog-item")?.addEventListener("change",event=>{const select=event.currentTarget as HTMLSelectElement;const selected=ITEM_CATALOG.find(item=>item.id===select.value);const nameInput=document.getElementById("name") as HTMLInputElement|null;if(selected&&nameInput)nameInput.value=selected.name;});
 document.getElementById("merchant-show-portrait")?.addEventListener("change",event=>{const checked=(event.currentTarget as HTMLInputElement).checked;void OBR.scene.items.updateItems([tokenId],items=>{for(const item of items)item.metadata[PORTRAIT_VISIBILITY_KEY]=checked;}).then(async()=>{merchant=(await OBR.scene.items.getItems(i=>i.id===tokenId))[0]||null;render();}).catch(()=>toast("Não foi possível salvar a exibição do retrato."));});
 document.querySelectorAll<HTMLElement>("[data-remove]").forEach(b=>b.addEventListener("click",()=>void removeOffer(b.dataset.remove!)));
 document.querySelectorAll<HTMLElement>("[data-buy]").forEach(b=>b.addEventListener("click",()=>void buy(b.dataset.buy!)));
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
async function saveStock(stock:Offer[]){await OBR.scene.items.updateItems([tokenId],items=>{for(const item of items)item.metadata[STOCK_KEY]=stock;});merchant=(await OBR.scene.items.getItems(i=>i.id===tokenId))[0]||null;render();}
async function addOffer(){
 const name=(document.getElementById("name") as HTMLInputElement).value.trim(),price=Number((document.getElementById("price") as HTMLInputElement).value);
 if(!name||!Number.isSafeInteger(price)||price<0){toast("Informe nome e preço inteiro não negativo.");return;}
 const kind=(document.getElementById("kind") as HTMLSelectElement).value as Offer["kind"];
 const selected=ITEM_CATALOG.find(item=>item.id===(document.getElementById("catalog-item") as HTMLSelectElement|null)?.value);
 let itemData:ItemEntry|undefined;
 if(kind==="item"){
  if(!selected){toast("Selecione um item do catálogo Cicatrizes.");return;}
  itemData={id:"merchant-item-"+Date.now(),name:selected.name,itemType:selected.itemType,qty:1,weight:selected.weight,charges:selected.charges,notes:selected.notes,equipped:false};
  if(selected.weaponData){
   const config=getWeaponConfiguration(selected.id,selected.name);
   Object.assign(itemData,{damage:selected.weaponData.damage,damageType:selected.weaponData.damageType,range:selected.weaponData.range,weaponAttr:selected.weaponData.attr,traits:[...selected.weaponData.traits],weaponConfigId:selected.id,weaponFamilyAbility:config?.familyAbility||"",weaponAbility1:"",weaponAbility2:""});
  }
  if(selected.armorData)Object.assign(itemData,{armorDefBonus:selected.armorData.defBonus,armorRD:selected.armorData.rd,armorInitPenalty:selected.armorData.initPenalty,armorMovePenalty:selected.armorData.movePenalty,armorStealthPenalty:selected.armorData.stealthPenalty});
  if(selected.shieldData)Object.assign(itemData,{shieldDefBonus:selected.shieldData.defBonus,shieldBlockReaction:selected.shieldData.blockReaction,shieldFamilyAbility:selected.shieldData.familyAbility,shieldMovePenalty:selected.shieldData.movePenalty});
 }
 const stock=(merchant?.metadata[STOCK_KEY] as Offer[]||[]).slice();
 stock.push({id:"offer_"+Date.now(),kind,name:kind==="item"?(selected?.name||name):name,description:(document.getElementById("description") as HTMLInputElement).value.trim(),price,coin:(document.getElementById("coin") as HTMLSelectElement).value as Coin,itemType:itemData?.itemType||"Geral",itemData});
 await saveStock(stock);
}
async function removeOffer(id:string){if(role!=="GM")return;await saveStock((merchant?.metadata[STOCK_KEY] as Offer[]||[]).filter(o=>o.id!==id));}
async function buy(id:string){
 try{
  if(merchant?.metadata[COMMERCE_ENABLED_KEY]===false)throw new Error("Este estabelecimento está com o comércio suspenso.");
  const offer=(merchant?.metadata[STOCK_KEY] as Offer[]||[]).find(o=>o.id===id);if(!offer)throw new Error("Oferta indisponível.");
  const room=await OBR.room.getMetadata();
  const mapping=(room[PRIMARY_KEY]||{}) as Record<string,string>;
  const playerName=await OBR.player.getName();
  const normalized=(value:string)=>value.trim().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLocaleLowerCase();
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
