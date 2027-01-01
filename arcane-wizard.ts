import type { MagicEntry } from "./character";

/**
 * Assistente de criação de Fórmulas Arcanas.
 *
 * Funciona como o assistente de personagem: rascunho em etapas, navegação
 * livre entre passos já visitados, revisão antes de aplicar e cancelar sem
 * alterar a ficha. Ao concluir, devolve uma MagicEntry completa (tipo Arcana)
 * para ser adicionada ao grimório.
 */

const ARCANE_STEPS = [
  { id: "identity", title: "Identidade da Fórmula", short: "Identidade" },
  { id: "sigils", title: "Sigilos", short: "Sigilos" },
  { id: "runes", title: "Runas", short: "Runas" },
  { id: "effect", title: "Efeito e Parâmetros", short: "Efeito" },
  { id: "tuning", title: "Dificuldade, PPD e Custo", short: "Ajustes" },
  { id: "review", title: "Revisão da Fórmula", short: "Revisão" }
] as const;

const LAST_ARCANE_STEP = ARCANE_STEPS.length - 1;

const ARCANE_SCHOOLS = [
  "Evocação",
  "Abjuração",
  "Adivinhação",
  "Ilusão",
  "Encantamento",
  "Conjuração",
  "Necromancia",
  "Transmutação",
  "Piromancia",
  "Criomancia",
  "Electromancia",
  "Geomancia",
  "Aeromancia",
  "Hidromancia",
  "Outra / personalizada"
];

const ARCANE_CIRCLES = ["1º Círculo", "2º Círculo", "3º Círculo", "4º Círculo", "5º Círculo", "Grimório Mundano", "Outro / personalizado"];

const COMMON_SIGILS = [
  "fogo",
  "água",
  "ar",
  "terra",
  "ferro",
  "pele",
  "carne",
  "sangue",
  "ossos",
  "vento",
  "som",
  "luz",
  "sombra",
  "pedra",
  "madeira",
  "planta",
  "gelo",
  "raio",
  "veneno",
  "espírito",
  "éter"
];

const COMMON_RUNES = [
  "Mover",
  "Moldar",
  "Aumentar",
  "Diminuir",
  "Criar",
  "Destruir",
  "Proteger",
  "Curar",
  "Ferir",
  "Iluminar",
  "Ocultar",
  "Revelar",
  "Controlar",
  "Invocar",
  "Banir",
  "Parar",
  "Acelerar",
  "Transformar"
];

interface ArcaneWizardState {
  step: number;
  name: string;
  magicClass: string;
  circle: string;
  alphabet: string;
  source: string;
  sigils: Record<string, number>;
  customSigils: string[];
  customSigilText: string;
  runes: Record<string, number>;
  customRunes: string[];
  customRuneText: string;
  effect: string;
  damage: string;
  damageType: string;
  range: string;
  area: string;
  duration: string;
  castingTime: string;
  preparationTime: string;
  targets: string;
  resistance: string;
  components: string;
  gestures: string;
  words: string;
  maintenance: string;
  requirements: string;
  limitations: string;
  difficulty: string;
  ppd: string;
  formulaCost: string;
  notes: string;
  notice: string;
}

export interface ArcaneWizardInfo {
  arcaneSkillTotal: number;
  formulasUsed: number;
  formulasMax: number;
  edu: number;
  sigilsCurrent: number;
  sigilsMax: number;
}

export interface ArcaneWizardOptions {
  getInfo: () => ArcaneWizardInfo;
  onCreate: (magic: MagicEntry) => void;
}

function escA(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function normalizeKey(value: string): string {
  return String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function clampInt(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function buildInitialState(): ArcaneWizardState {
  return {
    step: 0,
    name: "",
    magicClass: "Evocação",
    circle: "1º Círculo",
    alphabet: "Ocidental Antigo",
    source: "",
    sigils: {},
    customSigils: [],
    customSigilText: "",
    runes: {},
    customRunes: [],
    customRuneText: "",
    effect: "",
    damage: "",
    damageType: "",
    range: "",
    area: "",
    duration: "",
    castingTime: "5 s",
    preparationTime: "",
    targets: "",
    resistance: "",
    components: "",
    gestures: "",
    words: "",
    maintenance: "",
    requirements: "",
    limitations: "",
    difficulty: "",
    ppd: "",
    formulaCost: "",
    notes: "",
    notice: ""
  };
}

function totalCount(map: Record<string, number>): number {
  return Object.values(map).reduce((acc, value) => acc + Math.max(0, Math.floor(Number(value) || 0)), 0);
}

function buildComponentList(map: Record<string, number>, custom: string[]): Array<{ name: string; count: number }> {
  const names = new Set<string>([...custom, ...Object.keys(map)]);
  return Array.from(names)
    .map((name) => ({ name, count: Math.max(0, Math.floor(Number(map[name]) || 0)) }))
    .filter((entry) => entry.count > 0);
}

function formatComponentPhrase(list: Array<{ name: string; count: number }>, singular: string, plural: string): string {
  if (!list.length) return "";
  const parts = list.map((entry) => `${entry.count} ${entry.count === 1 ? singular : plural} de ${entry.name}`);
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`;
}

function buildFormulaText(state: ArcaneWizardState): string {
  const sigilText = formatComponentPhrase(buildComponentList(state.sigils, state.customSigils), "sigilo", "sigilos");
  const runeText = formatComponentPhrase(buildComponentList(state.runes, state.customRunes), "runa", "runas");
  return [sigilText, runeText].filter(Boolean).join(" e ");
}

function suggestDifficulty(state: ArcaneWizardState): number {
  const components = totalCount(state.sigils) + totalCount(state.runes);
  return -Math.round((20 + 10 * components) / 5) * 5;
}

function suggestPPD(state: ArcaneWizardState): number {
  const components = totalCount(state.sigils) + totalCount(state.runes);
  if (components <= 0) return 0;
  return Math.round(components * 2.5);
}

function formatSigned(value: number): string {
  return value > 0 ? `+${value}` : String(value);
}

function buildMagicEntry(state: ArcaneWizardState): MagicEntry {
  const sigilList = buildComponentList(state.sigils, state.customSigils);
  const runeList = buildComponentList(state.runes, state.customRunes);
  const totalSigils = totalCount(state.sigils);
  const totalRunes = totalCount(state.runes);
  const difficulty = state.difficulty.trim() || formatSigned(suggestDifficulty(state));
  const ppd = state.ppd.trim() || (suggestPPD(state) > 0 ? String(suggestPPD(state)) : "");
  const damage = [state.damage.trim(), state.damageType.trim()].filter(Boolean).join(" — ");
  const cost =
    state.formulaCost.trim() ||
    (totalSigils > 0 ? `${totalSigils} ${totalSigils === 1 ? "Sigilo" : "Sigilos"}` : "Fórmula arcana");
  const sigilsText = formatComponentPhrase(sigilList, "sigilo", "sigilos");
  const runesText = formatComponentPhrase(runeList, "runa", "runas");
  return {
    id: `mg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: state.name.trim(),
    type: "Arcana",
    cost,
    effect: state.effect.trim(),
    magicClass: state.magicClass.trim(),
    circle: state.circle.trim(),
    castingTime: state.castingTime.trim(),
    preparationTime: state.preparationTime.trim(),
    range: state.range.trim(),
    area: state.area.trim(),
    duration: state.duration.trim(),
    targets: state.targets.trim(),
    sigils: sigilsText + (ppd ? ` • PPD ${ppd}` : ""),
    runes: runesText,
    elements: sigilList.map((entry) => entry.name).join(", "),
    damage,
    difficulty,
    resistance: state.resistance.trim(),
    components: state.components.trim(),
    gestures: state.gestures.trim(),
    words: state.words.trim() || state.alphabet.trim(),
    maintenance: state.maintenance.trim(),
    requirements: state.requirements.trim(),
    limitations: state.limitations.trim(),
    formula: buildFormulaText(state),
    notes: state.notes.trim() || (state.source.trim() ? `Fonte: ${state.source.trim()}` : ""),
    source: state.source.trim() || (state.alphabet.trim() ? `${state.alphabet.trim()}` : "")
  };
}

export function initArcaneWizard(options: ArcaneWizardOptions): { open: () => void; close: () => void } {
  const modal = document.getElementById("arcane-wizard-modal");
  const card = document.getElementById("arcane-wizard-card");
  let state: ArcaneWizardState | null = null;
  let lastRenderedStep = -1;

  const isOpen = () => Boolean(modal && !modal.classList.contains("hidden"));

  const close = () => {
    modal?.classList.add("hidden");
    state = null;
    lastRenderedStep = -1;
  };

  const open = () => {
    if (!modal || !card) return;
    state = buildInitialState();
    lastRenderedStep = -1;
    modal.classList.remove("hidden");
    render();
    window.setTimeout(() => {
      (card.querySelector("#arcane-name") as HTMLInputElement | null)?.focus();
    }, 0);
  };

  const renderComponentStep = (
    kind: "sigil" | "rune",
    title: string,
    description: string,
    icon: string,
    common: string[],
    map: Record<string, number>,
    custom: string[],
    customText: string,
    customField: "customSigilText" | "customRuneText"
  ): string => {
    const names = Array.from(new Set([...common, ...custom]));
    const total = totalCount(map);
    const cards = names
      .map((name) => {
        const count = Math.max(0, Math.floor(Number(map[name]) || 0));
        return `
          <div class="arcane-comp-card ${count > 0 ? "is-active" : ""}">
            <div class="arcane-comp-name">${escA(name)}</div>
            <div class="arcane-stepper">
              <button type="button" class="arcane-step-btn" data-action="comp-step" data-kind="${kind}" data-name="${escA(name)}" data-delta="-1" aria-label="Diminuir ${escA(name)}" ${count <= 0 ? "disabled" : ""}>−</button>
              <span class="arcane-step-count" aria-live="polite">${count}</span>
              <button type="button" class="arcane-step-btn" data-action="comp-step" data-kind="${kind}" data-name="${escA(name)}" data-delta="1" aria-label="Aumentar ${escA(name)}">+</button>
            </div>
          </div>
        `;
      })
      .join("");
    return `
      <section class="wizard-section">
        <h3>${icon} ${escA(title)}</h3>
        <p class="muted-desc">${escA(description)}</p>
        <div class="wizard-info-card"><p><strong>${total}</strong> ${kind === "sigil" ? "sigilo(s)" : "runa(s)"} selecionado(s) até agora. A fórmula precisa de pelo menos 1 ${kind === "sigil" ? "sigilo" : "runa"}.</p></div>
        <div class="arcane-comp-grid">${cards}</div>
        <div class="arcane-custom-row">
          <input type="text" id="arcane-custom-${kind}" data-arcane-text="${customField}" value="${escA(customText)}" placeholder="${kind === "sigil" ? "Outro sigilo (ex.: cristal)" : "Outra runa (ex.: Selar)"}" maxlength="40" />
          <button type="button" class="btn btn-dark" data-action="add-custom-comp" data-kind="${kind}">+ Adicionar ${kind === "sigil" ? "sigilo" : "runa"}</button>
        </div>
        ${total > 0 ? `<button type="button" class="btn btn-dark btn-mini" data-action="clear-comps" data-kind="${kind}">Limpar ${kind === "sigil" ? "sigilos" : "runas"}</button>` : ""}
      </section>
    `;
  };

  const renderStepBody = (): string => {
    if (!state) return "";
    const info = options.getInfo();
    const selectedSchool = state.magicClass;
    const selectedCircle = state.circle;
    switch (state.step) {
      case 0:
        return `
          <section class="wizard-section">
            <div class="wizard-info-card">
              <p><strong>Ficha atual:</strong> Arcano ${info.arcaneSkillTotal}% · fórmulas no grimório ${info.formulasUsed}/${info.formulasMax} · EDU ${info.edu} · Sigilos ${info.sigilsCurrent}/${info.sigilsMax}</p>
              <p class="muted-desc">A fórmula criada entra no grimório com todos os campos detalhados preenchidos. Os valores de dificuldade e PPD sugeridos são um ponto de partida — confirme com o Mestre.</p>
            </div>
            <div class="field-group">
              <label for="arcane-name">NOME DA FÓRMULA *</label>
              <input type="text" id="arcane-name" data-arcane-text="name" value="${escA(state.name)}" placeholder="Ex.: Lâmina de Cinzas" maxlength="80" />
            </div>
            <div class="arcane-form-grid">
              <div class="field-group">
                <label for="arcane-school">ESCOLA / CATEGORIA</label>
                <select id="arcane-school" data-arcane-text="magicClass">
                  ${ARCANE_SCHOOLS.map((value) => `<option value="${escA(value)}" ${selectedSchool === value ? "selected" : ""}>${escA(value)}</option>`).join("")}
                </select>
              </div>
              <div class="field-group">
                <label for="arcane-circle">CÍRCULO / GRAU</label>
                <select id="arcane-circle" data-arcane-text="circle">
                  ${ARCANE_CIRCLES.map((value) => `<option value="${escA(value)}" ${selectedCircle === value ? "selected" : ""}>${escA(value)}</option>`).join("")}
                </select>
              </div>
              <div class="field-group">
                <label for="arcane-alphabet">ALFABETO / IDIOMA</label>
                <input type="text" id="arcane-alphabet" data-arcane-text="alphabet" value="${escA(state.alphabet)}" placeholder="Ex.: Ocidental Antigo" maxlength="80" />
              </div>
              <div class="field-group">
                <label for="arcane-source">FONTE / REFERÊNCIA</label>
                <input type="text" id="arcane-source" data-arcane-text="source" value="${escA(state.source)}" placeholder="Ex.: criação própria, Grimório Mundano…" maxlength="100" />
              </div>
            </div>
            <div class="field-group">
              <label for="arcane-notes">OBSERVAÇÕES INICIAIS</label>
              <textarea id="arcane-notes" rows="3" data-arcane-text="notes" placeholder="Anotações livres, variações e detalhes definidos com o Mestre…">${escA(state.notes)}</textarea>
            </div>
          </section>
        `;
      case 1:
        return renderComponentStep(
          "sigil",
          "Sigilos (elemento / matéria)",
          "Escolha os sigilos que compõem a fórmula: fogo, sangue, pele, ferro, ar, ossos… A quantidade de cada sigilo entra na fórmula e sugere a dificuldade.",
          "🔣",
          COMMON_SIGILS,
          state.sigils,
          state.customSigils,
          state.customSigilText,
          "customSigilText"
        );
      case 2:
        return renderComponentStep(
          "rune",
          "Runas (ação / transformação)",
          "Escolha as runas que definem o que a fórmula faz: Mover, Moldar, Aumentar, Criar, Proteger…",
          "✍️",
          COMMON_RUNES,
          state.runes,
          state.customRunes,
          state.customRuneText,
          "customRuneText"
        );
      case 3:
        return `
          <section class="wizard-section">
            <h3>📝 Efeito e parâmetros da fórmula</h3>
            <p class="muted-desc">Descreva o que a fórmula faz e como se comporta na mesa. Você pode deixar campos em branco para completar depois.</p>
            <div class="field-group">
              <label for="arcane-effect">EFEITO / DESCRIÇÃO *</label>
              <textarea id="arcane-effect" rows="5" data-arcane-text="effect" placeholder="Ex.: dispara um raio de fogo de 2d4 de dano em um alvo a até 9 m…">${escA(state.effect)}</textarea>
            </div>
            <div class="arcane-form-grid">
              <div class="field-group">
                <label for="arcane-casting">TEMPO DE CONJURAÇÃO</label>
                <input type="text" id="arcane-casting" data-arcane-text="castingTime" value="${escA(state.castingTime)}" placeholder="Ex.: 5 s, 1 ação padrão" maxlength="80" />
              </div>
              <div class="field-group">
                <label for="arcane-prep">TEMPO DE PREPARAÇÃO / MEMORIZAÇÃO</label>
                <input type="text" id="arcane-prep" data-arcane-text="preparationTime" value="${escA(state.preparationTime)}" placeholder="Ex.: 1 hora de estudo" maxlength="80" />
              </div>
              <div class="field-group">
                <label for="arcane-range">ALCANCE / DISTÂNCIA</label>
                <input type="text" id="arcane-range" data-arcane-text="range" value="${escA(state.range)}" placeholder="Ex.: toque, 9 m, 36 m" maxlength="80" />
              </div>
              <div class="field-group">
                <label for="arcane-area">ÁREA / RAIO / VOLUME</label>
                <input type="text" id="arcane-area" data-arcane-text="area" value="${escA(state.area)}" placeholder="Ex.: 1,5 m, 200 m" maxlength="80" />
              </div>
              <div class="field-group">
                <label for="arcane-duration">DURAÇÃO</label>
                <input type="text" id="arcane-duration" data-arcane-text="duration" value="${escA(state.duration)}" placeholder="Ex.: instantâneo, 5 turnos, 1 hora" maxlength="80" />
              </div>
              <div class="field-group">
                <label for="arcane-targets">ALVOS / QUANTIDADE</label>
                <input type="text" id="arcane-targets" data-arcane-text="targets" value="${escA(state.targets)}" placeholder="Ex.: 1 criatura, todos na área" maxlength="80" />
              </div>
              <div class="field-group">
                <label for="arcane-damage">DANO / FÓRMULA</label>
                <input type="text" id="arcane-damage" data-arcane-text="damage" value="${escA(state.damage)}" placeholder="Ex.: 2d4, 1d8 + bônus" maxlength="80" />
              </div>
              <div class="field-group">
                <label for="arcane-damagetype">TIPO DE DANO</label>
                <input type="text" id="arcane-damagetype" data-arcane-text="damageType" value="${escA(state.damageType)}" placeholder="Ex.: fogo, perfurante, frio" maxlength="60" />
              </div>
              <div class="field-group">
                <label for="arcane-resistance">RESISTÊNCIA / TESTE OPOSITOR</label>
                <input type="text" id="arcane-resistance" data-arcane-text="resistance" value="${escA(state.resistance)}" placeholder="Ex.: Esquiva CD 10, Vigor -20" maxlength="100" />
              </div>
              <div class="field-group">
                <label for="arcane-components">COMPONENTES / MATERIAIS</label>
                <input type="text" id="arcane-components" data-arcane-text="components" value="${escA(state.components)}" placeholder="Ex.: pó de ferro, sangue" maxlength="120" />
              </div>
              <div class="field-group">
                <label for="arcane-gestures">GESTOS / MOVIMENTOS</label>
                <input type="text" id="arcane-gestures" data-arcane-text="gestures" value="${escA(state.gestures)}" placeholder="Ex.: dedos em pinça, círculo no ar" maxlength="120" />
              </div>
              <div class="field-group">
                <label for="arcane-words">PALAVRAS / IDIOMA / ALFABETO</label>
                <input type="text" id="arcane-words" data-arcane-text="words" value="${escA(state.words)}" placeholder="Ex.: uma palavra em Ocidental Antigo" maxlength="120" />
              </div>
              <div class="field-group">
                <label for="arcane-maintenance">MANUTENÇÃO / SUSTENTAÇÃO</label>
                <input type="text" id="arcane-maintenance" data-arcane-text="maintenance" value="${escA(state.maintenance)}" placeholder="Ex.: 1 sigilo por turno" maxlength="120" />
              </div>
              <div class="field-group">
                <label for="arcane-requirements">REQUISITOS / CONDIÇÕES</label>
                <input type="text" id="arcane-requirements" data-arcane-text="requirements" value="${escA(state.requirements)}" placeholder="Ex.: elemento presente no ambiente" maxlength="140" />
              </div>
            </div>
            <div class="field-group">
              <label for="arcane-limitations">LIMITES / RESTRIÇÕES</label>
              <textarea id="arcane-limitations" rows="2" data-arcane-text="limitations" placeholder="Ex.: não afeta criaturas sem sangue…">${escA(state.limitations)}</textarea>
            </div>
          </section>
        `;
      case 4: {
        const components = totalCount(state.sigils) + totalCount(state.runes);
        const suggested = suggestDifficulty(state);
        const suggestedPPD = suggestPPD(state);
        return `
          <section class="wizard-section">
            <h3>📐 Dificuldade, PPD e custo da fórmula</h3>
            <div class="wizard-info-card">
              <p><strong>Composição atual:</strong> ${escA(buildFormulaText(state) || "Nenhum sigilo ou runa selecionado ainda.")}</p>
              <p class="muted-desc">${components} componente(s) no total. Sugestão inicial: <strong>Dificuldade ${formatSigned(suggested)}</strong> e <strong>PPD ${suggestedPPD}</strong>. Ajuste livremente — o Mestre tem a palavra final.</p>
              <button type="button" class="btn btn-dark btn-mini" data-action="apply-suggestion">Usar sugestão (${formatSigned(suggested)} / PPD ${suggestedPPD})</button>
            </div>
            <div class="arcane-form-grid">
              <div class="field-group">
                <label for="arcane-difficulty">DIFICULDADE NO TESTE DE CONJURAÇÃO</label>
                <input type="text" id="arcane-difficulty" data-arcane-text="difficulty" value="${escA(state.difficulty)}" placeholder="Ex.: -65 (sugestão: ${formatSigned(suggested)})" maxlength="40" />
                <small>Modificador aplicado ao teste de Arcano. Negativo = mais difícil.</small>
              </div>
              <div class="field-group">
                <label for="arcane-ppd">PPD (POTÊNCIA / DANO)</label>
                <input type="text" id="arcane-ppd" data-arcane-text="ppd" value="${escA(state.ppd)}" placeholder="Ex.: 5 (sugestão: ${suggestedPPD})" maxlength="40" />
                <small>Valor indicado no livro para dano/cura; deixe em branco se não houver.</small>
              </div>
              <div class="field-group">
                <label for="arcane-cost">CUSTO EM FÓRMULAS</label>
                <input type="text" id="arcane-cost" data-arcane-text="formulaCost" value="${escA(state.formulaCost)}" placeholder="Ex.: 25 fórmulas" maxlength="60" />
                <small>Opcional. Sem preenchimento, usa a quantidade de Sigilos como custo.</small>
              </div>
            </div>
          </section>
        `;
      }
      default: {
        const magic = buildMagicEntry(state);
        const warnings: string[] = [];
        if (!state.name.trim()) warnings.push("A fórmula ainda não tem nome.");
        if (totalCount(state.sigils) <= 0) warnings.push("Nenhum sigilo selecionado — toda fórmula precisa de pelo menos 1 sigilo.");
        if (totalCount(state.runes) <= 0) warnings.push("Nenhuma runa selecionada — toda fórmula precisa de pelo menos 1 runa.");
        if (!state.effect.trim()) warnings.push("A descrição do efeito está vazia.");
        const infoRows: Array<[string, string]> = [
          ["ESCOLA / CÍRCULO", [state.magicClass, state.circle].filter(Boolean).join(" • ")],
          ["ALFABETO", state.alphabet],
          ["FÓRMULA", magic.formula || "—"],
          ["EFEITO", state.effect || "—"],
          ["TEMPO / ALCANCE / ÁREA", [state.castingTime, state.range, state.area].filter(Boolean).join(" • ") || "—"],
          ["DURAÇÃO / ALVOS", [state.duration, state.targets].filter(Boolean).join(" • ") || "—"],
          ["DANO", magic.damage || "—"],
          ["DIFICULDADE / PPD", `${magic.difficulty || "—"}${state.ppd.trim() || suggestPPD(state) > 0 ? ` • PPD ${state.ppd.trim() || suggestPPD(state)}` : ""}`],
          ["CUSTO", magic.cost],
          ["FONTE", state.source || "—"]
        ];
        return `
          <section class="wizard-section">
            ${warnings.length
              ? `<div class="wizard-warning" role="status"><strong>Pontos de atenção:</strong><ul>${warnings.map((warning) => `<li>${escA(warning)}</li>`).join("")}</ul></div>`
              : `<div class="wizard-info-card"><p><strong>Fórmula pronta!</strong> Confira o resumo e clique em <strong>Criar Fórmula</strong> para adicioná-la ao grimório.</p></div>`}
            <div class="arcane-review-card">
              <div class="arcane-review-head">
                <span class="arcane-review-icon" aria-hidden="true">✦</span>
                <div>
                  <h3>${escA(state.name.trim() || "Fórmula sem nome")}</h3>
                  <p class="muted-desc">${escA([state.magicClass, state.circle].filter(Boolean).join(" • ") || "Sem classificação")}</p>
                </div>
              </div>
              <div class="arcane-preview-formula"><strong>Fórmula:</strong> ${escA(magic.formula || "—")}</div>
              <dl class="arcane-review-grid">
                ${infoRows
                  .map(
                    ([label, value]) =>
                      `<div class="arcane-review-row"><dt>${escA(label)}</dt><dd>${escA(value)}</dd></div>`
                  )
                  .join("")}
              </dl>
            </div>
            <p class="muted-desc">Ao clicar em <strong>Criar Fórmula</strong>, a fórmula é adicionada ao grimório da ficha atual. Você poderá editar qualquer campo depois na aba Magia.</p>
          </section>
        `;
      }
    }
  };

  const render = () => {
    if (!card || !state) return;
    const previousScroll = card.scrollTop;
    const step = state.step;
    const meta = ARCANE_STEPS[step] || ARCANE_STEPS[0];
    const notice = state.notice;
    state.notice = "";
    const stepsHtml = ARCANE_STEPS.map((entry, index) => {
      const cls = index === step ? "active" : index < step ? "done" : "";
      return `<button type="button" class="wizard-step-dot ${cls}" data-action="goto" data-step="${index}" ${index === step ? 'aria-current="step"' : ""} title="Ir para ${escA(entry.title)}"><em>${index + 1}</em>${escA(entry.short)}</button>`;
    }).join("");
    const body = renderStepBody();
    card.innerHTML = `
      <div class="modal-header">
        <div>
          <h2 class="section-title" id="arcane-wizard-title">ASSISTENTE DE FÓRMULA ARCANA</h2>
          <p class="section-sub">Passo ${step + 1} de ${ARCANE_STEPS.length} — ${escA(meta.title)}</p>
        </div>
        <button type="button" class="btn-icon" id="arcane-close" data-action="close" aria-label="Fechar assistente">✕</button>
      </div>
      <div class="wizard-steps" aria-label="Etapas do assistente de fórmula">${stepsHtml}</div>
      ${notice ? `<div class="wizard-warning" role="status">${escA(notice)}</div>` : ""}
      <div class="wizard-body">${body}</div>
      <footer class="wizard-footer">
        <button type="button" id="arcane-cancel" class="btn btn-dark" data-action="close">Cancelar</button>
        <div class="wizard-footer-nav">
          ${step > 0 ? `<button type="button" id="arcane-prev" class="btn btn-dark" data-action="prev">← Anterior</button>` : ""}
          ${
            step < LAST_ARCANE_STEP
              ? `<button type="button" id="arcane-next" class="btn btn-amber" data-action="next">Próximo →</button>`
              : `<button type="button" id="arcane-apply" class="btn btn-amber" data-action="apply">✓ Criar Fórmula</button>`
          }
        </div>
      </footer>
    `;
    if (lastRenderedStep !== step) {
      lastRenderedStep = step;
      card.scrollTop = 0;
    } else {
      card.scrollTop = previousScroll;
    }
    card.querySelectorAll<HTMLElement>("[data-keep-scroll]").forEach((el) => {
      el.scrollTop = 0;
    });
  };

  const goToStep = (target: number) => {
    if (!state) return;
    if (target === 1 && !state.name.trim() && state.step === 0) {
      // Permite avançar sem nome, mas avisa na revisão; nada bloqueia a navegação.
    }
    state.step = clampInt(target, 0, LAST_ARCANE_STEP);
    state.notice = "";
    render();
  };

  const applyWizard = () => {
    if (!state) return;
    const missing: string[] = [];
    if (!state.name.trim()) missing.push("nome");
    if (totalCount(state.sigils) <= 0) missing.push("pelo menos 1 sigilo");
    if (totalCount(state.runes) <= 0) missing.push("pelo menos 1 runa");
    if (missing.length) {
      state.notice = `Não é possível criar a fórmula ainda: informe ${missing.join(", ")}.`;
      render();
      return;
    }
    if (!state.effect.trim()) {
      state.notice = "Descreva o efeito da fórmula no passo Efeito e Parâmetros.";
      state.step = 3;
      render();
      return;
    }
    const magic = buildMagicEntry(state);
    close();
    options.onCreate(magic);
  };

  const adjustComponent = (kind: "sigil" | "rune", name: string, delta: number) => {
    if (!state) return;
    const map = kind === "sigil" ? state.sigils : state.runes;
    const current = Math.max(0, Math.floor(Number(map[name]) || 0));
    const next = clampInt(current + delta, 0, 99);
    if (next <= 0) delete map[name];
    else map[name] = next;
    state.notice = "";
    render();
  };

  const addCustomComponent = (kind: "sigil" | "rune") => {
    if (!state) return;
    const raw = kind === "sigil" ? state.customSigilText : state.customRuneText;
    const name = raw.trim();
    if (!name) {
      state.notice = kind === "sigil" ? "Digite o nome do sigilo personalizado antes de adicionar." : "Digite o nome da runa personalizada antes de adicionar.";
      render();
      return;
    }
    const map = kind === "sigil" ? state.sigils : state.runes;
    const custom = kind === "sigil" ? state.customSigils : state.customRunes;
    const existing = Object.keys(map).find((entry) => normalizeKey(entry) === normalizeKey(name)) || custom.find((entry) => normalizeKey(entry) === normalizeKey(name));
    const canonical = existing || name;
    if (!existing) custom.push(canonical);
    map[canonical] = Math.max(0, Math.floor(Number(map[canonical]) || 0)) + 1;
    if (kind === "sigil") state.customSigilText = "";
    else state.customRuneText = "";
    state.notice = "";
    render();
    const input = card?.querySelector<HTMLInputElement>(`#arcane-custom-${kind}`);
    input?.focus();
  };

  const handleClick = (event: Event) => {
    if (!state || !card) return;
    const target = (event.target as Element | null)?.closest<HTMLElement>("[data-action]");
    if (!target || !card.contains(target)) return;
    const action = target.dataset.action || "";
    switch (action) {
      case "close":
        close();
        break;
      case "prev":
        goToStep(state.step - 1);
        break;
      case "next":
        goToStep(state.step + 1);
        break;
      case "goto": {
        const index = parseInt(target.dataset.step || "", 10);
        if (Number.isFinite(index)) goToStep(index);
        break;
      }
      case "apply":
        applyWizard();
        break;
      case "comp-step": {
        const kind = target.dataset.kind === "rune" ? "rune" : "sigil";
        adjustComponent(kind, target.dataset.name || "", parseInt(target.dataset.delta || "0", 10) || 0);
        break;
      }
      case "add-custom-comp": {
        const kind = target.dataset.kind === "rune" ? "rune" : "sigil";
        addCustomComponent(kind);
        break;
      }
      case "clear-comps": {
        const kind = target.dataset.kind === "rune" ? "rune" : "sigil";
        if (kind === "sigil") state.sigils = {};
        else state.runes = {};
        state.notice = "";
        render();
        break;
      }
      case "apply-suggestion": {
        state.difficulty = formatSigned(suggestDifficulty(state));
        const ppd = suggestPPD(state);
        state.ppd = ppd > 0 ? String(ppd) : "";
        state.notice = "";
        render();
        break;
      }
      default:
        break;
    }
  };

  const handleInput = (event: Event) => {
    if (!state) return;
    const el = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-arcane-text]") as
      | HTMLInputElement
      | HTMLTextAreaElement
      | HTMLSelectElement
      | null;
    if (!el) return;
    const key = el.dataset.arcaneText as keyof ArcaneWizardState | undefined;
    if (!key) return;
    (state as unknown as Record<string, unknown>)[key] = el.value;
  };

  card?.addEventListener("click", handleClick);
  card?.addEventListener("input", handleInput);
  card?.addEventListener("change", handleInput);
  modal?.addEventListener("click", (event) => {
    if (event.target === modal) close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen()) close();
  });

  return { open, close };
}
