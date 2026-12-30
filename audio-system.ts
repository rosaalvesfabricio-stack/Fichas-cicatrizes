import OBR from "@owlbear-rodeo/sdk";

const EXT_ID = "com.rosaalvesfabricio.cicatrizes";
export const AUDIO_LIBRARY_KEY = `${EXT_ID}/audio-library-v1`;
export const AUDIO_EVENT_CHANNEL = `${EXT_ID}/audio-event-v1`;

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

const playedEvents = new Map<string, number>();
const activeAudio = new Map<string, HTMLAudioElement>();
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
  statusListener = listener;
  listener(unlocked, unlocked ? "Áudio liberado neste navegador." : "Clique em Habilitar áudio para liberar a reprodução.");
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
      window.setTimeout(() => void context.close(), 1000);
    }).catch(() => statusListener?.(false, "O navegador ainda bloqueou o áudio. Tente novamente."));
    return;
  }
  const probe = new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAIARKwAABCxAgAEABAAZGF0YQAAAAA=");
  probe.muted = true;
  void probe.play().then(() => { probe.pause(); unlocked = true; statusListener?.(true, "Áudio liberado neste navegador."); })
    .catch(() => statusListener?.(false, "O navegador ainda bloqueou o áudio. Tente novamente."));
}

export function testAudioClip(clipId: string): void {
  const clip = library.find(item => item.id === clipId);
  if (clip) playLocal(clip);
}

function playLocal(clip: CicatrizesAudioClip): void {
  if (!unlocked) {
    statusListener?.(false, "Interaja com Habilitar áudio antes de reproduzir sons.");
    return;
  }
  const previous = activeAudio.get(clip.id);
  if (previous) {
    previous.pause();
    previous.currentTime = 0;
  }
  const audio = new Audio(clip.url);
  audio.preload = "auto";
  audio.volume = Math.max(0, Math.min(1, clip.volume));
  audio.loop = clip.loop;
  audio.addEventListener("error", () => statusListener?.(unlocked, `Falha ao carregar “${clip.name}”. Verifique se a URL aponta para um arquivo de áudio público.`), { once: true });
  activeAudio.set(clip.id, audio);
  void audio.play().catch(error => {
    statusListener?.(false, error instanceof Error ? error.message : "O navegador bloqueou a reprodução.");
  });
}

export function stopLocalAudio(clipId?: string): void {
  const entries = clipId ? [[clipId, activeAudio.get(clipId)] as const] : [...activeAudio.entries()];
  for (const [id, audio] of entries) {
    if (!audio) continue;
    audio.pause();
    audio.currentTime = 0;
    activeAudio.delete(id);
  }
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
  OBR.broadcast.onMessage(AUDIO_EVENT_CHANNEL, event => {
    const incoming = event.data as CicatrizesAudioEvent;
    if (!incoming || typeof incoming.id !== "string" || playedEvents.has(incoming.id)) return;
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
