import { ITEM_CATALOG, type CatalogItem } from "./catalogs";
import type { CicatrizesCharacter } from "./character";

/**
 * Dados de criação de personagem usados pelo Assistente.
 * Fonte: Manual de regras RPG de mesa.txt — seções "Criação de Personagem",
 * "Arquétipos de Origem", "Feitos Iniciais de Cicatrizes" e "Perícias".
 * Quando o catálogo já possui o item (armas, armaduras, escudos e itens gerais),
 * o assistente reutiliza o registro de ITEM_CATALOG em vez de duplicar dados.
 */

export type MarcoKey = keyof CicatrizesCharacter["marcos"];

export interface ArchetypeFeatDef {
  name: string;
  effect: string;
}

export interface KitSlotDef {
  id: string;
  label: string;
  hint?: string;
  kind: "catalog" | "custom";
  /** Filtro aplicado sobre ITEM_CATALOG (quando kind === "catalog"). */
  filter?: (item: CatalogItem) => boolean;
  /** Observação anexada ao item gerado (ex.: melhorias permitidas). */
  note?: string;
  /** Campos para itens personalizados concedidos pelo kit. */
  customName?: string;
  customNotes?: string;
  customWeight?: string;
  customQty?: number;
  customChoices?: string[];
  customChoiceLabel?: string;
}

export interface KitVariantDef {
  id: string;
  name: string;
  description?: string;
  slots: KitSlotDef[];
}

export interface CombatKitDef {
  id: string;
  name: string;
  /** Texto fiel das regras do kit no manual (para consulta durante a escolha). */
  rulesText: string[];
  slots: KitSlotDef[];
  variants?: KitVariantDef[];
  special?: "occultist-money";
  specialNote?: string;
}

export interface ArchetypeDetail {
  name: string;
  tagline: string;
  description: string[];
  archetypeFeats: ArchetypeFeatDef[];
  marks: Partial<Record<MarcoKey, number>>;
  marksText: string[];
  kits: CombatKitDef[];
}

export const MONEY_FEATS: Record<string, { label: string; formula: string }> = {
  ft_init_campones: { label: "Camponês", formula: "1d6+2" },
  ft_init_cidadao: { label: "Cidadão", formula: "2d6+6" },
  ft_init_nobre: { label: "Nobre", formula: "4d6+20" }
};

export const MARCO_LABELS: Record<MarcoKey, string> = {
  Combatente: "Combatente",
  Batedor: "Batedor",
  Social: "Social",
  Geral: "Geral",
  Sagrado: "Sagrado",
  Encarnado: "Encarnado",
  Erudito: "Erudito",
  Arcano: "Arcano",
  Livre: "Livre",
  DadosMelhoria: "Dados de Melhoria (DM)"
};

/* ------------------------------------------------------------------ */
/* Filtros e utilitários de catálogo                                   */
/* ------------------------------------------------------------------ */

export const STANDARD_WEAPON_FAMILIES = [
  "Armas de punho",
  "Lâminas Menores",
  "Lâminas Grandes",
  "Lâminas Colossais",
  "Lanças Menores",
  "Lanças Grandes",
  "Lanças Enormes",
  "Machados Menores",
  "Machados Grandes",
  "Machados Colossais",
  "Martelos Menores",
  "Martelos Grandes",
  "Martelos Colossais",
  "Arcos",
  "Bestas",
  "Fogo Longo",
  "Fogo Curto"
];

export function parsePriceInPo(price?: string): number {
  const raw = String(price ?? "").trim();
  if (!raw || raw === "—") return Number.NaN;
  const normalized = raw
    .replace(/\.(?=\d{3}(?:\D|$))/g, "")
    .replace(",", ".")
    .trim();
  const match = normalized.match(/([\d.]+)\s*(PL|PO|PP|PC)?/i);
  if (!match) return Number.NaN;
  const amount = parseFloat(match[1]);
  if (!Number.isFinite(amount)) return Number.NaN;
  const unit = (match[2] || "PO").toUpperCase();
  if (unit === "PL") return amount * 10;
  if (unit === "PO") return amount;
  if (unit === "PP") return amount / 10;
  if (unit === "PC") return amount / 100;
  return amount;
}

export function isStandardWeapon(item: CatalogItem): boolean {
  return (
    item.itemType === "Arma" &&
    Boolean(item.weaponData) &&
    STANDARD_WEAPON_FAMILIES.includes(item.subcategory || "")
  );
}

function traitsOf(item: CatalogItem): string[] {
  return item.weaponData?.traits ?? [];
}

function weaponInFamilies(families: string[], opts: { oneHanded?: boolean; traitsAny?: string[] } = {}) {
  return (item: CatalogItem): boolean => {
    if (!isStandardWeapon(item)) return false;
    if (!families.includes(item.subcategory || "")) return false;
    const traits = traitsOf(item);
    if (opts.oneHanded && (traits.includes("Duas Mãos") || traits.includes("Enorme"))) return false;
    if (opts.traitsAny && !opts.traitsAny.some((trait) => traits.includes(trait))) return false;
    return true;
  };
}

function armorIn(categories: string[], maxPricePo?: number) {
  return (item: CatalogItem): boolean => {
    if (item.itemType !== "Armadura") return false;
    if (!categories.includes(item.subcategory || "")) return false;
    if (maxPricePo !== undefined) {
      const price = parsePriceInPo(item.price);
      if (!Number.isFinite(price) || price > maxPricePo) return false;
    }
    return true;
  };
}

function namedItems(names: string[]) {
  return (item: CatalogItem): boolean => names.includes(item.name);
}

function isSupportItem(item: CatalogItem): boolean {
  if (item.itemType !== "Geral") return false;
  return /^(Suporte|Cura|Remédio|Medicina)\b/i.test((item.subcategory || "").trim());
}

const ELEMENT_CHOICES = [
  "Fogo",
  "Água",
  "Ar",
  "Terra",
  "Pedra",
  "Metal",
  "Gelo",
  "Relâmpago",
  "Luz",
  "Sombra",
  "Sangue",
  "Osso",
  "Madeira",
  "Veneno"
];

export function getEligibleKitItems(slot: KitSlotDef): CatalogItem[] {
  if (slot.kind !== "catalog") return [];
  const base = ITEM_CATALOG.filter((item) => !slot.filter || slot.filter(item));
  return base.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

/* ------------------------------------------------------------------ */
/* Arquétipos de Origem (Manual — Arquétipos de Origem)                */
/* ------------------------------------------------------------------ */

const KIT_SLOT_WEAPON_2H_COLOSSAL: KitSlotDef = {
  id: "weapon",
  label: "Arma principal de duas mãos",
  hint: "Famílias Lâminas, Machados ou Martelos Colossais (traço Brutal ou Enorme).",
  kind: "catalog",
  filter: weaponInFamilies(["Lâminas Colossais", "Machados Colossais", "Martelos Colossais"], { traitsAny: ["Brutal", "Enorme"] })
};

const KIT_ARMOR_LIGHT_OR_MEDIUM_25: KitSlotDef = {
  id: "armor",
  label: "Armadura leve ou média (até 25 PO)",
  kind: "catalog",
  filter: armorIn(["Armadura Leve", "Armadura Média"], 25)
};

const KIT_ARMOR_LIGHT: KitSlotDef = {
  id: "armor",
  label: "Armadura leve",
  kind: "catalog",
  filter: armorIn(["Armadura Leve"])
};

const KIT_ARMOR_MEDIUM_25: KitSlotDef = {
  id: "armor",
  label: "Armadura média (até 25 PO)",
  kind: "catalog",
  filter: armorIn(["Armadura Média"], 25)
};

const KIT_ARMOR_LIGHT_OR_MEDIUM_NO_LIMIT: KitSlotDef = {
  id: "armor",
  label: "Armadura leve ou média",
  kind: "catalog",
  filter: armorIn(["Armadura Leve", "Armadura Média"])
};

export const ARCHETYPE_DATA: Record<string, ArchetypeDetail> = {
  Bárbaro: {
    name: "Bárbaro",
    tagline: "O guerreiro moldado pela sobrevivência brutal.",
    description: [
      "O Bárbaro nasce da caça, da guerra tribal, da fronteira esquecida, da fome, do frio, da fuga e da necessidade de resistir quando qualquer pessoa comum já teria morrido.",
      "Costuma surgir de terras duras, povos errantes, regiões selvagens, clãs isolados, arenas sangrentas e comunidades onde força e presença importam mais do que etiqueta."
    ],
    archetypeFeats: [
      { name: "Ossos de Guerra", effect: "O primeiro dano físico que você sofrer em cada rodada é reduzido em 2, desde que não esteja usando armadura pesada." },
      { name: "Filho da Fúria", effect: "Uma vez por combate, ao sofrer dano de um inimigo próximo, você recebe +15 no próximo ataque corpo a corpo contra ele até o fim do seu próximo turno." },
      { name: "Carne de Sobrevivente", effect: "Você recebe +5 de Vida máxima e +5 em testes para resistir a dor, exaustão, frio, calor ou fome." },
      { name: "Fúria de Cicatriz", effect: "Uma vez por combate, ao ficar com metade da Vida ou menos, você recebe +15 em ataques corpo a corpo e testes de Atletismo até o fim da cena, mas sofre -15 em Defesa." }
    ],
    marks: { Combatente: 4, Livre: 2 },
    marksText: ["4 Marcos de Combatente", "2 Marcos Livres"],
    kits: [
      {
        id: "ceifador_selvagem",
        name: "Ceifador Selvagem",
        rulesText: [
          "1 arma principal de duas mãos das famílias Lâminas Colossais, Machados Colossais ou Martelos Colossais, com traço Brutal ou Enorme.",
          "1 armadura leve ou média de até 25 PO.",
          "Sem escudo."
        ],
        slots: [KIT_SLOT_WEAPON_2H_COLOSSAL, KIT_ARMOR_LIGHT_OR_MEDIUM_25]
      },
      {
        id: "cacador_presa_grande",
        name: "Caçador de Presa Grande",
        rulesText: [
          "1 arma principal das famílias Lanças Grandes ou Lanças Enormes.",
          "1 arma secundária das famílias Lâminas Menores ou Machados Menores.",
          "1 armadura média de até 25 PO.",
          "Sem escudo."
        ],
        slots: [
          {
            id: "weapon",
            label: "Arma principal",
            hint: "Lanças Grandes ou Lanças Enormes.",
            kind: "catalog",
            filter: weaponInFamilies(["Lanças Grandes", "Lanças Enormes"])
          },
          {
            id: "offhand",
            label: "Arma secundária",
            hint: "Lâminas Menores ou Machados Menores.",
            kind: "catalog",
            filter: weaponInFamilies(["Lâminas Menores", "Machados Menores"])
          },
          KIT_ARMOR_MEDIUM_25
        ]
      },
      {
        id: "dentes_do_ermo",
        name: "Dentes do Ermo",
        rulesText: [
          "2 armas menores das famílias Lâminas Menores ou Machados Menores, sendo pelo menos 1 com traço Leve.",
          "1 armadura leve.",
          "Sem escudo."
        ],
        slots: [
          {
            id: "weapon1",
            label: "Arma menor 1",
            hint: "Lâminas Menores ou Machados Menores.",
            kind: "catalog",
            filter: weaponInFamilies(["Lâminas Menores", "Machados Menores"])
          },
          {
            id: "weapon2",
            label: "Arma menor 2 (com traço Leve)",
            hint: "Precisa ter o traço Leve.",
            kind: "catalog",
            filter: weaponInFamilies(["Lâminas Menores", "Machados Menores"], { traitsAny: ["Leve"] })
          },
          KIT_ARMOR_LIGHT
        ]
      }
    ]
  },

  Batedor: {
    name: "Batedor",
    tagline: "Aquele que sobrevive vendo primeiro, pisando antes e atacando onde o inimigo está fraco.",
    description: [
      "Pode ser caçador, arqueiro, rastreador, vigia de muralha, explorador de ruínas, assassino, guia, mensageiro de guerra ou predador paciente de matas, montanhas e cidades quebradas.",
      "Batedores não vencem por aguentar mais que todos: vencem por escolher o terreno, controlar a distância e transformar erro alheio em morte rápida."
    ],
    archetypeFeats: [
      { name: "Olhos do Ermo", effect: "Você recebe +10 em testes para perceber rastros, emboscadas, trilhas, passagens discretas ou movimento suspeito." },
      { name: "Passo Leve", effect: "Você recebe +10 em testes de Furtividade, escalada, travessia difícil e deslocamento cauteloso." },
      { name: "Mão de Caça", effect: "Você recebe +10 em testes de ataque à distância contra alvos sem cobertura total que não tenham te visto e não estejam em combate." },
      { name: "Emboscador Nato", effect: "Contra inimigos que ainda não agiram no combate, você recebe +5 de dano no primeiro ataque que fizer contra eles." }
    ],
    marks: { Batedor: 4, Livre: 2 },
    marksText: ["4 Marcos de Batedor", "2 Marcos Livres"],
    kits: [
      {
        id: "arqueiro_fronteira",
        name: "Arqueiro de Fronteira",
        rulesText: [
          "1 arma principal da família Arcos ou Bestas.",
          "Se a campanha usar armas de fogo com facilidade, o Mestre pode permitir 1 arma principal da família Fogo Longo com traço Precisa no lugar.",
          "1 armadura leve.",
          "Sem escudo."
        ],
        slots: [
          {
            id: "weapon",
            label: "Arma principal",
            hint: "Arcos, Bestas ou Fogo Longo com traço Precisa (opção opcional de campanha).",
            kind: "catalog",
            filter: (item) => {
              if (!isStandardWeapon(item)) return false;
              const family = item.subcategory || "";
              if (family === "Arcos" || family === "Bestas") return true;
              return family === "Fogo Longo" && traitsOf(item).includes("Precisa");
            }
          },
          KIT_ARMOR_LIGHT
        ]
      },
      {
        id: "sombra_de_ruina",
        name: "Sombra de Ruína",
        rulesText: [
          "2 armas menores das famílias Lâminas Menores ou Machados Menores, sendo pelo menos 1 com traço Leve ou Oculta.",
          "1 armadura leve.",
          "Sem escudo."
        ],
        slots: [
          {
            id: "weapon1",
            label: "Arma menor 1",
            hint: "Lâminas Menores ou Machados Menores.",
            kind: "catalog",
            filter: weaponInFamilies(["Lâminas Menores", "Machados Menores"])
          },
          {
            id: "weapon2",
            label: "Arma menor 2 (Leve ou Oculta)",
            hint: "Precisa ter o traço Leve ou Oculta.",
            kind: "catalog",
            filter: weaponInFamilies(["Lâminas Menores", "Machados Menores"], { traitsAny: ["Leve", "Oculta"] })
          },
          KIT_ARMOR_LIGHT
        ]
      },
      {
        id: "escaramucador_do_ermo",
        name: "Escaramuçador do Ermo",
        rulesText: [
          "1 arma principal das famílias Lanças Menores, Machados Menores ou Bestas leves/de mão, desde que combine com combate móvel ou arremesso.",
          "1 armadura leve.",
          "Sem escudo."
        ],
        slots: [
          {
            id: "weapon",
            label: "Arma principal",
            hint: "Lanças Menores, Machados Menores, Besta de Mão ou Besta Leve.",
            kind: "catalog",
            filter: (item) => {
              if (!isStandardWeapon(item)) return false;
              if (["Lanças Menores", "Machados Menores"].includes(item.subcategory || "")) return true;
              return ["Besta de Mão", "Besta Leve"].includes(item.name);
            }
          },
          KIT_ARMOR_LIGHT
        ]
      }
    ]
  },

  Guerreiro: {
    name: "Guerreiro",
    tagline: "O combatente de técnica, disciplina e presença de linha.",
    description: [
      "Pode ser soldado, guarda, cavaleiro sem montaria, mercenário veterano, homem de armas, escolta, duelista treinado, defensor de muralha ou campeão de uma ordem militar.",
      "Enquanto o Bárbaro vence pela pressão e pela ferocidade, e o Batedor pela posição e pela precisão, o Guerreiro vence pela postura, pela leitura do combate e pelo domínio real das armas e da defesa."
    ],
    archetypeFeats: [
      { name: "Treino Marcial", effect: "Escolha 1 grupo de armas coerente com seu passado (lâminas, lanças, martelos, machados, escudo ou duas armas). Uma vez por cena, você pode repetir um teste falho ligado diretamente a esse grupo." },
      { name: "Mestre da Guarda", effect: "Enquanto estiver com escudo ou arma de uma mão em postura defensiva, um aliado adjacente recebe +5 em Defesa contra o primeiro ataque corpo a corpo sofrido a cada rodada." },
      { name: "Abertura de Ferro", effect: "Uma vez por rodada, quando acertar um inimigo em corpo a corpo, você pode impor -5 na Defesa dele até o fim da rodada." },
      { name: "Contra-Avanço", effect: "Uma vez por rodada, quando um inimigo entrar no seu alcance corpo a corpo, você recebe +5 no primeiro ataque contra ele até o fim do turno." }
    ],
    marks: { Combatente: 4, Livre: 2 },
    marksText: ["4 Marcos de Combatente", "2 Marcos Livres"],
    kits: [
      {
        id: "guarda_de_linha",
        name: "Guarda de Linha",
        rulesText: [
          "1 arma principal de uma mão das famílias Lâminas Grandes, Martelos Grandes ou Lanças Grandes.",
          "1 escudo do tipo Escudo Comum ou Escudo de Assalto.",
          "1 armadura média de até 25 PO."
        ],
        slots: [
          {
            id: "weapon",
            label: "Arma principal de uma mão",
            hint: "Lâminas Grandes, Martelos Grandes ou Lanças Grandes (sem Duas Mãos/Enorme).",
            kind: "catalog",
            filter: weaponInFamilies(["Lâminas Grandes", "Martelos Grandes", "Lanças Grandes"], { oneHanded: true })
          },
          {
            id: "shield",
            label: "Escudo",
            hint: "Escudo Comum ou Escudo de Assalto.",
            kind: "catalog",
            filter: namedItems(["Escudo Comum", "Escudo de Assalto"])
          },
          KIT_ARMOR_MEDIUM_25
        ]
      },
      {
        id: "vanguarda_pesada",
        name: "Vanguarda Pesada",
        rulesText: [
          "1 arma principal de duas mãos das famílias Lâminas Colossais, Machados Colossais ou Martelos Colossais.",
          "1 armadura média ou pesada de até 25 PO.",
          "Sem escudo."
        ],
        slots: [
          KIT_SLOT_WEAPON_2H_COLOSSAL,
          {
            id: "armor",
            label: "Armadura média ou pesada (até 25 PO)",
            kind: "catalog",
            filter: armorIn(["Armadura Média", "Armadura Pesada"], 25)
          }
        ]
      },
      {
        id: "duelista_companhia",
        name: "Duelista de Companhia",
        rulesText: [
          "Escolha 1 das opções: (A) 1 arma principal de uma mão da família Lâminas Grandes + 1 Broquel ou Escudo de Duelo; ou (B) 2 armas menores da família Lâminas Menores, sendo pelo menos 1 com traço Leve.",
          "1 armadura leve ou média de até 25 PO."
        ],
        slots: [],
        variants: [
          {
            id: "lamina_escudo",
            name: "Opção A — Lâmina e escudo",
            description: "Uma arma de uma mão da família Lâminas Grandes + Broquel ou Escudo de Duelo.",
            slots: [
              {
                id: "weapon",
                label: "Arma principal de uma mão",
                hint: "Família Lâminas Grandes (sem Duas Mãos/Enorme).",
                kind: "catalog",
                filter: weaponInFamilies(["Lâminas Grandes"], { oneHanded: true })
              },
              {
                id: "shield",
                label: "Escudo",
                hint: "Broquel ou Escudo de Duelo.",
                kind: "catalog",
                filter: namedItems(["Broquel", "Escudo de Duelo"])
              },
              KIT_ARMOR_LIGHT_OR_MEDIUM_25
            ]
          },
          {
            id: "duas_armas",
            name: "Opção B — Duas armas leves",
            description: "Duas armas da família Lâminas Menores, sendo pelo menos 1 com traço Leve.",
            slots: [
              {
                id: "weapon1",
                label: "Arma menor 1",
                hint: "Família Lâminas Menores.",
                kind: "catalog",
                filter: weaponInFamilies(["Lâminas Menores"])
              },
              {
                id: "weapon2",
                label: "Arma menor 2 (com traço Leve)",
                hint: "Família Lâminas Menores e traço Leve.",
                kind: "catalog",
                filter: weaponInFamilies(["Lâminas Menores"], { traitsAny: ["Leve"] })
              },
              KIT_ARMOR_LIGHT_OR_MEDIUM_25
            ]
          }
        ]
      }
    ]
  },

  Mago: {
    name: "Mago",
    tagline: "Aquele que dobra o mundo à sua vontade — e paga o preço por ir longe demais.",
    description: [
      "Nenhum mago é igual a outro: cada um escolhe sua área de destaque, seu lugar de estudo e o rumo da própria obsessão.",
      "Para um mago, o fracasso nunca é apenas um erro; muitas vezes é o preço final de ter ido longe demais."
    ],
    archetypeFeats: [
      { name: "Especialista de Caminho", effect: "Escolha 1 caminho arcano. Você recebe -10 de dificuldade em todas as magias desse caminho." },
      { name: "Destruição Aprimorada", effect: "Sempre que conjurar uma magia que cause dano, trate seu PPD como 1 faixa acima." },
      { name: "Invocador Nato", effect: "Sempre que conjurar uma magia de invocação, trate seu CCD como 1 faixa acima." },
      { name: "Afinidade Elemental", effect: "Escolha 1 elemento. Você recebe -20 de dificuldade em todas as magias que usem esse elemento como elemento único." },
      { name: "Geometria Arcana", effect: "Você recebe -40 de dificuldade ao conjurar magias com 3 sigilos ou mais." }
    ],
    marks: { Arcano: 4, Livre: 2 },
    marksText: ["4 Marcos Arcanos", "2 Marcos Livres"],
    kits: [
      {
        id: "foco_elemental",
        name: "Foco Elemental",
        rulesText: [
          "Joia menor infundida com 1 elemento à escolha.",
          "Grimório.",
          "Armadura acolchoada."
        ],
        slots: [
          {
            id: "jewel",
            label: "Joia menor infundida",
            kind: "custom",
            customName: "Joia menor infundida",
            customNotes: "Joia menor infundida com 1 elemento à escolha.",
            customWeight: "—",
            customChoiceLabel: "Elemento",
            customChoices: ELEMENT_CHOICES
          },
          {
            id: "grimoire",
            label: "Grimório",
            kind: "custom",
            customName: "Grimório",
            customNotes: "Grimório (foco arcano).",
            customWeight: "1,5 kg"
          },
          {
            id: "armor",
            label: "Armadura acolchoada",
            kind: "catalog",
            filter: namedItems(["Acolchoada"])
          }
        ]
      },
      {
        id: "mago_de_campo",
        name: "Mago de Campo",
        rulesText: [
          "Grimório.",
          "Armadura de couro.",
          "Lâmina menor."
        ],
        slots: [
          {
            id: "grimoire",
            label: "Grimório",
            kind: "custom",
            customName: "Grimório",
            customNotes: "Grimório (foco arcano).",
            customWeight: "1,5 kg"
          },
          {
            id: "armor",
            label: "Armadura de couro",
            kind: "catalog",
            filter: namedItems(["Couro"])
          },
          {
            id: "weapon",
            label: "Lâmina menor",
            hint: "Família Lâminas Menores.",
            kind: "catalog",
            filter: weaponInFamilies(["Lâminas Menores"])
          }
        ]
      }
    ]
  },

  Fervoroso: {
    name: "Fervoroso",
    tagline: "Aquele que molda o mundo pela certeza inabalável em si mesmo.",
    description: [
      "Fervorosos não são apenas religiosos: são pessoas de confiança extrema, capazes de impor sua vontade à realidade pela força da própria convicção.",
      "Alguns usam essas capacidades para trazer paz, curar feridos e proteger os mais fracos; outros as usam para impor suas vontades — e muitos acabam sucumbindo à loucura ou ao fanatismo cego."
    ],
    archetypeFeats: [
      { name: "Descrente Convicto", effect: "Você não precisa mais adicionar penalidades adicionais por ser descrente." },
      { name: "Testemunha do Milagre", effect: "Para fins de quantidade de milagres, você tem 10 pontos de graça adicionais, mas não pode ter milagres de mais de 2 domínios." },
      { name: "Devoto do Panteão", effect: "Você não recebe nenhuma penalidade para ter milagres de mais de um arquétipo." },
      { name: "Força de Fé", effect: "Para cada nível de graça, você recebe +1 HP máximo." },
      { name: "Cruzado Fiel", effect: "Sempre que finalizar um inimigo, ganhe 1 ponto de vida bônus até o próximo descanso longo." }
    ],
    marks: { Sagrado: 4, Livre: 2 },
    marksText: ["4 Marcos Sagrados", "2 Marcos Livres"],
    kits: [
      {
        id: "lamina_da_fe",
        name: "Lâmina da Fé",
        rulesText: [
          "1 arma principal das famílias Lâminas Grandes, Martelos Grandes ou Lanças Grandes.",
          "1 escudo do tipo Escudo Comum ou Escudo de Assalto.",
          "1 armadura Cota de Anéis."
        ],
        slots: [
          {
            id: "weapon",
            label: "Arma principal (de uma mão)",
            hint: "Lâminas Grandes, Martelos Grandes ou Lanças Grandes — de uma mão para empunhar com o escudo.",
            kind: "catalog",
            filter: weaponInFamilies(["Lâminas Grandes", "Martelos Grandes", "Lanças Grandes"], { oneHanded: true })
          },
          {
            id: "shield",
            label: "Escudo",
            hint: "Escudo Comum ou Escudo de Assalto.",
            kind: "catalog",
            filter: namedItems(["Escudo Comum", "Escudo de Assalto"])
          },
          {
            id: "armor",
            label: "Armadura — Cota de Anéis",
            kind: "catalog",
            filter: namedItems(["Cota de Anéis"])
          }
        ]
      },
      {
        id: "pregador_de_campo",
        name: "Pregador de Campo",
        rulesText: [
          "1 arma principal de uma mão das famílias Lâminas Menores, Martelos Menores ou Lanças Menores.",
          "1 arma secundária simples ou ritualística (punhal, bordão curto ou relíquia de culto).",
          "1 armadura leve ou média de até 25 PO."
        ],
        slots: [
          {
            id: "weapon",
            label: "Arma principal de uma mão",
            hint: "Lâminas Menores, Martelos Menores ou Lanças Menores.",
            kind: "catalog",
            filter: weaponInFamilies(["Lâminas Menores", "Martelos Menores", "Lanças Menores"])
          },
          {
            id: "secondary",
            label: "Arma secundária simples ou ritualística",
            hint: "Ex.: Adaga, Clava, Martelo Leve, Machadinha ou relíquia de culto.",
            kind: "catalog",
            filter: (item) =>
              namedItems(["Adaga", "Clava", "Martelo Leve", "Machadinha", "Símbolo religioso de prata", "Símbolo religioso de madeira"])(item)
          },
          KIT_ARMOR_LIGHT_OR_MEDIUM_25
        ]
      }
    ]
  },

  Herdeiro: {
    name: "Herdeiro",
    tagline: "Carrega poder inato e precisa saber quando devastar e quando poupar esforços.",
    description: [
      "Recebeu poder de fontes externas e transformou essa energia em parte permanente do próprio corpo: herança de um parente antigo, ambiente Encarnado ou exposição a um ser que já não pode ser chamado do que era antes.",
      "Um Herdeiro deve saber quando usar todo o seu poder e quando economizar."
    ],
    archetypeFeats: [
      { name: "Herança Brutal", effect: "Reduza o consumo de EE de seus ataques elementais em -1 caso sejam de no máximo 3 m de distância, mas aumente o gasto de EE de todos os demais ataques em +3." },
      { name: "Herança Precisa", effect: "Reduza o consumo de EE de seus ataques elementais em -2 caso sejam de no mínimo 9 m de distância, mas reduza o dano de todos os demais ataques em 2 faixas na tabela de dano por EE." },
      { name: "Herança Ampla", effect: "Seus ataques em área custam -3 EE, mas é impossível realizar ataques com área menor que 4,5 m." },
      { name: "Herança Dupla", effect: "Quando receber a capacidade de utilizar um Estilo Elemental, você pode escolher dois elementos diferentes, desde que ambos façam sentido com sua origem." }
    ],
    marks: { Encarnado: 4, Livre: 2 },
    marksText: ["4 Marcos Encarnados", "2 Marcos Livres"],
    kits: [
      {
        id: "guarda_de_linha",
        name: "Guarda de Linha",
        rulesText: [
          "1 arma principal de uma mão das famílias Lâminas Grandes, Martelos Grandes ou Lanças Grandes.",
          "1 armadura média de até 25 PO."
        ],
        slots: [
          {
            id: "weapon",
            label: "Arma principal de uma mão",
            hint: "Lâminas Grandes, Martelos Grandes ou Lanças Grandes (sem Duas Mãos/Enorme).",
            kind: "catalog",
            filter: weaponInFamilies(["Lâminas Grandes", "Martelos Grandes", "Lanças Grandes"], { oneHanded: true })
          },
          KIT_ARMOR_MEDIUM_25
        ]
      },
      {
        id: "vanguarda_pesada",
        name: "Vanguarda Pesada",
        rulesText: [
          "1 arma principal das famílias Lâminas Menores, Machados Menores ou Martelos Menores.",
          "1 Armadura de couro.",
          "1 Joia menor infundida com 1 elemento à escolha."
        ],
        slots: [
          {
            id: "weapon",
            label: "Arma principal",
            hint: "Lâminas Menores, Machados Menores ou Martelos Menores.",
            kind: "catalog",
            filter: weaponInFamilies(["Lâminas Menores", "Machados Menores", "Martelos Menores"])
          },
          {
            id: "armor",
            label: "Armadura de couro",
            kind: "catalog",
            filter: namedItems(["Couro"])
          },
          {
            id: "jewel",
            label: "Joia menor infundida",
            kind: "custom",
            customName: "Joia menor infundida",
            customNotes: "Joia menor infundida com 1 elemento à escolha.",
            customWeight: "—",
            customChoiceLabel: "Elemento",
            customChoices: ELEMENT_CHOICES
          }
        ]
      }
    ]
  },

  Ocultista: {
    name: "Ocultista",
    tagline: "Molda as forças do mundo por conhecimento, pactos e rituais.",
    description: [
      "Pode ser um xamã que defende sua região e negocia com forças locais, um cultista que sacrifica inocentes ou um erudito profano que trata a magia como ciência proibida.",
      "Ser um Ocultista é usar conhecimento, pactos e rituais para alcançar objetivos que outros jamais poderiam tocar, aceitando que a verdade por trás do poder raramente é limpa ou benevolente."
    ],
    archetypeFeats: [
      { name: "Servo do Pacto", effect: "Escolha um tipo de criatura ligada ao Outro Lado e considere sua afinidade com esse tipo como 2 níveis acima do normal para fins de rituais de pactos." },
      { name: "Mestre Xamã", effect: "Escolha dois rituais de Usurpação Natural; para você, esses rituais contam como tendo +1 nível de afinidade." },
      { name: "Senhor das Correntes", effect: "Escolha um número de rituais de Usurpação Fragmento e Corrente igual à metade da sua afinidade com esse tipo de ritual (arredonde para baixo). Esses rituais contam como tendo +2 níveis de afinidade para você." }
    ],
    marks: { Livre: 4 },
    marksText: ["4 Marcos Livres"],
    kits: [
      {
        id: "equipamento_improvavel",
        name: "Equipamento Improvável",
        rulesText: [
          "Um ocultista recebe a mesma quantidade que seu Feito Inicial de Dinheiro para escolher seus itens iniciais."
        ],
        slots: [],
        special: "occultist-money",
        specialNote: "Use o valor das suas moedas iniciais (Feito de Dinheiro) para escolher itens no catálogo abaixo, como se fosse uma compra de equipamento inicial."
      }
    ]
  },

  "Mestre de Ofícios": {
    name: "Mestre de Ofícios",
    tagline: "Domina a arte de transformar matéria em sobrevivência.",
    description: [
      "Compreende quando uma lâmina está prestes a quebrar, qual substância pode impedir um ferimento de infeccionar e o que uma inscrição arcana tenta esconder.",
      "Pode ser ferreiro de guerra, apotecário, artesão viajante ou engenhoqueiro capaz de desmontar os mecanismos mais perigosos."
    ],
    archetypeFeats: [
      { name: "Apotecário", effect: "Uma vez por dia, ao fim de uma cena em ambiente apropriado, passe 2 horas para coletar materiais equivalentes a 5 PO, usados apenas para criar itens de suporte." },
      { name: "Ferreiro", effect: "Quando uma criatura usando uma armadura ou escudo que você criou ou reparou sofreria dano que a reduziria a 0 PV, ela permanece com 1 PV. O equipamento perde essa característica até ser melhorado novamente." },
      { name: "Artesão", effect: "Durante uma pausa de 10 minutos, você pode reparar dano leve em um equipamento de aventura ou combate sem pagar o custo de Reparo Simples." },
      { name: "Engenhoqueiro", effect: "Você recebe vantagem em testes para desarmar armadilhas mundanas, abrir mecanismos, desmontar armas de disparo ou sabotar objetos mecânicos." },
      { name: "Runista", effect: "Após examinar por 1 minuto uma runa, sigilo, item mágico, círculo ritual ou selo, realize um teste de Arcano com vantagem. Em caso de sucesso, você descobre a função geral do efeito, seu tipo de ativação e se ele é de uso único, recarregável ou permanente." }
    ],
    marks: { Geral: 4, Erudito: 2, Livre: 2 },
    marksText: ["4 Marcos Gerais", "2 Marcos Eruditos", "2 Marcos Livres"],
    kits: [
      {
        id: "guarda_recursos",
        name: "Guarda Recursos",
        rulesText: [
          "Uma arma da família Lâmina Menor, Machados Menor ou Martelos Menor.",
          "200 PO em recursos raros e componentes de criação."
        ],
        slots: [
          {
            id: "weapon",
            label: "Arma principal",
            hint: "Lâminas Menores, Machados Menores ou Martelos Menores.",
            kind: "catalog",
            filter: weaponInFamilies(["Lâminas Menores", "Machados Menores", "Martelos Menores"])
          },
          {
            id: "resources",
            label: "Recursos raros e componentes de criação",
            kind: "custom",
            customName: "Recursos raros e componentes de criação",
            customNotes: "Equivalente a 200 PO; usados apenas para criar itens de suporte.",
            customWeight: "—"
          }
        ]
      },
      {
        id: "preparado_para_o_servico",
        name: "Preparado para o Serviço",
        rulesText: [
          "Uma arma da família Lâmina Menor, Machados Menor ou Martelos Menor.",
          "Dois itens de suporte de sua escolha."
        ],
        slots: [
          {
            id: "weapon",
            label: "Arma principal",
            hint: "Lâminas Menores, Machados Menores ou Martelos Menores.",
            kind: "catalog",
            filter: weaponInFamilies(["Lâminas Menores", "Machados Menores", "Martelos Menores"])
          },
          {
            id: "support1",
            label: "Item de suporte 1",
            hint: "Itens de Suporte, Cura, Remédio ou Medicina.",
            kind: "catalog",
            filter: isSupportItem
          },
          {
            id: "support2",
            label: "Item de suporte 2",
            hint: "Itens de Suporte, Cura, Remédio ou Medicina.",
            kind: "catalog",
            filter: isSupportItem
          }
        ]
      },
      {
        id: "bem_equipado",
        name: "Bem Equipado",
        rulesText: [
          "Uma arma de qualquer família, com até duas melhorias.",
          "Qualquer armadura Média ou leve."
        ],
        slots: [
          {
            id: "weapon",
            label: "Arma de qualquer família",
            hint: "Aceita até duas melhorias — combine os detalhes com o Mestre.",
            kind: "catalog",
            filter: isStandardWeapon,
            note: "Aceita até duas melhorias (a combinar com o Mestre)."
          },
          KIT_ARMOR_LIGHT_OR_MEDIUM_NO_LIMIT
        ]
      }
    ]
  }
};

export function getArchetypeDetail(name: string): ArchetypeDetail {
  return ARCHETYPE_DATA[name] || ARCHETYPE_DATA[Object.keys(ARCHETYPE_DATA)[0]];
}

export function findCatalogItemById(id: string): CatalogItem | undefined {
  return ITEM_CATALOG.find((item) => item.id === id);
}
