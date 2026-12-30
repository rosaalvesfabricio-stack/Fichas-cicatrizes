import OBR, { Item } from "@owlbear-rodeo/sdk";
import { AUDIO_EMITTER_META_KEY, AUDIO_ENABLED_STORAGE_KEY, initializeAudioPlayback, unlockLocalAudio, loadAudioLibrary, setAudioEnabled, updateSpatialAudio } from "./audio-system";

const EXT_ID = "com.rosaalvesfabricio.cicatrizes";
const SHEET_KEY = `${EXT_ID}/sheet`;
const ACCESS_KEY = `${EXT_ID}/edit-access-player-ids`;
const PRIMARY_KEY = `${EXT_ID}/primary-player-sheets`;
let role: "GM" | "PLAYER" = "PLAYER";
let playerId = "";
let primaryAssignments: Record<string, string> = {};
let sequence = 0;

async function refresh(items: Item[]): Promise<void> {
  const current = ++sequence;
  const emitters = items.filter(item => (item.layer === "NOTE" || item.layer === "CHARACTER") && item.metadata[AUDIO_EMITTER_META_KEY] !== undefined);
  const characters = items.filter(item => item.layer === "CHARACTER" && item.metadata[SHEET_KEY]);
  if (!emitters.length || !characters.length) {
    updateSpatialAudio([]);
    return;
  }

  let listener: Item | undefined;
  if (role === "GM") {
    const selected = await OBR.player.getSelection();
    listener = characters.find(item => selected?.includes(item.id)) || characters[0];
  } else {
    const assignedId = primaryAssignments[playerId] || "";
    listener = characters.find(item => item.id === assignedId)
      || characters.find(item => item.createdUserId === playerId)
      || characters.find(item => {
        const grants = item.metadata[ACCESS_KEY];
        return Array.isArray(grants) && grants.includes(playerId);
      })
      || characters[0];
  }

  if (!listener) {
    updateSpatialAudio([]);
    return;
  }

  const spatial = await Promise.all(emitters.map(async item => {
    const config = item.metadata[AUDIO_EMITTER_META_KEY] as {
      clipId?: string; range?: number; fadeStart?: number; volume?: number; enabled?: boolean;
    } | undefined;
    if (!config?.clipId || config.enabled === false) return null;
    const distance = Number(await OBR.scene.grid.getDistance(listener!.position, item.position));
    return {
      id: item.id,
      clipId: config.clipId,
      distance,
      range: Number(config.range) || 10,
      fadeStart: Number(config.fadeStart) || 0,
      volume: Number.isFinite(Number(config.volume)) ? Number(config.volume) : 1
    };
  }));
  if (current === sequence) {
    updateSpatialAudio(spatial.filter((item): item is NonNullable<typeof item> => Boolean(item)));
  }
}

async function start(): Promise<void> {
  if (!OBR.isAvailable) return;
  await OBR.onReady(async () => {
    role = await OBR.player.getRole();
    playerId = await OBR.player.getId();
    const meta = await OBR.room.getMetadata();
    primaryAssignments = (meta[PRIMARY_KEY] || {}) as Record<string, string>;

    initializeAudioPlayback();
    unlockLocalAudio();
    await loadAudioLibrary();
    window.addEventListener("storage", event => {
      if (event.key !== AUDIO_ENABLED_STORAGE_KEY) return;
      setAudioEnabled(event.newValue !== "false");
      if (event.newValue !== "false") void OBR.scene.items.getItems().then(refresh);
    });
    const initialItems = await OBR.scene.items.getItems();
    void refresh(initialItems);
    OBR.scene.items.onChange(items => void refresh(items));
    OBR.room.onMetadataChange(next => {
      const assignments = next[PRIMARY_KEY];
      if (assignments && typeof assignments === "object" && !Array.isArray(assignments)) {
        primaryAssignments = assignments as Record<string, string>;
      }
      void loadAudioLibrary().then(() => OBR.scene.items.getItems()).then(refresh)
        .catch(error => console.warn("[Cicatrizes Audio] Falha ao atualizar dados compartilhados:", error));
    });

    // Tentativa silenciosa. Se o navegador exigir gesto, a primeira interação
    // normal com esta janela libera o áudio, sem botão extra de confirmação.
    document.dispatchEvent(new Event("cicatrizes-audio-ready"));
  });
}

void start().catch(error => console.error("[Cicatrizes Audio] Falha ao iniciar o reprodutor persistente:", error));
