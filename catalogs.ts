import { AttributeKey } from "./character";

export type ItemKind = "Arma" | "Armadura" | "Escudo" | "Geral";

export const WEAPON_TRAITS_LIST: string[] = [
  "Ágil",
  "Versátil",
  "Pesada",
  "2 Mãos",
  "Arremessável",
  "Alcance (3m)",
  "Brutal",
  "Contundente",
  "Quebra-Escudos",
  "Ocultável",
  "Duelista",
  "Recarga (1 Ação)",
  "Perfura RD"
];

export interface CatalogItem {
  id: string;
  name: string;
  itemType: ItemKind;
  subcategory: string;
  price: string;
  weight: string;
  charges: string;
  notes: string;
  // Campos específicos de Arma
  weaponData?: {
    damage: string;
    damageType: string;
    range: string;
    attr: AttributeKey;
    traits: string[];
  };
  // Campos específicos de Armadura
  armorData?: {
    defBonus: number;
    rd: number;
    initPenalty: number;
    movePenalty: number;
    stealthPenalty: number;
  };
  // Campos específicos de Escudo
  shieldData?: {
    defBonus: number;
    blockReaction: string;
    familyAbility: string;
    movePenalty: number;
  };
}

export type FeatCategory =
  | "Iniciais"
  | "Combatente"
  | "Batedor"
  | "Social"
  | "Geral"
  | "Sagrado"
  | "Encarnado"
  | "Erudito"
  | "Arcano"
  | "Arquétipo";

export interface CatalogFeat {
  id: string;
  name: string;
  category: FeatCategory;
  prereq: string;
  effect: string;
}

export interface CatalogPower {
  id: string;
  name: string;
  tradition: "Arcana" | "Milagre" | "Pacto" | "Usurpação" | "Encarnado";
  tierOrDomain: string;
  cost: string;
  effect: string;
}

export const FEAT_CATEGORIES: FeatCategory[] = [
  "Iniciais",
  "Combatente",
  "Batedor",
  "Social",
  "Geral",
  "Sagrado",
  "Encarnado",
  "Erudito",
  "Arcano",
  "Arquétipo"
];

export const ITEM_CATALOG: CatalogItem[] = [
  // ARMAS
  {
    id: "it_adaga",
    name: "Adaga / Punhal",
    itemType: "Arma",
    subcategory: "Arma Leve",
    price: "2 PO",
    weight: "0,5 kg",
    charges: "—",
    notes: "Fácil de esconder na bota ou manga.",
    weaponData: {
      damage: "1d4 + BD",
      damageType: "Perfuração",
      range: "Corpo a corpo / 6m",
      attr: "DES",
      traits: ["Ágil", "Arremessável", "Ocultável"]
    }
  },
  {
    id: "it_espada_curta",
    name: "Espada Curta",
    itemType: "Arma",
    subcategory: "Arma 1 Mão",
    price: "8 PO",
    weight: "1,0 kg",
    charges: "—",
    notes: "Lâmina rápida para combate fechado.",
    weaponData: {
      damage: "1d6 + BD",
      damageType: "Corte / Perfuração",
      range: "Corpo a corpo",
      attr: "DES",
      traits: ["Ágil"]
    }
  },
  {
    id: "it_espada_longa",
    name: "Espada Longa",
    itemType: "Arma",
    subcategory: "Arma Versátil",
    price: "15 PO",
    weight: "1,5 kg",
    charges: "—",
    notes: "1d8 em 1 mão ou 1d10 empunhada com 2 mãos.",
    weaponData: {
      damage: "1d8 / 1d10 + BD",
      damageType: "Corte",
      range: "Corpo a corpo",
      attr: "FOR",
      traits: ["Versátil"]
    }
  },
  {
    id: "it_montante",
    name: "Espada Montante (Greatsword)",
    itemType: "Arma",
    subcategory: "Arma Pesada (2 Mãos)",
    price: "35 PO",
    weight: "3,2 kg",
    charges: "—",
    notes: "Lâmina longa de duas mãos de alto impacto.",
    weaponData: {
      damage: "2d6 + BD",
      damageType: "Corte",
      range: "Corpo a corpo",
      attr: "FOR",
      traits: ["Pesada", "2 Mãos"]
    }
  },
  {
    id: "it_machado_mao",
    name: "Machado de Mão / Machadinha",
    itemType: "Arma",
    subcategory: "Arma Leve",
    price: "5 PO",
    weight: "1,0 kg",
    charges: "—",
    notes: "Pode ser usado corpo a corpo ou arremessado.",
    weaponData: {
      damage: "1d6 + BD",
      damageType: "Corte",
      range: "Corpo a corpo / 6m",
      attr: "FOR",
      traits: ["Arremessável"]
    }
  },
  {
    id: "it_machado_guerra",
    name: "Machado de Guerra",
    itemType: "Arma",
    subcategory: "Arma Versátil",
    price: "14 PO",
    weight: "2,2 kg",
    charges: "—",
    notes: "1d8 (1 mão) / 1d10 (2 mãos). Brutal no acerto crítico.",
    weaponData: {
      damage: "1d8 / 1d10 + BD",
      damageType: "Corte",
      range: "Corpo a corpo",
      attr: "FOR",
      traits: ["Versátil", "Brutal"]
    }
  },
  {
    id: "it_machado_grande",
    name: "Machado Grande (Batalha)",
    itemType: "Arma",
    subcategory: "Arma Pesada (2 Mãos)",
    price: "30 PO",
    weight: "3,5 kg",
    charges: "—",
    notes: "+1d6 de dano adicional em Acertos Críticos.",
    weaponData: {
      damage: "1d12 + BD",
      damageType: "Corte",
      range: "Corpo a corpo",
      attr: "FOR",
      traits: ["Pesada", "2 Mãos", "Brutal"]
    }
  },
  {
    id: "it_maca",
    name: "Maça de Armas",
    itemType: "Arma",
    subcategory: "Arma 1 Mão",
    price: "10 PO",
    weight: "2,0 kg",
    charges: "—",
    notes: "+1 de dano contra inimigos vestindo armadura metálica.",
    weaponData: {
      damage: "1d6 + BD",
      damageType: "Impacto",
      range: "Corpo a corpo",
      attr: "FOR",
      traits: ["Contundente"]
    }
  },
  {
    id: "it_martelo_guerra",
    name: "Martelo de Guerra",
    itemType: "Arma",
    subcategory: "Arma Versátil",
    price: "16 PO",
    weight: "2,4 kg",
    charges: "—",
    notes: "1d8 (1 mão) / 1d10 (2 mãos). Eficaz contra escudos.",
    weaponData: {
      damage: "1d8 / 1d10 + BD",
      damageType: "Impacto",
      range: "Corpo a corpo",
      attr: "FOR",
      traits: ["Versátil", "Quebra-Escudos", "Contundente"]
    }
  },
  {
    id: "it_lanca",
    name: "Lança Curta / Dardo",
    itemType: "Arma",
    subcategory: "Haste / Arremesso",
    price: "4 PO",
    weight: "1,5 kg",
    charges: "—",
    notes: "1d6 (1 mão) / 1d8 (2 mãos) ou arremessada até 9m.",
    weaponData: {
      damage: "1d6 / 1d8 + BD",
      damageType: "Perfuração",
      range: "Corpo a corpo / 9m",
      attr: "FOR",
      traits: ["Versátil", "Arremessável"]
    }
  },
  {
    id: "it_alabarda",
    name: "Alabarda / Pique",
    itemType: "Arma",
    subcategory: "Arma de Haste (2 Mãos)",
    price: "22 PO",
    weight: "3,0 kg",
    charges: "—",
    notes: "Mantém inimigos à distância (alcance 3m).",
    weaponData: {
      damage: "1d10 + BD",
      damageType: "Corte / Perfuração",
      range: "3 metros",
      attr: "FOR",
      traits: ["2 Mãos", "Alcance (3m)", "Pesada"]
    }
  },
  {
    id: "it_rapieira",
    name: "Rapieira",
    itemType: "Arma",
    subcategory: "Arma Ágil",
    price: "20 PO",
    weight: "1,0 kg",
    charges: "—",
    notes: "Ideal para duelos e estocadas precisas.",
    weaponData: {
      damage: "1d8 + BD",
      damageType: "Perfuração",
      range: "Corpo a corpo",
      attr: "DES",
      traits: ["Ágil", "Duelista"]
    }
  },
  {
    id: "it_arco_curto",
    name: "Arco Curto",
    itemType: "Arma",
    subcategory: "Distância (2 Mãos)",
    price: "12 PO",
    weight: "1,0 kg",
    charges: "20 flechas",
    notes: "Recarga livre durante o disparo.",
    weaponData: {
      damage: "1d6",
      damageType: "Perfuração",
      range: "24m / 48m",
      attr: "DES",
      traits: ["2 Mãos"]
    }
  },
  {
    id: "it_arco_longo",
    name: "Arco Longo",
    itemType: "Arma",
    subcategory: "Distância (2 Mãos)",
    price: "28 PO",
    weight: "1,5 kg",
    charges: "20 flechas",
    notes: "Requer FOR 45+ para puxar sem penalidade.",
    weaponData: {
      damage: "1d8 + 1/2 BD",
      damageType: "Perfuração",
      range: "45m / 90m",
      attr: "DES",
      traits: ["2 Mãos", "Pesada"]
    }
  },
  {
    id: "it_besta_leve",
    name: "Besta Leve",
    itemType: "Arma",
    subcategory: "Distância",
    price: "25 PO",
    weight: "2,2 kg",
    charges: "20 virotes",
    notes: "Pode ser disparada com 1 mão se já estiver engatilhada.",
    weaponData: {
      damage: "1d8",
      damageType: "Perfuração",
      range: "24m / 48m",
      attr: "DES",
      traits: ["Recarga (1 Ação)"]
    }
  },
  {
    id: "it_besta_pesada",
    name: "Besta Pesada",
    itemType: "Arma",
    subcategory: "Distância (2 Mãos)",
    price: "45 PO",
    weight: "4,0 kg",
    charges: "20 virotes",
    notes: "Virote de alta penetração (ignora 1 ponto de RD).",
    weaponData: {
      damage: "1d10",
      damageType: "Perfuração",
      range: "36m / 72m",
      attr: "DES",
      traits: ["2 Mãos", "Pesada", "Recarga (1 Ação)", "Perfura RD"]
    }
  },

  // ARMADURAS
  {
    id: "it_armadura_acolchoada",
    name: "Armadura Acolchoada / Couro Leve",
    itemType: "Armadura",
    subcategory: "Armadura Leve",
    price: "10 PO",
    weight: "3,5 kg",
    charges: "—",
    notes: "Proteção leve sem penalidades de movimento ou furtividade.",
    armorData: {
      defBonus: 2,
      rd: 1,
      initPenalty: 0,
      movePenalty: 0,
      stealthPenalty: 0
    }
  },
  {
    id: "it_couro_batido",
    name: "Armadura de Couro Batido",
    itemType: "Armadura",
    subcategory: "Armadura Leve",
    price: "25 PO",
    weight: "5,0 kg",
    charges: "—",
    notes: "Couro endurecido reforçado com rebites metálicos.",
    armorData: {
      defBonus: 4,
      rd: 1,
      initPenalty: -2,
      movePenalty: 0,
      stealthPenalty: 0
    }
  },
  {
    id: "it_cota_malha",
    name: "Armadura de Malha (Cota de Malha)",
    itemType: "Armadura",
    subcategory: "Armadura Média",
    price: "55 PO",
    weight: "9,0 kg",
    charges: "—",
    notes: "Anéis de aço entrelaçados; produz ruído ao esgueirar-se.",
    armorData: {
      defBonus: 6,
      rd: 2,
      initPenalty: -4,
      movePenalty: 0,
      stealthPenalty: -10
    }
  },
  {
    id: "it_brunea",
    name: "Armadura de Escamas / Brunea",
    itemType: "Armadura",
    subcategory: "Armadura Média",
    price: "65 PO",
    weight: "11,0 kg",
    charges: "—",
    notes: "Escamas metálicas sobrepostas sobre gibão de couro.",
    armorData: {
      defBonus: 7,
      rd: 3,
      initPenalty: -5,
      movePenalty: -1.5,
      stealthPenalty: -10
    }
  },
  {
    id: "it_meia_armadura",
    name: "Meia-Armadura de Placas",
    itemType: "Armadura",
    subcategory: "Armadura Pesada",
    price: "120 PO",
    weight: "15,0 kg",
    charges: "—",
    notes: "Peitoral, ombreiras e grevas articuladas.",
    armorData: {
      defBonus: 9,
      rd: 4,
      initPenalty: -8,
      movePenalty: -1.5,
      stealthPenalty: -15
    }
  },
  {
    id: "it_armadura_completa",
    name: "Armadura Completa de Placas",
    itemType: "Armadura",
    subcategory: "Armadura Pesada",
    price: "250 PO",
    weight: "22,0 kg",
    charges: "—",
    notes: "Armadura de aço integral forjada sob medida.",
    armorData: {
      defBonus: 12,
      rd: 5,
      initPenalty: -10,
      movePenalty: -3,
      stealthPenalty: -20
    }
  },

  // ESCUDOS
  {
    id: "it_broquel",
    name: "Escudo Broquel",
    itemType: "Escudo",
    subcategory: "Escudo Leve",
    price: "6 PO",
    weight: "1,0 kg",
    charges: "—",
    notes: "Pequeno escudo de punho ágil para aparar golpes.",
    shieldData: {
      defBonus: 1,
      blockReaction: "Reação (10%): +2 Defesa contra 1 golpe corpo a corpo",
      familyAbility: "Habilidade (20%): Desarmar / Desviar golpe",
      movePenalty: 0
    }
  },
  {
    id: "it_escudo_comum",
    name: "Escudo Comum / Redondo",
    itemType: "Escudo",
    subcategory: "Escudo Médio",
    price: "12 PO",
    weight: "2,8 kg",
    charges: "—",
    notes: "Escudo padrão de madeira reforçada com borda de ferro.",
    shieldData: {
      defBonus: 2,
      blockReaction: "Reação (10%): +3 Defesa contra 1 ataque",
      familyAbility: "Habilidade (20%): Empurrão de Escudo / Cobertura",
      movePenalty: 0
    }
  },
  {
    id: "it_escudo_torre",
    name: "Escudo Torre / Pavês",
    itemType: "Escudo",
    subcategory: "Escudo Pesado",
    price: "30 PO",
    weight: "6,0 kg",
    charges: "—",
    notes: "Escudo alto de corpo inteiro para formação fechada.",
    shieldData: {
      defBonus: 4,
      blockReaction: "Reação (10%): Cobertura total contra projéteis",
      familyAbility: "Habilidade (20%): Muralha Inabalável (+2 RD ao aliado)",
      movePenalty: -1.5
    }
  },

  // GERAL (SUPORTE, AVENTURA & RELÍQUIAS)
  {
    id: "it_balsamo_coagulacao",
    name: "Bálsamo de Coagulação",
    itemType: "Geral",
    subcategory: "Suporte / Medicinal",
    price: "8 PO",
    weight: "0,2 kg",
    charges: "2 doses",
    notes: "1 ação: reduz Sangrando em 1 e estanca hemorragias leves."
  },
  {
    id: "it_pocao_cura_menor",
    name: "Elixir de Vitalidade Menor",
    itemType: "Geral",
    subcategory: "Suporte / Alquimia",
    price: "15 PO",
    weight: "0,3 kg",
    charges: "1 frasco",
    notes: "1 ação: recupera 1d6 + 2 PV imediatamente."
  },
  {
    id: "it_kit_primeiros_socorros",
    name: "Kit de Primeiros Socorros",
    itemType: "Geral",
    subcategory: "Suporte / Medicinal",
    price: "10 PO",
    weight: "1,2 kg",
    charges: "5 usos",
    notes: "Necessário para testes de Primeiros Socorros e estabilizar Morrendo."
  },
  {
    id: "it_kit_cirurgico",
    name: "Estojo Cirúrgico de Campo",
    itemType: "Geral",
    subcategory: "Suporte / Medicina",
    price: "35 PO",
    weight: "2,0 kg",
    charges: "5 usos",
    notes: "+10 em Medicina para tratar Cicatrizes recentes e extrair projéteis."
  },
  {
    id: "it_antidoto",
    name: "Antídoto Universal Simples",
    itemType: "Geral",
    subcategory: "Suporte / Alquimia",
    price: "18 PO",
    weight: "0,2 kg",
    charges: "1 dose",
    notes: "+20 no teste para encerrar ou resistir a venenos comuns."
  },
  {
    id: "it_fogo_alquimico",
    name: "Frasco de Fogo Alquímico",
    itemType: "Geral",
    subcategory: "Bomba / Arremesso",
    price: "20 PO",
    weight: "0,5 kg",
    charges: "1 frasco",
    notes: "Arremesso (9m): 1d6 dano de fogo + aplica Queimado 1."
  },
  {
    id: "it_mochila_aventureiro",
    name: "Mochila de Mercenário",
    itemType: "Geral",
    subcategory: "Aventura / Viagem",
    price: "4 PO",
    weight: "1,0 kg",
    charges: "—",
    notes: "Comporta até 15 kg de suprimentos, cantil, pederneira e saco de dormir."
  },
  {
    id: "it_corda_canhamo",
    name: "Corda de Cânhamo (15m) + Arpéu",
    itemType: "Geral",
    subcategory: "Aventura / Exploração",
    price: "3 PO",
    weight: "2,5 kg",
    charges: "—",
    notes: "+10 em Atletismo para escalar muros e penhascos."
  },
  {
    id: "it_gazua",
    name: "Conjunto de Gazuas",
    itemType: "Geral",
    subcategory: "Aventura / Ferramenta",
    price: "12 PO",
    weight: "0,3 kg",
    charges: "—",
    notes: "Permite testes de Arrombamento sem penalidade."
  },
  {
    id: "it_simbolo_sagrado",
    name: "Símbolo Sagrado Consagrado",
    itemType: "Geral",
    subcategory: "Relíquia / Foco Divino",
    price: "15 PO",
    weight: "0,3 kg",
    charges: "—",
    notes: "Foco para canalizar Milagres; +5 em Religião & Cultos."
  },
  {
    id: "it_grimorio_sigilos",
    name: "Grimório de Sigilos Encadernado",
    itemType: "Geral",
    subcategory: "Relíquia / Foco Arcano",
    price: "30 PO",
    weight: "1,5 kg",
    charges: "20 páginas",
    notes: "Armazena fórmulas arcanas escritas para estudo e preparação."
  },
  {
    id: "it_amuleto_cinzas",
    name: "Amuleto das Cinzas Antigas",
    itemType: "Geral",
    subcategory: "Relíquia Menor",
    price: "80 PO",
    weight: "0,2 kg",
    charges: "1x/descanso",
    notes: "+10 para resistir a corrupção, possessão ou dano profano."
  }
];

export const FEAT_CATALOG: CatalogFeat[] = [
  // =========================================================
  // FEITOS INICIAIS (RAÇA, LINHAGEM, ORIGEM, TRADIÇÃO, DINHEIRO)
  // =========================================================
  {
    id: "ft_init_mestre_arquetipos",
    name: "Mestre dos Arquétipos",
    category: "Iniciais",
    prereq: "Criação • Marcado ou treinado por vivência decisiva",
    effect: "Você recebe 1 Feito Inicial extra de arquétipo."
  },
  {
    id: "ft_init_meio_encarnado",
    name: "Meio Encarnado",
    category: "Iniciais",
    prereq: "Criação • Alta contaminação por energia de Eixo ou descendência alterada",
    effect: "Escolha um tipo de energia ligado ao seu histórico. Você recebe +10 em testes para resistir a ambientes ligados a ela e +5 em testes para perceber manifestações da mesma natureza."
  },
  {
    id: "ft_init_necrotico_lucido",
    name: "Necrótico Lúcido",
    category: "Iniciais",
    prereq: "Criação • Ter morrido e retornado ou marcado pela Ronda Eterna",
    effect: "Recebe +10 para resistir a medo, dor e intimidação causados por mortos e necróticos. Sofre -5 em interações iniciais com quem reconheça sua condição."
  },
  {
    id: "ft_init_sangue_gigante",
    name: "Sangue de Gigante",
    category: "Iniciais",
    prereq: "Criação • Linhagem grande, brutal ou anormalmente robusta",
    effect: "Você é maior que os outros membros da sua raça; caso seja de uma raça Média, considere seu porte como Grande."
  },
  {
    id: "ft_init_sangue_feerico",
    name: "Sangue Feérico",
    category: "Iniciais",
    prereq: "Criação • Descender de povo feérico ou criado sob influência encantada",
    effect: "Você recebe +10 em testes para perceber ilusões sutis, disfarces elegantes, encantos sociais e manipulações delicadas."
  },
  {
    id: "ft_init_olhos_subterraneo",
    name: "Olhos do Subterrâneo",
    category: "Iniciais",
    prereq: "Criação • Ter vivido em cavernas, túneis, minas ou cidades subterrâneas",
    effect: "Recebe +10 em testes para se orientar em ambientes escuros, apertados ou labirínticos e +5 para perceber instabilidade estrutural em pedra."
  },
  {
    id: "ft_init_filhos_cinza",
    name: "Filhos da Cinza",
    category: "Iniciais",
    prereq: "Criação • Povoado queimado, região vulcânica ou guerra incendiária",
    effect: "Recebe +10 em testes para suportar calor, fumaça, cinzas e ar sufocante (não mágicos)."
  },
  {
    id: "ft_init_pele_sal",
    name: "Pele do Sal",
    category: "Iniciais",
    prereq: "Criação • Criado em costa, ilha, navio, doca ou comunidade pesqueira",
    effect: "Recebe +10 em testes para nadar, remar, manter equilíbrio em piso molhado e prever mudanças simples no mar e no vento."
  },
  {
    id: "ft_init_mau_pressagio",
    name: "Nascido sob Mau Presságio",
    category: "Iniciais",
    prereq: "Criação • Nascido durante eclipse, peste, massacre ou fenda de Eixo",
    effect: "Recebe +20 em testes para perceber presenças estranhas, locais corrompidos, sinais sutis de mau agouro e alterações anormais no ambiente."
  },
  {
    id: "ft_init_bastardo_eixo",
    name: "Bastardo de Eixo",
    category: "Iniciais",
    prereq: "Criação • Nascido sob influência direta de um Eixo ativo ou anomalia planar",
    effect: "Escolha um Eixo ou fenômeno dominante da sua origem. Recebe +15 em testes para compreender, identificar ou suportar manifestações menores associadas a ele."
  },
  {
    id: "ft_init_sangue_sobrevivente",
    name: "Sangue de Sobrevivente",
    category: "Iniciais",
    prereq: "Criação • Linhagem conhecida por suportar fome, frio, peste ou cerco",
    effect: "Você recebe +20 em testes para resistir a fome, sede, exaustão, clima hostil e desgaste contínuo."
  },
  {
    id: "ft_init_filho_ruinas",
    name: "Filho das Ruínas",
    category: "Iniciais",
    prereq: "Criação • Cresceu em cidade quebrada, fortaleza caída ou ruína antiga",
    effect: "Recebe +15 em testes para encontrar abrigo improvisado, caminhos estáveis, passagens ocultas e sinais de desabamento."
  },
  {
    id: "ft_init_nascido_ermo",
    name: "Nascido no Ermo",
    category: "Iniciais",
    prereq: "Criação • Criado longe das muralhas (floresta, deserto, montanha, pântano)",
    effect: "Escolha um tipo de ambiente natural ligado à sua origem. Recebe +20 em testes para se orientar, rastrear e sobreviver nele."
  },
  {
    id: "ft_init_erudito_berco",
    name: "Instruído de Berço",
    category: "Iniciais",
    prereq: "Criação • Criado entre tutores, escribas, monges ou rotina severa de estudo",
    effect: "Você recebe +20 em testes para lembrar fatos históricos, genealogias, doutrinas e conhecimentos acadêmicos básicos."
  },
  {
    id: "ft_init_coracao_vigilia",
    name: "Coração de Vigília",
    category: "Iniciais",
    prereq: "Criação • Anos em ronda, sentinela, vigia noturna ou escolta constante",
    effect: "Recebe +15 em testes para perceber aproximações, sons estranhos, movimentação suspeita e ameaças durante descanso, vigília ou acampamento."
  },
  {
    id: "ft_init_bairro_pedra",
    name: "Bairro de Pedra",
    category: "Iniciais",
    prereq: "Criação • Cresceu em cidade grande, bairro fechado ou fortaleza murada",
    effect: "Recebe +15 em testes para se orientar em ruas, becos, pátios, vielas, saídas secundárias e padrões de circulação urbana."
  },
  {
    id: "ft_init_fronteirico",
    name: "Fronteiriço",
    category: "Iniciais",
    prereq: "Criação • Viveu na borda entre civilização e ameaça constante",
    effect: "Recebe +5 em testes de iniciativa, vigia e resposta rápida sempre que o grupo entrar em local desconhecido ou potencialmente hostil."
  },
  {
    id: "ft_init_rosto_conhecido",
    name: "Rosto Conhecido",
    category: "Iniciais",
    prereq: "Criação • Família, casa, culto, clã ou tropa reconhecida na região",
    effect: "Em territórios onde seu nome tenha peso, recebe +20 em testes para pedir audiência, obter respeito inicial ou evitar ser tratado como desconhecido."
  },
  {
    id: "ft_init_sobrevivente_inominavel",
    name: "Sobrevivente do Inominável",
    category: "Iniciais",
    prereq: "Criação • Enfrentou criatura, local ou evento traumático",
    effect: "1 vez por sessão, ao falhar em um teste contra medo, choque ou desespero, pode repetir a rolagem com +10."
  },
  {
    id: "ft_init_corpo_remendado",
    name: "Corpo Remendado",
    category: "Iniciais",
    prereq: "Criação • Passado de guerra, ferimentos graves ou cicatrizes antigas",
    effect: "+10 em testes para resistir a Sangrando, choque físico e efeitos de trauma imediato."
  },
  {
    id: "ft_init_cacador_mortos",
    name: "Caçador de Mortos",
    category: "Iniciais",
    prereq: "Criação • Treinado contra a Ronda, funerário ou guarda de túmulos",
    effect: "Recebe +15 em testes para rastrear, reconhecer sinais, recordar hábitos ou identificar perigos ligados a mortos-vivos e criaturas da Ronda."
  },
  {
    id: "ft_init_herdeiro_oficio",
    name: "Herdeiro de Ofício",
    category: "Iniciais",
    prereq: "Criação • Treinado desde cedo em um ofício ou tradição familiar",
    effect: "Recebe +20 pontos adicionais na criação para distribuir em uma única perícia de Ofício."
  },
  {
    id: "ft_init_amparo_pequenos",
    name: "Amparo dos Pequenos",
    category: "Iniciais",
    prereq: "Criação • Responsável por crianças, idosos, doentes ou refugiados",
    effect: "Recebe +15 em testes para acalmar, orientar, proteger ou conduzir com segurança pessoas frágeis, assustadas ou indefesas."
  },
  {
    id: "ft_init_alfabetizado_arcano",
    name: "Alfabetizado pelo Arcano",
    category: "Iniciais",
    prereq: "Criação • Treinado por escribas, magos ou copistas de grimório",
    effect: "Escolha 1 alfabeto arcano adicional para ler, copiar, estudar e conjurar sem penalidades. Com Arcano Menor, conhece 2 alfabetos no total."
  },
  {
    id: "ft_init_iniciado_arcano",
    name: "Iniciado no Arcano",
    category: "Iniciais",
    prereq: "Criação • Formação arcana formal antes da campanha",
    effect: "Pode aprender, ler, copiar, memorizar e conjurar magias arcanas (1 alfabeto arcano). Permite entrar em estado de foco e conta como Arcano Menor."
  },
  {
    id: "ft_init_aprendiz_elemental",
    name: "Aprendiz Elemental",
    category: "Iniciais",
    prereq: "Criação • Formação arcana com estudo simultâneo de múltiplos elementos",
    effect: "Escolha 2 elementos arcanos; ambos passam a ter a mesma perícia do seu elemento arcano de maior valor inicial."
  },
  {
    id: "ft_init_pequenos_truques",
    name: "Pequenos Truques",
    category: "Iniciais",
    prereq: "Criação • Treinado a repetir fórmulas simples por reflexo",
    effect: "No descanso longo, escolha 1 magia conhecida de até 1 sigilo e 1 runa; pode conjurá-la 2 vezes sem contar no limite memorizado."
  },
  {
    id: "ft_init_memoria_escolar",
    name: "Memória Escolar",
    category: "Iniciais",
    prereq: "Criação • Rotina severa de repetição e recitação arcana",
    effect: "1 vez por descanso longo, ao memorizar uma magia de até 2 runas, reduza sua dificuldade final em 10."
  },
  {
    id: "ft_init_seguidor_fervoroso",
    name: "Seguidor Fervoroso",
    category: "Iniciais",
    prereq: "Criação • Experiência de fé decisiva ou despertar devocional",
    effect: "Pode realizar milagres (conta como Iniciado dos Milagres). Escolha uma divindade e 1 domínio (ou seja um Descrente)."
  },
  {
    id: "ft_init_filho_cinzas_tefra",
    name: "Filho das Cinzas (Tefra)",
    category: "Iniciais",
    prereq: "Criação • Fogueiras rituais, cremações ou devoção a Tefra",
    effect: "+10 para suportar calor, fumaça, cinzas e brasas; +5 para reconhecer destruição ritual e sinais de Tefra."
  },
  {
    id: "ft_init_mao_ascensao",
    name: "Mão da Ascensão",
    category: "Iniciais",
    prereq: "Criação • Enfermaria sagrada, abrigo devocional ou ordem ligada a Lében",
    effect: "+10 para estabilizar, acalmar ou proteger feridos e indefesos. Quem recebe seu socorro imediato ganha +5 no próximo teste contra medo ou dor."
  },
  {
    id: "ft_init_olhos_margor",
    name: "Olhos de Margor",
    category: "Iniciais",
    prereq: "Criação • Espelhos rituais, vigílias noturnas ou devotos de Margor",
    effect: "+10 para perceber mentiras, intenções ocultas, reflexos estranhos e detalhes em espelhos, vidro, metal polido ou ambientes noturnos."
  },
  {
    id: "ft_init_voz_sonhar",
    name: "Voz do Sonhar",
    category: "Iniciais",
    prereq: "Criação • Funerários, vigílias, ritos de luto ou devoção a Nyrasia",
    effect: "+10 em testes para lidar com luto, restos mortais, memórias dos mortos e ritos funerários."
  },
  {
    id: "ft_init_viuva_tregua",
    name: "Viúva da Trégua",
    category: "Iniciais",
    prereq: "Criação • Guerra longa, retirada, cerco ou princípios de Velmara",
    effect: "+10 para manter calma em batalha, proteger companheiros em retirada, negociar cessar-fogo e evitar crueldade desnecessária."
  },
  {
    id: "ft_init_marcado_virada",
    name: "Marcado pela Virada",
    category: "Iniciais",
    prereq: "Criação • Apostas, risco extremo, travessias improváveis ou devoção a Gæfa",
    effect: "1 vez por sessão, após falhar em um teste, repita-o com +10; depois sofre -5 no próximo teste até o fim da cena."
  },
  {
    id: "ft_init_herdeiro_sangue",
    name: "Herdeiro do Sangue",
    category: "Iniciais",
    prereq: "Criação • Linhagem ritual, casa de sangue ou tradição ligada a Sanguis",
    effect: "+10 para reconhecer parentesco, proteger heranças ritualizadas, manter pactos de sangue e lidar com objetos de continuidade familiar."
  },
  {
    id: "ft_init_pacificador_ferro",
    name: "Pacificador de Ferro",
    category: "Iniciais",
    prereq: "Criação • Doutrina, guarda ou ordem ligada a Frieden",
    effect: "+10 para encerrar conflitos, sustentar tréguas, impor silêncio, separar violentos e agir com autoridade em tensões iminentes."
  },
  {
    id: "ft_init_sussurro_runa",
    name: "Sussurro da Runa",
    category: "Iniciais",
    prereq: "Criação • Pactos, promessas perigosas, segredos ou devoção a Satã",
    effect: "+10 para perceber fraquezas morais, negociar vantagens ocultas, esconder segundas intenções e resistir a manipulações."
  },
  {
    id: "ft_init_chama_economica",
    name: "Chama Econômica",
    category: "Iniciais",
    prereq: "Criação • Feito Inicial de Herdeiro ou Meio Encarnado, Estilo Elemental de Fogo",
    effect: "Reduz o consumo de EE de ataques elementais de fogo de alvo único em 1 (mínimo 1 EE)."
  },
  {
    id: "ft_init_despertar_inato",
    name: "Despertar Inato",
    category: "Iniciais",
    prereq: "Criação • Poder elemental desperto antes da campanha",
    effect: "Desperta Magia Inata, libera a reserva de Energia Elemental (EE) e concede 1 Estilo Elemental à escolha."
  },
  {
    id: "ft_init_servo_pactos",
    name: "Servo dos Pactos",
    category: "Iniciais",
    prereq: "Criação • Firmou ao menos 1 pacto relevante com entidade antes da campanha",
    effect: "Acesso básico aos Rituais de Pacto. Limite de pactos ativos igual à metade da afinidade com um patrono/entidade."
  },
  {
    id: "ft_init_xama_iniciado",
    name: "Xamã Iniciado",
    category: "Iniciais",
    prereq: "Criação • Participou de ritual de tomada de poder natural",
    effect: "Acesso básico aos Rituais de Usurpação Natural; conhece 2 rituais de Usurpação Natural adequados à sua Afinidade."
  },
  {
    id: "ft_init_iniciado_fragmentos",
    name: "Iniciado em Fragmentos e Correntes",
    category: "Iniciais",
    prereq: "Criação • Marcado por fragmentos de entidades ou correntes metafísicas",
    effect: "Acesso básico a Usurpação: Fragmento e Corrente. Conhece 1 ritual de Fragmento e 1 de Corrente (ou 2 de um tipo) e pode iniciar com ambos ativos."
  },
  {
    id: "ft_init_heranca_encantada",
    name: "Herança Encantada",
    category: "Iniciais",
    prereq: "Criação • Item mágico herdado ligado à família ou passado",
    effect: "Começa com um item mágico de poder baixo com uma melhoria mágica simples ou propriedade menor definida com o mestre."
  },
  {
    id: "ft_init_armamento_oficio",
    name: "Armamento de Ofício",
    category: "Iniciais",
    prereq: "Criação • Treinado por armeiro, mestre de guerra ou oficina",
    effect: "Começa com uma arma ou armadura de qualidade Ótima com uma melhoria estrutural (dobra a duração se for Mestre de Ofícios)."
  },
  {
    id: "ft_init_arma_exotica",
    name: "Arma Exótica",
    category: "Iniciais",
    prereq: "Criação • Recebeu, conquistou ou criou arma de material raro",
    effect: "Você começa com uma arma Ótima feita de um material exótico compatível."
  },
  {
    id: "ft_init_campones",
    name: "Camponês (Riqueza Inicial)",
    category: "Iniciais",
    prereq: "Criação • Origem de lavoura, aldeia pobre ou subsistência",
    effect: "Começa com 1d6 + 2 PO e +5 em uma perícia que utilize FOR ou DES. Sem benefícios de educação formal ou acesso social."
  },
  {
    id: "ft_init_cidadao",
    name: "Cidadão (Riqueza Inicial)",
    category: "Iniciais",
    prereq: "Criação • Origem urbana comum, vila ativa ou pequena guilda",
    effect: "Começa com 2d6 + 6 PO e +5 em um Ofício, +5 em perícia social comum ou um contato menor na cidade natal."
  },
  {
    id: "ft_init_nobre",
    name: "Nobre (Riqueza Inicial)",
    category: "Iniciais",
    prereq: "Criação • Linhagem nobre, casa rica ou ordem aristocrática",
    effect: "Começa com 4d6 + 20 PO e +5 para obter audiência, respeito ou crédito onde seu nome tenha peso. Sofre -5 em trabalho braçal ou miséria extrema."
  },

  // =========================================================
  // FEITOS DE ARQUÉTIPO (ESCOLHA INICIAL POR ARQUÉTIPO)
  // =========================================================
  {
    id: "ft_arq_ossos_guerra",
    name: "Ossos de Guerra (Bárbaro)",
    category: "Arquétipo",
    prereq: "Arquétipo Bárbaro (Inicial)",
    effect: "O primeiro dano físico que você sofrer em cada rodada é reduzido em 2, desde que não esteja usando armadura pesada."
  },
  {
    id: "ft_arq_filho_furia",
    name: "Filho da Fúria (Bárbaro)",
    category: "Arquétipo",
    prereq: "Arquétipo Bárbaro (Inicial)",
    effect: "1 vez por combate, ao sofrer dano de um inimigo próximo, recebe +15 no próximo ataque corpo a corpo contra ele até o fim do seu próximo turno."
  },
  {
    id: "ft_arq_carne_sobrevivente",
    name: "Carne de Sobrevivente (Bárbaro)",
    category: "Arquétipo",
    prereq: "Arquétipo Bárbaro (Inicial)",
    effect: "Recebe +5 de Vida máxima e +5 em testes para resistir a dor, exaustão, frio, calor ou fome."
  },
  {
    id: "ft_arq_furia_cicatriz",
    name: "Fúria de Cicatriz (Bárbaro)",
    category: "Arquétipo",
    prereq: "Arquétipo Bárbaro (Inicial)",
    effect: "1 vez por combate, ao ficar com metade da Vida ou menos, recebe +15 em ataques corpo a corpo e Atletismo até o fim da cena, mas sofre -15 em Defesa."
  },
  {
    id: "ft_arq_olhos_ermo",
    name: "Olhos do Ermo (Batedor)",
    category: "Arquétipo",
    prereq: "Arquétipo Batedor (Inicial)",
    effect: "Você recebe +10 em testes para perceber rastros, emboscadas, trilhas, passagens discretas ou movimento suspeito."
  },
  {
    id: "ft_arq_passo_leve",
    name: "Passo Leve (Batedor)",
    category: "Arquétipo",
    prereq: "Arquétipo Batedor (Inicial)",
    effect: "Você recebe +10 em testes de Furtividade, escalada, travessia difícil e deslocamento cauteloso."
  },
  {
    id: "ft_arq_mao_caca",
    name: "Mão de Caça (Batedor)",
    category: "Arquétipo",
    prereq: "Arquétipo Batedor (Inicial)",
    effect: "Recebe +10 em testes de ataque à distância contra alvos sem cobertura total que não tenham te visto e não estejam em combate."
  },
  {
    id: "ft_arq_emboscador_nato",
    name: "Emboscador Nato (Batedor)",
    category: "Arquétipo",
    prereq: "Arquétipo Batedor (Inicial)",
    effect: "Contra inimigos que ainda não agiram no combate, você recebe +5 de dano no primeiro ataque que fizer contra eles."
  },
  {
    id: "ft_arq_treino_marcial",
    name: "Treino Marcial (Guerreiro)",
    category: "Arquétipo",
    prereq: "Arquétipo Guerreiro (Inicial)",
    effect: "Escolha 1 grupo de armas (lâminas, lanças, martelos, machados, escudo ou duas armas). 1 vez por cena, pode repetir um teste falho ligado a esse grupo."
  },
  {
    id: "ft_arq_mestre_guarda",
    name: "Mestre da Guarda (Guerreiro)",
    category: "Arquétipo",
    prereq: "Arquétipo Guerreiro (Inicial)",
    effect: "Enquanto estiver com escudo ou arma de 1 mão em postura defensiva, um aliado adjacente recebe +5 em Defesa contra o primeiro ataque corpo a corpo da rodada."
  },
  {
    id: "ft_arq_abertura_ferro",
    name: "Abertura de Ferro (Guerreiro)",
    category: "Arquétipo",
    prereq: "Arquétipo Guerreiro (Inicial)",
    effect: "1 vez por rodada, quando acertar um inimigo em corpo a corpo, pode impor -5 na Defesa dele até o fim da rodada."
  },
  {
    id: "ft_arq_contra_avanco",
    name: "Contra-Avanço (Guerreiro)",
    category: "Arquétipo",
    prereq: "Arquétipo Guerreiro (Inicial)",
    effect: "1 vez por rodada, quando um inimigo entrar no seu alcance corpo a corpo, recebe +5 no primeiro ataque contra ele até o fim do turno."
  },
  {
    id: "ft_arq_heranca_brutal",
    name: "Herança Brutal (Herdeiro)",
    category: "Arquétipo",
    prereq: "Arquétipo Herdeiro (Inicial)",
    effect: "Reduz o consumo de EE de ataques elementais em -1 até 3m de distância, mas aumenta o gasto de EE de todos os demais ataques em +3."
  },
  {
    id: "ft_arq_heranca_precisa",
    name: "Herança Precisa (Herdeiro)",
    category: "Arquétipo",
    prereq: "Arquétipo Herdeiro (Inicial)",
    effect: "Recebe +10 em testes de ataque elemental de alvo único e reduz o custo em 1 EE ao atingir apenas um alvo."
  },
  {
    id: "ft_arq_servo_pacto",
    name: "Servo do Pacto (Ocultista)",
    category: "Arquétipo",
    prereq: "Arquétipo Ocultista (Inicial)",
    effect: "Escolha um tipo de criatura ligada ao Outro Lado; sua afinidade com ela conta como 2 níveis acima do normal para rituais de pacto."
  },
  {
    id: "ft_arq_mestre_xama",
    name: "Mestre Xamã (Ocultista)",
    category: "Arquétipo",
    prereq: "Arquétipo Ocultista (Inicial)",
    effect: "Escolha 2 rituais de Usurpação Natural; para você, eles contam como tendo +1 nível de afinidade."
  },
  {
    id: "ft_arq_senhor_correntes",
    name: "Senhor das Correntes (Ocultista)",
    category: "Arquétipo",
    prereq: "Arquétipo Ocultista (Inicial)",
    effect: "Um número de rituais de Usurpação Fragmento/Corrente igual à metade da sua afinidade conta como tendo +2 níveis de afinidade."
  },
  {
    id: "ft_arq_apotecario",
    name: "Apotecário (Mestre de Ofícios)",
    category: "Arquétipo",
    prereq: "Arquétipo Mestre de Ofícios (Inicial)",
    effect: "1 vez por dia, após uma cena em ambiente apropriado, passe 2h para coletar materiais equivalentes a 5 PO para criar itens de suporte."
  },
  {
    id: "ft_arq_ferreiro",
    name: "Ferreiro (Mestre de Ofícios)",
    category: "Arquétipo",
    prereq: "Arquétipo Mestre de Ofícios (Inicial)",
    effect: "Quando uma criatura usando armadura ou escudo criado/reparado por você cairia a 0 PV, ela fica com 1 PV (o equipamento perde o efeito até ser melhorado)."
  },
  {
    id: "ft_arq_artesao",
    name: "Artesão (Mestre de Ofícios)",
    category: "Arquétipo",
    prereq: "Arquétipo Mestre de Ofícios (Inicial)",
    effect: "Durante uma pausa de 10 minutos, repara dano leve em equipamento de aventura ou combate sem pagar custo de Reparo Simples."
  },
  {
    id: "ft_arq_engenhoqueiro",
    name: "Engenhoqueiro (Mestre de Ofícios)",
    category: "Arquétipo",
    prereq: "Arquétipo Mestre de Ofícios (Inicial)",
    effect: "Recebe vantagem em testes para desarmar armadilhas mundanas, abrir mecanismos, desmontar armas de disparo ou sabotar objetos mecânicos."
  },
  {
    id: "ft_arq_runista",
    name: "Runista (Mestre de Ofícios)",
    category: "Arquétipo",
    prereq: "Arquétipo Mestre de Ofícios (Inicial)",
    effect: "Após examinar por 1 minuto runa, sigilo, item mágico ou círculo, faz teste de Arcano com vantagem para descobrir função, ativação e recarga."
  },

  // =========================================================
  // FEITOS DE COMBATENTE
  // =========================================================
  {
    id: "ft_cmb_quebra_guarda",
    name: "Quebra-Guarda",
    category: "Combatente",
    prereq: "1 Marco de Combatente",
    effect: "Quando acertar um golpe corpo a corpo, o alvo sofre -5 na Defesa Total para o próximo ataque contra ele antes do início do seu próximo turno."
  },
  {
    id: "ft_cmb_ombro_ferro",
    name: "Ombro de Ferro",
    category: "Combatente",
    prereq: "1 Marco de Combatente",
    effect: "Recebe +10 em testes para manter posição, segurar passagem estreita, resistir a empurrões ou romper bloqueios físicos."
  },
  {
    id: "ft_cmb_inercia_batalha",
    name: "Inércia de Batalha",
    category: "Combatente",
    prereq: "1 Marco de Combatente",
    effect: "Se derrubar um alvo ou reduzi-lo a 0 PV em corpo a corpo, pode avançar 1,5m imediatamente sem provocar ataque de oportunidade."
  },
  {
    id: "ft_cmb_duelista_atento",
    name: "Duelista Atento",
    category: "Combatente",
    prereq: "1 Marco de Combatente",
    effect: "1 vez por cena, quando estiver com espada, sabre, florete ou lâmina semelhante em 1 mão, recebe +5 em Defesa contra um inimigo próximo."
  },
  {
    id: "ft_cmb_guarda_longa",
    name: "Guarda Longa",
    category: "Combatente",
    prereq: "1 Marco de Combatente",
    effect: "Com lanças, alabardas, glaives ou armas de haste, recebe +10 em testes para ataque de oportunidade e ação preparada."
  },
  {
    id: "ft_cmb_redeas_firmes",
    name: "Rédeas Firmes",
    category: "Combatente",
    prereq: "1 Marco de Combatente ou 1 Marco de Batedor",
    effect: "Recebe +10 em testes de Liderança ou Natureza para controlar montaria, evitar pânico, cruzar terreno difícil ou manobrar em sela."
  },
  {
    id: "ft_cmb_braco_cerco",
    name: "Braço de Cerco",
    category: "Combatente",
    prereq: "1 Marco de Combatente",
    effect: "Com martelos, maças pesadas ou armas de impacto, recebe +10 em testes para quebrar objetos, portas, escudos e cobertura frágil."
  },
  {
    id: "ft_cmb_escudo_vivo",
    name: "Escudo Vivo",
    category: "Combatente",
    prereq: "1 Marco de Combatente",
    effect: "Ao usar escudos, recebe +1 Defesa passiva adicional ou +5 no teste de Reação de Escudo (escolhido ao usar)."
  },
  {
    id: "ft_cmb_avanco_brutal",
    name: "Avanço Brutal",
    category: "Combatente",
    prereq: "2 Marcos de Combatente",
    effect: "Ao se mover ao menos 3m em linha reta antes de atacar corpo a corpo, recebe +5 no Acerto ou +2 no dano."
  },
  {
    id: "ft_cmb_postura_defensiva",
    name: "Postura Defensiva",
    category: "Combatente",
    prereq: "2 Marcos de Combatente",
    effect: "Pode abdicar de 1 ataque no turno para receber +5 na Defesa Total até o início do próximo turno."
  },
  {
    id: "ft_cmb_desarme_tatico",
    name: "Desarme Tático",
    category: "Combatente",
    prereq: "2 Marcos de Combatente",
    effect: "Em acerto corpo a corpo (ou manobra), pode abrir o escudo do alvo (anula bônus/reação contra próximo ataque) ou desviar a arma (-10 no próximo ataque). Aplica bônus de Gancho."
  },
  {
    id: "ft_cmb_carga_lanceiro",
    name: "Carga de Lanceiro",
    category: "Combatente",
    prereq: "2 Marcos de Combatente, Avanço Brutal",
    effect: "Quando a montaria se mover ao menos 6m em linha reta antes do seu ataque corpo a corpo na rodada, recebe +5 no Acerto e +1d6 de dano no 1º ataque."
  },
  {
    id: "ft_cmb_passagem_guerra",
    name: "Passagem de Guerra",
    category: "Combatente",
    prereq: "2 Marcos de Combatente",
    effect: "1 vez por turno, após realizar um ataque corpo a corpo montado contra um inimigo, role 1d10: ele sofre o resultado como penalidade na armadura até o fim da cena contra seus ataques."
  },
  {
    id: "ft_cmb_golpe_preciso",
    name: "Golpe Preciso",
    category: "Combatente",
    prereq: "2 Marcos de Combatente",
    effect: "1 vez por turno, ao declarar ataque preciso, reduz o limiar de Sucesso Ótimo em 5 pontos ou ignora penalidade leve de cobertura."
  },
  {
    id: "ft_cmb_ataque_temerario",
    name: "Ataque Temerário",
    category: "Combatente",
    prereq: "2 Marcos de Combatente",
    effect: "No início do turno, pode declarar Ataque Imprudente: ganha +10 no Acerto corpo a corpo no turno, mas ataques corpo a corpo contra você recebem +10 até seu próximo turno."
  },
  {
    id: "ft_cmb_pancada_escudo",
    name: "Pancada de Escudo",
    category: "Combatente",
    prereq: "3 Marcos de Combatente, Escudo Vivo",
    effect: "1 vez por turno, após bloquear um ataque corpo a corpo de um inimigo do seu porte ou menor, pode empurrá-lo 1,5m."
  },
  {
    id: "ft_cmb_passo_selvagem",
    name: "Passo Selvagem",
    category: "Combatente",
    prereq: "3 Marcos de Combatente, Avanço Brutal ou Fúria de Batalha",
    effect: "Enquanto não estiver usando armadura pesada, seu Movimento aumenta em +1,5m."
  },
  {
    id: "ft_cmb_muralha_humana",
    name: "Muralha Humana",
    category: "Combatente",
    prereq: "3 Marcos de Combatente, Postura Defensiva",
    effect: "Com escudo, aliados adjacentes recebem +5 em Defesa corpo a corpo. 1 vez por rodada, pode usar Reação para interceptar um ataque contra aliado adjacente."
  },
  {
    id: "ft_cmb_impacto_armadura",
    name: "Impacto de Armadura",
    category: "Combatente",
    prereq: "3 Marcos de Combatente, Braço de Cerco",
    effect: "1 vez por cena, ao acertar um alvo com Defesa Total 20+, ignora metade da RD ou reduz a Defesa da armadura dele em 2 na cena."
  },
  {
    id: "ft_cmb_furia_controlada",
    name: "Fúria Controlada",
    category: "Combatente",
    prereq: "3 Marcos de Combatente, Golpe Preciso",
    effect: "1 vez por cena, ao ficar com menos da metade da Vida, recebe +10 em ataques corpo a corpo e Atletismo por 1 minuto, mas sofre -10 em testes sociais."
  },
  {
    id: "ft_cmb_fatiador",
    name: "Fatiador",
    category: "Combatente",
    prereq: "4 Marcos de Combatente",
    effect: "Ao acertar dois ataques consecutivos com a mesma arma Leve no seu turno, realiza imediatamente um 3º ataque sem gastar ação (com os modificadores do 2º)."
  },
  {
    id: "ft_cmb_atropelar",
    name: "Atropelar",
    category: "Combatente",
    prereq: "4 Marcos de Combatente, Carga de Lanceiro",
    effect: "Ao usar Disparada com montaria, pode atravessar o espaço de criaturas de porte menor (ou igual com Atletismo), causando dano natural da montaria."
  },
  {
    id: "ft_cmb_furia_batalha",
    name: "Fúria de Batalha",
    category: "Combatente",
    prereq: "4 Marcos de Combatente, Filho da Fúria, Fúria de Cicatriz ou Fúria Controlada",
    effect: "1 vez por cena (Ação Rápida), entra em fúria: +5 Acerto corpo a corpo, +2 dano fixo, reduz dano físico sofrido em 2, mas sofre -10 em testes sociais/calmos."
  },
  {
    id: "ft_cmb_bote_instintivo",
    name: "Bote Instintivo",
    category: "Combatente",
    prereq: "4 Marcos de Combatente, Fúria de Batalha, Avanço Brutal",
    effect: "Quando ativar Fúria de Batalha, pode mover-se imediatamente até metade do seu Movimento sem descontar do deslocamento total."
  },
  {
    id: "ft_cmb_critico_brutal_1",
    name: "Crítico Brutal I",
    category: "Combatente",
    prereq: "4 Marcos de Combatente, Fúria de Batalha",
    effect: "1 vez por rodada, ao obter Sucesso Ótimo em ataque corpo a corpo, role 1 dado adicional da arma e some ao dano final."
  },
  {
    id: "ft_cmb_espirito_combate",
    name: "Espírito de Combate",
    category: "Combatente",
    prereq: "4 Marcos de Combatente, Duelista Atento ou Treino Marcial",
    effect: "1 vez por cena (Ação Rápida), recebe +10 no Acerto com arma até o fim do turno e ganha 5 de Vida temporária até o próximo turno."
  },
  {
    id: "ft_cmb_furia_sem_juizo",
    name: "Fúria Sem Juízo",
    category: "Combatente",
    prereq: "4 Marcos de Combatente, Fúria de Batalha ou Frenesi Selvagem",
    effect: "Sob Fúria de Batalha, recebe +20 para resistir a medo, encanto, intimidação sobrenatural ou controle mental simples (e suprime efeitos ativos)."
  },
  {
    id: "ft_cmb_investida_sangue",
    name: "Investida de Sangue",
    category: "Combatente",
    prereq: "4 Marcos de Combatente, Fúria de Batalha, Avanço Brutal",
    effect: "Sob Fúria de Batalha, pode usar Ação Rápida para mover-se até seu Movimento máximo sem descontar do deslocamento."
  },
  {
    id: "ft_cmb_veterano_linha",
    name: "Veterano da Linha de Frente",
    category: "Combatente",
    prereq: "5 Marcos de Combatente",
    effect: "Sua Vida máxima aumenta em +5. Sempre que recuperar Vida em descanso curto ou longo, recupere 50% a mais (arredondado para cima)."
  },
  {
    id: "ft_cmb_montaria_instintiva",
    name: "Montaria Instintiva",
    category: "Combatente",
    prereq: "5 Marcos de Combatente ou 5 Marcos de Batedor, Rédeas Firmes",
    effect: "1 vez por rodada, ao gastar Ação Rápida para Comandar Montaria, pode escolher duas opções da lista simultaneamente."
  },
  {
    id: "ft_cmb_muralha_aco",
    name: "Muralha de Aço",
    category: "Combatente",
    prereq: "7 Marcos de Combatente, Ponto de Passagem, Dominador de Linha",
    effect: "Em corredores, portas e passagens estreitas, você bloqueia completamente a passagem física de inimigos (salvo habilidades que ignorem bloqueio)."
  },
  {
    id: "ft_cmb_mestre_lamina",
    name: "Mestre da Lâmina",
    category: "Combatente",
    prereq: "7 Marcos de Combatente, Corte de Abertura, Golpe Preciso",
    effect: "1 vez por turno, após aparar, esquivar ou defender-se de um ataque corpo a corpo, pode realizar um contra-ataque imediato com +10."
  },
  {
    id: "ft_cmb_sobrevivente_implacavel",
    name: "Sobrevivente Implacável",
    category: "Combatente",
    prereq: "7 Marcos de Combatente, Fôlego de Guerra, Veterano da Linha de Frente",
    effect: "1 vez por cena, no início do seu turno, se estiver consciente com metade da Vida ou menos, recebe 5 de Vida temporária até o fim da cena."
  },
  {
    id: "ft_cmb_golpe_rapido",
    name: "Golpe Rápido",
    category: "Combatente",
    prereq: "7 Marcos de Combatente, Espírito de Combate, Duelista Atento",
    effect: "1 vez por turno, ao ativar Espírito de Combate, pode reduzir o bônus de +10 para 0 para realizar 2 ataques adicionais com arma no mesmo turno."
  },
  {
    id: "ft_cmb_frenesi_selvagem",
    name: "Frenesi Selvagem",
    category: "Combatente",
    prereq: "7 Marcos de Combatente, Fúria de Batalha, Ataque Temerário",
    effect: "Sob Fúria de Batalha, faz 1 ataque corpo a corpo adicional como Ação Rápida por rodada. Ao fim da cena, sofre -10 em Atletismo, Vigor, Furtividade e Sociais até descanso longo."
  },
  {
    id: "ft_cmb_bastiao_ambulante",
    name: "Bastião Ambulante",
    category: "Combatente",
    prereq: "7 Marcos de Combatente, Pancada de Escudo, Postura Defensiva",
    effect: "Portando escudo, aliados adjacentes recebem +5 em Defesa contra ataques frontais enquanto você mantiver posição sem se mover."
  },
  {
    id: "ft_cmb_mestre_abate",
    name: "Mestre do Abate",
    category: "Combatente",
    prereq: "7 Marcos de Combatente, Fúria Controlada, Veterano da Linha de Frente",
    effect: "3 vezes por cena, ao matar ou nocautear um inimigo em corpo a corpo, realiza um ataque imediato contra outro alvo (ou recebe +10 na Defesa até o próximo turno)."
  },
  {
    id: "ft_cmb_cavaleiro_imparavel",
    name: "Cavaleiro Imparável",
    category: "Combatente",
    prereq: "7 Marcos de Combatente, Atropelar, Montaria Instintiva",
    effect: "1 vez por cena, na Disparada montada em linha reta, ignora terreno difícil e seu 1º ataque corpo a corpo causa +2d6 de dano e conta como Sucesso Ótimo."
  },
  {
    id: "ft_cmb_impulso_guerra",
    name: "Impulso de Guerra",
    category: "Combatente",
    prereq: "8 Marcos de Combatente, Fôlego de Guerra, Golpe Preciso",
    effect: "1 vez por cena, no seu turno, realiza 1 ação adicional limitada (1 ataque extra ou deslocamento completo)."
  },
  {
    id: "ft_cmb_indestrutivel",
    name: "Indestrutível",
    category: "Combatente",
    prereq: "8 Marcos de Combatente, Treinado na Dor",
    effect: "1 vez por sessão, quando seria reduzido a 0 Vida ou incapacitado por dano físico, permaneça com 1 Vida."
  },

  // =========================================================
  // FEITOS DE BATEDOR
  // =========================================================
  {
    id: "ft_bat_olhos_cacador",
    name: "Olhos de Caçador",
    category: "Batedor",
    prereq: "1 Marco de Batedor",
    effect: "Você recebe +10 em testes para perceber rastros, emboscadas, criaturas escondidas e armadilhas."
  },
  {
    id: "ft_bat_passos_silenciosos",
    name: "Passos Silenciosos",
    category: "Batedor",
    prereq: "1 Marco de Batedor",
    effect: "Você recebe +10 em testes de Furtividade em sombras, ruínas, matas ou ambientes semelhantes."
  },
  {
    id: "ft_bat_mao_veloz",
    name: "Mão Veloz",
    category: "Batedor",
    prereq: "1 Marco de Batedor",
    effect: "Com adagas, facas, punhais e lâminas curtas, recebe +10 em testes para sacar, esconder ou trocar rapidamente de arma."
  },
  {
    id: "ft_bat_rastro_limpo",
    name: "Rastro Limpo",
    category: "Batedor",
    prereq: "1 Marco de Batedor",
    effect: "Recebe +10 em testes para ocultar rastros, despistar perseguidores e cruzar terreno difícil sem deixar sinais claros."
  },
  {
    id: "ft_bat_mao_arqueiro",
    name: "Mão de Arqueiro",
    category: "Batedor",
    prereq: "1 Marco de Batedor",
    effect: "Recebe +5 em ataques à distância com arcos e bestas contra alvos em movimento ou a longa distância."
  },
  {
    id: "ft_bat_passo_sombra",
    name: "Passo nas Sombras",
    category: "Batedor",
    prereq: "2 Marcos de Batedor",
    effect: "Pode mover-se até metade do deslocamento furtivamente sem sofrer penalidade no teste de Furtividade."
  },
  {
    id: "ft_bat_disparo_preciso",
    name: "Disparo em Ponto Vital",
    category: "Batedor",
    prereq: "2 Marcos de Batedor, Mão de Arqueiro",
    effect: "Se não se mover no turno, recebe +5 no ataque à distância e +2 de dano no disparo."
  },
  {
    id: "ft_bat_escaramucador",
    name: "Escaramuçador Ágil",
    category: "Batedor",
    prereq: "3 Marcos de Batedor",
    effect: "Após acertar um ataque corpo a corpo com arma Leve ou à distância curta, pode recuar 1,5m sem provocar ataque de oportunidade."
  },
  {
    id: "ft_bat_emboscada_letal",
    name: "Golpe de Emboscada",
    category: "Batedor",
    prereq: "4 Marcos de Batedor, Passos Silenciosos",
    effect: "Ao atacar um alvo que não tenha percebido sua presença, causa +1d6 de dano adicional."
  },
  {
    id: "ft_bat_predador_fantasma",
    name: "Predador Fantasma",
    category: "Batedor",
    prereq: "7 Marcos de Batedor, Passo nas Sombras, Emboscada Letal",
    effect: "1 vez por cena, após eliminar ou atingir um inimigo furtivamente, pode realizar um teste imediato de Furtividade para desaparecer novamente se houver cobertura."
  },

  // =========================================================
  // FEITOS SOCIAIS
  // =========================================================
  {
    id: "ft_soc_presenca_treinada",
    name: "Presença Treinada",
    category: "Social",
    prereq: "1 Marco Social",
    effect: "Ignora penalidades sociais leves causadas por aparência cansada, roupas simples, origem humilde ou falta de etiqueta refinada, desde que fale com confiança."
  },
  {
    id: "ft_soc_tom_certo",
    name: "Tom Certo",
    category: "Social",
    prereq: "1 Marco Social",
    effect: "Recebe +10 em testes para adaptar discurso ao público certo (escolha: nobres, soldados, fiéis, plebeus, criminosos ou estudiosos)."
  },
  {
    id: "ft_soc_codigo_submundo",
    name: "Código de Submundo",
    category: "Social",
    prereq: "1 Marco Social • Passado ligado a crime, contrabando, espionagem ou vida de rua",
    effect: "Sabe ler e deixar sinais clandestinos. Em cidades, portos e distritos pobres, recebe +10 para achar contatos ilegais, avisos ocultos, esconderijos e rotas seguras."
  },
  {
    id: "ft_soc_sorriso_ensaiado",
    name: "Sorriso Ensaiado",
    category: "Social",
    prereq: "1 Marco Social",
    effect: "Recebe +10 em testes para esconder nervosismo, parecer confiável e suavizar a primeira impressão."
  },
  {
    id: "ft_soc_leitor_gente",
    name: "Leitor de Gente",
    category: "Social",
    prereq: "2 Marcos Sociais",
    effect: "Recebe +10 em testes de Intuição / Empatia para perceber mentiras, medos ocultos e intenções reais em diálogos."
  },
  {
    id: "ft_soc_lingua_afiada",
    name: "Língua Afiada",
    category: "Social",
    prereq: "2 Marcos Sociais",
    effect: "1 vez por cena, pode rerrolar um teste de Persuasão ou Enganação falho (aceitando o segundo resultado)."
  },
  {
    id: "ft_soc_negociador_duro",
    name: "Negociador Duro",
    category: "Social",
    prereq: "3 Marcos Sociais, Tom Certo",
    effect: "Em barganhas, ameaças veladas ou acordos tensos, pode forçar a outra parte a aceitar uma pequena concessão adicional em caso de sucesso."
  },
  {
    id: "ft_soc_contato_todo_canto",
    name: "Contato em Todo Canto",
    category: "Social",
    prereq: "3 Marcos Sociais, Língua Afiada",
    effect: "Em vilas, cidades e centros comerciais, sempre consegue encontrar um contato menor plausível à sua escolha, desde que exista um ao alcance."
  },
  {
    id: "ft_soc_voz_marcados",
    name: "Voz dos Marcados",
    category: "Social",
    prereq: "3 Marcos Sociais • Vínculo narrativo com a Ronda, Eixos ou tragédias",
    effect: "Recebe +20 em interações positivas com sobreviventes, necróticos lúcidos, peregrinos, veteranos, refugiados e pessoas marcadas pelo mundo."
  },
  {
    id: "ft_soc_presenca_imponente",
    name: "Presença Imponente",
    category: "Social",
    prereq: "4 Marcos Sociais, Leitor de Gente",
    effect: "1 vez por cena, em um conflito social direto, impõe sua presença e força o alvo a sofrer -15 em um teste social feito contra você."
  },
  {
    id: "ft_soc_senhor_assembleia",
    name: "Senhor da Assembleia",
    category: "Social",
    prereq: "7 Marcos Sociais, Presença Imponente",
    effect: "1 vez por sessão, ao discursar para um grupo (acalmar, incitar ou inspirar), recebe +20 no teste principal e afeta todos que possam ouvi-lo."
  },
  {
    id: "ft_soc_voz_multidoes",
    name: "Voz que Move Multidões",
    category: "Social",
    prereq: "7 Marcos Sociais, Senhor da Assembleia ou Presença Imponente",
    effect: "Quando falar a um grupo numeroso em momento de crise, recebe +15 em testes para organizar fuga, conter pânico ou incitar reação coletiva."
  },
  {
    id: "ft_soc_nome_pesa",
    name: "Nome que Pesa",
    category: "Social",
    prereq: "8 Marcos Sociais, Contato em Todo Canto",
    effect: "Sua reputação chegou longe. Em regiões onde seus feitos sejam conhecidos, portas menores se abrem, favores surgem e intimidações sutis ficam mais fáceis."
  },

  // =========================================================
  // FEITOS GERAIS
  // =========================================================
  {
    id: "ft_ger_sobrevivente_obstinado",
    name: "Sobrevivente Obstinado",
    category: "Geral",
    prereq: "1 Marco Geral",
    effect: "Sua Vida máxima aumenta em +2 permanentemente."
  },
  {
    id: "ft_ger_improvisador",
    name: "Improvisador",
    category: "Geral",
    prereq: "1 Marco Geral",
    effect: "Você reduz penalidades ao usar ferramentas inadequadas, armas improvisadas ou métodos pouco ortodoxos."
  },
  {
    id: "ft_ger_sangue_frio",
    name: "Sangue Frio",
    category: "Geral",
    prereq: "1 Marco Geral",
    effect: "Recebe +10 em testes para agir sob pressão imediata, como armadilhas, ameaças repentinas, explosões, sustos ou decisões em segundos."
  },
  {
    id: "ft_ger_folego_longo",
    name: "Fôlego Longo",
    category: "Geral",
    prereq: "1 Marco Geral",
    effect: "Você recebe +10 em testes para corrida longa, marcha, perseguição e esforço físico prolongado."
  },
  {
    id: "ft_ger_mao_firme",
    name: "Mão Firme",
    category: "Geral",
    prereq: "1 Marco Geral",
    effect: "Você recebe +10 em testes que exijam precisão manual sob pressão, como travar mecanismos, cortar cordas ou estabilizar objeto frágil."
  },
  {
    id: "ft_ger_veterano_ruinas",
    name: "Veterano das Ruínas",
    category: "Geral",
    prereq: "3 Marcos Gerais, 1 Marco de Batedor ou Combatente",
    effect: "Em ruínas, cidades quebradas, túneis e campos de batalha antigos, recebe +10 em testes para navegar, achar cobertura e perceber riscos ambientais."
  },
  {
    id: "ft_ger_recuperacao_rigida",
    name: "Recuperação Rígida",
    category: "Geral",
    prereq: "3 Marcos Gerais, Sobrevivente Obstinado",
    effect: "Sempre que terminar um descanso significativo, reduza uma penalidade física menor, fadiga leve ou efeito semelhante."
  },
  {
    id: "ft_ger_corpo_marcado",
    name: "Corpo Marcado, Alma Dura",
    category: "Geral",
    prereq: "3 Marcos Gerais, Sangue Frio",
    effect: "Recebe +10 em testes para resistir a choque traumático, dor extrema e efeitos de Cicatrizes recentes em cenas de alto risco."
  },
  {
    id: "ft_ger_garantia_oficio",
    name: "Garantia de Ofício",
    category: "Geral",
    prereq: "3 Marcos Gerais, Mestre dos Detalhes",
    effect: "Ao concluir criação, reparo ou melhoria mundana, escolha: o 1º desgaste do item é ignorado ou seu 1º reparo antes de 3 sessões custa 25% menos."
  },
  {
    id: "ft_ger_prolongamento_melhoria",
    name: "Prolongamento de Melhoria",
    category: "Geral",
    prereq: "4 Marcos Gerais, ter uma melhoria aplicável a um item",
    effect: "Aumenta a durabilidade ou duração efetiva de melhorias temporárias e estruturais aplicadas em seus equipamentos."
  },
  {
    id: "ft_ger_cicatriz_combate",
    name: "Cicatriz de Combate",
    category: "Geral",
    prereq: "4 Marcos Gerais, Reparo de Campanha, uso de item em 3+ combates",
    effect: "Escolha uma arma, armadura ou escudo usado em pelo menos 3 combates. Uma cena por descanso longo, enquanto equipado, reduza o dano sofrido por um golpe."
  },
  {
    id: "ft_ger_nome_lamina",
    name: "Nome na Lâmina",
    category: "Geral",
    prereq: "5 Marcos Gerais, Herança Bem-Cuidada, Garantia de Ofício",
    effect: "Registre seu nome ou marca em sua Herança Bem-Cuidada; enquanto em boas condições, aliados que reconheçam a história recebem +10 em testes sociais de procedência/reputação."
  },
  {
    id: "ft_ger_dificil_apagar",
    name: "Difícil de Apagar",
    category: "Geral",
    prereq: "7 Marcos Gerais, Recuperação Rígida, Corpo Marcado, Alma Dura",
    effect: "1 vez por sessão, pode continuar funcional mesmo sob uma condição que normalmente o tiraria temporariamente de cena, até o fim da rodada."
  },

  // =========================================================
  // FEITOS SAGRADOS
  // =========================================================
  {
    id: "ft_sag_disciplina_zelo",
    name: "Disciplina do Zelo",
    category: "Sagrado",
    prereq: "1 Marco Sagrado",
    effect: "Enquanto agir conforme um voto, dever ou dogma importante, recebe +10 em testes para resistir ao medo, intimidação e recuos forçados por desespero."
  },
  {
    id: "ft_sag_portador_simbolo",
    name: "Portador do Símbolo",
    category: "Sagrado",
    prereq: "1 Marco Sagrado",
    effect: "Portando visivelmente um símbolo sagrado ou relíquia reconhecida, recebe +10 em interações com fiéis aliados e +5 em intimidação contra inimigos da sua fé."
  },
  {
    id: "ft_sag_penitente",
    name: "Penitente",
    category: "Sagrado",
    prereq: "1 Marco Sagrado",
    effect: "Recebe +10 em testes para suportar dor, cansaço, marcha forçada ou privações quando parte de um dever sagrado claro."
  },
  {
    id: "ft_sag_iniciado_milagres",
    name: "Iniciado dos Milagres",
    category: "Sagrado",
    prereq: "2 Marcos Sagrados",
    effect: "Você passa a poder aprender e usar milagres. Escolha uma divindade e domínio principal."
  },
  {
    id: "ft_sag_sacrificio_veredito",
    name: "Sacrifício do Veredito",
    category: "Sagrado",
    prereq: "2 Marcos Sagrados, Iniciado dos Milagres",
    effect: "No início do dia, pode suprimir 1 milagre até o próximo descanso para causar +5 de dano adicional em 2 ataques corpo a corpo no dia."
  },
  {
    id: "ft_sag_prece_marcha",
    name: "Prece em Marcha",
    category: "Sagrado",
    prereq: "2 Marcos Sagrados, Iniciado dos Milagres",
    effect: "Permite manter deslocamento parcial ou postura defensiva ao canalizar milagres que normalmente exigiriam imobilidade total."
  },
  {
    id: "ft_sag_reserva_graca",
    name: "Reserva de Graça",
    category: "Sagrado",
    prereq: "3 Marcos Sagrados, Iniciado dos Milagres",
    effect: "Você recebe 1 milagre adicional, escolhido do seu domínio principal."
  },
  {
    id: "ft_sag_dogma_singular",
    name: "Dogma Singular",
    category: "Sagrado",
    prereq: "3 Marcos Sagrados, Iniciado dos Milagres",
    effect: "Recebe 1 milagre adicional do seu domínio escolhido, mas fica impedido de aprender ou usar milagres de outros domínios."
  },
  {
    id: "ft_sag_julgador_profanos",
    name: "Julgador dos Profanos",
    category: "Sagrado",
    prereq: "3 Marcos Sagrados, Disciplina do Zelo",
    effect: "1 vez por cena, ao confrontar criatura profana, herege ou corrompida, recebe +10 em testes de combate ou sociais contra ela até o fim da rodada."
  },
  {
    id: "ft_sag_pastor_aflitos",
    name: "Pastor dos Aflitos",
    category: "Sagrado",
    prereq: "3 Marcos Sagrados, Voz de Sermão",
    effect: "Durante descansos, ritos funerários ou vigílias, aliados recuperam a compostura, recebem +5 contra medo/desespero e +5 PV temporários por 5 horas."
  },
  {
    id: "ft_sag_reliquia_consagrada",
    name: "Relíquia Consagrada",
    category: "Sagrado",
    prereq: "3 Marcos Sagrados, Portador do Símbolo",
    effect: "Com 1h de rito, armazena 1 milagre conhecido (até nível 5) em um símbolo, arma ou armadura; você ou aliado fiel pode ativá-lo 1x por descanso longo (máx. 1 item)."
  },
  {
    id: "ft_sag_ecumenismo_prudente",
    name: "Ecumenismo Prudente",
    category: "Sagrado",
    prereq: "4 Marcos Sagrados, Iniciado dos Milagres",
    effect: "Permite aprender milagres de um domínio secundário compatível com os princípios da sua divindade (custando 2 espaços de milagre cada)."
  },
  {
    id: "ft_sag_fe_inabalavel",
    name: "Fé Inabalável",
    category: "Sagrado",
    prereq: "4 Marcos Sagrados, Portador do Símbolo",
    effect: "1 vez por cena, quando um aliado próximo falhar contra medo, pânico, culpa ou desespero, permite nova tentativa com +10."
  },
  {
    id: "ft_sag_receptaculo_divindade",
    name: "Receptáculo da Divindade",
    category: "Sagrado",
    prereq: "4 Marcos Sagrados, servir a uma divindade",
    effect: "Se sua Graça Divina tiver uso limitado (1x/combate ou dia), ganha +1 uso por dia; se for passiva, recebe +5 em testes ligados aos votos da divindade."
  },
  {
    id: "ft_sag_sinal_segundo_altar",
    name: "Sinal do Segundo Altar",
    category: "Sagrado",
    prereq: "6 Marcos Sagrados, Ecumenismo Prudente",
    effect: "Os dois primeiros milagres aprendidos de um mesmo domínio secundário contam como 1 milagre cada, em vez de 2."
  },
  {
    id: "ft_sag_manto_autoridade",
    name: "Manto da Autoridade",
    category: "Sagrado",
    prereq: "7 Marcos Sagrados, Fé Inabalável",
    effect: "Fiéis aliados próximos recebem +5 em testes de combate ou sociais, enquanto inimigos declarados da sua fé sofrem -5."
  },
  {
    id: "ft_sag_sincretismo_vigiado",
    name: "Sincretismo Vigiado",
    category: "Sagrado",
    prereq: "7 Marcos Sagrados, Sinal do Segundo Altar",
    effect: "Escolha 1 domínio secundário; todos os milagres dele passam a contar como 1 milagre normalmente para você."
  },
  {
    id: "ft_sag_santo_guerra",
    name: "Santo de Guerra",
    category: "Sagrado",
    prereq: "8 Marcos Sagrados, Julgador dos Profanos, Penitente",
    effect: "1 vez por cena, ao avançar contra ameaça ligada à blasfêmia, Ronda ou profanação, você e aliados que o sigam recebem +10 no 1º teste."
  },
  {
    id: "ft_sag_teologia_exclusao",
    name: "Teologia da Exclusão",
    category: "Sagrado",
    prereq: "8 Marcos Sagrados, Dogma Singular",
    effect: "Para determinar o maior nível de milagre do domínio de Dogma Singular, trate sua Graça como 5 pontos maior (continua sem outros domínios)."
  },
  {
    id: "ft_sag_arquidoutrina_um",
    name: "Arquidoutrina do Um",
    category: "Sagrado",
    prereq: "8 Marcos Sagrados, Teologia da Exclusão",
    effect: "Trate sua Graça como 10 pontos maior (em vez de 5) para o domínio de Dogma Singular e receba +1 milagre adicional desse domínio."
  },
  {
    id: "ft_sag_tesouro_graca",
    name: "Tesouro de Graça",
    category: "Sagrado",
    prereq: "8 Marcos Sagrados, Liturgia Ampliada",
    effect: "Você recebe 2 milagres adicionais, ambos escolhidos do mesmo domínio ao qual tenha acesso."
  },

  // =========================================================
  // FEITOS ENCARNADOS & MISTOS (PACTOS / USURPAÇÃO / EIXOS)
  // =========================================================
  {
    id: "ft_enc_afinidade_menor",
    name: "Afinidade Elemental Menor",
    category: "Encarnado",
    prereq: "1 Marco Encarnado",
    effect: "Escolha um tipo de energia ou fenômeno ligado a um Eixo. Você recebe +10 em testes para suportar ambientes desse tipo."
  },
  {
    id: "ft_enc_sensivel_eixos",
    name: "Sensível aos Eixos",
    category: "Encarnado",
    prereq: "1 Marco Encarnado",
    effect: "Você percebe melhor perturbações ligadas a Eixos, lugares alterados, criaturas profundamente energizadas e mudanças estranhas no ambiente."
  },
  {
    id: "ft_enc_pele_adaptada",
    name: "Pele Adaptada",
    category: "Encarnado",
    prereq: "1 Marco Encarnado",
    effect: "Escolha uma energia. Reduza em uma margem os efeitos narrativos e ambientais iniciais de exposição a esse perigo."
  },
  {
    id: "ft_enc_instinto_fluxo",
    name: "Instinto do Fluxo",
    category: "Encarnado",
    prereq: "1 Marco Encarnado",
    effect: "Recebe +10 em testes para prever mudanças perigosas em ambientes instáveis, correntes místicas, fendas, marés anormais ou surtos de energia."
  },
  {
    id: "ft_enc_pulso_eixo_menor",
    name: "Pulso do Eixo (Menor)",
    category: "Encarnado",
    prereq: "1 Marco Encarnado, Afinidade Elemental Menor ou Meio Encarnado",
    effect: "1 vez por descanso curto, realiza um breve foco elemental para recuperar 1d4 de Energia Elemental (EE)."
  },
  {
    id: "ft_enc_signo_linha",
    name: "Signo em Linha",
    category: "Encarnado",
    prereq: "2 Marcos Encarnados",
    effect: "Pode moldar seus ataques elementais em linha reta (1,5m de largura) ou cone, com comprimento igual à área/alcance original."
  },
  {
    id: "ft_enc_fagulha_contrato",
    name: "Fagulha do Contrato (Misto)",
    category: "Encarnado",
    prereq: "2 Marcos Encarnados, Pacto ativo com Infernal, Feérico ou Encarnado",
    effect: "Ação rápida: recebe +15 em um teste de perícia ou +1d6 de dano adicional até o fim do turno. Cada ativação reduz seu HP máximo em 1 ponto temporariamente."
  },
  {
    id: "ft_enc_canal_mundo",
    name: "Canal do Mundo",
    category: "Encarnado",
    prereq: "3 Marcos Encarnados, Afinidade Elemental Menor",
    effect: "1 vez por cena, recebe +10 em um teste físico, mental ou social se justificar como a energia do ambiente fortalece sua ação."
  },
  {
    id: "ft_enc_corpo_fronteira",
    name: "Corpo de Fronteira",
    category: "Encarnado",
    prereq: "3 Marcos Encarnados, Pele Adaptada",
    effect: "Recebe +10 em testes para resistir a ambientes extremos ou mutáveis ligados a Eixos, contaminação ou distorções do mundo."
  },
  {
    id: "ft_enc_pulso_eixo_medio",
    name: "Pulso do Eixo (Médio)",
    category: "Encarnado",
    prereq: "3 Marcos Encarnados, Pulso do Eixo (Menor)",
    effect: "1 vez por descanso curto, realiza um foco elemental mais profundo e recupera 1d8 de Energia Elemental (EE)."
  },
  {
    id: "ft_enc_respiracao_elemental",
    name: "Respiração Elemental",
    category: "Encarnado",
    prereq: "3 Marcos Encarnados, Meio Encarnado ou Ocultista",
    effect: "Canaliza energia ambiental para sustentar o fôlego e resistir a sufocamento, gases ou exaustão elemental."
  },
  {
    id: "ft_enc_clausula_rescisao",
    name: "Cláusula de Rescisão (Misto)",
    category: "Encarnado",
    prereq: "3 Marcos Sociais ou Eruditos, Servo dos Pactos",
    effect: "Com permissão do patrono e 1h de ritual no descanso longo, encerra 1 pacto ativo sem perda de afinidade e troca por outro do mesmo patrono."
  },
  {
    id: "ft_enc_marca_viva_eixo",
    name: "Marca Viva do Eixo",
    category: "Encarnado",
    prereq: "4 Marcos Encarnados, Cicatriz ou ligação forte com um Eixo",
    effect: "Escolha um Eixo ou tipo de energia; recebe +15 em testes para suportar, compreender, enfrentar ou negociar com criaturas e fenômenos associados."
  },
  {
    id: "ft_enc_sifao_essencia",
    name: "Sifão de Essência (Misto)",
    category: "Encarnado",
    prereq: "5 Marcos Eruditos ou Encarnados, Iniciado em Fragmentos e Correntes",
    effect: "Seu corpo retém mais energia drenada de Encarnados: sua afinidade base com Rituais de Usurpação Fragmento aumenta em +1 nível."
  },
  {
    id: "ft_enc_sangue_fiador",
    name: "Sangue de Fiador (Misto)",
    category: "Encarnado",
    prereq: "6 Marcos Sociais ou Encarnados, Servo dos Pactos",
    effect: "Escolha 1 patrono com o qual possua pacto: sua afinidade com ele aumenta permanentemente em +1 nível (até o máximo de 10)."
  },
  {
    id: "ft_enc_pulso_eixo_maior",
    name: "Pulso do Eixo (Maior)",
    category: "Encarnado",
    prereq: "7 Marcos Encarnados, Pulso do Eixo (Médio)",
    effect: "1 vez por descanso curto, próximo a um Eixo do seu elemento, puxa um grande pulso do ambiente e recupera 1d12 de EE."
  },
  {
    id: "ft_enc_avatar_fraturado",
    name: "Avatar Fraturado",
    category: "Encarnado",
    prereq: "7 Marcos Encarnados, Canal do Mundo, Marca Viva do Eixo",
    effect: "1 vez por cena, escolha entre receber +20 em um teste relacionado ao seu Eixo ou ignorar completamente uma penalidade ambiental ligada a ele."
  },
  {
    id: "ft_enc_devorador_eixos",
    name: "Devorador de Eixos (Misto)",
    category: "Encarnado",
    prereq: "7 Marcos Eruditos ou Encarnados, Sifão de Essência",
    effect: "Aumenta ainda mais sua capacidade de absorver e armazenar Pontos de Fragmento (PF) de criaturas e Eixos usurpados."
  },
  {
    id: "ft_enc_pacto_alma_selada",
    name: "Pacto de Alma Selada (Misto)",
    category: "Encarnado",
    prereq: "8 Marcos Sociais ou Encarnados, Sangue de Fiador",
    effect: "O bônus de Sangue de Fiador para o patrono escolhido passa a ser +2 níveis permanentes de afinidade (máximo 10)."
  },
  {
    id: "ft_enc_nascido_ferida",
    name: "Nascido da Ferida do Mundo",
    category: "Encarnado",
    prereq: "8 Marcos Encarnados, Corpo de Fronteira",
    effect: "Fenômenos menores ligados ao seu Eixo o reconhecem como parte da paisagem, garantindo vantagem narrativa em travessia e leitura ambiental."
  },

  // =========================================================
  // FEITOS ERUDITOS
  // =========================================================
  {
    id: "ft_eru_memoria_biblioteca",
    name: "Memória de Biblioteca",
    category: "Erudito",
    prereq: "1 Marco Erudito",
    effect: "Recebe +10 em testes para lembrar datas, linhagens, nomes antigos, tratados, eventos históricos e doutrinas."
  },
  {
    id: "ft_eru_olho_pesquisador",
    name: "Olho de Pesquisador",
    category: "Erudito",
    prereq: "1 Marco Erudito",
    effect: "Recebe +10 em testes de Investigação para examinar documentos, cenas, mecanismos e pistas físicas."
  },
  {
    id: "ft_eru_leitura_estruturas",
    name: "Leitura de Estruturas",
    category: "Erudito",
    prereq: "2 Marcos Eruditos, INT 55+",
    effect: "Após examinar um item por 10 minutos, descobre a perícia, ferramenta e material mais adequados para criá-lo, repará-lo ou melhorá-lo."
  },
  {
    id: "ft_eru_especialista_monstros",
    name: "Especialista em Monstros",
    category: "Erudito",
    prereq: "2 Marcos Eruditos",
    effect: "Com teste de conhecimento ou observação, descobre uma fraqueza, hábito, defesa, padrão de ataque ou risco principal de uma criatura."
  },
  {
    id: "ft_eru_metodo_comparativo",
    name: "Método Comparativo",
    category: "Erudito",
    prereq: "2 Marcos Eruditos",
    effect: "Recebe +10 em testes para cruzar pistas, traduzir inscrições desconhecidas e deduzir padrões entre fenômenos."
  },
  {
    id: "ft_eru_cartografo_mental",
    name: "Cartógrafo Mental",
    category: "Erudito",
    prereq: "3 Marcos Eruditos, Olho de Pesquisador",
    effect: "Depois de explorar um lugar, recebe +10 em testes para lembrar caminhos, interseções, salas, rotas de fuga e pontos de interesse."
  },
  {
    id: "ft_eru_caderno_projetos",
    name: "Caderno de Projetos",
    category: "Erudito",
    prereq: "3 Marcos Eruditos, Leitura de Estruturas",
    effect: "Registre um projeto concluído em seu caderno; em um projeto futuro do mesmo tipo e patamar, reduza o tempo total em 10%."
  },
  {
    id: "ft_eru_controle_temperatura",
    name: "Controle de Temperatura",
    category: "Erudito",
    prereq: "3 Marcos Eruditos, Leitura de Estruturas",
    effect: "Domina têmpera, forja e reações térmicas em oficinas e alquimia, reduzindo riscos de falha por superaquecimento ou resfriamento."
  },
  {
    id: "ft_eru_interprete_padroes",
    name: "Intérprete de Padrões",
    category: "Erudito",
    prereq: "4 Marcos Eruditos, Método Comparativo",
    effect: "1 vez por cena, após observar um problema, ritual, sequência de eventos ou comportamento inimigo, peça ao mestre uma pista lógica sobre o padrão."
  },
  {
    id: "ft_eru_anatomista_guerra",
    name: "Anatomista de Guerra",
    category: "Erudito",
    prereq: "4 Marcos Eruditos, Especialista em Monstros",
    effect: "Quando analisar um inimigo antes, você ou um aliado escolhido recebem +10 no primeiro teste ofensivo feito contra ele."
  },
  {
    id: "ft_eru_correcao_projeto",
    name: "Correção de Projeto",
    category: "Erudito",
    prereq: "4 Marcos Eruditos, Teste de Fadiga",
    effect: "1 vez por projeto, após falhar em uma etapa sem falha crítica, repita a etapa gastando 25% dos materiais e 25% do tempo (aceitando o 2º resultado)."
  },
  {
    id: "ft_eru_decifrador_encantamentos",
    name: "Decifrador de Encantamentos",
    category: "Erudito",
    prereq: "4 Marcos Eruditos, Perito em Runas",
    effect: "Após 1 hora de estudo e sucesso em Arcano, identifica uma propriedade mágica conhecida, condição de ativação ou limitação de um item."
  },
  {
    id: "ft_eru_leitor_maldicoes",
    name: "Leitor de Maldições",
    category: "Erudito",
    prereq: "4 Marcos Eruditos, Decifrador de Encantamentos",
    effect: "Ao identificar um item mágico, pode testar para descobrir se ele contém maldição, vínculo nocivo, gatilho perigoso ou consequência oculta."
  },
  {
    id: "ft_eru_ancoragem_arcana",
    name: "Ancoragem Arcana",
    category: "Erudito",
    prereq: "4 Marcos Eruditos, Perito em Runas, acesso a melhorias mágicas",
    effect: "Ao iniciar uma melhoria mágica, reduza em 10 a dificuldade ou penalidade causada especificamente por um receptáculo inadequado."
  },
  {
    id: "ft_eru_arquivista_reliquias",
    name: "Arquivista de Relíquias",
    category: "Erudito",
    prereq: "4 Marcos Eruditos, Olho para Relíquias, Decifrador de Encantamentos",
    effect: "Após pesquisar uma relíquia entre aventuras com sucesso, descobre origem, antigo portador, local associado ou condição para despertar propriedade latente."
  },
  {
    id: "ft_eru_autenticacao_reliquia",
    name: "Autenticação de Relíquia",
    category: "Erudito",
    prereq: "4 Marcos Eruditos, Arquivista de Relíquias",
    effect: "Após 1h estudando uma relíquia, determina se história e materiais sustentam sua raridade e recebe +10 para identificar falsificações."
  },
  {
    id: "ft_eru_cirurgiao_encantos",
    name: "Cirurgião de Encantos",
    category: "Erudito",
    prereq: "5 Marcos Eruditos, Reversão de Melhoria, Purga de Impurezas",
    effect: "Ao reparar item mágico danificado, faz testes separados para estrutura e encantamento, preservando as propriedades mágicas com sucesso."
  },
  {
    id: "ft_eru_arquivista_profundo",
    name: "Arquivista Profundo",
    category: "Erudito",
    prereq: "7 Marcos Eruditos, Cartógrafo Mental, Intérprete de Padrões",
    effect: "1 vez por sessão, pode tratar um teste de conhecimento, pesquisa ou interpretação como sucesso mínimo, desde que tenha acesso plausível a pistas."
  },
  {
    id: "ft_eru_sabio_campo",
    name: "Sábio de Campo",
    category: "Erudito",
    prereq: "8 Marcos Eruditos, Anatomista de Guerra",
    effect: "Recebe +15 em testes para analisar uma cena complexa e definir o perigo mais urgente, a rota mais segura ou a fraqueza provável de uma ameaça."
  },

  // =========================================================
  // FEITOS ARCANOS
  // =========================================================
  {
    id: "ft_arc_criptografia_magica",
    name: "Criptografia Mágica",
    category: "Arcano",
    prereq: "1 Marco Arcano, Arcano Menor",
    effect: "Desenvolve variação pessoal de 1 alfabeto conhecido; ninguém mais lê suas anotações sem decifração extensa, mas suas magias escritas recebem +5 de dificuldade."
  },
  {
    id: "ft_arc_leitura_rapida",
    name: "Leitura Rápida de Grimório",
    category: "Arcano",
    prereq: "1 Marco Arcano, Arcano Menor",
    effect: "Leva metade do tempo normal para ler, revisar, resumir ou localizar informação útil em grimórios, fórmulas e cadernos arcanos."
  },
  {
    id: "ft_arc_formula_repetida",
    name: "Fórmula Repetida",
    category: "Arcano",
    prereq: "1 Marco Arcano, Arcano Menor",
    effect: "Ao memorizar uma magia que já tenha memorizado antes, reduza sua dificuldade final em 10 para cada vez que já a memorizou além da primeira."
  },
  {
    id: "ft_arc_runa_familiar",
    name: "Runa Familiar",
    category: "Arcano",
    prereq: "1 Marco Arcano, Arcano Menor",
    effect: "Escolha 1 magia conhecida de até 2 runas; ao memorizá-la, reduza sua dificuldade final em 10 (pode trocar no descanso longo)."
  },
  {
    id: "ft_arc_atalho_mnemonico",
    name: "Atalho Mnemônico",
    category: "Arcano",
    prereq: "1 Marco Arcano, Arcano Menor",
    effect: "1 vez por descanso longo, escolha 1 magia conhecida de até 2 runas; o tempo necessário para memorizá-la é reduzido pela metade."
  },
  {
    id: "ft_arc_leitor_estruturas",
    name: "Leitor de Estruturas Arcanas",
    category: "Arcano",
    prereq: "1 Marco Arcano, Arcano Menor",
    effect: "Ao observar uma fórmula, sigilo, círculo ou sequência rúnica, recebe +10 no próximo teste para entendê-la, identificá-la ou prever sua função."
  },
  {
    id: "ft_arc_estudo_focado",
    name: "Estudo Focado",
    category: "Arcano",
    prereq: "1 Marco Arcano, Arcano Menor",
    effect: "1 vez por descanso curto (ou 5h de estudo), reduz em 10 a dificuldade final para memorizar 1 magia de até 2 runas."
  },
  {
    id: "ft_arc_copista_runico",
    name: "Copista Rúnico",
    category: "Arcano",
    prereq: "1 Marco Arcano, Leitura Rápida de Grimório",
    effect: "Leva metade do tempo para copiar magias em alfabetos conhecidos e recebe +10 em transcrição, revisão e detecção de erros arcanos."
  },
  {
    id: "ft_arc_retencao_basica",
    name: "Retenção Básica",
    category: "Arcano",
    prereq: "1 Marco Arcano, Arcano Menor",
    effect: "Sua capacidade máxima de fórmulas memorizadas aumenta em +10."
  },
  {
    id: "ft_arc_caminho_preferencial",
    name: "Caminho Preferencial",
    category: "Arcano",
    prereq: "2 Marcos Arcanos",
    effect: "Escolha 1 dos 3 caminhos arcanos. Ao memorizar ou conjurar magias compostas apenas por elementos desse caminho, reduza a dificuldade final em 10."
  },
  {
    id: "ft_arc_arcano_menor",
    name: "Arcano Menor",
    category: "Arcano",
    prereq: "2 Marcos Arcanos",
    effect: "Permite aprender, ler, copiar, memorizar e conjurar magias arcanas (1 alfabeto arcano, limites do Ocidental Antigo sem bônus). Libera estado de foco."
  },
  {
    id: "ft_arc_caderno_mental",
    name: "Caderno Mental",
    category: "Arcano",
    prereq: "2 Marcos Arcanos, Retenção Básica",
    effect: "O bônus de Retenção Básica passa a +25 fórmulas no total e você pode rememorizar +10 fórmulas adicionais por dia além da sua EDU."
  },
  {
    id: "ft_arc_memoria_cinzas",
    name: "Memória de Cinzas",
    category: "Arcano",
    prereq: "3 Marcos Arcanos, Memória Escolar",
    effect: "Você pode manter 1 magia adicional memorizada além do limite normal, desde que tenha no máximo 2 runas e 3 sigilos."
  },
  {
    id: "ft_arc_repeticao_aula",
    name: "Repetição de Aula",
    category: "Arcano",
    prereq: "3 Marcos Arcanos, Fórmula Repetida",
    effect: "A redução concedida por Fórmula Repetida passa a ser 20 para cada memorização anterior além da primeira (em vez de 10)."
  },
  {
    id: "ft_arc_arquiteto_formulas",
    name: "Arquiteto de Fórmulas",
    category: "Arcano",
    prereq: "3 Marcos Arcanos, Copista Rúnico",
    effect: "Ao criar ou adaptar uma magia, recebe +10 em testes ligados à organização da fórmula, ordem de escrita e revisão estrutural."
  },
  {
    id: "ft_arc_arquivo_guerra",
    name: "Arquivo de Guerra",
    category: "Arcano",
    prereq: "3 Marcos Arcanos, Pequenos Truques",
    effect: "A magia escolhida em Pequenos Truques (até 1 sigilo e 1 runa) pode ser conjurada 4 vezes por descanso longo sem contar no limite (em vez de 2)."
  },
  {
    id: "ft_arc_mestre_caminho",
    name: "Mestre do Caminho",
    category: "Arcano",
    prereq: "3 Marcos Arcanos, Caminho Preferencial",
    effect: "Quando uma magia contiver 2+ elementos do mesmo caminho, reduza pela metade a dificuldade dos elementos de menor nível dentro desse caminho."
  },
  {
    id: "ft_arc_selo_estabilidade",
    name: "Selo de Estabilidade",
    category: "Arcano",
    prereq: "3 Marcos Arcanos, Estudo Focado",
    effect: "1 vez por descanso curto, ao conjurar uma magia, você pode reduzir em 10 a penalidade da magia."
  },
  {
    id: "ft_arc_alfabetizacao_expandida",
    name: "Alfabetização Expandida",
    category: "Arcano",
    prereq: "4 Marcos Arcanos, Alfabetizado pelo Arcano",
    effect: "Escolha 1 alfabeto arcano adicional; passa a conhecê-lo plenamente para leitura, cópia, estudo e conjuração."
  },
  {
    id: "ft_arc_estudo_focado_aprimorado",
    name: "Estudo Focado Aprimorado",
    category: "Arcano",
    prereq: "4 Marcos Arcanos, Estudo Focado",
    effect: "O valor de redução concedido por Estudo Focado passa a ser 20."
  },
  {
    id: "ft_arc_reserva_mnemonica",
    name: "Reserva Mnemônica",
    category: "Arcano",
    prereq: "4 Marcos Arcanos, Caderno Mental",
    effect: "O bônus de Caderno Mental passa a +50 fórmulas no total e sua rememorização diária passa a ser EDU + metade da INT (arredondada para baixo)."
  },
  {
    id: "ft_arc_doutrina_expandida",
    name: "Doutrina Expandida",
    category: "Arcano",
    prereq: "5 Marcos Arcanos, Caderno Mental, EDU 60+",
    effect: "Para calcular sua capacidade máxima de fórmulas memorizadas, multiplique sua EDU por 2: INT + (EDU × 2)."
  },
  {
    id: "ft_arc_estudo_focado_supremo",
    name: "Estudo Focado Supremo",
    category: "Arcano",
    prereq: "7 Marcos Arcanos, Estudo Focado Aprimorado",
    effect: "O valor de redução concedido por Estudo Focado passa a ser 30 e pode ser aplicado a magias de até 4 runas."
  },
  {
    id: "ft_arc_caminho_profundo",
    name: "Caminho Profundo",
    category: "Arcano",
    prereq: "7 Marcos Arcanos, Caminho Preferencial",
    effect: "A redução de Caminho Preferencial passa a 15 e, 1 vez por descanso longo, ignora a penalidade adicional de 1 repetição de elemento nesse caminho."
  },
  {
    id: "ft_arc_palacio_mente",
    name: "Palácio da Mente",
    category: "Arcano",
    prereq: "7 Marcos Arcanos, Doutrina Expandida, INT 60+",
    effect: "Capacidade máxima de fórmulas passa a (INT × 2) + (EDU × 2). Enquanto estiver com mais da metade ocupada, sofre -10 em Percepção e Iniciativa."
  }
];

export const POWER_CATALOG: CatalogPower[] = [
  // MAGIA ARCANA
  {
    id: "pw_dardo_eter",
    name: "Dardo de Éter",
    tradition: "Arcana",
    tierOrDomain: "1º Círculo • Evocação",
    cost: "2 Sigilos",
    effect: "Alcance 18m. Teste de Arcano: causa 1d8 + bônus INT de dano arcano."
  },
  {
    id: "pw_escudo_runico",
    name: "Égide Rúnica",
    tradition: "Arcana",
    tierOrDomain: "1º Círculo • Abjuração",
    cost: "2 Sigilos (Reação)",
    effect: "Concede +4 Defesa ou +2 RD contra um ataque iminente."
  },
  {
    id: "pw_chama_carmesim",
    name: "Lança de Fogo Carmesim",
    tradition: "Arcana",
    tierOrDomain: "2º Círculo • Piromancia",
    cost: "4 Sigilos",
    effect: "Linha de 12m: 2d6 de dano ígneo e aplica Queimado 1 em falha de Esquiva."
  },
  {
    id: "pw_nevoa_obscura",
    name: "Véu de Névoa Espessa",
    tradition: "Arcana",
    tierOrDomain: "1º Círculo • Ilusão / Conjuração",
    cost: "3 Sigilos",
    effect: "Cria esfera de 6m de raio de visibilidade nula por 3 rodadas."
  },

  // MILAGRES & FÉ
  {
    id: "pw_toque_restaurador",
    name: "Toque Restaurador",
    tradition: "Milagre",
    tierOrDomain: "Domínio da Vida / Luz",
    cost: "2 Graça",
    effect: "Toque. Teste de Religião & Cultos: restaura 1d6 + bônus FÉ de PV e remove Sangrando 1."
  },
  {
    id: "pw_bencao_aco",
    name: "Consagrar Arma",
    tradition: "Milagre",
    tierOrDomain: "Domínio da Guerra",
    cost: "3 Graça",
    effect: "Por 3 rodadas, a arma de um aliado causa +1d4 de dano radiante e ignora resistência profana."
  },
  {
    id: "pw_palavra_expulsao",
    name: "Édito de Expulsão",
    tradition: "Milagre",
    tierOrDomain: "Domínio da Ordem / Pureza",
    cost: "3 Graça",
    effect: "Impõe Amedrontado 2 em criaturas abissais/mortos-vivos num raio de 9m."
  },
  {
    id: "pw_manto_martir",
    name: "Manto do Mártir",
    tradition: "Milagre",
    tierOrDomain: "Domínio da Proteção",
    cost: "4 Graça (Reação)",
    effect: "Transfere metade do dano que um aliado adjacente sofreria para você (reduzido pela sua RD)."
  },

  // PACTOS & USURPAÇÃO
  {
    id: "pw_lanca_sombra",
    name: "Ferroada Abissal",
    tradition: "Pacto",
    tierOrDomain: "Pacto das Sombras • Afinidade 1+",
    cost: "2 PV ou Pagamento Menor",
    effect: "Alcance 15m: 1d10 de dano sombrio; se reduzir o alvo a 0 PV, recupera 2 PV."
  },
  {
    id: "pw_olhar_patrono",
    name: "Visão do Patrono",
    tradition: "Pacto",
    tierOrDomain: "Pacto Oculto • Afinidade 1+",
    cost: "1 PV / Cena",
    effect: "Enxerga através de escuridão mágica e detecta auras ocultas a até 18m."
  },
  {
    id: "pw_drenar_essencia",
    name: "Usurpação Vital",
    tradition: "Usurpação",
    tierOrDomain: "Eixo Carmesim • Afinidade 3+",
    cost: "Teste de Ocultismo (CCD 50)",
    effect: "Drena 1d6 PV de um alvo adjacente ferido e converte em PV temporários."
  },
  {
    id: "pw_correntes_cinza",
    name: "Grilhões de Cinza",
    tradition: "Usurpação",
    tierOrDomain: "Eixo das Cinzas • Afinidade 2+",
    cost: "3 PV",
    effect: "Imobiliza o alvo por 1 turno (reduz movimento a 0) até passar em teste de FOR."
  },

  // MEIO-ENCARNADO
  {
    id: "pw_investida_elemental",
    name: "Investida Elemental",
    tradition: "Encarnado",
    tierOrDomain: "Manifestação Física",
    cost: "2 Energia Elemental (EE)",
    effect: "Avança até 6m sem provocar Ataque de Oportunidade e desfere golpe com +1d6 de dano elemental."
  },
  {
    id: "pw_explosao_aura",
    name: "Pulso de Aura Encarnada",
    tradition: "Encarnado",
    tierOrDomain: "Manifestação de Área",
    cost: "3 Energia Elemental (EE)",
    effect: "Onda de 3m ao redor: causa 1d8 de dano elemental e empurra inimigos 3m."
  },
  {
    id: "pw_forma_parcial",
    name: "Despertar Parcial do Eixo",
    tradition: "Encarnado",
    tierOrDomain: "Transformação Menor",
    cost: "4 Energia Elemental (EE)",
    effect: "Por 3 rodadas: +2 RD, +1,5m Movimento e +5 em testes físicos."
  }
];
