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
  // INICIAIS
  {
    id: "ft_corpo_remendado",
    name: "Corpo Remendado",
    category: "Iniciais",
    prereq: "Passado de guerra ou cicatrizes",
    effect: "+10 em testes para resistir a Sangrando e choque físico."
  },
  {
    id: "ft_sangue_frio",
    name: "Sangue Frio",
    category: "Iniciais",
    prereq: "Sobreviveu a emboscada",
    effect: "+10 para resistir à condição Amedrontado; ignora o 1º nível de medo na cena."
  },
  {
    id: "ft_olhos_filly",
    name: "Olhos de Filly",
    category: "Iniciais",
    prereq: "Criado nas ruas ou fronteiras",
    effect: "+10 em Visão/Percepção para notar emboscadas e +5 Iniciativa."
  },
  {
    id: "ft_mao_firme",
    name: "Mão Firme",
    category: "Iniciais",
    prereq: "Treino de milícia",
    effect: "Reduz em 5 a penalidade por atacar alvo engajado ou em cobertura leve."
  },

  // COMBATENTE
  {
    id: "ft_golpe_pesado",
    name: "Golpe Pesado",
    category: "Combatente",
    prereq: "2 Marcos de Combatente • FOR 55+",
    effect: "1x/turno ao acertar ataque corpo a corpo, sofre -5 no acerto para somar +1d4 de dano."
  },
  {
    id: "ft_mestre_escudos",
    name: "Muralha de Escudo",
    category: "Combatente",
    prereq: "2 Marcos de Combatente • Escudo 25+",
    effect: "+1 Defesa com escudo e concede +1 Defesa a um aliado adjacente."
  },
  {
    id: "ft_contra_ataque",
    name: "Contra-Ataque Oportuno",
    category: "Combatente",
    prereq: "3 Marcos de Combatente • DES 55+",
    effect: "Quando um inimigo adjacente erra um ataque corpo a corpo contra você, pode gastar sua reação para atacá-lo."
  },
  {
    id: "ft_trespassar",
    name: "Varredura Brutal",
    category: "Combatente",
    prereq: "3 Marcos de Combatente • Arma Pesada",
    effect: "Ao reduzir um inimigo a 0 PV com ataque corpo a corpo, realiza um ataque extra contra outro alvo ao alcance."
  },

  // BATEDOR
  {
    id: "ft_passo_sombra",
    name: "Passo nas Sombras",
    category: "Batedor",
    prereq: "2 Marcos de Batedor • Furtividade 45+",
    effect: "Pode mover-se até metade do deslocamento furtivamente sem penalidade no teste."
  },
  {
    id: "ft_tiro_preciso",
    name: "Disparo em Ponto Vital",
    category: "Batedor",
    prereq: "2 Marcos de Batedor • Arma à Distância 45+",
    effect: "Se não se mover no turno, recebe +5 no ataque à distância e +2 de dano."
  },
  {
    id: "ft_explorador_nato",
    name: "Batedor de Vanguarda",
    category: "Batedor",
    prereq: "2 Marcos de Batedor • Rastreamento 40+",
    effect: "+1,5m de Movimento fora de combate e não sofre penalidade de terreno difícil natural."
  },

  // SOCIAL
  {
    id: "ft_lingua_afiada",
    name: "Língua de Prata",
    category: "Social",
    prereq: "2 Marcos Sociais • Persuasão ou Enganação 45+",
    effect: "1x/cena pode rerrolar um teste social falho (aceitando o segundo resultado)."
  },
  {
    id: "ft_presenca_comandante",
    name: "Voz de Comando",
    category: "Social",
    prereq: "3 Marcos Sociais • Autoridade 50+",
    effect: "1 ação: concede +5 no próximo teste de ataque ou resistência de até 2 aliados que possam ouvi-lo."
  },

  // GERAL
  {
    id: "ft_sobrevivente_obstinado",
    name: "Sobrevivente Obstinado",
    category: "Geral",
    prereq: "1 Marco Geral",
    effect: "Sua Vida máxima aumenta em +2 PV permanentemente."
  },
  {
    id: "ft_reflexos_rapidos",
    name: "Prontidão",
    category: "Geral",
    prereq: "2 Marcos Gerais",
    effect: "+5 em Iniciativa e +5 em Esquiva."
  },
  {
    id: "ft_vigor_incansavel",
    name: "Fôlego de Ferro",
    category: "Geral",
    prereq: "2 Marcos Gerais • CON 55+",
    effect: "Recupera +2 PV adicionais sempre que realizar um descanso curto."
  },

  // SAGRADO
  {
    id: "ft_receptaculo_graca",
    name: "Receptáculo da Graça",
    category: "Sagrado",
    prereq: "2 Marcos Sagrados • FÉ 50+",
    effect: "Aumenta sua reserva máxima de Graça em +3 pontos."
  },
  {
    id: "ft_bencao_martir",
    name: "Escudo da Fé",
    category: "Sagrado",
    prereq: "3 Marcos Sagrados • Religião 45+",
    effect: "Gasta 2 Graça como reação para conceder +2 RD a si ou aliado adjacente contra um golpe."
  },

  // ENCARNADO
  {
    id: "ft_despertar_elemental",
    name: "Pulso Encarnado",
    category: "Encarnado",
    prereq: "2 Marcos Encarnados",
    effect: "Aumenta sua Energia Elemental (EE) máxima em +3 e permite revestir ataques desarmados com seu elemento (+2 dano)."
  },
  {
    id: "ft_pele_elemental",
    name: "Carapaça Elemental",
    category: "Encarnado",
    prereq: "3 Marcos Encarnados",
    effect: "Gasta 2 EE para ganhar +2 RD e resistência ao seu elemento até o início do próximo turno."
  },

  // ERUDITO
  {
    id: "ft_mente_enciclopedica",
    name: "Mente Enciclopédica",
    category: "Erudito",
    prereq: "2 Marcos Eruditos • EDU 55+",
    effect: "+10 em História & Doutrinas, Natureza e Investigação; aprende 2 idiomas extras."
  },
  {
    id: "ft_cirurgiao_mestre",
    name: "Anatomista de Campo",
    category: "Erudito",
    prereq: "3 Marcos Eruditos • Medicina 50+",
    effect: "Ao usar Medicina ou Primeiros Socorros, cura +1d4 PV extras no alvo."
  },

  // ARCANO
  {
    id: "ft_memoria_arcana",
    name: "Memória Expandida",
    category: "Arcano",
    prereq: "2 Marcos Arcanos • INT 55+",
    effect: "Aumenta em +5 o limite de fórmulas arcanas memorizadas."
  },
  {
    id: "ft_tecelao_sigilos",
    name: "Tecelão de Sigilos",
    category: "Arcano",
    prereq: "3 Marcos Arcanos • Arcano 50+",
    effect: "1x/combate reduz em 1 o custo de Sigilos ao conjurar uma fórmula preparada."
  },

  // ARQUÉTIPO
  {
    id: "ft_furia_primordial",
    name: "Fúria das Cicatrizes (Arquétipo: Bárbaro)",
    category: "Arquétipo",
    prereq: "Arquétipo Bárbaro",
    effect: "Quando abaixo de 50% PV, recebe +1 RD e +2 de dano corpo a corpo."
  },
  {
    id: "ft_postura_tatica",
    name: "Postura Tática (Arquétipo: Guerreiro)",
    category: "Arquétipo",
    prereq: "Arquétipo Guerreiro",
    effect: "1x/turno pode trocar +5 de Defesa por +5 de Acerto (ou vice-versa) até o próximo turno."
  },
  {
    id: "ft_marca_cacador",
    name: "Presa Marcada (Arquétipo: Batedor)",
    category: "Arquétipo",
    prereq: "Arquétipo Batedor",
    effect: "Marca um alvo visível: +5 em Rastreamento e +1d4 de dano no 1º acerto da rodada contra ele."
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
