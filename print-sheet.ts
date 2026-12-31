import {
  ATTRIBUTE_META,
  calculateDerivedStats,
  formatSigned,
  getAttributeBonus,
  getCraftTotal,
  getEffectiveRaceProfile,
  getSkillTotal,
  type CicatrizesCharacter
} from "./character";

function escapePrintHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function multiline(value: unknown): string {
  const escaped = escapePrintHtml(value).trim();
  return escaped ? escaped.replace(/\n/g, "<br />") : "—";
}

function rowOrDash(value: unknown): string {
  const text = String(value ?? "").trim();
  return text ? escapePrintHtml(text) : "—";
}

/**
 * Gera um documento HTML autocontido (A4) com um resumo completo da ficha
 * para impressão ou "Salvar como PDF" pelo navegador. Não altera a ficha e
 * não busca recursos externos.
 */
export function buildPrintableSheetHtml(character: CicatrizesCharacter): string {
  const stats = calculateDerivedStats(character);
  const profile = getEffectiveRaceProfile(character.race, character.subrace);
  const titleName = character.name || "Ficha sem nome";

  const attributesHtml = ATTRIBUTE_META.map(({ key, label }) => `
    <div class="stat-box">
      <span class="stat-key">${escapePrintHtml(label)}</span>
      <strong>${character.attributes[key] ?? 0}</strong>
      <em>${formatSigned(getAttributeBonus(character.attributes[key] ?? 0))}</em>
    </div>
  `).join("");

  const derivedHtml = [
    ["PV", `${character.hpCurrent} / ${stats.hpMax}`],
    ["Defesa total", String(stats.defesaTotal)],
    ["Iniciativa", String(stats.iniciativa)],
    ["Movimento", `${stats.movimento} m`],
    ["Bônus de dano", stats.bonusDano],
    ["RD", String(character.armorRD || 0)],
    ["Porte", stats.porte],
    ["Fórmulas máx.", String(stats.formulasMax)]
  ].map(([label, value]) => `
    <div class="stat-box">
      <span class="stat-key">${escapePrintHtml(label)}</span>
      <strong>${escapePrintHtml(value)}</strong>
    </div>
  `).join("");

  const skillsRows = character.skills
    .map(skill => `
      <tr>
        <td>${escapePrintHtml(skill.name)}</td>
        <td>${escapePrintHtml(skill.category)}</td>
        <td>${escapePrintHtml(skill.attr)}</td>
        <td class="num strong">${getSkillTotal(skill, character)}%</td>
      </tr>
    `)
    .join("");

  const craftsRows = character.crafts
    .map(craft => `
      <tr>
        <td>${escapePrintHtml(craft.name || "—")}</td>
        <td>${escapePrintHtml(craft.type)}</td>
        <td class="num strong">${getCraftTotal(craft, character)}%</td>
        <td>${escapePrintHtml(craft.notes || "—")}</td>
      </tr>
    `)
    .join("");

  const combatActions = character.combatActions || [];
  const combatHtml = combatActions.length
    ? `<table>
        <thead><tr><th>Ação</th><th>Tipo</th><th>Teste</th><th>Dano</th><th>Alcance</th><th>Descrição</th></tr></thead>
        <tbody>
          ${combatActions.map(action => `
            <tr>
              <td>${escapePrintHtml(action.name || "—")}</td>
              <td>${escapePrintHtml(action.kind)}</td>
              <td class="num">${action.skillValue}${action.bonus ? ` (${formatSigned(action.bonus)})` : ""}%</td>
              <td>${escapePrintHtml(action.damageFormula || "—")}${action.damageType ? ` • ${escapePrintHtml(action.damageType)}` : ""}</td>
              <td class="num">${action.rangeMeters || 0} m</td>
              <td>${escapePrintHtml(action.description || "—")}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>`
    : `<p class="empty">Nenhuma ação de combate cadastrada.</p>`;

  const scarsHtml = character.scars.length
    ? `<ul class="plain-list">${character.scars.map(scar => `<li><strong>${escapePrintHtml(scar.title || "Cicatriz")}</strong>${scar.location ? ` <em>(${escapePrintHtml(scar.location)})</em>` : ""}: ${escapePrintHtml(scar.effect || "—")}</li>`).join("")}</ul>`
    : `<p class="empty">Nenhuma cicatriz registrada.</p>`;

  const featsHtml = character.feats.length
    ? `<ul class="plain-list">${character.feats.map(feat => `<li><strong>${escapePrintHtml(feat.name || "Feito")}</strong>${feat.category ? ` [${escapePrintHtml(feat.category)}]` : ""}: ${escapePrintHtml(feat.effect || "—")}${feat.prereq ? ` <em>Pré-requisito: ${escapePrintHtml(feat.prereq)}</em>` : ""}</li>`).join("")}</ul>`
    : `<p class="empty">Nenhum feito registrado.</p>`;

  const magicsHtml = character.magics.length
    ? `<ul class="plain-list">${character.magics.map(magic => `<li><strong>${escapePrintHtml(magic.name || "Magia")}</strong> <em>(${escapePrintHtml(magic.type)}${magic.cost ? ` • ${escapePrintHtml(magic.cost)}` : ""})</em>: ${escapePrintHtml(magic.effect || "—")}</li>`).join("")}</ul>`
    : `<p class="empty">Nenhuma magia, milagre ou pacto registrado.</p>`;

  const itemsRows = character.items
    .map(item => `
      <tr>
        <td>${escapePrintHtml(item.name || "—")}</td>
        <td>${escapePrintHtml(item.itemType)}</td>
        <td class="num">${item.qty ?? 1}</td>
        <td>${escapePrintHtml(item.weight || "—")}</td>
        <td>${escapePrintHtml(item.notes || "—")}</td>
      </tr>
    `)
    .join("");
  const itemsHtml = character.items.length
    ? `<table>
        <thead><tr><th>Item</th><th>Tipo</th><th>Qtd.</th><th>Peso</th><th>Notas</th></tr></thead>
        <tbody>${itemsRows}</tbody>
      </table>`
    : `<p class="empty">Inventário vazio.</p>`;

  const coins = character.coins || { po: 0, pl: 0, pp: 0, pc: 0 };
  const mount = character.mount;
  const mountHtml = mount && (mount.name || mount.type)
    ? `<p><strong>${escapePrintHtml(mount.name || "Montaria")}</strong>${mount.type ? ` — ${escapePrintHtml(mount.type)}` : ""} • PV ${mount.hpCurrent}/${mount.hpMax} • RD ${mount.rd} • Movimento ${escapePrintHtml(mount.move)}</p>`
    : `<p class="empty">Sem montaria registrada.</p>`;

  const notes = character.notes;
  const notesHtml = `
    ${notes.concept ? `<p><strong>Conceito:</strong> ${multiline(notes.concept)}</p>` : ""}
    ${notes.vowsAndTaboos ? `<p><strong>Votos e tabus:</strong> ${multiline(notes.vowsAndTaboos)}</p>` : ""}
    ${notes.contacts ? `<p><strong>Contatos:</strong> ${multiline(notes.contacts)}</p>` : ""}
    ${notes.backstory ? `<p><strong>História:</strong> ${multiline(notes.backstory)}</p>` : ""}
    ${character.conditions ? `<p><strong>Condições:</strong> ${multiline(character.conditions)}</p>` : ""}
  `;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<title>Cicatrizes — ${escapePrintHtml(titleName)}</title>
<style>
  @page { size: A4; margin: 12mm; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #fff; color: #1c1612; font-family: Georgia, "Times New Roman", serif; font-size: 10.5pt; line-height: 1.4; }
  .toolbar { position: sticky; top: 0; display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 8px 12px; background: #1d1612; color: #f3ece4; font-family: "Segoe UI", Arial, sans-serif; font-size: 10pt; }
  .toolbar button { padding: 6px 12px; border: 0; border-radius: 4px; background: #d97724; color: #fff; font-weight: 700; cursor: pointer; }
  .page { max-width: 190mm; margin: 0 auto; padding: 10mm 4mm; }
  header.sheet-header { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; border-bottom: 2px solid #1c1612; padding-bottom: 6px; margin-bottom: 10px; }
  header.sheet-header h1 { margin: 0; font-size: 18pt; letter-spacing: 0.04em; }
  header.sheet-header .sub { font-size: 9pt; color: #5a4a3d; margin-top: 2px; }
  header.sheet-header .meta { text-align: right; font-size: 9pt; }
  h2 { font-size: 11pt; text-transform: uppercase; letter-spacing: 0.06em; border-bottom: 1px solid #8a7663; padding-bottom: 2px; margin: 12px 0 6px; }
  .stat-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5px; margin-bottom: 8px; }
  .stat-box { border: 1px solid #b8a898; border-radius: 4px; padding: 4px 6px; display: flex; flex-direction: column; }
  .stat-key { font-size: 7.5pt; text-transform: uppercase; letter-spacing: 0.04em; color: #5a4a3d; }
  .stat-box strong { font-size: 12pt; }
  .stat-box em { font-style: normal; font-size: 8.5pt; color: #5a4a3d; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 4px; }
  th, td { border-bottom: 1px solid #d6cabd; padding: 3px 4px; text-align: left; vertical-align: top; font-size: 9.2pt; }
  th { font-size: 8pt; text-transform: uppercase; letter-spacing: 0.04em; color: #5a4a3d; border-bottom-color: #8a7663; }
  td.num, th.num { text-align: right; white-space: nowrap; }
  td.strong { font-weight: 700; }
  .plain-list { margin: 0; padding-left: 16px; }
  .plain-list li { margin-bottom: 3px; }
  .empty { color: #7a6a5d; font-style: italic; margin: 2px 0; }
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  section { break-inside: avoid-page; }
  @media print {
    .toolbar { display: none !important; }
    .page { max-width: none; padding: 0; }
  }
</style>
</head>
<body>
  <div class="toolbar">
    <span>Prévia de impressão — use "Imprimir / Salvar em PDF" ou Ctrl+P.</span>
    <button type="button" onclick="window.print()">Imprimir / Salvar em PDF</button>
  </div>
  <div class="page">
    <header class="sheet-header">
      <div>
        <h1>${escapePrintHtml(titleName)}</h1>
        <div class="sub">${escapePrintHtml(character.archetype || "—")} • ${escapePrintHtml(profile.displayName)}${character.origin ? ` • ${escapePrintHtml(character.origin)}` : ""}</div>
      </div>
      <div class="meta">
        <div><strong>Jogador:</strong> ${rowOrDash(character.player)}</div>
        <div><strong>Divindade / Patrono:</strong> ${rowOrDash(character.deityOrPatron)}</div>
        <div>Cicatrizes v0.9 — Ficha do Mercenário</div>
      </div>
    </header>

    <section>
      <h2>Resumo</h2>
      <div class="stat-grid">${derivedHtml}</div>
      <div class="stat-grid">${attributesHtml}</div>
    </section>

    <section>
      <h2>Perícias</h2>
      <table>
        <thead><tr><th>Perícia</th><th>Categoria</th><th>Atributo</th><th class="num">Total</th></tr></thead>
        <tbody>${skillsRows}</tbody>
      </table>
      ${craftsRows ? `
        <h2>Ofícios, Armas, Escudos &amp; Instrumentos</h2>
        <table>
          <thead><tr><th>Nome</th><th>Tipo</th><th class="num">Total</th><th>Notas</th></tr></thead>
          <tbody>${craftsRows}</tbody>
        </table>` : ""}
    </section>

    <section>
      <h2>Combate</h2>
      ${combatHtml}
    </section>

    <section>
      <h2>Cicatrizes</h2>
      ${scarsHtml}
    </section>

    <section>
      <h2>Feitos &amp; Marcos</h2>
      ${featsHtml}
    </section>

    <section>
      <h2>Magias, Milagres &amp; Pactos</h2>
      ${magicsHtml}
    </section>

    <section>
      <h2>Inventário e Riquezas</h2>
      ${itemsHtml}
      <p><strong>Moedas:</strong> ${coins.po} PO • ${coins.pl} PL • ${coins.pp} PP • ${coins.pc} PC</p>
    </section>

    <section>
      <h2>Montaria</h2>
      ${mountHtml}
    </section>

    <section>
      <h2>Anotações</h2>
      ${notesHtml.trim() ? notesHtml : `<p class="empty">Sem anotações.</p>`}
    </section>
  </div>
</body>
</html>`;
}
