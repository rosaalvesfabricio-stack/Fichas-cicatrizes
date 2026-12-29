import OBR, { Item } from "@owlbear-rodeo/sdk";
import { CicatrizesCharacter, ItemEntry, createBlankCharacter } from "./character";

const EXT = "com.rosaalvesfabricio.cicatrizes";
const SHEET_KEY = `${EXT}/sheet`;
const EDIT_KEY = `${EXT}/edit-access-player-ids`;
const PRIMARY_KEY = `${EXT}/primary-player-sheets`;
const STOCK_KEY = `${EXT}/merchant-stock`;
type Coin = "po"|"pl"|"pp"|"pc";
type Offer = {id:string;kind:"item"|"service";name:string;description:string;price:number;coin:Coin;itemType:ItemEntry["itemType"]};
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
 app.innerHTML='<section class="panel-card"><div class="panel-header"><div><span class="bestiary-kicker">CICATRIZES • COMÉRCIO</span><h1 class="section-title">'+esc(merchant.name||"Mercador")+'</h1><p class="section-sub">'+(role==="GM"?"Cadastre mercadorias e serviços.":"As compras usam sua ficha principal definida pelo Mestre.")+'</p></div><button id="close" class="btn btn-dark">Fechar</button></div><div class="derived-list">'+(offers.map(o=>'<div class="derived-row"><div style="flex:1"><strong class="derived-title">'+esc(o.name)+'</strong><small class="derived-formula">'+esc(o.description)+' · '+o.price+' '+o.coin.toUpperCase()+'</small></div>'+(role==="GM"?'<button class="btn-danger-mini" data-remove="'+esc(o.id)+'">Remover</button>':'<button class="btn btn-amber" data-buy="'+esc(o.id)+'">Comprar</button>')+'</div>').join("")||'<p class="section-sub">Nenhuma oferta cadastrada.</p>')+'</div>'+(role==="GM"?'<section class="panel-card"><h2 class="section-title">NOVA OFERTA</h2><div class="field-grid"><label class="field-group"><span>TIPO</span><select id="kind"><option value="item">Mercadoria</option><option value="service">Serviço</option></select></label><label class="field-group"><span>NOME</span><input id="name" maxlength="100"/></label><label class="field-group"><span>DESCRIÇÃO</span><input id="description" maxlength="240"/></label><label class="field-group"><span>PREÇO</span><input id="price" type="number" min="0" step="1" value="1"/></label><label class="field-group"><span>MOEDA</span><select id="coin"><option value="po">PO</option><option value="pl">PL</option><option value="pp">PP</option><option value="pc">PC</option></select></label><label class="field-group"><span>TIPO DO ITEM</span><select id="item-type"><option>Geral</option><option>Arma</option><option>Armadura</option><option>Escudo</option><option>Consumível</option><option>Ferramenta</option><option>Material</option></select></label></div><button id="add" class="btn btn-amber">＋ Adicionar oferta</button></section>':'')+'<p id="merchant-status" class="section-sub"></p></section>';
 document.getElementById("close")?.addEventListener("click",()=>{
  const windowId=new URLSearchParams(location.search).get("windowId");
  if(windowId) void OBR.modal.close(windowId);
 });
 document.getElementById("add")?.addEventListener("click",()=>void addOffer());
 document.querySelectorAll<HTMLElement>("[data-remove]").forEach(b=>b.addEventListener("click",()=>void removeOffer(b.dataset.remove!)));
 document.querySelectorAll<HTMLElement>("[data-buy]").forEach(b=>b.addEventListener("click",()=>void buy(b.dataset.buy!)));
}
async function saveStock(stock:Offer[]){await OBR.scene.items.updateItems([tokenId],items=>{for(const item of items)item.metadata[STOCK_KEY]=stock;});merchant=(await OBR.scene.items.getItems(i=>i.id===tokenId))[0]||null;render();}
async function addOffer(){
 const name=(document.getElementById("name") as HTMLInputElement).value.trim(),price=Number((document.getElementById("price") as HTMLInputElement).value);
 if(!name||!Number.isSafeInteger(price)||price<0){toast("Informe nome e preço inteiro não negativo.");return;}
 const stock=(merchant?.metadata[STOCK_KEY] as Offer[]||[]).slice();
 stock.push({id:"offer_"+Date.now(),kind:(document.getElementById("kind") as HTMLSelectElement).value as Offer["kind"],name,description:(document.getElementById("description") as HTMLInputElement).value.trim(),price,coin:(document.getElementById("coin") as HTMLSelectElement).value as Coin,itemType:(document.getElementById("item-type") as HTMLSelectElement).value as ItemEntry["itemType"]});
 await saveStock(stock);
}
async function removeOffer(id:string){if(role!=="GM")return;await saveStock((merchant?.metadata[STOCK_KEY] as Offer[]||[]).filter(o=>o.id!==id));}
async function buy(id:string){
 try{
  const offer=(merchant?.metadata[STOCK_KEY] as Offer[]||[]).find(o=>o.id===id);if(!offer)throw new Error("Oferta indisponível.");
  const room=await OBR.room.getMetadata(),mapping=(room[PRIMARY_KEY]||{}) as Record<string,string>,primaryId=mapping[playerId];
  if(!primaryId)throw new Error("O Mestre ainda não definiu sua ficha principal.");
  const tokens=await OBR.scene.items.getItems(i=>i.id===primaryId&&i.layer==="CHARACTER"),target=tokens[0];
  if(!target)throw new Error("Sua ficha principal não está na cena.");
  const raw=target.metadata[SHEET_KEY] as CicatrizesCharacter|undefined;if(!raw)throw new Error("A ficha principal está sem dados.");
  const grants=Array.isArray(target.metadata[EDIT_KEY])?target.metadata[EDIT_KEY] as string[]:[];
  if(target.createdUserId!==playerId&&!grants.includes(playerId)&&String(raw.player||"").trim().toLocaleLowerCase()!==String(await OBR.player.getName()).trim().toLocaleLowerCase())throw new Error("Você não tem permissão para usar esta ficha principal.");
  const updated=Object.assign(createBlankCharacter(),raw) as CicatrizesCharacter;updated.coins={...createBlankCharacter().coins,...raw.coins};updated.items=Array.isArray(raw.items)?raw.items:[];if((updated.coins?.[offer.coin]||0)<offer.price)throw new Error("Saldo insuficiente.");
  updated.coins[offer.coin]-=offer.price;
  if(offer.kind==="item"){const found=updated.items.find(i=>i.name.toLocaleLowerCase()===offer.name.toLocaleLowerCase()&&i.itemType===(offer.itemType||"Geral"));if(found)found.qty+=1;else updated.items.push({id:"merchant_"+Date.now(),name:offer.name,itemType:offer.itemType||"Geral",qty:1,weight:"",charges:"",notes:offer.description,equipped:false});}
  await OBR.scene.items.updateItems([primaryId],items=>{for(const item of items)item.metadata[SHEET_KEY]=JSON.parse(JSON.stringify(updated));});
  toast(offer.kind==="item"?"Compra concluída; item adicionado à ficha principal.":"Serviço comprado; pagamento descontado.");
 }catch(e){toast(e instanceof Error?e.message:"Não foi possível concluir a compra.");}
}
OBR.onReady(async()=>{tokenId=new URLSearchParams(location.search).get("tokenId")||"";role=await OBR.player.getRole();playerId=await OBR.player.getId();merchant=(await OBR.scene.items.getItems(i=>i.id===tokenId&&i.layer==="CHARACTER"))[0]||null;render();});
