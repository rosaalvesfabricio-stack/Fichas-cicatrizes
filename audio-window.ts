import OBR from "@owlbear-rodeo/sdk";
import {
  AUDIO_EMITTER_META_KEY, loadAudioLibrary, saveAudioLibrary, testAudioClip,
  unlockLocalAudio, type CicatrizesAudioClip
} from "./audio-system";

const EXT_ID = "com.rosaalvesfabricio.cicatrizes";
const LIBRARY_KEY = `${EXT_ID}/audio-library-v1`;
const tokenId = new URLSearchParams(location.search).get("tokenId") || "";
const modalId = new URLSearchParams(location.search).get("windowId") || `${EXT_ID}/audio-window/${tokenId}`;
const BBC_CATALOG_URL = "https://raw.githubusercontent.com/FThompson/BBCSoundDownloader/master/BBCSoundEffects.csv";
const BBC_MEDIA_URL = "https://sound-effects-media.bbcrewind.co.uk/mp3/";
type EmitterConfig = { clipId: string; range: number; volume: number; fadeStart: number; enabled: boolean; updatedAt: number };
type BbcSound = { id: string; description: string; duration: number; category: string };
let clips: CicatrizesAudioClip[] = [];
let searchResults: BbcSound[] = [];
let currentConfig: EmitterConfig | null = null;
let busy = false;
const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;
const esc = (value: unknown) => String(value ?? "").replace(/[&<>"]/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" }[c]!));
function status(message: string) { const node = el("audio-status"); if (node) node.textContent = message; }
function numberValue(id: string, fallback: number, min: number, max: number) {
  const value = Number(el<HTMLInputElement>(id)?.value);
  return Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
}
async function getEmitterToken() {
  if (!tokenId) throw new Error("O identificador do token não foi informado.");
  const items = await OBR.scene.items.getItems(item => item.id === tokenId && (item.layer === "CHARACTER" || item.layer === "NOTE"));
  if (!items[0]) throw new Error("Este token/fonte sonora não está mais na cena.");
  return items[0];
}
function normalizeConfig(raw: unknown): EmitterConfig | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Partial<EmitterConfig>;
  if (typeof value.clipId !== "string" || !value.clipId) return null;
  return {
    clipId: value.clipId,
    range: Math.max(1, Math.min(100, Number(value.range) || 10)),
    volume: Math.max(0, Math.min(1, Number(value.volume ?? 1))),
    fadeStart: Math.max(0, Math.min(100, Number(value.fadeStart) || 0)),
    enabled: value.enabled !== false,
    updatedAt: Number(value.updatedAt) || Date.now()
  };
}
function renderClipOptions() {
  const select = el<HTMLSelectElement>("emitter-clip");
  if (!select) return;
  select.innerHTML = clips.filter(clip => clip.enabled).map(clip => `<option value="${esc(clip.id)}">${esc(clip.name)} · ${esc(clip.category)}</option>`).join("")
    || '<option value="">Nenhum áudio cadastrado</option>';
}
function renderClipList() {
  const root = el("clip-list");
  if (!root) return;
  root.innerHTML = clips.map(clip => `<div class="item"><div><strong>${esc(clip.name)}</strong><small>${esc(clip.category)} · ${Math.round(clip.volume*100)}% · ${clip.loop?"Loop":"Único"}<br>${esc(clip.url)}</small></div><div class="row"><button type="button" data-test="${esc(clip.id)}">Testar</button><button type="button" data-toggle="${esc(clip.id)}">${clip.enabled?"Desativar":"Ativar"}</button><button type="button" class="danger" data-delete="${esc(clip.id)}">Excluir</button></div></div>`).join("") || '<p class="muted">A biblioteca da sala ainda está vazia.</p>';
  root.querySelectorAll<HTMLButtonElement>("[data-test]").forEach(button => button.addEventListener("click", () => testAudioClip(button.dataset.test!)));
  root.querySelectorAll<HTMLButtonElement>("[data-toggle]").forEach(button => button.addEventListener("click", () => void toggleClip(button.dataset.toggle!)));
  root.querySelectorAll<HTMLButtonElement>("[data-delete]").forEach(button => button.addEventListener("click", () => void deleteClip(button.dataset.delete!)));
}
function renderBbcResults() {
  const root = el("bbc-results");
  if (!root) return;
  root.innerHTML = searchResults.map(sound => `<div class="item"><div><strong>${esc(sound.description)}</strong><small>${esc(sound.category)} · ${Math.floor(sound.duration/60)}m ${sound.duration%60}s · BBC Sound Effects</small></div><button type="button" data-bbc-add="${esc(sound.id)}">＋ Adicionar</button></div>`).join("")
    || '<p class="muted">Nenhum resultado exibido. Pesquise um termo em inglês para ampliar os resultados.</p>';
  root.querySelectorAll<HTMLButtonElement>("[data-bbc-add]").forEach(button => button.addEventListener("click", () => void addBbcSound(button.dataset.bbcAdd!)));
}
async function saveLibrary(next: CicatrizesAudioClip[]) {
  await saveAudioLibrary(next);
  clips = await loadAudioLibrary();
  renderClipOptions();
  renderClipList();
}
async function saveEmitter() {
  if (busy) return;
  busy = true;
  try {
    const token = await getEmitterToken();
    const clipId = el<HTMLSelectElement>("emitter-clip")?.value || "";
    if (!clips.some(clip => clip.id === clipId && clip.enabled)) throw new Error("Escolha um áudio ativo da biblioteca.");
    const next: EmitterConfig = {
      clipId,
      range: numberValue("emitter-range",10,1,100),
      volume: numberValue("emitter-volume",100,0,100)/100,
      fadeStart: numberValue("emitter-fade",0,0,100),
      enabled: el<HTMLInputElement>("emitter-enabled")?.checked !== false,
      updatedAt: Date.now()
    };
    await OBR.scene.items.updateItems([token.id], drafts => {
      for (const draft of drafts) draft.metadata[AUDIO_EMITTER_META_KEY] = next;
    });
    currentConfig = next;
    status("Configuração salva nos metadados deste token. A origem acompanha a posição dele no mapa.");
  } catch (error) { status(error instanceof Error ? error.message : "Não foi possível salvar a fonte sonora."); }
  finally { busy = false; }
}
async function removeEmitter() {
  try {
    const token = await getEmitterToken();
    await OBR.scene.items.updateItems([token.id], drafts => { for (const draft of drafts) delete draft.metadata[AUDIO_EMITTER_META_KEY]; });
    currentConfig = null;
    el<HTMLInputElement>("emitter-enabled")!.checked = false;
    status("Áudio desvinculado deste token. O token permanece na cena.");
  } catch (error) { status(error instanceof Error ? error.message : "Falha ao desvincular áudio."); }
}
async function toggleClip(id: string) {
  const clip = clips.find(item => item.id === id);
  if (!clip) return;
  await saveLibrary(clips.map(item => item.id === id ? { ...item, enabled: !item.enabled, updatedAt: Date.now() } : item));
  status("Biblioteca compartilhada atualizada.");
}
async function deleteClip(id: string) {
  const clip = clips.find(item => item.id === id);
  if (!clip) return;
  if (!confirm(`Excluir “${clip.name}” da biblioteca compartilhada? As fontes que o utilizam deixarão de reproduzir.`)) return;
  await saveLibrary(clips.filter(item => item.id !== id));
  status("Áudio removido da biblioteca da sala.");
}
async function addExternalClip() {
  const name = (el<HTMLInputElement>("clip-name")?.value || "").trim();
  const url = (el<HTMLInputElement>("clip-url")?.value || "").trim();
  if (!name || !/^https:\/\//i.test(url)) { status("Informe um nome e uma URL HTTPS direta para o arquivo de áudio."); return; }
  const clip: CicatrizesAudioClip = {
    id: crypto.randomUUID(), name, url, category: (el<HTMLInputElement>("clip-category")?.value || "Geral").trim() || "Geral",
    volume: numberValue("clip-volume",80,0,100)/100, loop: el<HTMLInputElement>("clip-loop")?.checked === true,
    eventKey: "ambient", enabled: true, updatedAt: Date.now()
  };
  try { await saveLibrary([...clips,clip]); el<HTMLInputElement>("clip-name")!.value=""; el<HTMLInputElement>("clip-url")!.value=""; status("Áudio adicionado à biblioteca compartilhada."); }
  catch (error) { status(error instanceof Error ? error.message : "Falha ao salvar áudio."); }
}
function parseCsvRow(line: string): string[] {
  const cells: string[]=[]; let value="",quoted=false;
  for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'&&quoted&&line[i+1]==='"'){value+='"';i++;}else if(c==='"')quoted=!quoted;else if(c===","&&!quoted){cells.push(value);value="";}else value+=c;}
  cells.push(value);return cells;
}
async function searchBbc() {
  const query=(el<HTMLInputElement>("bbc-query")?.value||"").trim().toLocaleLowerCase("pt-BR");
  if(!query){status("Digite um termo para pesquisar a biblioteca BBC.");return;}
  status("Consultando catálogo BBC…");
  try {
    const response=await fetch(BBC_CATALOG_URL,{cache:"force-cache"});
    if(!response.ok)throw new Error("Catálogo BBC indisponível ("+response.status+").");
    const rows=(await response.text()).split(/\r?\n/).slice(1);
    const catalog:BbcSound[]=rows.map(line=>parseCsvRow(line)).filter(row=>row.length>=2).map(row=>({id:(row[0]||"").replace(/\.(wav|mp3|ogg)$/i,""),description:row[1]||"",duration:Number(row[2])||0,category:row[3]||"BBC Sound Effects"})).filter(row=>row.id&&row.description);
    const synonyms:Record<string,string>={chuva:"rain",passos:"footsteps",passo:"footstep",floresta:"forest",fogo:"fire",espada:"sword",mercado:"market",multidao:"crowd",multidão:"crowd",cavalo:"horse",agua:"water",água:"water",rio:"river",vento:"wind",trovao:"thunder",trovão:"thunder",porta:"door",grito:"scream",gritos:"screams",caverna:"cave",mar:"sea",morte:"death",magia:"magic",monstro:"monster",lobo:"wolf",lobos:"wolves",tempestade:"storm",ferreiro:"blacksmith",forja:"forge",cidade:"city",taverna:"tavern"};
    const terms=query.split(/\s+/).filter(Boolean).map(term=>synonyms[term]||term);
    searchResults=catalog.filter(item=>terms.every(term=>(item.description+" "+item.category).toLocaleLowerCase("en").includes(term))).slice(0,20);
    renderBbcResults();
    status(searchResults.length+" resultado(s) encontrado(s) no catálogo.");
  } catch(error) { status(error instanceof Error?error.message:"Falha ao consultar o catálogo BBC."); }
}
async function addBbcSound(id: string) {
  const sound=searchResults.find(item=>item.id===id);
  if(!sound)return;
  const clip:CicatrizesAudioClip={id:crypto.randomUUID(),name:sound.description.slice(0,100),url:BBC_MEDIA_URL+encodeURIComponent(sound.id)+".mp3",category:"BBC · "+sound.category,description:"BBC Sound Effects — (c) copyright BBC. Consulte as condições RemArc.",volume:0.8,loop:true,eventKey:"ambient",enabled:true,updatedAt:Date.now()};
  try{await saveLibrary([...clips,clip]);status("Som BBC adicionado à biblioteca da sala.");}
  catch(error){status(error instanceof Error?error.message:"Falha ao adicionar som BBC.");}
}
async function init() {
  if(!OBR.isAvailable){status("Abra esta janela dentro do Owlbear Rodeo.");return;}
  await OBR.onReady(async()=>{
    try{
      const [role,token]=await Promise.all([OBR.player.getRole(),getEmitterToken()]);
      if(role!=="GM"){status("Somente o Mestre pode configurar emissores sonoros.");return;}
      const title=el("audio-title");if(title)title.textContent=(token.name||"FONTE SONORA").toLocaleUpperCase("pt-BR");
      const subtitle=el("audio-subtitle");if(subtitle)subtitle.textContent="Token exclusivo: "+token.id;
      clips=await loadAudioLibrary();
      currentConfig=normalizeConfig(token.metadata[AUDIO_EMITTER_META_KEY]);
      renderClipOptions();renderClipList();
      if(currentConfig){
        el<HTMLSelectElement>("emitter-clip")!.value=currentConfig.clipId;
        el<HTMLInputElement>("emitter-range")!.value=String(currentConfig.range);
        el<HTMLInputElement>("emitter-volume")!.value=String(Math.round(currentConfig.volume*100));
        el<HTMLInputElement>("emitter-fade")!.value=String(currentConfig.fadeStart);
        el<HTMLInputElement>("emitter-enabled")!.checked=currentConfig.enabled;
      } else status("Este token ainda não tem áudio. Escolha um som e salve para vinculá-lo.");
      el("audio-close")?.addEventListener("click",()=>void OBR.modal.close(modalId));
      el("emitter-save")?.addEventListener("click",()=>void saveEmitter());
      el("emitter-remove")?.addEventListener("click",()=>void removeEmitter());
      el("emitter-test")?.addEventListener("click",()=>{
        const clipId=el<HTMLSelectElement>("emitter-clip")?.value||"";
        if(!clipId){status("Escolha um áudio antes de testar.");return;}
        unlockLocalAudio();testAudioClip(clipId);status("Tentativa de reprodução local iniciada.");
      });
      el("clip-add")?.addEventListener("click",()=>void addExternalClip());
      el("bbc-search")?.addEventListener("click",()=>void searchBbc());
      status("Janela independente vinculada somente a "+(token.name||"este token")+".");
    }catch(error){status(error instanceof Error?error.message:"Não foi possível abrir a fonte sonora.");}
  });
}
void init();
