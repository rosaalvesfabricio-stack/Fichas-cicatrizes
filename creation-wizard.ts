import {
  ARCHETYPES_LIST,
  ATTRIBUTE_META,
  RACES_LIST,
  calculateDerivedStats,
  enforceRaceMinimums,
  formatSigned,
  getAttributeBonus,
  getEffectiveRaceProfile,
  getRaceDefinition,
  type AttributeKey,
  type CicatrizesCharacter
} from "./character";

const WIZARD_STEPS = ["Identidade", "Raça e sub-raça", "Atributos", "Revisão"] as const;

function escapeWizardHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function cloneCharacter(character: CicatrizesCharacter): CicatrizesCharacter {
  return JSON.parse(JSON.stringify(character)) as CicatrizesCharacter;
}

/**
 * Assistente de criação em 4 passos (Identidade → Raça → Atributos → Revisão).
 * As alterações são feitas em uma cópia de rascunho da ficha: nada é gravado
 * até o usuário confirmar em "Aplicar na Ficha". O total de pontos de atributo
 * da campanha não é inventado aqui; o assistente mostra os pontos investidos
 * acima do mínimo racial e orienta a confirmar o limite com o Mestre.
 */
export function initCreationWizard(options: {
  getCharacter: () => CicatrizesCharacter;
  canEditPlayer: () => boolean;
  onApply: (draft: CicatrizesCharacter) => void;
}): { open: () => void; close: () => void } {
  const modal = document.getElementById("creation-wizard-modal");
  const card = document.getElementById("wizard-card");
  const openButton = document.getElementById("btn-wizard");

  let original: CicatrizesCharacter | null = null;
  let draft: CicatrizesCharacter | null = null;
  let step = 0;

  const isOpen = () => Boolean(modal && !modal.classList.contains("hidden"));

  const close = () => {
    modal?.classList.add("hidden");
    original = null;
    draft = null;
  };

  const open = () => {
    if (!modal || !card) return;
    original = options.getCharacter();
    draft = cloneCharacter(original);
    step = 0;
    modal.classList.remove("hidden");
    render();
    window.setTimeout(() => {
      (card.querySelector("#wizard-name") as HTMLInputElement | null)?.focus();
    }, 0);
  };

  const changeRace = (newRace: string, newSubrace?: string) => {
    if (!draft) return;
    const prevProfile = getEffectiveRaceProfile(draft.race, draft.subrace);
    const nextProfile = getEffectiveRaceProfile(newRace, newSubrace);
    draft.race = nextProfile.raceName;
    draft.subrace = nextProfile.subraceName;
    draft.racialPassives = nextProfile.passives;
    for (const { key } of ATTRIBUTE_META) {
      if (draft.attributes[key] === prevProfile.min[key] || draft.attributes[key] < nextProfile.min[key]) {
        draft.attributes[key] = nextProfile.min[key];
      }
    }
  };

  const renderStepIdentity = (): string => {
    if (!draft) return "";
    const playerReadOnly = !options.canEditPlayer();
    return `
      <div class="wizard-grid-2">
        <label class="field-group">
          <span>NOME DO PERSONAGEM</span>
          <input id="wizard-name" type="text" maxlength="120" value="${escapeWizardHtml(draft.name)}" placeholder="Ex.: Kael, o Esterilizado" autocomplete="off" />
        </label>
        <label class="field-group">
          <span>JOGADOR</span>
          <input id="wizard-player" type="text" maxlength="120" value="${escapeWizardHtml(draft.player)}" placeholder="Nome do participante" autocomplete="off" ${playerReadOnly ? "readonly" : ""} />
        </label>
        <label class="field-group">
          <span>ARQUÉTIPO</span>
          <select id="wizard-archetype">
            ${ARCHETYPES_LIST.map(name => `<option value="${escapeWizardHtml(name)}" ${draft!.archetype === name ? "selected" : ""}>${escapeWizardHtml(name)}</option>`).join("")}
          </select>
        </label>
        <label class="field-group">
          <span>ORIGEM</span>
          <input id="wizard-origin" type="text" maxlength="160" value="${escapeWizardHtml(draft.origin)}" placeholder="Ex.: Órfão das Docas" autocomplete="off" />
        </label>
        <label class="field-group">
          <span>DIVINDADE / PATRONO</span>
          <input id="wizard-deity" type="text" maxlength="160" value="${escapeWizardHtml(draft.deityOrPatron)}" placeholder="Ex.: Téfra / nenhum" autocomplete="off" />
        </label>
      </div>
      <p class="muted-desc">${playerReadOnly ? "O campo Jogador só pode ser alterado pelo Mestre. " : ""}Você pode ajustar tudo depois nas abas da ficha — o assistente apenas preenche os campos essenciais.</p>
    `;
  };

  const renderStepRace = (): string => {
    if (!draft) return "";
    const raceDef = getRaceDefinition(draft.race);
    const profile = getEffectiveRaceProfile(draft.race, draft.subrace);
    const hasSubraces = raceDef.subraces.length > 0;
    const skillBonusText = Object.entries(profile.skillBonus)
      .map(([name, value]) => `${name} ${formatSigned(value)}`)
      .join(" · ");
    return `
      <div class="wizard-grid-2">
        <label class="field-group">
          <span>RAÇA</span>
          <select id="wizard-race">
            ${RACES_LIST.map(name => `<option value="${escapeWizardHtml(name)}" ${raceDef.name === name ? "selected" : ""}>${escapeWizardHtml(name)}</option>`).join("")}
          </select>
        </label>
        <label class="field-group">
          <span>SUB-RAÇA</span>
          <select id="wizard-subrace" ${hasSubraces ? "" : "disabled"}>
            ${hasSubraces
              ? raceDef.subraces.map(sub => `<option value="${escapeWizardHtml(sub.name)}" ${profile.subraceName === sub.name ? "selected" : ""}>${escapeWizardHtml(sub.name)}${sub.porte ? ` — porte ${escapeWizardHtml(sub.porte)}` : ""}</option>`).join("")
              : `<option value="">Esta raça não possui sub-raças</option>`}
          </select>
        </label>
      </div>
      <div class="wizard-info-card">
        <div class="wizard-info-head">
          <strong>${escapeWizardHtml(profile.displayName)}</strong>
          <span class="wizard-badge">Porte: ${escapeWizardHtml(profile.porte)}</span>
        </div>
        <p>${escapeWizardHtml(profile.passives || "Sem passivos raciais registrados.")}</p>
        <p class="muted-desc">Mínimos raciais: ${ATTRIBUTE_META.map(({ key }) => `${key} ${profile.min[key]}`).join(" · ")}</p>
        ${skillBonusText ? `<p class="muted-desc">Bônus de perícia da raça: ${escapeWizardHtml(skillBonusText)}</p>` : ""}
      </div>
      <p class="muted-desc">Trocar a raça ajusta automaticamente os mínimos raciais e os passivos. Valores que você já tinha aumentado acima do mínimo são preservados.</p>
    `;
  };

  const renderStepAttributes = (): string => {
    if (!draft) return "";
    const profile = getEffectiveRaceProfile(draft.race, draft.subrace);
    const stats = calculateDerivedStats(draft);
    const rows = ATTRIBUTE_META.map(({ key, label }) => {
      const minimum = profile.min[key];
      const maximum = profile.max[key];
      const value = draft!.attributes[key];
      return `
        <div class="wizard-attr-row">
          <div class="wizard-attr-label">
            <strong>${escapeWizardHtml(label)}</strong>
            <small>mín. ${minimum} · máx. ${maximum}</small>
          </div>
          <div class="wizard-attr-controls">
            <button type="button" class="btn btn-dark wizard-attr-step" data-attr="${key}" data-delta="-5" aria-label="Diminuir ${key} em 5">−5</button>
            <input type="number" class="wizard-attr-input" data-attr-input="${key}" min="${minimum}" max="${maximum}" step="1" value="${value}" aria-label="${escapeWizardHtml(label)}" />
            <button type="button" class="btn btn-dark wizard-attr-step" data-attr="${key}" data-delta="5" aria-label="Aumentar ${key} em 5">+5</button>
            <span class="wizard-attr-bonus" title="Bônus de atributo">${formatSigned(getAttributeBonus(value))}</span>
          </div>
        </div>
      `;
    }).join("");
    return `
      <p class="muted-desc">Distribua os atributos acima dos mínimos da raça <strong>${escapeWizardHtml(profile.displayName)}</strong>. O assistente não define o total de pontos da campanha — confirme o limite com o Mestre.</p>
      <div class="wizard-attr-list">${rows}</div>
      <div class="wizard-attr-summary">
        <span>Pontos investidos acima do mínimo racial: <strong>${stats.weightedPointsSpent}</strong></span>
        <button type="button" id="wizard-reset-attrs" class="btn btn-dark">↺ Restaurar mínimos raciais</button>
      </div>
    `;
  };

  const renderStepReview = (): string => {
    if (!draft) return "";
    const profile = getEffectiveRaceProfile(draft.race, draft.subrace);
    const stats = calculateDerivedStats(draft);
    const warnings: string[] = [];
    if (!draft.name.trim()) warnings.push("O nome do personagem está vazio.");
    if (!draft.player.trim()) warnings.push("O campo Jogador está vazio — preencha para vincular a ficha a um participante.");
    const attrs = ATTRIBUTE_META.map(({ key, label }) =>
      `<span class="wizard-review-chip"><strong>${key}</strong> ${draft!.attributes[key]} <em>(${formatSigned(getAttributeBonus(draft!.attributes[key]))})</em></span>`
    ).join("");
    return `
      ${warnings.length ? `<div class="wizard-warning" role="status"><strong>Atenção:</strong> ${warnings.map(escapeWizardHtml).join(" ")}</div>` : ""}
      <div class="wizard-review-grid">
        <section class="wizard-review-card">
          <h3>IDENTIDADE</h3>
          <p><strong>${escapeWizardHtml(draft.name || "Sem nome")}</strong>${draft.player ? ` — jogador: ${escapeWizardHtml(draft.player)}` : ""}</p>
          <p>${escapeWizardHtml(draft.archetype)} · ${escapeWizardHtml(profile.displayName)}</p>
          ${draft.origin ? `<p class="muted-desc">Origem: ${escapeWizardHtml(draft.origin)}</p>` : ""}
          ${draft.deityOrPatron ? `<p class="muted-desc">Divindade / Patrono: ${escapeWizardHtml(draft.deityOrPatron)}</p>` : ""}
        </section>
        <section class="wizard-review-card">
          <h3>ATRIBUTOS</h3>
          <div class="wizard-review-chips">${attrs}</div>
        </section>
        <section class="wizard-review-card wizard-review-wide">
          <h3>DERIVADOS</h3>
          <div class="wizard-review-chips">
            <span class="wizard-review-chip"><strong>PV máx.</strong> ${stats.hpMax}</span>
            <span class="wizard-review-chip"><strong>Defesa total</strong> ${stats.defesaTotal}</span>
            <span class="wizard-review-chip"><strong>Iniciativa</strong> ${stats.iniciativa}</span>
            <span class="wizard-review-chip"><strong>Movimento</strong> ${stats.movimento} m</span>
            <span class="wizard-review-chip"><strong>Bônus de dano</strong> ${escapeWizardHtml(stats.bonusDano)}</span>
            <span class="wizard-review-chip"><strong>Porte</strong> ${escapeWizardHtml(stats.porte)}</span>
          </div>
        </section>
      </div>
      <p class="muted-desc">Ao aplicar, o assistente grava as escolhas na ficha atual. Perícias, ofícios, magias e inventário continuam sendo editados nas abas próprias.</p>
    `;
  };

  const render = () => {
    if (!card || !draft) return;
    const stepsHtml = WIZARD_STEPS.map((title, index) =>
      `<span class="wizard-step-dot ${index === step ? "active" : ""} ${index < step ? "done" : ""}" ${index === step ? 'aria-current="step"' : ""}><em>${index + 1}</em>${escapeWizardHtml(title)}</span>`
    ).join("");
    const body = step === 0 ? renderStepIdentity()
      : step === 1 ? renderStepRace()
      : step === 2 ? renderStepAttributes()
      : renderStepReview();
    card.innerHTML = `
      <div class="modal-header">
        <div>
          <h2 class="section-title" id="wizard-title">ASSISTENTE DE CRIAÇÃO</h2>
          <p class="section-sub">Passo ${step + 1} de ${WIZARD_STEPS.length} — ${escapeWizardHtml(WIZARD_STEPS[step])}</p>
        </div>
        <button type="button" class="btn-icon" id="wizard-close" aria-label="Fechar assistente">✕</button>
      </div>
      <div class="wizard-steps" aria-label="Etapas do assistente">${stepsHtml}</div>
      <div class="wizard-body">${body}</div>
      <footer class="wizard-footer">
        <button type="button" id="wizard-cancel" class="btn btn-dark">Cancelar</button>
        <div class="wizard-footer-nav">
          ${step > 0 ? `<button type="button" id="wizard-prev" class="btn btn-dark">← Anterior</button>` : ""}
          ${step < WIZARD_STEPS.length - 1
            ? `<button type="button" id="wizard-next" class="btn btn-amber">Próximo →</button>`
            : `<button type="button" id="wizard-apply" class="btn btn-amber">✓ Aplicar na Ficha</button>`}
        </div>
      </footer>
    `;
    bindCardEvents();
  };

  const bindCardEvents = () => {
    if (!card || !draft) return;

    card.querySelector("#wizard-close")?.addEventListener("click", close);
    card.querySelector("#wizard-cancel")?.addEventListener("click", close);
    card.querySelector("#wizard-prev")?.addEventListener("click", () => {
      step = Math.max(0, step - 1);
      render();
    });
    card.querySelector("#wizard-next")?.addEventListener("click", () => {
      if (step === 0 && draft && !draft.name.trim()) {
        (card.querySelector("#wizard-name") as HTMLInputElement | null)?.focus();
      }
      step = Math.min(WIZARD_STEPS.length - 1, step + 1);
      render();
    });

    if (step === 0) {
      const bindText = (id: string, key: "name" | "player" | "origin" | "deityOrPatron") => {
        const input = card.querySelector(`#${id}`) as HTMLInputElement | null;
        input?.addEventListener("input", () => { if (draft) draft[key] = input.value; });
      };
      bindText("wizard-name", "name");
      bindText("wizard-player", "player");
      bindText("wizard-origin", "origin");
      bindText("wizard-deity", "deityOrPatron");
      const archetypeSelect = card.querySelector("#wizard-archetype") as HTMLSelectElement | null;
      archetypeSelect?.addEventListener("change", () => { if (draft) draft.archetype = archetypeSelect.value; });
    }

    if (step === 1) {
      const raceSelect = card.querySelector("#wizard-race") as HTMLSelectElement | null;
      const subraceSelect = card.querySelector("#wizard-subrace") as HTMLSelectElement | null;
      raceSelect?.addEventListener("change", () => {
        changeRace(raceSelect.value, undefined);
        render();
      });
      subraceSelect?.addEventListener("change", () => {
        if (!draft) return;
        changeRace(draft.race, subraceSelect.value || undefined);
        render();
      });
    }

    if (step === 2) {
      const profile = getEffectiveRaceProfile(draft.race, draft.subrace);
      const applyAttr = (key: AttributeKey, nextValue: number) => {
        if (!draft) return;
        const minimum = profile.min[key];
        const maximum = profile.max[key];
        const safe = Number.isFinite(nextValue) ? nextValue : minimum;
        draft.attributes[key] = Math.min(maximum, Math.max(minimum, Math.round(safe)));
      };
      card.querySelectorAll<HTMLButtonElement>(".wizard-attr-step").forEach(button => {
        button.addEventListener("click", () => {
          const key = button.dataset.attr as AttributeKey;
          const delta = Number(button.dataset.delta) || 0;
          applyAttr(key, (draft!.attributes[key] || 0) + delta);
          render();
        });
      });
      card.querySelectorAll<HTMLInputElement>("[data-attr-input]").forEach(input => {
        const key = input.dataset.attrInput as AttributeKey;
        const commit = () => {
          applyAttr(key, parseInt(input.value, 10));
          render();
        };
        input.addEventListener("change", commit);
      });
      card.querySelector("#wizard-reset-attrs")?.addEventListener("click", () => {
        for (const { key } of ATTRIBUTE_META) draft!.attributes[key] = profile.min[key];
        render();
      });
    }

    if (step === WIZARD_STEPS.length - 1) {
      card.querySelector("#wizard-apply")?.addEventListener("click", () => {
        if (!draft || !original) return;
        const oldStats = calculateDerivedStats(original);
        const newStats = calculateDerivedStats(draft);
        if (draft.hpCurrent === oldStats.hpMax || draft.hpCurrent > newStats.hpMax) {
          draft.hpCurrent = newStats.hpMax;
        } else {
          draft.hpCurrent = Math.max(0, Math.min(draft.hpCurrent, newStats.hpMax));
        }
        enforceRaceMinimums(draft);
        const applied = draft;
        close();
        options.onApply(applied);
      });
    }
  };

  openButton?.addEventListener("click", open);
  modal?.addEventListener("click", event => {
    if (event.target === modal) close();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && isOpen()) close();
  });

  return { open, close };
}
