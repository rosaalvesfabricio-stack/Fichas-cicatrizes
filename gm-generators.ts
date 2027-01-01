/**
 * Geradores do Mestre — Cicatrizes v0.20.0
 *
 * Módulo puro (sem SDK do Owlbear), para poder ser testado isoladamente.
 * Reúne:
 *  - Gerador de combate por bioma, com sorteio de dificuldade, usando as
 *    criaturas do bestiário quando disponíveis (e um elenco genérico de
 *    reserva para cada bioma);
 *  - Gerador de perigos gerais (ambiente, clima, armadilhas, sobrenatural,
 *    viagem, descanso, recursos...);
 *  - Tabela ampla de eventos aleatórios variados (não só combate): encontros
 *    sociais, maravilhas, presságios, oportunidades, acidentes, comércio,
 *    criaturas neutras, festivais, mistérios etc.
 */

export type Rng = () => number;

export interface BestiaryEntryLite {
  id: string;
  name: string;
  creatureType?: string;
  category?: string;
  calamity?: string;
}

/* =========================================================
   BIOMAS E DIFICULDADES
========================================================= */

export type BiomeId =
  | "floresta"
  | "montanha"
  | "planicie"
  | "pantano"
  | "deserto"
  | "ruinas"
  | "caverna"
  | "cidade"
  | "estrada"
  | "costa"
  | "neve"
  | "vulcao"
  | "masmorra";

export interface BiomeOption {
  id: BiomeId;
  name: string;
  icon: string;
  description: string;
  keywords: string[];
  categories: string[];
  fallbackRoster: string[];
}

export const BIOMES: BiomeOption[] = [
  {
    id: "floresta",
    name: "Floresta / Bosque",
    icon: "🌲",
    description: "Matas fechadas, clareiras, trilhas de caça e bosques antigos.",
    keywords: ["lobo", "urso", "leao", "leão", "flor", "folha", "mata", "bosque", "cervo", "javali", "krorot", "verdejante", "flores", "brilhalume", "ave", "rapina", "trepadeira", "fungo", "feerico", "feérico", "serva", "cacador", "caçador", "mandibula", "mandíbula", "parasita", "aranha", "silvestre"],
    categories: ["Besta", "Flora", "Feérico"],
    fallbackRoster: ["Matilha de lobos famintos", "Javali de presas tortas", "Urso territorial", "Enxame de vespas gigantes", "Cervo corrompido", "Cipó estrangulador", "Espírito do bosque", "Caçador furtivo"]
  },
  {
    id: "montanha",
    name: "Montanha / Colinas",
    icon: "⛰️",
    description: "Encostas íngremes, penhascos, minas abandonadas e altiplanos.",
    keywords: ["pedra", "eixo", "anao", "anão", "mineiro", "krorot", "lobo-alfa", "urso", "wyvern", "draco", "golem", "hiena", "cavaleiro", "sentinela", "guerreiro", "forja"],
    categories: ["Gigante", "Construto", "Besta", "Draco"],
    fallbackRoster: ["Cabrito-das-rochas gigante", "Bando de krorots", "Wyvern de penhasco", "Elemental de pedra", "Guardião da mina", "Ave de rapina gigante", "Batedor anão hostil"]
  },
  {
    id: "planicie",
    name: "Planície / Campos",
    icon: "🌾",
    description: "Campos abertos, pastagens, campos de batalha antigos e estradas de terra.",
    keywords: ["lobo", "cavalo", "javali", "batedor", "campon", "mercen", "sargento", "capitao", "capitão", "pastor", "ave", "rapina", "leao", "leão", "hiena", "cavaleiro", "carroceiro", "curandeira", "herbalista"],
    categories: ["Besta", "Soldado", "Civil"],
    fallbackRoster: ["Matilha de lobos da pradaria", "Bando de saqueadores", "Touro selvagem enraivecido", "Ave de rapina gigante", "Batedor inimigo", "Cavaleiros errantes", "Enxame de gafanhotos"]
  },
  {
    id: "pantano",
    name: "Pântano / Brejo",
    icon: "🐸",
    description: "Lodo, águas paradas, árvores mortas e névoa constante.",
    keywords: ["musgo", "zumbi", "morto", "trepadeira", "fungo", "mandibula", "mandíbula", "espectro", "noiva", "barqueiro", "acolito", "acólito", "carcereiro", "parasita", "flor", "serpente", "sapo", "rã"],
    categories: ["Vagante", "Flora", "Monstruosidade"],
    fallbackRoster: ["Zumbi coberto de lodo", "Sanguessuga gigante", "Crocodilo do brejo", "Fogo-fátuo hostil", "Cultista do pântano", "Trepadeira afogada", "Enxame de mosquitos"]
  },
  {
    id: "deserto",
    name: "Deserto / Salinas",
    icon: "🏜️",
    description: "Dunas, salinas, ruínas soterradas e calor implacável.",
    keywords: ["areia", "salina", "lagarto", "serpente", "batedor", "escudeira", "oku", "herbalista", "hiena", "escorpiao", "escorpião", "batedor-das-areias", "javali"],
    categories: ["Besta", "Soldado", "Civil"],
    fallbackRoster: ["Serpente-das-dunas", "Escorpião gigante", "Bando de saqueadores do deserto", "Lagarto de sal", "Abutre carniceiro", "Elemental de areia", "Espírito sedento"]
  },
  {
    id: "ruinas",
    name: "Ruínas / Cemitério",
    icon: "🏚️",
    description: "Cidades mortas, templos caídos, tumbas e campos de batalha esquecidos.",
    keywords: ["esqueleto", "espectro", "morto", "zumbi", "cavaleiro", "rosto", "golem", "coveiro", "carcereiro", "noiva", "trepadeira", "veterano", "retornado", "sentinela", "portao", "portão"],
    categories: ["Vagante", "Construto"],
    fallbackRoster: ["Esqueletos guardiões", "Espectro errante", "Zumbi apodrecido", "Golem de portão", "Cultista saqueador de túmulos", "Sombra rancorosa", "Cão espectral"]
  },
  {
    id: "caverna",
    name: "Caverna / Subsolo",
    icon: "🕳️",
    description: "Túneis escuros, estalactites, rios subterrâneos e ninhos.",
    keywords: ["hiena", "lobo", "krorot", "golem", "elemental", "musgo", "zumbi", "portador", "mandibula", "mandíbula", "urso", "morcego", "aranha", "fungo"],
    categories: ["Besta", "Vagante", "Construto"],
    fallbackRoster: ["Hiena das cavernas", "Enxame de morcegos", "Aranha gigante", "Krorot adulto", "Zumbi do musgo negro", "Elemental de rocha", "Rato gigante"]
  },
  {
    id: "cidade",
    name: "Cidade / Vila",
    icon: "🏘️",
    description: "Ruas movimentadas, becos, guildas, mercados e conspirações.",
    keywords: ["sentinela", "besteiro", "lanceiro", "soldado", "guarda", "pistoleiro", "mercen", "campon", "ferreiro", "mercadora", "coveiro", "pregador", "culto", "acolito", "acólito", "devoto", "arcanista", "ritualista", "sentinela", "veterano", "espie", "ladrao", "ladrão", "cattus"],
    categories: ["Soldado", "Civil", "Cultista", "Povo"],
    fallbackRoster: ["Guarda da cidade corrupto", "Bando de ladrões de beco", "Capanga de guilda", "Cultista infiltrado", "Assassino contratado", "Cão de guarda raivoso", "Mercenário bêbado"]
  },
  {
    id: "estrada",
    name: "Estrada / Fronteira",
    icon: "🛤️",
    description: "Caravanas, postos de troca, pontes e emboscadas de beira de estrada.",
    keywords: ["pistoleiro", "mercen", "capitao", "capitão", "batedor", "carroceiro", "curandeira", "lobo", "soldado", "sargento", "cavaleiro", "cavalo", "sentido"],
    categories: ["Soldado", "Civil", "Besta"],
    fallbackRoster: ["Emboscada de salteadores", "Matilha de lobos da estrada", "Bando de mercenários", "Cavaleiros de patrulha", "Batedores inimigos", "Urso faminto", "Ladrões de caravana"]
  },
  {
    id: "costa",
    name: "Costa / Ilhas",
    icon: "🌊",
    description: "Praias, falésias, portos, recifes e mares revoltos.",
    keywords: ["salina", "mergulhadora", "barqueiro", "portos", "elemental", "rio", "ave", "rapina", "serpente", "lagarto", "mercen", "pirata", "mar"],
    categories: ["Besta", "Povo", "Civil"],
    fallbackRoster: ["Piratas saqueadores", "Caranguejo gigante", "Sereia hostil", "Elemental da maré", "Ave marinha agressiva", "Afogado vagante", "Contrabandistas do porto"]
  },
  {
    id: "neve",
    name: "Neve / Gelo",
    icon: "❄️",
    description: "Tundras congeladas, geleiras, nevascas e abrigos isolados.",
    keywords: ["neve", "gelo", "lobo", "krorot", "urso", "hiena", "morto", "espectro", "prata", "elemental", "cavaleiro", "batedor", "krorot-jovem"],
    categories: ["Besta", "Vagante", "Elemental"],
    fallbackRoster: ["Lobos das neves", "Krorot adulto", "Urso-polar faminto", "Espírito do gelo", "Bando de caçadores da tundra", "Zumbi congelado", "Yeti das geleiras"]
  },
  {
    id: "vulcao",
    name: "Vulcão / Terras Queimadas",
    icon: "🌋",
    description: "Lava, cinzas, forjas infernais e criaturas do fogo e do abismo.",
    keywords: ["brasa", "fogo", "incendiario", "incendiário", "primevo", "devorador", "diabo", "diaba", "demonio", "demônio", "infernal", "abismo", "abissal", "horror", "draco", "wyvern", "quimera", "tita", "titã", "tefra"],
    categories: ["Infernal", "Encarnado", "Monstruosidade", "Draco"],
    fallbackRoster: ["Elemental de brasa", "Diabrete incendiário", "Cão infernal", "Demônio menor", "Salamandra de magma", "Cultista de Téfra", "Ave de fogo"]
  },
  {
    id: "masmorra",
    name: "Masmorra / Templo",
    icon: "🕯️",
    description: "Corredores apertados, salas rituais, armadilhas e guardiões antigos.",
    keywords: ["culto", "cultista", "acolito", "acólito", "devoto", "ritualista", "arcanista", "pacto", "golem", "esqueleto", "zumbi", "diabo", "demonio", "demônio", "cria", "infernal", "quimera", "horror", "carcereiro", "noiva", "espectro"],
    categories: ["Cultista", "Construto", "Vagante", "Infernal"],
    fallbackRoster: ["Cultistas fanáticos", "Esqueletos guardiões", "Golem de pedra", "Ritualista de pacto", "Diabrete menor", "Zumbi de masmorra", "Cão de carne costurada"]
  }
];

export type DifficultyTier = "trivial" | "facil" | "medio" | "dificil" | "mortal";

export interface DifficultyOption {
  id: DifficultyTier;
  name: string;
  minRoll: number;
  maxRoll: number;
  minEnemies: number;
  maxEnemies: number;
  calamities: string[];
  description: string;
  budgetLabel: string;
}

export const DIFFICULTY_TIERS: DifficultyOption[] = [
  { id: "trivial", name: "Trivial", minRoll: 1, maxRoll: 14, minEnemies: 1, maxEnemies: 2, calamities: ["Menor", "Não classificada"], description: "Um ou dois inimigos fracos; serve para aquecer o ritmo ou mostrar o perigo do lugar.", budgetLabel: "Baixo risco" },
  { id: "facil", name: "Fácil", minRoll: 15, maxRoll: 38, minEnemies: 2, maxEnemies: 3, calamities: ["Menor", "Não classificada"], description: "Grupo pequeno que consome poucos recursos se enfrentado com cuidado.", budgetLabel: "Poucos recursos" },
  { id: "medio", name: "Médio", minRoll: 39, maxRoll: 66, minEnemies: 2, maxEnemies: 4, calamities: ["Menor", "Maior", "Não classificada"], description: "Desafio equilibrado com um líder ou criatura maior e apoiadores.", budgetLabel: "Recursos moderados" },
  { id: "dificil", name: "Difícil", minRoll: 67, maxRoll: 87, minEnemies: 3, maxEnemies: 5, calamities: ["Maior", "Avançada"], description: "Encontro perigoso: exige posicionamento, foco de fogo e talvez fuga.", budgetLabel: "Muitos recursos" },
  { id: "mortal", name: "Mortal", minRoll: 88, maxRoll: 100, minEnemies: 3, maxEnemies: 6, calamities: ["Avançada", "Superior", "Desgraça", "Maior"], description: "Ameaça devastadora com uma criatura de destaque e várias escoltas.", budgetLabel: "Risco de morte" }
];

export const DIFFICULTY_BY_ID: Record<DifficultyTier, DifficultyOption> = DIFFICULTY_TIERS.reduce((acc, tier) => {
  acc[tier.id] = tier;
  return acc;
}, {} as Record<DifficultyTier, DifficultyOption>);

export const BIOME_BY_ID: Record<BiomeId, BiomeOption> = BIOMES.reduce((acc, biome) => {
  acc[biome.id] = biome;
  return acc;
}, {} as Record<BiomeId, BiomeOption>);

function normalizeText(value: unknown): string {
  return String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function randomUnit(rng: Rng): number {
  const value = Number(rng());
  if (!Number.isFinite(value)) return 0.5;
  if (value <= 0) return 0;
  if (value >= 1) return 0.999999;
  return value;
}

function randInt(rng: Rng, min: number, max: number): number {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  return lo + Math.floor(randomUnit(rng) * (hi - lo + 1));
}

function pickOne<T>(rng: Rng, list: T[]): T | null {
  if (!list.length) return null;
  return list[Math.floor(randomUnit(rng) * list.length)];
}

function shuffle<T>(rng: Rng, list: T[]): T[] {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(randomUnit(rng) * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/* =========================================================
   GERADOR DE COMBATE
========================================================= */

export interface EncounterEnemy {
  bestiaryId?: string;
  name: string;
  count: number;
  role: string;
  note: string;
}

export interface EncounterResult {
  biome: BiomeId;
  biomeName: string;
  biomeIcon: string;
  difficulty: DifficultyTier;
  difficultyName: string;
  difficultyRoll: number;
  budgetLabel: string;
  title: string;
  summary: string;
  enemies: EncounterEnemy[];
  objective: string;
  terrain: string;
  tactics: string;
  complication: string;
  reward: string;
  usedBestiary: boolean;
}

export interface DifficultyRoll {
  tier: DifficultyTier;
  roll: number;
}

export function rollDifficulty(rng: Rng = Math.random): DifficultyRoll {
  const roll = randInt(rng, 1, 100);
  const tier = DIFFICULTY_TIERS.find(option => roll >= option.minRoll && roll <= option.maxRoll)?.id || "medio";
  return { tier, roll };
}

const ENCOUNTER_TITLES: Record<BiomeId, string[]> = {
  floresta: ["Sombra entre as árvores", "Clareira silenciosa demais", "Trilha marcada por garras", "Emboscada no bosque", "Ninho na copa"],
  montanha: ["Pedras rolando encosta abaixo", "Passagem disputada", "Ninho no penhasco", "Eco na garganta da montanha", "Guardiões da mina"],
  planicie: ["Poeira no horizonte", "Travessia interrompida", "Círculo na relva", "Assalto na pradaria", "Cavalgada hostil"],
  pantano: ["Águas turvas se movem", "Luzes na névoa", "Passagem alagada", "Culto no brejo", "Lodo que respira"],
  deserto: ["Areia levantada pelo vento", "Miragem que se aproxima", "Oásis disputado", "Túmulo de sal", "Emboscada nas dunas"],
  ruinas: ["Ruínas que não estão vazias", "Sinos sob os escombros", "Portão selado", "Procissão silenciosa", "Guardiões de pedra e osso"],
  caverna: ["Algo se arrasta no escuro", "Câmara dos cogumelos", "Ponte sobre o abismo", "Ninho subterrâneo", "Ecos na rocha"],
  cidade: ["Problema no beco", "Tumulto no mercado", "Casa da guilda em chamas", "Emboscada no porto", "Conspiração revelada"],
  estrada: ["Caravana parada", "Ponte bloqueada", "Salteadores à espreita", "Posto de pedágio suspeito", "Refugiados na estrada"],
  costa: ["Maré traz algo perigoso", "Abordagem no cais", "Recife traiçoeiro", "Naufrágio recente", "Bando do porto"],
  neve: ["Silêncio na nevasca", "Pegadas na geleira", "Abrigo ocupado", "Matilha da tundra", "Olhos na tempestade"],
  vulcao: ["Cinzas anunciam perigo", "Forja profanada", "Rajada de brasas", "Portão abissal", "Fenda fumegante"],
  masmorra: ["Corredor dos guardiões", "Sala ritual interrompida", "Armadilha já disparada", "Cela destrancada", "Porta que sussurra"]
};

const ENCOUNTER_OBJECTIVES = [
  "Abrir caminho: o grupo precisa atravessar a área para alcançar o outro lado.",
  "Proteger alguém: há um viajante, NPC ou pista frágil no meio do confronto.",
  "Recuperar algo: um objeto importante está entre os inimigos ou atrás deles.",
  "Resistir por algumas rodadas: o objetivo é aguentar até a chegada de reforços ou o fim do ritual.",
  "Capturar informação: um dos inimigos carrega um mapa, ordem ou pista que precisa ser tomada.",
  "Sair vivos: o local é hostil demais para limpar agora — a fuga também é vitória.",
  "Investigar antes do ataque: há uma pista no ambiente que muda o combate se descoberta.",
  "Defender uma posição: os inimigos avançam em ondas e o grupo escolhe onde lutar."
];

const ENCOUNTER_TERRAIN: Record<BiomeId, string[]> = {
  floresta: ["Árvores densas dão cobertura leve; galhos secos denunciam movimento.", "Raízes e lama deixam o terreno difícil em metade da área.", "Clareira aberta cercada de arbustos: visão longa, pouca cobertura.", "Riacho raso corta o campo; atravessar exige cuidado."],
  montanha: ["Degraus de pedra e penhascos: empurrões podem ser fatais.", "Névoa fina limita a visão a curta distância.", "Rochas soltas tornam o deslocamento rápido arriscado.", "Vento forte atrapalha ataques à distância."],
  planicie: ["Capim alto esconde inimigos agachados.", "Cercas e pedras isoladas oferecem cobertura esparsa.", "Trincheira ou vala antiga corta o campo.", "Terreno aberto: sem cobertura, tudo depende de distância e mobilidade."],
  pantano: ["Água na altura do joelho: terreno difícil para todos.", "Névoa baixa dá cobertura a quem se agacha.", "Lodo traiçoeiro: correr exige teste de Atletismo.", "Árvores mortas e raízes criam pontes estreitas."],
  deserto: ["Dunas inclinadas dificultam subidas e escondem quem está do outro lado.", "Calor extremo cansa quem luta com armadura pesada.", "Areia movediça em uma faixa do campo.", "Sol forte ofusca ataques à distância sem proteção."],
  ruinas: ["Paredes caídas servem de cobertura e dividem o campo.", "Entulho e espinhos de ferro tornam áreas difíceis.", "Teto parcialmente desabado oferece sombra e risco de queda.", "Corredores estreitos limitam o número de combatentes."],
  caverna: ["Escuridão total além das tochas; criaturas podem ter visão no escuro.", "Estalactites no teto podem cair com estrondos.", "Rio subterrâneo gelado corta a câmara.", "Túneis baixos obrigam criaturas grandes a se abaixar."],
  cidade: ["Ruas estreitas e becos: perseguições viram labirinto.", "Multidão atrapalha e pode entrar em pânico.", "Telhados e caixas de mercado dão cobertura vertical.", "Chão de pedra molhada: corridas e manobras são arriscadas."],
  estrada: ["Carroças viradas e cercas dividem a estrada.", "Margem lamacenta ao lado da via.", "Ponte estreita: um lado é queda ou água.", "Marco de pedra e arbustos servem de cobertura."],
  costa: ["Maré sobe a cada rodada, estreitando a faixa de areia.", "Rochas molhadas e escorregadias.", "Naufrágio parcialmente submerso serve de cobertura.", "Vento salgado e ondas altas atrapalham à distância."],
  neve: ["Neve funda: metade do campo é terreno difícil.", "Nevasca reduz a visão a poucos metros.", "Gelo fino pode quebrar sob peso.", "Rochas cobertas de neve escondem armadilhas naturais."],
  vulcao: ["Fumaça quente limita a visão; cinzas cobrem o chão.", "Rachaduras com ar quente causam dano a quem termina o turno nelas.", "Rochas negras e escorregadias.", "Brasas no ar: avisos visuais ficam menos confiáveis."],
  masmorra: ["Corredores apertados e portas que podem trancar.", "Salas com colunas criam linhas de visão quebradas.", "Armadilha já acionada deixa efeito ativo no chão.", "Luz fraca: criaturas sem visão no escuro ficam em desvantagem."]
};

const ENCOUNTER_TACTICS = [
  "Os adversários abrem com ataques à distância e recuam para cobertura quando encurralados.",
  "O líder tenta focar o personagem mais frágil ou isolado; os demais criam espaço para ele.",
  "Eles gritam por reforços na primeira rodada — o grupo tem poucas rodadas para decidir.",
  "Usam o terreno a favor: empurram, flanqueiam e forçam o grupo a atravessar área difícil.",
  "A criatura principal é territorial: ataca quem se aproxima, mas evita deixar seu ninho.",
  "Eles testam o grupo primeiro, recuando se metade cair e negociando se pressionados.",
  "Ataques coordenados em dupla: um segura, o outro ataca pelas costas.",
  "Se o combate virar, tentam escapar levando algo importante (ou pedir trégua, se inteligentes)."
];

const ENCOUNTER_COMPLICATIONS = [
  "Um segundo grupo independente se aproxima atraído pelo barulho.",
  "O ambiente reage: fogo se alastra, água sobe, estrutura ameaça ruir ou um animal selvagem foge.",
  "Um dos inimigos carrega um item que reage de forma estranha durante a luta.",
  "Reféns ou civis escondidos obrigam o grupo a escolher entre atacar e proteger.",
  "A luta chama atenção de algo maior — uma pista ou um rugido distante.",
  "Uma condição climática piora a cada duas rodadas.",
  "Um inimigo ferido tenta negociar informação em troca da vida.",
  "Parte do tesouro ou dos itens dos inimigos é frágil e pode se perder no meio do combate."
];

const ENCOUNTER_REWARDS: Record<DifficultyTier, string[]> = {
  trivial: ["Algumas moedas soltas e uma pista pequena.", "Itens simples de viagem e talvez uma arma de qualidade duvidosa.", "Nenhum tesouro, mas uma informação útil sobre a região."],
  facil: ["Bolsa com moedas, mantimentos e um item comum.", "Um mapa parcial ou carta que aponta para algo maior.", "Equipamento aproveitável e um pequeno frasco consumível."],
  medio: ["Tesouro do grupo (moedas, jóias simples) e um item útil.", "Uma pista clara sobre o local e um item de qualidade.", "Recompensa de quem enviou o grupo ou recompensa de quem os atacou."],
  dificil: ["Tesouro robusto, um item raro e informação valiosa.", "Equipamento de elite e um objeto ligado à história local.", "Acesso a um lugar fechado ou a um contato importante."],
  mortal: ["Tesouro excepcional, item raro ou lendário e um segredo crucial.", "Recompensa de facção, relíquia ou material raro de criatura.", "O caminho para a próxima etapa da campanha — e um preço a pagar."]
};

function scoreBestiaryForBiome(entry: BestiaryEntryLite, biome: BiomeOption): number {
  const haystack = normalizeText([entry.id, entry.name, entry.creatureType, entry.category].join(" "));
  let score = 0;
  for (const keyword of biome.keywords) {
    if (haystack.includes(normalizeText(keyword))) score += 3;
  }
  if (entry.category && biome.categories.includes(entry.category)) score += 2;
  if (entry.creatureType && biome.categories.includes(entry.creatureType)) score += 1;
  return score;
}

function roleForEnemy(calamity: string, index: number, total: number): { role: string; count: number; note: string } {
  const normalized = normalizeText(calamity);
  const isMinion = normalized.includes("menor") || normalized.includes("nao classificada") || normalized.includes("não classificada");
  if (index === 0 && !isMinion) {
    return {
      role: normalized.includes("avancad") || normalized.includes("avançad") || normalized.includes("superior") || normalized.includes("desgraca") || normalized.includes("desgraça")
        ? "Chefe / ameaça principal"
        : "Líder / brute",
      count: 1,
      note: "Peça central do encontro; use habilidades e reações para pressionar o grupo."
    };
  }
  if (index === 0 && total === 1) {
    return { role: "Líder", count: 1, note: "Único inimigo: compense com terreno, cobertura ou reforços se o grupo for grande." };
  }
  if (isMinion) {
    return { role: "Apoiador / tropa", count: 1, note: "Atua em grupo, flanqueia e recua quando o líder cai." };
  }
  return { role: "Ameaça secundária", count: 1, note: "Divide a atenção do grupo e protege o líder." };
}

export interface GenerateEncounterInput {
  biome?: BiomeId | "aleatorio";
  difficulty?: DifficultyTier | "sorteio";
  bestiary?: BestiaryEntryLite[];
  rng?: Rng;
}

export function generateEncounter(input: GenerateEncounterInput = {}): EncounterResult {
  const rng = input.rng || Math.random;
  const biome = input.biome && input.biome !== "aleatorio"
    ? BIOME_BY_ID[input.biome] || pickOne(rng, BIOMES)!
    : pickOne(rng, BIOMES)!;
  const rolled = input.difficulty && input.difficulty !== "sorteio"
    ? { tier: input.difficulty, roll: DIFFICULTY_BY_ID[input.difficulty] ? randInt(rng, DIFFICULTY_BY_ID[input.difficulty].minRoll, DIFFICULTY_BY_ID[input.difficulty].maxRoll) : 50 }
    : rollDifficulty(rng);
  const tier = DIFFICULTY_BY_ID[rolled.tier] || DIFFICULTY_BY_ID.medio;
  const bestiary = Array.isArray(input.bestiary) ? input.bestiary : [];

  const forbiddenCalamities = new Set<string>();
  if (tier.id === "trivial" || tier.id === "facil") {
    forbiddenCalamities.add("avançada"); forbiddenCalamities.add("superior"); forbiddenCalamities.add("desgraça"); forbiddenCalamities.add("desgraca");
  }
  if (tier.id === "medio") { forbiddenCalamities.add("superior"); forbiddenCalamities.add("desgraça"); forbiddenCalamities.add("desgraca"); }

  const scored = bestiary
    .map(entry => ({ entry, score: scoreBestiaryForBiome(entry, biome) }))
    .filter(item => item.score > 0)
    .filter(item => {
      const cal = normalizeText(item.entry.calamity || "");
      for (const forbidden of forbiddenCalamities) if (cal.includes(normalizeText(forbidden))) return false;
      return true;
    })
    .sort((a, b) => b.score - a.score);

  const preferredCalamity = new Set(tier.calamities.map(normalizeText));
  const preferred = scored.filter(item => preferredCalamity.has(normalizeText(item.entry.calamity || "")));
  const pool = (preferred.length >= 2 ? preferred : scored);
  const uniqueCandidates: BestiaryEntryLite[] = [];
  const seenNames = new Set<string>();
  for (const item of shuffle(rng, pool)) {
    const key = normalizeText(item.entry.name);
    if (seenNames.has(key)) continue;
    seenNames.add(key);
    uniqueCandidates.push(item.entry);
  }

  const enemyKinds = Math.max(1, Math.min(uniqueCandidates.length || 3, randInt(rng, tier.minEnemies, Math.min(tier.maxEnemies, tier.minEnemies + 2))));
  const enemies: EncounterEnemy[] = [];
  let usedBestiary = false;

  if (uniqueCandidates.length) {
    const bossPool = uniqueCandidates.filter(entry => {
      const cal = normalizeText(entry.calamity || "");
      return cal.includes("maior") || cal.includes("avancad") || cal.includes("avançad") || cal.includes("superior") || cal.includes("desgraca") || cal.includes("desgraça");
    });
    const boss = (tier.id === "medio" || tier.id === "dificil" || tier.id === "mortal") ? pickOne(rng, bossPool.length ? bossPool : uniqueCandidates) : null;
    const ordered: BestiaryEntryLite[] = [];
    if (boss) ordered.push(boss);
    for (const candidate of uniqueCandidates) {
      if (ordered.length >= enemyKinds) break;
      if (!ordered.some(entry => entry.id === candidate.id)) ordered.push(candidate);
    }
    while (ordered.length < Math.min(enemyKinds, Math.max(1, uniqueCandidates.length))) {
      const extra = pickOne(rng, uniqueCandidates);
      if (!extra) break;
      ordered.push(extra);
    }

    ordered.forEach((entry, index) => {
      const shape = roleForEnemy(entry.calamity || "Não classificada", index, ordered.length);
      const isMinion = normalizeText(entry.calamity || "").includes("menor");
      let count = shape.count;
      if (isMinion && ordered.length > 1) count = Math.max(1, Math.min(tier.maxEnemies, randInt(rng, 1, tier.id === "trivial" ? 2 : tier.id === "mortal" ? 4 : 3)));
      if (!isMinion && tier.id === "mortal" && index === 0) count = 1;
      enemies.push({
        bestiaryId: entry.id,
        name: entry.name,
        count,
        role: shape.role,
        note: shape.note
      });
    });
    usedBestiary = enemies.some(enemy => Boolean(enemy.bestiaryId));
  }

  if (!enemies.length) {
    const roster = shuffle(rng, biome.fallbackRoster);
    const total = randInt(rng, tier.minEnemies, tier.maxEnemies);
    const names = roster.slice(0, Math.min(total, roster.length));
    names.forEach((name, index) => {
      const isLeader = index === 0 && (tier.id === "medio" || tier.id === "dificil" || tier.id === "mortal");
      enemies.push({
        name,
        count: index === 0 && isLeader ? 1 : randInt(rng, 1, tier.id === "trivial" ? 2 : 3),
        role: index === 0 ? (isLeader ? "Líder / ameaça principal" : "Primeiro contato") : "Apoiador / tropa",
        note: index === 0 ? "Use como foco da cena; os demais giram em volta dele." : "Entra em grupo ou reforça o líder."
      });
    });
  }

  const totalEnemies = enemies.reduce((sum, enemy) => sum + enemy.count, 0);
  const titleBase = pickOne(rng, ENCOUNTER_TITLES[biome.id]) || "Encontro inesperado";
  const title = `${biome.icon} ${titleBase}`;
  const summary = `${tier.name} (d100 = ${rolled.roll}) · ${totalEnemies} ${totalEnemies === 1 ? "inimigo" : "inimigos"} em ${biome.name.toLowerCase()}. ${tier.description}`;

  return {
    biome: biome.id,
    biomeName: biome.name,
    biomeIcon: biome.icon,
    difficulty: tier.id,
    difficultyName: tier.name,
    difficultyRoll: rolled.roll,
    budgetLabel: tier.budgetLabel,
    title,
    summary,
    enemies,
    objective: pickOne(rng, ENCOUNTER_OBJECTIVES) || ENCOUNTER_OBJECTIVES[0],
    terrain: pickOne(rng, ENCOUNTER_TERRAIN[biome.id]) || "Terreno neutro, com alguma cobertura improvisada.",
    tactics: pickOne(rng, ENCOUNTER_TACTICS) || ENCOUNTER_TACTICS[0],
    complication: pickOne(rng, ENCOUNTER_COMPLICATIONS) || ENCOUNTER_COMPLICATIONS[0],
    reward: pickOne(rng, ENCOUNTER_REWARDS[tier.id]) || ENCOUNTER_REWARDS.medio[0],
    usedBestiary
  };
}

/* =========================================================
   PERIGOS GERAIS
========================================================= */

export type HazardCategory =
  | "clima"
  | "terreno"
  | "armadilha"
  | "sobrenatural"
  | "viagem"
  | "descanso"
  | "recursos"
  | "urbano"
  | "ruina"
  | "doenca";

export interface HazardCategoryOption {
  id: HazardCategory | "todos";
  name: string;
}

export const HAZARD_CATEGORIES: HazardCategoryOption[] = [
  { id: "todos", name: "Todas as categorias" },
  { id: "clima", name: "Clima e intempéries" },
  { id: "terreno", name: "Terreno e passagens" },
  { id: "armadilha", name: "Armadilhas e mecanismos" },
  { id: "sobrenatural", name: "Sobrenatural e místico" },
  { id: "viagem", name: "Viagem e montarias" },
  { id: "descanso", name: "Descanso e acampamento" },
  { id: "recursos", name: "Recursos e suprimentos" },
  { id: "urbano", name: "Cidade e multidão" },
  { id: "ruina", name: "Ruínas e estruturas" },
  { id: "doenca", name: "Doença, veneno e fadiga" }
];

export type HazardEnvironment = BiomeId | "qualquer";

export interface HazardEntry {
  id: number;
  name: string;
  category: HazardCategory;
  environments: HazardEnvironment[];
  severity: "info" | "warn" | "danger";
  description: string;
  trigger: string;
  test: string;
  consequence: string;
}

export interface HazardResult extends HazardEntry {
  environmentLabel: string;
}

const HAZARD_TABLE: HazardEntry[] = [
  { id: 1, name: "Tempestade repentina", category: "clima", environments: ["floresta", "planicie", "estrada", "costa", "qualquer"], severity: "warn", description: "Vento e chuva forte desabam sobre a região em poucos minutos.", trigger: "Viajando a céu aberto ou acampando sem abrigo.", test: "Sobrevivência ou Percepção para achar abrigo; Atletismo para atravessar terreno aberto.", consequence: "A marcha para por 1d4 horas ou o grupo ganha 1 nível de fadiga." },
  { id: 2, name: "Nevasca sufocante", category: "clima", environments: ["neve", "montanha"], severity: "danger", description: "A visibilidade cai a quase zero e o frio corta a respiração.", trigger: "Exposto na nevasca por mais de uma hora.", test: "Fortitude a cada hora (CD 15) para resistir ao frio.", consequence: "1d4 de dano por frio extremo e desvantagem em Percepção até abrigar-se." },
  { id: 3, name: "Calor abrasador", category: "clima", environments: ["deserto", "planicie"], severity: "warn", description: "O sol a pino seca odres e cansa até quem está sem armadura.", trigger: "Viajando durante o dia no calor.", test: "Vigor (CD 14) ou consumir água extra.", consequence: "1 nível de fadiga e consumo dobrado de água." },
  { id: 4, name: "Névoa densa", category: "clima", environments: ["pantano", "floresta", "montanha", "qualquer"], severity: "info", description: "Uma névoa espessa apaga trilhas e silencia os sons.", trigger: "Amanhecer ou anoitecer em área úmida.", test: "Sobrevivência (CD 13) para não perder o rumo.", consequence: "A viagem rende metade ou o grupo anda em círculos por 1d3 horas." },
  { id: 5, name: "Ventos uivantes", category: "clima", environments: ["montanha", "costa", "planicie", "qualquer"], severity: "warn", description: "Rajadas derrubam tochas, lonas e quem estiver em local exposto.", trigger: "Penhascos, pontes ou acampamento aberto.", test: "Atletismo (CD 14) para se segurar; força para firmar o acampamento.", consequence: "Equipamento leve se perde ou sofre dano; ataques à distância ficam difíceis." },
  { id: 6, name: "Raio isolado", category: "clima", environments: ["planicie", "montanha", "ruinas", "qualquer"], severity: "danger", description: "Um clarão risca o céu e explode perto do grupo.", trigger: "Tempestade elétrica em campo aberto.", test: "Reflexos (CD 15) para se jogar para longe ao ver o clarão.", consequence: "2d6 de dano elétrico em quem estiver empunhando metal ou em local alto." },
  { id: 7, name: "Granizo", category: "clima", environments: ["montanha", "planicie", "neve", "qualquer"], severity: "info", description: "Pedras de gelo caem subitamente sobre a estrada.", trigger: "Tempestade de verão ou frente fria.", test: "Percepção para achar cobertura rapidamente.", consequence: "1 de dano por rodada exposto; montarias se assustam." },
  { id: 8, name: "Deslizamento de terra", category: "terreno", environments: ["montanha", "floresta", "ruinas"], severity: "danger", description: "O barranco cede e leva lama, pedras e árvores junto.", trigger: "Após chuva forte ou ao caminhar por encosta instável.", test: "Reflexos (CD 15) para sair da linha; Atletismo para escalar para fora.", consequence: "2d6 de dano de impacto e soterramento parcial até ser desenterrado." },
  { id: 9, name: "Areia movediça", category: "terreno", environments: ["deserto", "pantano", "costa"], severity: "warn", description: "Uma poça de areia ou lodo engole os pés de quem passa.", trigger: "Quem vai à frente sem testar o terreno.", test: "Sobrevivência (CD 14) para notar; Atletismo (CD 15) para se soltar.", consequence: "A vítima fica presa; cada rodada afunda mais 30 cm." },
  { id: 10, name: "Gelo fino", category: "terreno", environments: ["neve", "montanha"], severity: "warn", description: "A superfície parece firme, mas quebra sob peso.", trigger: "Atravessar lago ou rio congelado.", test: "Percepção (CD 15) para ver rachaduras; Reflexos para se jogar para fora.", consequence: "Queda em água gelada: 1d4 de dano por frio e risco de hipotermia." },
  { id: 11, name: "Ponte podre", category: "terreno", environments: ["floresta", "pantano", "ruinas", "qualquer"], severity: "warn", description: "Tábuas apodrecidas cedem no meio da travessia.", trigger: "Atravessar com mais de uma pessoa ou carga pesada.", test: "Reflexos (CD 13) para se agarrar à borda.", consequence: "Queda de 3 m (1d6) e equipamento pode cair na água." },
  { id: 12, name: "Galhos que denunciam", category: "terreno", environments: ["floresta", "pantano"], severity: "info", description: "O chão está cheio de ramos secos e folhas que estalam alto.", trigger: "Mover-se sem cuidado.", test: "Furtividade (CD 14) para passar em silêncio.", consequence: "Falha atrai caçadores ou criaturas da região." },
  { id: 13, name: "Cascalho solto", category: "terreno", environments: ["montanha", "ruinas", "vulcao"], severity: "warn", description: "A encosta é feita de pedrinhas que rolam com o peso.", trigger: "Correr ou subir em grupo.", test: "Acrobacia (CD 14) para manter o equilíbrio.", consequence: "Queda de 1d4 m e barulho que ecoa longe." },
  { id: 14, name: "Correnteza forte", category: "terreno", environments: ["costa", "pantano", "floresta", "qualquer"], severity: "warn", description: "A água parece calma, mas puxa com força inesperada.", trigger: "Atravessar rio ou canal a pé.", test: "Atletismo (CD 15) para não ser levado.", consequence: "Arrastado 1d6 × 3 m; perde item leve ou arma se falhar por 5+." },
  { id: 15, name: "Fenda oculta", category: "terreno", environments: ["caverna", "ruinas", "montanha"], severity: "danger", description: "Uma fenda coberta por musgo ou escombros esconde um buraco fundo.", trigger: "Andar à frente sem testar o piso.", test: "Percepção (CD 16) para notar; Reflexos (CD 14) para se segurar.", consequence: "Queda de 1d6 × 3 m e possível torção (1 nível de fadiga)." },
  { id: 16, name: "Lama pegajosa", category: "terreno", environments: ["pantano", "estrada", "floresta"], severity: "info", description: "O chão virou um atoleiro que suga botas e rodas.", trigger: "Carroça ou grupo carregado atravessando.", test: "Força ou Sobrevivência (CD 13) para desatolar.", consequence: "Perde 1d4 horas; carroça pode atolar de vez se falhar por 5+." },
  { id: 17, name: "Fosso camuflado", category: "armadilha", environments: ["ruinas", "masmorra", "caverna"], severity: "danger", description: "Um fosso coberto por galhos e terra cede sob o primeiro passo.", trigger: "Quem abre caminho no corredor ou sala.", test: "Percepção (CD 15) para notar; Reflexos (CD 14) para se jogar para trás.", consequence: "Queda de 1d4 × 3 m sobre estacas: 1d6+2 de dano perfurante." },
  { id: 18, name: "Dardos envenenados", category: "armadilha", environments: ["ruinas", "masmorra", "cidade"], severity: "warn", description: "Pequenos furos na parede disparam dardos quando o fio é tocado.", trigger: "Abrir porta, baú ou cruzar o corredor.", test: "Percepção (CD 15) para ver os furos; Reflexos (CD 14) para se abaixar.", consequence: "1d4 de dano perfurante e teste de Fortitude (CD 14) contra veneno fraco." },
  { id: 19, name: "Lâminas oscilantes", category: "armadilha", environments: ["ruinas", "masmorra"], severity: "danger", description: "Lâminas escondidas no teto e nas paredes balançam em ritmo.", trigger: "Anel de pressão no chão ou puxar uma alavanca.", test: "Acrobacia (CD 15) para atravessar no intervalo entre os cortes.", consequence: "2d6 de dano cortante; armadura reduz normalmente." },
  { id: 20, name: "Rocha deslizante", category: "armadilha", environments: ["masmorra", "ruinas", "montanha", "caverna"], severity: "danger", description: "Um bloco de pedra se solta e rola corredor abaixo.", trigger: "Pisar no bloco errado.", test: "Atletismo (CD 14) para correr à frente; Reflexos para desviar em nicho.", consequence: "2d8 de dano de impacto a quem for alcançado." },
  { id: 21, name: "Gás sufocante", category: "armadilha", environments: ["masmorra", "caverna", "ruinas"], severity: "warn", description: "Um cheiro adocicado sai de fendas no chão ou das paredes.", trigger: "Abrir câmara selada ou pisar em placa.", test: "Percepção (CD 13) para notar o cheiro; Fortitude (CD 15) para prender a respiração.", consequence: "1d4 de dano por rodada em quem permanecer na nuvem; tosse atrapalha furtividade." },
  { id: 22, name: "Fio de sino", category: "armadilha", environments: ["masmorra", "cidade", "ruinas", "caverna"], severity: "info", description: "Um fio quase invisível puxa sinos e alerta os guardiões do local.", trigger: "Cruzar a passagem sem procurar armadilhas.", test: "Percepção (CD 14) para achar o fio; Furtividade para contornar.", consequence: "Guardiões se posicionam e reforços chegam em 1d4 rodadas." },
  { id: 23, name: "Sussurros na parede", category: "sobrenatural", environments: ["ruinas", "masmorra", "floresta", "qualquer"], severity: "warn", description: "Vozes abafadas parecem chamar o nome de um dos personagens.", trigger: "Pernoitando ou parando para conversar no local.", test: "Vontade (CD 14) para resistir à sugestão; Percepção para descobrir a origem.", consequence: "Quem ceder caminha sozinho na direção da voz e se separa do grupo." },
  { id: 24, name: "Fogo-fátuo hipnótico", category: "sobrenatural", environments: ["pantano", "floresta", "costa"], severity: "warn", description: "Luzes frias dançam à distância, convidando a segui-las.", trigger: "Viajar à noite ou se afastar do grupo.", test: "Vontade (CD 13) para ignorar o encanto.", consequence: "A vítima sai da trilha e cai em área perigosa se não for contida." },
  { id: 25, name: "Círculo profano", category: "sobrenatural", environments: ["ruinas", "masmorra", "floresta", "vulcao"], severity: "danger", description: "Runas antigas ainda pulsam com energia ao redor de um altar.", trigger: "Tocar na área ou interromper o círculo.", test: "Ocultismo ou Vontade (CD 15) para perceber o perigo antes.", consequence: "1d6 de dano espiritual e uma condição temporária (medo, fraqueza ou maldição menor)." },
  { id: 26, name: "Maldição do local", category: "sobrenatural", environments: ["ruinas", "masmorra", "pantano"], severity: "warn", description: "Um resto de maldição se agarra a quem profana o lugar.", trigger: "Levar objeto consagrado ou quebrar selo.", test: "Vontade (CD 15) para resistir; Ocultismo para identificar antes.", consequence: "Desvantagem em um tipo de teste por 1d4 dias ou até ser removida." },
  { id: 27, name: "Aparição fugaz", category: "sobrenatural", environments: ["ruinas", "neve", "estrada", "qualquer"], severity: "info", description: "Uma silhueta cruza a estrada e desaparece antes que alguém confirme.", trigger: "Viajar ao entardecer ou à noite.", test: "Percepção (CD 14) para ver detalhes.", consequence: "Quem vê fica abalado (desvantagem no próximo teste de Vontade) ou recebe uma pista." },
  { id: 28, name: "Eco do passado", category: "sobrenatural", environments: ["ruinas", "masmorra", "vulcao"], severity: "info", description: "O ambiente repete sons e cenas de uma batalha antiga.", trigger: "Entrar em sala marcada por sofrimento.", test: "Vontade (CD 13) para separar realidade de memória.", consequence: "Pistas sobre o que houve ali; falha causa confusão por 1 rodada." },
  { id: 29, name: "Montaria assustada", category: "viagem", environments: ["estrada", "floresta", "montanha", "qualquer"], severity: "warn", description: "Um cheiro ou ruído faz a montaria disparar.", trigger: "Combate próximo, trovão ou predador por perto.", test: "Adestramento ou Adestrar Animais (CD 14) para acalmar.", consequence: "A montaria foge 1d6 × 30 m levando parte da carga." },
  { id: 30, name: "Roda quebrada", category: "viagem", environments: ["estrada", "planicie", "montanha", "qualquer"], severity: "info", description: "Uma pedra ou buraco quebra o eixo da carroça.", trigger: "Viajar rápido por estrada esburacada.", test: "Ofício ou Sobrevivência (CD 14) para improvisar reparo.", consequence: "Perde 1d4 horas e precisa de material; falha exige deixar carga para trás." },
  { id: 31, name: "Provisões estragadas", category: "viagem", environments: ["qualquer"], severity: "warn", description: "Umidade, calor ou pragas acabaram com parte da comida.", trigger: "Viagem longa sem inspecionar os suprimentos.", test: "Sobrevivência (CD 13) para notar antes de comer.", consequence: "Perde 1d4 rações por pessoa ou teste de Fortitude contra mal-estar." },
  { id: 32, name: "Caminho apagado", category: "viagem", environments: ["deserto", "neve", "pantano", "ruinas", "qualquer"], severity: "info", description: "As marcas da trilha simplesmente somem.", trigger: "Seguir mapa antigo ou viajar sem guia.", test: "Sobrevivência ou Navegação (CD 14) para reencontrar o rumo.", consequence: "Desvio de 1d4 horas e gasto extra de recursos." },
  { id: 33, name: "Ponte cobrando pedágio", category: "viagem", environments: ["estrada", "floresta", "pantano"], severity: "info", description: "Troncos caídos ou uma ponte velha escondem uma cancela informal.", trigger: "Atravessar ponto de passagem.", test: "Persuasão ou Intimidação (CD 13) para negociar.", consequence: "Paga 1d6 moedas por pessoa/carroça ou procura desvio demorado." },
  { id: 34, name: "Acampamento na chuva", category: "descanso", environments: ["qualquer"], severity: "info", description: "A chuva encharca a fogueira e os sacos de dormir.", trigger: "Montar acampamento sem abrigo natural.", test: "Sobrevivência (CD 13) para achar local seco.", consequence: "Descanso incompleto: recupera metade dos recursos ou acorda com 1 fadiga." },
  { id: 35, name: "Vigia cochilando", category: "descanso", environments: ["qualquer"], severity: "warn", description: "O silêncio da noite vence o vigia.", trigger: "Escala de vigia sem motivação ou turno longo.", test: "Percepção ou Vontade (CD 13) para manter-se alerta.", consequence: "Algo se aproxima sem ser notado; possivelmente um item some." },
  { id: 36, name: "Insetos e parasitas", category: "descanso", environments: ["pantano", "floresta", "deserto", "qualquer"], severity: "info", description: "Mosquitos e carrapatos atacam durante a noite.", trigger: "Dormir sem rede ou fumaça.", test: "Sobrevivência (CD 13) para preparar repelente natural.", consequence: "Descanso agitado e risco de doença leve." },
  { id: 37, name: "Fogueira que atrai", category: "descanso", environments: ["floresta", "planicie", "caverna", "qualquer"], severity: "warn", description: "A luz e o cheiro de comida chamam atenção indesejada.", trigger: "Acender fogueira grande em território hostil.", test: "Furtividade coletiva ou escolher fogo pequeno.", consequence: "Um encontro ou visitante curioso aparece durante a noite." },
  { id: 38, name: "Sonho perturbador", category: "descanso", environments: ["ruinas", "masmorra", "pantano", "neve", "qualquer"], severity: "info", description: "Pesadelos tomam a noite de um dos personagens.", trigger: "Dormir em local marcado por morte ou magia.", test: "Vontade (CD 14) para acordar descansado.", consequence: "Sem recuperação de estresse ou -5 em testes mentais até o próximo descanso." },
  { id: 39, name: "Água contaminada", category: "recursos", environments: ["pantano", "ruinas", "cidade", "caverna"], severity: "warn", description: "O poço ou riacho tem gosto estranho e resíduos suspeitos.", trigger: "Beber sem ferver ou filtrar.", test: "Sobrevivência (CD 12) para perceber a contaminação.", consequence: "Teste de Fortitude (CD 14) contra náusea; falha causa vômito e fraqueza por 1 dia." },
  { id: 40, name: "Rações no fim", category: "recursos", environments: ["deserto", "neve", "montanha", "qualquer"], severity: "warn", description: "A conta das provisões não fecha e ainda falta caminho.", trigger: "Viagem longa sem reabastecer.", test: "Sobrevivência (CD 15) para achar comida no ambiente.", consequence: "Cada pessoa sem comer faz teste de Vigor contra fome; montarias ficam lentas." },
  { id: 41, name: "Lampião apagado", category: "recursos", environments: ["caverna", "masmorra", "ruinas", "qualquer"], severity: "info", description: "O óleo acaba ou a chama se apaga em momento ruim.", trigger: "Explorar escuro demais sem suprimento reserva.", test: "Percepção para tatear o caminho ou improvisar tocha.", consequence: "Luz reduzida; criaturas noturnas ganham vantagem." },
  { id: 42, name: "Multidão em pânico", category: "urbano", environments: ["cidade"], severity: "warn", description: "Um grito faz a feira ou praça inteira correr em direção oposta.", trigger: "Acidente, briga ou ataque em área movimentada.", test: "Atletismo ou Persuasão (CD 14) para abrir caminho sem machucar ninguém.", consequence: "Separado do grupo por 1d4 rodadas e possível perda de bolsa." },
  { id: 43, name: "Batedor de carteira", category: "urbano", environments: ["cidade", "estrada", "costa"], severity: "info", description: "Um ladrão ágil se aproveita da distração do grupo.", trigger: "Aglomeração, descuido ou noite em beco.", test: "Percepção (CD 14) para notar; Reflexos para agarrar o pulso.", consequence: "Perde 2d6 moedas ou um item pequeno se ninguém notar." },
  { id: 44, name: "Briga de taverna", category: "urbano", environments: ["cidade", "estrada"], severity: "info", description: "Uma discussão exaltada vira socos e cadeiradas.", trigger: "Ânimos exaltados, bebida ou provocação.", test: "Diplomacia ou Intimidação (CD 13) para acalmar ou sair.", consequence: "Quem se envolve pode ser preso, expulso ou cobrar a conta dos danos." },
  { id: 45, name: "Guarda desconfiada", category: "urbano", environments: ["cidade", "estrada", "masmorra"], severity: "info", description: "Uma patrulha decide revistar o grupo sem motivo claro.", trigger: "Portar armas à mostra ou circular em horário estranho.", test: "Persuasão, Enganação ou suborno (CD 14).", consequence: "Revista demorada, confisco de item ou detenção por algumas horas." },
  { id: 46, name: "Desmoronamento", category: "ruina", environments: ["ruinas", "caverna", "masmorra"], severity: "danger", description: "Telhas, vigas ou pedras cedem quando o grupo passa.", trigger: "Barulho, fogo ou peso em estrutura antiga.", test: "Reflexos (CD 15) para sair da área.", consequence: "2d6 de dano de impacto e bloqueio parcial da passagem." },
  { id: 47, name: "Piso falso", category: "ruina", environments: ["ruinas", "masmorra", "cidade"], severity: "warn", description: "Assoalho ou laje parece firme, mas range de forma suspeita.", trigger: "Entrar em sala abandonada sem testar.", test: "Percepção (CD 14) para notar; Acrobacia para atravessar leve.", consequence: "Cede sob o peso: queda de 1d4 × 3 m e 1d6 de dano." },
  { id: 48, name: "Porta emperrada", category: "ruina", environments: ["ruinas", "masmorra", "caverna"], severity: "info", description: "Uma porta pesada está presa há séculos, e forçar faz barulho.", trigger: "Tentar abrir passagem antiga.", test: "Força (CD 15) ou Ofício para destravar em silêncio.", consequence: "Falha demora 1d4 × 10 min; forçar atrai quem estiver por perto." },
  { id: 49, name: "Febre do brejo", category: "doenca", environments: ["pantano", "floresta", "costa"], severity: "warn", description: "O calor úmido e os insetos trazem febre e calafrios.", trigger: "Dormir em área alagada sem cuidado.", test: "Fortitude (CD 14) após 1d3 dias de exposição.", consequence: "Fraqueza por 1d4 dias (-5 em testes físicos)." },
  { id: 50, name: "Veneno de planta", category: "doenca", environments: ["floresta", "pantano", "vulcao"], severity: "warn", description: "Seiva ou espinhos irritantes entram em contato com a pele.", trigger: "Abrir caminho na vegetação ou colher folhas.", test: "Sobrevivência (CD 13) para identificar; Fortitude (CD 14) para resistir.", consequence: "1d4 de dano e coceira/ardência que atrapalha concentração por 1 hora." },
  { id: 51, name: "Poeira tóxica", category: "doenca", environments: ["ruinas", "caverna", "vulcao", "deserto"], severity: "warn", description: "Poeira fina de entulho ou cinzas irrita olhos e pulmões.", trigger: "Mover escombros ou enfrentar ventania em ruínas.", test: "Fortitude (CD 14) para resistir; Proteção para cobrir boca e olhos.", consequence: "Tosse e visão embaçada: desvantagem em Percepção por 1 hora." },
  { id: 52, name: "Espinhos de metal", category: "doenca", environments: ["masmorra", "ruinas", "cidade"], severity: "info", description: "Sucata ou armadilha antiga deixou pontas enferrujadas no caminho.", trigger: "Passar por escombros sem cuidado.", test: "Percepção (CD 12) para contornar; Medicina (CD 13) para limpar o ferimento.", consequence: "1 de dano e risco de inflamação se não tratado." },
  { id: 53, name: "Fumaça densa", category: "doenca", environments: ["vulcao", "caverna", "cidade", "floresta"], severity: "warn", description: "Fumaça de incêndio ou gás vulcânico toma o ambiente.", trigger: "Combate perto de fogo ou erupção distante.", test: "Fortitude (CD 14) para aguentar a fumaça.", consequence: "1d4 de dano por rodada exposto; sair da área exige orientação." },
  { id: 54, name: "Cão que late à noite", category: "urbano", environments: ["cidade", "estrada", "planicie"], severity: "info", description: "Os cães do bairro ou da fazenda estranham a aproximação do grupo.", trigger: "Andar à noite perto de casas ou currais.", test: "Furtividade (CD 14) ou Adestrar Animais.", consequence: "Moradores acordam e aparecem com lanternas." },
  { id: 55, name: "Ponte levadiça travada", category: "ruina", environments: ["masmorra", "ruinas", "cidade"], severity: "warn", description: "A passagem só abre com uma alavanca distante ou corrente.", trigger: "Chegar ao portão sem explorar o entorno.", test: "Percepção (CD 15) para achar o mecanismo; Ofício para improvisar.", consequence: "Perde tempo e faz barulho; algo do outro lado se prepara." },
  { id: 56, name: "Redemoinho de areia", category: "clima", environments: ["deserto"], severity: "warn", description: "Uma coluna de areia gira e muda de direção rapidamente.", trigger: "Viajar pelo deserto em dia ventoso.", test: "Sobrevivência (CD 14) para prever o movimento.", consequence: "Abriga a visão por 1d4 horas e arranca itens leves." },
  { id: 57, name: "Erupção menor", category: "clima", environments: ["vulcao"], severity: "danger", description: "O chão treme e uma fonte de lava ou cinzas irrompe.", trigger: "Permanecer perto de fendas ativas.", test: "Reflexos (CD 15) para alcançar rocha firme.", consequence: "2d6 de dano de fogo e área bloqueada por 1d4 horas." },
  { id: 58, name: "Onda traiçoeira", category: "terreno", environments: ["costa"], severity: "warn", description: "Uma onda maior que as demais varre a faixa de areia ou o cais.", trigger: "Ficar perto da água sem observar o mar.", test: "Atletismo (CD 14) para segurar ou nadar.", consequence: "Arrasta 1d6 × 3 m e molha suprimentos." },
  { id: 59, name: "Mareia de sal", category: "clima", environments: ["deserto", "costa"], severity: "warn", description: "Uma nuvem de sal fino arde os olhos e racha os lábios.", trigger: "Ventania em salinas ou praias.", test: "Fortitude (CD 13) para resistir.", consequence: "Visão turva por 1 hora e sede redobrada." },
  { id: 60, name: "Tremor de terra", category: "terreno", environments: ["caverna", "masmorra", "montanha", "cidade", "ruinas"], severity: "danger", description: "O chão treme, poeira cai do teto e estruturas rangem.", trigger: "Área instável após escavação ou magia.", test: "Reflexos ou Acrobacia (CD 14) para manter-se de pé.", consequence: "1d6 de dano por queda de detritos; possíveis rachaduras no piso." },
  { id: 61, name: "Incêndio no acampamento", category: "descanso", environments: ["floresta", "planicie", "qualquer"], severity: "warn", description: "Faísca ou descuido ateia fogo na vegetação seca.", trigger: "Fogueira grande perto de mato seco ou vento.", test: "Sobrevivência (CD 14) para conter o fogo.", consequence: "Perde parte dos suprimentos e atrai atenção à distância." },
  { id: 62, name: "Ossos no caminho", category: "viagem", environments: ["qualquer"], severity: "info", description: "Restos de viajantes ou animais marcam um aviso ou pista.", trigger: "Seguir trilha pouco usada.", test: "Medicina ou Percepção (CD 13) para deduzir o que aconteceu.", consequence: "Pista sobre o perigo à frente; falha gera medo ou desconforto." },
  { id: 63, name: "Voz conhecida", category: "sobrenatural", environments: ["qualquer"], severity: "info", description: "Alguém jura ouvir a voz de um conhecido chamando de longe.", trigger: "Estresse ou local com ecos estranhos.", test: "Vontade (CD 14) para não seguir a voz.", consequence: "Separação do grupo ou perda de tempo; pode ser uma pista real." },
  { id: 64, name: "Pedido de ajuda falso", category: "viagem", environments: ["estrada", "floresta", "ruinas"], severity: "warn", description: "Um gemido pede socorro atrás de uma curva ou árvore.", trigger: "Investigar ou ignorar.", test: "Percepção ou Intuição (CD 14) para perceber a isca.", consequence: "Cai em emboscada ou perde tempo dando volta." }
];

export interface GenerateHazardInput {
  environment?: HazardEnvironment | "aleatorio";
  category?: HazardCategory | "todos";
  rng?: Rng;
}

export function generateHazard(input: GenerateHazardInput = {}): HazardResult {
  const rng = input.rng || Math.random;
  const environment: HazardEnvironment = input.environment && input.environment !== "aleatorio"
    ? input.environment
    : "qualquer";
  const category = input.category && input.category !== "todos" ? input.category : "todos";
  const pool = HAZARD_TABLE.filter(entry =>
    (category === "todos" || entry.category === category) &&
    (environment === "qualquer" || entry.environments.includes(environment) || entry.environments.includes("qualquer"))
  );
  const fallbackPool = pool.length ? pool : HAZARD_TABLE.filter(entry => category === "todos" || entry.category === category);
  const chosen = pickOne(rng, fallbackPool.length ? fallbackPool : HAZARD_TABLE)!;
  const environmentLabel = environment === "qualquer"
    ? "Qualquer ambiente"
    : (BIOME_BY_ID[environment]?.name || String(environment));
  return { ...chosen, environmentLabel };
}

export const ALL_HAZARD_COUNT = HAZARD_TABLE.length;

/* =========================================================
   EVENTOS ALEATÓRIOS VARIADOS
========================================================= */

export type EventCategory =
  | "social"
  | "comercio"
  | "maravilha"
  | "pressagio"
  | "oportunidade"
  | "acidente"
  | "neutro"
  | "misterio"
  | "conflito"
  | "clima"
  | "festa"
  | "viagem";

export interface EventCategoryOption {
  id: EventCategory | "todos";
  name: string;
}

export const EVENT_CATEGORIES: EventCategoryOption[] = [
  { id: "todos", name: "Todas as categorias" },
  { id: "social", name: "Encontro social" },
  { id: "comercio", name: "Comércio e troca" },
  { id: "maravilha", name: "Maravilha / sobrenatural" },
  { id: "pressagio", name: "Presságio e pista" },
  { id: "oportunidade", name: "Oportunidade / tesouro" },
  { id: "acidente", name: "Acidente e imprevisto" },
  { id: "neutro", name: "Criatura ou viajante neutro" },
  { id: "misterio", name: "Mistério e investigação" },
  { id: "conflito", name: "Conflito / tensão" },
  { id: "clima", name: "Clima e paisagem" },
  { id: "festa", name: "Festa e cultura" },
  { id: "viagem", name: "Viagem e estrada" }
];

export interface EventEntry {
  id: number;
  title: string;
  category: EventCategory;
  environments: HazardEnvironment[];
  description: string;
  hook: string;
  tone: "leve" | "neutro" | "sombrio" | "estranho";
}

export interface EventResult extends EventEntry {
  environmentLabel: string;
}

const EVENT_TABLE: EventEntry[] = [
  { id: 1, title: "Viajante perdido", category: "social", environments: ["qualquer"], description: "Um viajante desorientado pede informações sobre a estrada e agradece com uma história ou pequeno presente.", hook: "Ele pode saber de um atalho, de um perigo à frente ou estar fugindo de algo.", tone: "leve" },
  { id: 2, title: "Caravana de mercadores", category: "comercio", environments: ["estrada", "planicie", "cidade", "qualquer"], description: "Uma caravana para para trocar notícias e oferecer mercadorias incomuns.", hook: "O mercador tem um item raro, mas o preço pode ser um favor.", tone: "leve" },
  { id: 3, title: "Bardo de estrada", category: "social", environments: ["estrada", "cidade", "planicie"], description: "Um bardo canta histórias da região em troca de moedas e hospedagem.", hook: "Suas canções podem conter uma pista sobre uma lenda local.", tone: "leve" },
  { id: 4, title: "Cachorro magro segue o grupo", category: "neutro", environments: ["qualquer"], description: "Um cachorro de rua ou de fazenda se junta ao grupo e late para algo invisível.", hook: "Ele pode guiar até um perigo ou apenas querer comida.", tone: "leve" },
  { id: 5, title: "Árvore marcada", category: "pressagio", environments: ["floresta", "estrada", "planicie"], description: "Uma árvore traz símbolos entalhados recentemente apontando uma direção.", hook: "Marca de caçadores, contrabandistas ou aviso de perigo.", tone: "neutro" },
  { id: 6, title: "Fonte de água cristalina", category: "oportunidade", environments: ["floresta", "montanha", "deserto", "qualquer"], description: "Uma nascente limpa e gelada surge entre as pedras.", hook: "Reabastecer odres e talvez encontrar algo brilhando no fundo.", tone: "leve" },
  { id: 7, title: "Ruína recém-descoberta", category: "misterio", environments: ["ruinas", "floresta", "montanha", "planicie"], description: "Parte de uma estrutura antiga ficou exposta por chuva ou deslizamento.", hook: "Explorar com cuidado pode render tesouro ou despertar algo.", tone: "estranho" },
  { id: 8, title: "Sino distante", category: "pressagio", environments: ["qualquer"], description: "Um sino toca três vezes, embora não haja torre à vista.", hook: "Alguém pode estar pedindo ajuda ou anunciando perigo.", tone: "sombrio" },
  { id: 9, title: "Pegadas de grande porte", category: "pressagio", environments: ["floresta", "neve", "montanha", "pantano"], description: "Pegadas enormes cruzam a trilha e somem sem explicação.", hook: "Criatura grande e cautelosa ronda a região.", tone: "sombrio" },
  { id: 10, title: "Feira itinerante", category: "festa", environments: ["cidade", "estrada", "planicie"], description: "Uma feira armada às pressas oferece jogos, comida e curiosidades.", hook: "Um jogo de azar pode render prêmio ou confusão.", tone: "leve" },
  { id: 11, title: "Criança curiosa", category: "social", environments: ["cidade", "estrada", "planicie"], description: "Uma criança faz perguntas demais sobre as armas e aventuras do grupo.", hook: "Ela pode contar sobre um lugar proibido que viu.", tone: "leve" },
  { id: 12, title: "Ermitão desconfiado", category: "social", environments: ["floresta", "montanha", "pantano"], description: "Um eremita observa de longe antes de decidir se fala.", hook: "Oferece abrigo em troca de notícias ou de um pequeno favor.", tone: "neutro" },
  { id: 13, title: "Animal ferido", category: "neutro", environments: ["floresta", "planicie", "montanha", "qualquer"], description: "Um animal selvagem está preso em uma armadilha ou ferido.", hook: "Ajudar pode criar um aliado ou ser emboscada de caçadores.", tone: "neutro" },
  { id: 14, title: "Moeda antiga no chão", category: "oportunidade", environments: ["ruinas", "estrada", "cidade", "qualquer"], description: "Uma moeda fora de circulação brilha entre as pedras.", hook: "Pode ser pista de tesouro, isca ou apenas sorte.", tone: "leve" },
  { id: 15, title: "Mercador sem voz", category: "comercio", environments: ["cidade", "estrada", "costa"], description: "Um vendedor surdo-mudo negocia por gestos e placas.", hook: "Vende mapa incompleto ou item sem procedência.", tone: "neutro" },
  { id: 16, title: "Névoa que forma figuras", category: "maravilha", environments: ["pantano", "floresta", "montanha", "neve"], description: "A névoa parece desenhar silhuetas e cenas do passado.", hook: "Quem observa por tempo demais pode se perder.", tone: "estranho" },
  { id: 17, title: "Cavalo sem dono", category: "oportunidade", environments: ["estrada", "planicie", "floresta"], description: "Um cavalo selado pasta sozinho à beira da estrada.", hook: "O dono pode estar em perigo ou o animal pode ser isca.", tone: "neutro" },
  { id: 18, title: "Fogueira abandonada", category: "misterio", environments: ["qualquer"], description: "Brasas ainda mornas e pertences esquecidos indicam que alguém saiu às pressas.", hook: "Pegadas e objetos contam uma história interrompida.", tone: "sombrio" },
  { id: 19, title: "Ave com mensagem", category: "pressagio", environments: ["qualquer"], description: "Um pássaro treinado pousa perto com um tubo preso à pata.", hook: "Mensagem cifrada ou pedido de socorro de alguém distante.", tone: "neutro" },
  { id: 20, title: "Ponte de cordas danificada", category: "acidente", environments: ["montanha", "pantano", "floresta"], description: "A travessia range e perde tábuas conforme o grupo passa.", hook: "Atravessar exige cuidado e pode separar o grupo.", tone: "neutro" },
  { id: 21, title: "Peregrinos em romaria", category: "festa", environments: ["estrada", "cidade", "planicie"], description: "Um grupo de peregrinos canta e oferece bênçãos a quem passa.", hook: "Podem dar abrigo, comida ou avisar sobre um perigo.", tone: "leve" },
  { id: 22, title: "Culto discreto", category: "conflito", environments: ["cidade", "masmorra", "ruinas"], description: "Pessoas mascaradas entram em um prédio abandonado carregando velas.", hook: "Seguir leva a um ritual ou a uma rede de contrabando.", tone: "sombrio" },
  { id: 23, title: "Cobrador de dívidas", category: "conflito", environments: ["cidade", "estrada"], description: "Um sujeito armado procura alguém que deve dinheiro a gente perigosa.", hook: "Pode confundir um personagem com o devedor.", tone: "sombrio" },
  { id: 24, title: "Apostas na taverna", category: "festa", environments: ["cidade", "estrada", "costa"], description: "Mesa de dados reúne apostadores animados e um vigarista.", hook: "Ganhar ou perder pode gerar aliados e inimigos.", tone: "leve" },
  { id: 25, title: "Espelho d'água estranho", category: "maravilha", environments: ["floresta", "pantano", "caverna", "costa"], description: "A água reflete algo que não está presente.", hook: "Tocar a água pode mostrar uma visão ou acordar um espírito.", tone: "estranho" },
  { id: 26, title: "Caçador de recompensas", category: "conflito", environments: ["estrada", "cidade", "planicie"], description: "Um caçador mostra um cartaz com o rosto de alguém parecido com um dos personagens.", hook: "Pode ser engano, sósia ou passado voltando.", tone: "sombrio" },
  { id: 27, title: "Colheita abundante", category: "oportunidade", environments: ["planicie", "floresta", "estrada"], description: "Frutas silvestres ou plantações esquecidas estão prontas para colher.", hook: "Reabastecer o grupo ou descobrir que a plantação pertence a alguém.", tone: "leve" },
  { id: 28, title: "Sinal de fumaça", category: "misterio", environments: ["floresta", "planicie", "montanha", "costa"], description: "Colunas de fumaça sobem ao longe em intervalos regulares.", hook: "Mensagem de batedores, incêndio ou armadilha.", tone: "neutro" },
  { id: 29, title: "Criança perdida na vila", category: "social", environments: ["cidade", "estrada", "planicie"], description: "Moradores procuram uma criança que sumiu perto do antigo moinho.", hook: "Buscar a criança leva a um lugar perigoso e a uma recompensa.", tone: "neutro" },
  { id: 30, title: "Bêbado profético", category: "pressagio", environments: ["cidade", "estrada", "costa"], description: "Um bêbado agarra um personagem e sussurra uma profecia sem sentido.", hook: "Algumas palavras podem se tornar verdadeiras mais tarde.", tone: "estranho" },
  { id: 31, title: "Enxame de abelhas", category: "acidente", environments: ["floresta", "planicie", "montanha"], description: "O grupo cruza perto de uma colmeia enorme e as abelhas ficam agitadas.", hook: "Correr, acalmar ou fumar para passar sem ferroadas.", tone: "leve" },
  { id: 32, title: "Barco à deriva", category: "misterio", environments: ["costa", "pantano"], description: "Um barco vazio encalha ou flutua sem tripulação.", hook: "Pode ter suprimentos, um ferido escondido ou uma maldição.", tone: "sombrio" },
  { id: 33, title: "Carta perdida no caminho", category: "oportunidade", environments: ["qualquer"], description: "Um envelope lacrado caído na lama traz instruções de entrega.", hook: "Entregar pode render recompensa; abrir pode render problemas.", tone: "neutro" },
  { id: 34, title: "Guarda que pede ajuda", category: "social", environments: ["cidade", "estrada", "ruinas"], description: "Um guarda ferido pede que o grupo avise seu posto sobre uma emboscada.", hook: "Avisar pode salvar vidas ou colocar o grupo na mira.", tone: "neutro" },
  { id: 35, title: "Voz no poço", category: "maravilha", environments: ["cidade", "ruinas", "masmorra"], description: "Algo fala lá do fundo de um poço seco, pedindo para ser libertado.", hook: "Pode ser um prisioneiro, um espírito ou uma criatura atraente.", tone: "estranho" },
  { id: 36, title: "Mercado de usados", category: "comercio", environments: ["cidade"], description: "Uma banca vende objetos estranhos de procedência duvidosa.", hook: "Um item parece importante para a missão atual.", tone: "neutro" },
  { id: 37, title: "Chuva de estrelas", category: "clima", environments: ["qualquer"], description: "O céu noturno se enche de riscos brilhantes por alguns minutos.", hook: "Presságio ou oportunidade de Descanso/Recuperação emocional.", tone: "leve" },
  { id: 38, title: "Ninho de ovos", category: "oportunidade", environments: ["floresta", "montanha", "pantano", "costa"], description: "Um ninho com ovos grandes é encontrado em local de difícil acesso.", hook: "Coletar pode render ingredientes raros ou enfurecer a mãe.", tone: "neutro" },
  { id: 39, title: "Pista de contrabando", category: "misterio", environments: ["estrada", "costa", "cidade", "floresta"], description: "Caixotes marcados com símbolos são escondidos sob galhos.", hook: "Seguir as marcas leva a um esconderijo ou a guardas corruptos.", tone: "neutro" },
  { id: 40, title: "Grupo rival de aventureiros", category: "conflito", environments: ["qualquer"], description: "Outro grupo de aventureiros chega ao mesmo local em busca da mesma coisa.", hook: "Podem cooperar, competir ou sabotar.", tone: "neutro" },
  { id: 41, title: "Cão de guarda feroz", category: "neutro", environments: ["cidade", "estrada", "planicie"], description: "Um cão grande rosna atrás de uma cerca ou portão.", hook: "Passar sem provocar exige calma ou comida.", tone: "leve" },
  { id: 42, title: "Vendedor de mapas", category: "comercio", environments: ["cidade", "estrada", "costa"], description: "Um sujeito oferece mapas desenhados à mão de lugares perigosos.", hook: "Alguns são precisos, outros podem ser armadilhas.", tone: "neutro" },
  { id: 43, title: "Relíquia em altar de beira de estrada", category: "maravilha", environments: ["estrada", "floresta", "montanha"], description: "Um pequeno altar guarda oferendas e um objeto antigo.", hook: "Levar sem respeito pode trazer má sorte ou despertar guardião.", tone: "estranho" },
  { id: 44, title: "Ferido na vala", category: "social", environments: ["estrada", "planicie", "cidade", "floresta"], description: "Um homem ferido pede água e diz que foi atacado por bandidos.", hook: "Pode ser isca; ajudar rende informação ou agradecimento.", tone: "neutro" },
  { id: 45, title: "Trovão sem nuvens", category: "clima", environments: ["qualquer"], description: "Um trovão sacode o chão sob céu limpo.", hook: "Presságio de magia, criatura ou evento climático.", tone: "estranho" },
  { id: 46, title: "Flor rara", category: "oportunidade", environments: ["floresta", "pantano", "montanha"], description: "Uma planta de pétalas brilhantes cresce em local protegido.", hook: "Pode valer muito como ingrediente ou remédio.", tone: "leve" },
  { id: 47, title: "Posto de troca vazio", category: "misterio", environments: ["estrada", "montanha", "ruinas"], description: "Um posto de troca foi abandonado às pressas, mas há comida na mesa.", hook: "Alguém pode ainda estar por perto ou algo aconteceu ali.", tone: "sombrio" },
  { id: 48, title: "Pescador rabugento", category: "social", environments: ["costa", "pantano", "floresta"], description: "Um pescador reclama de quem espanta os peixes, mas gosta de conversar.", hook: "Sabe o que anda acontecendo no fundo do rio ou do mar.", tone: "leve" },
  { id: 49, title: "Muralha com marcas de garras", category: "pressagio", environments: ["cidade", "ruinas", "masmorra"], description: "Marcas profundas arranham a pedra a mais de três metros do chão.", hook: "Algo grande escalou ou foi arrastado por ali.", tone: "sombrio" },
  { id: 50, title: "Mochila abandonada", category: "oportunidade", environments: ["qualquer"], description: "Uma mochila cheia de suprimentos está encostada em uma árvore ou rocha.", hook: "Pode estar armada, pertencer a alguém próximo ou conter pistas.", tone: "neutro" },
  { id: 51, title: "Encantador de serpentes", category: "festa", environments: ["deserto", "cidade", "estrada"], description: "Um artista de rua encanta uma serpente com música.", hook: "A serpente pode ser mágica ou o artista pode saber de algo.", tone: "leve" },
  { id: 52, title: "Ecos de batalha", category: "pressagio", environments: ["planicie", "ruinas", "montanha", "floresta"], description: "Ruídos de metal e gritos parecem ecoar de lugar nenhum.", hook: "À noite, algo pode se manifestar no campo.", tone: "sombrio" },
  { id: 53, title: "Nobre em viagem", category: "social", environments: ["estrada", "cidade", "planicie"], description: "Uma comitiva nobre passa exigindo passagem.", hook: "Pode contratar o grupo ou ser alvo de emboscada.", tone: "neutro" },
  { id: 54, title: "Praga de corvos", category: "pressagio", environments: ["qualquer"], description: "Dezenas de corvos seguem o grupo em silêncio.", hook: "Pode indicar carniça, perigo ou um feiticeiro por perto.", tone: "sombrio" },
  { id: 55, title: "Lago congelado", category: "clima", environments: ["neve", "montanha"], description: "Um lago coberto de gelo espelha o céu.", hook: "Atravessar é rápido, mas algo pode estar sob o gelo.", tone: "estranho" },
  { id: 56, title: "Vendedor de amuletos", category: "comercio", environments: ["cidade", "estrada", "costa"], description: "Um charlatão vende amuletos contra mau-olhado e criaturas.", hook: "Alguns podem funcionar de verdade, por pouco tempo.", tone: "leve" },
  { id: 57, title: "Mensagem gravada em pedra", category: "misterio", environments: ["ruinas", "montanha", "masmorra", "caverna"], description: "Uma inscrição antiga fala de uma passagem secreta ou de um castigo.", hook: "Decifrar exige tempo e pode revelar uma rota segura.", tone: "estranho" },
  { id: 58, title: "Fazendeiro generoso", category: "social", environments: ["planicie", "estrada", "floresta"], description: "Um fazendeiro oferece sopa quente e palheiro em troca de notícias.", hook: "Ele pode indicar um atalho ou pedir ajuda contra saqueadores.", tone: "leve" },
  { id: 59, title: "Rastro de sangue recente", category: "misterio", environments: ["qualquer"], description: "Gotas de sangue levam para fora da trilha.", hook: "Seguir pode levar a um ferido, uma armadilha ou uma criatura.", tone: "sombrio" },
  { id: 60, title: "Carrinho de livros", category: "comercio", environments: ["cidade", "estrada"], description: "Um livreiro ambulante vende tomos velhos e mapas.", hook: "Um livro pode conter uma pista valiosa sobre a região.", tone: "leve" },
  { id: 61, title: "Crianças brincando de heróis", category: "festa", environments: ["cidade", "planicie", "estrada"], description: "Crianças imitam o grupo em uma batalha imaginária.", hook: "Uma delas pode ter visto algo importante sem perceber.", tone: "leve" },
  { id: 62, title: "Cavaleiro em busca de glória", category: "conflito", environments: ["estrada", "cidade", "montanha"], description: "Um jovem cavaleiro desafia o grupo para testar sua honra.", hook: "Duelo amistoso, discussão ou aliado temporário.", tone: "leve" },
  { id: 63, title: "Oferenda na estrada", category: "maravilha", environments: ["estrada", "floresta", "montanha"], description: "Comida, moedas e flores foram deixadas em uma encruzilhada.", hook: "Mexer pode ofender quem fez a oferenda ou render uma bênção.", tone: "estranho" },
  { id: 64, title: "Túmulo aberto", category: "misterio", environments: ["ruinas", "masmorra", "floresta", "neve"], description: "Uma sepultura foi aberta de dentro para fora.", hook: "Algo saiu dali recentemente — ou alguém profanou o túmulo.", tone: "sombrio" },
  { id: 65, title: "Cigarra gigante", category: "neutro", environments: ["floresta", "planicie", "pantano"], description: "Um inseto do tamanho de um cão salta pela trilha e foge.", hook: "Pode ser comestível, valioso ou apenas sinal de um ninho.", tone: "estranho" },
  { id: 66, title: "Fogo de artifício", category: "festa", environments: ["cidade"], description: "Uma celebração ilumina os telhados e uma multidão dança.", hook: "Bom momento para descansar, ouvir rumores ou se perder.", tone: "leve" },
  { id: 67, title: "Peregrino doente", category: "social", environments: ["estrada", "cidade", "masmorra", "caverna", "ruinas"], description: "Um viajante febril pede remédio ou abrigo.", hook: "Pode ter contraído algo que também ameace o grupo.", tone: "sombrio" },
  { id: 68, title: "Batedor inimigo ferido", category: "conflito", environments: ["qualquer"], description: "Um inimigo em menor número, ferido, tenta fugir ao perceber o grupo.", hook: "Capturar pode revelar a posição do inimigo; soltar pode gerar perseguição.", tone: "neutro" },
  { id: 69, title: "Caverna com luzes", category: "maravilha", environments: ["caverna", "montanha", "masmorra"], description: "Luzes coloridas dançam no interior de uma caverna.", hook: "Podem ser cristais, criaturas bioluminescentes ou magia.", tone: "estranho" },
  { id: 70, title: "Balsa sem barqueiro", category: "viagem", environments: ["pantano", "floresta", "costa"], description: "Uma balsa presa a uma corda permite atravessar a água.", hook: "Parece simples demais; algo pode estar à espreita no meio.", tone: "neutro" },
  { id: 71, title: "Totem quebrado", category: "misterio", environments: ["floresta", "pantano", "montanha", "neve"], description: "Um totem antigo foi derrubado recentemente.", hook: "A comunidade local pode reagir mal ou pedir ajuda para restaurá-lo.", tone: "sombrio" },
  { id: 72, title: "Cabra montanhês imprudente", category: "neutro", environments: ["montanha"], description: "Uma cabra selvagem derruba pedras enquanto foge.", hook: "As pedras podem alertar algo ou bloquear um caminho.", tone: "leve" },
  { id: 73, title: "Carta de amor perdida", category: "oportunidade", environments: ["cidade", "estrada", "costa"], description: "Uma carta romanticamente exagerada cai de uma janela ou bolsa.", hook: "Devolver pode render um favor de alguém influente.", tone: "leve" },
  { id: 74, title: "Chuva de cinzas", category: "clima", environments: ["vulcao", "montanha", "ruinas"], description: "Cinzas finas começam a cair como neve cinzenta.", hook: "Pode preceder uma erupção ou indicar um incêndio distante.", tone: "sombrio" },
  { id: 75, title: "Guerreiro aposentado", category: "social", environments: ["cidade", "estrada", "costa"], description: "Um veterano conta histórias de guerra e dá conselhos nada sutis.", hook: "Pode treinar o grupo por uma rodada de bebida ou indicar um perigo.", tone: "leve" },
  { id: 76, title: "Carroça tombada", category: "acidente", environments: ["estrada", "planicie", "montanha"], description: "Uma carroça tombou e espalhou carga pela estrada.", hook: "Ajudar rende recompensa; revistar pode render confusão.", tone: "neutro" },
  { id: 77, title: "Estandarte rasgado", category: "pressagio", environments: ["planicie", "ruinas", "estrada", "montanha"], description: "Um estandarte de facção desconhecida está fincado no chão.", hook: "Marca território, reivindicação ou aviso.", tone: "neutro" },
  { id: 78, title: "Mercador de animais", category: "comercio", environments: ["estrada", "cidade", "planicie"], description: "Um tratador oferece animais de carga e bichos exóticos.", hook: "Um animal parece inteligente demais ou doente demais.", tone: "leve" },
  { id: 79, title: "Pedido de bênção", category: "social", environments: ["cidade", "estrada", "qualquer"], description: "Alguém pede que o personagem mais devoto abençoe uma criança ou colheita.", hook: "Pode criar vínculo com a comunidade ou cobrança inesperada.", tone: "leve" },
  { id: 80, title: "Runa brilhante no chão", category: "maravilha", environments: ["ruinas", "masmorra", "caverna", "floresta"], description: "Uma runa antiga ainda emite luz fraca sob a terra.", hook: "Pisar ou decifrar pode ativar um portal, armadilha ou pista.", tone: "estranho" },
  { id: 81, title: "Ermitão que troca segredos", category: "comercio", environments: ["montanha", "floresta", "pantano", "caverna"], description: "Um velho diz trocar informações por histórias ou objetos curiosos.", hook: "Conhece um segredo local, mas pode mentir.", tone: "estranho" },
  { id: 82, title: "Caçada selvagem", category: "conflito", environments: ["floresta", "montanha", "neve", "planicie"], description: "Um grupo de caçadores persegue uma presa e cruza o caminho do grupo.", hook: "Podem ser honestos, cruéis ou caçar algo perigoso demais.", tone: "neutro" },
  { id: 83, title: "Abrigo abandonado", category: "oportunidade", environments: ["qualquer"], description: "Uma cabana ou gruta oferece abrigo seco e algum suprimento.", hook: "Pode estar ocupada, amaldiçoada ou apenas vazia.", tone: "leve" },
  { id: 84, title: "Bêbado cantando", category: "social", environments: ["cidade", "estrada", "costa"], description: "Um sujeito canta desafinado e tenta puxar o grupo para a dança.", hook: "A música pode chamar atenção indesejada ou revelar um boato.", tone: "leve" },
  { id: 85, title: "Pousada com quarto estranho", category: "misterio", environments: ["cidade", "estrada"], description: "O estalajadeiro oferece um quarto mais barato que o normal.", hook: "Algo aconteceu naquele quarto; pode conter pista ou assombração.", tone: "estranho" },
  { id: 86, title: "Cavaleiro sem cabeça?", category: "maravilha", environments: ["estrada", "ruinas", "neve", "floresta"], description: "Uma figura montada passa ao longe envolta em névoa.", hook: "Pode ser lenda local, ilusão ou inimigo real.", tone: "estranho" },
  { id: 87, title: "Mercador de segredos", category: "comercio", environments: ["cidade", "costa"], description: "Um informante vende boatos sobre pessoas importantes da região.", hook: "A informação pode ser verdadeira, parcial ou uma armadilha.", tone: "neutro" },
  { id: 88, title: "Colmeia de vespas gigantes", category: "acidente", environments: ["floresta", "pantano", "montanha"], description: "Um zumbido alto cresce atrás das árvores.", hook: "Contornar devagar ou correr e atrair a fúria delas.", tone: "neutro" },
  { id: 89, title: "Estátua que parece olhar", category: "misterio", environments: ["ruinas", "masmorra", "cidade"], description: "Uma estátua antiga parece mudar de posição quando ninguém olha.", hook: "Pode ser criatura petrificada, mecanismo ou sugestão.", tone: "estranho" },
  { id: 90, title: "Convite para jantar", category: "social", environments: ["cidade", "estrada", "costa"], description: "Um morador convida o grupo para jantar em agradecimento ou interesse.", hook: "Boa comida, informação e talvez uma proposta suspeita.", tone: "leve" },
  { id: 91, title: "Pegadas que voltam", category: "pressagio", environments: ["neve", "deserto", "floresta", "qualquer"], description: "As próprias pegadas do grupo aparecem refeitas em sentido contrário.", hook: "Alguém ou algo está seguindo o grupo de perto.", tone: "sombrio" },
  { id: 92, title: "Livro molhado", category: "misterio", environments: ["ruinas", "pantano", "caverna", "costa"], description: "Um diário encharcado ainda pode ser lido com cuidado.", hook: "Conta parte da história de um lugar ou de um tesouro.", tone: "neutro" },
  { id: 93, title: "Duelo de apostas", category: "festa", environments: ["cidade", "estrada", "costa"], description: "Dois sujeitos disputam quem bebe mais ou quem atira melhor.", hook: "Participar rende dinheiro, fama ou uma briga.", tone: "leve" },
  { id: 94, title: "Vaca fugitiva", category: "neutro", environments: ["planicie", "estrada", "floresta"], description: "Uma vaca assustada corre pela estrada derrubando quem estiver no caminho.", hook: "Devolvê-la ao dono pode render leite, comida ou gratidão.", tone: "leve" },
  { id: 95, title: "Sino de alerta", category: "conflito", environments: ["cidade", "masmorra", "estrada"], description: "Um sino toca em alerta em algum lugar próximo.", hook: "Algo foi descoberto — ou alguém está usando o sino como isca.", tone: "neutro" },
  { id: 96, title: "Tempestade se aproximando", category: "clima", environments: ["qualquer"], description: "Nuvens escuras se acumulam rapidamente no horizonte.", hook: "Procurar abrigo ou acelerar a marcha antes que desabe.", tone: "neutro" },
  { id: 97, title: "Fonte termal", category: "oportunidade", environments: ["montanha", "vulcao", "caverna", "neve"], description: "Uma piscina de água quente fumega entre as rochas.", hook: "Descanso revigorante, mas alguém ou algo pode estar por perto.", tone: "leve" },
  { id: 98, title: "Pista de acampamento inimigo", category: "pressagio", environments: ["qualquer"], description: "Cinzas ainda quentes e rastros revelam que alguém acampou ali há pouco.", hook: "Seguir os rastros ou preparar emboscada.", tone: "sombrio" },
  { id: 99, title: "Diplomata em apuros", category: "conflito", environments: ["estrada", "cidade", "costa"], description: "Um mensageiro diplomático é perseguido por cobradores ou espiões.", hook: "Escoltá-lo pode render um favor político importante.", tone: "neutro" },
  { id: 100, title: "Concerto na praça", category: "festa", environments: ["cidade"], description: "Músicos locais tocam uma melodia que todo mundo parece conhecer.", hook: "Boa chance de ouvir rumores e descansar em segurança.", tone: "leve" },
  { id: 101, title: "Criança que desenha o futuro", category: "maravilha", environments: ["cidade", "estrada", "qualquer"], description: "Uma criança mostra um desenho parecido com algo que ainda vai acontecer.", hook: "Pode ser coincidência ou um dom estranho.", tone: "estranho" },
  { id: 102, title: "Ratos correndo em fuga", category: "pressagio", environments: ["masmorra", "ruinas", "cidade", "caverna"], description: "Ratos e bichos pequenos fogem em massa de uma direção.", hook: "Sinal de perigo iminente vindo de onde eles fogem.", tone: "neutro" },
  { id: 103, title: "Mercador de mapas falsos", category: "conflito", environments: ["estrada", "cidade", "costa"], description: "Um grupo descobre que foi enganado por um mapa comprado antes.", hook: "Reencontrar o vendedor ou usar o erro a favor.", tone: "neutro" },
  { id: 104, title: "Ninho de pássaros raros", category: "oportunidade", environments: ["montanha", "costa", "floresta"], description: "Penas brilhantes caem perto de um ninho em local alto.", hook: "Valiosas para venda ou artesanato; o local exige escalada.", tone: "leve" },
  { id: 105, title: "Mensageiro exausto", category: "social", environments: ["estrada", "planicie", "cidade"], description: "Um mensageiro desmaia aos pés do grupo com uma bolsa lacrada.", hook: "Entregar a mensagem ou abrir pode mudar o rumo da história.", tone: "neutro" },
  { id: 106, title: "Ponte com pedágio de troll", category: "conflito", environments: ["estrada", "montanha", "floresta", "pantano"], description: "Uma criatura ou homem forte exige pagamento para deixar passar.", hook: "Negociar, lutar ou atravessar pelo rio.", tone: "neutro" },
  { id: 107, title: "Círculo de pedras", category: "maravilha", environments: ["floresta", "planicie", "montanha", "neve"], description: "Pedras antigas formam um círculo perfeito, cobertas de musgo.", hook: "Dormir ali pode trazer sonhos vívidos ou encontros estranhos.", tone: "estranho" },
  { id: 108, title: "Briga de ferreiros", category: "social", environments: ["cidade"], description: "Dois ferreiros discutem aos gritos sobre uma encomenda.", hook: "Separar rende desconto; ignorar pode render confusão.", tone: "leve" },
  { id: 109, title: "Cavalo à solta na vila", category: "acidente", environments: ["cidade", "planicie"], description: "Um cavalo dispara pela rua derrubando barracas.", hook: "Ajudar a conter rende gratidão ou suspeita.", tone: "leve" },
  { id: 110, title: "Pergaminho preso a uma flecha", category: "misterio", environments: ["qualquer"], description: "Uma flecha cravada perto do grupo traz um recado curto.", hook: "Alguém está observando e quer negociar ou desafiar.", tone: "sombrio" },
  { id: 111, title: "Ovelha com sino", category: "neutro", environments: ["planicie", "montanha", "estrada"], description: "Uma ovelha com sino atravessa a estrada e olha para o grupo.", hook: "Pode levar a um pastor, a um lobo ou a um esconderijo.", tone: "leve" },
  { id: 112, title: "Névoa que sussurra nomes", category: "maravilha", environments: ["pantano", "floresta", "montanha"], description: "A névoa pronuncia nomes de pessoas que o grupo conhece.", hook: "Pode ser mensagem, armadilha ou efeito de uma criatura.", tone: "estranho" },
  { id: 113, title: "Ataque de abutres", category: "pressagio", environments: ["deserto", "planicie", "estrada", "montanha"], description: "Abutres circulam em um ponto fixo do céu.", hook: "Algo morreu ou está prestes a morrer naquela direção.", tone: "sombrio" },
  { id: 114, title: "Mercador de armas usadas", category: "comercio", environments: ["cidade", "estrada"], description: "Um vendedor oferece armas baratas, algumas visivelmente remendadas.", hook: "Preço baixo, qualidade duvidosa ou procedência roubada.", tone: "neutro" },
  { id: 115, title: "Carta de navegação", category: "oportunidade", environments: ["costa", "pantano"], description: "Uma rota antiga marca um ponto que não aparece nos mapas atuais.", hook: "Pode levar a naufrágio, ilha ou esconderijo.", tone: "neutro" },
  { id: 116, title: "Pousada lotada", category: "social", environments: ["cidade", "estrada"], description: "A única pousada da região está sem quartos por causa de viajantes.", hook: "Alguém pode dividir informações ou um quarto por um favor.", tone: "neutro" },
  { id: 117, title: "Sapo que fala", category: "maravilha", environments: ["pantano", "floresta"], description: "Um sapo grande olha para o grupo e diz uma única frase.", hook: "Pode ser feitiço, ilusão ou apenas um aviso enigmático.", tone: "estranho" },
  { id: 118, title: "Trilha de moedas", category: "oportunidade", environments: ["cidade", "estrada", "costa"], description: "Moedas espalhadas por alguém apressado formam uma trilha.", hook: "Seguir leva a uma bolsa roubada ou a uma armadilha.", tone: "neutro" },
  { id: 119, title: "Estandarte de guerra fincado", category: "conflito", environments: ["planicie", "estrada", "ruinas"], description: "Um estandarte recente marca reivindicação de território.", hook: "Patrulhas podem aparecer em breve.", tone: "sombrio" },
  { id: 120, title: "Fogueira que não queima", category: "maravilha", environments: ["masmorra", "caverna", "ruinas", "neve"], description: "Chamas frias dançam sobre lenha seca sem consumi-la.", hook: "Pode ser ilusão, magia antiga ou armadilha.", tone: "estranho" }
];

export interface GenerateEventInput {
  environment?: HazardEnvironment | "aleatorio";
  category?: EventCategory | "todos";
  rng?: Rng;
  excludeIds?: number[];
}

export function generateEvent(input: GenerateEventInput = {}): EventResult {
  const rng = input.rng || Math.random;
  const environment: HazardEnvironment = input.environment && input.environment !== "aleatorio"
    ? input.environment
    : "qualquer";
  const category = input.category && input.category !== "todos" ? input.category : "todos";
  const exclude = new Set(input.excludeIds || []);
  const filter = (ignoreExclude: boolean) => EVENT_TABLE.filter(entry =>
    (category === "todos" || entry.category === category) &&
    (environment === "qualquer" || entry.environments.includes(environment) || entry.environments.includes("qualquer")) &&
    (ignoreExclude || !exclude.has(entry.id))
  );
  let pool = filter(false);
  if (!pool.length) pool = filter(true);
  if (!pool.length) pool = EVENT_TABLE.filter(entry => category === "todos" || entry.category === category);
  const chosen = pickOne(rng, pool.length ? pool : EVENT_TABLE)!;
  const environmentLabel = environment === "qualquer"
    ? "Qualquer ambiente"
    : (BIOME_BY_ID[environment]?.name || String(environment));
  return { ...chosen, environmentLabel };
}

export function generateEventSequence(count: number, input: GenerateEventInput = {}): EventResult[] {
  const rng = input.rng || Math.random;
  const safeCount = Math.max(1, Math.min(20, Math.floor(Number(count) || 1)));
  const results: EventResult[] = [];
  const used = new Set<number>(input.excludeIds || []);
  let rounds = 0;
  while (results.length < safeCount && rounds < 60) {
    rounds += 1;
    const next = generateEvent({ ...input, rng, excludeIds: [...used] });
    if (used.has(next.id) && used.size < EVENT_TABLE.length) continue;
    used.add(next.id);
    results.push(next);
  }
  return results;
}

export const ALL_EVENT_COUNT = EVENT_TABLE.length;
export const EVENT_CATEGORY_LABEL: Record<EventCategory, string> = EVENT_CATEGORIES.reduce((acc, option) => {
  if (option.id !== "todos") acc[option.id as EventCategory] = option.name;
  return acc;
}, {} as Record<EventCategory, string>);
export const HAZARD_CATEGORY_LABEL: Record<HazardCategory, string> = HAZARD_CATEGORIES.reduce((acc, option) => {
  if (option.id !== "todos") acc[option.id as HazardCategory] = option.name;
  return acc;
}, {} as Record<HazardCategory, string>);
export const EVENT_TONE_LABEL: Record<EventEntry["tone"], string> = {
  leve: "Leve",
  neutro: "Neutro",
  sombrio: "Sombrio",
  estranho: "Estranho"
};
