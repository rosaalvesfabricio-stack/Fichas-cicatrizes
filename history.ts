/**
 * Histórico de edições da ficha (desfazer/refazer) — v0.23.0.
 *
 * Mantém as últimas N versões (snapshots serializados em JSON) por token/grupo.
 * Módulo puro, sem dependências do SDK, para ser testado isoladamente.
 */

export interface HistoryEntry {
  label: string;
  snapshot: string;
  at: number;
}

export class HistoryStack {
  private past: HistoryEntry[] = [];
  private future: HistoryEntry[] = [];
  private present: HistoryEntry | null = null;
  public readonly limit: number;

  constructor(limit = 30) {
    this.limit = Math.max(2, Math.floor(limit) || 30);
  }

  /**
   * Registra um novo estado atual. Se o snapshot for igual ao estado atual,
   * nada é feito (evita passos duplicados). Retorna true quando registrou.
   */
  record(label: string, snapshot: string, at = Date.now()): boolean {
    if (!snapshot) return false;
    if (this.present) {
      if (this.present.snapshot === snapshot) return false;
      this.past.push(this.present);
      if (this.past.length > this.limit) this.past = this.past.slice(this.past.length - this.limit);
    }
    this.present = { label: String(label || "Edição"), snapshot, at };
    this.future = [];
    return true;
  }

  /** Define o estado atual sem gerar passo de histórico (ex.: carga inicial). */
  reset(label: string, snapshot: string, at = Date.now()): void {
    this.past = [];
    this.future = [];
    this.present = snapshot ? { label: String(label || "Inicial"), snapshot, at } : null;
  }

  canUndo(): boolean {
    return this.past.length > 0;
  }

  canRedo(): boolean {
    return this.future.length > 0;
  }

  /** Rótulo da edição atual (a que será desfeita). */
  undoLabel(): string {
    return this.past.length && this.present ? this.present.label : "";
  }

  /** Rótulo da edição guardada para refazer. */
  redoLabel(): string {
    return this.future.length ? this.future[this.future.length - 1].label : "";
  }

  /**
   * Desfaz: retorna o snapshot anterior (e guarda o atual para refazer).
   * O rótulo do retorno é o da edição desfeita, para mensagens ao usuário.
   */
  undo(at = Date.now()): HistoryEntry | null {
    const previous = this.past.pop();
    if (!previous) return null;
    const undone = this.present;
    if (this.present) this.future.push({ ...this.present, at });
    this.present = { ...previous, at };
    return undone ? { ...previous, label: undone.label, at } : { ...previous, at };
  }

  /** Refaz: retorna o próximo snapshot (rótulo da edição refeita). */
  redo(at = Date.now()): HistoryEntry | null {
    const next = this.future.pop();
    if (!next) return null;
    if (this.present) this.past.push(this.present);
    this.present = { ...next, at };
    return { ...next, at };
  }

  current(): HistoryEntry | null {
    return this.present ? { ...this.present } : null;
  }

  sizes(): { past: number; future: number } {
    return { past: this.past.length, future: this.future.length };
  }

  clear(): void {
    this.past = [];
    this.future = [];
    this.present = null;
  }
}

/** Agrupa o histórico em mapas independentes por chave (token/grupo). */
export class HistoryRegistry {
  private stacks = new Map<string, HistoryStack>();
  public readonly limit: number;

  constructor(limit = 30) {
    this.limit = limit;
  }

  stack(key: string): HistoryStack {
    const normalized = String(key || "local");
    let stack = this.stacks.get(normalized);
    if (!stack) {
      stack = new HistoryStack(this.limit);
      this.stacks.set(normalized, stack);
    }
    return stack;
  }

  keys(): string[] {
    return Array.from(this.stacks.keys());
  }

  clear(key?: string): void {
    if (key === undefined) this.stacks.clear();
    else this.stacks.delete(String(key || "local"));
  }
}
