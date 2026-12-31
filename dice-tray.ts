import { parseAndRollDice } from "./character";

export type DiceTrayRoll = {
  formula: string;
  rolls: number[];
  total: number;
};

type DiceTrayHistoryEntry = DiceTrayRoll & {
  id: string;
  at: number;
  sentToTable: boolean;
};

const STORAGE_DICE_TRAY_HISTORY = "cicatrizes_dice_tray_history_v1";
const MAX_HISTORY = 20;
const ALLOWED_FACES = [4, 6, 8, 10, 12, 20, 100] as const;

function escapeDiceHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function loadHistory(): DiceTrayHistoryEntry[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_DICE_TRAY_HISTORY) || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry): entry is DiceTrayHistoryEntry =>
        Boolean(entry) &&
        typeof entry.id === "string" &&
        typeof entry.formula === "string" &&
        Number.isFinite(Number(entry.total)) &&
        Array.isArray(entry.rolls) &&
        Number.isFinite(Number(entry.at))
      )
      .slice(0, MAX_HISTORY)
      .map(entry => ({
        id: entry.id,
        formula: entry.formula,
        total: Number(entry.total),
        rolls: entry.rolls.map(Number).filter(Number.isFinite),
        at: Number(entry.at),
        sentToTable: Boolean(entry.sentToTable)
      }));
  } catch {
    return [];
  }
}

function saveHistory(history: DiceTrayHistoryEntry[]) {
  try {
    localStorage.setItem(STORAGE_DICE_TRAY_HISTORY, JSON.stringify(history.slice(0, MAX_HISTORY)));
  } catch {
    // Armazenamento indisponível: o histórico continua apenas em memória.
  }
}

function clampInteger(raw: string | null | undefined, min: number, max: number, fallback: number): number {
  const parsed = Number.parseInt(String(raw ?? ""), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function buildFormula(count: number, sides: number, modifier: number): string {
  const mod = modifier > 0 ? `+${modifier}` : modifier < 0 ? String(modifier) : "";
  return `${count}d${sides}${mod}`;
}

function formatTime(at: number): string {
  try {
    return new Date(at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

/**
 * Bandeja de dados da mesa: dados rápidos (d4 a d100), fórmula livre, histórico
 * local persistente e repetição de rolagens. Quando "Registrar na mesa" está
 * marcado, a rolagem é encaminhada ao mesmo fluxo das demais rolagens da ficha
 * (histórico da sala, transmissão e Discord).
 */
export function initDiceTray(options: {
  onRoll: (result: DiceTrayRoll) => void | Promise<void>;
}): { open: () => void; close: () => void } {
  const modal = document.getElementById("dice-tray-modal");
  const openButton = document.getElementById("btn-dice-tray");
  const closeButton = document.getElementById("dice-tray-close");
  const facesContainer = document.getElementById("dice-tray-faces");
  const countInput = document.getElementById("dice-tray-count") as HTMLInputElement | null;
  const modInput = document.getElementById("dice-tray-mod") as HTMLInputElement | null;
  const formulaInput = document.getElementById("dice-tray-formula") as HTMLInputElement | null;
  const rollButton = document.getElementById("dice-tray-roll");
  const resultEl = document.getElementById("dice-tray-result");
  const historyEl = document.getElementById("dice-tray-history");
  const clearHistoryButton = document.getElementById("dice-tray-clear-history");
  const sendToTableInput = document.getElementById("dice-tray-send-table") as HTMLInputElement | null;

  let history = loadHistory();

  const isOpen = () => Boolean(modal && !modal.classList.contains("hidden"));

  const open = () => {
    if (!modal) return;
    modal.classList.remove("hidden");
    renderHistory();
    window.setTimeout(() => {
      formulaInput?.focus();
      formulaInput?.select();
    }, 0);
  };

  const close = () => {
    modal?.classList.add("hidden");
  };

  const readControls = () => {
    const count = clampInteger(countInput?.value, 1, 50, 1);
    const modifier = clampInteger(modInput?.value, -999, 999, 0);
    return { count, modifier };
  };

  const syncFormulaFromControls = (sides: number) => {
    const { count, modifier } = readControls();
    if (countInput) countInput.value = String(count);
    if (modInput) modInput.value = String(modifier);
    if (formulaInput) formulaInput.value = buildFormula(count, sides, modifier);
  };

  const showError = (message: string) => {
    if (!resultEl) return;
    resultEl.innerHTML = `<p class="dice-tray-error" role="alert">${escapeDiceHtml(message)}</p>`;
  };

  const renderResult = (entry: DiceTrayHistoryEntry) => {
    if (!resultEl) return;
    const dice = entry.rolls.map(value => `<span class="die-pill">${value}</span>`).join("");
    resultEl.innerHTML = `
      <div class="dice-result-head">
        <span class="dice-result-label">RESULTADO</span>
        <span class="dice-result-formula">${escapeDiceHtml(entry.formula)}</span>
      </div>
      <div class="dice-result-total" aria-label="Total rolado">${entry.total}</div>
      <div class="dice-result-dice">${dice}</div>
      <p class="dice-result-note">${entry.sentToTable ? "Rolagem registrada na mesa (histórico, transmissão e Discord)." : "Rolagem apenas local — não registrada na mesa."}</p>
    `;
  };

  const renderHistory = () => {
    if (!historyEl) return;
    if (!history.length) {
      historyEl.innerHTML = `<p class="section-sub dice-history-empty">Nenhuma rolagem na bandeja ainda. Clique em um dado ou digite uma fórmula acima.</p>`;
      return;
    }
    historyEl.innerHTML = history
      .map(entry => `
        <div class="dice-history-row">
          <div class="dice-history-info">
            <strong>${escapeDiceHtml(entry.formula)}</strong>
            <span class="dice-history-total">${entry.total}</span>
            <small>${escapeDiceHtml(formatTime(entry.at))}${entry.sentToTable ? " • mesa" : " • local"}</small>
          </div>
          <button type="button" class="btn btn-dark dice-history-repeat" data-repeat-formula="${escapeDiceHtml(entry.formula)}" title="Rolar ${escapeDiceHtml(entry.formula)} novamente">↻ Repetir</button>
        </div>
      `)
      .join("");
  };

  const performRoll = (rawFormula: string | null | undefined) => {
    const raw = String(rawFormula || "").trim();
    if (!raw) {
      showError("Digite uma fórmula, como 2d6+3, ou clique em um dado para rolar.");
      return;
    }
    const result = parseAndRollDice(raw);
    if (!result) {
      showError("Fórmula inválida. Use NdM com dados de 4, 6, 8, 10, 12, 20 ou 100 lados (1 a 50 dados). Ex.: 2d6+3");
      return;
    }
    const sentToTable = sendToTableInput ? sendToTableInput.checked : true;
    const entry: DiceTrayHistoryEntry = {
      id: `tray_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      formula: result.clean,
      rolls: result.rolls,
      total: result.total,
      at: Date.now(),
      sentToTable
    };
    history = [entry, ...history].slice(0, MAX_HISTORY);
    saveHistory(history);
    renderResult(entry);
    renderHistory();
    if (formulaInput) formulaInput.value = result.clean;
    if (sentToTable) {
      void options.onRoll({ formula: result.clean, rolls: result.rolls, total: result.total });
    }
  };

  openButton?.addEventListener("click", () => {
    if (isOpen()) close();
    else open();
  });
  closeButton?.addEventListener("click", close);
  modal?.addEventListener("click", event => {
    if (event.target === modal) close();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && isOpen()) close();
  });

  let lastSides = 20;

  facesContainer?.addEventListener("click", event => {
    const button = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>("[data-sides]");
    if (!button) return;
    const sides = Number(button.dataset.sides);
    if (!ALLOWED_FACES.includes(sides as (typeof ALLOWED_FACES)[number])) return;
    lastSides = sides;
    syncFormulaFromControls(sides);
    performRoll(formulaInput?.value || buildFormula(readControls().count, sides, readControls().modifier));
  });

  const handleControlChange = () => {
    const formula = formulaInput?.value.trim() || "";
    const match = formula.match(/^\d+d(4|6|8|10|12|20|100)([+-]\d+)?$/i);
    if (match) lastSides = Number(match[1]);
    syncFormulaFromControls(lastSides);
  };
  countInput?.addEventListener("input", handleControlChange);
  modInput?.addEventListener("input", handleControlChange);

  rollButton?.addEventListener("click", () => performRoll(formulaInput?.value));
  formulaInput?.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();
      performRoll(formulaInput.value);
    }
  });

  historyEl?.addEventListener("click", event => {
    const button = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>("[data-repeat-formula]");
    if (!button) return;
    const formula = button.dataset.repeatFormula || "";
    if (formulaInput) formulaInput.value = formula;
    performRoll(formula);
  });

  clearHistoryButton?.addEventListener("click", () => {
    history = [];
    saveHistory(history);
    renderHistory();
  });

  return { open, close };
}
