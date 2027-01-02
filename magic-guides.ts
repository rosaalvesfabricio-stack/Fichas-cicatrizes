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

export type MagicGuideKind = "arcana" | "pacto" | "milagre" | "elemental";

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
    unlockArchetypes?: string[];
  }
> = {
  arcana: {
    title: "Guia da Magia Arcana",
    short: "Magia Arcana",
    icon: "✦",
    subtitle: "Alfabetos, caminhos, sigilos, runas, PPD, dificuldade e grimório.",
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
  },
  elemental: {
    title: "Guia da Magia Elemental",
    short: "Magia Elemental",
    icon: "&#128293;",
    subtitle: "Herdeiro e Meio Encarnado: Energia Elemental, estilo, elemento, BDE, ataques e recuperação.",
    unlockFeatIds: ["ft_init_meio_encarnado"],
    unlockPattern: /meio encarnado|heran[cç]a (brutal|precisa|ampla|dupla)/i,
    unlockArchetypes: ["Herdeiro"]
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
export function getUnlockedMagicGuides(feats: MagicGuideFeatLike[], archetype?: string): Array<{
  kind: MagicGuideKind;
  unlockedBy: string[];
}> {
  const result: Array<{ kind: MagicGuideKind; unlockedBy: string[] }> = [];
  const kinds: MagicGuideKind[] = ["arcana", "pacto", "milagre", "elemental"];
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
    const archetypeMatch = (meta.unlockArchetypes || []).find(name => normalize(name) === normalize(String(archetype || "")));
    if (archetypeMatch) {
      const label = "Arquétipo " + archetypeMatch;
      if (!unlockedBy.includes(label)) unlockedBy.push(label);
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
    case "elemental":
      return "Arquétipo Herdeiro ou feito Meio Encarnado (Inicial)";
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
      icon: "🔤",
      title: "Alfabetos rúnicos",
      body: `
        <p>Magias arcanas <strong>não têm escola nem círculo</strong>: a fórmula é escrita em um dos alfabetos rúnicos conhecidos pelo personagem.</p>
        <ul class="guide-list">
          <li><strong>Ocidental Antigo:</strong> −40 de dificuldade; até 2 sigilos por runa (máximo de 3 sigilos no feitiço) e até 3 runas.</li>
          <li><strong>Novo Arcano:</strong> metade do tempo comum de escrita/memorização; até 3 sigilos por runa e até 4 runas.</li>
          <li><strong>Tradicional:</strong> sem penalidade extra; até 3 sigilos por runa e até 6 runas.</li>
        </ul>
      `
    },
    {
      icon: "🧩",
      title: "Anatomia de uma fórmula",
      body: `
        <p>Toda fórmula arcana combina <strong>sigilos</strong> (o elemento ou a matéria) e <strong>runas</strong> (a ação ou transformação).</p>
        <div class="guide-formula-grid">
          <div class="guide-formula-chip"><strong>Sigilos</strong><span>elementos dos Caminhos Orgânico, Mineral e Elemental, cada um com nível de 1 a 5.</span></div>
          <div class="guide-formula-chip"><strong>Runas</strong><span>apenas 4: Moldar, Mover, Aumentar e Diminuir.</span></div>
        </div>
        <p class="guide-examples"><strong>Exemplos:</strong> Raio de Fogo = 1 sigilo de Fogo (Elemental, nível 3) + 1 runa de Mover; Voo curto = 1 sigilo de Ar (Elemental, nível 2) + 3 runas de Mover; Criar morto-vivo = 1 sigilo de Ossos (Orgânico, nível 3) + 1 sigilo de Carne (Orgânico, nível 2) + 1 runa de Mover + 1 runa de Moldar.</p>
        <p>No campo <strong>Fórmula / estrutura rúnica</strong> da ficha fica o registro completo da composição, com quantidade e sequência.</p>
      `
    },
    {
      icon: "📐",
      title: "Dificuldade, chance e PPD",
      body: `
        <ul class="guide-list">
          <li><strong>Níveis dos sigilos:</strong> cada nível retira uma porcentagem da chance de sucesso — nível 1 (${"-40"}%), 2 (${"-50"}%), 3 (${"-65"}%), 4 (${"-80"}%) e 5 (${"-90"}%).</li>
          <li><strong>Dificuldade:</strong> usa a penalidade do elemento principal (maior penalidade); elementos adicionais do mesmo Caminho valem metade (arredondada para múltiplo de 5) e de outro Caminho valem integral; repetir o mesmo elemento custa −5 por sigilo extra. Somam-se a penalidade por quantidade de runas (0, −15, −30, −50, −70, −90), o bônus do alfabeto e o tempo adicional (até +200).</li>
          <li><strong>Chance de conclusão:</strong> Arcano total + dificuldade final, limitada entre 0% e 100%.</li>
          <li><strong>PPD total:</strong> runas (2, 5, 10, 20, 40, 80) + tempo de conjuração (5 s = 2; 1 min = 6; 10 min = 13; 1 h = 24; 1 dia = 40; 1 semana = 62) + sigilos (1 = 1 até 13 ou mais = 80).</li>
          <li><strong>Dano:</strong> o PPD por alvo/turno define a faixa na tabela de Dano por PPD Total. Cada runa de <strong>Aumentar</strong> desloca a faixa uma casa para baixo; múltiplos alvos dividem o PPD (arredondando para baixo); dano contínuo divide o PPD pelos turnos máximos de sustentação.</li>
        </ul>
      `
    },
    {
      icon: "📏",
      title: "Tempo, distância, área e duração",
      body: `
        <ul class="guide-list">
          <li><strong>Tempo de conjuração:</strong> mínimo de 5 segundos (1 turno). O tempo adicional (1 min, 10 min, 1 h, 1 dia ou 1 semana) aumenta o PPD e reduz a dificuldade em +20, +50, +80, +120 ou +200.</li>
          <li><strong>Distância:</strong> sem a runa Mover, a origem é sempre <strong>Toque</strong>. Com N runas de Mover: 9, 18, 36, 72, 144 ou 288+ metros por turno.</li>
          <li><strong>Área / escala:</strong> 1 sigilo = tamanho de uma pessoa; 2 = carroça até quarto completo; 3 = casa inteira; runas seguintes dobram a escala anterior. <strong>Aumentar</strong> amplia a escala (1ª +0,5x, depois 1,5x → 3,5x → 7,5x → 15,5x → 31,5x) e <strong>Diminuir</strong> reduz (−0,25x, −0,125x…).</li>
          <li><strong>Duração:</strong> Aumentar, Diminuir e Moldar são permanentes em elementos estáveis; Mover mantém a ordem até completar ou falhar. A ficha aceita duração <strong>Indefinida</strong> ou em <strong>turnos</strong>.</li>
        </ul>
      `
    },
    {
      icon: "📖",
      title: "Grimório, preparação e foco",
      body: `
        <ul class="guide-list">
          <li><strong>Fórmulas memorizadas:</strong> limite = <strong>EDU + bônus</strong> (mostrado no topo da aba Magia; ajuste o bônus em “Bônus fórmulas memorizadas”). Retenção Básica dá +10; Caderno Mental passa o bônus a +25; Reserva Mnemônica a +50.</li>
          <li><strong>Custo em fórmulas:</strong> runas (1 = 15, 2 = 30, 3 = 60, 4 = 110, 5 = 200, 6 = 350) + sigilos (1 = 10, 2 = 20, 3 = 35, 4 = 55, 5 = 85 e +35 por sigilo adicional). A memorização leva 1 fórmula por minuto; o alfabeto Novo Arcano reduz o tempo pela metade.</li>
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
          <li>Use o <strong>assistente de fórmula</strong> para montar a criação (alfabeto, caminho e sigilos, runas, efeito, tempo e ajustes) ou adicione uma fórmula manual.</li>
          <li>Revise a composição com o Mestre e ajuste dificuldade, chance, PPD, distância, área e duração.</li>
          <li>No grimório, o cartão da fórmula guarda todos os campos; use <strong>Testar Arcano</strong> para conjurar.</li>
        </ol>
        <p class="guide-note">O assistente calcula dificuldade, chance de conclusão, PPD, dano e custo em fórmulas pelas tabelas do livro; os valores podem ser ajustados manualmente pelo Mestre.</p>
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

function buildElementalCards(): GuideCard[] {
  return [
    {
      icon: "&#128293;",
      title: "Quem usa magia elemental",
      body: `
        <p>A magia elemental é inata ao corpo e à origem do personagem. As duas portas principais são:</p>
        <ul class="guide-list">
          <li><strong>Herdeiro</strong> (Arquétipo): recebeu poder de uma fonte externa transformado em parte permanente do corpo. Usa os feitos de Herança para moldar o gasto de EE e escolher o estilo/elemento.</li>
          <li><strong>Meio Encarnado</strong> (Feito Inicial): alta contaminação por energia de Eixo ou descendência alterada; recebe a Perícia Elemental do elemento escolhido e a reserva de Energia Elemental.</li>
          <li>Os ataques elementais são testes da <strong>Perícia Elemental</strong> (atributo-chave <strong>CAR</strong>) contra a Defesa do alvo. A Perícia Elemental usa o nome do elemento escolhido.</li>
          <li>Feitos como <strong>Herança Brutal</strong>, <strong>Herança Precisa</strong>, <strong>Herança Ampla</strong> e <strong>Herança Dupla</strong> ajustam custos, dano, área ou permitem dois elementos.</li>
        </ul>
      `
    },
    {
      icon: "&#9889;",
      title: "Energia Elemental (EE)",
      body: `
        <ul class="guide-list">
          <li><strong>EE máxima</strong> = piso((Vigor + CAR) ÷ 2). \`Vigor\` é a perícia Vigor final e \`CAR\` é o Carisma do personagem; a ficha recalcula sozinha.</li>
          <li><strong>EE atual</strong> é a reserva gasta durante a sessão. Cada ataque consome \`EE base + custo de área + custo de distância\`.</li>
          <li><strong>Estilos e elementos:</strong></li>
        </ul>
        <div class="guide-entity-grid">
          <div class="guide-entity-card"><strong>Líquido</strong><span>Água, Sangue, Ácido.</span></div>
          <div class="guide-entity-card"><strong>Sólido</strong><span>Pedra, Metal, Gelo, Ossos, Cristais.</span></div>
          <div class="guide-entity-card"><strong>Energia</strong><span>Fogo, Relâmpago, Luz, Pecado.</span></div>
        </div>
        <p>Com <strong>Herança Dupla</strong>, escolha dois elementos diferentes coerentes com a origem do Herdeiro. Sem EE suficiente, o ataque não pode ser realizado.</p>
      `
    },
    {
      icon: "&#128293;",
      title: "Bônus de Dano Elemental (BDE)",
      body: `
        <p>O BDE depende da metade da EE máxima (EE máxima ÷ 2) e entra na fórmula de dano dos ataques elementais:</p>
        <ul class="guide-list">
          <li><strong>2 a 60:</strong> −1 de dano.</li>
          <li><strong>61 a 65:</strong> 0 (sem bônus).</li>
          <li><strong>66 a 70:</strong> +1 de dano.</li>
          <li><strong>80 a 90:</strong> +1d4 de dano.</li>
          <li><strong>91 a 100:</strong> +1d6 de dano.</li>
          <li><strong>71 a 79:</strong> o manual v0.9 não define faixa — a ficha avisa e não presume valor.</li>
          <li>Fora dessas faixas: sem faixa definida no manual; confirme com o Mestre.</li>
        </ul>
      `
    },
    {
      icon: "&#127919;",
      title: "Custo, área, distância e dano",
      body: `
        <p>O dano do ataque vem da <strong>EE base</strong> gasta, reduzida por faixas conforme a área e a distância escolhidas.</p>
        <ul class="guide-list">
          <li><strong>Faixas de dano por EE base:</strong> 1 → 1d4; 2 → 1d6; 4 → 1d8; 5 → 1d10; 8 → 2d6; 10 → 2d8; 20 → 3d8; 30 → 4d8; 40 → 4d10; 50 ou 60 → 5d10.</li>
          <li><strong>Área (custo em EE):</strong> alvo único 1,5 m = 0; pequena 3 m = 5; média 4,5 m = 10; ampliada 6 m = 12; ampliada 7,5 m = 13; ampla 9 m = 15; ampliada 10,5 m = 18; grande 12 m = 20.</li>
          <li><strong>Distância (custo em EE):</strong> até 1,5 m = 0; 3 m = 1; 9 m = 3; 18 m = 6; 27 m = 9; 36 m = 13; 45 m = 17.</li>
          <li><strong>Ajuste do estilo:</strong> Líquido reduz o custo de área pelo índice da faixa (mínimo 0); Sólido reduz o custo de distância pelo índice da faixa (mínimo 0); Energia aumenta área e distância pelo índice da faixa.</li>
          <li><strong>Redução de dano:</strong> cada faixa de área reduz 1 faixa de dano; cada 2 faixas de distância reduzem mais 1 (\`penalidade = índice de área + piso(índice de distância ÷ 2)\`). O dano nunca fica abaixo da primeira faixa (1d4).</li>
          <li><strong>Custo final:</strong> EE base + custo ajustado de área + custo ajustado de distância.</li>
        </ul>
      `
    },
    {
      icon: "&#128260;",
      title: "Recuperação de EE",
      body: `
        <ul class="guide-list">
          <li><strong>Líquido — Regenerar:</strong> a cada hora sem usar EE, durante descanso de qualquer tipo, recupera \`1d10 + piso(EE máxima ÷ 20)\` EE.</li>
          <li><strong>Sólido — Absorver:</strong> fonte 1 (ação padrão) recupera 1d6 EE; fonte 2 (1 minuto) recupera 3d6 EE; fonte 3 (1 hora) recupera 4d10 EE. Só fontes naturais do elemento; fontes mágicas não são absorvidas.</li>
          <li><strong>Energia:</strong> recebe <strong>Regenerar</strong> e <strong>Absorver</strong> (apenas fontes naturais compatíveis; fontes mágicas não podem ser absorvidas).</li>
          <li>Fora dessas formas, recupere apenas por descanso/regras da mesa e ajuste a <strong>EE atual</strong> na aba Meio-Encarnado.</li>
        </ul>
      `
    },
    {
      icon: "&#128221;",
      title: "Como registrar na ficha",
      body: `
        <ol class="guide-steps">
          <li>Na criação, escolha o arquétipo <strong>Herdeiro</strong> ou o feito inicial <strong>Meio Encarnado</strong> e distribua a Perícia Elemental (PPP normais; ao adquirir depois, ganha piso((CAR + Vigor) ÷ 4) pontos).</li>
          <li>Abra a aba <strong>Meio-Encarnado</strong> (ou Magia Elemental): confira Vigor, CAR e EE máxima calculada; escolha <strong>estilo elemental</strong> e <strong>elemento</strong>.</li>
          <li>Registre a <strong>EE atual</strong> conforme gasto e recuperação; acompanhe o <strong>BDE</strong> e a sobrecarga/corrupção.</li>
          <li>Em <strong>Ataques Elementais</strong>, crie presets com EE base, área e distância; a ficha mostra custo final e dano calculados.</li>
          <li>Adicione o ataque ao <strong>Combate</strong> (ou use o seletor de ataques de Meio-Encarnado) para rolar contra a Defesa do alvo e aplicar dano.</li>
        </ol>
        <p class="guide-note">Os valores de custo, dano e BDE seguem as tabelas usadas pela ficha; ajustes narrativos ou de mesa podem ser anotados nas observações do ataque.</p>
      `
    }
  ];
}

const GUIDE_CARDS: Record<MagicGuideKind, () => GuideCard[]> = {
  arcana: buildArcanaCards,
  pacto: buildPactoCards,
  milagre: buildMilagreCards,
  elemental: buildElementalCards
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
