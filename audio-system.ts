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
export const AUDIO_ENABLED_STORAGE_KEY = "cicatrizes_audio_enabled_v1";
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
  if (unlocked) return;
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
      statusListener?.(true, "Áudio liberado automaticamente neste navegador.");
      window.setTimeout(() => void context.close(), 1000);
    }).catch(() => statusListener?.(false, "O navegador bloqueou a reprodução automática; interaja com a mesa para liberar."));
    return;
  }
  const probe = new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAABCxAgAEABAAZGF0YQAAAAA=");
  probe.muted = true;
  void probe.play().then(() => { probe.pause(); unlocked = true; statusListener?.(true, "Áudio liberado automaticamente neste navegador."); })
    .catch(() => statusListener?.(false, "O navegador bloqueou a reprodução automática; interaja com a mesa para liberar."));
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
  // A liberação é tentada automaticamente; não há botão de confirmação.
  // A primeira interação normal com a janela do reprodutor satisfaz a política
  // de autoplay dos navegadores que exigem gesto do usuário.
  if (typeof document !== "undefined") {
    const unlockFromInteraction = () => {
      unlockLocalAudio();
      if (unlocked) {
        document.removeEventListener("pointerdown", unlockFromInteraction);
        document.removeEventListener("keydown", unlockFromInteraction);
      }
    };
    document.addEventListener("pointerdown", unlockFromInteraction, { passive: true });
    document.addEventListener("keydown", unlockFromInteraction);
    window.addEventListener("focus", () => { if (!unlocked) unlockLocalAudio(); });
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
