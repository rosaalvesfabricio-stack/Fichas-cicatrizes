import { AttributeKey } from "./character";

export interface CatalogItem {
  id: string;
  name: string;
  category: "Combate" | "Suporte" | "Aventura" | "Relíquia";
  subcategory: string;
  price: string;
  weight: string;
  charges: string;
  notes: string;
  // Dados opcionais para preencher automaticamente perícia de arma/escudo ou bônus de armadura
  weaponCraft?: {
    type: "Arma" | "Escudo";
    attr: AttributeKey;
  };
  armorStats?: {
    def?: number;
    shieldDef?: number;
    rd?: number;
    initPenalty?: number;
    movePenalty?: number;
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
  // ARMAS CORPO A CORPO
  {
    id: "it_adaga",
    name: "Adaga / Punhal",
    category: "Combate",
    subcategory: "Arma Leve",
    price: "2 PO",
    weight: "0,5 kg",
    charges: "—",
    notes: "1d4 + BD • Perfuração • Ágil, Arremessável (6m), Ocultável",
    weaponCraft: { type: "Arma", attr: "DES" }
  },
  {
    id: "it_espada_curta",
    name: "Espada Curta",
    category: "Combate",
    subcategory: "Arma 1 Mão",
    price: "8 PO",
    weight: "1,0 kg",
    charges: "—",
    notes: "1d6 + BD • Corte/Perfuração • Ágil",
    weaponCraft: { type: "Arma", attr: "DES" }
  },
  {
    id: "it_espada_longa",
    name: "Espada Longa",
    category: "Combate",
    subcategory: "Arma Versátil",
    price: "15 PO",
    weight: "1,5 kg",
    charges: "—",
    notes: "1d8 (1 mão) / 1d10 (2 mãos) + BD • Corte • Versátil",
    weaponCraft: { type: "Arma", attr: "FOR" }
  },
  {
    id: "it_montante",
    name: "Espada Montante (Greatsword)",
    category: "Combate",
    subcategory: "Arma Pesada (2 Mãos)",
    price: "35 PO",
    weight: "3,2 kg",
    charges: "—",
    notes: "2d6 + BD • Corte • Pesada, 2 Mãos, Alcance amplo",
    weaponCraft: { type: "Arma", attr: "FOR" }
  },
  {
    id: "it_machado_mao",
    name: "Machado de Mão / Machadinha",
    category: "Combate",
    subcategory: "Arma Leve",
    price: "5 PO",
    weight: "1,0 kg",
    charges: "—",
    notes: "1d6 + BD • Corte • Arremessável (6m)",
    weaponCraft: { type: "Arma", attr: "FOR" }
  },
  {
    id: "it_machado_guerra",
    name: "Machado de Guerra",
    category: "Combate",
    subcategory: "Arma 1 ou 2 Mãos",
    price: "14 PO",
    weight: "2,2 kg",
    charges: "—",
    notes: "1d8 (1 mão) / 1d10 (2 mãos) + BD • Corte • Brutal",
    weaponCraft: { type: "Arma", attr: "FOR" }
  },
  {
    id: "it_machado_grande",
    name: "Machado Grande (Batalha)",
    category: "Combate",
    subcategory: "Arma Pesada (2 Mãos)",
    price: "30 PO",
    weight: "3,5 kg",
    charges: "—",
    notes: "1d12 + BD • Corte • Pesada, Brutal (+1d6 no Crítico)",
    weaponCraft: { type: "Arma", attr: "FOR" }
  },
  {
    id: "it_maca",
    name: "Maça de Armas",
    category: "Combate",
    subcategory: "Arma 1 Mão",
    price: "10 PO",
    weight: "2,0 kg",
    charges: "—",
    notes: "1d6 + BD • Impacto • Contundente (+1 dano vs armadura metálica)",
    weaponCraft: { type: "Arma", attr: "FOR" }
  },
  {
    id: "it_martelo_guerra",
    name: "Martelo de Guerra",
    category: "Combate",
    subcategory: "Arma Versátil",
    price: "16 PO",
    weight: "2,4 kg",
    charges: "—",
    notes: "1d8 (1 mão) / 1d10 (2 mãos) + BD • Impacto • Quebra-escudos",
    weaponCraft: { type: "Arma", attr: "FOR" }
  },
  {
    id: "it_lanca",
    name: "Lança Curta / Dardo",
    category: "Combate",
    subcategory: "Haste / Arremesso",
    price: "4 PO",
    weight: "1,5 kg",
    charges: "—",
    notes: "1d6 (1 mão) / 1d8 (2 mãos) + BD • Perfuração • Arremessável (9m)",
    weaponCraft: { type: "Arma", attr: "FOR" }
  },
  {
    id: "it_alabarda",
    name: "Alabarda / Pique",
    category: "Combate",
    subcategory: "Arma de Haste (2 Mãos)",
    price: "22 PO",
    weight: "3,0 kg",
    charges: "—",
    notes: "1d10 + BD • Corte/Perfuração • Alcance (3m), 2 Mãos",
    weaponCraft: { type: "Arma", attr: "FOR" }
  },
  {
    id: "it_rapieira",
    name: "Rapieira",
    category: "Combate",
    subcategory: "Arma Ágil",
    price: "20 PO",
    weight: "1,0 kg",
    charges: "—",
    notes: "1d8 + BD • Perfuração • Ágil, Duelista",
    weaponCraft: { type: "Arma", attr: "DES" }
  },
  {
    id: "it_arco_curto",
    name: "Arco Curto",
    category: "Combate",
    subcategory: "Distância (2 Mãos)",
    price: "12 PO",
    weight: "1,0 kg",
    charges: "20 flechas",
    notes: "1d6 • Perfuração • Alcance 24m/48m • Recarga livre",
    weaponCraft: { type: "Arma", attr: "DES" }
  },
  {
    id: "it_arco_longo",
    name: "Arco Longo",
    category: "Combate",
    subcategory: "Distância (2 Mãos)",
    price: "28 PO",
    weight: "1,5 kg",
    charges: "20 flechas",
    notes: "1d8 + 1/2 BD • Perfuração • Alcance 45m/90m • Requer FOR 45+",
    weaponCraft: { type: "Arma", attr: "DES" }
  },
  {
    id: "it_besta_leve",
    name: "Besta Leve",
    category: "Combate",
    subcategory: "Distância",
    price: "25 PO",
    weight: "2,2 kg",
    charges: "20 virotes",
    notes: "1d8 • Perfuração • Alcance 24m/48m • Recarga: 1 ação",
    weaponCraft: { type: "Arma", attr: "DES" }
  },
  {
    id: "it_besta_pesada",
    name: "Besta Pesada",
    category: "Combate",
    subcategory: "Distância (2 Mãos)",
    price: "45 PO",
    weight: "4,0 kg",
    charges: "20 virotes",
    notes: "1d10 • Perfuração • Alcance 36m/72m • Perfura 1 RD • Recarga: 1 ação",
    weaponCraft: { type: "Arma", attr: "DES" }
  },

  // ARMADURAS & ESCUDOS
  {
    id: "it_armadura_acolchoada",
    name: "Armadura Acolchoada / Couro Leve",
    category: "Combate",
    subcategory: "Armadura Leve",
    price: "10 PO",
    weight: "3,5 kg",
    charges: "—",
    notes: "+2 Defesa • RD 1 • Sem penalidade de movimento ou furtividade",
    armorStats: { def: 2, rd: 1, initPenalty: 0, movePenalty: 0 }
  },
  {
    id: "it_couro_batido",
    name: "Armadura de Couro Batido",
    category: "Combate",
    subcategory: "Armadura Leve",
    price: "25 PO",
    weight: "5,0 kg",
    charges: "—",
    notes: "+4 Defesa • RD 1 • Penalidade Iniciativa -2",
    armorStats: { def: 4, rd: 1, initPenalty: -2, movePenalty: 0 }
  },
  {
    id: "it_cota_malha",
    name: "Armadura de Malha (Cota de Malha)",
    category: "Combate",
    subcategory: "Armadura Média",
    price: "55 PO",
    weight: "9,0 kg",
    charges: "—",
    notes: "+6 Defesa • RD 2 • Penalidade Furtividade -10, Iniciativa -4",
    armorStats: { def: 6, rd: 2, initPenalty: -4, movePenalty: 0 }
  },
  {
    id: "it_brunea",
    name: "Armadura de Escamas / Brunea",
    category: "Combate",
    subcategory: "Armadura Média",
    price: "65 PO",
    weight: "11,0 kg",
    charges: "—",
    notes: "+7 Defesa • RD 3 • Penalidade Iniciativa -5, Movimento -1,5m",
    armorStats: { def: 7, rd: 3, initPenalty: -5, movePenalty: -1.5 }
  },
  {
    id: "it_meia_armadura",
    name: "Meia-Armadura de Placas",
    category: "Combate",
    subcategory: "Armadura Pesada",
    price: "120 PO",
    weight: "15,0 kg",
    charges: "—",
    notes: "+9 Defesa • RD 4 • Penalidade Iniciativa -8, Movimento -1,5m, Furtividade -15",
    armorStats: { def: 9, rd: 4, initPenalty: -8, movePenalty: -1.5 }
  },
  {
    id: "it_armadura_completa",
    name: "Armadura Completa de Placas",
    category: "Combate",
    subcategory: "Armadura Pesada",
    price: "250 PO",
    weight: "22,0 kg",
    charges: "—",
    notes: "+12 Defesa • RD 5 • Penalidade Iniciativa -10, Movimento -3m, Furtividade -20",
    armorStats: { def: 12, rd: 5, initPenalty: -10, movePenalty: -3 }
  },
  {
    id: "it_broquel",
    name: "Escudo Broquel",
    category: "Combate",
    subcategory: "Escudo Leve",
    price: "6 PO",
    weight: "1,0 kg",
    charges: "—",
    notes: "+1 Defesa • Permite reação de bloqueio contra 1 ataque corpo a corpo",
    weaponCraft: { type: "Escudo", attr: "DES" },
    armorStats: { shieldDef: 1 }
  },
  {
    id: "it_escudo_comum",
    name: "Escudo Comum / Redondo",
    category: "Combate",
    subcategory: "Escudo Médio",
    price: "12 PO",
    weight: "2,8 kg",
    charges: "—",
    notes: "+2 Defesa • Reação de Escudo (10%) e Habilidade de Família (20%)",
    weaponCraft: { type: "Escudo", attr: "FOR" },
    armorStats: { shieldDef: 2 }
  },
  {
    id: "it_escudo_torre",
    name: "Escudo Torre / Pavês",
    category: "Combate",
    subcategory: "Escudo Pesado",
    price: "30 PO",
    weight: "6,0 kg",
    charges: "—",
    notes: "+4 Defesa • Cobertura parcial contra projéteis • Movimento -1,5m",
    weaponCraft: { type: "Escudo", attr: "FOR" },
    armorStats: { shieldDef: 4, movePenalty: -1.5 }
  },

  // SUPORTE, ALQUIMIA & MEDICINA
  {
    id: "it_balsamo_coagulacao",
    name: "Bálsamo de Coagulação",
    category: "Suporte",
    subcategory: "Medicinal",
    price: "8 PO",
    weight: "0,2 kg",
    charges: "2 doses",
    notes: "1 ação: reduz Sangrando em 1 e estanca hemorragias leves"
  },
  {
    id: "it_pocao_cura_menor",
    name: "Elixir de Vitalidade Menor",
    category: "Suporte",
    subcategory: "Alquimia",
    price: "15 PO",
    weight: "0,3 kg",
    charges: "1 frasco",
    notes: "1 ação: recupera 1d6 + 2 PV imediatamente"
  },
  {
    id: "it_kit_primeiros_socorros",
    name: "Kit de Primeiros Socorros",
    category: "Suporte",
    subcategory: "Medicinal",
    price: "10 PO",
    weight: "1,2 kg",
    charges: "5 usos",
    notes: "Necessário para testes de Primeiros Socorros e estabilizar Morrendo"
  },
  {
    id: "it_kit_cirurgico",
    name: "Estojo Cirúrgico de Campo",
    category: "Suporte",
    subcategory: "Medicina",
    price: "35 PO",
    weight: "2,0 kg",
    charges: "5 usos",
    notes: "+10 em Medicina para tratar Cicatrizes recentes, infecções e extrair projéteis"
  },
  {
    id: "it_antidoto",
    name: "Antídoto Universal Simples",
    category: "Suporte",
    subcategory: "Alquimia",
    price: "18 PO",
    weight: "0,2 kg",
    charges: "1 dose",
    notes: "+20 no teste para encerrar ou resistir a venenos comuns"
  },
  {
    id: "it_fogo_alquimico",
    name: "Frasco de Fogo Alquímico",
    category: "Suporte",
    subcategory: "Bomba / Arremesso",
    price: "20 PO",
    weight: "0,5 kg",
    charges: "1 frasco",
    notes: "Arremesso (9m): 1d6 dano de fogo + aplica Queimado 1"
  },

  // AVENTURA & FERRAMENTAS
  {
    id: "it_mochila_aventureiro",
    name: "Mochila de Mercenário",
    category: "Aventura",
    subcategory: "Viagem",
    price: "4 PO",
    weight: "1,0 kg",
    charges: "—",
    notes: "Comporta até 15 kg de suprimentos, cantil, pederneira e saco de dormir"
  },
  {
    id: "it_corda_canhamo",
    name: "Corda de Cânhamo (15m) + Arpéu",
    category: "Aventura",
    subcategory: "Exploração",
    price: "3 PO",
    weight: "2,5 kg",
    charges: "—",
    notes: "+10 em Atletismo para escalar muros e penhascos"
  },
  {
    id: "it_gazua",
    name: "Conjunto de Gazuas",
    category: "Aventura",
    subcategory: "Ferramenta",
    price: "12 PO",
    weight: "0,3 kg",
    charges: "—",
    notes: "Permite testes de Arrombamento sem penalidade"
  },
  {
    id: "it_tocha_lanterna",
    name: "Lanterna Furta-Fogo + Óleo",
    category: "Aventura",
    subcategory: "Iluminação",
    price: "7 PO",
    weight: "1,0 kg",
    charges: "6 horas",
    notes: "Ilumina cone de 12m; pode ser fechada para ocultar a luz"
  },
  {
    id: "it_racoes",
    name: "Rações de Viagem (5 dias)",
    category: "Aventura",
    subcategory: "Suprimento",
    price: "2 PO",
    weight: "2,5 kg",
    charges: "5 dias",
    notes: "Evita penalidades de fome e exaustão em jornada"
  },

  // RELÍQUIAS & MÍSTICOS
  {
    id: "it_simbolo_sagrado",
    name: "Símbolo Sagrado Consagrado",
    category: "Relíquia",
    subcategory: "Foco Divino",
    price: "15 PO",
    weight: "0,3 kg",
    charges: "—",
    notes: "Foco para canalizar Milagres; +5 em Religião & Cultos"
  },
  {
    id: "it_grimorio_sigilos",
    name: "Grimório de Sigilos Encadernado",
    category: "Relíquia",
    subcategory: "Foco Arcano",
    price: "30 PO",
    weight: "1,5 kg",
    charges: "20 páginas",
    notes: "Armazena fórmulas arcanas escritas para estudo e preparação"
  },
  {
    id: "it_amuleto_cinzas",
    name: "Amuleto das Cinzas Antigas",
    category: "Relíquia",
    subcategory: "Relíquia Menor",
    price: "80 PO",
    weight: "0,2 kg",
    charges: "1x/descanso",
    notes: "+10 para resistir a corrupção, possessão ou dano profano"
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
