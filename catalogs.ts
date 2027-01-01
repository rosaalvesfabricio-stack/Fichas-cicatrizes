import { AttributeKey } from "./character";

export type ItemKind = "Arma" | "Armadura" | "Escudo" | "Geral" | "Notas";

export const WEAPON_TRAITS_LIST: string[] = [
  "Leve",
  "Fina",
  "Duas Mãos",
  "Alcance",
  "Arremesso",
  "Oculta",
  "Munição",
  "Recarregar",
  "Automática",
  "Dispersão",
  "Precisa",
  "Instável",
  "Enorme",
  "Longa",
  "Montada",
  "Gancho",
  "Aparar",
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

const LEGACY_ITEM_CATALOG: CatalogItem[] = [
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
    notes: "Foco para canalizar Milagres; +5 em Religião."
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

const MANUAL_ITEM_CATALOG: CatalogItem[] = [
  {
    "id": "manual_weapon_manoplas",
    "name": "Manoplas",
    "itemType": "Arma",
    "subcategory": "Armas de punho",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 5. Família — Habilidade de Família — Aperto Mortal: Você recebe +5 no Acerto com Armas de Punho contra alvo agarrado, caído ou adjacente a parede, coluna, mobília pesada ou obstáculo grande. Habilidades individuais: Briga Fechada. +5 no Acerto enquanto estiver agarrando ou agarrado. Sequência Curta. Se acertar o primeiro golpe do turno, o segundo causa +1 de dano fixo.",
    "weaponData": {
      "damage": "1d4",
      "damageType": "Contundente",
      "range": "Corpo a corpo",
      "attr": "DES",
      "traits": [
        "Leve",
        "Contundente"
      ]
    }
  },
  {
    "id": "manual_weapon_katar",
    "name": "Katar",
    "itemType": "Arma",
    "subcategory": "Armas de punho",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 6. Família — Habilidade de Família — Aperto Mortal: Você recebe +5 no Acerto com Armas de Punho contra alvo agarrado, caído ou adjacente a parede, coluna, mobília pesada ou obstáculo grande. Habilidades individuais: Fresta de Punho. Em Sucesso Ótimo, cause +1d4 de dano. Punção Baixa. +5 no Acerto contra alvo flanqueado.",
    "weaponData": {
      "damage": "1d4+1",
      "damageType": "Perfurante",
      "range": "Corpo a corpo",
      "attr": "DES",
      "traits": [
        "Leve",
        "Perfurante"
      ]
    }
  },
  {
    "id": "manual_weapon_soco_ingles",
    "name": "Soco-Inglês",
    "itemType": "Arma",
    "subcategory": "Armas de punho",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 5. Família — Habilidade de Família — Aperto Mortal: Você recebe +5 no Acerto com Armas de Punho contra alvo agarrado, caído ou adjacente a parede, coluna, mobília pesada ou obstáculo grande. Habilidades individuais: Nocaute Curto. Em acerto, o alvo sofre -5 no próximo ataque corpo a corpo. Quebra-Dentes. +1d4 de dano contra alvo surpreendido, agarrado ou caído.",
    "weaponData": {
      "damage": "1d4",
      "damageType": "Contundente",
      "range": "Corpo a corpo",
      "attr": "DES",
      "traits": [
        "Leve",
        "Contundente",
        "Oculta"
      ]
    }
  },
  {
    "id": "manual_weapon_luva_laminada",
    "name": "Luva Lâminada",
    "itemType": "Arma",
    "subcategory": "Armas de punho",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 6. Família — Habilidade de Família — Aperto Mortal: Você recebe +5 no Acerto com Armas de Punho contra alvo agarrado, caído ou adjacente a parede, coluna, mobília pesada ou obstáculo grande. Habilidades individuais: Mão Oculta. +10 para esconder sob roupa larga ou traje de viagem. Corte de Pulso. Em acerto, o alvo não pode fazer Ataque de Oportunidade até o próximo turno.",
    "weaponData": {
      "damage": "1d4+1",
      "damageType": "—",
      "range": "Corpo a corpo",
      "attr": "DES",
      "traits": [
        "Leve",
        "Fina",
        "Oculta"
      ]
    }
  },
  {
    "id": "manual_weapon_adaga",
    "name": "Adaga",
    "itemType": "Arma",
    "subcategory": "Lâminas Menores",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 5. Família — Habilidade de Família — Estocada Certa: 1 vez por combate, após errar um ataque com uma Lâmina Menor, você pode repetir o teste de ataque. Habilidades individuais: Oculta. +10 para esconder, sacar sem ser notado ou passar em revista leve. Fresta de Aço. Em Sucesso Ótimo, cause +1 de dano fixo.",
    "weaponData": {
      "damage": "1d4",
      "damageType": "—",
      "range": "Corpo a corpo / arremesso 6/18 m",
      "attr": "DES",
      "traits": [
        "Leve",
        "Fina",
        "Arremesso",
        "Oculta"
      ]
    }
  },
  {
    "id": "manual_weapon_faca_de_combate",
    "name": "Faca de Combate",
    "itemType": "Arma",
    "subcategory": "Lâminas Menores",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 5. Família — Habilidade de Família — Estocada Certa: 1 vez por combate, após errar um ataque com uma Lâmina Menor, você pode repetir o teste de ataque. Habilidades individuais: Briga Suja. +5 no Acerto contra alvo flanqueado. Corte de Abertura. Em acerto contra alvo flanqueado, o alvo sofre -5 até o inicio do seu proximo turno.",
    "weaponData": {
      "damage": "1d4",
      "damageType": "—",
      "range": "Corpo a corpo / arremesso 6/18 m",
      "attr": "DES",
      "traits": [
        "Leve",
        "Arremesso"
      ]
    }
  },
  {
    "id": "manual_weapon_espada_curta",
    "name": "Espada Curta",
    "itemType": "Arma",
    "subcategory": "Lâminas Menores",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 6. Família — Habilidade de Família — Estocada Certa: 1 vez por combate, após errar um ataque com uma Lâmina Menor, você pode repetir o teste de ataque. Habilidades individuais: Ponta Precisa. 1 vez por turno, após um acerto normal, role novamente com desvantagem; em sucesso, trate como Sucesso Ótimo. Estocada Seguida. Se acertar com a Espada Curta, receba +5 no próximo ataque com ela contra o mesmo alvo até o fim do turno.",
    "weaponData": {
      "damage": "1d4",
      "damageType": "—",
      "range": "Corpo a corpo",
      "attr": "DES",
      "traits": [
        "Leve",
        "Fina"
      ]
    }
  },
  {
    "id": "manual_weapon_rapieira",
    "name": "Rapieira",
    "itemType": "Arma",
    "subcategory": "Lâminas Menores",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 7. Família — Habilidade de Família — Estocada Certa: 1 vez por combate, após errar um ataque com uma Lâmina Menor, você pode repetir o teste de ataque. Habilidades individuais: Passo de Duelo. Após atacar, mova 1,5 m sem provocar Ataque de Oportunidade. Finta de Ponta. Em acerto, o alvo sofre -5 na Defesa contra seu próximo ataque até o fim da rodada.",
    "weaponData": {
      "damage": "1d6",
      "damageType": "—",
      "range": "Corpo a corpo",
      "attr": "DES",
      "traits": [
        "Fina",
        "Aparar"
      ]
    }
  },
  {
    "id": "manual_weapon_espada_longa",
    "name": "Espada Longa",
    "itemType": "Arma",
    "subcategory": "Lâminas Grandes",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 8. Família — Habilidade de Família — Corte profundo: Ao obter um sucesso otimo, voce faz com que a criatura receba a condiçao Sangrando 1, caso seja um critico, passa a ser Sangrando 2; Habilidades individuais: Empunhadura Longa. Se usada com 2 mãos, recebe +2 de dano. Guarda Central. Se usada com 2 mãos, gaste sua ação rapida e receba +5 em Defesa até o início do seu próximo turno.",
    "weaponData": {
      "damage": "1d6",
      "damageType": "Cortante",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Versátil",
        "Cortante"
      ]
    }
  },
  {
    "id": "manual_weapon_katana",
    "name": "Katana",
    "itemType": "Arma",
    "subcategory": "Lâminas Grandes",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 9. Família — Habilidade de Família — Corte profundo: Ao obter um sucesso otimo, voce faz com que a criatura receba a condiçao Sangrando 1, caso seja um critico, passa a ser Sangrando 2; Habilidades individuais: Corte Limpo. Se você não se moveu no turno, recebe +5 no Acerto. Iaijutsu Frio. Se a katana foi sacada neste turno, receba +5 no Acerto e +1d4 de dano.",
    "weaponData": {
      "damage": "1d6+1",
      "damageType": "Cortante",
      "range": "Corpo a corpo",
      "attr": "DES",
      "traits": [
        "Versátil",
        "Fina",
        "Cortante"
      ]
    }
  },
  {
    "id": "manual_weapon_sabre",
    "name": "Sabre",
    "itemType": "Arma",
    "subcategory": "Lâminas Grandes",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 9. Família — Habilidade de Família — Corte profundo: Ao obter um sucesso otimo, voce faz com que a criatura receba a condiçao Sangrando 1, caso seja um critico, passa a ser Sangrando 2; Habilidades individuais: Corte Curvo. +5 no Acerto se você se moveu ao menos 3 m em linha antes do ataque. Saída Lateral. Após acertar, mova 1,5 m sem provocar Ataque de Oportunidade.",
    "weaponData": {
      "damage": "1d8",
      "damageType": "Cortante",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Cortante"
      ]
    }
  },
  {
    "id": "manual_weapon_cimitarra_longa",
    "name": "Cimitarra Longa",
    "itemType": "Arma",
    "subcategory": "Lâminas Grandes",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 8. Família — Habilidade de Família — Corte profundo: Ao obter um sucesso otimo, voce faz com que a criatura receba a condiçao Sangrando 1, caso seja um critico, passa a ser Sangrando 2; Habilidades individuais: Dupla Curva. Ao lutar com duas lâminas curvas, reduza em 1 passo a penalidade de ataques múltiplos. Talho Violento. Em acerto que ignore RD, cause +1 de dano fixo.",
    "weaponData": {
      "damage": "1d6+1",
      "damageType": "Cortante",
      "range": "Corpo a corpo",
      "attr": "DES",
      "traits": [
        "Leve",
        "Cortante"
      ]
    }
  },
  {
    "id": "manual_weapon_espada_bastarda",
    "name": "Espada Bastarda",
    "itemType": "Arma",
    "subcategory": "Lâminas Grandes",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 10. Família — Habilidade de Família — Corte profundo: Ao obter um sucesso otimo, voce faz com que a criatura receba a condiçao Sangrando 1, caso seja um critico, passa a ser Sangrando 2; Habilidades individuais: Pressão Nobre. Se usada com 2 mãos, o alvo sofre -5 no próximo ataque corpo a corpo até o fim do turno dele. Peso de Guerra. Se usada com 2 mãos, em acerto que ignore RD cause +1d4 de dano.",
    "weaponData": {
      "damage": "1d8",
      "damageType": "Cortante",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Versátil",
        "Pesada",
        "Cortante",
        "Longa"
      ]
    }
  },
  {
    "id": "manual_weapon_montante_colossal",
    "name": "Montante Colossal",
    "itemType": "Arma",
    "subcategory": "Lâminas Colossais",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 12. Família — Habilidade de Família — Açougueiro: Caso seu ataque seja um critico em uma criatura media ou menor, ela deve rolar um teste de Esquiva ou Vigor a sua escolha, este teste deve ser feito com desvantagem, em uma falha, ela recebe uma condiçao de Aleijado a sua escolha. Habilidades individuais: Varredura. Se derrubar um alvo a 0 HP, aplique metade do dano em outro inimigo adjacente. Embalo Brutal. Se moveu ao menos 3 m antes do ataque, cause +1d4 de dano fixo.",
    "weaponData": {
      "damage": "1d10",
      "damageType": "Cortante",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Enorme",
        "Duas Mãos",
        "Brutal",
        "Cortante",
        "Longa"
      ]
    }
  },
  {
    "id": "manual_weapon_espada_colossal",
    "name": "Espada Colossal",
    "itemType": "Arma",
    "subcategory": "Lâminas Colossais",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 13. Família — Habilidade de Família — Açougueiro: Caso seu ataque seja um critico em uma criatura media ou menor, ela deve rolar um teste de Esquiva ou Vigor a sua escolha, este teste deve ser feito com desvantagem, em uma falha, ela recebe uma condiçao de Aleijado a sua escolha. Habilidades individuais: Peso Mortal. Em acerto, o alvo sofre -10 no próximo ataque corpo a corpo até o fim do turno dele. Guarda Esmagada. Em acerto, o alvo sofre -5 na Defesa Total até o inicio do seu proximo turno.",
    "weaponData": {
      "damage": "2d6 - 1",
      "damageType": "Cortante",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Enorme",
        "Duas Mãos",
        "Brutal",
        "Cortante",
        "Longa"
      ]
    }
  },
  {
    "id": "manual_weapon_zweihander",
    "name": "Zweihänder",
    "itemType": "Arma",
    "subcategory": "Lâminas Colossais",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 13. Família — Habilidade de Família — Açougueiro: Caso seu ataque seja um critico em uma criatura media ou menor, ela deve rolar um teste de Esquiva ou Vigor a sua escolha, este teste deve ser feito com desvantagem, em uma falha, ela recebe uma condiçao de Aleijado a sua escolha. Habilidades individuais: Quebra-Guarda. +10 no Acerto contra alvos usando escudo. Fio Impiedoso. Ignore 2 de RD.",
    "weaponData": {
      "damage": "1d10+1",
      "damageType": "Perfurante",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Enorme",
        "Duas Mãos",
        "Brutal",
        "Perfurante",
        "Longa"
      ]
    }
  },
  {
    "id": "manual_weapon_espadao_de_cerco",
    "name": "Espadão de Cerco",
    "itemType": "Arma",
    "subcategory": "Lâminas Colossais",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 14. Família — Habilidade de Família — Açougueiro: Caso seu ataque seja um critico em uma criatura media ou menor, ela deve rolar um teste de Esquiva ou Vigor a sua escolha, este teste deve ser feito com desvantagem, em uma falha, ela recebe uma condiçao de Aleijado a sua escolha. Habilidades individuais: Ruptura. Contra portas, escudos e objetos, cause +2 de dano fixo. Impacto de Muralha. Em acerto, empurre o alvo 1,5 m.",
    "weaponData": {
      "damage": "2d6",
      "damageType": "—",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Enorme",
        "Duas Mãos",
        "Brutal",
        "Pesada",
        "Longa"
      ]
    }
  },
  {
    "id": "manual_weapon_lanca_curta",
    "name": "Lança Curta",
    "itemType": "Arma",
    "subcategory": "Lanças Menores",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 6. Família — Habilidade de Família — Mão Rápida: você recebe +5 no Acerto com ataques de arremesso feitos com Lanças Menores. Habilidades individuais: Investida Curta. +5 no Acerto contra alvo que correu 6 m em linha reta. Retirar e Recuar. Após acertar em corpo a corpo, mova 1,5 m sem provocar Ataque de Oportunidade.",
    "weaponData": {
      "damage": "1d4",
      "damageType": "Perfurante",
      "range": "Corpo a corpo / arremesso 9/27 m",
      "attr": "FOR",
      "traits": [
        "Arremesso",
        "Perfurante"
      ]
    }
  },
  {
    "id": "manual_weapon_azagaia",
    "name": "Azagaia",
    "itemType": "Arma",
    "subcategory": "Lanças Menores",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 6. Família — Habilidade de Família — Mão Rápida: você recebe +5 no Acerto com ataques de arremesso feitos com Lanças Menores. Habilidades individuais: Voo Longo. Ignore a primeira penalidade de distância da arma. Caça Persistente. +1 de dano contra feras ou alvo grande.",
    "weaponData": {
      "damage": "1d4",
      "damageType": "Perfurante",
      "range": "Corpo a corpo / arremesso 9/27 m",
      "attr": "DES",
      "traits": [
        "Leve",
        "Arremesso",
        "Perfurante"
      ]
    }
  },
  {
    "id": "manual_weapon_javelin",
    "name": "Javelin",
    "itemType": "Arma",
    "subcategory": "Lanças Menores",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 6. Família — Habilidade de Família — Mão Rápida: você recebe +5 no Acerto com ataques de arremesso feitos com Lanças Menores. Habilidades individuais: Passagem de Escudo. Ignore meia cobertura em arremessos. Linha Limpa. +5 no Acerto se você se moveu antes do arremesso.",
    "weaponData": {
      "damage": "1d4",
      "damageType": "Perfurante",
      "range": "Corpo a corpo / arremesso 12/36 m",
      "attr": "DES",
      "traits": [
        "Leve",
        "Arremesso",
        "Perfurante"
      ]
    }
  },
  {
    "id": "manual_weapon_tridente_curto",
    "name": "Tridente Curto",
    "itemType": "Arma",
    "subcategory": "Lanças Menores",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 7. Família — Habilidade de Família — Mão Rápida: você recebe +5 no Acerto com ataques de arremesso feitos com Lanças Menores. Habilidades individuais: Prender. Em Sucesso Ótimo, o alvo perde 3 m de Movimento por 2 turnos. Rasgar e Segurar. Em acerto, o alvo sofre -5 de defesa e Esquiva até o inicio do seu próximo turno.",
    "weaponData": {
      "damage": "1d4",
      "damageType": "Perfurante",
      "range": "Corpo a corpo / arremesso 6/18 m",
      "attr": "FOR",
      "traits": [
        "Arremesso",
        "Perfurante",
        "Gancho"
      ]
    }
  },
  {
    "id": "manual_weapon_lanca_longa",
    "name": "Lança Longa",
    "itemType": "Arma",
    "subcategory": "Lanças Grandes",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 8. Família — Habilidade de Família — Alcance de Linha: inimigos que entram em adjacência com você durante o turno deles sofrem -10 no primeiro ataque corpo a corpo contra você até o fim do turno. Habilidades individuais: Aparar Investida. +10 no Acerto contra alvo que correu 6 m em linha reta antes de atacar você na rodada atual. Ponta de Guarda. Receba +5 no Ataque de Oportunidade feito com ela.",
    "weaponData": {
      "damage": "1d6",
      "damageType": "Perfurante",
      "range": "Corpo a corpo / 3 m",
      "attr": "FOR",
      "traits": [
        "Versátil",
        "Alcance",
        "Perfurante",
        "Longa"
      ]
    }
  },
  {
    "id": "manual_weapon_pique",
    "name": "Pique",
    "itemType": "Arma",
    "subcategory": "Lanças Grandes",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 10. Família — Habilidade de Família — Alcance de Linha: inimigos que entram em adjacência com você durante o turno deles sofrem -10 no primeiro ataque corpo a corpo contra você até o fim do turno. Habilidades individuais: Parede de Pontas. Se não se mover, recebe +5 de Defesa Total contra corpo a corpo. Fincar Solo. O primeiro inimigo que entrar no seu alcance perde 3m de Movimento.",
    "weaponData": {
      "damage": "1d8",
      "damageType": "Perfurante",
      "range": "Corpo a corpo / 3 m",
      "attr": "FOR",
      "traits": [
        "Pesada",
        "Alcance",
        "Duas Mãos",
        "Perfurante",
        "Longa"
      ]
    }
  },
  {
    "id": "manual_weapon_alabarda",
    "name": "Alabarda",
    "itemType": "Arma",
    "subcategory": "Lanças Grandes",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 10. Família — Habilidade de Família — Alcance de Linha: inimigos que entram em adjacência com você durante o turno deles sofrem -10 no primeiro ataque corpo a corpo contra você até o fim do turno. Habilidades individuais: Gancho de Queda. Em acerto otimo, tente derrubar sem ação extra. Abrir Guarda. Em acerto, o alvo sofre -5 na Defesa Total até o fim da rodada.",
    "weaponData": {
      "damage": "1d8",
      "damageType": "Cortante",
      "range": "Corpo a corpo / 3 m",
      "attr": "FOR",
      "traits": [
        "Pesada",
        "Alcance",
        "Duas Mãos",
        "Cortante",
        "Gancho",
        "Longa"
      ]
    }
  },
  {
    "id": "manual_weapon_glaive",
    "name": "Glaive",
    "itemType": "Arma",
    "subcategory": "Lanças Grandes",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 10. Família — Habilidade de Família — Alcance de Linha: inimigos que entram em adjacência com você durante o turno deles sofrem -10 no primeiro ataque corpo a corpo contra você até o fim do turno. Habilidades individuais: Corte de Alcance. Ataque dois inimigos adjacentes entre si com desvantagem. Redemoinho. Seu ataque de oportunnidade pode acertar um inimigo adicional adjacente ao alvo original, xaso a defesa do novo alvo seja igual ou inferior ao primeiro.",
    "weaponData": {
      "damage": "1d8",
      "damageType": "Cortante",
      "range": "Corpo a corpo / 3 m",
      "attr": "FOR",
      "traits": [
        "Pesada",
        "Alcance",
        "Duas Mãos",
        "Cortante",
        "Longa"
      ]
    }
  },
  {
    "id": "manual_weapon_tridente_de_guerra",
    "name": "Tridente de Guerra",
    "itemType": "Arma",
    "subcategory": "Lanças Grandes",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 9. Família — Habilidade de Família — Alcance de Linha: inimigos que entram em adjacência com você durante o turno deles sofrem -10 no primeiro ataque corpo a corpo contra você até o fim do turno. Habilidades individuais: Prender Firme. Em Sucesso Ótimo, o alvo perde 3 m de Movimento por 3 turnos. Travar Guarda. Em acerto, o alvo sofre -1d4 na Defesa Total até o inicio de seu proximo turno.",
    "weaponData": {
      "damage": "1d6",
      "damageType": "Perfurante",
      "range": "Corpo a corpo / 3 m",
      "attr": "FOR",
      "traits": [
        "Versátil",
        "Alcance",
        "Perfurante",
        "Gancho",
        "Longa"
      ]
    }
  },
  {
    "id": "manual_weapon_lanca_de_cavalaria",
    "name": "Lança de Cavalaria",
    "itemType": "Arma",
    "subcategory": "Lanças Enormes",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 12. Família — Habilidade de Família — Carga Montada: quando ataca montado após mover pelo menos 6 m em linha reta, recebe +5 no Acerto e +2 de dano. Habilidades individuais: Perfuração de Investida. Se montadado, ignore 2 de RD. Ímpeto Contínuo. Após acertar estando montadado, mova mais 3 m.",
    "weaponData": {
      "damage": "1d10",
      "damageType": "Perfurante",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Enorme",
        "Montada",
        "Duas Mãos",
        "Perfurante"
      ]
    }
  },
  {
    "id": "manual_weapon_lanca_de_investida",
    "name": "Lança de Investida",
    "itemType": "Arma",
    "subcategory": "Lanças Enormes",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 11. Família — Habilidade de Família — Carga Montada: quando ataca montado após mover pelo menos 6 m em linha reta, recebe +5 no Acerto e +2 de dano. Habilidades individuais: Passagem Fatal. Se acertar em carga, o alvo sofre -5 na Defesa Total até o fim da rodada. Cravar e Arrastar. Em acerto estando montado, empurre o alvo 1,5 m para cada 6m que se deslocou em linha reta antes de acertar.",
    "weaponData": {
      "damage": "1d8",
      "damageType": "Perfurante",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Enorme",
        "Montada",
        "Duas Mãos",
        "Perfurante"
      ]
    }
  },
  {
    "id": "manual_weapon_lanca_de_torneio",
    "name": "Lança de Torneio",
    "itemType": "Arma",
    "subcategory": "Lanças Enormes",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 11. Família — Habilidade de Família — Carga Montada: quando ataca montado após mover pelo menos 6 m em linha reta, recebe +5 no Acerto e +2 de dano. Habilidades individuais: Derrubar da Sela. Em Sucesso Ótimo contra alvo montado, tente desmontá-lo sem ação extra. Justa Limpa. +10 no Acerto contra alvo montado.",
    "weaponData": {
      "damage": "1d8",
      "damageType": "Perfurante",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Enorme",
        "Montada",
        "Duas Mãos",
        "Perfurante"
      ]
    }
  },
  {
    "id": "manual_weapon_machadinha",
    "name": "Machadinha",
    "itemType": "Arma",
    "subcategory": "Machados Menores",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 6. Família — Habilidade de Família — Corte de Voo: quando arremessa um Machado Menor, você recebe +5 no Acerto nesse ataque. Habilidades individuais: Arremesso Cruel. Se arremessar e acertar, cause +1 de dano fixo. Eixo Certeiro. Ignore meia cobertura em arremessos.",
    "weaponData": {
      "damage": "1d4",
      "damageType": "Cortante",
      "range": "Corpo a corpo / arremesso 6/18 m",
      "attr": "DES",
      "traits": [
        "Leve",
        "Arremesso",
        "Cortante"
      ]
    }
  },
  {
    "id": "manual_weapon_machado_de_mao",
    "name": "Machado de Mão",
    "itemType": "Arma",
    "subcategory": "Machados Menores",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 6. Família — Habilidade de Família — Corte de Voo: quando arremessa um Machado Menor, você recebe +5 no Acerto nesse ataque. Habilidades individuais: Talho Curto. +5 no Acerto contra quem você já feriu na rodada. Corte no Pulso. Em acerto, o alvo sofre -5 no próximo ataque.",
    "weaponData": {
      "damage": "1d4",
      "damageType": "Cortante",
      "range": "Corpo a corpo",
      "attr": "DES",
      "traits": [
        "Leve",
        "Cortante"
      ]
    }
  },
  {
    "id": "manual_weapon_machado_de_caca",
    "name": "Machado de Caça",
    "itemType": "Arma",
    "subcategory": "Machados Menores",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 6. Família — Habilidade de Família — Corte de Voo: quando arremessa um Machado Menor, você recebe +5 no Acerto nesse ataque. Habilidades individuais: Abate Rápido. +1 de dano contra criaturas pequenas, feras ou alvo caído. Sangue na Trilha. +5 no Acerto contra alvo com metade da Vida ou menos.",
    "weaponData": {
      "damage": "1d4",
      "damageType": "Cortante",
      "range": "Corpo a corpo",
      "attr": "DES",
      "traits": [
        "Leve",
        "Cortante"
      ]
    }
  },
  {
    "id": "manual_weapon_machado_de_guerra",
    "name": "Machado de Guerra",
    "itemType": "Arma",
    "subcategory": "Machados Grandes",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 8. Família — Habilidade de Família — Mordida: ao causar dano que atravesse RD, aplique +1d4 dano. Habilidades individuais: Fenda. Em acerto normal, ignore 1 de RD, mínimo 0. Talho de Guarda. Em acerto, o alvo sofre -5 na Defesa até o fim da rodada.",
    "weaponData": {
      "damage": "1d6",
      "damageType": "Cortante",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Versátil",
        "Cortante"
      ]
    }
  },
  {
    "id": "manual_weapon_machado_barbado",
    "name": "Machado Barbado",
    "itemType": "Arma",
    "subcategory": "Machados Grandes",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 10. Família — Habilidade de Família — Mordida: ao causar dano que atravesse RD, aplique +1d4 dano. Habilidades individuais: Puxar Escudo. Em acerto, o alvo sofre -5 na Defesa Total até o fim da rodada. Gancho de Guarda. +10 no Acerto contra alvo usando escudo.",
    "weaponData": {
      "damage": "1d8",
      "damageType": "Cortante",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Pesada",
        "Gancho",
        "Cortante",
        "Longa"
      ]
    }
  },
  {
    "id": "manual_weapon_machado_de_batalha",
    "name": "Machado de Batalha",
    "itemType": "Arma",
    "subcategory": "Machados Grandes",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 9. Família — Habilidade de Família — Mordida: ao causar dano que atravesse RD, aplique +1d4 dano. Habilidades individuais: Racha Elmo. Em Sucesso Ótimo, cause +1 de dano fixo. Braço Comprido. +5 no Acerto se atacou após mover ao menos 3 m em linha.",
    "weaponData": {
      "damage": "1d8",
      "damageType": "Cortante",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Versátil",
        "Brutal",
        "Cortante"
      ]
    }
  },
  {
    "id": "manual_weapon_machado_colossal",
    "name": "Machado Colossal",
    "itemType": "Arma",
    "subcategory": "Machados Colossais",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 13. Família — Habilidade de Família — Fenda Brutal: quando uma arma desta família atravessa RD, aplique +1d6 de dano. Habilidades individuais: Abate Pesado. Se errar, o alvo recebe -5 de Defesa contra seu próximo ataque até você acertar, esse bonus sempre soma os erros anteriores. Partir Armadura. Ignore 2 de RD.",
    "weaponData": {
      "damage": "1d10+1",
      "damageType": "Cortante",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Enorme",
        "Duas Mãos",
        "Brutal",
        "Cortante",
        "Longa"
      ]
    }
  },
  {
    "id": "manual_weapon_machado_de_cerco",
    "name": "Machado de Cerco",
    "itemType": "Arma",
    "subcategory": "Machados Colossais",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 14. Família — Habilidade de Família — Fenda Brutal: quando uma arma desta família atravessa RD, aplique +1d6 de dano. Habilidades individuais: Quebra-Pedra. Contra objeto, cobertura ou escudo, cause +3 de dano fixo. Abrir Brecha. Em acerto, um aliado recebe +5 no Acerto contra o mesmo alvo até o inicio de seu proximo turno",
    "weaponData": {
      "damage": "2d6",
      "damageType": "Contundente",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Enorme",
        "Duas Mãos",
        "Brutal",
        "Contundente",
        "Longa"
      ]
    }
  },
  {
    "id": "manual_weapon_machado_do_carrasco",
    "name": "Machado do Carrasco",
    "itemType": "Arma",
    "subcategory": "Machados Colossais",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 13. Família — Habilidade de Família — Fenda Brutal: quando uma arma desta família atravessa RD, aplique +1d6 de dano. Habilidades individuais: Execução. Contra alvo caído, preso ou inconsciente, receba +10 no Acerto. Ceifar Tendão. Em Sucesso Ótimo, o alvo perde 3 m de Movimento por 2 turnos.",
    "weaponData": {
      "damage": "2d4+2",
      "damageType": "Cortante",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Enorme",
        "Duas Mãos",
        "Brutal",
        "Cortante",
        "Longa"
      ]
    }
  },
  {
    "id": "manual_weapon_clava",
    "name": "Clava",
    "itemType": "Arma",
    "subcategory": "Martelos Menores",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 5. Família — Habilidade de Família — Quebra-Guarda: em Sucesso Ótimo, além de ignorar RD, o alvo sofre -5 na Defesa Total até o inicio de seu proximo turno. Habilidades individuais: Pancada Torta. Em acerto, o alvo sofre -5 no próximo ataque corpo a corpo. Bruto de Rua. +5 no Acerto contra alvo caído ou agarrado.",
    "weaponData": {
      "damage": "1d4",
      "damageType": "Contundente",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Contundente"
      ]
    }
  },
  {
    "id": "manual_weapon_maca",
    "name": "Maça",
    "itemType": "Arma",
    "subcategory": "Martelos Menores",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 7. Família — Habilidade de Família — Quebra-Guarda: em Sucesso Ótimo, além de ignorar RD, o alvo sofre -5 na Defesa Total até o inicio de seu proximo turno. Habilidades individuais: Esmagar. +1 de dano fixo contra armaduras com RD. Abalar Braço. Em acerto, o alvo sofre -5 no próximo ataque com arma.",
    "weaponData": {
      "damage": "1d6",
      "damageType": "Contundente",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Contundente"
      ]
    }
  },
  {
    "id": "manual_weapon_martelo_leve",
    "name": "Martelo Leve",
    "itemType": "Arma",
    "subcategory": "Martelos Menores",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 6. Família — Habilidade de Família — Quebra-Guarda: em Sucesso Ótimo, além de ignorar RD, o alvo sofre -5 na Defesa Total até o inicio de seu proximo turno. Habilidades individuais: Golpe Seco. Em acerto, +1 de dano fixo contra escudo ou armadura. Quebra-Dedos. Em Sucesso Ótimo, o alvo derruba um item leve na mão.",
    "weaponData": {
      "damage": "1d4",
      "damageType": "Contundente",
      "range": "Corpo a corpo",
      "attr": "DES",
      "traits": [
        "Leve",
        "Contundente"
      ]
    }
  },
  {
    "id": "manual_weapon_martelo_de_guerra",
    "name": "Martelo de Guerra",
    "itemType": "Arma",
    "subcategory": "Martelos Grandes",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 8. Família — Habilidade de Família — Rachadura: quando você obtém Sucesso Ótimo com um Martelo Grande, o alvo recebe Fraturado 1. Habilidades individuais: Empunhadura de Guerra. Se usado com 2 mãos, recebe +2 de dano. Braço Morto. Em acerto, o alvo sofre -5 no próximo ataque.",
    "weaponData": {
      "damage": "1d6",
      "damageType": "Contundente",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Versátil",
        "Contundente"
      ]
    }
  },
  {
    "id": "manual_weapon_maca_pesada",
    "name": "Maça Pesada",
    "itemType": "Arma",
    "subcategory": "Martelos Grandes",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 9. Família — Habilidade de Família — Rachadura: quando você obtém Sucesso Ótimo com um Martelo Grande, o alvo recebe Fraturado 1. Habilidades individuais: Amassar. +1 de dano fixo contra alvos de armadura média ou pesada. Esmagar Guarda. Em acerto, o alvo sofre -5 na Defesa Total até o inicia de sua proxima rodada.",
    "weaponData": {
      "damage": "1d8",
      "damageType": "Contundente",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Pesada",
        "Contundente"
      ]
    }
  },
  {
    "id": "manual_weapon_porrete_pesado",
    "name": "Porrete Pesado",
    "itemType": "Arma",
    "subcategory": "Martelos Grandes",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 8. Família — Habilidade de Família — Rachadura: quando você obtém Sucesso Ótimo com um Martelo Grande, o alvo recebe Fraturado 1. Habilidades individuais: Atordoar Forte. 1 vez por combate, em acerto que cause dano, o alvo sofre -15 no próximo ataque. Pancada Surda. Em sucesso otimo o alvo perde a reação até o inicio do próximo turno.",
    "weaponData": {
      "damage": "1d6",
      "damageType": "Contundente",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Duas Mãos",
        "Contundente"
      ]
    }
  },
  {
    "id": "manual_weapon_malho_militar",
    "name": "Malho Militar",
    "itemType": "Arma",
    "subcategory": "Martelos Grandes",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 9. Família — Habilidade de Família — Rachadura: quando você obtém Sucesso Ótimo com um Martelo Grande, o alvo recebe Fraturado 1. Habilidades individuais: Pancada de Linha. Se o alvo estiver usando escudo, receba +10 no Acerto. Impacto no Peito. Em acerto, empurre o alvo 1,5 m.",
    "weaponData": {
      "damage": "1d8",
      "damageType": "Contundente",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Pesada",
        "Duas Mãos",
        "Contundente"
      ]
    }
  },
  {
    "id": "manual_weapon_martelo_colossal",
    "name": "Martelo Colossal",
    "itemType": "Arma",
    "subcategory": "Martelos Colossais",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 13. Família — Habilidade de Família — Impacto de Cerco: antes de rolar o ataque, declare -20 no Acerto. Se acertar, cause +1 passo de dano. Habilidades individuais: Onda de Choque. Se derrubar um alvo a 0 HP, inimigos adjacentes sofrem -5 na Defesa Total até o inicio de seu proximo turno. Abalo Brutal. Em acerto, o alvo sofre -10 no próximo ataque.",
    "weaponData": {
      "damage": "2d6",
      "damageType": "Contundente",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Enorme",
        "Duas Mãos",
        "Brutal",
        "Contundente",
        "Longa"
      ]
    }
  },
  {
    "id": "manual_weapon_malho_de_guerra",
    "name": "Malho de Guerra",
    "itemType": "Arma",
    "subcategory": "Martelos Colossais",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 14. Família — Habilidade de Família — Impacto de Cerco: antes de rolar o ataque, declare -20 no Acerto. Se acertar, cause +1 passo de dano. Habilidades individuais: Quebra-Ossos. Em acerto, o alvo sofre -3 m de Movimento por 1 turno. Quebra de Linha. Em acerto, o alvo perde a reação até o próximo turno.",
    "weaponData": {
      "damage": "2d4+2",
      "damageType": "Contundente",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Enorme",
        "Duas Mãos",
        "Brutal",
        "Contundente",
        "Longa"
      ]
    }
  },
  {
    "id": "manual_weapon_quebra_portes",
    "name": "Quebra-Portes",
    "itemType": "Arma",
    "subcategory": "Martelos Colossais",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "HP da arma: 15. Família — Habilidade de Família — Impacto de Cerco: antes de rolar o ataque, declare -20 no Acerto. Se acertar, cause +1 passo de dano. Habilidades individuais: Cerco Vivo. Contra porta, muralha frágil, barricada ou escudo, cause +3 de dano fixo. Colapso de Guarda. Contra alvo com escudo ou armadura pesada, em acerto ele sofre -5 na Defesa até o fim da cena.",
    "weaponData": {
      "damage": "2d6",
      "damageType": "Contundente",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": [
        "Enorme",
        "Duas Mãos",
        "Brutal",
        "Contundente",
        "Longa"
      ]
    }
  },
  {
    "id": "manual_weapon_arco_curto",
    "name": "Arco Curto",
    "itemType": "Arma",
    "subcategory": "Arcos",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Família — Habilidade de Família — Tensão: se você não se mover no turno, recebe +5 no Acerto com o disparo do arco. Habilidades individuais: Caçador em Movimento. Se você se moveu até metade do deslocamento neste turno, recebe +10 no Acerto no primeiro disparo com o arco curto. Tiro de sequencia. Para cada disparo além do primeiro que voce fizer durante seu turno, adidcione +2 de dano.",
    "weaponData": {
      "damage": "1d6 + 1",
      "damageType": "—",
      "range": "18/54 m",
      "attr": "DES",
      "traits": [
        "Duas Mãos",
        "Munição"
      ]
    }
  },
  {
    "id": "manual_weapon_arco_longo",
    "name": "Arco Longo",
    "itemType": "Arma",
    "subcategory": "Arcos",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Família — Habilidade de Família — Tensão: se você não se mover no turno, recebe +5 no Acerto com o disparo do arco. Habilidades individuais: Tiro Longo. Ignore a primeira penalidade de distância. Flecha Tensa. Se não se moveu, cause +2 de dano fixo.",
    "weaponData": {
      "damage": "2d4 + 1",
      "damageType": "—",
      "range": "30/90 m",
      "attr": "DES",
      "traits": [
        "Pesada",
        "Duas Mãos",
        "Munição",
        "Precisa"
      ]
    }
  },
  {
    "id": "manual_weapon_arco_composto",
    "name": "Arco Composto",
    "itemType": "Arma",
    "subcategory": "Arcos",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Família — Habilidade de Família — Tensão: se você não se mover no turno, recebe +5 no Acerto com o disparo do arco. Habilidades individuais: Potência. +2 de dano fixo no disparo na primeira faixa de alcance. Perfuração Tensa. Se não se moveu, ignore 2 de RD.",
    "weaponData": {
      "damage": "2d4",
      "damageType": "—",
      "range": "24/72 m",
      "attr": "DES",
      "traits": [
        "Pesada",
        "Duas Mãos",
        "Munição",
        "Brutal"
      ]
    }
  },
  {
    "id": "manual_weapon_besta_de_mao",
    "name": "Besta de Mão",
    "itemType": "Arma",
    "subcategory": "Bestas",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Família — Habilidade de Família — Disparo Estável: ignore penalidades leves por ambiente turbulento, vento ruim, apoio precário ou postura desconfortável ao disparar uma besta. Habilidades individuais: Oculta. +10 para esconder sob capa ou roupa e sacar discretamente. Disparo de Manga. +5 no Acerto se sacada no turno.",
    "weaponData": {
      "damage": "1d6 + 1",
      "damageType": "—",
      "range": "9/27 m",
      "attr": "DES",
      "traits": [
        "Leve",
        "Munição",
        "Recarregar",
        "Oculta"
      ]
    }
  },
  {
    "id": "manual_weapon_besta_leve",
    "name": "Besta Leve",
    "itemType": "Arma",
    "subcategory": "Bestas",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Família — Habilidade de Família — Disparo Estável: ignore penalidades leves por ambiente turbulento, vento ruim, apoio precário ou postura desconfortável ao disparar uma besta. Habilidades individuais: Perfuração. Em acerto, a RD aplicada é reduzida em 1, mínimo 0. Apoio Firme. Se não se moveu, receba +5 no Acerto.",
    "weaponData": {
      "damage": "2d4",
      "damageType": "Perfurante",
      "range": "18/54 m",
      "attr": "DES",
      "traits": [
        "Duas Mãos",
        "Munição",
        "Recarregar",
        "Perfurante"
      ]
    }
  },
  {
    "id": "manual_weapon_besta_pesada",
    "name": "Besta Pesada",
    "itemType": "Arma",
    "subcategory": "Bestas",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Família — Habilidade de Família — Disparo Estável: ignore penalidades leves por ambiente turbulento, vento ruim, apoio precário ou postura desconfortável ao disparar uma besta. Habilidades individuais: Cravar. Em Sucesso Ótimo, além de ignorar RD, cause 1d4 de dano. Rajada de Virotes. A curta distância, após mirar, receba +5 no Acerto.",
    "weaponData": {
      "damage": "2d6",
      "damageType": "Perfurante",
      "range": "24/72 m",
      "attr": "DES",
      "traits": [
        "Pesada",
        "Duas Mãos",
        "Munição",
        "Recarregar",
        "Perfurante"
      ]
    }
  },
  {
    "id": "manual_weapon_besta_de_repeticao",
    "name": "Besta de Repetição",
    "itemType": "Arma",
    "subcategory": "Bestas",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Família — Habilidade de Família — Disparo Estável: ignore penalidades leves por ambiente turbulento, vento ruim, apoio precário ou postura desconfortável ao disparar uma besta. Habilidades individuais: Tambor de Virotes. O primeiro disparo após recarregar recebe +5 no Acerto. Saturação. Se acertar dois disparos no mesmo alvo na rodada, ele perde 3 m de Movimento até o fim do próximo turno.",
    "weaponData": {
      "damage": "1d8",
      "damageType": "—",
      "range": "18/54 m",
      "attr": "DES",
      "traits": [
        "Duas Mãos",
        "Munição",
        "Recarregar"
      ]
    }
  },
  {
    "id": "manual_weapon_rifle_de_caca",
    "name": "Rifle de Caça",
    "itemType": "Arma",
    "subcategory": "Fogo Longo",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Família — Habilidade de Família — Mira Fria: se você não se moveu no turno e fez apenas 1 ataque, recebe +5 no Acerto. Se também usar a Ação Rápida para Mirar, o bônus sobe para +10. Habilidades individuais: Abate Limpo. +2 de dano contra alvo sem cobertura. Mira de Caçador. +5 no Acerto contra fera, alvo isolado ou alvo que ainda não percebeu você.",
    "weaponData": {
      "damage": "1d10",
      "damageType": "—",
      "range": "30/90 m",
      "attr": "DES",
      "traits": [
        "Precisa",
        "Munição",
        "Recarregar"
      ]
    }
  },
  {
    "id": "manual_weapon_rifle_longo",
    "name": "Rifle Longo",
    "itemType": "Arma",
    "subcategory": "Fogo Longo",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Família — Habilidade de Família — Mira Fria: se você não se moveu no turno e fez apenas 1 ataque, recebe +5 no Acerto. Se também usar a Ação Rápida para Mirar, o bônus sobe para +10. Habilidades individuais: Linha de Horizonte. Ignore a primeira penalidade de distância. Posto de Tiro. Se não se moveu, receba +5 adicional no Acerto.",
    "weaponData": {
      "damage": "1d10+1",
      "damageType": "—",
      "range": "45/135 m",
      "attr": "DES",
      "traits": [
        "Pesada",
        "Precisa",
        "Munição",
        "Recarregar"
      ]
    }
  },
  {
    "id": "manual_weapon_mosquete_raiado",
    "name": "Mosquete Raiado",
    "itemType": "Arma",
    "subcategory": "Fogo Longo",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Família — Habilidade de Família — Mira Fria: se você não se moveu no turno e fez apenas 1 ataque, recebe +5 no Acerto. Se também usar a Ação Rápida para Mirar, o bônus sobe para +10. Habilidades individuais: Impacto Profundo. Ignore 1 de RD. Tiro de Parada. Em acerto, o alvo perde 3 m de Movimento.",
    "weaponData": {
      "damage": "1d12",
      "damageType": "—",
      "range": "36/108 m",
      "attr": "DES",
      "traits": [
        "Pesada",
        "Precisa",
        "Munição",
        "Recarregar"
      ]
    }
  },
  {
    "id": "manual_weapon_carabina_de_precisao",
    "name": "Carabina de Precisão",
    "itemType": "Arma",
    "subcategory": "Fogo Longo",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Família — Habilidade de Família — Mira Fria: se você não se moveu no turno e fez apenas 1 ataque, recebe +5 no Acerto. Se também usar a Ação Rápida para Mirar, o bônus sobe para +10. Habilidades individuais: Gatilho Fino. Se você mirou neste turno, recebe +5 adicional no Acerto. Mirar Fresta. Ignore meia cobertura.",
    "weaponData": {
      "damage": "1d8+1",
      "damageType": "—",
      "range": "24/72 m",
      "attr": "DES",
      "traits": [
        "Precisa",
        "Munição",
        "Recarregar"
      ]
    }
  },
  {
    "id": "manual_weapon_pistola",
    "name": "Pistola",
    "itemType": "Arma",
    "subcategory": "Fogo Curto",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Família — Habilidade de Família — Saque Rápido: 1 vez por rodada, sacar uma arma de Fogo Curto pode ser feito como parte do ataque, sem gastar Ação Rápida. Habilidades individuais: Tiro Seco. +5 no Acerto a até 6 m. Tiro de Reação. +1d4 de dano contra alvo a até 6m.",
    "weaponData": {
      "damage": "1d8",
      "damageType": "—",
      "range": "12/36 m",
      "attr": "DES",
      "traits": [
        "Munição",
        "Recarregar",
        "Oculta"
      ]
    }
  },
  {
    "id": "manual_weapon_revolver",
    "name": "Revólver",
    "itemType": "Arma",
    "subcategory": "Fogo Curto",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Família — Habilidade de Família — Saque Rápido: 1 vez por rodada, sacar uma arma de Fogo Curto pode ser feito como parte do ataque, sem gastar Ação Rápida. Habilidades individuais: Câmara Giratória. 1 vez por cena, faça um segundo disparo sem sofrer a primeira penalidade de ataques múltiplos. Pressão de Tambor. Em acerto, o alvo sofre -5 no próximo ataque.",
    "weaponData": {
      "damage": "1d8+1",
      "damageType": "—",
      "range": "15/45 m",
      "attr": "DES",
      "traits": [
        "Munição",
        "Precisa"
      ]
    }
  },
  {
    "id": "manual_weapon_pistola_pesada",
    "name": "Pistola Pesada",
    "itemType": "Arma",
    "subcategory": "Fogo Curto",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Família — Habilidade de Família — Saque Rápido: 1 vez por rodada, sacar uma arma de Fogo Curto pode ser feito como parte do ataque, sem gastar Ação Rápida. Habilidades individuais: Recuo Cruel. Em acerto, +2 de dano fixo. Impacto Seco. Em acerto, o alvo sofre -5 no próximo ataque à distância.",
    "weaponData": {
      "damage": "1d10",
      "damageType": "—",
      "range": "12/36 m",
      "attr": "DES",
      "traits": [
        "Brutal",
        "Munição",
        "Recarregar"
      ]
    }
  },
  {
    "id": "manual_weapon_escopeta",
    "name": "Escopeta",
    "itemType": "Arma",
    "subcategory": "Fogo Curto",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Família — Habilidade de Família — Saque Rápido: 1 vez por rodada, sacar uma arma de Fogo Curto pode ser feito como parte do ataque, sem gastar Ação Rápida. Habilidades individuais: Carga Fechada. A até 3 m, cause +2 de dano fixo. Varrer Corredor. Ignore meia cobertura contra até dois alvos muito próximos entre si, com desvantagem.",
    "weaponData": {
      "damage": "2d6",
      "damageType": "—",
      "range": "6/18 m",
      "attr": "DES",
      "traits": [
        "Dispersão",
        "Munição",
        "Recarregar",
        "Brutal"
      ]
    }
  },
  {
    "id": "manual_weapon_bacamarte",
    "name": "Bacamarte",
    "itemType": "Arma",
    "subcategory": "Fogo Curto",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Família — Habilidade de Família — Saque Rápido: 1 vez por rodada, sacar uma arma de Fogo Curto pode ser feito como parte do ataque, sem gastar Ação Rápida. Habilidades individuais: Nuvem de Ferro. Em erro crítico, a arma emperra; em troca, recebe 1 passo de dano. Estouro Selvagem. A até 3 m, ignore 2 de RD.",
    "weaponData": {
      "damage": "2d8",
      "damageType": "—",
      "range": "6/18 m",
      "attr": "DES",
      "traits": [
        "Dispersão",
        "Munição",
        "Recarregar",
        "Instável"
      ]
    }
  },
  {
    "id": "manual_weapon_metralhadora_leve",
    "name": "Metralhadora Leve",
    "itemType": "Arma",
    "subcategory": "Fogo Curto",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Família — Habilidade de Família — Saque Rápido: 1 vez por rodada, sacar uma arma de Fogo Curto pode ser feito como parte do ataque, sem gastar Ação Rápida. Habilidades individuais: Supressão. Se acertar uma rajada, o alvo perde 3 m de Movimento. Cabeça Baixa. Alvos atingidos por sua rajada sofrem -5 no primeiro ataque até o fim do próximo turno.",
    "weaponData": {
      "damage": "1d8",
      "damageType": "—",
      "range": "24/72 m",
      "attr": "DES",
      "traits": [
        "Munição",
        "Automática",
        "Pesada"
      ]
    }
  },
  {
    "id": "manual_weapon_escopeta_serrada",
    "name": "Escopeta Serrada",
    "itemType": "Arma",
    "subcategory": "Fogo Curto",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Família — Habilidade de Família — Saque Rápido: 1 vez por rodada, sacar uma arma de Fogo Curto pode ser feito como parte do ataque, sem gastar Ação Rápida. Habilidades individuais: Explosão de Bolso. +10 no Acerto a até 1,5 m. Mão Oculta. +10 para esconder sob capa ou sobretudo.",
    "weaponData": {
      "damage": "2d6",
      "damageType": "—",
      "range": "3/9 m",
      "attr": "DES",
      "traits": [
        "Leve",
        "Dispersão",
        "Munição",
        "Recarregar",
        "Oculta"
      ]
    }
  },
  {
    "id": "manual_armor_acolchoada",
    "name": "Acolchoada",
    "itemType": "Armadura",
    "subcategory": "Armadura Leve",
    "price": "10 PP",
    "weight": "—",
    "charges": "—",
    "notes": "FOR mínima: 0. HP da armadura: 5. RD afeta: Impacto; Corte. Penalidades: Furtividade -5.",
    "armorData": {
      "defBonus": 7,
      "rd": 1,
      "initPenalty": 0,
      "movePenalty": 0,
      "stealthPenalty": -5.0
    }
  },
  {
    "id": "manual_armor_couro",
    "name": "Couro",
    "itemType": "Armadura",
    "subcategory": "Armadura Leve",
    "price": "2 PO",
    "weight": "—",
    "charges": "—",
    "notes": "FOR mínima: 0. HP da armadura: 6. RD afeta: Impacto; Perfuração. Penalidades: —.",
    "armorData": {
      "defBonus": 7,
      "rd": 2,
      "initPenalty": 0,
      "movePenalty": 0,
      "stealthPenalty": 0
    }
  },
  {
    "id": "manual_armor_couro_batido",
    "name": "Couro Batido",
    "itemType": "Armadura",
    "subcategory": "Armadura Leve",
    "price": "6 PO",
    "weight": "—",
    "charges": "—",
    "notes": "FOR mínima: 10. HP da armadura: 7. RD afeta: Perfuração. Penalidades: —.",
    "armorData": {
      "defBonus": 7,
      "rd": 3,
      "initPenalty": 0,
      "movePenalty": 0,
      "stealthPenalty": 0
    }
  },
  {
    "id": "manual_armor_camisa_de_tiras",
    "name": "Camisa de Tiras",
    "itemType": "Armadura",
    "subcategory": "Armadura Leve",
    "price": "4 PO",
    "weight": "—",
    "charges": "—",
    "notes": "FOR mínima: 5. HP da armadura: 5. RD afeta: Impacto. Penalidades: Furtividade -3.",
    "armorData": {
      "defBonus": 6,
      "rd": 1,
      "initPenalty": 0,
      "movePenalty": 0,
      "stealthPenalty": -3.0
    }
  },
  {
    "id": "manual_armor_couraca_de_cacador",
    "name": "Couraça de Caçador",
    "itemType": "Armadura",
    "subcategory": "Armadura Leve",
    "price": "15 PO",
    "weight": "—",
    "charges": "—",
    "notes": "FOR mínima: 8. HP da armadura: 6. RD afeta: Impacto; Perfuração. Penalidades: Movimento -0,5 m.",
    "armorData": {
      "defBonus": 8,
      "rd": 2,
      "initPenalty": 0,
      "movePenalty": -0.5,
      "stealthPenalty": 0
    }
  },
  {
    "id": "manual_armor_camisao_de_malha",
    "name": "Camisão de Malha",
    "itemType": "Armadura",
    "subcategory": "Armadura Média",
    "price": "12 PO",
    "weight": "—",
    "charges": "—",
    "notes": "FOR mínima: 25. HP da armadura: 7. RD afeta: Corte; Perfuração. Penalidades: Movimento -1,5 m, Iniciativa -10.",
    "armorData": {
      "defBonus": 9,
      "rd": 1,
      "initPenalty": -10.0,
      "movePenalty": -1.5,
      "stealthPenalty": 0
    }
  },
  {
    "id": "manual_armor_cota_de_escamas",
    "name": "Cota de Escamas",
    "itemType": "Armadura",
    "subcategory": "Armadura Média",
    "price": "10 PO",
    "weight": "—",
    "charges": "—",
    "notes": "FOR mínima: 30. HP da armadura: 8. RD afeta: Corte; Perfuração. Penalidades: Furtividade -10, Movimento -1,5 m, Iniciativa -10.",
    "armorData": {
      "defBonus": 10,
      "rd": 2,
      "initPenalty": -10.0,
      "movePenalty": -1.5,
      "stealthPenalty": -10.0
    }
  },
  {
    "id": "manual_armor_meia_placa",
    "name": "Meia-Placa",
    "itemType": "Armadura",
    "subcategory": "Armadura Média",
    "price": "120 PO",
    "weight": "—",
    "charges": "—",
    "notes": "FOR mínima: 40. HP da armadura: 9. RD afeta: Corte; Perfuração. Penalidades: Furtividade -10, Movimento -1,5 m, Iniciativa -10.",
    "armorData": {
      "defBonus": 10,
      "rd": 2,
      "initPenalty": -10.0,
      "movePenalty": -1.5,
      "stealthPenalty": -10.0
    }
  },
  {
    "id": "manual_armor_brigantina_leve",
    "name": "Brigantina Leve",
    "itemType": "Armadura",
    "subcategory": "Armadura Média",
    "price": "30 PO",
    "weight": "—",
    "charges": "—",
    "notes": "FOR mínima: 20. HP da armadura: 8. RD afeta: Corte; Impacto. Penalidades: Furtividade -7, Movimento -1,0 m.",
    "armorData": {
      "defBonus": 11,
      "rd": 2,
      "initPenalty": 0,
      "movePenalty": -1.0,
      "stealthPenalty": -7.0
    }
  },
  {
    "id": "manual_armor_colete_reforcado",
    "name": "Colete Reforçado",
    "itemType": "Armadura",
    "subcategory": "Armadura Média",
    "price": "25 PO",
    "weight": "—",
    "charges": "—",
    "notes": "FOR mínima: 18. HP da armadura: 9. RD afeta: Impacto; Perfuração. Penalidades: Furtividade -8.",
    "armorData": {
      "defBonus": 9,
      "rd": 3,
      "initPenalty": 0,
      "movePenalty": 0,
      "stealthPenalty": -8.0
    }
  },
  {
    "id": "manual_armor_cota_de_aneis",
    "name": "Cota de Anéis",
    "itemType": "Armadura",
    "subcategory": "Armadura Pesada",
    "price": "8 PO",
    "weight": "—",
    "charges": "—",
    "notes": "FOR mínima: 35. HP da armadura: 10. RD afeta: Corte; Perfuração. Penalidades: Furtividade -10, Movimento -1,5 m, Iniciativa -15.",
    "armorData": {
      "defBonus": 12,
      "rd": 3,
      "initPenalty": -15.0,
      "movePenalty": -1.5,
      "stealthPenalty": -10.0
    }
  },
  {
    "id": "manual_armor_cota_de_malha",
    "name": "Cota de Malha",
    "itemType": "Armadura",
    "subcategory": "Armadura Pesada",
    "price": "25 PO",
    "weight": "—",
    "charges": "—",
    "notes": "FOR mínima: 45. HP da armadura: 11. RD afeta: Corte; Perfuração. Penalidades: Furtividade -10, Movimento -1,5 m, Iniciativa -15.",
    "armorData": {
      "defBonus": 12,
      "rd": 3,
      "initPenalty": -15.0,
      "movePenalty": -1.5,
      "stealthPenalty": -10.0
    }
  },
  {
    "id": "manual_armor_talas",
    "name": "Talas",
    "itemType": "Armadura",
    "subcategory": "Armadura Pesada",
    "price": "80 PO",
    "weight": "—",
    "charges": "—",
    "notes": "FOR mínima: 55. HP da armadura: 13. RD afeta: Corte; Perfuração. Penalidades: Furtividade -15, Movimento -1,5 m, Iniciativa -15.",
    "armorData": {
      "defBonus": 13,
      "rd": 4,
      "initPenalty": -15.0,
      "movePenalty": -1.5,
      "stealthPenalty": -15.0
    }
  },
  {
    "id": "manual_armor_placas",
    "name": "Placas",
    "itemType": "Armadura",
    "subcategory": "Armadura Pesada",
    "price": "600 PO",
    "weight": "—",
    "charges": "—",
    "notes": "FOR mínima: 65. HP da armadura: 15. RD afeta: Corte; Perfuração. Penalidades: Furtividade -15, Movimento -1,5 m, Iniciativa -15.",
    "armorData": {
      "defBonus": 15,
      "rd": 5,
      "initPenalty": -15.0,
      "movePenalty": -1.5,
      "stealthPenalty": -15.0
    }
  },
  {
    "id": "manual_armor_meia_placa_pesada",
    "name": "Meia-Placa Pesada",
    "itemType": "Armadura",
    "subcategory": "Armadura Pesada",
    "price": "150 PO",
    "weight": "—",
    "charges": "—",
    "notes": "FOR mínima: 50. HP da armadura: 12. RD afeta: Corte; Impacto. Penalidades: Furtividade -12, Movimento -1,5 m.",
    "armorData": {
      "defBonus": 14,
      "rd": 4,
      "initPenalty": 0,
      "movePenalty": -1.5,
      "stealthPenalty": -12.0
    }
  },
  {
    "id": "manual_shield_escudo_comum",
    "name": "Escudo Comum",
    "itemType": "Escudo",
    "subcategory": "Escudo",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Escudo Comum; RD: +2; Reação de Escudo (20+): +10 Defesa Extra. Cobrir Aliado (40+): Quando um aliado ao seu lado for atacado, você pode usar sua Reação nele. O aliado recebe a Defesa completa do Escudo.",
    "shieldData": {
      "defBonus": 0,
      "blockReaction": "+10 Defesa Extra.",
      "familyAbility": "Guarda Fechada (20+): +10 em testes para resistir a empurrão, desarme, derrubar ou avanços agressivos quando uma Reação de Escudo erra.",
      "movePenalty": 0
    }
  },
  {
    "id": "manual_shield_escudo_de_torre",
    "name": "Escudo de Torre",
    "itemType": "Escudo",
    "subcategory": "Escudo",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Escudo de Torre; RD: +3; Reação de Escudo (20+): +15 Defesa Extra. Muralha Móvel (40+): Ação Rápida, no seu turno: finque ou posicione o escudo para criar meia cobertura atrás dele, se houver espaço e postura adequados. um aliado de tamanho semelhante ou menor pode se posicionar junto a voce.",
    "shieldData": {
      "defBonus": 0,
      "blockReaction": "+15 Defesa Extra.",
      "familyAbility": "Guarda Fechada (20+): +10 em testes para resistir a empurrão, desarme, derrubar ou avanços agressivos quando uma Reação de Escudo erra.",
      "movePenalty": 0
    }
  },
  {
    "id": "manual_shield_broquel",
    "name": "Broquel",
    "itemType": "Escudo",
    "subcategory": "Escudo",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Broquel; RD: +1; Reação de Escudo (20+): +7 Defesa Extra. Aparar e Revidar (40+): Se o ataque errar por causa do bônus do broquel, você pode fazer 1 ataque imediato com arma de uma mão ou desarmado contra o atacante.",
    "shieldData": {
      "defBonus": 0,
      "blockReaction": "+7 Defesa Extra.",
      "familyAbility": "Guarda Fechada (20+): +10 em testes para resistir a empurrão, desarme, derrubar ou avanços agressivos quando uma Reação de Escudo erra.",
      "movePenalty": 0
    }
  },
  {
    "id": "manual_shield_escudo_de_assalto",
    "name": "Escudo de Assalto",
    "itemType": "Escudo",
    "subcategory": "Escudo",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Escudo de Assalto; RD: +2; Reação de Escudo (20+): +8 Defesa Extra. Avanço Brutal (40+) Quando você usar sua Reação de Escudo contra um ataque corpo a corpo realizado por um inimigo de tamnhano semelhante ou menor que o seu, e o ataque errar, você pode empurrar o inimigo 1,5 m, se houver espaço. Se empurrar, o inimigo sofre -5 na Defesa até o começo do próximo turno dele.",
    "shieldData": {
      "defBonus": 0,
      "blockReaction": "+8 Defesa Extra.",
      "familyAbility": "Guarda Fechada (20+): +10 em testes para resistir a empurrão, desarme, derrubar ou avanços agressivos quando uma Reação de Escudo erra.",
      "movePenalty": 0
    }
  },
  {
    "id": "manual_shield_escudo_de_duelo",
    "name": "Escudo de Duelo",
    "itemType": "Escudo",
    "subcategory": "Escudo",
    "price": "—",
    "weight": "—",
    "charges": "—",
    "notes": "Escudo de Duelo; RD: +2; Reação de Escudo (20+): +10 Defesa Extra. Prender a Lâmina (40+): Se um ataque corpo a corpo direcionado a voce errar, voce pode usar sua reacao, o atacante sofre -10 no próximo ataque contra você até o fim do próximo turno dele. Condições; As condições abaixo seguem a lógica já usada em Cicatrizes: algumas são binárias, enquanto outras possuem níveis. Regra Geral; • Uma condição com níveis sobe para o próximo estágio se for aplicada novamente, salvo quando a origem disser o contrário. • Efeitos da mesma condição não se acumulam em paralelo; use apenas o nível mais alto. • Se uma condição com níveis for reduzida a 0, ela termina. • Quando uma condição impedir movimento, a criatura ainda pode falar, olhar ao redor ou largar itens, a menos que a própria condição diga o contrário. Condições",
    "shieldData": {
      "defBonus": 0,
      "blockReaction": "+10 Defesa Extra.",
      "familyAbility": "Guarda Fechada (20+): +10 em testes para resistir a empurrão, desarme, derrubar ou avanços agressivos quando uma Reação de Escudo erra.",
      "movePenalty": 0
    }
  },
  {
    "id": "manual_item_flecha_de_prata_velada",
    "name": "Flecha de Prata Velada",
    "itemType": "Geral",
    "subcategory": "Combate • Uso único",
    "price": "12 PO",
    "weight": "0,1 kg",
    "charges": "Uso único",
    "notes": "Munição • Combate, Relíquia • Uso único; Uma flecha com ponta de prata pura e pequenas inscrições em seu encaixe. Quando atinge uma criatura, manifesta por um instante a silhueta real de seres incorpóreos, ocultos ou deformados por magia. • O ataque pode atingir criaturas incorpóreas ou quase incorpóreas. • Contra Encarnados e necróticos, causa +5 de dano, independentemente de RD ou imunidades. • Após o ataque, a flecha perde o encanto e não pode ser recuperada como munição mágica."
  },
  {
    "id": "manual_item_virote_de_alhahi",
    "name": "Virote de Alhahí",
    "itemType": "Geral",
    "subcategory": "Combate • Uso único",
    "price": "18 PO",
    "weight": "0,2 kg",
    "charges": "Uso único",
    "notes": "Munição • Combate, Relíquia • Uso único; Um virote de besta revestida com fragmentos de Âmbar de Sangue. Ao perfurar carne viva, o mineral absorve uma pequena quantidade de sangue e se parte. • Só pode afetar um alvo capaz de sangrar. • Se causar dano, o alvo recebe a condição Sangrando 1 por 1 minuto. • Se o alvo já estiver Sangrando, em vez disso recebe -5% em seu próximo teste de Vigor."
  },
  {
    "id": "manual_item_frasco_de_bruma",
    "name": "Frasco de Bruma",
    "itemType": "Geral",
    "subcategory": "Suporte • Uso único",
    "price": "12 PO",
    "weight": "0,4 kg",
    "charges": "Uso único",
    "notes": "Arremessável • Suporte, Aventura, Relíquia • Uso único; Ao se quebrar, o frasco libera uma névoa espessa e fria, presa dentro dele por uma runa de Moldar. • Cria uma área com 9 metros de névoa no ponto de impacto até o fim da cena ou até ser dissipada. • Criaturas dentro da área sofrem as penalidades normais para enxergar através de fumaça, névoa ou escuridão parcial, o testes precisam ser feitos para encontrar qualquer coisa na nevoa. • Ventos intensos ou magia apropriada dissipam a névoa."
  },
  {
    "id": "manual_item_ampola_de_cinzas_silenciosas",
    "name": "Ampola de Cinzas Silenciosas",
    "itemType": "Geral",
    "subcategory": "Suporte • Uso único",
    "price": "10 PO",
    "weight": "0,2 kg",
    "charges": "Uso único",
    "notes": "Arremessável • Suporte, Relíquia • Uso único; Uma ampola de vidro preenchida por cinzas rúnicas. Ao atingir uma superfície, as cinzas apagam sons breves e abafam passos. • Ao ser quebrada, reduz drasticamente o som produzido em uma área pequena durante 1 turno. • Testes realizados para ouvir conversas, passos ou objetos dentro da área são feitos com desvantagem durante esse período."
  },
  {
    "id": "manual_item_vela_da_vigilia_morta",
    "name": "Vela da Vigília Morta",
    "itemType": "Geral",
    "subcategory": "Aventura • Uso único",
    "price": "10 PO",
    "weight": "0,1 kg",
    "charges": "Uso único",
    "notes": "Suporte, Aventura, Relíquia • Uso único; Uma vela pálida feita para vigílias em criptas e ruínas. Sua chama reage à presença de mortos que não descansam. • Enquanto estiver acesa, a chama se inclina na direção do morto-vivo, necrótico ou lodo negro mais próximo dentro de alcance curto. • A vela queima por 1 hora e não revela distância exata, quantidade ou identidade da presença detectada."
  },
  {
    "id": "manual_item_selo_de_porta_fechada",
    "name": "Selo de Porta Fechada",
    "itemType": "Geral",
    "subcategory": "Aventura • Uso único",
    "price": "12 PO",
    "weight": "—",
    "charges": "Uso único",
    "notes": "Suporte, Aventura, Relíquia • Uso único; Um pequeno selo de cera dourada que endurece sobre fechaduras, baús, cartas ou portões. • Ao ser aplicado, o objeto não pode ser aberto sem quebrar o selo ou desfazer a magia; • Se o selo for rompido, derretido ou removido, ele perde suas propriedades mágicas. Itens Recarregáveis"
  },
  {
    "id": "manual_item_adaga_da_faisca",
    "name": "Adaga da Faísca",
    "itemType": "Arma",
    "subcategory": "Combate • Recarregável",
    "price": "175 PO",
    "weight": "0,5 kg",
    "charges": "Recarregável",
    "notes": "Adaga • Combate, Relíquia • Recarregável; Uma adaga de aço com um pequeno cristal arcano instalado no pomo. A bateria absorve calor e luz de fontes intensas, como fogueiras, brasas e magias de fogo. • Ativação: antes de realizar um ataque, gaste 1 carga. • O ataque recebe um efeito de fogo no menor grau permitido pela magia armazenada. • A magia armazenada causa 2d4 de dano de fogo extra, mesmo que erre o ataque. • A carga pode ser recomposta expondo o cristal à energia do sigilo correspondente e realizando o encanto de recarga, ou deixando a lamina em uma fonte ed fogo forte por pelo menos uma hora.",
    "weaponData": {
      "damage": "1d4",
      "damageType": "—",
      "range": "Corpo a corpo / arremesso 6/18 m",
      "attr": "DES",
      "traits": ["Leve", "Fina", "Arremesso", "Oculta"]
    }
  },
  {
    "id": "manual_item_maca_de_eco",
    "name": "Maça de Eco",
    "itemType": "Arma",
    "subcategory": "Combate • Recarregável",
    "price": "225 PO",
    "weight": "2,5 kg",
    "charges": "Recarregável",
    "notes": "Maça ou Martelo • Combate, Relíquia • Recarregável; Uma arma de impacto com cavidade interna tres gemas de ressonância. Ao acertar, ela libera uma onda curta de força. • Ativação: após acertar um ataque corpo a corpo, gaste 1 carga. • O alvo deve realizar um teste de atletismo. Em falha, é empurrado de 1,5m se for grande, ou 3m se for medio ou menor, atingir uma parede solida causa 1d6 de dano. • O item deve ser carregado com sigilos de som.",
    "weaponData": {
      "damage": "1d6",
      "damageType": "Contundente",
      "range": "Corpo a corpo",
      "attr": "FOR",
      "traits": ["Contundente"]
    }
  },
  {
    "id": "manual_item_cetro_de_ouro_prudente",
    "name": "Cetro de Ouro Prudente",
    "itemType": "Geral",
    "subcategory": "Suporte • Recarregável",
    "price": "200 PO",
    "weight": "1 kg",
    "charges": "Recarregável",
    "notes": "Cetro ou Varinha • Suporte, Relíquia • Recarregável; Um foco de ouro com uma unica bateria de cristal arcano. Ele armazena uma magia de proteção de alcance e duração reduzidos. • Ativação: gaste 1 carga para conjurar a magia defensiva armazenada sobre si mesmo ou um alvo ao alcance reduzido. • Durante um minuto, o usuario recebe 10 de RD que somem ao receber dano. • O item deve ser recarregado com sigilos de vento."
  },
  {
    "id": "manual_item_lanterna_de_ambar_rubro",
    "name": "Lanterna de Âmbar Rubro",
    "itemType": "Geral",
    "subcategory": "Aventura • Recarregável",
    "price": "125 PO",
    "weight": "1 kg",
    "charges": "Recarregável",
    "notes": "Lanterna • Aventura, Relíquia • Recarregável; Uma lanterna cuja lente contém lascas de Âmbar de Sangue. Sua luz reage à presença de sangue recente. • Ativação: gaste 1 carga para iluminar uma área pequena durante uma hora. • Enquanto estiver ativa, manchas, rastros e respingos de sangue dentro da luz tornam-se visíveis, mesmo quando parcialmente ocultos por poeira, pouca luz ou recentemente limpo. • A lanterna não identifica a origem do sangue nem revela criaturas invisíveis por si só. • O item precisa de 20ML de sangue para ser recarregado, ou 1HP de uma criatura."
  },
  {
    "id": "manual_item_mascara_do_sussurro_preso",
    "name": "Máscara do Sussurro Preso",
    "itemType": "Geral",
    "subcategory": "Suporte • Recarregável",
    "price": "125 PO",
    "weight": "0,5 kg",
    "charges": "Recarregável",
    "notes": "Máscara • Suporte, Aventura, Relíquia • Recarregável; Uma máscara de couro e prata com gema arcana próxima à boca. Ela retém e reproduz um único sussurro. • Ativação: gaste 1 carga para gravar uma frase curta ou reproduzir a última frase armazenada. • A voz reproduzida não imita perfeitamente uma pessoa e não obriga ninguém a acreditar que ela é verdadeira. • O alcance da gravação e o mesmo da audio do usuario. • A propria frase armazenaada ja carrega a joia."
  },
  {
    "id": "manual_item_escudo_da_reacao_solar",
    "name": "Escudo da Reação Solar",
    "itemType": "Escudo",
    "subcategory": "Combate • Recarregável",
    "price": "250 PO",
    "weight": "4 kg",
    "charges": "Recarregável",
    "notes": "Escudo • Combate, Relíquia • Recarregável; Um escudo de aço com anéis de prata e duas gemas arcanas embutidas. O encanto só desperta no instante em que o portador é atingido. • Ativação: como reação a um ataque que você possa ver, gaste 1 carga. • Você recebe a proteção unica para aquele ataque, raios de luz absorvem o impacto, voce recebe 5 de RD cotra aquele ataque. • As gemas se recarregam com 5 horas de sol exposto. Itens Permanentes"
  },
  {
    "id": "manual_item_espada_do_juramento_dourado",
    "name": "Espada do Juramento Dourado",
    "itemType": "Arma",
    "subcategory": "Combate • Permanente",
    "price": "750 PO",
    "weight": "1 kg",
    "charges": "Permanente",
    "notes": "Espada • Combate, Relíquia • Permanente; Uma espada de ouro endurecido e prata, usada por guardiões que selam um juramento antes da batalha. • Ao ser empunhada, o portador escolhe uma criatura visível e declara um juramento simples contra ou a favor dela, como impedir sua fuga, proteger uma pessoa ou derrotá-la. • Enquanto agir diretamente em favor desse juramento, a arma recebe +1 de dano e +5% de Acerto. • Se o portador agir conscientemente contra o juramento, os bônus da arma permanecem inativos até o fim da cena.",
    "weaponData": {
      "damage": "",
      "damageType": "",
      "range": "",
      "attr": "FOR",
      "traits": []
    }
  },
  {
    "id": "manual_item_lanca_da_ultima_luz",
    "name": "Lança da Última Luz",
    "itemType": "Arma",
    "subcategory": "Combate • Permanente",
    "price": "900 PO",
    "weight": "2 kg",
    "charges": "Permanente",
    "notes": "Lança • Combate, Relíquia • Permanente; Uma lança de prata dourada cujo brilho só desperta diante do sobrenatural. • Quando usada contra Encarnados, necróticos ou criaturas incorpóreas, ela emite luz fraca em alcance curto. • O brilho não causa dano por si só, mas impede que a criatura atingida se beneficie de escuridão comum para se esconder do portador até o início do próximo turno dele.",
    "weaponData": {
      "damage": "",
      "damageType": "",
      "range": "",
      "attr": "FOR",
      "traits": []
    }
  },
  {
    "id": "manual_item_besta_da_penitencia_rubra",
    "name": "Besta da Penitência Rubra",
    "itemType": "Arma",
    "subcategory": "Combate • Permanente",
    "price": "1.100 PO",
    "weight": "4 kg",
    "charges": "Permanente",
    "notes": "Besta • Combate, Relíquia • Permanente; Uma besta de ouro e aço, com canaletas de Âmbar de Sangue ao longo do trilho. • Quando uma munição disparada por ela causar dano a uma criatura capaz de sangrar, a besta recebe +5% de Acerto para o próximo ataque realizado contra essa criatura durante 1 minuto. • O bônus pode acumular até +15%. Ao errar um ataque contra outro alvo, todos os acúmulos desaparecem.",
    "weaponData": {
      "damage": "",
      "damageType": "",
      "range": "",
      "attr": "FOR",
      "traits": []
    }
  },
  {
    "id": "manual_item_elmo_do_olhar_desvelado",
    "name": "Elmo do Olhar Desvelado",
    "itemType": "Geral",
    "subcategory": "Suporte • Permanente",
    "price": "750 PO",
    "weight": "2 kg",
    "charges": "Permanente",
    "notes": "Elmo • Suporte, Relíquia • Permanente; Um elmo de prata com uma fina lâmina de ouro sobre a viseira. Seus olhos rúnicos vibram diante de alterações que tentam se passar por realidade. • O usuário recebe vantagem em testes para perceber ilusões, disfarces mágicos, possessões ou alterações sobrenaturais que estejam ao seu alcance de percepção. • O elmo revela indícios, rachaduras e inconsistências; ele não informa automaticamente qual magia está em vigor nem quem a conjurou."
  },
  {
    "id": "manual_item_botas_do_passo_velado",
    "name": "Botas do Passo Velado",
    "itemType": "Geral",
    "subcategory": "Aventura • Permanente",
    "price": "500 PO",
    "weight": "1,5 kg",
    "charges": "Permanente",
    "notes": "Botas • Aventura, Relíquia • Permanente; Botas de couro escuro, presas por fivelas de prata. Elas não tornam ninguém invisível; apenas apagam a certeza de onde o usuário pisou. • Uma vez por turno, o usuário pode reduzir o som de seus próprios passos durante um deslocamento de até 9 metros. • Esse efeito não apaga marcas físicas, não elimina ruídos de armadura pesada e não funciona enquanto o usuário estiver correndo, caindo ou atravessando materiais barulhentos."
  },
  {
    "id": "manual_item_anel_do_folego_selado",
    "name": "Anel do Fôlego Selado",
    "itemType": "Geral",
    "subcategory": "Suporte • Permanente",
    "price": "300 PO",
    "weight": "—",
    "charges": "Permanente",
    "notes": "Anel • Suporte, Relíquia • Permanente; Um anel de ouro sem gema, com a inscrição de um pulmão fechado. Ele estabiliza a respiração em condições que normalmente a interromperiam. • O usuário pode prender a respiração pelo dobro do tempo normal. • Uma vez por cena, pode ignorar a primeira penalidade causada por fumaça, gás, poeira ou falta de ar por 1 turno."
  },
  {
    "id": "manual_item_anel_do_veu_breve",
    "name": "Anel do Véu Breve",
    "itemType": "Geral",
    "subcategory": "Suporte • Permanente",
    "price": "750 PO",
    "weight": "—",
    "charges": "Permanente",
    "notes": "Anel • Suporte, Relíquia • Permanente; Um anel de prata fosca que dobra a luz ao redor da mão de seu portador quando ativado. • Uma vez por cena, o usuário pode ficar parcialmente oculto até o início de seu próximo turno, desde que permaneça imóvel ou se mova no máximo 3 metros. • O efeito termina se o usuário atacar, conjurar uma magia ofensiva ou sofrer dano. • Este efeito não torna o usuário impossível de perceber."
  },
  {
    "id": "manual_item_cetro_de_magilumn_fracionado",
    "name": "Cetro de Magílumn Fracionado",
    "itemType": "Geral",
    "subcategory": "Suporte • Permanente",
    "price": "2.500 PO",
    "weight": "1 kg",
    "charges": "Permanente",
    "notes": "Cetro • Suporte, Relíquia • Permanente; Um cetro de ouro com fragmento de Magílumn selado em prata. Ele não aumenta uma magia inteira; apenas sustenta uma parte mínima e constante dela. • Escolha, na criação, uma magia ofensiva ou de invocação com todos os seus fatores reduzidos ao mínimo possível. • O cetro permite utilizar apenas essa versão reduzida da magia. • Magias ofensivas e de invocação utilizadas por meio do foco contam como +1/4 de PPD ou CCD, conforme a propriedade do Magílumn. • Voce pode manter Esta magia por um tempo indeterminado, mas apenas um efeito por vez."
  },
  {
    "id": "manual_item_varinha_do_objeto_docil",
    "name": "Varinha do Objeto Dócil",
    "itemType": "Geral",
    "subcategory": "Aventura • Permanente",
    "price": "400 PO",
    "weight": "0,2 kg",
    "charges": "Permanente",
    "notes": "Varinha • Suporte, Aventura, Relíquia • Permanente; Uma pequena varinha de ouro e prata feita para tarefas delicadas, não para combate. • Escolha um objeto medio ou menor não empunhado e visível. A varinha pode movê-lo até 9 metros. • O objeto não pode ser arremessado para causar dano, arrancado da mão de uma criatura ou movido através de obstáculos sólidos."
  },
  {
    "id": "manual_item_broche_do_rastro_antigo",
    "name": "Broche do Rastro Antigo",
    "itemType": "Geral",
    "subcategory": "Aventura • Permanente",
    "price": "250 PO",
    "weight": "—",
    "charges": "Permanente",
    "notes": "Broche • Aventura, Relíquia • Permanente; Um broche de prata para exploradores, marcado por uma pequena rosa dos ventos. Ele responde ao toque do usuário quando este se perde em ruínas, cavernas ou regiões alteradas por magia. • Uma vez por cena, o usuário pode perguntar ao broche qual direção o levaria de volta ao último local onde descansou por pelo menos 1 hora. • O broche aponta uma direção aproximada e não revela distância, perigos, caminhos bloqueados ou rotas seguras."
  },
  {
    "id": "manual_item_lamina_do_nome",
    "name": "Lâmina do Nome",
    "itemType": "Arma",
    "subcategory": "Combate • Permanente",
    "price": "1.250 PO",
    "weight": "1,5 kg",
    "charges": "Permanente",
    "notes": "Espada • Combate, Relíquia • Permanente; Esta espada é criada para uma criatura, linhagem ou entidade específica. Durante sua forja, seu nome verdadeiro, título ritual ou marca é gravado entre as runas do encanto. • Escolha um alvo específico na criação: uma criatura nomeada, um tipo muito restrito de Encarnado ou uma entidade definida pelo mestre. • Contra o alvo escolhido, a arma ignora imunidades que impediriam dano mundano e recebe +2 de dano e +10% de Acerto. • Contra qualquer outro alvo, ela é apenas uma arma mundana de qualidade Ótima.",
    "weaponData": {
      "damage": "",
      "damageType": "",
      "range": "",
      "attr": "FOR",
      "traits": []
    }
  },
  {
    "id": "manual_item_corrente_do_retornado",
    "name": "Corrente do Retornado",
    "itemType": "Geral",
    "subcategory": "Suporte • Permanente",
    "price": "1.000 PO",
    "weight": "4 kg",
    "charges": "Permanente",
    "notes": "Corrente, Algema ou Grilhão • Suporte, Relíquia • Permanente; Uma corrente de prata feita para aprisionar algo que tenta abandonar o próprio corpo ou atravessar a matéria. • Quando aplicada a um Encarnado, necrótico ou criatura incorpórea imobilizada, ela impede que o alvo se torne incorpóreo, desapareça por teleporte ou atravesse matéria enquanto permanecer preso. • O item não imobiliza o alvo sozinho; ele exige que o usuário vença a criatura por meios normais antes de ser aplicado."
  },
  {
    "id": "manual_item_sino_da_vigilia_sem_sono",
    "name": "Sino da Vigília Sem Sono",
    "itemType": "Geral",
    "subcategory": "Aventura • Permanente",
    "price": "600 PO",
    "weight": "0,5 kg",
    "charges": "Permanente",
    "notes": "Sino • Suporte, Aventura, Relíquia • Permanente; Um sino pequeno de prata escurecida, usado em acampamentos erguidos em terras marcadas por mortos inquietos. • Quando tocado, o sino emite um som baixo que só pode ser ouvido por criaturas mundanas dentro de alcance curto. • Mortos-vivos, necróticos e Encarnados que entrarem nessa área fazem o som vibrar, alertando os portadores próximos. • O sino não revela número, posição ou identidade das criaturas detectadas."
  },
  {
    "id": "manual_item_calice_da_ultima_gota",
    "name": "Cálice da Última Gota",
    "itemType": "Geral",
    "subcategory": "Suporte • Permanente",
    "price": "750 PO",
    "weight": "0,5 kg",
    "charges": "Permanente",
    "notes": "Cálice • Suporte, Relíquia • Permanente; Um cálice de ouro com filamentos de Âmbar de Sangue. Foi feito para sobreviventes que aceitam pagar um preço para continuar em pé. • Uma vez por cena, um usuário capaz de sangrar pode derramar voluntariamente sangue suficiente para sofrer 1 de dano. • Até o fim da cena, recebe +1 de RD e vantagem em seu próximo teste de Vigor. • Se estiver sob a condição Sangrando, o cálice não pode ser usado."
  },
  {
    "id": "manual_item_manto_do_velorio_vazio",
    "name": "Manto do Velório Vazio",
    "itemType": "Geral",
    "subcategory": "Suporte • Permanente",
    "price": "600 PO",
    "weight": "2 kg",
    "charges": "Permanente",
    "notes": "Capa • Suporte, Aventura, Relíquia • Permanente; Uma capa preta costurada com fios de prata, usada por caçadores que precisam atravessar territórios dos mortos sem se confundir com eles. • Enquanto o usuário não atacar, não conjurar uma magia ofensiva e não carregar uma chama exposta, mortos-vivos e criaturas necróticas devem realizar um teste apropriado para percebê-lo como uma ameaça imediata. • Em caso de falha, a criatura ainda pode notar sua presença, mas tende a ignorá-lo até que ele interfira diretamente, se aproxime demais ou seja atacado."
  },
  {
    "id": "manual_item_lampada_de_vigilia",
    "name": "Lâmpada de Vigília",
    "itemType": "Geral",
    "subcategory": "Aventura • Permanente",
    "price": "20 PO",
    "weight": "1 kg",
    "charges": "Permanente",
    "notes": "Lanterna • Aventura, Suporte, Relíquia • Permanente; Uma lanterna de metal com detalhes em prata. Sua chama fria e constante não consome óleo nem precisa ser reacendida. • Ilumina uma área pequena enquanto estiver aberta. • A luz não produz fumaça, não pode incendiar materiais e não causa dano. • A chama se apaga quando a lanterna é fechada."
  },
  {
    "id": "manual_item_pedra_de_calor",
    "name": "Pedra de Calor",
    "itemType": "Geral",
    "subcategory": "Suporte • Permanente",
    "price": "10 PO",
    "weight": "1 kg",
    "charges": "Permanente",
    "notes": "Pedra aquecedora • Suporte, Aventura, Relíquia • Permanente; Uma pedra lisa que emite calor suficiente para aquecer mãos, secar roupas ou manter uma pequena refeição morna. • Produz calor baixo e constante em uma área muito pequena. • Não causa dano, não acende fogueiras, não derrete metal e não protege contra frio extremo."
  },
  {
    "id": "manual_item_chaveiro_das_coisas_perdidas",
    "name": "Chaveiro das Coisas Perdidas",
    "itemType": "Geral",
    "subcategory": "Aventura • Permanente",
    "price": "75 PO",
    "weight": "0,2 kg",
    "charges": "Permanente",
    "notes": "Argola com chaves • Aventura, Relíquia • Permanente; Um chaveiro de prata que conserva a lembrança de objetos pequenos deixados pelo usuário. • Uma vez por cena, o portador pode escolher um objeto pequeno que tenha tocado nas últimas 24 horas e perguntar se ele está a uma distância próxima, média ou longa. • O chaveiro não informa direção, não atravessa grandes distâncias e não localiza objetos protegidos por magia de ocultação. • Só pode manter a lembrança de um objeto por vez."
  },
  {
    "id": "manual_item_cantil_da_agua_clara",
    "name": "Cantil da Água Clara",
    "itemType": "Geral",
    "subcategory": "Suporte • Permanente",
    "price": "50 PO",
    "weight": "1 kg",
    "charges": "Permanente",
    "notes": "Cantil • Suporte, Aventura, Relíquia • Permanente; Um cantil com aro de prata. A água colocada em seu interior perde impurezas mundanas após permanecer nele por alguns minutos. • Purifica uma quantidade pequena de água comum. • Remove sujeira, gosto ruim e contaminações naturais simples. • Não neutraliza venenos mágicos, maldições, doenças sobrenaturais ou líquidos que não sejam água. Itens de Suporte; Itens de suporte são recursos de uso rápido, feitos para manter um grupo vivo, criar vantagens momentâneas ou transformar o terreno durante um confronto. A maior parte deles é mundana: poções, remédios, venenos, substâncias alquímicas, óleos, bombas e ferramentas preparadas. Salvo quando um item disser o contrário, usar um item de suporte exige 1 ação rapida, e aplicar o item em uma criatura adjacente exige 1 ação padrão. Um item consumido, arremessado ou aplicado é gasto ao final de seu uso."
  },
  {
    "id": "manual_item_pomada_anti_infeccao",
    "name": "Pomada Anti-Infecção",
    "itemType": "Geral",
    "subcategory": "Medicina • 4",
    "price": "8 PO",
    "weight": "0,5 kg",
    "charges": "4",
    "notes": "Suporte • Consumível • Aplicação; Gordura misturada com cinzas de runa. Cheira a podre, mas funciona. • Uso: 1 minuto para aplicar em uma criatura ou ferimento. • Efeito: durante 24 horas, o alvo recebe +15 em testes para resistir a venenos e doenças, além de +10 em testes de Medicina para tratar ferimentos sérios. • Falha: caso o alvo falhe no teste de Vigor exigido pela aplicação, sofre coceira e -5 em testes de Destreza por 1 hora. • Limite: a pomada não cura venenos, doenças ou infecções já existentes; ela apenas auxilia a preveni-los e tratá-los."
  },
  {
    "id": "manual_item_pocao_de_coagulante",
    "name": "Poção de Coagulante",
    "itemType": "Geral",
    "subcategory": "Cura • 1",
    "price": "30 PO",
    "weight": "0,2 kg",
    "charges": "1",
    "notes": "Suporte • Consumível • Ingestão • Raro; Sangue de draco diluído em vinho azedo. Coagula feridas como ferro. • Uso: 1 ação rapida para beber. • Efeito: o usuário recupera 1d10 PV imediatamente e não pode receber a condição Sangrando durante 1 hora. • Sucesso automático: se o usuário possuir Vigor 30 ou maior, não precisa realizar o teste de Vigor exigido pelo item. • Falha: em caso de falha no teste de Vigor, o usuário recupera apenas metade dos PV e sofre náusea, recebendo -10 em testes de Vigor por 10 minutos. • Limite: Para cada uso alem do primeiro, o jogador faz um segundo teste de vigor, em falha, seu sangue enrijece e reduz seu HP maximo em 1d6 por 1 dia, cada uso além do segundo acumula uma desvantage.."
  },
  {
    "id": "manual_item_elixir_de_ervas_runicas",
    "name": "Elixir de Ervas Rúnicas",
    "itemType": "Geral",
    "subcategory": "Cura • 2",
    "price": "50 PO",
    "weight": "0,3 kg",
    "charges": "2",
    "notes": "Suporte • Consumível • Ingestão • Incomum; Raízes de florestas amaldiçoadas, fervidas em crânios. É amargo como derrota. • Uso: 1 minuto para beber e permitir que o elixir faça efeito. • Efeito: o usuário recupera 3d6 PV, reduz sua Exaustão em 1 e recebe +15 em testes de Sobrevivência contra efeitos de clima por 24 horas. • Falha: em caso de falha no teste de Medicina exigido para preparar ou administrar o elixir, o usuário recebe +1 de Exaustão e não recupera PV. • Limite: o elixir não pode reduzir a Exaustão abaixo de 0 e cada criatura só pode receber seu benefício uma vez por descanso."
  },
  {
    "id": "manual_item_injetor_de_emergencia",
    "name": "Injetor de Emergência",
    "itemType": "Geral",
    "subcategory": "Medicina • 1",
    "price": "25 PO",
    "weight": "0,1 kg",
    "charges": "1",
    "notes": "Suporte • Consumível • Aplicação; Uma seringa de metal e vidro feita para manter alguém vivo quando já não consegue beber sozinho. • Uso: 1 ação rapida para aplicar em uma criatura adjacente, inclusive inconsciente. • Efeito: o alvo recupera 1d4 + 1 PV e pode realizar imediatamente um teste para encerrar a condição Sangrando. • Limite: se o alvo estiver com 0 PV, ele fica consciente, mas não pode realizar ações ou se mover até o início de seu próximo turno."
  },
  {
    "id": "manual_item_balsamo_de_coagulacao",
    "name": "Bálsamo de Coagulação",
    "itemType": "Geral",
    "subcategory": "Medicina • 2",
    "price": "12 PO",
    "weight": "0,2 kg",
    "charges": "2",
    "notes": "Suporte • Consumível • Aplicação; Uma pasta espessa que fecha cortes e reduz a perda de sangue. • Uso: 1 ação para aplicar em si mesmo ou em uma criatura adjacente. • Efeito: reduz a intensidade da condição Sangrando em 1. Se Sangrando chegar a 0, a condição termina. • Duração: caso o alvo volte a sofrer dano cortante ou perfurante antes do fim da cena, a primeira aplicação de Sangrando recebida por ele tem intensidade normal."
  },
  {
    "id": "manual_item_tonico_de_vigor",
    "name": "Tônico de Vigor",
    "itemType": "Geral",
    "subcategory": "Remédio • 1",
    "price": "20 PO",
    "weight": "0,2 kg",
    "charges": "1",
    "notes": "Suporte • Consumível • Ingestão; Um líquido amargo e espesso que acelera a recuperação do corpo por pouco tempo. • Uso: 1 ação. • Efeito: remove a penalidade causada por exaustão, fadiga ou cansaço comum até o fim da cena. • Custo: quando a cena terminar, o usuário sofre -25% em testes de Vigor até concluir um descanso de pelo menos 1 hora, caso ele tenha algum nivel de exaustao, o nivel sobe em 1."
  },
  {
    "id": "manual_item_antidoto_comum",
    "name": "Antídoto Comum",
    "itemType": "Geral",
    "subcategory": "Remédio • 1",
    "price": "15 PO",
    "weight": "0,1 kg",
    "charges": "1",
    "notes": "Suporte • Consumível • Ingestão ou Aplicação; Um pequeno frasco usado por apotecários contra toxinas conhecidas. • Uso: 1 ação. • Efeito: encerra um veneno mundano de intensidade comum que esteja afetando o alvo, ou concede vantagem no próximo teste para resistir a veneno até o fim da cena. • Limite: não neutraliza venenos mágicos, maldições, doenças sobrenaturais ou venenos de intensidade excepcional."
  },
  {
    "id": "manual_item_soro_contra_febre",
    "name": "Soro Contra Febre",
    "itemType": "Geral",
    "subcategory": "Remédio • 1",
    "price": "10 PO",
    "weight": "0,2 kg",
    "charges": "1",
    "notes": "Suporte • Consumível • Ingestão; Uma mistura de ervas, sais e destilados usada durante viagens longas e epidemias. • Uso: 1 ação; só pode ser usado fora de combate ou durante uma pausa de pelo menos 10 minutos. • Efeito: concede vantagem no próximo teste para resistir ou se recuperar de uma doença mundana. • Duração: 24 horas. Elixires de Combate"
  },
  {
    "id": "manual_item_elixir_do_braco_firme",
    "name": "Elixir do Braço Firme",
    "itemType": "Geral",
    "subcategory": "Combate • 1",
    "price": "20 PO",
    "weight": "0,2 kg",
    "charges": "1",
    "notes": "Suporte • Consumível • Ingestão; Uma bebida densa, preparada para arqueiros, atiradores e duelistas que precisam de estabilidade. • Uso: 1 ação rapida. • Efeito: recebe +10% de Acerto em ataques à distância. • Duração: 1 minuto. • Custo: sofre -2 metros de deslocamento durante o efeito."
  },
  {
    "id": "manual_item_elixir_da_muralha",
    "name": "Elixir da Muralha",
    "itemType": "Geral",
    "subcategory": "Combate • 1",
    "price": "25 PO",
    "weight": "0,2 kg",
    "charges": "1",
    "notes": "Suporte • Consumível • Ingestão; Um líquido pesado que torna o corpo lento, mas difícil de mover e ferir. • Uso: 1 ação rapida. • Efeito: recebe +2 de RD contra dano físico. • Duração: 1 minuto. • Custo: não pode realizar Corrida, Esquiva ou deslocamentos superiores a 3 metros durante o efeito."
  },
  {
    "id": "manual_item_elixir_do_predador",
    "name": "Elixir do Predador",
    "itemType": "Geral",
    "subcategory": "Combate • 1",
    "price": "25 PO",
    "weight": "0,2 kg",
    "charges": "1",
    "notes": "Suporte • Consumível • Ingestão; Uma dose escura que intensifica a agressividade. • Uso: 1 ação rapida. • Efeito: recebe +15% de Acerto em ataques corpo a corpo e +2 metros de deslocamento. • Duração: 1 minuto. • Custo: sofre -5 de Defesa durante o efeito."
  },
  {
    "id": "manual_item_elixir_da_passada_leve",
    "name": "Elixir da Passada Leve",
    "itemType": "Geral",
    "subcategory": "Combate • 1",
    "price": "20 PO",
    "weight": "0,2 kg",
    "charges": "1",
    "notes": "Suporte • Consumível • Ingestão; Um composto claro que deixa o corpo mais leve e alerta. • Uso: 1 ação. • Efeito: recebe +3 metros de deslocamento e vantagem em testes de Acrobacia ou Furtividade. • Duração: 5 minutos. • Custo: sofre +1 contra dano físico durante o efeito."
  },
  {
    "id": "manual_item_elixir_de_visao_noturna",
    "name": "Elixir de Visão Noturna",
    "itemType": "Geral",
    "subcategory": "Exploração • 1",
    "price": "30 PO",
    "weight": "0,2 kg",
    "charges": "1",
    "notes": "Suporte • Consumível • Ingestão; Uma infusão amarga que dilata as pupilas e aguça a percepção na escuridão. • Uso: 1 ação. • Efeito: ignora penalidades por escuridão parcial e recebe vantagem em testes para enxergar detalhes em baixa luz. • Duração: 1 hora. • Custo: sob luz solar direta, chama intensa ou clarão repentino, sofre -10% em Acerto e em testes de Percepção até o início do próximo turno."
  },
  {
    "id": "manual_item_elixir_da_respiracao_guardada",
    "name": "Elixir da Respiração Guardada",
    "itemType": "Geral",
    "subcategory": "Exploração • 1",
    "price": "20 PO",
    "weight": "0,2 kg",
    "charges": "1",
    "notes": "Suporte • Consumível • Ingestão; Um líquido mentolado que abre as vias respiratórias e retarda a necessidade de ar. • Uso: 1 ação. • Efeito: o usuário pode prender a respiração pelo dobro do tempo normal e recebe vantagem em testes contra fumaça, gás e mau cheiro. • Duração: 1 hora. • Custo: não concede proteção contra venenos, gases mágicos ou ambientes sem oxigênio por longos períodos. Venenos e Toxinas"
  },
  {
    "id": "manual_item_veneno_de_agulha_palida",
    "name": "Veneno de Agulha Pálida",
    "itemType": "Geral",
    "subcategory": "Veneno • 1",
    "price": "20 PO",
    "weight": "—",
    "charges": "1",
    "notes": "Suporte • Veneno • Aplicação em arma ou munição; Um veneno discreto feito para reduzir precisão, não matar. • Efeito: após sofrer dano da arma envenenada, o alvo realiza um teste de Vigor. • Falha: sofre -10% de Acerto até o fim de seu próximo turno. • Sucesso: sofre -5% de Acerto até o fim de seu próximo turno."
  },
  {
    "id": "manual_item_veneno_de_raiz_dormida",
    "name": "Veneno de Raiz Dormida",
    "itemType": "Geral",
    "subcategory": "Veneno • 1",
    "price": "25 PO",
    "weight": "—",
    "charges": "1",
    "notes": "Suporte • Veneno • Aplicação em arma ou munição; Uma toxina espessa que deixa músculos pesados e respostas lentas. • Efeito: após sofrer dano, o alvo realiza um teste de Vigor. • Falha: seu deslocamento é reduzido em 3 metros por 2 turnos. • Sucesso: seu deslocamento é reduzido em 1 metro até o fim do próximo turno."
  },
  {
    "id": "manual_item_veneno_de_sangria_negra",
    "name": "Veneno de Sangria Negra",
    "itemType": "Geral",
    "subcategory": "Veneno • 1",
    "price": "30 PO",
    "weight": "—",
    "charges": "1",
    "notes": "Suporte • Veneno • Aplicação em arma ou munição; Um composto corrosivo que impede a coagulação de ferimentos recentes. • Efeito: se a arma envenenada causar dano a uma criatura capaz de sangrar, o alvo realiza um teste de Vigor. • Falha: recebe Sangrando 1 por 1 minuto. • Sucesso: recebe Sangrando 1 até o início de seu próximo turno."
  },
  {
    "id": "manual_item_veneno_da_lingua_pesada",
    "name": "Veneno da Língua Pesada",
    "itemType": "Geral",
    "subcategory": "Veneno • 1",
    "price": "20 PO",
    "weight": "—",
    "charges": "1",
    "notes": "Suporte • Veneno • Ingestão; Um veneno incolor usado em bebidas e refeições. Seu principal efeito é roubar a fala e a firmeza da língua. • Uso: exige que a criatura ingira o veneno; os efeitos começam após 10 minutos. • Efeito: o alvo realiza um teste de Vigor. • Falha: não consegue falar frases completas e sofre desvantagem em testes sociais e em conjurações que exijam fala por 1 hora. • Sucesso: sofre -10% nesses testes por 10 minutos."
  },
  {
    "id": "manual_item_veneno_do_sono_branco",
    "name": "Veneno do Sono Branco",
    "itemType": "Geral",
    "subcategory": "Veneno • 1",
    "price": "60 PO",
    "weight": "0,1 kg",
    "charges": "1",
    "notes": "Suporte • Veneno • Ingestão ou Ferimento; Uma toxina rara, preparada para capturar alguém vivo. • Efeito: após ingerir o veneno ou sofrer dano de uma arma envenenada, o alvo realiza um teste de Vigor. • Falha: fica Sonolento por 3 turnos. Enquanto Sonolento, sofre -10% em Acerto, Defesa e testes de Percepção. • Falha critica ao fim do terceiro turno, fica inconsciente por 1 hora ou até receber dano. • Sucesso: sofre apenas -5% em Percepção até o fim da cena."
  },
  {
    "id": "manual_item_veneno_de_fogo_interno",
    "name": "Veneno de Fogo Interno",
    "itemType": "Geral",
    "subcategory": "Veneno • 1",
    "price": "45 PO",
    "weight": "0,1 kg",
    "charges": "1",
    "notes": "Suporte • Veneno • Aplicação em arma ou munição; Um veneno que provoca ardência, tosse e febre imediata. • Efeito: após sofrer dano, o alvo realiza um teste de Vigor. • Falha: sofre 1d6 de dano direto no início de cada um de seus próximos 2 turnos. • Sucesso: sofre 1d6 de dano direto uma única vez, no início de seu próximo turno. • Esse dano ignora RD, mas não pode reduzir o alvo a menos de 1 PV."
  },
  {
    "id": "manual_item_peconha_de_paralisia_curta",
    "name": "Peçonha de Paralisia Curta",
    "itemType": "Geral",
    "subcategory": "Veneno • 1",
    "price": "70 PO",
    "weight": "0,1 kg",
    "charges": "1",
    "notes": "Suporte • Veneno • Aplicação em arma ou munição; Uma substância cara, normalmente guardada para emboscadas decisivas. • Efeito: após sofrer dano, o alvo realiza um teste de Vigor. • Falha: fica Paralisado até o fim de seu próximo turno. Uma criatura Paralisada não pode se mover, usar reações ou realizar ataques físicos. • Sucesso: perde sua reação até o início de seu próximo turno. • Limite: criaturas Grandes ou maiores realizam o teste com vantagem."
  },
  {
    "id": "manual_item_veneno_de_wyvern",
    "name": "Veneno de Wyvern",
    "itemType": "Geral",
    "subcategory": "Veneno • 1",
    "price": "75 PO",
    "weight": "0,1 kg",
    "charges": "1",
    "notes": "Suporte • Veneno • Aplicação em Arma ou Munição; Extraído do ferrão de uma wyvern adulta, este veneno é espesso, escuro e quente ao toque. Ele se espalha rapidamente pelo sangue, causando febre, tremores e fraqueza muscular. • Uso: 1 ação para aplicar em uma arma ou em até 5 munições. • Efeito: quando a arma ou munição envenenada causar dano, o alvo deve realizar um teste de Vigor. • Falha: o alvo recebe a condição Envenenado por 1 minuto e 2d6 de imediato. • Sucesso: o alvo sofre metade do dano e recebe a condição Envenenado até o início de seu próximo turno. Utilitários Alquímicos"
  },
  {
    "id": "manual_item_bomba_de_fogo_alquimico",
    "name": "Bomba de Fogo Alquímico",
    "itemType": "Geral",
    "subcategory": "Arremessável • 1",
    "price": "20 PO",
    "weight": "0,5 kg",
    "charges": "1",
    "notes": "Suporte • Arremessável • Área; Um frasco de líquido inflamável que se espalha no impacto. • Uso: 1 ação para arremessar até 9 metros. • Área: raio de 3 metros no ponto de impacto. • Efeito: criaturas na área realizam um teste de esquiva. • Falha: sofrem 2d6 de dano de fogo e recebe queimado 1. • Sucesso: sofrem metade do dano e não ficam queimado. • Queimado 1: sofre 1 de dano de fogo no início do turno. Uma ação padrão é suficiente para apagar as chamas."
  },
  {
    "id": "manual_item_frasco_de_acido_mordente",
    "name": "Frasco de Ácido Mordente",
    "itemType": "Geral",
    "subcategory": "Arremessável • 1",
    "price": "25 PO",
    "weight": "0,5 kg",
    "charges": "1",
    "notes": "Suporte • Arremessável • Área; Um frasco de ácido usado para atravessar fechaduras, danificar equipamento e ferir criaturas protegidas. • Uso: 1 ação para arremessar até 6 metros. • Área: uma criatura ou objeto atingido; criaturas adjacentes não são afetadas. • Efeito: causa 1d6 de dano de ácido. • Adicional: contra um objeto inanimado, fechadura, corrente ou armadura, ignora 2 de RD. • Limite: não dissolve instantaneamente paredes, portas ou armaduras completas."
  },
  {
    "id": "manual_item_bomba_de_fumaca_cinzenta",
    "name": "Bomba de Fumaça Cinzenta",
    "itemType": "Geral",
    "subcategory": "Arremessável • 1",
    "price": "10 PO",
    "weight": "0,3 kg",
    "charges": "1",
    "notes": "Suporte • Arremessável • Área; Um frasco que libera fumaça espessa, usado para fuga, invasão ou proteção contra arqueiros. • Uso: 1 ação para arremessar até 9 metros. • Área: raio de 6 metros. • Duração: 1 minuto. • Efeito: a área fica sob fumaça densa. Ataques que atravessem a fumaça sofrem -20% de Acerto, e testes para enxergar criaturas dentro dela são feitos com desvantagem. • Ventos fortes dispersam a fumaça ao fim do turno."
  },
  {
    "id": "manual_item_frasco_de_cola_de_cacador",
    "name": "Frasco de Cola de Caçador",
    "itemType": "Geral",
    "subcategory": "Arremessável • 1",
    "price": "15 PO",
    "weight": "0,4 kg",
    "charges": "1",
    "notes": "Suporte • Arremessável • Área; Uma resina extremamente aderente usada para bloquear passagens ou reduzir a fuga de uma presa. • Uso: 1 ação para arremessar até 6 metros. • Área: quadrado de 1,5 metro ou uma criatura atingida diretamente. • Efeito no terreno: a área se torna difícil; atravessá-la custa o dobro do deslocamento até o fim da cena. • Efeito direto: a criatura atingida realiza um teste de esquiva. Em falha, tem seu deslocamento reduzido a 0 até gastar 1 ação para se soltar. • Criaturas Grandes ou maiores recebem vantagem nesse teste."
  },
  {
    "id": "manual_item_piche_de_escalada",
    "name": "Piche de Escalada",
    "itemType": "Geral",
    "subcategory": "Utilitário • 1",
    "price": "5 PO",
    "weight": "0,3 kg",
    "charges": "1",
    "notes": "Suporte • Consumível • Aplicação; Uma resina negra aplicada em mãos, botas ou ferramentas. • Uso: 1 ação fora de combate. • Efeito: recebe duas vantagens em seus próximos testes de escalada, agarrar uma superfície ou impedir que um objeto escorregue das mãos. • Custo: até lavar as mãos ou encerrar a cena, sofre -10% em testes que exijam destreza fina, como abrir fechaduras, escrever ou realizar gestos precisos."
  },
  {
    "id": "manual_item_po_de_clarao",
    "name": "Pó de Clarão",
    "itemType": "Geral",
    "subcategory": "Arremessável • 1",
    "price": "15 PO",
    "weight": "0,2 kg",
    "charges": "1",
    "notes": "Suporte • Arremessável • Área; Um invólucro de pó metálico que explode em luz intensa e ruído seco. • Uso: 1 ação para arremessar até 6 metros. • Área: raio de 3 metros. • Efeito: criaturas na área realizam um teste de Vigor ou Esquiva. • Falha: ficam Cego 1 até o fim do próximo turno e não podem usar reações até o início do turno seguinte. • Sucesso: sofrem -10% em Acerto até o fim do próximo turno. • Cego 1 : a criatura sofre desvantagem em ataques, Percepção visual, mira e qualquer tarefa que exija leitura fina, observação de detalhes ou noção exata de distância. -"
  },
  {
    "id": "manual_item_espinho_de_caltrop",
    "name": "Espinho de Caltrop",
    "itemType": "Geral",
    "subcategory": "Armadilha • 1 saco",
    "price": "3 PO",
    "weight": "1 kg",
    "charges": "1 saco",
    "notes": "Suporte • Arremessável • Área; Um saco de pequenos espinhos metálicos espalhados para impedir perseguições. • Uso: 1 ação para espalhar em uma área de 1,5 metro. • Duração: até ser removido. • Efeito: uma criatura que entre na área ou comece o turno nela realiza um teste de esquiva; • Falha: sofre 1d4 de dano de perfuração e tem o deslocamento reduzido em 3 metros até receber uma ação de tratamento ou até o fim da cena. • Sucesso: atravessa a área com metade do deslocamento. Tabelas de Referência: Itens e Serviços; Itens de Suporte"
  },
  {
    "id": "manual_ref_",
    "name": ":--",
    "itemType": "Geral",
    "subcategory": "Mundano • :--",
    "price": ":--:",
    "weight": ":--:",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: :--."
  },
  {
    "id": "manual_ref_racao_de_viagem_1_dia",
    "name": "Ração de viagem (1 dia)",
    "itemType": "Geral",
    "subcategory": "Mundano • Alimento",
    "price": "5 PP",
    "weight": "1 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Alimento."
  },
  {
    "id": "manual_ref_racao_de_viagem_7_dias",
    "name": "Ração de viagem (7 dias)",
    "itemType": "Geral",
    "subcategory": "Mundano • Alimento",
    "price": "3 PO",
    "weight": "7 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Alimento."
  },
  {
    "id": "manual_ref_pao_rustico",
    "name": "Pão rústico",
    "itemType": "Geral",
    "subcategory": "Mundano • Alimento",
    "price": "2 PC",
    "weight": "0,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Alimento."
  },
  {
    "id": "manual_ref_queijo_curado",
    "name": "Queijo curado",
    "itemType": "Geral",
    "subcategory": "Mundano • Alimento",
    "price": "4 PC",
    "weight": "0,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Alimento."
  },
  {
    "id": "manual_ref_carne_seca_1_dia",
    "name": "Carne seca (1 dia)",
    "itemType": "Geral",
    "subcategory": "Mundano • Alimento",
    "price": "3 PC",
    "weight": "0,4 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Alimento."
  },
  {
    "id": "manual_ref_frutas_secas_1_dia",
    "name": "Frutas secas (1 dia)",
    "itemType": "Geral",
    "subcategory": "Mundano • Alimento",
    "price": "3 PC",
    "weight": "0,3 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Alimento."
  },
  {
    "id": "manual_ref_saco_de_graos",
    "name": "Saco de grãos",
    "itemType": "Geral",
    "subcategory": "Mundano • Alimento",
    "price": "8 PP",
    "weight": "5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Alimento."
  },
  {
    "id": "manual_ref_sal_de_cozinha",
    "name": "Sal de cozinha",
    "itemType": "Geral",
    "subcategory": "Mundano • Alimento",
    "price": "1 PC",
    "weight": "0,2 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Alimento."
  },
  {
    "id": "manual_ref_cantil_de_agua_cheio",
    "name": "Cantil de água cheio",
    "itemType": "Geral",
    "subcategory": "Mundano • Recipiente",
    "price": "2 PP",
    "weight": "1 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Recipiente."
  },
  {
    "id": "manual_ref_garrafa_de_vinho_comum",
    "name": "Garrafa de vinho comum",
    "itemType": "Geral",
    "subcategory": "Mundano • Bebida",
    "price": "1 PO",
    "weight": "1,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Bebida."
  },
  {
    "id": "manual_ref_caneca_de_metal",
    "name": "Caneca de metal",
    "itemType": "Geral",
    "subcategory": "Mundano • Cozinha",
    "price": "2 PC",
    "weight": "0,2 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Cozinha."
  },
  {
    "id": "manual_ref_panela_de_ferro",
    "name": "Panela de ferro",
    "itemType": "Geral",
    "subcategory": "Mundano • Cozinha",
    "price": "1 PO",
    "weight": "3 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Cozinha."
  },
  {
    "id": "manual_ref_talheres_simples",
    "name": "Talheres simples",
    "itemType": "Geral",
    "subcategory": "Mundano • Cozinha",
    "price": "5 PC",
    "weight": "0,2 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Cozinha."
  },
  {
    "id": "manual_ref_kit_de_refeicao",
    "name": "Kit de refeição",
    "itemType": "Geral",
    "subcategory": "Mundano • Cozinha",
    "price": "2 PP",
    "weight": "0,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Cozinha."
  },
  {
    "id": "manual_ref_chaleira",
    "name": "Chaleira",
    "itemType": "Geral",
    "subcategory": "Mundano • Cozinha",
    "price": "6 PP",
    "weight": "1 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Cozinha."
  },
  {
    "id": "manual_ref_saco_de_especiarias",
    "name": "Saco de especiarias",
    "itemType": "Geral",
    "subcategory": "Mundano • Cozinha",
    "price": "5 PP",
    "weight": "0,2 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Cozinha."
  },
  {
    "id": "manual_ref_mochila",
    "name": "Mochila",
    "itemType": "Geral",
    "subcategory": "Mundano • Carga",
    "price": "2 PO",
    "weight": "1 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Carga."
  },
  {
    "id": "manual_ref_saco",
    "name": "Saco",
    "itemType": "Geral",
    "subcategory": "Mundano • Carga",
    "price": "1 PC",
    "weight": "0,2 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Carga."
  },
  {
    "id": "manual_ref_bolsa_de_cinto",
    "name": "Bolsa de cinto",
    "itemType": "Geral",
    "subcategory": "Mundano • Carga",
    "price": "5 PP",
    "weight": "0,2 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Carga."
  },
  {
    "id": "manual_ref_barril_vazio",
    "name": "Barril vazio",
    "itemType": "Geral",
    "subcategory": "Mundano • Recipiente",
    "price": "2 PO",
    "weight": "20 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Recipiente."
  },
  {
    "id": "manual_ref_bau_de_madeira",
    "name": "Baú de madeira",
    "itemType": "Geral",
    "subcategory": "Mundano • Recipiente",
    "price": "5 PO",
    "weight": "12 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Recipiente."
  },
  {
    "id": "manual_ref_cesto",
    "name": "Cesto",
    "itemType": "Geral",
    "subcategory": "Mundano • Recipiente",
    "price": "4 PP",
    "weight": "1 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Recipiente."
  },
  {
    "id": "manual_ref_cobertor",
    "name": "Cobertor",
    "itemType": "Geral",
    "subcategory": "Mundano • Acampamento",
    "price": "5 PP",
    "weight": "1,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Acampamento."
  },
  {
    "id": "manual_ref_manta_grossa",
    "name": "Manta grossa",
    "itemType": "Geral",
    "subcategory": "Mundano • Acampamento",
    "price": "8 PP",
    "weight": "2 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Acampamento."
  },
  {
    "id": "manual_ref_cama_enrolada",
    "name": "Cama enrolada",
    "itemType": "Geral",
    "subcategory": "Mundano • Acampamento",
    "price": "1 PO",
    "weight": "3 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Acampamento."
  },
  {
    "id": "manual_ref_tenda_para_2_pessoas",
    "name": "Tenda para 2 pessoas",
    "itemType": "Geral",
    "subcategory": "Mundano • Acampamento",
    "price": "2 PO",
    "weight": "9 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Acampamento."
  },
  {
    "id": "manual_ref_tenda_para_4_pessoas",
    "name": "Tenda para 4 pessoas",
    "itemType": "Geral",
    "subcategory": "Mundano • Acampamento",
    "price": "5 PO",
    "weight": "14 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Acampamento."
  },
  {
    "id": "manual_ref_corda_de_canhamo_15_m",
    "name": "Corda de cânhamo (15 m)",
    "itemType": "Geral",
    "subcategory": "Mundano • Viagem",
    "price": "1 PO",
    "weight": "5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Viagem."
  },
  {
    "id": "manual_ref_corda_de_seda_15_m",
    "name": "Corda de seda (15 m)",
    "itemType": "Geral",
    "subcategory": "Mundano • Viagem",
    "price": "10 PO",
    "weight": "2,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Viagem."
  },
  {
    "id": "manual_ref_gancho_de_escalada",
    "name": "Gancho de escalada",
    "itemType": "Geral",
    "subcategory": "Mundano • Viagem",
    "price": "2 PP",
    "weight": "0,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Viagem."
  },
  {
    "id": "manual_ref_martelo",
    "name": "Martelo",
    "itemType": "Geral",
    "subcategory": "Mundano • Ferramenta",
    "price": "1 PO",
    "weight": "1,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Ferramenta."
  },
  {
    "id": "manual_ref_piton_de_ferro",
    "name": "Piton de ferro",
    "itemType": "Geral",
    "subcategory": "Mundano • Viagem",
    "price": "1 PC",
    "weight": "0,1 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Viagem."
  },
  {
    "id": "manual_ref_escada_curta_3_m",
    "name": "Escada curta (3 m)",
    "itemType": "Geral",
    "subcategory": "Mundano • Viagem",
    "price": "1 PP",
    "weight": "12 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Viagem."
  },
  {
    "id": "manual_ref_vara_longa_3_m",
    "name": "Vara longa (3 m)",
    "itemType": "Geral",
    "subcategory": "Mundano • Viagem",
    "price": "1 PC",
    "weight": "3 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Viagem."
  },
  {
    "id": "manual_ref_pederneira_e_aco",
    "name": "Pederneira e aço",
    "itemType": "Geral",
    "subcategory": "Mundano • Fogo",
    "price": "5 PC",
    "weight": "0,1 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Fogo."
  },
  {
    "id": "manual_ref_tocha",
    "name": "Tocha",
    "itemType": "Geral",
    "subcategory": "Mundano • Fogo",
    "price": "1 PC",
    "weight": "0,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Fogo."
  },
  {
    "id": "manual_ref_lampiao_coberto",
    "name": "Lampião coberto",
    "itemType": "Geral",
    "subcategory": "Mundano • Iluminação",
    "price": "5 PO",
    "weight": "1 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Iluminação."
  },
  {
    "id": "manual_ref_lampiao_direcional",
    "name": "Lampião direcional",
    "itemType": "Geral",
    "subcategory": "Mundano • Iluminação",
    "price": "10 PO",
    "weight": "1 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Iluminação."
  },
  {
    "id": "manual_ref_frasco_de_oleo",
    "name": "Frasco de óleo",
    "itemType": "Geral",
    "subcategory": "Mundano • Fogo",
    "price": "1 PP",
    "weight": "0,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Fogo."
  },
  {
    "id": "manual_ref_pa",
    "name": "Pá",
    "itemType": "Geral",
    "subcategory": "Mundano • Ferramenta",
    "price": "2 PO",
    "weight": "2,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Ferramenta."
  },
  {
    "id": "manual_ref_picareta",
    "name": "Picareta",
    "itemType": "Geral",
    "subcategory": "Mundano • Ferramenta",
    "price": "2 PO",
    "weight": "4 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Ferramenta."
  },
  {
    "id": "manual_ref_armadilha_de_caca",
    "name": "Armadilha de caça",
    "itemType": "Geral",
    "subcategory": "Mundano • Caça",
    "price": "5 PO",
    "weight": "10 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Caça."
  },
  {
    "id": "manual_ref_kit_de_pesca",
    "name": "Kit de pesca",
    "itemType": "Geral",
    "subcategory": "Mundano • Caça",
    "price": "1 PO",
    "weight": "2 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Caça."
  },
  {
    "id": "manual_ref_alforjes",
    "name": "Alforjes",
    "itemType": "Geral",
    "subcategory": "Mundano • Montaria",
    "price": "2 PP",
    "weight": "1 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Montaria."
  },
  {
    "id": "manual_ref_arreios_e_sela_simples",
    "name": "Arreios e sela simples",
    "itemType": "Geral",
    "subcategory": "Mundano • Montaria",
    "price": "4 PO",
    "weight": "8 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Montaria."
  },
  {
    "id": "manual_ref_pe_de_cabra",
    "name": "Pé de cabra",
    "itemType": "Geral",
    "subcategory": "Mundano • Ferramenta",
    "price": "2 PO",
    "weight": "2,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Ferramenta."
  },
  {
    "id": "manual_ref_corrente_3_m",
    "name": "Corrente (3 m)",
    "itemType": "Geral",
    "subcategory": "Mundano • Ferramenta",
    "price": "5 PO",
    "weight": "5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Ferramenta."
  },
  {
    "id": "manual_ref_cadeado_simples",
    "name": "Cadeado simples",
    "itemType": "Geral",
    "subcategory": "Mundano • Segurança",
    "price": "1 PO",
    "weight": "0,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Segurança."
  },
  {
    "id": "manual_ref_algemas",
    "name": "Algemas",
    "itemType": "Geral",
    "subcategory": "Mundano • Segurança",
    "price": "2 PO",
    "weight": "2,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Segurança."
  },
  {
    "id": "manual_ref_sino_pequeno",
    "name": "Sino pequeno",
    "itemType": "Geral",
    "subcategory": "Mundano • Utilidade",
    "price": "1 PO",
    "weight": "0,3 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Utilidade."
  },
  {
    "id": "manual_ref_apito_de_sinal",
    "name": "Apito de sinal",
    "itemType": "Geral",
    "subcategory": "Mundano • Utilidade",
    "price": "5 PC",
    "weight": "—",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Utilidade."
  },
  {
    "id": "manual_ref_ampulheta",
    "name": "Ampulheta",
    "itemType": "Geral",
    "subcategory": "Mundano • Navegação",
    "price": "25 PO",
    "weight": "0,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Navegação."
  },
  {
    "id": "manual_ref_balanca_de_mercador",
    "name": "Balança de mercador",
    "itemType": "Geral",
    "subcategory": "Mundano • Comércio",
    "price": "5 PO",
    "weight": "1,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Comércio."
  },
  {
    "id": "manual_ref_abaco",
    "name": "Ábaco",
    "itemType": "Geral",
    "subcategory": "Mundano • Comércio",
    "price": "2 PO",
    "weight": "1 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Comércio."
  },
  {
    "id": "manual_ref_espelho_de_aco",
    "name": "Espelho de aço",
    "itemType": "Geral",
    "subcategory": "Mundano • Utilidade",
    "price": "5 PO",
    "weight": "0,3 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Utilidade."
  },
  {
    "id": "manual_ref_lupa",
    "name": "Lupa",
    "itemType": "Geral",
    "subcategory": "Mundano • Utilidade",
    "price": "40 PO",
    "weight": "—",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Utilidade."
  },
  {
    "id": "manual_ref_caixa_de_giz_10",
    "name": "Caixa de giz (10)",
    "itemType": "Geral",
    "subcategory": "Mundano • Escrita",
    "price": "1 PC",
    "weight": "—",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Escrita."
  },
  {
    "id": "manual_ref_estojo_de_escrita",
    "name": "Estojo de escrita",
    "itemType": "Geral",
    "subcategory": "Mundano • Escrita",
    "price": "1 PO",
    "weight": "0,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Escrita."
  },
  {
    "id": "manual_ref_tinta_frasco",
    "name": "Tinta (frasco)",
    "itemType": "Geral",
    "subcategory": "Mundano • Escrita",
    "price": "1 PO",
    "weight": "—",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Escrita."
  },
  {
    "id": "manual_ref_pena_de_escrita",
    "name": "Pena de escrita",
    "itemType": "Geral",
    "subcategory": "Mundano • Escrita",
    "price": "2 PC",
    "weight": "—",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Escrita."
  },
  {
    "id": "manual_ref_papel_10_folhas",
    "name": "Papel (10 folhas)",
    "itemType": "Geral",
    "subcategory": "Mundano • Escrita",
    "price": "1 PO",
    "weight": "—",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Escrita."
  },
  {
    "id": "manual_ref_pergaminho_5_folhas",
    "name": "Pergaminho (5 folhas)",
    "itemType": "Geral",
    "subcategory": "Mundano • Escrita",
    "price": "1 PO",
    "weight": "—",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Escrita."
  },
  {
    "id": "manual_ref_livro_em_branco",
    "name": "Livro em branco",
    "itemType": "Geral",
    "subcategory": "Mundano • Escrita",
    "price": "15 PO",
    "weight": "1,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Escrita."
  },
  {
    "id": "manual_ref_kit_de_curandeiro",
    "name": "Kit de curandeiro",
    "itemType": "Geral",
    "subcategory": "Mundano • Medicina",
    "price": "5 PO",
    "weight": "1,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Medicina."
  },
  {
    "id": "manual_ref_kit_de_disfarce",
    "name": "Kit de disfarce",
    "itemType": "Geral",
    "subcategory": "Mundano • Social",
    "price": "25 PO",
    "weight": "1,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Social."
  },
  {
    "id": "manual_ref_kit_de_falsificacao",
    "name": "Kit de falsificação",
    "itemType": "Geral",
    "subcategory": "Mundano • Social",
    "price": "15 PO",
    "weight": "2 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Social."
  },
  {
    "id": "manual_ref_kit_de_ervas",
    "name": "Kit de ervas",
    "itemType": "Geral",
    "subcategory": "Mundano • Ofício",
    "price": "5 PO",
    "weight": "1,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Ofício."
  },
  {
    "id": "manual_ref_ferramentas_de_ladrao",
    "name": "Ferramentas de ladrão",
    "itemType": "Geral",
    "subcategory": "Mundano • Ofício",
    "price": "3 PO",
    "weight": "0,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Ofício."
  },
  {
    "id": "manual_ref_ferramentas_de_artesao",
    "name": "Ferramentas de artesão",
    "itemType": "Geral",
    "subcategory": "Mundano • Ofício",
    "price": "4 PO",
    "weight": "2 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Ofício."
  },
  {
    "id": "manual_ref_kit_de_reparos",
    "name": "Kit de reparos",
    "itemType": "Geral",
    "subcategory": "Mundano • Ofício",
    "price": "2 PO",
    "weight": "2 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Ofício."
  },
  {
    "id": "manual_ref_instrumento_musical_simples",
    "name": "Instrumento musical simples",
    "itemType": "Geral",
    "subcategory": "Mundano • Ofício",
    "price": "8 PP",
    "weight": "1,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Ofício."
  },
  {
    "id": "manual_ref_instrumento_musical_grande",
    "name": "Instrumento musical grande",
    "itemType": "Geral",
    "subcategory": "Mundano • Ofício",
    "price": "2 PO",
    "weight": "6 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Ofício."
  },
  {
    "id": "manual_ref_roupas_comuns",
    "name": "Roupas comuns",
    "itemType": "Geral",
    "subcategory": "Mundano • Vestuário",
    "price": "5 PP",
    "weight": "1,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Vestuário."
  },
  {
    "id": "manual_ref_roupas_de_viagem",
    "name": "Roupas de viagem",
    "itemType": "Geral",
    "subcategory": "Mundano • Vestuário",
    "price": "2 PO",
    "weight": "2 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Vestuário."
  },
  {
    "id": "manual_ref_roupas_finas",
    "name": "Roupas finas",
    "itemType": "Geral",
    "subcategory": "Mundano • Vestuário",
    "price": "15 PO",
    "weight": "3 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Vestuário."
  },
  {
    "id": "manual_ref_traje_de_inverno",
    "name": "Traje de inverno",
    "itemType": "Geral",
    "subcategory": "Mundano • Vestuário",
    "price": "4 PP",
    "weight": "2,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Vestuário."
  },
  {
    "id": "manual_ref_fantasia",
    "name": "Fantasia",
    "itemType": "Geral",
    "subcategory": "Mundano • Vestuário",
    "price": "5 PO",
    "weight": "2 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Vestuário."
  },
  {
    "id": "manual_ref_robes",
    "name": "Robes",
    "itemType": "Geral",
    "subcategory": "Mundano • Vestuário",
    "price": "1 PO",
    "weight": "2 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Vestuário."
  },
  {
    "id": "manual_ref_botas_reforcadas",
    "name": "Botas reforçadas",
    "itemType": "Geral",
    "subcategory": "Mundano • Vestuário",
    "price": "1 PO",
    "weight": "1,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Vestuário."
  },
  {
    "id": "manual_ref_luvas_de_trabalho",
    "name": "Luvas de trabalho",
    "itemType": "Geral",
    "subcategory": "Mundano • Vestuário",
    "price": "3 PP",
    "weight": "0,3 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Vestuário."
  },
  {
    "id": "manual_ref_sabao",
    "name": "Sabão",
    "itemType": "Geral",
    "subcategory": "Mundano • Higiene",
    "price": "2 PC",
    "weight": "—",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Higiene."
  },
  {
    "id": "manual_ref_perfume_simples",
    "name": "Perfume simples",
    "itemType": "Geral",
    "subcategory": "Mundano • Higiene",
    "price": "5 PO",
    "weight": "—",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Higiene."
  },
  {
    "id": "manual_ref_navalha",
    "name": "Navalha",
    "itemType": "Geral",
    "subcategory": "Mundano • Higiene",
    "price": "5 PP",
    "weight": "0,2 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Higiene."
  },
  {
    "id": "manual_ref_agulha_e_linha",
    "name": "Agulha e linha",
    "itemType": "Geral",
    "subcategory": "Mundano • Costura",
    "price": "2 PP",
    "weight": "—",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Costura."
  },
  {
    "id": "manual_ref_vela",
    "name": "Vela",
    "itemType": "Geral",
    "subcategory": "Mundano • Iluminação",
    "price": "1 PC",
    "weight": "—",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Iluminação."
  },
  {
    "id": "manual_ref_caixa_para_mapas",
    "name": "Caixa para mapas",
    "itemType": "Geral",
    "subcategory": "Mundano • Armazenamento",
    "price": "1 PO",
    "weight": "0,5 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Armazenamento."
  },
  {
    "id": "manual_ref_frasco_de_vidro",
    "name": "Frasco de vidro",
    "itemType": "Geral",
    "subcategory": "Mundano • Recipiente",
    "price": "1 PO",
    "weight": "—",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Recipiente."
  },
  {
    "id": "manual_ref_garrafa_de_vidro",
    "name": "Garrafa de vidro",
    "itemType": "Geral",
    "subcategory": "Mundano • Recipiente",
    "price": "2 PO",
    "weight": "1 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Recipiente."
  },
  {
    "id": "manual_ref_jarro",
    "name": "Jarro",
    "itemType": "Geral",
    "subcategory": "Mundano • Recipiente",
    "price": "2 PC",
    "weight": "2 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Recipiente."
  },
  {
    "id": "manual_ref_balde",
    "name": "Balde",
    "itemType": "Geral",
    "subcategory": "Mundano • Recipiente",
    "price": "5 PC",
    "weight": "1 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Recipiente."
  },
  {
    "id": "manual_ref_bilha",
    "name": "Bilha",
    "itemType": "Geral",
    "subcategory": "Mundano • Recipiente",
    "price": "2 PC",
    "weight": "2 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Recipiente."
  },
  {
    "id": "manual_ref_selo_e_cera",
    "name": "Selo e cera",
    "itemType": "Geral",
    "subcategory": "Mundano • Escrita",
    "price": "5 PP",
    "weight": "—",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Escrita."
  },
  {
    "id": "manual_ref_simbolo_religioso_de_madeira",
    "name": "Símbolo religioso de madeira",
    "itemType": "Geral",
    "subcategory": "Mundano • Devoção",
    "price": "1 PP",
    "weight": "—",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Devoção."
  },
  {
    "id": "manual_ref_simbolo_religioso_de_prata",
    "name": "Símbolo religioso de prata",
    "itemType": "Geral",
    "subcategory": "Mundano • Devoção",
    "price": "2 PO",
    "weight": "0,2 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Devoção."
  },
  {
    "id": "manual_ref_incenso_bloco",
    "name": "Incenso (bloco)",
    "itemType": "Geral",
    "subcategory": "Mundano • Devoção",
    "price": "1 PP",
    "weight": "—",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Devoção."
  },
  {
    "id": "manual_ref_caixa_de_oferendas",
    "name": "Caixa de oferendas",
    "itemType": "Geral",
    "subcategory": "Mundano • Devoção",
    "price": "1 PO",
    "weight": "1 kg",
    "charges": "—",
    "notes": "Item listado no manual. Categoria: Devoção."
  }
];

function normalizeCatalogItemName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

function getCatalogItemNameAliases(name: string): string[] {
  const aliases = new Set<string>();
  const parts = [name, ...name.split(/[\/()+]/)];

  for (const part of parts) {
    const normalized = normalizeCatalogItemName(part);
    if (!normalized) continue;
    aliases.add(normalized);

    const withoutItemPrefix = normalized.replace(/^(armadura|escudo|arma)(?:de)?/, "");
    if (withoutItemPrefix) aliases.add(withoutItemPrefix);
  }

  return [...aliases];
}

const manualItemAliases = new Set(
  MANUAL_ITEM_CATALOG.flatMap((item) => getCatalogItemNameAliases(item.name))
);

export const ITEM_CATALOG: CatalogItem[] = [
  ...MANUAL_ITEM_CATALOG.map((item) => {
    const aliases = new Set(getCatalogItemNameAliases(item.name));
    const legacyItem = LEGACY_ITEM_CATALOG.find((legacy) =>
      getCatalogItemNameAliases(legacy.name).some((alias) => aliases.has(alias))
    );

    return {
      ...item,
      price: item.price === "—" ? legacyItem?.price ?? item.price : item.price,
      weight: item.weight === "—" ? legacyItem?.weight ?? item.weight : item.weight,
      charges: item.charges === "—" ? legacyItem?.charges ?? item.charges : item.charges
    };
  }),
  ...LEGACY_ITEM_CATALOG.filter((item) =>
    !getCatalogItemNameAliases(item.name).some((alias) => manualItemAliases.has(alias))
  ),
  // NOTAS (documentos escrevíveis/legíveis: cartas, livros, diários)
  {
    id: "it_nota_carta",
    name: "Carta",
    itemType: "Notas",
    subcategory: "Documento • Carta",
    price: "1 PP",
    weight: "—",
    charges: "—",
    notes: "Documento escrito à mão. Pode ser lido, editado e entregue a outro personagem."
  },
  {
    id: "it_nota_livro",
    name: "Livro",
    itemType: "Notas",
    subcategory: "Documento • Livro",
    price: "10 PO",
    weight: "1,0 kg",
    charges: "—",
    notes: "Livro encadernado com páginas escrevíveis e legíveis."
  },
  {
    id: "it_nota_diario",
    name: "Diário de Viagem",
    itemType: "Notas",
    subcategory: "Documento • Diário",
    price: "5 PO",
    weight: "0,5 kg",
    charges: "—",
    notes: "Caderno de anotações do personagem."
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

const LEGACY_POWER_CATALOG: CatalogPower[] = [
  // MAGIA ARCANA
  {
    id: "pw_dardo_eter",
    name: "Dardo de Éter",
    tradition: "Arcana",
    tierOrDomain: "Elemental • Nível 4",
    cost: "25 fórmulas",
    effect: "1 sigilo de Energias exóticas + 1 runa de Mover. Alcance 9 m; PPD total 5 (dano 2d4) e teste de Arcano."
  },
  {
    id: "pw_escudo_runico",
    name: "Égide Rúnica",
    tradition: "Arcana",
    tierOrDomain: "Mineral • Nível 1",
    cost: "25 fórmulas",
    effect: "1 sigilo de Pedra + 1 runa de Moldar. Concede +4 Defesa ou +2 RD contra um ataque iminente."
  },
  {
    id: "pw_chama_carmesim",
    name: "Lança de Fogo Carmesim",
    tradition: "Arcana",
    tierOrDomain: "Elemental • Nível 3",
    cost: "25 fórmulas",
    effect: "1 sigilo de Fogo + 1 runa de Mover. Linha de 9 m: dano por PPD (2d4) e aplica Queimado 1 em falha de Esquiva."
  },
  {
    id: "pw_nevoa_obscura",
    name: "Véu de Névoa Espessa",
    tradition: "Arcana",
    tierOrDomain: "Elemental • Nível 2",
    cost: "35 fórmulas",
    effect: "1 sigilo de Água + 1 sigilo de Ar + 1 runa de Moldar. Cria esfera de 6 m de raio de visibilidade nula por 3 turnos."
  },

  // MILAGRES & FÉ
  {
    id: "pw_toque_restaurador",
    name: "Toque Restaurador",
    tradition: "Milagre",
    tierOrDomain: "Domínio da Vida / Luz",
    cost: "2 Graça",
    effect: "Toque. Teste de Religião: restaura 1d6 + bônus FÉ de PV e remove Sangrando 1."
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

const MANUAL_POWER_CATALOG: CatalogPower[] = [
  {
    "id": "manual_milagre_o_curandeiro_mantenha_se_firme",
    "name": "Mantenha-se Firme",
    "tradition": "Milagre",
    "tierOrDomain": "O Curandeiro • Graça 1-2 (nível 1)",
    "cost": "Acesso pela Graça",
    "effect": "Ao usar esta habilidade, você deve abrir mão do seu movimento e da sua ação padrão neste turno. Você toca uma criatura morrendo e aumenta em 2 vezes o valor máximo de pontos de vida negativos que ela pode alcançar antes de morrer."
  },
  {
    "id": "manual_milagre_o_curandeiro_cura",
    "name": "Cura",
    "tradition": "Milagre",
    "tierOrDomain": "O Curandeiro • Graça 3-4 (nível 2)",
    "cost": "Acesso pela Graça",
    "effect": "Ao usar esta habilidade, você deve abrir mão do seu movimento e da sua ação padrão neste turno. Você toca uma criatura e remove Sangramento 1, Drenado 1 ou Ferido 1, desde que a condição esteja no grau que esta habilidade consegue remover. Se a condição estiver em um grau acima do que sua Graça permite, ela não pode ser reduzida."
  },
  {
    "id": "manual_milagre_o_curandeiro_regenerar",
    "name": "Regenerar",
    "tradition": "Milagre",
    "tierOrDomain": "O Curandeiro • Graça 5-6 (nível 3)",
    "cost": "Acesso pela Graça",
    "effect": "Ao usar esta habilidade, você deve abrir mão do seu movimento e da sua ação padrão neste turno. Você toca uma criatura e ela recebe 1 de RD por 5 turnos."
  },
  {
    "id": "manual_milagre_o_curandeiro_suprir",
    "name": "Suprir",
    "tradition": "Milagre",
    "tierOrDomain": "O Curandeiro • Graça 7-8 (nível 4)",
    "cost": "Acesso pela Graça",
    "effect": "Durante 1 hora de oração e rito, role 1d10. Se o resultado for 1 ou 2, você recebe água e comida suficientes para sustentar 1 criatura por 1 dia. Se falhar, nada acontece."
  },
  {
    "id": "manual_milagre_o_curandeiro_toque_curativo",
    "name": "Toque Curativo",
    "tradition": "Milagre",
    "tierOrDomain": "O Curandeiro • Graça 9-10 (nível 5)",
    "cost": "Acesso pela Graça",
    "effect": "Voce faz com que sua Fé aja de maneira mais rapida em momentos criticos de combate, ao usar esta habilidade, você deve usar sua ação padrão. Você toca uma criatura e restaura 1 ponto de vida. Fora de combate, esta cura continua existindo, mas apenas 1 ponto de vida pode ser restaurado a cada 3 minutos."
  },
  {
    "id": "manual_milagre_o_curandeiro_mantenha_se_firme_avancado",
    "name": "Mantenha-se Firme Avançado",
    "tradition": "Milagre",
    "tierOrDomain": "O Curandeiro • Graça 11-12 (nível 6)",
    "cost": "Acesso pela Graça",
    "effect": "A margem de pontos de vida negativos concedida por Mantenha-se Firme aumenta para 3 vezes o valor normal. Além disso, a criatura recebe 1 nível de Exaustão a cada 5 pontos de vida negativos perdidos."
  },
  {
    "id": "manual_milagre_o_curandeiro_cura_aperfeicoada",
    "name": "Cura Aperfeiçoada",
    "tradition": "Milagre",
    "tierOrDomain": "O Curandeiro • Graça 13-14 (nível 7)",
    "cost": "Acesso pela Graça",
    "effect": "Você pode remover condições de um grau superior, desde que ainda estejam dentro do limite permitido por sua Graça."
  },
  {
    "id": "manual_milagre_o_curandeiro_regenerar_aperfeicoado",
    "name": "Regenerar Aperfeiçoado",
    "tradition": "Milagre",
    "tierOrDomain": "O Curandeiro • Graça 15-16 (nível 8)",
    "cost": "Acesso pela Graça",
    "effect": "A RD concedida por Regenerar aumenta para 2."
  },
  {
    "id": "manual_milagre_o_curandeiro_suprir_em_abundancia",
    "name": "Suprir em Abundância",
    "tradition": "Milagre",
    "tierOrDomain": "O Curandeiro • Graça 17-18 (nível 9)",
    "cost": "Acesso pela Graça",
    "effect": "O rito passa a sustentar 2 criaturas por 1 dia em caso de sucesso. O dado passa a ser 1d6."
  },
  {
    "id": "manual_milagre_o_curandeiro_toque_curativo_melhorado",
    "name": "Toque Curativo Melhorado",
    "tradition": "Milagre",
    "tierOrDomain": "O Curandeiro • Graça 19-20 (nível 10)",
    "cost": "Acesso pela Graça",
    "effect": "Em combate, você pode usar sua ação padrão para curar 1d4 pontos de vida de uma única criatura com toque, ou curar 1 ponto de vida de todos os aliados a até 3 metros de distância dentro de combate. fora de combate sua cura passa a ser 1 ponto de vida a cada 2 minutos."
  },
  {
    "id": "manual_milagre_o_curandeiro_mantenha_se_firme_superior",
    "name": "Mantenha-se Firme Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Curandeiro • Graça 21 (nível 11)",
    "cost": "Acesso pela Graça",
    "effect": "A margem de pontos de vida negativos concedida por Mantenha-se Firme aumenta para 4 vezes o valor normal. Além disso, a criatura recebe 1 nível de Exaustão a cada 8 pontos de vida negativos perdidos."
  },
  {
    "id": "manual_milagre_o_curandeiro_cura_superior",
    "name": "Cura Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Curandeiro • Graça 22 (nível 12)",
    "cost": "Acesso pela Graça",
    "effect": "Você pode remover condições ainda mais severas, desde que estejam dentro do limite permitido por sua Graça."
  },
  {
    "id": "manual_milagre_o_curandeiro_regenerar_superior",
    "name": "Regenerar Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Curandeiro • Graça 23 (nível 13)",
    "cost": "Acesso pela Graça",
    "effect": "A RD concedida por Regenerar aumenta para 3."
  },
  {
    "id": "manual_milagre_o_curandeiro_suprir_em_milagre",
    "name": "Suprir em Milagre",
    "tradition": "Milagre",
    "tierOrDomain": "O Curandeiro • Graça 24 (nível 14)",
    "cost": "Acesso pela Graça",
    "effect": "O rito passa a sustentar 3 criaturas por 1 dia em caso de sucesso. O dado passa a ser 1d4."
  },
  {
    "id": "manual_milagre_o_curandeiro_toque_curativo_aperfeicoado",
    "name": "Toque Curativo Aperfeiçoado",
    "tradition": "Milagre",
    "tierOrDomain": "O Curandeiro • Graça 25 (nível 15)",
    "cost": "Acesso pela Graça",
    "effect": "Descrição apresentada no manual sob o título “Toque Curativo Maior”. Em combate, você pode usar sua ação padrão para curar 1d8 pontos de vida de uma única criatura com toque, ou curar 1d4 ponto de vida de todos os aliados a até 6 metros de distância dentro de combate. fora de combate sua cura passa a ser 1d4 a cada 1 minuto."
  },
  {
    "id": "manual_milagre_o_pastor_palavra_de_guerra",
    "name": "Palavra de Guerra",
    "tradition": "Milagre",
    "tierOrDomain": "O Pastor • Graça 1-2 (nível 1)",
    "cost": "Acesso pela Graça",
    "effect": "Com uma ação padrão, você escolhe um aliado a até 9 metros. Por 5 turnos, esse aliado recebe 10% de acerto em ataques."
  },
  {
    "id": "manual_milagre_o_pastor_manto_de_protecao",
    "name": "Manto de Proteção",
    "tradition": "Milagre",
    "tierOrDomain": "O Pastor • Graça 3-4 (nível 2)",
    "cost": "Acesso pela Graça",
    "effect": "Com uma ação padrão, você escolhe um aliado a até 6 metros. Por 10 turnos, a Armadura dele aumenta em 5."
  },
  {
    "id": "manual_milagre_o_pastor_forca_do_rebanho",
    "name": "Força do Rebanho",
    "tradition": "Milagre",
    "tierOrDomain": "O Pastor • Graça 5-6 (nível 3)",
    "cost": "Acesso pela Graça",
    "effect": "Com uma ação padrão, você escolhe um aliado a até 9 metros. Por 5 turnos, ele recebe 10 pontos de Destreza ou Força, à sua escolha."
  },
  {
    "id": "manual_milagre_o_pastor_proximo_passo",
    "name": "Próximo Passo",
    "tradition": "Milagre",
    "tierOrDomain": "O Pastor • Graça 7-8 (nível 4)",
    "cost": "Acesso pela Graça",
    "effect": "Com uma ação padrão, você escolhe um aliado a até 4,5 metros. Pelos próximos 5 turnos, o próximo teste dele recebe vantagem."
  },
  {
    "id": "manual_milagre_o_pastor_presenca_inspiradora",
    "name": "Presença Inspiradora",
    "tradition": "Milagre",
    "tierOrDomain": "O Pastor • Graça 9-10 (nível 5)",
    "cost": "Acesso pela Graça",
    "effect": "Enquanto estiver a até 6 metros do Fiel, todos os aliados recebem 5 em testes de perícia, incluindo ataques."
  },
  {
    "id": "manual_milagre_o_pastor_palavra_de_guerra_aprimorada",
    "name": "Palavra de Guerra Aprimorada",
    "tradition": "Milagre",
    "tierOrDomain": "O Pastor • Graça 11-12 (nível 6)",
    "cost": "Acesso pela Graça",
    "effect": "Com uma ação padrão, você escolhe um aliado a até 9 metros. Por 5 turnos, esse aliado recebe 15% de acerto em ataques."
  },
  {
    "id": "manual_milagre_o_pastor_manto_de_protecao_aprimorado",
    "name": "Manto de Proteção Aprimorado",
    "tradition": "Milagre",
    "tierOrDomain": "O Pastor • Graça 13-14 (nível 7)",
    "cost": "Acesso pela Graça",
    "effect": "Com uma ação padrão, você escolhe um aliado a até 6 metros. Por 10 turnos, a Armadura dele aumenta em 10."
  },
  {
    "id": "manual_milagre_o_pastor_forca_do_rebanho_aprimorada",
    "name": "Força do Rebanho Aprimorada",
    "tradition": "Milagre",
    "tierOrDomain": "O Pastor • Graça 15-16 (nível 8)",
    "cost": "Acesso pela Graça",
    "effect": "Com uma ação padrão, você escolhe um aliado a até 9 metros. Por 5 turnos, ele recebe 20 pontos de Destreza ou Força, à sua escolha."
  },
  {
    "id": "manual_milagre_o_pastor_proximo_passo_aprimorado",
    "name": "Próximo Passo Aprimorado",
    "tradition": "Milagre",
    "tierOrDomain": "O Pastor • Graça 17-18 (nível 9)",
    "cost": "Acesso pela Graça",
    "effect": "Com uma ação padrão, você escolhe um aliado a até 4,5 metros. Pelos próximos 5 turnos, os 2 próximos testes dele recebem vantagem."
  },
  {
    "id": "manual_milagre_o_pastor_presenca_inspiradora_aprimorada",
    "name": "Presença Inspiradora Aprimorada",
    "tradition": "Milagre",
    "tierOrDomain": "O Pastor • Graça 19-20 (nível 10)",
    "cost": "Acesso pela Graça",
    "effect": "Enquanto estiver a até 6 metros do Fiel, todos os aliados recebem 10 em testes de perícia, incluindo ataques."
  },
  {
    "id": "manual_milagre_o_pastor_palavra_de_guerra_superior",
    "name": "Palavra de Guerra Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Pastor • Graça 21 (nível 11)",
    "cost": "Acesso pela Graça",
    "effect": "Com uma ação padrão, você escolhe um aliado a até 9 metros. Por 5 turnos, esse aliado recebe 20% de acerto em ataques."
  },
  {
    "id": "manual_milagre_o_pastor_manto_de_protecao_superior",
    "name": "Manto de Proteção Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Pastor • Graça 22 (nível 12)",
    "cost": "Acesso pela Graça",
    "effect": "Com uma ação padrão, você escolhe um aliado a até 6 metros. Por 10 turnos, a Armadura dele aumenta em 15."
  },
  {
    "id": "manual_milagre_o_pastor_forca_do_rebanho_superior",
    "name": "Força do Rebanho Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Pastor • Graça 23 (nível 13)",
    "cost": "Acesso pela Graça",
    "effect": "Com uma ação padrão, você escolhe um aliado a até 9 metros. Por 5 turnos, ele recebe 30 pontos de Destreza ou Força, à sua escolha."
  },
  {
    "id": "manual_milagre_o_pastor_proximo_passo_superior",
    "name": "Próximo Passo Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Pastor • Graça 24 (nível 14)",
    "cost": "Acesso pela Graça",
    "effect": "Com uma ação padrão, você escolhe um aliado a até 4,5 metros. Pelos próximos 5 turnos, os 3 próximos testes dele recebem vantagem."
  },
  {
    "id": "manual_milagre_o_pastor_presenca_inspiradora_superior",
    "name": "Presença Inspiradora Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Pastor • Graça 25 (nível 15)",
    "cost": "Acesso pela Graça",
    "effect": "Enquanto estiver a até 6 metros do Fiel, todos os aliados recebem 15 em testes de perícia, incluindo ataques."
  },
  {
    "id": "manual_milagre_o_julgamento_golpe_de_veredito",
    "name": "Golpe de Veredito",
    "tradition": "Milagre",
    "tierOrDomain": "O Julgamento • Graça 1-2 (nível 1)",
    "cost": "Acesso pela Graça",
    "effect": "Como ação rápida, você imbui uma arma que tocar com poder. Por 5 turnos, a arma passa a causar 2 pontos de dano adicionais."
  },
  {
    "id": "manual_milagre_o_julgamento_ruina_da_defesa",
    "name": "Ruína da Defesa",
    "tradition": "Milagre",
    "tierOrDomain": "O Julgamento • Graça 3-4 (nível 2)",
    "cost": "Acesso pela Graça",
    "effect": "Com uma ação padrão, você escolhe um inimigo a até 9 metros. Por 1 minuto, a Armadura dele é reduzida em 5. Esta habilidade é acumulativa."
  },
  {
    "id": "manual_milagre_o_julgamento_censura_sagrada",
    "name": "Censura Sagrada",
    "tradition": "Milagre",
    "tierOrDomain": "O Julgamento • Graça 5-6 (nível 3)",
    "cost": "Acesso pela Graça",
    "effect": "Ao atingir um inimigo com um ataque, você impede que ele seja curado por milagres ou magia arcana por 5 turnos."
  },
  {
    "id": "manual_milagre_o_julgamento_forja_de_arma_rudimentar",
    "name": "Forja de Arma Rudimentar",
    "tradition": "Milagre",
    "tierOrDomain": "O Julgamento • Graça 7-8 (nível 4)",
    "cost": "Acesso pela Graça",
    "effect": "Com uma ação padrao e nao se movendo neste turno, você cria uma arma simples e rudimentar feita com algo do ambiente, voce deve ter perícia de pelo menos 50 pontos nesta arma, esta arma é destruida após 1 minuto."
  },
  {
    "id": "manual_milagre_o_julgamento_reflexo_da_ira",
    "name": "Reflexo da Ira",
    "tradition": "Milagre",
    "tierOrDomain": "O Julgamento • Graça 9-10 (nível 5)",
    "cost": "Acesso pela Graça",
    "effect": "Como ação rápida, você faz com que o próximo dano refletido por sua proteção seja igual à metade da sua RD total, por 5 turnos."
  },
  {
    "id": "manual_milagre_o_julgamento_golpe_de_veredito_aprimorado",
    "name": "Golpe de Veredito Aprimorado",
    "tradition": "Milagre",
    "tierOrDomain": "O Julgamento • Graça 11-12 (nível 6)",
    "cost": "Acesso pela Graça",
    "effect": "Como ação rápida, você imbui uma arma que tocar com poder. Por 5 turnos, a arma passa a causar 3 pontos de dano adicionais."
  },
  {
    "id": "manual_milagre_o_julgamento_ruina_da_defesa_aprimorada",
    "name": "Ruína da Defesa Aprimorada",
    "tradition": "Milagre",
    "tierOrDomain": "O Julgamento • Graça 13-14 (nível 7)",
    "cost": "Acesso pela Graça",
    "effect": "Com uma ação rapida, você escolhe um inimigo a até 9 metros. Por 1 minuto, a Armadura dele é reduzida em 5. Esta habilidade é acumulativa."
  },
  {
    "id": "manual_milagre_o_julgamento_censura_sagrada_aprimorada",
    "name": "Censura Sagrada Aprimorada",
    "tradition": "Milagre",
    "tierOrDomain": "O Julgamento • Graça 15-16 (nível 8)",
    "cost": "Acesso pela Graça",
    "effect": "Ao atingir um inimigo com um ataque, você impede que ele seja curado por milagres ou magia arcana por 5 turnos. Além disso, sempre que ele receber uma cura Sagrada ou Arcana enquanto esta habilidade estiver ativa, o inimigo recebe 1d4 de dano"
  },
  {
    "id": "manual_milagre_o_julgamento_forja_de_arma_rudimentar_aprimorada",
    "name": "Forja de Arma Rudimentar Aprimorada",
    "tradition": "Milagre",
    "tierOrDomain": "O Julgamento • Graça 17-18 (nível 9)",
    "cost": "Acesso pela Graça",
    "effect": "Com uma ação rapida e nao se movendo neste turno, você cria uma arma simples e rudimentar feita com algo do ambiente, voce deve ter perícia de pelo menos 50 pontos nesta arma, esta arma é destruida após 1 minuto. Além disso, a arma é criada com um bonus de +2 de dano."
  },
  {
    "id": "manual_milagre_o_julgamento_reflexo_da_ira_aprimorado",
    "name": "Reflexo da Ira Aprimorado",
    "tradition": "Milagre",
    "tierOrDomain": "O Julgamento • Graça 19-20 (nível 10)",
    "cost": "Acesso pela Graça",
    "effect": "Como ação rápida, você faz com que o próximo dano refletido por sua proteção seja igual à RD total que você possua, por 5 turnos."
  },
  {
    "id": "manual_milagre_o_julgamento_golpe_de_veredito_superior",
    "name": "Golpe de Veredito Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Julgamento • Graça 21 (nível 11)",
    "cost": "Acesso pela Graça",
    "effect": "Como ação rápida, você imbui uma arma que tocar com poder. Por 5 turnos, a arma passa a causar 4 pontos de dano adicionais."
  },
  {
    "id": "manual_milagre_o_julgamento_ruina_da_defesa_superior",
    "name": "Ruína da Defesa Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Julgamento • Graça 22 (nível 12)",
    "cost": "Acesso pela Graça",
    "effect": "Com uma ação rapida, você escolhe um inimigo a até 9 metros. Por 1 minuto, a Armadura dele é reduzida em 10. Esta habilidade é acumulativa até o maximo de 20."
  },
  {
    "id": "manual_milagre_o_julgamento_censura_sagrada_superior",
    "name": "Censura Sagrada Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Julgamento • Graça 23 (nível 13)",
    "cost": "Acesso pela Graça",
    "effect": "Ao atingir um inimigo com um ataque, você impede que ele seja curado por milagres ou magia arcana por 10 turnos. Além disso, sempre que ele receber uma cura Sagrada ou Arcana enquanto esta habilidade estiver ativa, o inimigo recebe 1d6 de dano"
  },
  {
    "id": "manual_milagre_o_julgamento_forja_de_arma_rudimentar_superior",
    "name": "Forja de Arma Rudimentar Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Julgamento • Graça 24 (nível 14)",
    "cost": "Acesso pela Graça",
    "effect": "Com uma ação rapida, você cria uma arma simples e rudimentar feita com algo do ambiente, voce deve ter perícia de pelo menos 50 pontos nesta arma, esta arma é destruida após 10 minuto ou voce larga-la. Além disso, a arma é criada com um bonus de +4 de dano."
  },
  {
    "id": "manual_milagre_o_julgamento_reflexo_da_ira_superior",
    "name": "Reflexo da Ira Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Julgamento • Graça 25 (nível 15)",
    "cost": "Acesso pela Graça",
    "effect": "Como ação padrao, você faz com que o próximo dano refletido por sua proteção seja igual ao dobro da sua RD total, por 5 turnos."
  },
  {
    "id": "manual_milagre_o_martirio_intervencao_sacrificial",
    "name": "Intervenção Sacrificial",
    "tradition": "Milagre",
    "tierOrDomain": "O Martírio • Graça 1-2 (nível 1)",
    "cost": "Acesso pela Graça",
    "effect": "Sempre que um aliado adjacente a você for atingido por um ataque, você pode, como reação, redirecionar esse ataque para si."
  },
  {
    "id": "manual_milagre_o_martirio_carne_em_muralha",
    "name": "Carne em Muralha",
    "tradition": "Milagre",
    "tierOrDomain": "O Martírio • Graça 3-4 (nível 2)",
    "cost": "Acesso pela Graça",
    "effect": "Você perde 5 de Armadura máxima e recebe 1 de RD para cada aliado com alma a até 1,5 metros de você."
  },
  {
    "id": "manual_milagre_o_martirio_presenca_inquebravel",
    "name": "Presença Inquebrável",
    "tradition": "Milagre",
    "tierOrDomain": "O Martírio • Graça 5-6 (nível 3)",
    "cost": "Acesso pela Graça",
    "effect": "Inimigos adjacentes a você não podem usar Passo Tático nem Desengajar."
  },
  {
    "id": "manual_milagre_o_martirio_sangue_por_sangue",
    "name": "Sangue por Sangue",
    "tradition": "Milagre",
    "tierOrDomain": "O Martírio • Graça 7-8 (nível 4)",
    "cost": "Acesso pela Graça",
    "effect": "Reduza seu BD em 1 faixa. Enquanto este milagre estiver ativo, sempre que um inimigo acertar você com um ataque corpo a corpo, ele sofre 1 de dano."
  },
  {
    "id": "manual_milagre_o_martirio_corpo_consagrado",
    "name": "Corpo Consagrado",
    "tradition": "Milagre",
    "tierOrDomain": "O Martírio • Graça 9-10 (nível 5)",
    "cost": "Acesso pela Graça",
    "effect": "Você recebe +2 de Vida máxima."
  },
  {
    "id": "manual_milagre_o_martirio_intervencao_sacrificial_aprimorada",
    "name": "Intervenção Sacrificial Aprimorada",
    "tradition": "Milagre",
    "tierOrDomain": "O Martírio • Graça 11-12 (nível 6)",
    "cost": "Acesso pela Graça",
    "effect": "Sempre que um aliado adjacente a você for atingido por um ataque, você pode, como reação, redirecionar esse ataque para si. Além disso, o dano sofrido por esse ataque é reduzido em 1."
  },
  {
    "id": "manual_milagre_o_martirio_carne_em_muralha_aprimorada",
    "name": "Carne em Muralha Aprimorada",
    "tradition": "Milagre",
    "tierOrDomain": "O Martírio • Graça 13-14 (nível 7)",
    "cost": "Acesso pela Graça",
    "effect": "Você perde 5 de Armadura máxima e recebe 1 de RD para cada aliado com alma a até 1,5 metros de você. Além disso, enquanto houver ao menos 3 aliados com alma próximos, você recebe +1 de RD adicional."
  },
  {
    "id": "manual_milagre_o_martirio_presenca_inquebravel_aprimorada",
    "name": "Presença Inquebrável Aprimorada",
    "tradition": "Milagre",
    "tierOrDomain": "O Martírio • Graça 15-16 (nível 8)",
    "cost": "Acesso pela Graça",
    "effect": "Inimigos adjacentes a você não podem usar Passo Tático nem Desengajar. Além disso, ao tentar se afastar de você, você pode realizar um único ataque de oportunidade no turno sem usar sua reação."
  },
  {
    "id": "manual_milagre_o_martirio_sangue_por_sangue_aprimorado",
    "name": "Sangue por Sangue Aprimorado",
    "tradition": "Milagre",
    "tierOrDomain": "O Martírio • Graça 17-18 (nível 9)",
    "cost": "Acesso pela Graça",
    "effect": "Reduza seu BD em 1 faixa. Enquanto este milagre estiver ativo, sempre que um inimigo acertar você com um ataque corpo a corpo, ele sofre 2 de dano."
  },
  {
    "id": "manual_milagre_o_martirio_corpo_consagrado_aprimorado",
    "name": "Corpo Consagrado Aprimorado",
    "tradition": "Milagre",
    "tierOrDomain": "O Martírio • Graça 19-20 (nível 10)",
    "cost": "Acesso pela Graça",
    "effect": "Agora voce recebe +4 de Vida máxima."
  },
  {
    "id": "manual_milagre_o_martirio_intervencao_sacrificial_superior",
    "name": "Intervenção Sacrificial Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Martírio • Graça 21 (nível 11)",
    "cost": "Acesso pela Graça",
    "effect": "Sempre que um aliado adjacente a você for atingido por um ataque, você pode, como reação, redirecionar esse ataque para si. Além disso, o dano sofrido por esse ataque é reduzido em 2."
  },
  {
    "id": "manual_milagre_o_martirio_carne_em_muralha_superior",
    "name": "Carne em Muralha Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Martírio • Graça 22 (nível 12)",
    "cost": "Acesso pela Graça",
    "effect": "Você perde 5 de Armadura máxima e recebe 1 de RD para cada aliado com alma a até 1,5 metros de você. Além disso, enquanto houver ao menos 3 aliados com alma próximos, você recebe +2 de RD adicional."
  },
  {
    "id": "manual_milagre_o_martirio_presenca_inquebravel_superior",
    "name": "Presença Inquebrável Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Martírio • Graça 23 (nível 13)",
    "cost": "Acesso pela Graça",
    "effect": "Inimigos adjacentes a você não podem usar Passo Tático nem Desengajar. Além disso, ao tentar se afastar de você, você pode realizar um único ataque de oportunidade no turno sem usar sua reação com +20 de acerto."
  },
  {
    "id": "manual_milagre_o_martirio_sangue_por_sangue_superior",
    "name": "Sangue por Sangue Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Martírio • Graça 24 (nível 14)",
    "cost": "Acesso pela Graça",
    "effect": "Reduza seu BD em 1 faixa. Enquanto este milagre estiver ativo, sempre que um inimigo acertar você com um ataque corpo a corpo, ele sofre 3 de dano."
  },
  {
    "id": "manual_milagre_o_martirio_corpo_consagrado_superior",
    "name": "Corpo Consagrado Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Martírio • Graça 25 (nível 15)",
    "cost": "Acesso pela Graça",
    "effect": "Você recebe +6 de Vida máxima."
  },
  {
    "id": "manual_milagre_o_forjador_arma_abencoada",
    "name": "Arma Abençoada",
    "tradition": "Milagre",
    "tierOrDomain": "O Forjador • Graça 1-2 (nível 1)",
    "cost": "Acesso pela Graça",
    "effect": "Com 1 minuto de orações, você pode manter uma arma abençoada. Ela causa +1 de dano."
  },
  {
    "id": "manual_milagre_o_forjador_armadura_abencoada",
    "name": "Armadura Abençoada",
    "tradition": "Milagre",
    "tierOrDomain": "O Forjador • Graça 3-4 (nível 2)",
    "cost": "Acesso pela Graça",
    "effect": "Com 1 minuto de orações, você pode manter uma armadura abençoada. Ela recebe +1 de RD."
  },
  {
    "id": "manual_milagre_o_forjador_reparos_do_oficio",
    "name": "Reparos do Ofício",
    "tradition": "Milagre",
    "tierOrDomain": "O Forjador • Graça 5-6 (nível 3)",
    "cost": "Acesso pela Graça",
    "effect": "Com 1 hora, você pode reparar qualquer arma ou armadura simples, não mágica e de material comum."
  },
  {
    "id": "manual_milagre_o_forjador_oficina_consagrada",
    "name": "Oficina Consagrada",
    "tradition": "Milagre",
    "tierOrDomain": "O Forjador • Graça 7-8 (nível 4)",
    "cost": "Acesso pela Graça",
    "effect": "Você pode criar ou consertar qualquer arma, armadura ou munição em metade do tempo normal."
  },
  {
    "id": "manual_milagre_o_forjador_familiaridade_perfeita",
    "name": "Familiaridade Perfeita",
    "tradition": "Milagre",
    "tierOrDomain": "O Forjador • Graça 9-10 (nível 5)",
    "cost": "Acesso pela Graça",
    "effect": "Você sempre tem, no mínimo, 40% de acerto com qualquer arma que tenha criado."
  },
  {
    "id": "manual_milagre_o_forjador_arma_abencoada_aprimorada",
    "name": "Arma Abençoada Aprimorada",
    "tradition": "Milagre",
    "tierOrDomain": "O Forjador • Graça 11-12 (nível 6)",
    "cost": "Acesso pela Graça",
    "effect": "Agora você pode manter duas armas abençoadas. Cada uma delas causa +2 de dano."
  },
  {
    "id": "manual_milagre_o_forjador_armadura_abencoada_aprimorada",
    "name": "Armadura Abençoada Aprimorada",
    "tradition": "Milagre",
    "tierOrDomain": "O Forjador • Graça 13-14 (nível 7)",
    "cost": "Acesso pela Graça",
    "effect": "Agora você pode manter duas armaduras abençoadas. Cada uma delas recebe +2 de RD."
  },
  {
    "id": "manual_milagre_o_forjador_reparos_do_oficio_aprimorado",
    "name": "Reparos do Ofício Aprimorado",
    "tradition": "Milagre",
    "tierOrDomain": "O Forjador • Graça 15-16 (nível 8)",
    "cost": "Acesso pela Graça",
    "effect": "Você pode reparar qualquer arma, armadura ou munição simples, não mágica e de material comum, bem como objetos de até 1,5 metros de tamanho. Além disso, o tempo necessário é reduzido à metade."
  },
  {
    "id": "manual_milagre_o_forjador_oficina_consagrada_aprimorada",
    "name": "Oficina Consagrada Aprimorada",
    "tradition": "Milagre",
    "tierOrDomain": "O Forjador • Graça 17-18 (nível 9)",
    "cost": "Acesso pela Graça",
    "effect": "Você pode criar ou consertar qualquer arma, armadura ou munição em metade do tempo normal. Além disso, itens criados por você contam como de qualidade superior, recebendo +1 de dano ou +1 de RD, conforme o tipo."
  },
  {
    "id": "manual_milagre_o_forjador_familiaridade_perfeita_aprimorada",
    "name": "Familiaridade Perfeita Aprimorada",
    "tradition": "Milagre",
    "tierOrDomain": "O Forjador • Graça 19-20 (nível 10)",
    "cost": "Acesso pela Graça",
    "effect": "Você sempre tem, no mínimo, 60% de acerto com qualquer arma que tenha criado."
  },
  {
    "id": "manual_milagre_o_forjador_arma_abencoada_superior",
    "name": "Arma Abençoada Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Forjador • Graça 21 (nível 11)",
    "cost": "Acesso pela Graça",
    "effect": "Agora você pode manter três armas abençoadas. Cada uma delas causa +3 de dano."
  },
  {
    "id": "manual_milagre_o_forjador_armadura_abencoada_superior",
    "name": "Armadura Abençoada Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Forjador • Graça 22 (nível 12)",
    "cost": "Acesso pela Graça",
    "effect": "Agora você pode manter três armaduras abençoadas. Cada uma delas recebe +3 de RD."
  },
  {
    "id": "manual_milagre_o_forjador_reparos_do_oficio_superior",
    "name": "Reparos do Ofício Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Forjador • Graça 23 (nível 13)",
    "cost": "Acesso pela Graça",
    "effect": "Você pode reparar qualquer arma, armadura ou munição simples, não mágica e de material comum, bem como objetos de até 3 metros de tamanho. Além disso, o tempo necessário é reduzido à metade e o item reparado recupera sua forma de maneira impecável."
  },
  {
    "id": "manual_milagre_o_forjador_oficina_consagrada_superior",
    "name": "Oficina Consagrada Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Forjador • Graça 24 (nível 14)",
    "cost": "Acesso pela Graça",
    "effect": "Você pode criar ou consertar qualquer arma, armadura ou munição em metade do tempo normal. Além disso, itens criados por você contam como de excelência absoluta, recebendo +2 de dano ou +2 de RD, conforme o tipo."
  },
  {
    "id": "manual_milagre_o_forjador_familiaridade_perfeita_superior",
    "name": "Familiaridade Perfeita Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Forjador • Graça 25 (nível 15)",
    "cost": "Acesso pela Graça",
    "effect": "Você sempre tem, no mínimo, 80% de acerto com qualquer arma que tenha criado."
  },
  {
    "id": "manual_milagre_o_lider_imobilizacao_por_ordem",
    "name": "Imobilização por Ordem",
    "tradition": "Milagre",
    "tierOrDomain": "O Líder • Graça 1-2 (nível 1)",
    "cost": "Acesso pela Graça",
    "effect": "Como uma ação padrão, você cria mãos, correntes ou força invisível e escolhe um inimigo a até 9 metros. Ele deve realizar um teste de Esquiva; em caso de falha, não pode andar por 2 turnos."
  },
  {
    "id": "manual_milagre_o_lider_figura_animada",
    "name": "Figura Animada",
    "tradition": "Milagre",
    "tierOrDomain": "O Líder • Graça 3-4 (nível 2)",
    "cost": "Acesso pela Graça",
    "effect": "Você dá vida a uma única figura humanoide ou animal. Ela deve ter o mesmo tamanho de sua versão original e recebe 1/4 de seus atributos e perícias."
  },
  {
    "id": "manual_milagre_o_lider_comando_tatico",
    "name": "Comando Tático",
    "tradition": "Milagre",
    "tierOrDomain": "O Líder • Graça 5-6 (nível 3)",
    "cost": "Acesso pela Graça",
    "effect": "Gaste uma ação padrão e dê uma ordem. Um aliado seu a no máximo 9 metros pode realizar um ataque, usar um item ou se mover 3 metros sem causar ataques de oportunidade."
  },
  {
    "id": "manual_milagre_o_lider_pequenos_servidores",
    "name": "Pequenos Servidores",
    "tradition": "Milagre",
    "tierOrDomain": "O Líder • Graça 7-8 (nível 4)",
    "cost": "Acesso pela Graça",
    "effect": "Com 1 dia, você faz com que uma criatura ganhe vida. O número maximo de criaturas é similar ao seu nível de graça. Essas criaturas não atacam, possuem 1 de HP, são do tamanho de gatos ou ratos e obedecem suas ordens simples."
  },
  {
    "id": "manual_milagre_o_lider_criacoes_fortificadas",
    "name": "Criações Fortificadas",
    "tradition": "Milagre",
    "tierOrDomain": "O Líder • Graça 9-10 (nível 5)",
    "cost": "Acesso pela Graça",
    "effect": "Criaturas que você crie por magia arcana ou milagres recebem +1 de Vida e +1 de RD."
  },
  {
    "id": "manual_milagre_o_lider_imobilizacao_por_ordem_aprimorada",
    "name": "Imobilização por Ordem Aprimorada",
    "tradition": "Milagre",
    "tierOrDomain": "O Líder • Graça 11-12 (nível 6)",
    "cost": "Acesso pela Graça",
    "effect": "Agora este milagre também causa Restrito."
  },
  {
    "id": "manual_milagre_o_lider_figura_animada_aprimorada",
    "name": "Figura Animada Aprimorada",
    "tradition": "Milagre",
    "tierOrDomain": "O Líder • Graça 13-14 (nível 7)",
    "cost": "Acesso pela Graça",
    "effect": "Agora voce pode escolher entre dar vida a duas criaturas, ou uma com 1/2 dos atributos e pericias da original."
  },
  {
    "id": "manual_milagre_o_lider_comando_tatico_aprimorado",
    "name": "Comando Tático Aprimorado",
    "tradition": "Milagre",
    "tierOrDomain": "O Líder • Graça 15-16 (nível 8)",
    "cost": "Acesso pela Graça",
    "effect": "Agora aliados realizam este ataque com vantagem e se movem 6 metros."
  },
  {
    "id": "manual_milagre_o_lider_pequenos_servidores_aprimorados",
    "name": "Pequenos Servidores Aprimorados",
    "tradition": "Milagre",
    "tierOrDomain": "O Líder • Graça 17-18 (nível 9)",
    "cost": "Acesso pela Graça",
    "effect": "Agora voce pode criar duas criaturas a mais, elas podem receber seu HP em dano no lugar de um aliado adjacente, este dano nao pode ser reduzido."
  },
  {
    "id": "manual_milagre_o_lider_criacoes_fortificadas_aprimoradas",
    "name": "Criações Fortificadas Aprimoradas",
    "tradition": "Milagre",
    "tierOrDomain": "O Líder • Graça 19-20 (nível 10)",
    "cost": "Acesso pela Graça",
    "effect": "Agora, criaturas que você crie por magia arcana ou milagres recebem +2 de Vida e +2 de RD."
  },
  {
    "id": "manual_milagre_o_lider_imobilizacao_por_ordem_superior",
    "name": "Imobilização por Ordem Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Líder • Graça 21 (nível 11)",
    "cost": "Acesso pela Graça",
    "effect": "Como uma ação, você cria mãos, correntes ou força invisível e escolhe um inimigo a até 9 metros. Ele deve realizar um teste de Esquiva; em caso de falha, não pode andar por 2 turnos, além disso ele recebe a condicao Incapacitado."
  },
  {
    "id": "manual_milagre_o_lider_figura_animada_superior",
    "name": "Figura Animada Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Líder • Graça 22 (nível 12)",
    "cost": "Acesso pela Graça",
    "effect": "Agora voce pode escolher entre dar vida a tres criaturas, ou uma com os atributos e pericias da original."
  },
  {
    "id": "manual_milagre_o_lider_comando_tatico_superior",
    "name": "Comando Tático Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Líder • Graça 23 (nível 13)",
    "cost": "Acesso pela Graça",
    "effect": "Agora aliados realizam este ataque com duas vantagens e se movem 9 metros."
  },
  {
    "id": "manual_milagre_o_lider_pequenos_servidores_superior",
    "name": "Pequenos Servidores Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Líder • Graça 24 (nível 14)",
    "cost": "Acesso pela Graça",
    "effect": "Agora voce pode criar o dobro de criaturas a mais, elas podem receber seu HP em dano no lugar de um aliado adjacente, este dano nao pode ser reduzido."
  },
  {
    "id": "manual_milagre_o_lider_criacoes_fortificadas_superior",
    "name": "Criações Fortificadas Superior",
    "tradition": "Milagre",
    "tierOrDomain": "O Líder • Graça 25 (nível 15)",
    "cost": "Acesso pela Graça",
    "effect": "Criaturas que você crie por magia arcana ou milagres recebem +3 de Vida e +3 de RD. Agora este milagre é a forma superior de Criações Fortificadas e substitui suas versões anteriores. O Ritualista; {{quote; Magia herdada, recebida pela energia constante do ambiente ou obtida por meio do estudo arcano não são as únicas formas de alcançar o poder místico. Há aqueles que roubam, se apropriam ou negociam com entidades superiores, desafiando o mundo e suas leis. Esses indivíduos são chamados de ritualistas, sejam eles bons ou maus, tomando seus poderes à força ou recebendo-os de bom grado. {{attribution Diego , O Goblin Herege}}"
  },
  {
    "id": "manual_pacto_infernal_promessa_de_autoridade",
    "name": "Promessa de Autoridade",
    "tradition": "Pacto",
    "tierOrDomain": "Pacto Infernal • Melhoria",
    "cost": "Pagamento variável por nível do patrono",
    "effect": "Categoria: Melhoria; Pagamento: • Patrono Nível 1: Entregue 200 moedas de ouro, um favor social relevante ou prometer servir ao infernal.. • Patrono Nível 2: +100 moedas de ouro ou um favor adicional que comprometa sua reputação local. • Patrono Nível 3: +250 moedas de ouro e um favor que envolva corromper ou manipular uma figura de autoridade. • Patrono Nível 4: +500 moedas de ouro, um juramento vinculante de obediência política e a entrega de um segredo comprometedor seu ou de um aliado. • Patrono Nível 5: +1.000 moedas de ouro, servidão contratual permanente ao infernal e a obrigação de arruinar socialmente um inocente ou aliado. Efeito: Escolha 1 perícia social ao adquirir este pacto. • No nível 1, essa perícia recebe +10. • No nível 3, o bônus sobe para +15. • No nível 5, o bônus sobe para +20 e você pode com uma açao padrao impor uma ordem simples que não o cause dano direto com uma ação padrão de duração em um alvo a até 6 metros que falhe em um teste de carisma. • No nível 7, o bônus sobe para +25 e vantagem, e você pode com uma açao padrão impor uma ordem que não o cause dano direto com uma ação padrão de duração em um alvo a até 9 metros que falhe em um teste de carisma com desvantagem. • No nível 9, o bônus sobe para +30 e vantagem, e você pode com uma ação padrao impor uma ordem simples que não o cause dano direto com um turno completo de duração em um alvo a até 9 metros que falhe em um teste de carisma com desvantagem."
  },
  {
    "id": "manual_pacto_infernal_marca_do_acoite",
    "name": "Marca do Açoite",
    "tradition": "Pacto",
    "tierOrDomain": "Pacto Infernal • Poder",
    "cost": "Pagamento variável por nível do patrono",
    "effect": "Categoria: Poder; Pagamento: • Patrono Nível 1: Sangue próprio em ritual (-1d4 HP máximo), 1 cicatriz permanente (1d10 atributo físico aleatório) ou sacrifícios valiosos ou pessoais à escolha do infernal, quando ele desejar. • Patrono Nível 2: +1 ponto fixo de HP máximo perdido no ritual ou -5 adicionais no atributo afetado pela cicatriz. • Patrono Nível 3: +1 de HP máximo perdido e uma marca profana dolorosa que sangra sempre que você usa o poder. • Patrono Nível 4: +2 de HP máximo perdido, a cicatriz reduz dois atributos físicos aleatórios e exige um sacrifício pessoal. • Patrono Nível 5: Metade do seu HP máximo atual é drenada permanentemente no ritual (mínimo 1), além de duas cicatrizes permanentes e sacrifícios exigidos. Efeito: Você recebe um ataque corpo a corpo com energias do pecado. • No nível 1, ele causa 1d6 de dano com 65% de acerto. • No nível 2, aumenta para 1d6 + 1 de dano com 60% de acerto. • No nível 4, aumenta para 1d8 de dano com 65% de acerto. • No nível 6, aumenta para 1d10 de dano com 70% de acerto. • No nível 8, aumenta para 2d6 de dano com 75% de acerto. • No nível 10, aumenta para 2d8 de dano com 80% de acerto."
  },
  {
    "id": "manual_pacto_infernal_contrato_da_proeza",
    "name": "Contrato da Proeza",
    "tradition": "Pacto",
    "tierOrDomain": "Pacto Infernal • Melhoria",
    "cost": "Pagamento variável por nível do patrono",
    "effect": "Categoria: Melhoria; Pagamento: • Patrono Nível 1: Complete uma tarefa perigosa em nome do infernal, entregue 150 moedas de ouro ou perca 20 pontos de uma perícia física à escolha do infernal. • Patrono Nível 2: +100 moedas de ouro ou -10 pontos adicionais na perícia física escolhida. • Patrono Nível 3: +250 moedas de ouro e a perda de 20 pontos em uma segunda perícia (física ou de combate). • Patrono Nível 4: +500 moedas de ouro, duas tarefas mortais e -10 permanente em um atributo mental à escolha do infernal. • Patrono Nível 5: +1.000 moedas de ouro, a perda definitiva de 40 pontos distribuídos entre perícias físicas e a obrigação de aceitar qualquer duelo ou; desafio físico imposto pelo infernal. Efeito: Escolha 1 atributo físico entre Força, Destreza ou Constituição; • No nível 2, seu atriburo aumenta em +20. Esse valor conta para bonus em pericias, dano ou defesas que usem o atributo escolhido. • No nível 6, escolha outro atributo físico ou o mesmo anterior: ele recebe +20 adicional. Esse valor conta para bonus em pericias, dano ou defesas que usem o atributo escolhido."
  },
  {
    "id": "manual_pacto_infernal_lamina_do_desespero",
    "name": "Lâmina do Desespero",
    "tradition": "Pacto",
    "tierOrDomain": "Pacto Infernal • Pacto",
    "cost": "Pagamento variável por nível do patrono",
    "effect": "• Pagamento: • Patrono Nível 1: Pague 250 moedas de ouro ou aceite uma marca infernal visível no corpo e empunhe sua arma contra quem o infernal ordenar. • Patrono Nível 2: +150 moedas de ouro e a arma passa a exigir sangue (ao menos 1 ponto de dano causado) toda vez que for sacada. • Patrono Nível 3: +300 moedas de ouro, a marca se espalha pelo braço e você sofre -10 em interações sociais pacíficas enquanto portar a arma. • Patrono Nível 4: +600 moedas de ouro e, uma vez por sessão, o infernal pode forçar você a atacar o alvo mais próximo (inclusive aliados). • Patrono Nível 5: +1.200 moedas de ouro, sua alma fica vinculada à lâmina (impedindo o uso de qualquer outra arma) e o infernal pode exigir a execução de um alvo específico a qualquer momento sob pena de ruptura fatal. Efeito: Escolha uma arma ao selar o pacto, ela recebe um fortalecimento infernal. • No nível 1, ela ganha +1 em dano. • No nível 3, o bônus sobe para +2 em dano. • No nível 6, além do bônus, ela ignora 2 pontos de RD. • No nível 9, ela ignora 4 pontos de RD. Sempre que você acertar um alvo Atordoado, Caido, Cego, Amedrontado, Ferido ou com sucesso otimo o dano da arma aumenta em +1d6 adicional."
  },
  {
    "id": "manual_pacto_infernal_voto_da_corrupcao",
    "name": "Voto da Corrupção",
    "tradition": "Pacto",
    "tierOrDomain": "Pacto Infernal • Melhoria",
    "cost": "Pagamento variável por nível do patrono",
    "effect": "Categoria: Melhoria; Pagamento: • Patrono Nível 1: Aceite uma corrupção visível a todos ao realizar um desejo do infernal, ou pague 50 moedas de ouro por nível do pacto. • Patrono Nível 2: +50 moedas de ouro por nível do pacto (total 100 PO/nível) ou a corrupção impõe -5 em testes sociais com fiéis e civis. • Patrono Nível 3: +100 moedas de ouro por nível do pacto (total 150 PO/nível) e a corrupção causa dor constante (-1 de HP máximo). • Patrono Nível 4: +200 moedas de ouro por nível do pacto (total 250 PO/nível), a corrupção deforma parte do corpo (-10 em Carisma) e pode exigir um ato profano por semana. • Patrono Nível 5: +400 moedas de ouro por nível do pacto (total 450 PO/nível), corrupção severa irreversível (-20 em Carisma e repulsa automática de animais e fiéis) e submissão total aos desejos do infernal. Efeito: A energia profana penetra seu corpo te deixando mais resistente; • No nível 1, você recebe +2 em Defesa. • No nível 5, esse bônus sobe para +5 em Defesa total e +2 em RD. • No nível 10, você recebe +8 em Defesa total e +3 em RD."
  },
  {
    "id": "manual_pacto_infernal_chama_do_julgamento",
    "name": "Chama do Julgamento",
    "tradition": "Pacto",
    "tierOrDomain": "Pacto Infernal • Poder",
    "cost": "Pagamento variável por nível do patrono",
    "effect": "Categoria: Poder; Pagamento: • Patrono Nível 1: Ofereça algum sacrificio vivo da sua raça ao infernal para recaregar da habilidade.. • Patrono Nível 2: O sacrifício precisa ter vínculo emocional, nome conhecido ou algum valor social para você. • Patrono Nível 3: Exige 2 sacrifícios vivos da sua raça por recarga, além de 1d4 de dano de queimadura não reduzível em você ao disparar. • Patrono Nível 4: Exige 3 sacrifícios vivos da sua raça por recarga e reduz seu HP máximo em 1 ponto permanente a cada 3 recargas realizadas. • Patrono Nível 5: Exige o sacrifício de um inocente ou aliado próximo da sua raça por recarga, e cada disparo consome 2 pontos de HP máximo permanentemente. Efeito: Você recebe um unico use de ataque à distância de fogo infernal. • No nível 4, ele causa 3d6 de dano com 100% a até 9 metros. • No nível 6, causa 4d6 e passa a empurrar 3m em falha de esquiva, com 100% a até 12 metros. • No nível 8, causa 6d6, ignora cobertura parcial e passa a empurrar 3m em falha de esquiva, com 100% a até 18 metros. . • No nível 10, causa 8d6, aplica queimadura infernal, impedindo cura natural até o próximo descanso longo, ignora cobertura parcial e passa a empurrar 3m em falha de esquiva, com 100% a até 18 metros.."
  },
  {
    "id": "manual_pacto_feerico_bruma_dos_passos",
    "name": "Bruma dos Passos",
    "tradition": "Pacto",
    "tierOrDomain": "Pacto Feérico • Poder",
    "cost": "Pagamento variável por nível do patrono",
    "effect": "Categoria: Poder; Pagamento: • Patrono Nível 1: Entregue um segredo pessoal, passe uma noite inteira em um lugar selvagem a pedido do feérico ou ofereça algo de valor sentimental a ele. • Patrono Nível 2: +1 segredo de um aliado próximo ou 3 noites consecutivas isolado em território feérico/selvagem. • Patrono Nível 3: Entregue uma memória afetiva importante (você esquece o evento) e abandone um objeto sentimental insubstituível. • Patrono Nível 4: Entregue sua sombra ou reflexo ao feérico (você não projeta mais sombra nem aparece em espelhos, sofrendo -15 em testes sociais com supersticiosos). • Patrono Nível 5: Entregue sua liberdade de ir e vir por 1 ano e 1 dia (o feérico pode convocá-lo a qualquer instante para servir em sua corte) e apague da mente de todos que o conhecem uma lembrança sobre você. Efeito: Ao gastar um minuto em ritual, você se envolve em névoa feérica, tornando seu corpo breve e difícil de acompanhar. • No nível 1, você recebe +10 em Furtividade e pode atravessar frestas e espaços apertados com largura de no minimo 30 cm por 10 minutos. • No nível 3, você recebe +15 em Furtividade e pode se mover através de vegetação densa sem sofrer penalidades de deslocamento. • No nível 5, você recebe +20 em Furtividade e, com uma ação padrão, pode se desfazer em névoa por 1 turno, tornando-se incapaz de sofrer agarrões e permitindo atravessar espaços pequenos. • No nível 7, você recebe +25 em Furtividade e, enquanto estiver em névoa feérica, pode atravessar aberturas de até 15 cm e ignorar terreno difícil natural. • No nível 9, você recebe +30 em Furtividade e, com uma ação rapida, pode surgir em um ponto visível a até 9 metros de onde estava, como se tivesse deslizado pelo ar."
  },
  {
    "id": "manual_pacto_feerico_espelho_da_corte",
    "name": "Espelho da Corte",
    "tradition": "Pacto",
    "tierOrDomain": "Pacto Feérico • Poder",
    "cost": "Pagamento variável por nível do patrono",
    "effect": "Categoria: Poder; Pagamento: • Patrono Nível 1: Entregue algo que represente sua aparência, aceite uma marca bela e estranha no corpo ou recite seu nome verdadeiro diante do pacto.. • Patrono Nível 2: Ceda uma característica física marcante (cor dos olhos, tom de voz ou traço facial) que passa a pertencer ao feérico. • Patrono Nível 3: A marca feérica cobre metade do rosto ou corpo e você fica incapaz de contar mentiras diretas sem usar a duplicata. • Patrono Nível 4: Você cede o direito sobre sua própria imagem; o feérico pode assumir sua aparência no mundo sempre que desejar. • Patrono Nível 5: Você entrega integralmente seu nome verdadeiro e sua identidade original, tornando-se incapaz de ser reconhecido por magias, documentos ou laços de sangue antigos. Efeito: Com uma açao rapida, você cria uma duplicata feérica de si mesmo, feita de reflexos e gestos roubados. • No nível 1, você cria uma imagem sua imóvel ou simples por até 1 turno. • No nível 3, a imagem pode repetir gestos básicos e durar até 1 cena curta. • No nível 5, você pode criar uma duplicata que imita sua voz e postura por até 1 turno completo. • No nível 7, a duplicata pode realizar ações simples de engano, distração ou qualquer outra social. • No nível 9, você pode manter a duplicata por dez minutos e criar 2 imagens simultâneas, desde que ambas permaneçam dentro de 9 metros, elas agem como uma criatura de 1 de HP e seus atributos fisicos, mas sem seus feitos."
  },
  {
    "id": "manual_pacto_feerico_familiar_feerico",
    "name": "Familiar feerico",
    "tradition": "Pacto",
    "tierOrDomain": "Pacto Feérico • Poder",
    "cost": "Pagamento variável por nível do patrono",
    "effect": "Categoria: Poder; Pagamento: • Patrono Nível 1: Ofereça ao feérico um fragmento de lembrança a escolha dele, um sentimento ou sentido fisico a escolha dele.. • Patrono Nível 2: Ceda duas lembranças importantes ou sofra -10 permanente em uma perícia ligada ao sentido físico escolhido (Visão, Ouvir, etc.). • Patrono Nível 3: Você perde permanentemente a capacidade de sentir uma emoção específica (como alegria, medo ou empatia) e o familiar exige uma oferenda semanal de algo belo ou vivo. • Patrono Nível 4: Ceda completamente outro sentido físico (ficando cego de um olho, surdo de um ouvido ou sem tato/paladar) e compartilhe toda dor sofrida pelo familiar. • Patrono Nível 5: O familiar passa a atuar como vigilante e juiz do feérico; você cede toda a sua infância/passado (amnésia completa anterior ao pacto) e, se o familiar morrer, você perde metade dos seus PV máximos até ele retornar. Efeito: Durante o firmamento do pacto, o Feerico desprende parte de sí para lhe entregar como um familiar, caso o familiar seja destruido, ele reaparece ao seu lado depois de 1 dia para cada 200KM que o Feerico esteja de voce. • No nível 1, o familiar pode assumir a forma de um BRILHALUME. • No nível 5, o familiar pode assumir a forma de um CAVALEIRO DAS FLORES. • No nível 10, o familiar pode assumir uma vez por mes, durante 10 minutos a forma do seu patrono."
  },
  {
    "id": "manual_pacto_feerico_veu_de_flores_falsas",
    "name": "Véu de Flores Falsas",
    "tradition": "Pacto",
    "tierOrDomain": "Pacto Feérico • Poder",
    "cost": "Pagamento variável por nível do patrono",
    "effect": "Categoria: Poder; Pagamento: • Patrono Nível 1: você não pode mais usar seu nome antigo. • Patrono Nível 2: Nenhum nome novo que você adotar dura mais de uma semana; após esse período, todos esquecem como chamá-lo. • Patrono Nível 3: Você não pode mais assinar contratos, juramentos ou títulos, e perde qualquer herança, posse ou reconhecimento legal ligado ao seu nome. • Patrono Nível 4: Qualquer criatura que ouça você tentar dizer seu antigo nome sofre 1d6 de dano psíquico e esquece sua face ao fim da cena. • Patrono Nível 5: Sua existência torna-se efêmera como uma ilusão: se ficar mais de um dia sem enganar ou encantar alguém, você começa a desaparecer fisicamente (-2 de HP máximo por dia até cumprir o capricho feérico). Efeito: Com uma açao rapida, você cria ilusões delicadas, bonitas e enganosas, moldando aparências e sensações breves que duram 1 turno. • No nível 1, você pode criar uma pequena ilusão sensorial simples em até 3 metros. • No nível 3, a ilusão pode incluir som ou movimento básico e durar um minuto. • No nível 5, você pode criar uma area convincente de até 6 metros, capaz de enganar atenção casual. • No nível 7, a ilusão pode afetar múltiplos sentidos ao mesmo tempo e cobrir uma área maior. • No nível 9, você pode manter uma ilusão complexa de 12 metros por 10 minutos, desde que ela não exija interação física real com o ambiente."
  },
  {
    "id": "manual_pacto_feerico_asa_de_polen",
    "name": "Asa de Pólen",
    "tradition": "Pacto",
    "tierOrDomain": "Pacto Feérico • Poder",
    "cost": "Pagamento variável por nível do patrono",
    "effect": "Categoria: Poder; Pagamento: • Patrono Nível 1: Entregue algo ligado à sua origem. • Patrono Nível 2: Jure nunca mais retornar ao seu local de nascimento ou lar de origem. • Patrono Nível 3: Corte todos os laços materiais e familiares com sua origem, destruindo relíquias, cartas ou símbolos da sua linhagem. • Patrono Nível 4: Seu corpo torna-se frágil como o de uma criatura do ar (-3 de HP máximo permanente e vulnerabilidade a ventos fortes ou fogo). • Patrono Nível 5: Você renuncia completamente à sua raça e herança mortal, perdendo seus bônus raciais originais e tornando-se sujeito às fraquezas e leis da corte feérica. Efeito: Você manipula um pólen feérico que se prende ao ar e aos seus movimentos, permitindo voo leve e instável. • No nível 1, você pode planar e manter-se no ar por um minuto, ignorando quedas curtas e cruzando distâncias de até 6 metros usando uma açao rapida. • No nível 3, você pode voar por seu deslocamento usando pólen como propulsão, mantendo-se até 1 cena no ar usando sua açao padrao. • No nível 5, seu voo se torna mais vasto, voce pode dividir seu poder com uma criatura adjacente usando uma açao rapida, voces voam por 10 minutos antes de polsar, sua velocidade é o dobro da caminhada."
  },
  {
    "id": "manual_pacto_encarnado_lamina_da_ferrugem",
    "name": "Lâmina da Ferrugem",
    "tradition": "Pacto",
    "tierOrDomain": "Pacto Encarnado • Poder",
    "cost": "Pagamento variável por nível do patrono",
    "effect": "Categoria: Poder; Pagamento: • Patrono Nível 1: Com um ritual diário, alimente o Encarnado com metais comuns nos dias em que usar este poder. Se falhar, o pacto enfraquece um nível até ser saciado novamente; não alimentá-lo no nível 1 interrompe o pacto temporariamente. • Patrono Nível 2: Exige ao menos 1 kg de metal refinado (ferro ou aço) por semana e suas mãos passam a apresentar manchas permanentes de oxidação (-5 em testes de Destreza fina sem luvas). • Patrono Nível 3: Armaduras e armas metálicas comuns que você portar por mais de uma cena desgastam-se rapidamente, exigindo reparos constantes, e você precisa consumir pequenas limalhas de ferro diariamente. • Patrono Nível 4: Exige o sacrifício semanal de um item metálico de qualidade Ótima ou metal nobre (prata/ouro); contato prolongado com água corrente ou chuva forte causa 1 ponto de dano por cena devido à reação da ferrugem na pele. • Patrono Nível 5: Sua pele ganha rigidez metálica oxidada (-2 de HP máximo permanente), você não pode mais empunhar armas ou vestir armaduras não-metálicas e precisa alimentar o pacto com metais raros ou exóticos todos os dias para não sofrer Exaustão. Efeito: Você firma um pacto com um Encarnado do metal e recebe domínio sobre aço, ferro, liga e massa metálica, mas apenas em contato direto ou alcance de toque curto. • No nível 1, seus ataques corpo a corpo com armas metalicas passam a causar +1 de dano. Além disso, você recebe +1 em RD enquanto estiver empunhando uma arma metálica ou usando armadura metálica. • No nível 3, seus ataques passam a causar +2 de dano. Como ação rápida, você pode endurecer parte da arma ou do próprio braço até o início do próximo turno, recebendo +5 em Defesa. • No nível 6, seus ataques passam a causar +3 de dano. Além disso, uma vez por turno, quando acertar um ataque corpo a corpo, você pode impor empurrão de 1,5 metro, desde que o alvo esteja adjacente a voce e usando uma armadura majoritariamente feita de metal. • No nível 9, passam a causar +4 de dano. Como ação rapida, você pode concentrar ou moldar o metal ao redor do seu punho, arma ou corpo, fazendo seu próximo ataque corpo a corpo ignorar 2 pontos de RD."
  },
  {
    "id": "manual_pacto_encarnado_braco_da_chama",
    "name": "Braço da Chama",
    "tradition": "Pacto",
    "tierOrDomain": "Pacto Encarnado • Poder",
    "cost": "Pagamento variável por nível do patrono",
    "effect": "Categoria: Poder; Pagamento: • Patrono Nível 1: Sofra uma queimadura ritual significativa, destrua em oferenda um objeto valioso para você ou passe uma noite inteira diante de uma fogueira acesa sem se afastar dela enquanto jura lealdade a um encarnado das chamas.. • Patrono Nível 2: A queimadura cobre todo o braço dominante (-1 de HP máximo permanente) e você precisa alimentar o pacto queimando 25 PO em bens ou combustível nobre por semana. • Patrono Nível 3: Seu corpo irradia calor anormal impossibilitando o uso de roupas comuns sem queimá-las). • Patrono Nível 4: Você deve incendiar uma estrutura, floresta ou bem valioso relevante a cada semana. • Patrono Nível 5: Metade do seu tronco e braços torna-se brasa viva (-4 de HP máximo permanente), você não pode ser curado por meios naturais e deve consumir cinzas e fogo vivo diariamente para não sofrer Exaustão severa. Efeito: Você firma um pacto com um Encarnado do fogo e passa a controlar chamas como extensão dos seus braços e da sua vontade. Enquanto este pacto estiver ativo, você pode manipular fogo visível a até o alcance indicado, apagar pequenas chamas, concentrá-las, espalhá-las, moldá-las em formas simples e fazê-las se mover no espaço. Esse controle exige uma ação padrão quando usado para atacar, e uma ação rápida quando usado apenas para manipulações simples. • No nível 1, você pode controlar fogo a até 6 metros, manipulando até o volume de uma tocha grande ou fogueira pequena. Como ação padrão, pode realizar um ataque corpo a corpo ou a até 3 metros com chamas concentradas, causando 1d6 de dano com 65% de acerto. Como ação rápida, pode acender objetos inflamáveis expostos, apagar chamas pequenas ou moldar o fogo em formas simples. • No nível 5, o alcance sobe para 12 metros e o volume controlado passa a ser o de uma grande fogueira ou várias chamas pequenas ao mesmo tempo. Seu ataque passa a causar 2d6 de dano com 70% de acerto. Além disso, com ação padrão, você pode realizar um golpe em linha curta ou arco de fogo, atingindo mais de um alvo próximo entre si, desde que estejam adjacentes. • No nível 9, o alcance sobe para 18 metros e o volume controlado passa a ser o de uma grande massa flamejante, suficiente para preencher uma sala pequena com calor e luz ou incendiar múltiplos pontos próximos. Seu ataque passa a causar 3d6 de dano com 80% de acerto. Com ação padrão, você pode moldar fogo em área pequena de modo persistente por 1 minuto, desde que mantenha concentração sobre o efeito, nao podendo realizar outra ação."
  },
  {
    "id": "manual_pacto_encarnado_coroa_do_vendaval",
    "name": "Coroa do Vendaval",
    "tradition": "Pacto",
    "tierOrDomain": "Pacto Encarnado • Poder",
    "cost": "Pagamento variável por nível do patrono",
    "effect": "Categoria: Poder; Pagamento: • Patrono Nível 1: Ofereça seus serviços e liberdade de movimento sempre que um Encarnado do vento exigir uma tarefa ou mensagem levada aos céus. • Patrono Nível 2: Você não suporta ambientes fechados ou subterrâneos; permanecer mais de 1 hora sem céu aberto impõe -10 em todos os testes por inquietação sufocante. • Patrono Nível 3: Correntes de ar constantes cercam seu corpo, revelando sua posição em Furtividade com -10 e apagando chamas não-mágicas pequenas próximas a você. • Patrono Nível 4: Você deve destruir ou derrubar barreiras, torres ou estruturas que bloqueiem o vento livre sempre que o patrono ordenar, e sofre vulnerabilidade a efeitos de enraizamento ou terra. • Patrono Nível 5: Seus pulmões tornam-se dependentes de ar puro em movimento (-3 de HP máximo permanente); ficar em locais sem corrente de ar por mais de 10 minutos causa sufocamento imediato. Efeito: Você firma um pacto com um Encarnado do ar, recebendo domínio sobre vento, pressão, impulso e correntes invisíveis. • No nível 2, você pode controlar o ar a até 6 metros. Como ação padrão, realiza um ataque em uma área de 3 metros, causando 1d6 de dano. Como ação rápida, pode fechar portas leves, apagar velas, espalhar fumaça leve, mover poeira, deslocar tecidos ou aliviar levemente uma queda curta. • No nível 6, o alcance sobe para 12 metros e a área controlada passa a permitir rajadas fortes. Seu ataque passa a causar 2d6 de dano. • No nível 10, o alcance sobe para 18 metros e a área controlada passa a permitir um redemoinho local ou um domínio amplo de vento em uma área de 6 metros. Seu ataque passa a causar 3d6 de dano. Em falha de esquiva, criaturas afetadas podem ser empurradas 3 metros ou derrubadas, conforme a situação. Com ação padrão, você pode manter correntes de ar controladas por até 1 minuto, sustentando fumaça longe de si, dificultando projéteis leves, carregando pequenos objetos ou amortecendo parcialmente quedas dentro da área."
  },
  {
    "id": "manual_pacto_encarnado_pele_do_rochedo",
    "name": "Pele do Rochedo",
    "tradition": "Pacto",
    "tierOrDomain": "Pacto Encarnado • Melhoria",
    "cost": "Pagamento variável por nível do patrono",
    "effect": "Categoria: Melhoria; Pagamento: • Patrono Nível 1: Erga ou realize a manutenção de construções, marcos de pedra e esculturas que o Encarnado ordenar durante suas viagens. • Patrono Nível 2: Você deve carregar consigo uma pedra pesada extraída do local do pacto (5 kg) e dormir sempre em contato direto com o solo natural ou pedra bruta para recuperar descanso. • Patrono Nível 3: Sua pele cria placas minerais ásperas (-10 em testes de Acrobacia, Natação e interações sociais delicadas). • Patrono Nível 4: Você afunda automaticamente na água (incapaz de nadar) e precisa enterrar parcialmente os pés na terra por 1 hora por dia para não perder os benefícios do pacto. • Patrono Nível 5: Seu corpo torna-se quase inteiramente mineral; você não pode ser curado por meios médicos comuns, exigindo argila, minérios e rituais de terra para fechar ferimentos. Efeito: Enquanto este pacto estiver ativo, você pode mover ou moldar terra e pedra solta a até o alcance indicado, erguer pequenas elevações, abrir sulcos rasos, compactar terreno e criar formas simples de proteção. Usos meramente utilitários de mover terra exigem ação rápida; erguer muralhas, alterar o terreno em combate ou criar proteção exige ação rápida. Já os efeitos que concedem RD exigem ação padrão para serem ativados. A RD concedida por esta habilidade se desfaz conforme você sofre dano: Reduza a RD recebida por este pacto em valor igual ao dano negado, até o mínimo de 0. • No nível 1, você pode controlar terra e pedra solta a até 3 metros, afetando até o volume de um escudo grande ou monte pequeno de entulho. Você recebe +2 em RD, sofre -3 metros de deslocamento e tem desvantagem em testes para evitar empurrões e quedas. • No nível 5, o alcance sobe para 9 metros e o volume controlado passa a ser o de uma muralha curta ou parte de um piso inteiro de sala pequena. Você recebe +5 em RD, sofre -6 metros de deslocamento, efeitos que dependam de reação rápida e desvantagem em testes para evitar empurrões e quedas; • No nível 10, o alcance sobe para 15 metros e o volume controlado passa a ser suficiente para remodelar uma área pequena de solo ou pedra bruta. Você recebe +8 em RD e vantagem contra empurrões e quedas, mas sofre -9 metros de deslocamento, efeitos que dependam de reação rápida e desvantagem em testes para evitar empurrões e quedas."
  },
  {
    "id": "manual_pacto_encarnado_peso_da_brisa",
    "name": "Peso da Brisa",
    "tradition": "Pacto",
    "tierOrDomain": "Pacto Encarnado • Melhoria",
    "cost": "Pagamento variável por nível do patrono",
    "effect": "Categoria: Melhoria; Pagamento: • Patrono Nível 1: Abandone uma ou mais memórias que o Encarnado desejar; elas se perdem mesmo que alguém tente lembrá-lo ou que você as descubra novamente. • Patrono Nível 2: A cada novo nível de pacto ou uso prolongado, você perde uma memória afetiva ou habilidade cotidiana menor, e não pode carregar mais que metade da sua capacidade normal de carga sem cancelar o pacto. • Patrono Nível 3: Sua voz e passos tornam-se quase inaudíveis contra sua vontade (-10 em testes de Intimidação e Comando em grupo) e você sofre -10 para resistir a empurrões e ventos fortes. • Patrono Nível 4: Você perde o vínculo gravitacional firme com o chão (-10 em testes de Atletismo que exijam força bruta ou tração no solo). • Patrono Nível 5: Sua existência física torna-se rarefeita como vapor; você não pode vestir armaduras médias ou pesadas, perde 10 pontos permanentes em Força ou Constituição. Efeito: Você firma um pacto com um Encarnado do ar leve e passa a reduzir o peso das coisas que toca. Enquanto este pacto estiver ativo, você pode tornar alvos mais leves por meio do ar ao seu redor. Isso exige ação rápida para afetar o próprio corpo ou um objeto pequeno, e ação padrão para afetar outra criatura ou um objeto maior. • No nível 1, você pode reduzir o peso de uma criatura ou objeto pequeno a até 3 metros, tornando-o aproximadamente metade do peso normal por 1 turno. Você recebe +3 metros de deslocamento enquanto este efeito estiver ativo sobre você. • No nível 3, o alcance sobe para 6 metros e você pode reduzir o peso de uma criatura ou objeto médio para um terço do peso normal por 1 turno. Você também pode tornar um aliado mais fácil de carregar, puxar ou erguer sem gastar ação extra fora de combate. • No nível 7, o alcance sobe para 9 metros e você pode reduzir o peso de uma criatura ou objeto grande para um quarto do peso normal por 1 turno. Além disso, você pode aplicar o efeito a si mesmo como ação rápida, tornando saltos, escaladas e travessias curtas muito mais fáceis. • No nível 9, o alcance sobe para 12 metros e você pode reduzir o peso de uma criatura ou objeto grande para quase nada por 1 turno. Como ação padrão, você pode deixar um alvo leve o bastante para ser lançado, arrastado ou reposicionado com facilidade extrema, desde que ele não esteja resistindo de forma direta."
  },
  {
    "id": "manual_pacto_encarnado_vulto_de_cinza",
    "name": "Vulto de Cinza",
    "tradition": "Pacto",
    "tierOrDomain": "Pacto Encarnado • Melhoria",
    "cost": "Pagamento variável por nível do patrono",
    "effect": "Categoria: Melhoria; Pagamento: • Patrono Nível 1: Submeta-se às vontades do Encarnado sempre que ele exigir que algo seja reduzido a cinzas ou esquecido. • Patrono Nível 2: Você deve espalhar cinzas de uma fogueira extinta sobre o próprio corpo todos os dias ao amanhecer e sofre -10 em testes de Vigor contra doenças e venenos respiratórios. • Patrono Nível 3: Sua pele adquire tom acinzentado e ressecado (-1 de HP máximo permanente) e qualquer objeto inflamável que você segure por mais de uma cena tende a ressecar e se desfazer. • Patrono Nível 4: Você não pode mais receber benefícios de descanso em locais úmidos, chuvosos ou próximos a grandes corpos d'água, e precisa destruir uma lembrança física sua ou de terceiros a cada semana. • Patrono Nível 5: Seu corpo se desfaz parcialmente em fuligem sempre que sofre dano; qualquer dano gerado por água ou vento forte causa +1d4 de dano adicional em você, e falhar em cumprir uma ordem do Encarnado reduz seu HP atual a 1 imediatamente. -; Efeito: Você firma um pacto com um Encarnado da cinza, tornando seu corpo difícil de fixar no espaço. Em vez de correr mais rápido, você aprende a sumir do alcance, quebrar sua silhueta e escapar de pressões imediatas. Enquanto este pacto estiver ativo, você pode desfocar sua presença, atravessar pequenos espaços em combate e quebrar a linha de pressão de inimigos próximos. Usos simples exigem ação rápida; deslocamentos mais extremos exigem ação padrão, quando indicado. • No nível 1, você recebe +1,5 metros de deslocamento. Caso nao esteja usando armadura, voce pode como ação rápida, pode reduzir sua silhueta por um instante, recebendo +5 em Defesa contra o próximo ataque contra você até o início do seu próximo turno. • No nível 3, o bônus sobe para +3 metros de deslocamento. Além disso, você ignora terreno difícil leve causado por poeira, cinzas, entulho ou solo irregular. • No nível 7, o bônus sobe para +4,5 metros de deslocamento. Como ação rápida, você pode se desfazer em uma névoa cinzenta breve, negando ataques de oportunidade e impondo desvantagem ao próximo ataque corpo a corpo feito contra você até o inicio de seu proximo turno. • No nível 9, o bônus sobe para +6 metros de deslocamento. Como ação padrão, você pode atravessar uma abertura curta ou reposicionar-se para um ponto visível a até 3 metros de distância, como se seu corpo se quebrasse em fuligem por um instante e se recompondo logo depois. Rituais de Usurpação; Encarnados em Filly são seres de pura energia, mesmo quando possuem corpo físico. Devido a isso, é possível usar rituais para capturar parte de seus poderes, seja tomando frações dessa energia, seja dominando-os como lacaios e escravos. Claro que nem todos utilizam esses rituais com o objetivo de roubar poder de Encarnados. Alguns os empregam para adquirir força diretamente do próprio mundo. Filly é um ser, carregado de energia e vontades inertes, e está vivo; normalmente druidas, nômades e xamãs recorrem a esses rituais para obter poder, defender território ou comungar com o mundo. Existem três tipos de rituais de usurpação: Natural, Fragmento e Corrente. Rituais de usurpação podem ser utilizados indefinidamente. Desde que você possua o conhecimento e os materiais necessários, pode realizá-los quantas vezes desejar. Entretanto, você só pode manter um número máximo de rituais ativos igual a (EDU + OCULTISMO + INT) / 80 ao mesmo tempo. Esse mesmo valor também determina sua afinidade com rituais de usurpação, definindo quanto poder você pode extrair de cada fonte."
  },
  {
    "id": "manual_usurpacao_natural_sensacao_animal",
    "name": "Sensação Animal",
    "tradition": "Usurpação",
    "tierOrDomain": "Ritual de Usurpação Natural • Afinidade 1",
    "cost": "Ingredientes e execução • afinidade mínima 1",
    "effect": "Um ritual simples, dedicado a fortalecer seus laços com uma criatura específica, muito utilizado por seres que vivem em florestas. Ingredientes; Uma pequena quantidade do sangue de uma criatura do tipo Falna, alimentos tradicionais dessa criatura e sementes de girassol. Execução; Você realiza o ritual misturando os ingredientes durante um eclipse diário. Deve consumir todo o material estando ao lado da criatura dona do sangue, enquanto ela for sua aliada. Efeito; Vocês passam a ter uma ligação: compreendem as vontades e sentimentos um do outro, mesmo que não consigam falar entre si. Enquanto estiverem no mesmo ambiente, vocês podem se entender sem a necessidade de palavras."
  },
  {
    "id": "manual_usurpacao_natural_olhos_da_clareira",
    "name": "Olhos da Clareira",
    "tradition": "Usurpação",
    "tierOrDomain": "Ritual de Usurpação Natural • Afinidade 2",
    "cost": "Ingredientes e execução • afinidade mínima 2",
    "effect": "Ingredientes; Um punhado de folhas frescas de árvores locais, terra úmida da clareira onde o ritual será feito e uma pena ou pelo de um animal da região. Execução; Você traça um círculo com a terra úmida, espalha as folhas dentro dele e coloca a pena ou pelo no centro. Em seguida, permanece em silêncio por alguns minutos, respirando fundo e observando a floresta ao redor, até sentir que o mundo “te nota”. Efeito; Enquanto permanecer em ambiente natural aberto (florestas, campos, matas ralas), que realizou o ritual, você recebe um bônus em testes de Visão e Ouvir igual a metade do seu valor origial. Além disso, uma vez por cena, pode pedir ao mestre uma impressão breve da “sensação” da clareira (se está agitada, calma, ameaçada ou indiferente). Com afinidade 4, voce passa a saber se criaturas hostis a voce estao se aproximando dentro da clareira"
  },
  {
    "id": "manual_usurpacao_natural_pele_de_casca_fina",
    "name": "Pele de Casca Fina",
    "tradition": "Usurpação",
    "tierOrDomain": "Ritual de Usurpação Natural • Afinidade 2",
    "cost": "Ingredientes e execução • afinidade mínima 2",
    "effect": "Ingredientes; Tiras de casca de árvores locais e um pouco do seu próprio sangue são usados para criar um talismã. Execução; Você enrola as tiras de casca em torno de seus antebraços, peito ou pernas, mergulha o talismã na água corrente e deixa cair algumas gotas de sangue sobre ele. Efeito; Enquanto permanecer em uma regiao semelhante a de origem do talisma, voce pode com uma ação padrão receber +10 de defesa total e +2 de RD sempre que estiver sem armadura. Este bonus dura uma hora, e pode ser utilizado uma quantidade de vezes igual sua afinidade até o proximo desncanso longo."
  },
  {
    "id": "manual_usurpacao_natural_laco_da_matilha_errante",
    "name": "Laço da Matilha Errante",
    "tradition": "Usurpação",
    "tierOrDomain": "Ritual de Usurpação Natural • Afinidade 3",
    "cost": "Ingredientes e execução • afinidade mínima 3",
    "effect": "Ingredientes; Sangue de um numero de criaturas do tipo Falna que sejam aliadas entre si, igual a sua afinidade, um círculo de pedras ou troncos e um canto, assobio ou batida rítmica que represente sua “matilha”. Execução; Você desenha um círculo no chão usando as pedras ou troncos, coloca pequenas marcas do sangue de cada criatura no perímetro e se senta com elas dentro do círculo. Durante alguns minutos, repete o canto, assobio ou batida, deixando que todas se acostumem com o ritmo e com sua presença. O ritual termina quando todos se acalmam e respiram juntas, em sincronia. Efeito; Você e as criaturas ligadas pelo laço formam uma pequena matilha espiritual. Dentro de uma certa distância em ambiente natural, podem sentir perigo, fome, medo ou esperança umas das outras como ecos emocionais, mesmo sem comunicação verbal. Além disso, uma vez por cena, uma criatura da matilha pode receber um pequeno bônus em um teste de Sobrevivência ou Furtividade ligado à caça, rastreio ou fuga, desde que o grupo esteja atuando em conjunto, este bonus é igual ao seu Ocultismo / 4 arredondado para baixo. Em combate, para cada criatura da matilha adjacente ao mesmo inimigo, todos da matilha recebem um bonus de +5 em ataques."
  },
  {
    "id": "manual_usurpacao_natural_marca_do_rastreador_de_sangue",
    "name": "Marca do Rastreador de Sangue",
    "tradition": "Usurpação",
    "tierOrDomain": "Ritual de Usurpação Natural • Afinidade 1",
    "cost": "Ingredientes e execução • afinidade mínima 1",
    "effect": "Ingredientes; Um pouco do seu próprio sangue, amostras de sangue ou fluido fresco da criatura que deseja rastrear, terra ou lama da trilha e um pequeno talismã simples (osso, dente ou pedra marcada). Execução; Você escolhe um ponto da trilha onde ainda haja rastros claros ou manchas de sangue da criatura. Mistura seu sangue com o dela na terra ou lama, traçando um símbolo pessoal de caça. Em seguida, prende o talismã à arma, ao cinturão ou ao pescoço e permanece alguns instantes em silêncio, concentrado na lembrança da presa e na sensação da trilha. Efeito; Enquanto este ritual estiver ativo, você carrega a marca espiritual da presa. Durante a próxima cena de rastreio, você recebe um bônus em testes de pericia para rastrear a trilha daquela criatura em ambientes naturais igual a sua afinidade 5, mesmo quando o terreno for confuso ou houver tentativas de ocultar rastros. Além disso, uma vez por cena, pode sentir uma impressão vaga da direção geral da presa (como um puxão sutil ou sensação de “para lá”). O efeito se aplica apenas à criatura marcada e termina ao fim da cena ou se você abandonar completamente a perseguição."
  },
  {
    "id": "manual_usurpacao_natural_coracao_da_forma_selvagem",
    "name": "Coração da Forma Selvagem",
    "tradition": "Usurpação",
    "tierOrDomain": "Ritual de Usurpação Natural • Afinidade 2",
    "cost": "Ingredientes e execução • afinidade mínima 2",
    "effect": "Ingredientes; O coração ou órgão equivalente de um animal ainda fresco, partes do sangue dessa criatura, ervas amargas locais e um círculo traçado com terra ou cinza do território onde o animal vivia. Execução; Você prepara o círculo com terra ou cinza e coloca o coração do animal no centro, regando-o com o próprio sangue da criatura e com as ervas amargas. Durante alguns minutos, permanece em silêncio, lembrando da caça, do território e do papel daquele animal no mundo. Ao término, você consome o coração em seu ritual, aceitando carregar a marca daquela forma em seu corpo. Efeito; Com uma açao padrão, voce pode tomar a forma de qualquer animal que ja tenha usado o coração neste ritual. Você pode se transformar em animal de animal um número de vezes por dia igual à sua afinidade com este ritual. Cada transformação dura até você encerrar o efeito voluntariamente com uma ação rápida. Ao se transformar, seus atributos físicos (como FOR, DES, CON e TAM) são substituídos pelos valores da ficha do animal escolhido, mas seus atributos mentais permanecem os mesmos. Durante a transformação, você utiliza a ficha completa do animal para movimento, ataques, Defesa e habilidades especiais, como se fosse aquela criatura, voce nao recebe nenhum bonus ou redução em pericias, a menos que sejam provenientes de feitos. Sua afinidade também limita o tipo de ameaça que você consegue assumir: • Afinidade 1–2: apenas animais de Ameaça Menor. • Afinidade 3: animais de Ameaça Maior. • Afinidade 4 ou mais: animais de Ameaça Avançada. Ao se transformar, seu HP máximo passa a ser o HP máximo da forma animal. Caso você tenha pontos de Vida perdidos antes de se transformar, a forma animal começa com uma porcentagem equivalente de dano. Calcule a porcentagem de Vida perdida em relação ao seu HP máximo original e aplique a mesma porcentagem de perda ao HP máximo da forma animal, arredondando para cima. Esta regra tambem vale para quando voltar a sua forma original."
  },
  {
    "id": "manual_usurpacao_natural_eco_da_cacada",
    "name": "Eco da Caçada",
    "tradition": "Usurpação",
    "tierOrDomain": "Ritual de Usurpação Natural • Afinidade 2",
    "cost": "Ingredientes e execução • afinidade mínima 2",
    "effect": "Ingredientes; Um osso limpo da presa abatida (preferencialmente de membro ou costela), carvão ou fuligem de fogueira, algumas gotas de seu sangue e um lugar onde a criatura foi morta. Execução; Você grava símbolos pessoais de caça e pequenos riscos com o carvão sobre o osso, misturando algumas gotas do seu sangue sobre essas marcas. Em seguida, segura o osso entre as mãos e se concentra em lembrar o momento da caçada: o som, o cheiro, o movimento da presa. Quando estiver pronto, quebra o osso em duas partes, deixando uma cair ao chão enquanto guarda a outra. Efeito; Cada osso preparado desta forma guarda um eco sensorial da caçada. Uma vez, antes do fim do próximo descanso longo, você pode quebrar totalmente o osso restante como um ação rapida. Ao fazê-lo, recebe um lampejo breve dos sentidos da criatura no instante em que foi abatida: cheiro dominante, direção em que fugia, sensação de medo, fúria ou desespero, e algum detalhe importante do ambiente (vento, terreno, presença de outros animais)."
  },
  {
    "id": "manual_usurpacao_natural_chama_da_mata_guardada",
    "name": "Chama da Mata Guardada",
    "tradition": "Usurpação",
    "tierOrDomain": "Ritual de Usurpação Natural • Afinidade 1",
    "cost": "Ingredientes e execução • afinidade mínima 1",
    "effect": "Ingredientes; Cinzas de uma fogueira antiga feita em mata viva, um punhado de terra úmida de floresta, folhas secas locais e uma pequena chama acesa em lamparina ou tição. Execução; Você desenha um círculo com a terra úmida e as folhas secas, deposita as cinzas no centro e acende a pequena chama sobre elas. Em seguida, firma uma promessa em voz baixa de proteger aquele trecho de mata e não usar o fogo contra ele. Enquanto a chama queima, você passa os dedos ou a arma através dela, deixando que o fogo “marque” seu gesto. Efeito; Com uma ação padrão, você pode projetar um ataque de fogo em linha ou contra um alvo a até 6 metros, causando dano de acordo com sua afinidade com rituais naturais: • Afinidade 1: 1d6 de dano, com 65% de acerto. • Afinidade 1-3: 2d6 de dano, com 70% de acerto. • Afinidade 4: 3d6 de dano, com 75% de acerto e o fogo ignora 1 ponto de RD. • Afinidade 5: 4d6 de dano, com 80% de acerto e o fogo ignora 2 pontos de RD. As chamas nunca causam dano direto à vegetação viva da mata em que o ritual foi feito, mas ainda podem incendiar objetos soltos, estruturas artificiais ou criaturas cobertas por materiais inflamáveis. Se você usar deliberadamente esse poder para destruir o território, o ritual rompe e a afinidade com rituais naturais pode ser reduzida pelo mestre."
  },
  {
    "id": "manual_usurpacao_natural_comando_das_garras_verdes",
    "name": "Comando das Garras Verdes",
    "tradition": "Usurpação",
    "tierOrDomain": "Ritual de Usurpação Natural • Afinidade 1",
    "cost": "Ingredientes e execução • afinidade mínima 1",
    "effect": "Ingredientes; Raízes finas ou cipós da mata, espinhos ou pequenos galhos flexíveis, uma tigela com terra, um pouco do seu sangue e fragmentos de casca de árvore. Execução; Você enche a tigela com terra e raízes, pinga seu sangue sobre os espinhos e cascas, e mistura tudo enquanto sussurra ordens simples à mata (“prenda”, “afaste”, “proteja”, “derrube”). Em seguida, enterra o conteúdo próximo a raízes profundas, troncos grossos ou em solo coberto por folhas, marcando o ponto com um símbolo próprio. Efeito; Você passa a comandar brevemente a vegetação ao redor como se fossem garras e braços da própria floresta. Com uma ação padrão, você pode fazer raízes, cipós e galhos próximos se moverem e atacar uma criatura em alcance de até 6 metros de onde você estiver em mata semelhante, causando dano de acordo com sua afinidade com rituais naturais: • Afinidade 1: 1d6 de dano físico (cortes, arranhões e pressão), com 65% de acerto. • Afinidade 2-3: 2d6 de dano físico, com 70% de acerto. • Afinidade 4: 3d6 de dano físico, com 75% de acerto; em acerto, o alvo pode ser ligeiramente movido em até 1,5 metro. • Afinidade 5: 4d6 de dano físico, com 80% de acerto; em acerto, o alvo pode ficar agarrado por raízes e cipós até o início do próximo turno, exigindo teste apropriado para se soltar. O efeito só funciona em áreas com vegetação suficiente para formar garras e braços naturais (florestas, matas densas, pântanos, campos com raízes profundas)."
  },
  {
    "id": "manual_usurpacao_fragmento_fragmento_da_carne_roubada",
    "name": "Fragmento da Carne Roubada",
    "tradition": "Usurpação",
    "tierOrDomain": "Ritual de Usurpação Fragmento • Afinidade 1",
    "cost": "Ingredientes e execução • afinidade mínima 1",
    "effect": "Ingredientes; Um fragmento físico do Encarnado-alvo (sangue seco, escama, pedaço de carapaça, cinza ou cristal ligado ao corpo dele), um recipiente com terra ou cinza do local em que ele se manifesta e algumas gotas do seu próprio sangue. Execução; Você coloca o fragmento do Encarnado dentro da terra ou cinza, pinga seu sangue sobre o material e mistura tudo enquanto recita o nome, título ou marca daquele ser. Em seguida, traça o símbolo do Encarnado na própria pele ou em uma faixa de pano, usando essa mistura, aceitando carregar parte de sua presença em si. Tudo isto deve ser feito enquanto o encarnado se mantem adjacente a voce. Efeito; Ao concluir o ritual, você recebe uma quantidade de pontos de fragmento (PF) igual a 10 vezes sua afinidade com este ritual: • Afinidade 1: 10 pontos. • Afinidade 2: 20 pontos. • E assim por diante. Esses pontos podem ser distribuídos temporariamente em: • Atributos físicos (FOR, DES, CON, TAM). • Resistências (RD específica, bônus contra tipos de dano ou efeitos). • Perícias ligadas ao corpo do Encarnado (perícias físicas ou de combate). • Pontos de Vida (HP máximo ou HP atual, até o limite que o mestre permitir a partir do Encarnado-alvo). Cada efeito contado separadamente (por exemplo, +10 em FOR, +10 em DES, +10 em RD contra fogo, +10 em uma perícia) ocupa um espaço de fragmento ativo. Você só pode manter um número de efeitos ativos igual a afinidade / 2, arredondado para baixo, com mínimo de 1 efeito. Todos os bônus obtidos por este ritual são temporários e duram até o fim da cena ou até o próximo descanso longo conforme o poder do Encarnado. Após esse período, os pontos de fragmento se dissipam e seus valores retornam ao normal. Se você tentar usurpar poder de Encarnados muito acima da sua afinidade, o mestre pode aplicar penalidades, falhas parciais ou cicatrizes físicas e espirituais como consequência. Fragmento da Carne Roubada; Cada encarnado pode te dar um numero maximo de pontos de fragmento de acordo com seu nivel de calamidade; • Menor = 10; • Maior = 30; • Avançada = 50; • Superior = 100; • Desgraça = 300; Além disto, o ritual só funciona plenamente caso sua afinidade seja compativel com a calamidade da criatura; • Menor = 1; • Maior = 2; • Avançada = 4; • Superior = 5; • Desgraça = 7; Cada efeito tem um custo para cada ponto ganho: • 1 HP maximo = 5 PF; • 1 Defesa total (sem armadura) = 2 PF; • 1 RD (elemento do encarnado) = 10 PF; • 1 ponto de atributo fisico = 2 PF; • 1 ponto de pericia (que o encarnado tenha) = 1 PF; • 1 BD (até maximo do encarnado) = 10 PF; Voce pode utilizar seus PF para ganhar os bonus a qualquer momento com uma ação rapida. Além disso, voce pode conter o poder armazenado em voce, um numero de PF igual a (afinidade 10)"
  },
  {
    "id": "manual_usurpacao_fragmento_fragmento_de_eco_e_habilidade",
    "name": "Fragmento de Eco e Habilidade",
    "tradition": "Usurpação",
    "tierOrDomain": "Ritual de Usurpação Fragmento • Afinidade 1",
    "cost": "Ingredientes e execução • afinidade mínima 1",
    "effect": "Ingredientes; Um símbolo, palavra, gesto ou marca mágica que represente a habilidade desejada do Encarnado, um pouco de sua energia (cinza, faísca, gota de essência ou resíduo elemental) e um círculo traçado com runas simples de usurpação. Execução; Você traça o círculo de usurpação ao redor do símbolo da habilidade, deposita a essência do Encarnado no centro e permanece em silêncio por alguns minutos, repetindo mentalmente a forma como aquela habilidade se manifesta (chama, vento, impacto, proteção, presença, etc.). Em seguida, toca o símbolo com a mão ou arma e declara que aquela manifestação passará, por um tempo, a responder a você. Efeito; Você rouba temporariamente habilidades ativas e passivas de um Encarnado. Cada habilidade que você deseja usurpar recebe um valor de fragmento definido pelo mestre, de acordo com a força dela. Para que possa ser roubada, o valor da habilidade deve ser igual ou compatível à sua afinidade com este ritual (o mestre pode usar afinidade como custo ou limite). Você pode manter um número de habilidades usurpadas igual à sua afinidade com o ritual. Além disso, cada habilidade pode ser usada um número de vezes igual à sua afinidade. Exemplos: • Afinidade 2: você pode manter 2 habilidades roubadas e usar cada uma até 2 vezes por dia. As habilidades roubadas que utilizem bonus de atributos ou causem dano funcionam como versões reduzidas das originais do Encarnado por serem apenas fragmentos. Ao fim do período, as habilidades se desprendem de você e retornam à fonte original ou se dissolvem. Tentar manter mais habilidades do que sua afinidade suporta, ou roubar habilidades de Encarnados muito acima do seu nível, pode gerar falhas graves, danos espirituais ou corrupção duradoura. Fragmento de Eco e Habilidade; Para cada nivel de calamidade de um encarnado, voce precisa de um nivel minimo de afinidade: • Menor = 1; • Maior = 2; • Avançada = 4; • Superior = 5; • Desgraça = 7; Habilidades passivas duram um tempo minimo determinado pela sua afinidade: • Afinidade 1 = 1 minuto; • Afinidade 2-3 = 10 minutos; • Afinidade 4 = 1 hora; • Afinidade 5 = 1 dia; • Afinidade 7 = indeterminado; Tempo maximo pode ser limitado ao tempo que a habilidde possui originalmente com o encarnado"
  },
  {
    "id": "manual_usurpacao_corrente_chamado_dos_eixos_encarnados",
    "name": "Chamado dos Eixos Encarnados",
    "tradition": "Usurpação",
    "tierOrDomain": "Ritual de Usurpação Corrente • Afinidade 1",
    "cost": "Ingredientes e execução • afinidade mínima 1",
    "effect": "Ingredientes; Um círculo de invocação traçado com materiais do elemento desejado (cinzas para fogo, água corrente para água, poeira e pedras para terra, vento canalizado para ar), um foco do Eixo correspondente (fragmento de cristal, areia impregnada, fuligem, etc.), sangue seu e uma fonte de energia massiva pronta para ser liberada. Execução; Você prepara o círculo com os materiais do elemento, posiciona o foco do Eixo no centro e marca o chão com seu sangue, desenhando símbolos de chamada e de limite. Em seguida, direciona a energia massiva para o círculo: um incêndio, tempestade, deslizamento, enchente ou outro fenômeno capaz de alimentar a forma do Encarnado. Durante a canalização, você nomeia o tipo de Encarnado desejado (fogo, vento, pedra, cinza, etc.). Energia Necessária por Nível de Ameaça; Para criar ou chamar um Encarnado, é preciso concentrar energia suficiente do elemento correspondente. • Ameaça Menor: energia equivalente à destruição de uma casa em chamas, uma tempestade local forte, um deslizamento pequeno ou enchente pontual. • Ameaça Maior: energia equivalente a uma floresta em chamas, uma tempestade regional, um desmoronamento de encosta inteira ou enchente que cobre uma aldeia. • Ameaça Avançada: energia equivalente a múltiplas áreas em ruína, parte de uma cidade tomada por fogo ou enchente, colapso de estruturas grandes ou fenômeno de grande escala envolvendo o elemento. Em Eixos ativos daquele elemento (locais descritos no guia de cenário de Cicatrizes), parte da energia já se encontra no lugar. Nesses casos, o mestre pode reduzir o requisito, permitindo que um incêndio menor, uma tempestade curta.. Afinidade e Tipo de Encarnado; Sua afinidade com rituais de Corrente determina o nível de Encarnado que você pode tentar chamar: • Afinidade 1–3: apenas Encarnados de Ameaça Menor. • Afinidade 4–5: Encarnados de Ameaça Maior. • Afinidade 7 ou mais: Encarnados de Ameaça Avançada. Tentar chamar Encarnados acima da sua afinidade pode resultar em falha automática, manifestação incompleta ou na vinda de um ser hostil e descontrolado. Chamado dos Eixos Encarnados; Efeito; Ao fim da canalização, se a energia foi suficiente e o teste bem-sucedido, um Encarnado do tipo e nível definidos se forma dentro ou próximo ao círculo. A criatura não nasce sob seu controle direto. Faça um teste de Persuasão: • Sucesso: o Encarnado surge em postura neutra, disposto a ouvir, observar ou ignorar você, sem atacar imediatamente. • Falha: o Encarnado surge em postura agressiva, vendo você ou o entorno como ameaça ou presa. • Sucesso crítico: o Encarnado pode surgir em postura favorável temporária, aceitando negociar, seguir ordens simples ou proteger o território ao seu lado. • Falha crítica: o Encarnado surge em fúria descontrolada, podendo atacar tudo ao redor ou distorcer o Eixo. Este ritual cria ou atrai a criatura, mas não a obriga. Para acorrentá-la ou prendê-la, é necessário um ritual separado de Corrente."
  },
  {
    "id": "manual_usurpacao_corrente_corrente_de_prisao_dos_eixos",
    "name": "Corrente de Prisão dos Eixos",
    "tradition": "Usurpação",
    "tierOrDomain": "Ritual de Usurpação Corrente • Afinidade 1",
    "cost": "Ingredientes e execução • afinidade mínima 1",
    "effect": "Ingredientes; Um círculo ou estrutura de contenção (totem, pilares, correntes físicas ou raízes profundas) preparado com materiais do elemento do Encarnado, símbolos de limitação gravados em pedra, metal ou madeira, seu sangue e, preferencialmente, um ponto de Eixo ativo ou local onde o Encarnado já tenha se manifestado. Execução; Este ritual só pode ser realizado sobre um Encarnado presente (chamado por outro ritual ou já existente no mundo). Você traça o círculo de prisão ao redor da criatura ou em um ponto para o qual ela será atraída, grava símbolos de contenção e de obrigação nos materiais físicos (correntes, raízes, pilares) e derrama seu sangue sobre essas marcas. Em seguida, canaliza o Eixo ou a energia ambiental para “fechar” o círculo. Durante a execução, você declara claramente qual forma de domínio está impondo: servidão a um totem, vínculo a um lugar sob seu comando ou obrigação de obedecer às suas ordens enquanto a corrente se mantiver. Voce também deve realizar um teste de Ocultismo para aprisionar o encarnado, com uma penalidade de -20 para cada nivel de calamidade dele. Afinidade e Nível de Encarnado; Sua afinidade com rituais de Corrente determina o nível de Encarnado que você pode tentar dominar: • Afinidade 1–3: apenas Encarnados de Ameaça Menor. • Afinidade 4–5: Encarnados de Ameaça Maior. • Afinidade 7 ou mais: Encarnados de Ameaça Avançada. Tentar dominar Encarnados acima da sua afinidade pode resultar em quebra imediata da corrente, explosão de energia ou cicatrizes graves. Corrente de Prisão dos Eixos; Efeito; Se o teste oposto for bem-sucedido, o Encarnado é acorrentado à sua vontade. Enquanto a corrente se mantiver: • A criatura é tratada como um lacaio elemental, obrigada a seguir suas ordens diretas, desde que não entrem em conflito absoluto com sua natureza essencial. • Ela não pode se afastar além do limite definido (ponto fixo, área pequena ou raio em torno de você ou do totem). • Seus poderes podem ser usados em seu benefício: proteger território, atacar inimigos, reforçar Eixos ou cumprir tarefas que façam sentido para seu elemento. O Encarnado ainda mantém vontade própria, mas esta fica sufocada pela corrente. Ordens que contrariem fortemente sua natureza podem permitir testes extras de resistência imediata. Testes Diários de Resistência; Encarnados dominados lutam contra a corrente todos os dias. A cada dia (ou a cada descanso longo), o Encarnado realiza um teste de resistência contra o domínio, usando, Ocultismo, Carisma ou outro atributo definido pelo mestre, comparado a uma dificuldade baseada em sua afinidade e na força da corrente. • Se o ritual não for fortalecido após um numero de dias iigual a sua afinidade, o Encarnado realiza o teste normalmente. • Se você gastar tempo e recursos para reforçar o ritual (novas oferendas, sangue, energia de Eixo), o mestre pode impor desvantagem ao teste da criatura, aumentar a dificuldade ou exigir mais sucessos acumulados. Em sucesso do Encarnado, a corrente enfraquece; ele pode resistir parcialmente a ordens naquele dia ou avançar um passo rumo à liberdade. Após número de sucessos acumulados, a criatura se liberta, podendo causar efeitos imediatos no Eixo e no território. Em falha, o domínio permanece pleno até o próximo ciclo de tentativas, e o Encarnado deve cumprir suas ordens como lacaio. Sucessos para se libertar: • Ameaça menor = 4; • Ameaça maior = 3; • Ameaça avançada = 2; • Ameaça Superior e Desgraça = 1"
  }
];

// Magias do Grimório Mundano transcritas do Manual dos Mercenários v0.9.
const GRIMORIO_MUNDANO_CATALOG: CatalogPower[] = [
  {
    id: "manual_arcana_furia_do_inferno",
    name: "Fúria do Inferno",
    tradition: "Arcana",
    tierOrDomain: "Grimório Mundano • Arcana",
    cost: "890 fórmulas",
    effect: "Fórmula: 18 sigilos de fogo e 6 runas de Aumentar. Dificuldade: -240 no teste de conjuração. PPD: 162. Área: 200 m. Distância: toque. Tempo: 5 s. Efeito: abre um redemoinho de fogo puro que devora a região afetada; todos os alvos na área sofrem 24d12 de dano de fogo."
  },
  {
    id: "manual_arcana_criar_morto_vivo",
    name: "Criar morto-vivo",
    tradition: "Arcana",
    tierOrDomain: "Grimório Mundano • Arcana",
    cost: "50 fórmulas",
    effect: "Fórmula: 1 sigilo de ossos, 1 sigilo de carne, 1 runa de Mover e 1 runa de Moldar. Dificuldade: -105 no teste de conjuração. CCD: 10. Área: 1,5 m. Distância: toque. Tempo: 5 s. Efeito: anima um cadáver como servo obediente. O morto-vivo possui CCD 10, 30 pontos de atributo distribuíveis, 60 pontos de perícia, dano 1d4, 2 traços e 1 ação; executa ordens simples até ser destruído ou a magia falhar."
  },
  {
    id: "manual_arcana_voo_curto",
    name: "Voo curto",
    tradition: "Arcana",
    tierOrDomain: "Grimório Mundano • Arcana",
    cost: "70 fórmulas",
    effect: "Fórmula: 1 sigilo de ar e 3 runas de Mover. Dificuldade: -80 no teste de conjuração. Área: 1,5 m. Distância: 36 m. Tempo: 5 s. Efeito: correntes de ar suspendem o corpo do conjurador; ele pode voar em qualquer direção, subir, descer ou pairar, percorrendo até 36 m até o fim da magia."
  },
  {
    id: "manual_arcana_raio_de_fogo",
    name: "Raio de Fogo",
    tradition: "Arcana",
    tierOrDomain: "Grimório Mundano • Arcana",
    cost: "25 fórmulas",
    effect: "Fórmula: 1 sigilo de fogo e 1 runa de Mover. Dificuldade: -65 no teste de conjuração. PPD: 5. Área: 1,5 m. Distância: 9 m. Tempo: 5 s. Efeito: dispara um raio estreito de fogo concentrado contra o alvo, causando 2d4 de dano de fogo."
  },
  {
    id: "manual_arcana_mao_da_forja",
    name: "Mão da Forja",
    tradition: "Arcana",
    tierOrDomain: "Grimório Mundano • Arcana",
    cost: "40 fórmulas",
    effect: "Fórmula: 1 sigilo de ferro e 2 runas de Moldar. Dificuldade: -65 no teste de conjuração. Área: 1,5 m. Distância: toque. Tempo: 5 s. Efeito: reorganiza ferro já existente para formar um objeto metálico funcional, como chave, corrente, prego grande, algema rudimentar, ferramenta ou arma. Não cria metal do nada nem mecanismos delicados."
  },
  {
    id: "manual_arcana_costurar_pele",
    name: "Costurar pele",
    tradition: "Arcana",
    tierOrDomain: "Grimório Mundano • Arcana",
    cost: "25 fórmulas",
    effect: "Fórmula: 1 sigilo de pele e 1 runa de Moldar. Dificuldade: -40 no teste de conjuração. PPD: 5. Área: 1,5 m. Distância: toque. Tempo: 5 s. Efeito: fecha cortes e rasgos superficiais, remove sangramento comum e cura 1d4 PV. Não regenera membros nem corrige feridas profundas."
  },
  {
    id: "manual_arcana_sangue_curativo",
    name: "Sangue Curativo",
    tradition: "Arcana",
    tierOrDomain: "Grimório Mundano • Arcana",
    cost: "65 fórmulas",
    effect: "Fórmula: 3 sigilos de sangue, 1 runa de Mover e 1 runa de Moldar. Dificuldade: -65 no teste de conjuração. PPD: 13. Área: 1,5 m. Distância: 9 m. Tempo: 5 s. Efeito: projeta sangue e o conduz até o alvo, curando 1d6 PV, removendo sangramento comum e fechando feridas superficiais enquanto houver sangue suficiente. Não corrige feridas profundas, membros perdidos ou danos internos graves."
  },
  {
    id: "manual_arcana_carne_em_pedra",
    name: "Carne em pedra",
    tradition: "Arcana",
    tierOrDomain: "Grimório Mundano • Arcana",
    cost: "65 fórmulas",
    effect: "Fórmula: 3 sigilos de pele e 2 runas de Moldar. Dificuldade: -65 no teste de conjuração. Área: 1,5 m. Distância: toque. Tempo: 5 s. Efeito: petrifica a pele do alvo, que sofre -20 ou desvantagem em Destreza (escolhido na escrita da magia), -10 adicional em testes físicos afetados pela rigidez e deslocamento reduzido à metade."
  },
  {
    id: "manual_arcana_forca_total",
    name: "Força total",
    tradition: "Arcana",
    tierOrDomain: "Grimório Mundano • Arcana",
    cost: "65 fórmulas",
    effect: "Fórmula: 3 sigilos de carne, 1 runa de Aumentar e 1 runa de Moldar. Dificuldade: -75 no teste de conjuração. Área: 1,5 m. Distância: toque. Tempo: 5 s. Efeito: durante 1 hora, reforça o corpo do alvo; até o fim da cena, ele recebe +20 ou vantagem (escolhido na escrita da magia) em testes físicos que dependam de força e vigor muscular, respeitando o contador de instabilidade biológica."
  }
];

export const POWER_CATALOG: CatalogPower[] = [
  ...LEGACY_POWER_CATALOG.filter(
    (power) => power.tradition === "Arcana" || power.tradition === "Encarnado"
  ),
  ...MANUAL_POWER_CATALOG,
  ...GRIMORIO_MUNDANO_CATALOG
];
