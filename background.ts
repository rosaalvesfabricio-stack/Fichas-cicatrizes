import OBR from "@owlbear-rodeo/sdk";
import { focusOwnTokenFromOwlbear } from "./focus-token";

const EXT_ID = "com.rosaalvesfabricio.cicatrizes";
const FOCUS_ACTION_ID = `${EXT_ID}/focus-own-token`;
const ICON_URL = new URL("./icon.svg?v=0.23.7", window.location.href).href;
const SHORTCUT_DEBOUNCE_MS = 180;

let lastShortcutAt = 0;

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

/*
 * A página de fundo fica viva enquanto a extensão está ativa, mesmo com o
 * painel da ficha fechado. O ToolAction com shortcut é resolvido pela própria
 * janela do Owlbear, então Espaço funciona com o foco no mapa ou em qualquer
 * ferramenta. Quando o foco está dentro do painel, o keydown local de main.ts
 * continua atendendo ao atalho.
 */
OBR.onReady(async () => {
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
});
