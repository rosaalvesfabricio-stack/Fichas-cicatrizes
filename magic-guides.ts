/**
 * Guias estruturados de magia para Cicatrizes.
 *
 * Os mesmos blocos aparecem:
 *  - nas abas Magia, Milagres e Pactos da ficha;
 *  - no assistente de criação de personagem, quando um feito que libera
 *    magia arcana, milagres ou pactos é escolhido.
 *
 * O conteúdo resume as regras já usadas pela ficha (Manual dos Mercenários
 * v0.9) em cartões curtos, em vez de um bloco único de texto.
 */

export type MagicGuideKind = "arcana" | "pacto" | "milagre";

export interface MagicGuideFeatLike {
  id?: string;
  name?: string;
  effect?: string;
}

export interface MagicGuideOptions {
  /** Nomes dos feitos que liberaram o guia (mostrados no topo do guia). */
  unlockedBy?: string[];
  /** Abre o painel <details> por padrão (usado nas abas da ficha). */
  open?: boolean;
  /** Remove a embalagem <details> (usado dentro do assistente de criação). */
  inline?: boolean;
}

interface GuideCard {
  icon: string;
  title: string;
  body: string;
}

const GUIDE_META: Record<
  MagicGuideKind,
  {
    title: string;
    short: string;
    icon: string;
    subtitle: string;
    unlockFeatIds: string[];
    unlockPattern: RegExp;
  }
> = {
  arcana: {
    title: "Guia da Magia Arcana",
    short: "Magia Arcana",
    icon: "✦",
    subtitle: "Sigilos, runas, círculos, dificuldade, grimório e preparação.",
    unlockFeatIds: ["ft_init_iniciado_arcano", "ft_arc_arcano_menor"],
    unlockPattern: /iniciado no arcano|arcano menor|conjurar magias arcanas/i
  },
  pacto: {
    title: "Guia dos Pactos e Rituais",
    short: "Pactos",
    icon: "🕯",
    subtitle: "Patronos, afinidade, níveis de ritual, pagamentos e limites.",
    unlockFeatIds: ["ft_init_servo_pactos", "ft_arq_servo_pacto"],
    unlockPattern: /servo dos pactos|servo do pacto|rituais de pacto|acesso b[aá]sico aos rituais de pacto/i
  },
  milagre: {
    title: "Guia dos Milagres e da Fé",
    short: "Milagres",
    icon: "✧",
    subtitle: "Graça, divindade, domínios, proibições, votos, tabu e feitos sagrados.",
    unlockFeatIds: ["ft_sag_iniciado_milagres"],
    unlockPattern: /iniciado dos milagres|aprender e usar milagres/i
  }
};

function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function normalize(value: string): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function getMagicGuideMeta(kind: MagicGuideKind) {
  return GUIDE_META[kind];
}

/**
 * Descobre quais guias os feitos escolhidos liberam.
 * Aceita feitos do catálogo (id/nome/efeito) e feitos de arquétipo (só nome/efeito).
 */
export function getUnlockedMagicGuides(feats: MagicGuideFeatLike[]): Array<{
  kind: MagicGuideKind;
  unlockedBy: string[];
}> {
  const result: Array<{ kind: MagicGuideKind; unlockedBy: string[] }> = [];
  const kinds: MagicGuideKind[] = ["arcana", "pacto", "milagre"];
  for (const kind of kinds) {
    const meta = GUIDE_META[kind];
    const unlockedBy: string[] = [];
    for (const feat of feats) {
      const id = String(feat.id || "");
      const name = String(feat.name || "");
      const effect = String(feat.effect || "");
      const matchesId = meta.unlockFeatIds.includes(id);
      const matchesText =
        meta.unlockPattern.test(name) || meta.unlockPattern.test(effect);
      if ((matchesId || matchesText) && name && !unlockedBy.includes(name)) {
        unlockedBy.push(name);
      }
    }
    if (unlockedBy.length) result.push({ kind, unlockedBy });
  }
  return result;
}

/** Nomes amigáveis dos feitos que liberam cada guia (para avisos). */
export function getMagicUnlockFeatNames(kind: MagicGuideKind): string {
  const meta = GUIDE_META[kind];
  switch (kind) {
    case "arcana":
      return "Iniciado no Arcano (Inicial) ou Arcano Menor (Arcano, 2 Marcos Arcanos)";
    case "pacto":
      return "Servo dos Pactos (Inicial)";
    case "milagre":
      return "Iniciado dos Milagres (Sagrado, 2 Marcos Sagrados)";
    default:
      return meta.title;
  }
}

/* ------------------------------------------------------------------ */
/* Conteúdo dos guias                                                  */
/* ------------------------------------------------------------------ */

function buildArcanaCards(): GuideCard[] {
  return [
    {
      icon: "🔓",
      title: "Quem pode conjurar",
      body: `
        <p>É preciso de um feito que conceda acesso à magia arcana e um <strong>alfabeto arcano</strong> conhecido.</p>
        <ul class="guide-list">
          <li><strong>Iniciado no Arcano</strong> (Feito Inicial): permite aprender, ler, copiar, memorizar e conjurar magias arcanas com 1 alfabeto arcano; conta como Arcano Menor e libera o estado de foco.</li>
          <li><strong>Arcano Menor</strong> (2 Marcos Arcanos): mesma permissão de acesso, com 1 alfabeto arcano e limites do Ocidental Antigo sem bônus.</li>
          <li><strong>Alfabetizado pelo Arcano</strong> (Feito Inicial): concede 1 alfabeto arcano adicional para leitura, cópia, estudo e conjuração.</li>
          <li>Outros feitos arcanos (Retenção Básica, Fórmula Repetida, Caminho Preferencial etc.) ampliam limites ou reduzem a dificuldade final.</li>
        </ul>
      `
    },
    {
      icon: "🧩",
      title: "Anatomia de uma fórmula",
      body: `
        <p>Toda fórmula arcana é escrita combinando <strong>sigilos</strong> (o elemento ou a matéria) e <strong>runas</strong> (a ação ou transformação).</p>
        <div class="guide-formula-grid">
          <div class="guide-formula-chip"><strong>Sigilos</strong><span>fogo, ar, ferro, pele, carne, sangue, ossos, som…</span></div>
          <div class="guide-formula-chip"><strong>Runas</strong><span>Mover, Moldar, Aumentar, Criar, Proteger…</span></div>
        </div>
        <p class="guide-examples"><strong>Exemplos do Grimório Mundano:</strong> Raio de Fogo = 1 sigilo de fogo + 1 runa de Mover; Voo curto = 1 sigilo de ar + 3 runas de Mover; Criar morto-vivo = 1 sigilo de ossos + 1 sigilo de carne + 1 runa de Mover + 1 runa de Moldar.</p>
        <p>No campo <strong>Fórmula / estrutura rúnica</strong> da ficha fica o registro completo da composição, com quantidade e sequência.</p>
      `
    },
    {
      icon: "📐",
      title: "Círculo, dificuldade e PPD",
      body: `
        <ul class="guide-list">
          <li><strong>Círculo / escola:</strong> classificação da fórmula (Evocação, Abjuração, Piromancia, Ilusão etc.) e grau de complexidade.</li>
          <li><strong>Dificuldade:</strong> modificador aplicado ao teste de conjuração com <strong>Arcano</strong>; fórmulas mais complexas têm dificuldades mais severas (ex.: −40, −65, −105, −240).</li>
          <li><strong>PPD:</strong> valor de potência/dano indicado no livro, quando a fórmula causa dano ou cura (ex.: 5, 13, 162).</li>
          <li><strong>Tempo, alcance, área e duração:</strong> ficam registrados nos campos da fórmula e devem ser combinados com o Mestre.</li>
          <li>Feitos como <strong>Caminho Preferencial</strong> (−10) e <strong>Estudo Focado</strong> (−10 ao memorizar) ajustam a dificuldade final.</li>
        </ul>
      `
    },
    {
      icon: "📖",
      title: "Grimório, preparação e foco",
      body: `
        <ul class="guide-list">
          <li><strong>Fórmulas memorizadas:</strong> limite = <strong>EDU + bônus</strong> (mostrado no topo da aba Magia; ajuste o bônus em “Bônus fórmulas memorizadas”). Retenção Básica dá +10; Caderno Mental passa o bônus a +25; Reserva Mnemônica a +50.</li>
          <li><strong>Grimório:</strong> guarda as fórmulas escritas. O grimório encadernado é um foco arcano e o símbolo sagrado é foco divino.</li>
          <li><strong>Estado de foco:</strong> liberado pelos feitos de acesso arcanos; usado para conjurar e sustentar fórmulas.</li>
          <li><strong>Cópia e estudo:</strong> exigem alfabeto conhecido; feitos como Leitura Rápida de Grimório, Copista Rúnico e Alfabetização Expandida aceleram ou ampliam isso.</li>
        </ul>
      `
    },
    {
      icon: "🧭",
      title: "Como registrar na ficha",
      body: `
        <ol class="guide-steps">
          <li>Abra a aba <strong>Magia</strong> e confira Sigilos disponíveis/máximos e o limite de fórmulas.</li>
          <li>Use o <strong>catálogo</strong> para adicionar fórmulas prontas ou o <strong>assistente de fórmula</strong> para montar uma criação própria (sigilos + runas + parâmetros).</li>
          <li>Revise a composição com o Mestre e ajuste dificuldade, PPD, alcance, área e duração.</li>
          <li>No grimório, o cartão da fórmula guarda todos os campos; use <strong>Testar Arcano</strong> para conjurar.</li>
        </ol>
        <p class="guide-note">O assistente sugere uma dificuldade e um PPD iniciais a partir da quantidade de sigilos e runas; os valores finais são editáveis e devem ser validados pelo Mestre.</p>
      `
    }
  ];
}

function buildPactoCards(): GuideCard[] {
  return [
    {
      icon: "🔓",
      title: "Quem pode pactuar",
      body: `
        <ul class="guide-list">
          <li><strong>Servo dos Pactos</strong> (Feito Inicial): acesso básico aos Rituais de Pacto. O limite de pactos ativos é <strong>metade da afinidade</strong> com o patrono/entidade (arredondado para baixo).</li>
          <li><strong>Servo do Pacto (Ocultista)</strong>: escolha um tipo de criatura ligada ao Outro Lado; sua afinidade com esse tipo conta como <strong>+2 níveis</strong> acima do normal para rituais de pacto.</li>
          <li><strong>Pacto de Alma Selada</strong> (8 Marcos Sociais ou Encarnados + Sangue de Fiador): +2 níveis permanentes de afinidade com o patrono escolhido (máximo 10).</li>
          <li>Arquétipo <strong>Ocultista</strong> e seus feitos também favorecem pactos e rituais.</li>
        </ul>
      `
    },
    {
      icon: "👁",
      title: "Tipos de patrono",
      body: `
        <div class="guide-entity-grid">
          <div class="guide-entity-card"><strong>Infernal</strong><span>Contratos rígidos, pagamentos elevados e cláusulas que procuram brechas.</span></div>
          <div class="guide-entity-card"><strong>Feérico</strong><span>Trocas, favores e exigências imprevisíveis.</span></div>
          <div class="guide-entity-card"><strong>Encarnado</strong><span>Vínculos com seres elementais e energia dos Eixos.</span></div>
        </div>
        <p>Cada patrono tem <strong>nível (1–5)</strong>, <strong>afinidade própria (0–10)</strong>, pagamentos/tributos e cláusulas/consequências.</p>
      `
    },
    {
      icon: "🧮",
      title: "Afinidade e limite de rituais",
      body: `
        <ul class="guide-list">
          <li><strong>Afinidade-base:</strong> (Ocultismo + Persuasão + Educação) ÷ 40, arredondado para baixo. É só o ponto de partida; cada patrono guarda um valor individual ajustável.</li>
          <li><strong>Limite de rituais:</strong> cada nível de patrono permite rituais até <strong>2 × nível do patrono</strong> (patrono nível 1 → rituais até nível 2; nível 5 → até nível 10).</li>
          <li><strong>Nível do ritual:</strong> cada ritual tem nível próprio (1–10) e categoria (<strong>Melhoria</strong>, <strong>Poder</strong> ou <strong>Outro</strong>).</li>
          <li><strong>Pactos ativos:</strong> o total de pactos ativos não deve passar da metade da afinidade com o patrono (regra de Servo dos Pactos).</li>
        </ul>
      `
    },
    {
      icon: "📜",
      title: "Pagamentos e efeitos escalonados",
      body: `
        <p>Os rituais do livro trazem três blocos: <strong>Categoria</strong>, <strong>Pagamento</strong> (varia por nível do patrono, de 1 a 5) e <strong>Efeito</strong> (escalona em níveis, como 1, 3, 6, 9 ou 1, 4, 6…).</p>
        <ul class="guide-list">
          <li>Na aba Pactos, o texto do ritual é separado nesses blocos e em linhas por nível para facilitar a consulta.</li>
          <li><strong>Pagamento</strong> é o preço recorrente: moedas, favores, sacrifícios, marcas, perda de atributos ou cláusulas.</li>
          <li><strong>Efeito</strong> é o que o ritual concede no nível atual do pacto.</li>
          <li>Use <strong>Payments / tributos gerais</strong> e <strong>Cláusulas / histórico</strong> no cartão do patrono para registrar o que foi combinado na mesa.</li>
        </ul>
      `
    },
    {
      icon: "🧭",
      title: "Como registrar na ficha",
      body: `
        <ol class="guide-steps">
          <li>Abra a aba <strong>Pactos</strong> → seção <strong>Patronos</strong> e crie o patrono com nome, tipo e nível.</li>
          <li>Confira a afinidade-base calculada e ajuste a afinidade do patrono (0–10).</li>
          <li>Adicione rituais pelo catálogo ou crie um ritual manual; o nível máximo é 2 × nível do patrono.</li>
          <li>Ajuste o nível de cada ritual (1–10), marque se está ativo e revise pagamento/efeito nos blocos estruturados.</li>
          <li>Use a seção <strong>Usurpação</strong> para rituais das linhagens Natural, Fragmento e Corrente (afinidades independentes).</li>
        </ol>
      `
    }
  ];
}

function buildMilagreCards(): GuideCard[] {
  return [
    {
      icon: "🔓",
      title: "Quem pode usar milagres",
      body: `
        <ul class="guide-list">
          <li><strong>Iniciado dos Milagres</strong> (Feito Sagrado, 2 Marcos Sagrados): você passa a poder aprender e usar milagres; escolha uma divindade e um domínio principal.</li>
          <li><strong>Feitos Sagrados</strong> como Centelha da Graça, Vigília do Rebanho, Verbo de Censura, Unção Bélica, Passo do Peregrino e Muralha de Devoção são <strong>milagres por si sós</strong> e podem ser usados mesmo sem outros milagres (cada um indica seu pré-requisito).</li>
          <li><strong>Testemunha do Milagre</strong>: +10 pontos de Graça para quantidade de milagres, mas não permite milagres de mais de 2 domínios.</li>
          <li><strong>Devoto do Panteão</strong>: sem penalidade por ter milagres de mais de um arquétipo.</li>
        </ul>
      `
    },
    {
      icon: "🕊",
      title: "Fé, Graça e Religião",
      body: `
        <ul class="guide-list">
          <li><strong>Graça derivada:</strong> FÉ ÷ 4, arredondado para baixo. O valor fica editável (Graça atual e máxima) para registrar bônus e ajustes do Mestre.</li>
          <li><strong>Teste para canalizar:</strong> usa a perícia <strong>Religião</strong>.</li>
          <li>Some bônus de feitos e itens (ex.: símbolo sagrado consagrado, +5 em Religião) ao valor exibido na aba.</li>
          <li>Milagres do catálogo indicam o domínio/arquétipo e a faixa de Graça em que ficam disponíveis.</li>
        </ul>
      `
    },
    {
      icon: "⛪",
      title: "Divindade, domínios, proibições e votos",
      body: `
        <ul class="guide-list">
          <li>Escolha a divindade na aba <strong>Milagres</strong>; o guia mostra domínios, <strong>proibições</strong>, <strong>votos/juramentos</strong>, <strong>tabu absoluto</strong> e a <strong>Graça divina</strong> própria dela.</li>
          <li>Marque os princípios assumidos para acompanhar a devoção — o checkbox registra que o personagem conhece e assumiu a regra, não uma violação.</li>
          <li><strong>Descrente:</strong> 1 milagre a menos, +1 voto, +1 proibição e +1 tabu adicionais; recebe 4 marcos livres que funcionam como a Graça de uma divindade.</li>
          <li>Divindades personalizadas podem ser registradas no campo de nome do dogma.</li>
        </ul>
      `
    },
    {
      icon: "✨",
      title: "Milagres concedidos x feitos sagrados",
      body: `
        <ul class="guide-list">
          <li><strong>Milagres concedidos:</strong> adicionados pelo catálogo (filtro por domínio ou Graça) ou manualmente; entram na lista de milagres com custo em Graça e efeito.</li>
          <li><strong>Feitos sagrados:</strong> aparecem na lista de feitos sagrados da aba e também podem ser adicionados à ficha como feitos.</li>
          <li>Os milagres escalonam por Graça/domínio (ex.: Curandeiro — Graça 1-2, 3-4, 5-6…); registre o custo e o efeito conforme o nível atual.</li>
          <li>Itens como símbolo sagrado consagrado funcionam como foco divino.</li>
        </ul>
      `
    },
    {
      icon: "🧭",
      title: "Como registrar na ficha",
      body: `
        <ol class="guide-steps">
          <li>Abra a aba <strong>Milagres</strong>, escolha a divindade e confira Graça calculada (FÉ ÷ 4) e Religião.</li>
          <li>Atualize Graça atual/máxima conforme descanso, bônus e ajustes da mesa.</li>
          <li>Adicione milagres pelo catálogo (filtrando por domínio) ou crie um milagre manual.</li>
          <li>Adicione feitos sagrados à ficha pelos cartões da lista de feitos sagrados.</li>
          <li>Marque proibições, votos e tabu assumidos para registrar a devoção.</li>
        </ol>
      `
    }
  ];
}

const GUIDE_CARDS: Record<MagicGuideKind, () => GuideCard[]> = {
  arcana: buildArcanaCards,
  pacto: buildPactoCards,
  milagre: buildMilagreCards
};

/** Conteúdo do guia em cartões (sem <details>). */
export function renderMagicGuideContent(
  kind: MagicGuideKind,
  options: { unlockedBy?: string[] } = {}
): string {
  const meta = GUIDE_META[kind];
  const cards = GUIDE_CARDS[kind]();
  const unlocked = options.unlockedBy?.length
    ? `<div class="guide-unlocked"><strong>Liberado por:</strong> ${options.unlockedBy
        .map((name) => `<span class="guide-unlocked-chip">${esc(name)}</span>`)
        .join(" ")}</div>`
    : "";
  return `
    <div class="magic-guide-content magic-guide-${kind}">
      ${unlocked}
      <div class="guide-card-grid">
        ${cards
          .map(
            (card) => `
          <article class="guide-card">
            <header class="guide-card-head"><span class="guide-card-icon" aria-hidden="true">${card.icon}</span><h4>${esc(card.title)}</h4></header>
            <div class="guide-card-body">${card.body}</div>
          </article>`
          )
          .join("")}
      </div>
    </div>
  `;
}

/** Painel expansível do guia para as abas da ficha. */
export function renderMagicGuideDetails(
  kind: MagicGuideKind,
  options: MagicGuideOptions = {}
): string {
  const meta = GUIDE_META[kind];
  const unlocked = options.unlockedBy?.length
    ? `<div class="guide-unlocked"><strong>Liberado por:</strong> ${options.unlockedBy
        .map((name) => `<span class="guide-unlocked-chip">${esc(name)}</span>`)
        .join(" ")}</div>`
    : "";
  return `
    <details class="magic-guide-panel" ${options.open ? "open" : ""}>
      <summary class="magic-guide-summary">
        <span class="magic-guide-summary-icon" aria-hidden="true">${meta.icon}</span>
        <span class="magic-guide-summary-copy">
          <strong>${esc(meta.title.toUpperCase())}</strong>
          <small>${esc(meta.subtitle)}</small>
        </span>
        <span class="magic-guide-summary-toggle" aria-hidden="true">Mostrar guia</span>
      </summary>
      <div class="magic-guide-body">
        ${unlocked}
        ${renderMagicGuideContent(kind, {})}
      </div>
    </details>
  `;
}
