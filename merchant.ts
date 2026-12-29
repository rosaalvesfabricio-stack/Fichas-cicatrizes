import OBR, { Item } from "@owlbear-rodeo/sdk";
import { CicatrizesCharacter, ItemEntry, createBlankCharacter } from "./character";
import { ITEM_CATALOG } from "./catalogs";
import { getWeaponConfiguration } from "./weapon-rules";

const EXT = "com.rosaalvesfabricio.cicatrizes";
const SHEET_KEY = `${EXT}/sheet`;
const EDIT_KEY = `${EXT}/edit-access-player-ids`;
const PRIMARY_KEY = `${EXT}/primary-player-sheets`;
const STOCK_KEY = `${EXT}/merchant-stock`;
type Coin = "po"|"pl"|"pp"|"pc";
type Offer = {id:string;kind:"item"|"service";name:string;description:string;price:number;coin:Coin;itemType:ItemEntry["itemType"];itemData?:ItemEntry};
let tokenId = "";
let merchant: Item | null = null;
let role = "PLAYER";
let playerId = "";

const app = document.getElementById("merchant-app")!;
const esc = (v:string) => v.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
function toast(message:string){const el=document.getElementById("merchant-status");if(el)el.textContent=message;else window.alert(message);}
function render(){
 if(!merchant){app.innerHTML='<section class="panel-card"><h2 class="section-title">MERCADOR INDISPONÍVEL</h2><p>Token não encontrado.</p></section>';return;}
 const offers=(merchant.metadata[STOCK_KEY] as Offer[]||[]);
 app.innerHTML='<section class="panel-card"><div class="panel-header"><div><span class="bestiary-kicker">CICATRIZES • COMÉRCIO</span><h1 class="section-title">'+esc(merchant.name||"Mercador")+'</h1><p class="section-sub">'+(role==="GM"?"Cadastre mercadorias e serviços.":"As compras usam sua ficha principal definida pelo Mestre.")+'</p></div><button id="close" class="btn btn-dark">Fechar</button></div><div class="derived-list">'+(offers.map(o=>'<div class="derived-row"><div style="flex:1"><strong class="derived-title">'+esc(o.name)+'</strong><small class="derived-formula">'+esc(o.description)+' · '+o.price+' '+o.coin.toUpperCase()+'</small></div>'+(role==="GM"?'<button class="btn-danger-mini" data-remove="'+esc(o.id)+'">Remover</button>':'<button class="btn btn-amber" data-buy="'+esc(o.id)+'">Comprar</button>')+'</div>').join("")||'<p class="section-sub">Nenhuma oferta cadastrada.</p>')+'</div>'+(role==="GM"?'<section class="panel-card"><h2 class="section-title">NOVA OFERTA</h2><div class="field-grid"><label class="field-group"><span>TIPO</span><select id="kind"><option value="item">Mercadoria</option><option value="service">Serviço</option></select></label><label class="field-group"><span>NOME</span><input id="name" maxlength="100"/></label><label class="field-group"><span>DESCRIÇÃO</span><input id="description" maxlength="240"/></label><label class="field-group"><span>PREÇO</span><input id="price" type="number" min="0" step="1" value="1"/></label><label class="field-group"><span>MOEDA</span><select id="coin"><option value="po">PO</option><option value="pl">PL</option><option value="pp">PP</option><option value="pc">PC</option></select></label><label class="field-group"><span>ITEM DO CATÁLOGO CICATRIZES</span><select id="catalog-item"><option value="">Selecione um item…</option>'+ITEM_CATALOG.map(item=>'<option value="'+esc(item.id)+'">'+esc(item.name)+' — '+esc(item.itemType)+'</option>').join("")+'</select></label></div><button id="add" class="btn btn-amber">＋ Adicionar oferta</button></section>':'')+'<p id="merchant-status" class="section-sub"></p></section>';
 document.getElementById("close")?.addEventListener("click",()=>{
  const windowId=new URLSearchParams(location.search).get("windowId");
  if(windowId) void OBR.modal.close(windowId);
 });
 document.getElementById("add")?.addEventListener("click",()=>void addOffer());
 document.getElementById("catalog-item")?.addEventListener("change",event=>{
  const select=event.currentTarget as HTMLSelectElement;
  const selected=ITEM_CATALOG.find(item=>item.id===select.value);
  const nameInput=document.getElementById("name") as HTMLInputElement|null;
  if(selected&&nameInput)nameInput.value=selected.name;
 });
 document.querySelectorAll<HTMLElement>("[data-remove]").forEach(b=>b.addEventListener("click",()=>void removeOffer(b.dataset.remove!)));
 document.querySelectorAll<HTMLElement>("[data-buy]").forEach(b=>b.addEventListener("click",()=>void buy(b.dataset.buy!)));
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
