import OBR from "@owlbear-rodeo/sdk";

const EXT_ID = "com.rosaalvesfabricio.cicatrizes";
export const AUDIO_LIBRARY_KEY = `${EXT_ID}/audio-library-v1`;
export const AUDIO_EVENT_CHANNEL = `${EXT_ID}/audio-event-v1`;
export const AUDIO_EMITTER_META_KEY = `${EXT_ID}/audio-emitter-v1`;

export type CicatrizesAudioClip = {
  id: string;
  name: string;
  url: string;
  category: string;
  description?: string;
  volume: number;
  loop: boolean;
  eventKey: string;
  enabled: boolean;
  updatedAt: number;
};

export type CicatrizesAudioEvent = {
  id: string;
  clipId: string;
  eventKey: string;
  tokenId?: string;
  createdAt: number;
};

export type SpatialAudioEmitter = {
  id: string;
  clipId: string;
  distance: number;
  range: number;
  fadeStart: number;
  volume: number;
};

const playedEvents = new Map<string, number>();
const activeAudio = new Map<string, HTMLAudioElement>();
const spatialInside = new Set<string>();
const AUDIO_ENABLED_STORAGE_KEY = "cicatrizes_audio_enabled_v1";
let audioEnabled = (() => {
  try { return localStorage.getItem(AUDIO_ENABLED_STORAGE_KEY) !== "false"; }
  catch { return true; }
})();
export function isAudioEnabled(): boolean { return audioEnabled; }
export function setAudioEnabled(enabled: boolean): void {
  audioEnabled = enabled;
  try { localStorage.setItem(AUDIO_ENABLED_STORAGE_KEY, enabled ? "true" : "false"); } catch { /* armazenamento indisponível */ }
  if (!enabled) stopLocalAudio();
}

let library: CicatrizesAudioClip[] = [];
let unlocked = false;
let initialized = false;
let statusListener: ((unlocked: boolean, message: string) => void) | undefined;

export function normalizeAudioLibrary(raw: unknown): CicatrizesAudioClip[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((v): v is Record<string, unknown> => Boolean(v && typeof v === "object"))
    .map(v => ({
      id: String(v.id || ""),
      name: String(v.name || "Áudio").slice(0, 100),
      url: String(v.url || ""),
      category: String(v.category || "Geral").slice(0, 50),
      description: String(v.description || "").slice(0, 300),
      volume: Math.max(0, Math.min(1, Number(v.volume ?? 0.8))),
      loop: v.loop === true,
      eventKey: String(v.eventKey || "manual").slice(0, 100),
      enabled: v.enabled !== false,
      updatedAt: Number(v.updatedAt) || Date.now()
    }))
    .filter(v => v.id && /^https:\/\//i.test(v.url));
}

export async function loadAudioLibrary(): Promise<CicatrizesAudioClip[]> {
  const meta = await OBR.room.getMetadata();
  library = normalizeAudioLibrary(meta[AUDIO_LIBRARY_KEY]);
  return library;
}

export async function saveAudioLibrary(next: CicatrizesAudioClip[]): Promise<void> {
  const normalized = normalizeAudioLibrary(next);
  await OBR.room.setMetadata({ [AUDIO_LIBRARY_KEY]: normalized });
  library = normalized;
}

export function onAudioStatus(listener: (unlocked: boolean, message: string) => void): void {
  statusListener = (ready, message) => {
    listener(ready, message);
    const status = document.getElementById("cic-audio-unlock-status");
    if (status) status.textContent = message;
    const button = document.querySelector<HTMLButtonElement>("#cic-audio-unlock-widget button");
    if (button) button.textContent = ready ? "✓ Áudio habilitado" : "🔊 Habilitar áudio";
  };
  statusListener(unlocked, unlocked ? "Áudio liberado neste navegador." : "Clique em Habilitar áudio para liberar a reprodução.");
}

export function unlockLocalAudio(): void {
  const AudioContextConstructor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (AudioContextConstructor) {
    const context = new AudioContextConstructor();
    void context.resume().then(() => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      gain.gain.value = 0;
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.01);
      unlocked = true;
      statusListener?.(true, "Áudio liberado neste navegador.");
      const button = document.querySelector<HTMLButtonElement>("#cic-audio-unlock-widget button");
      if (button) button.textContent = "✓ Áudio habilitado";
      window.setTimeout(() => void context.close(), 1000);
    }).catch(() => statusListener?.(false, "O navegador ainda bloqueou o áudio. Tente novamente."));
    return;
  }
  const probe = new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAIARKwAABCxAgAEABAAZGF0YQAAAAA=");
  probe.muted = true;
  void probe.play().then(() => { probe.pause(); unlocked = true; statusListener?.(true, "Áudio liberado neste navegador."); })
    .catch(() => statusListener?.(false, "O navegador ainda bloqueou o áudio. Tente novamente."));
}

function playLocal(clip: CicatrizesAudioClip, playbackKey = clip.id, volume = clip.volume, loop = clip.loop): HTMLAudioElement | null {
  if (!audioEnabled) return null;
  if (!unlocked) {
    statusListener?.(false, "Interaja com Habilitar áudio antes de reproduzir sons.");
    return null;
  }
  const previous = activeAudio.get(playbackKey);
  if (previous) {
    previous.pause();
    previous.currentTime = 0;
  }
  const audio = new Audio(clip.url);
  audio.preload = "auto";
  audio.volume = Math.max(0, Math.min(1, volume));
  audio.loop = loop;
  audio.addEventListener("error", () => {
    activeAudio.delete(playbackKey);
    statusListener?.(unlocked, `Falha ao carregar “${clip.name}”. Verifique URL direta, CORS e disponibilidade do servidor.`);
  }, { once: true });
  audio.addEventListener("ended", () => activeAudio.delete(playbackKey), { once: true });
  activeAudio.set(playbackKey, audio);
  void audio.play().catch(error => {
    activeAudio.delete(playbackKey);
    statusListener?.(false, error instanceof Error ? error.message : "O navegador bloqueou a reprodução.");
  });
  return audio;
}

export function testAudioClip(clipId: string): void {
  const clip = library.find(item => item.id === clipId);
  if (clip) playLocal(clip);
}

export function updateSpatialAudio(emitters: SpatialAudioEmitter[]): void {
  if (!audioEnabled) { stopLocalAudio(); return; }
  const currentInside = new Set<string>();
  for (const emitter of emitters) {
    const clip = library.find(item => item.id === emitter.clipId && item.enabled);
    if (!clip || emitter.range <= 0 || emitter.distance > emitter.range) continue;
    const key = `emitter:${emitter.id}`;
    const fadeStart = Math.max(0, Math.min(emitter.range, emitter.fadeStart));
    const attenuation = emitter.distance <= fadeStart
      ? 1
      : Math.max(0, 1 - (emitter.distance - fadeStart) / Math.max(0.001, emitter.range - fadeStart));
    const targetVolume = Math.max(0, Math.min(1, clip.volume * emitter.volume * attenuation));
    const currentAudio = activeAudio.get(key);
    if (currentAudio) {
      currentInside.add(key);
      currentAudio.volume = targetVolume;
    } else if (clip.loop || !spatialInside.has(key)) {
      const started = playLocal(clip, key, targetVolume, clip.loop);
      if (started) currentInside.add(key);
    }
  }
  for (const key of spatialInside) {
    if (currentInside.has(key)) continue;
    const audio = activeAudio.get(key);
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
      activeAudio.delete(key);
    }
  }
  spatialInside.clear();
  currentInside.forEach(key => spatialInside.add(key));
}

export function stopLocalAudio(clipId?: string): void {
  const entries = clipId
    ? [[clipId, activeAudio.get(clipId)] as const]
    : [...activeAudio.entries()];
  for (const [id, audio] of entries) {
    if (!audio) continue;
    audio.pause();
    audio.currentTime = 0;
    activeAudio.delete(id);
  }
  if (!clipId) spatialInside.clear();
}

export async function broadcastAudioEvent(eventKey: string, tokenId?: string): Promise<void> {
  const meta = await OBR.room.getMetadata();
  const clips = normalizeAudioLibrary(meta[AUDIO_LIBRARY_KEY]).filter(clip => clip.enabled && clip.eventKey === eventKey);
  for (const clip of clips) {
    const event: CicatrizesAudioEvent = {
      id: crypto.randomUUID(),
      clipId: clip.id,
      eventKey,
      ...(tokenId ? { tokenId } : {}),
      createdAt: Date.now()
    };
    await OBR.broadcast.sendMessage(AUDIO_EVENT_CHANNEL, event);
  }
}

export function initializeAudioPlayback(): void {
  if (initialized) return;
  initialized = true;
  if (typeof document !== "undefined" && !document.getElementById("cic-audio-unlock-widget")) {
    const widget = document.createElement("div");
    widget.id = "cic-audio-unlock-widget";
    widget.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:2147482000;display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid #8d6a3d;border-radius:8px;background:rgba(20,16,13,.96);color:#ead8bc;font:12px Inter,sans-serif;box-shadow:0 5px 20px #0008";
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "🔊 Habilitar áudio";
    button.style.cssText = "border:1px solid #b88745;border-radius:5px;padding:7px 10px;background:#3a2919;color:#f2d29a;font-weight:700;cursor:pointer";
    button.addEventListener("click", unlockLocalAudio);
    const status = document.createElement("span");
    status.id = "cic-audio-unlock-status";
    status.textContent = "Interação inicial necessária";
    status.style.cssText = "max-width:220px;color:#b9a98f;font-size:11px";
    widget.append(button, status);
    document.body.appendChild(widget);
  }
  OBR.broadcast.onMessage(AUDIO_EVENT_CHANNEL, event => {
    const incoming = event.data as CicatrizesAudioEvent;
    if (!incoming || typeof incoming.id !== "string" || playedEvents.has(incoming.id)) return;
    if (!audioEnabled) return;
    playedEvents.set(incoming.id, Date.now());
    if (playedEvents.size > 300) {
      const oldest = [...playedEvents.entries()].sort((a, b) => a[1] - b[1]).slice(0, 100);
      oldest.forEach(([id]) => playedEvents.delete(id));
    }
    const clip = library.find(item => item.id === incoming.clipId);
    if (clip?.enabled) playLocal(clip);
    else void loadAudioLibrary().then(items => {
      const found = items.find(item => item.id === incoming.clipId);
      if (found?.enabled) playLocal(found);
    }).catch(error => console.warn("[Cicatrizes Audio] Não foi possível carregar a biblioteca:", error));
  });
  OBR.room.onMetadataChange(meta => {
    library = normalizeAudioLibrary(meta[AUDIO_LIBRARY_KEY]);
  });
  void loadAudioLibrary().catch(error => console.warn("[Cicatrizes Audio] Biblioteca indisponível:", error));
}
