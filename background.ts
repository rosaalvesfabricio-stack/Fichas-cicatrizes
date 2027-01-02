import OBR from "@owlbear-rodeo/sdk";
import { focusOwnTokenFromOwlbear } from "./focus-token";
import { startPressurePlateDragController } from "./pressure-plate-drag";

const EXT_ID = "com.rosaalvesfabricio.cicatrizes";
const FOCUS_ACTION_ID = `${EXT_ID}/focus-own-token`;
const COMPACT_LEFT_ACTION_ID = `${EXT_ID}/toggle-compact-left`;
const COMPACT_LEFT_COMMAND_CHANNEL = `${EXT_ID}/compact-left-command`;
const COMPACT_LEFT_STATE_KEY = "cicatrizes_compact_left_open_v1";
const MAIN_SHEET_STATE_KEY = "cicatrizes_main_sheet_open_v1";
const ICON_URL = new URL("./icon.svg?v=0.23.19", window.location.href).href;
const SHORTCUT_DEBOUNCE_MS = 180;
const COMPACT_SHORTCUT_DEBOUNCE_MS = 240;

let lastShortcutAt = 0;
let lastCompactShortcutAt = 0;

async function runFocusShortcut(): Promise<void> {
  const result = await focusOwnTokenFromOwlbear();
  if (result.ok) return;
  if (result.reason === "no-token") {
    try {
      await OBR.notification.show("Nenhum token seu está disponível na cena.", "WARNING");
    } catch {
      // Ignora notificações indisponíveis.
    }
  }
}

function triggerFocusShortcut(): void {
  const now = Date.now();
  if (now - lastShortcutAt < SHORTCUT_DEBOUNCE_MS) return;
  lastShortcutAt = now;
  void runFocusShortcut();
}

function readLocalFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

async function toggleCompactLeftFromBackground(): Promise<void> {
  const compactOpen = readLocalFlag(COMPACT_LEFT_STATE_KEY);
  if (compactOpen) {
    // A janela compacta está aberta: ela mesma reabre a ficha principal e se fecha.
    try {
      await OBR.broadcast.sendMessage(
        COMPACT_LEFT_COMMAND_CHANNEL,
        { cmd: "toggle-compact-left", target: "main", at: Date.now() },
        { destination: "LOCAL" }
      );
    } catch (error) {
      console.warn("[Cicatrizes] Não foi possível voltar para a ficha principal:", error);
    }
    return;
  }
  let mainOpen = readLocalFlag(MAIN_SHEET_STATE_KEY);
  if (!mainOpen) {
    try {
      mainOpen = Boolean(await OBR.action.isOpen());
    } catch {
      mainOpen = false;
    }
  }
  if (!mainOpen) {
    // Nenhuma janela da ficha aberta: Shift+Espaço abre a ficha principal.
    try {
      await OBR.action.open();
    } catch (error) {
      console.warn("[Cicatrizes] Não foi possível abrir a ficha pelo atalho Shift+Espaço:", error);
    }
    return;
  }
  // A ficha principal aberta recebe o comando e troca para a compacta à esquerda.
  try {
    await OBR.broadcast.sendMessage(
      COMPACT_LEFT_COMMAND_CHANNEL,
      { cmd: "toggle-compact-left", target: "compact", at: Date.now() },
      { destination: "LOCAL" }
    );
  } catch (error) {
    console.warn("[Cicatrizes] Não foi possível alternar a ficha compacta à esquerda:", error);
  }
}

function triggerCompactLeftShortcut(): void {
  const now = Date.now();
  if (now - lastCompactShortcutAt < COMPACT_SHORTCUT_DEBOUNCE_MS) return;
  lastCompactShortcutAt = now;
  void toggleCompactLeftFromBackground();
}

/*
 * A página de fundo fica viva enquanto a extensão está ativa, mesmo com o
 * painel da ficha fechado. O ToolAction com shortcut é resolvido pela própria
 * janela do Owlbear, então Espaço (focar token) e Shift+Espaço (alternar ficha
 * compacta à esquerda) funcionam com o foco no mapa ou em qualquer ferramenta.
 * Quando o foco está dentro do painel, o keydown local de main.ts continua
 * atendendo aos atalhos.
 */
OBR.onReady(async () => {
  // v0.23.19: o arraste seguro das placas de pressão vive aqui, na página de
  // fundo persistente, para continuar ativo mesmo com a ficha fechada e
  // atender tanto a ferramenta Mover quanto a Selecionar.
  startPressurePlateDragController();

  try {
    await OBR.tool.createAction({
      id: FOCUS_ACTION_ID,
      shortcut: "Space",
      icons: [
        {
          icon: ICON_URL,
          label: "Focar meu token (Espaço)"
        }
      ],
      onClick: () => {
        triggerFocusShortcut();
      }
    });
  } catch (error) {
    console.warn("[Cicatrizes] Não foi possível registrar o atalho global de foco no token:", error);
  }

  try {
    await OBR.tool.createAction({
      id: COMPACT_LEFT_ACTION_ID,
      shortcut: "Shift+Space",
      icons: [
        {
          icon: ICON_URL,
          label: "Abrir ou fechar a ficha compacta à esquerda (Shift+Espaço)"
        }
      ],
      onClick: () => {
        triggerCompactLeftShortcut();
      }
    });
  } catch (error) {
    console.warn("[Cicatrizes] Não foi possível registrar o atalho global da ficha compacta à esquerda:", error);
  }
});
