export interface WeaponAbilityOption {
  name: string;
  effect: string;
}

export interface WeaponConfiguration {
  familyAbility: string;
  abilities: WeaponAbilityOption[];
}

export const WEAPON_TRAIT_EFFECTS: Record<string, string> = {
  Leve: "Ignora a primeira penalidade por ataques múltiplos. Com 3 ou mais ataques, a penalidade começa no terceiro. Também permite usar DES como atributo base.",
  Fina: "+5 no Acerto contra cobertura parcial, ao atingir frestas ou ao atacar no turno em que sacou a arma. Em Sucesso Ótimo, causa +1 de dano. Permite usar DES como atributo base.",
  "Duas Mãos": "Exige as duas mãos livres para atacar. Não pode ser usada junto com escudo, foco secundário, outra arma ou item ativo.",
  Alcance: "Pode atacar a até 3 m. Sofre -5 no Acerto contra alvos adjacentes, salvo exceção da arma. Inimigos que entram no alcance sofrem -5 no primeiro ataque corpo a corpo contra você no turno.",
  Arremesso: "Pode ser usada em combate corpo a corpo ou arremessada no alcance indicado. O ataque arremessado causa o dano normal da arma e soma BD; depois, a arma cai perto do alvo.",
  Oculta: "+10 em testes para esconder, contrabandear ou sacar discretamente. Pode permitir um ataque surpresa se os inimigos não considerarem você uma ameaça imediata. Normalmente não combina com Enorme ou Alcance.",
  Munição: "Cada ataque consome uma unidade de munição apropriada, salvo regra específica. Sem munição, a função principal da arma não pode ser usada.",
  Recarregar: "Depois de disparar, a arma precisa ser recarregada antes de outro disparo. A recarga normalmente consome uma Ação Rápida.",
  Automática: "Pode disparar tiro simples ou rajada. Rajada consome 3 munições, dá +5 no Acerto a curto alcance e +2 de dano; o próximo ataque sofre -5 no Acerto.",
  Dispersão: "Até 3 m, recebe +5 no Acerto e reduz em 5 o bônus defensivo de meia cobertura. Além do alcance curto, sofre -10 adicional no Acerto. Normalmente não combina com Precisa.",
  Precisa: "Se não se mover e fizer apenas um ataque, recebe +5 no Acerto; ao usar Mirar, o bônus total sobe para +10. Ataques múltiplos removem esse benefício até o próximo turno.",
  Instável: "Um resultado 95–100 também causa um problema na arma, como emperrar ou exigir ajuste. Em troca, recebe +1 passo de dano ou +5 no Acerto, conforme a arma.",
  Enorme: "Exige FOR 65 para uso sem penalidade. Abaixo disso, sofre -15 no Acerto e não recebe os benefícios do traço. Com FOR 80+, recebe +1 passo de dano. Piora em um passo a penalidade de ataques múltiplos e exige Ação Padrão para sacar.",
  Longa: "Em ataques múltiplos contra alvos diferentes, sem se mover, ignora a penalidade normal. Espaços adjacentes ocupados podem limitar os ataques; cada nível de Limitado impõe -15% no Acerto e também -2 de dano a armas com Alcance.",
  Montada: "Montado, permite usar uma arma com Duas Mãos usando apenas uma mão, mantendo os demais requisitos. A pé, sofre -5 no Acerto em espaços fechados ou combate travado.",
  Gancho: "+10 em testes para derrubar, puxar, prender escudo, abrir guarda ou deslocar um item quando a situação permitir. Em Sucesso Ótimo, pode mover o alvo 1,5 m ou impor -5 na Defesa até o fim da rodada.",
  Aparar: "Concede +1 de Defesa Passiva enquanto empunhada. Uma vez por rodada, pode usar uma Reação para receber +2 de Defesa Extra contra um ataque corpo a corpo.",
  Ágil: "Permite usar DES como atributo base dos ataques e representa manejo rápido. Se também for Leve, aplica as regras de Leve para ataques múltiplos.",
  Versátil: "Pode ser usada com uma ou duas mãos. Com duas mãos, recebe +2 de dano fixo; mudar a empunhadura exige uma mão livre.",
  Pesada: "Com FOR 75+, recebe +2 de dano fixo em ataques corpo a corpo. Sofre -5 no Acerto se você se mover mais de 3 m antes de atacar e piora em um passo a penalidade de ataques múltiplos.",
  "2 Mãos": "Exige duas mãos livres para atacar e impede o uso simultâneo de escudo, foco secundário ou outra arma.",
  Arremessável: "Pode ser lançada à distância usando seu alcance indicado. O dano do ataque arremessado soma o Bônus de Dano (BD).",
  "Alcance (3m)": "Pode atacar inimigos a até 3 m; contra alvos adjacentes, aplique a penalidade de Alcance salvo regra específica.",
  Brutal: "Com FOR 75+, recebe +2 de dano fixo e ignora 1 ponto de RD. Em Sucesso Ótimo, causa +1 de dano adicional. Normalmente não combina com Leve.",
  Contundente: "Feita para causar impacto; contra objetos e portas, causa +2 de dano fixo.",
  "Quebra-Escudos": "Especializada em danificar ou superar escudos. Aplique o bônus específico descrito na ficha da arma.",
  Ocultável: "+10 em testes para esconder a arma, sacá-la discretamente ou passar por uma revista superficial.",
  Duelista: "Favorece combate individual e precisão. Aplique o bônus específico descrito na ficha da arma.",
  "Recarga (1 Ação)": "Recarregar consome uma ação, conforme indicado pela arma, antes que ela possa disparar novamente.",
  "Perfura RD": "Reduz a RD do alvo pelo valor indicado na ficha da arma, até o mínimo de 0."
};

const ability = (name: string, effect: string): WeaponAbilityOption => ({ name, effect });

export const WEAPON_CONFIGURATIONS: Record<string, WeaponConfiguration> = {
  it_adaga: {
    familyAbility: "Estocada Certa — uma vez por combate, após errar um ataque com Lâmina Menor, repita o teste.",
    abilities: [
      ability("Oculta", "+10 para esconder, sacar sem ser notado ou passar por uma revista leve."),
      ability("Fresta de Aço", "Em Sucesso Ótimo, cause +1 de dano fixo.")
    ]
  },
  it_espada_curta: {
    familyAbility: "Estocada Certa — uma vez por combate, após errar um ataque com Lâmina Menor, repita o teste.",
    abilities: [
      ability("Ponta Precisa", "Uma vez por turno, após um acerto normal, role novamente com desvantagem; em sucesso, trate como Sucesso Ótimo."),
      ability("Estocada Seguida", "Após acertar, receba +5 no próximo ataque com esta arma contra o mesmo alvo até o fim do turno.")
    ]
  },
  it_espada_longa: {
    familyAbility: "Corte Profundo — em Sucesso Ótimo, aplique Sangrando 1; em acerto crítico, aplique Sangrando 2.",
    abilities: [
      ability("Empunhadura Longa", "Quando usada com duas mãos, recebe +2 de dano."),
      ability("Guarda Central", "Com duas mãos, gaste uma Ação Rápida para receber +5 em Defesa até o início do próximo turno.")
    ]
  },
  it_montante: {
    familyAbility: "Açougueiro — em acerto crítico contra criatura Média ou menor, ela testa Esquiva ou Vigor com desvantagem; em falha, recebe Aleijado à sua escolha.",
    abilities: [
      ability("Varredura", "Se derrubar um alvo a 0 HP, aplique metade do dano em outro inimigo adjacente."),
      ability("Embalo Brutal", "Se moveu ao menos 3 m antes do ataque, cause +1d4 de dano.")
    ]
  },
  it_machado_mao: {
    familyAbility: "Corte de Voo — ao arremessar um Machado Menor, receba +5 no Acerto nesse ataque.",
    abilities: [
      ability("Talho Curto", "+5 no Acerto contra um alvo que você já feriu nesta rodada."),
      ability("Corte no Pulso", "Em acerto, o alvo sofre -5 no próximo ataque.")
    ]
  },
  it_machado_guerra: {
    familyAbility: "Mordida — ao causar dano que atravesse RD com um Machado Grande, aplique +1d4 de dano.",
    abilities: [
      ability("Fenda", "Em acerto normal, ignore 1 ponto de RD, até o mínimo de 0."),
      ability("Talho de Guarda", "Em acerto, o alvo sofre -5 na Defesa até o fim da rodada.")
    ]
  },
  it_machado_grande: {
    familyAbility: "Fenda Brutal — quando esta família atravessa RD, aplique +1d6 de dano.",
    abilities: [
      ability("Abate Pesado", "Se errar, o alvo recebe -5 de Defesa contra seu próximo ataque até você acertar."),
      ability("Partir Armadura", "Ignore 2 pontos de RD.")
    ]
  },
  it_maca: {
    familyAbility: "Quebra-Guarda — em Sucesso Ótimo, além de ignorar RD, o alvo sofre -5 na Defesa até o início do próximo turno.",
    abilities: [
      ability("Esmagar", "+1 de dano fixo contra armaduras com RD."),
      ability("Abalar Braço", "Em acerto, o alvo sofre -5 no próximo ataque com arma.")
    ]
  },
  it_martelo_guerra: {
    familyAbility: "Rachadura — em Sucesso Ótimo com um Martelo Grande, aplique Fraturado 1.",
    abilities: [
      ability("Empunhadura de Guerra", "Se usado com duas mãos, recebe +2 de dano."),
      ability("Braço Morto", "Em acerto, o alvo sofre -5 no próximo ataque.")
    ]
  },
  it_lanca: {
    familyAbility: "Mão Rápida — receba +5 no Acerto com ataques de arremesso feitos com Lanças Menores.",
    abilities: [
      ability("Investida Curta", "+5 no Acerto contra um alvo que correu pelo menos 6 m em linha reta."),
      ability("Retirar e Recuar", "Após acertar em corpo a corpo, mova 1,5 m sem provocar Ataque de Oportunidade.")
    ]
  },
  it_alabarda: {
    familyAbility: "Alcance de Linha — inimigos que entram em adjacência sofrem -10 no primeiro ataque corpo a corpo contra você até o fim do turno.",
    abilities: [
      ability("Gancho de Queda", "Em Sucesso Ótimo, tente derrubar o alvo sem ação extra."),
      ability("Abrir Guarda", "Em acerto, o alvo sofre -5 na Defesa até o fim da rodada.")
    ]
  },
  it_rapieira: {
    familyAbility: "Estocada Certa — uma vez por combate, após errar um ataque com Lâmina Menor, repita o teste.",
    abilities: [
      ability("Passo de Duelo", "Após atacar, mova 1,5 m sem provocar Ataque de Oportunidade."),
      ability("Finta de Ponta", "Em acerto, o alvo sofre -5 na Defesa contra seu próximo ataque até o fim da rodada.")
    ]
  },
  it_arco_curto: {
    familyAbility: "Tensão — se não se mover no turno, receba +5 no Acerto com o disparo do arco.",
    abilities: [
      ability("Caçador em Movimento", "Se moveu até metade do deslocamento, receba +10 no primeiro disparo do turno."),
      ability("Tiro de Sequência", "Para cada disparo além do primeiro no turno, adicione +2 de dano.")
    ]
  },
  it_arco_longo: {
    familyAbility: "Tensão — se não se mover no turno, receba +5 no Acerto com o disparo do arco.",
    abilities: [
      ability("Tiro Longo", "Ignore a primeira penalidade de distância."),
      ability("Flecha Tensa", "Se não se moveu no turno, cause +2 de dano fixo.")
    ]
  },
  it_besta_leve: {
    familyAbility: "Disparo Estável — ignore penalidades leves de ambiente, vento, apoio precário ou postura desconfortável ao disparar.",
    abilities: [
      ability("Perfuração", "Em acerto, reduza em 1 a RD aplicada, até o mínimo de 0."),
      ability("Apoio Firme", "Se não se moveu no turno, receba +5 no Acerto.")
    ]
  },
  it_besta_pesada: {
    familyAbility: "Disparo Estável — ignore penalidades leves de ambiente, vento, apoio precário ou postura desconfortável ao disparar.",
    abilities: [
      ability("Cravar", "Em Sucesso Ótimo, além de ignorar RD, cause 1d4 de dano."),
      ability("Rajada de Virotes", "A curta distância, após Mirar, receba +5 no Acerto.")
    ]
  }
};

export const GENERAL_WEAPON_ABILITY_OPTIONS = Array.from(
  new Map(
    Object.values(WEAPON_CONFIGURATIONS)
      .flatMap((configuration) => configuration.abilities)
      .map((option) => [option.name, option])
  ).values()
);
