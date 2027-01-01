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


const A = (name: string, effect: string): WeaponAbilityOption => ({ name, effect });
const FAMILY: Record<string,string> = {
"Armas de Punho":"Aperto Mortal — +5 no Acerto com Armas de Punho contra alvo agarrado, caído ou adjacente a parede, coluna, mobília pesada ou obstáculo grande.",
"Lâminas Menores":"Estocada Certa — uma vez por combate, após errar um ataque com Lâmina Menor, repita o teste de ataque.",
"Lâminas Grandes":"Corte Profundo — ao obter Sucesso Ótimo, aplique Sangrando 1; em crítico, Sangrando 2.",
"Lâminas Colossais":"Açougueiro — em crítico contra criatura Média ou menor, ela testa Esquiva ou Vigor à sua escolha com desvantagem; em falha, recebe Aleijado à sua escolha.",
"Lanças Menores":"Mão Rápida — +5 no Acerto com ataques de arremesso feitos com Lanças Menores.",
"Lanças Grandes":"Alcance de Linha — inimigos que entram em adjacência durante o turno deles sofrem -10 no primeiro ataque corpo a corpo contra você até o fim do turno.",
"Lanças Enormes":"Carga Montada — montado, após mover pelo menos 6 m em linha reta, recebe +5 no Acerto e +2 de dano.",
"Machados Menores":"Corte de Voo — ao arremessar um Machado Menor, recebe +5 no Acerto nesse ataque.",
"Machados Grandes":"Mordida — ao causar dano que atravesse RD, aplique +1d4 de dano.",
"Machados Colossais":"Fenda Brutal — quando uma arma desta família atravessa RD, aplique +1d6 de dano.",
"Martelos Menores":"Quebra-Guarda — em Sucesso Ótimo, além de ignorar RD, o alvo sofre -5 na Defesa Total até o início do próximo turno.",
"Martelos Grandes":"Rachadura — ao obter Sucesso Ótimo com Martelo Grande, aplique Fraturado 1.",
"Martelos Colossais":"Impacto de Cerco — antes do ataque, declare -20 no Acerto; se acertar, cause +1 passo de dano.",
"Arcos":"Tensão — se não se mover no turno, recebe +5 no Acerto com o disparo do arco.",
"Bestas":"Disparo Estável — ignore penalidades leves por ambiente turbulento, vento ruim, apoio precário ou postura desconfortável ao disparar uma besta.",
"Fogo Longo":"Mira Fria — se não se moveu e fez apenas 1 ataque, recebe +5 no Acerto; se também usar Ação Rápida para Mirar, o bônus sobe para +10.",
"Fogo Curto":"Saque Rápido — uma vez por rodada, sacar uma arma de Fogo Curto pode ser parte do ataque, sem gastar Ação Rápida."
};
type WeaponRecord = { family: string; abilities: [WeaponAbilityOption, WeaponAbilityOption] };
const W: Record<string, WeaponRecord> = {
"manoplas":{family:"Armas de Punho",abilities:[A("Briga Fechada","+5 no Acerto enquanto estiver agarrando ou agarrado."),A("Sequência Curta","Se acertar o primeiro golpe do turno, o segundo causa +1 de dano fixo.")]},
"katar":{family:"Armas de Punho",abilities:[A("Fresta de Punho","Em Sucesso Ótimo, cause +1d4 de dano."),A("Punção Baixa","+5 no Acerto contra alvo flanqueado.")]},
"soco ingles":{family:"Armas de Punho",abilities:[A("Nocaute Curto","Em acerto, o alvo sofre -5 no próximo ataque corpo a corpo."),A("Quebra-Dentes","+1d4 de dano contra alvo surpreendido, agarrado ou caído.")]},
"luva laminada":{family:"Armas de Punho",abilities:[A("Mão Oculta","+10 para esconder sob roupa larga ou traje de viagem."),A("Corte de Pulso","Em acerto, o alvo não pode fazer Ataque de Oportunidade até o próximo turno.")]},
"adaga":{family:"Lâminas Menores",abilities:[A("Oculta","+10 para esconder, sacar sem ser notado ou passar em revista leve."),A("Fresta de Aço","Em Sucesso Ótimo, cause +1 de dano fixo.")]},
"faca de combate":{family:"Lâminas Menores",abilities:[A("Briga Suja","+5 no Acerto contra alvo flanqueado."),A("Corte de Abertura","Em acerto contra alvo flanqueado, o alvo sofre -5 até o início do seu próximo turno.")]},
"espada curta":{family:"Lâminas Menores",abilities:[A("Ponta Precisa","Uma vez por turno, após um acerto normal, role novamente com desvantagem; em sucesso, trate como Sucesso Ótimo."),A("Estocada Seguida","Se acertar com a Espada Curta, receba +5 no próximo ataque com ela contra o mesmo alvo até o fim do turno.")]},
"rapieira":{family:"Lâminas Menores",abilities:[A("Passo de Duelo","Após atacar, mova 1,5 m sem provocar Ataque de Oportunidade."),A("Finta de Ponta","Em acerto, o alvo sofre -5 na Defesa contra seu próximo ataque até o fim da rodada.")]},
"espada longa":{family:"Lâminas Grandes",abilities:[A("Empunhadura Longa","Se usada com 2 mãos, recebe +2 de dano."),A("Guarda Central","Se usada com 2 mãos, gaste sua ação rápida e receba +5 em Defesa até o início do seu próximo turno.")]},
"katana":{family:"Lâminas Grandes",abilities:[A("Corte Limpo","Se você não se moveu no turno, recebe +5 no Acerto."),A("Iaijutsu Frio","Se a katana foi sacada neste turno, receba +5 no Acerto e +1d4 de dano.")]},
"sabre":{family:"Lâminas Grandes",abilities:[A("Corte Curvo","+5 no Acerto se você se moveu ao menos 3 m em linha antes do ataque."),A("Saída Lateral","Após acertar, mova 1,5 m sem provocar Ataque de Oportunidade.")]},
"cimitarra longa":{family:"Lâminas Grandes",abilities:[A("Dupla Curva","Ao lutar com duas lâminas curvas, reduza em 1 passo a penalidade de ataques múltiplos."),A("Talho Violento","Em acerto que ignore RD, cause +1 de dano fixo.")]},
"espada bastarda":{family:"Lâminas Grandes",abilities:[A("Pressão Nobre","Se usada com 2 mãos, o alvo sofre -5 no próximo ataque corpo a corpo até o fim do turno dele."),A("Peso de Guerra","Se usada com 2 mãos, em acerto que ignore RD cause +1d4 de dano.")]},
"montante colossal":{family:"Lâminas Colossais",abilities:[A("Varredura","Se derrubar um alvo a 0 HP, aplique metade do dano em outro inimigo adjacente."),A("Embalo Brutal","Se moveu ao menos 3 m antes do ataque, cause +1d4 de dano fixo.")]},
"espada colossal":{family:"Lâminas Colossais",abilities:[A("Peso Mortal","Em acerto, o alvo sofre -10 no próximo ataque corpo a corpo até o fim do turno dele."),A("Guarda Esmagada","Em acerto, o alvo sofre -5 na Defesa Total até o início do seu próximo turno.")]},
"zweihander":{family:"Lâminas Colossais",abilities:[A("Quebra-Guarda","+10 no Acerto contra alvos usando escudo."),A("Fio Impiedoso","Ignore 2 de RD.")]},
"espadão de cerco":{family:"Lâminas Colossais",abilities:[A("Ruptura","Contra portas, escudos e objetos, cause +2 de dano fixo."),A("Impacto de Muralha","Em acerto, empurre o alvo 1,5 m.")]},
"lança curta":{family:"Lanças Menores",abilities:[A("Investida Curta","+5 no Acerto contra alvo que correu 6 m em linha reta."),A("Retirar e Recuar","Após acertar em corpo a corpo, mova 1,5 m sem provocar Ataque de Oportunidade.")]},
"azagaia":{family:"Lanças Menores",abilities:[A("Voo Longo","Ignore a primeira penalidade de distância da arma."),A("Caça Persistente","+1 de dano contra feras ou alvo grande.")]},
"javelin":{family:"Lanças Menores",abilities:[A("Passagem de Escudo","Ignore meia cobertura em arremessos."),A("Linha Limpa","+5 no Acerto se você se moveu antes do arremesso.")]},
"tridente curto":{family:"Lanças Menores",abilities:[A("Prender","Em Sucesso Ótimo, o alvo perde 3 m de Movimento por 2 turnos."),A("Rasgar e Segurar","Em acerto, o alvo sofre -5 de Defesa e Esquiva até o início do seu próximo turno.")]},
"lança longa":{family:"Lanças Grandes",abilities:[A("Aparar Investida","+10 no Acerto contra alvo que correu 6 m em linha reta antes de atacar você na rodada atual."),A("Ponta de Guarda","Receba +5 no Ataque de Oportunidade feito com ela.")]},
"pique":{family:"Lanças Grandes",abilities:[A("Parede de Pontas","Se não se mover, recebe +5 de Defesa Total contra corpo a corpo."),A("Fincar Solo","O primeiro inimigo que entrar no seu alcance perde 3 m de Movimento.")]},
"alabarda":{family:"Lanças Grandes",abilities:[A("Gancho de Queda","Em Sucesso Ótimo, tente derrubar sem ação extra."),A("Abrir Guarda","Em acerto, o alvo sofre -5 na Defesa Total até o fim da rodada.")]},
"glaive":{family:"Lanças Grandes",abilities:[A("Corte de Alcance","Ataque dois inimigos adjacentes entre si com desvantagem."),A("Redemoinho","Seu ataque de oportunidade pode acertar um inimigo adicional adjacente ao alvo original, caso a defesa do novo alvo seja igual ou inferior à do primeiro.")]},
"tridente de guerra":{family:"Lanças Grandes",abilities:[A("Prender Firme","Em Sucesso Ótimo, o alvo perde 3 m de Movimento por 3 turnos."),A("Travar Guarda","Em acerto, o alvo sofre -1d4 na Defesa Total até o início de seu próximo turno.")]},
"lança de cavalaria":{family:"Lanças Enormes",abilities:[A("Perfuração de Investida","Se montado, ignore 2 de RD."),A("Ímpeto Contínuo","Após acertar estando montado, mova mais 3 m.")]},
"lança de investida":{family:"Lanças Enormes",abilities:[A("Passagem Fatal","Se acertar em carga, o alvo sofre -5 na Defesa Total até o fim da rodada."),A("Cravar e Arrastar","Em acerto montado, empurre o alvo 1,5 m para cada 6 m percorridos em linha reta antes do acerto.")]},
"lança de torneio":{family:"Lanças Enormes",abilities:[A("Derrubar da Sela","Em Sucesso Ótimo contra alvo montado, tente desmontá-lo sem ação extra."),A("Justa Limpa","+10 no Acerto contra alvo montado.")]},
"machadinha":{family:"Machados Menores",abilities:[A("Arremesso Cruel","Se arremessar e acertar, cause +1 de dano fixo."),A("Eixo Certeiro","Ignore meia cobertura em arremessos.")]},
"machado de mão":{family:"Machados Menores",abilities:[A("Talho Curto","+5 no Acerto contra quem você já feriu na rodada."),A("Corte no Pulso","Em acerto, o alvo sofre -5 no próximo ataque.")]},
"machado de caça":{family:"Machados Menores",abilities:[A("Abate Rápido","+1 de dano contra criaturas pequenas, feras ou alvo caído."),A("Sangue na Trilha","+5 no Acerto contra alvo com metade da Vida ou menos.")]},
"machado de guerra":{family:"Machados Grandes",abilities:[A("Fenda","Em acerto normal, ignore 1 de RD, mínimo 0."),A("Talho de Guarda","Em acerto, o alvo sofre -5 na Defesa até o fim da rodada.")]},
"machado barbado":{family:"Machados Grandes",abilities:[A("Puxar Escudo","Em acerto, o alvo sofre -5 na Defesa Total até o fim da rodada."),A("Gancho de Guarda","+10 no Acerto contra alvo usando escudo.")]},
"machado de batalha":{family:"Machados Grandes",abilities:[A("Racha Elmo","Em Sucesso Ótimo, cause +1 de dano fixo."),A("Braço Comprido","+5 no Acerto se atacou após mover ao menos 3 m em linha.")]},
"machado colossal":{family:"Machados Colossais",abilities:[A("Abate Pesado","Se errar, o alvo recebe -5 de Defesa contra seu próximo ataque até você acertar; esse bônus sempre soma os erros anteriores."),A("Partir Armadura","Ignore 2 de RD.")]},
"machado de cerco":{family:"Machados Colossais",abilities:[A("Quebra-Pedra","Contra objeto, cobertura ou escudo, cause +3 de dano fixo."),A("Abrir Brecha","Em acerto, um aliado recebe +5 no Acerto contra o mesmo alvo até o início de seu próximo turno.")]},
"machado do carrasco":{family:"Machados Colossais",abilities:[A("Execução","Contra alvo caído, preso ou inconsciente, receba +10 no Acerto."),A("Ceifar Tendão","Em Sucesso Ótimo, o alvo perde 3 m de Movimento por 2 turnos.")]},
"clava":{family:"Martelos Menores",abilities:[A("Pancada Torta","Em acerto, o alvo sofre -5 no próximo ataque corpo a corpo."),A("Bruto de Rua","+5 no Acerto contra alvo caído ou agarrado.")]},
"maça":{family:"Martelos Menores",abilities:[A("Esmagar","+1 de dano fixo contra armaduras com RD."),A("Abalar Braço","Em acerto, o alvo sofre -5 no próximo ataque com arma.")]},
"martelo leve":{family:"Martelos Menores",abilities:[A("Golpe Seco","Em acerto, +1 de dano fixo contra escudo ou armadura."),A("Quebra-Dedos","Em Sucesso Ótimo, o alvo derruba um item leve na mão.")]},
"martelo de guerra":{family:"Martelos Grandes",abilities:[A("Empunhadura de Guerra","Se usado com 2 mãos, recebe +2 de dano."),A("Braço Morto","Em acerto, o alvo sofre -5 no próximo ataque.")]},
"maça pesada":{family:"Martelos Grandes",abilities:[A("Amassar","+1 de dano fixo contra alvos de armadura média ou pesada."),A("Esmagar Guarda","Em acerto, o alvo sofre -5 na Defesa Total até o início de sua próxima rodada.")]},
"porrete pesado":{family:"Martelos Grandes",abilities:[A("Atordoar Forte","Uma vez por combate, em acerto que cause dano, o alvo sofre -15 no próximo ataque."),A("Pancada Surda","Em Sucesso Ótimo, o alvo perde a reação até o início do próximo turno.")]},
"malho militar":{family:"Martelos Grandes",abilities:[A("Pancada de Linha","Se o alvo estiver usando escudo, receba +10 no Acerto."),A("Impacto no Peito","Em acerto, empurre o alvo 1,5 m.")]},
"martelo colossal":{family:"Martelos Colossais",abilities:[A("Onda de Choque","Se derrubar um alvo a 0 HP, inimigos adjacentes sofrem -5 na Defesa Total até o início do próximo turno."),A("Abalo Brutal","Em acerto, o alvo sofre -10 no próximo ataque.")]},
"malho de guerra":{family:"Martelos Colossais",abilities:[A("Quebra-Ossos","Em acerto, o alvo sofre -3 m de Movimento por 1 turno."),A("Quebra de Linha","Em acerto, o alvo perde a reação até o próximo turno.")]},
"quebra-portes":{family:"Martelos Colossais",abilities:[A("Cerco Vivo","Contra porta, muralha frágil, barricada ou escudo, cause +3 de dano fixo."),A("Colapso de Guarda","Contra alvo com escudo ou armadura pesada, em acerto ele sofre -5 na Defesa até o fim da cena.")]},
"arco curto":{family:"Arcos",abilities:[A("Caçador em Movimento","Se você se moveu até metade do deslocamento neste turno, recebe +10 no Acerto no primeiro disparo com o arco curto."),A("Tiro de Sequência","Para cada disparo além do primeiro que fizer durante seu turno, adicione +2 de dano.")]},
"arco longo":{family:"Arcos",abilities:[A("Tiro Longo","Ignore a primeira penalidade de distância."),A("Flecha Tensa","Se não se moveu, cause +2 de dano fixo.")]},
"arco composto":{family:"Arcos",abilities:[A("Potência","+2 de dano fixo no disparo na primeira faixa de alcance."),A("Perfuração Tensa","Se não se moveu, ignore 2 de RD.")]},
"besta de mão":{family:"Bestas",abilities:[A("Oculta","+10 para esconder sob capa ou roupa e sacar discretamente."),A("Disparo de Manga","+5 no Acerto se sacada no turno.")]},
"besta leve":{family:"Bestas",abilities:[A("Perfuração","Em acerto, a RD aplicada é reduzida em 1, mínimo 0."),A("Apoio Firme","Se não se moveu, receba +5 no Acerto.")]},
"besta pesada":{family:"Bestas",abilities:[A("Cravar","Em Sucesso Ótimo, além de ignorar RD, cause 1d4 de dano."),A("Rajada de Virotes","A curta distância, após mirar, receba +5 no Acerto.")]},
"besta de repetição":{family:"Bestas",abilities:[A("Tambor de Virotes","O primeiro disparo após recarregar recebe +5 no Acerto."),A("Saturação","Se acertar dois disparos no mesmo alvo na rodada, ele perde 3 m de Movimento até o fim do próximo turno.")]},
"rifle de caça":{family:"Fogo Longo",abilities:[A("Abate Limpo","+2 de dano contra alvo sem cobertura."),A("Mira de Caçador","+5 no Acerto contra fera, alvo isolado ou alvo que ainda não percebeu você.")]},
"rifle longo":{family:"Fogo Longo",abilities:[A("Linha de Horizonte","Ignore a primeira penalidade de distância."),A("Posto de Tiro","Se não se moveu, receba +5 adicional no Acerto.")]},
"mosquete raiado":{family:"Fogo Longo",abilities:[A("Impacto Profundo","Ignore 1 de RD."),A("Tiro de Parada","Em acerto, o alvo perde 3 m de Movimento.")]},
"carabina de precisão":{family:"Fogo Longo",abilities:[A("Gatilho Fino","Se você mirou neste turno, recebe +5 adicional no Acerto."),A("Mirar Fresta","Ignore meia cobertura.")]},
"pistola":{family:"Fogo Curto",abilities:[A("Tiro Seco","+5 no Acerto a até 6 m."),A("Tiro de Reação","+1d4 de dano contra alvo a até 6 m.")]},
"revólver":{family:"Fogo Curto",abilities:[A("Câmara Giratória","Uma vez por cena, faça um segundo disparo sem sofrer a primeira penalidade de ataques múltiplos."),A("Pressão de Tambor","Em acerto, o alvo sofre -5 no próximo ataque.")]},
"pistola pesada":{family:"Fogo Curto",abilities:[A("Recuo Cruel","Em acerto, +2 de dano fixo."),A("Impacto Seco","Em acerto, o alvo sofre -5 no próximo ataque à distância.")]},
"escopeta":{family:"Fogo Curto",abilities:[A("Carga Fechada","A até 3 m, cause +2 de dano fixo."),A("Varrer Corredor","Ignore meia cobertura contra até dois alvos muito próximos entre si, com desvantagem.")]},
"bacamarte":{family:"Fogo Curto",abilities:[A("Nuvem de Ferro","Em erro crítico, a arma emperra; em troca, recebe +1 passo de dano."),A("Estouro Selvagem","A até 3 m, ignore 2 de RD.")]},
"metralhadora leve":{family:"Fogo Curto",abilities:[A("Supressão","Se acertar uma rajada, o alvo perde 3 m de Movimento."),A("Cabeça Baixa","Alvos atingidos por sua rajada sofrem -5 no primeiro ataque até o fim do próximo turno.")]},
"escopeta serrada":{family:"Fogo Curto",abilities:[A("Explosão de Bolso","+10 no Acerto a até 1,5 m."),A("Mão Oculta","+10 para esconder sob capa ou sobretudo.")]}
};
export const WEAPON_CONFIGURATIONS: Record<string, WeaponConfiguration> = {};
const normalizeWeaponName = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\([^)]*\)/g,"").replace(/[^a-z0-9]+/g," ").trim();
// Índice normalizado (sem acentos) para que "Rifle de Caça", "Revólver" etc. também sejam encontrados.
const W_NORMALIZED: typeof W = {};
for (const [name, record] of Object.entries(W)) W_NORMALIZED[normalizeWeaponName(name) as keyof typeof W] = record;
export function getWeaponConfiguration(id?: string, name?: string): WeaponConfiguration | undefined {
  if (id && WEAPON_CONFIGURATIONS[id]) return WEAPON_CONFIGURATIONS[id];
  const idName = id?.replace(/^manual_weapon_/, "").replace(/^it_/, "").replace(/_/g, " ");
  const candidates = [name, idName].filter((value): value is string => Boolean(value?.trim()));
  const record = candidates.map((candidate) => W_NORMALIZED[normalizeWeaponName(candidate) as keyof typeof W]).find(Boolean);
  return record ? { familyAbility: FAMILY[record.family], abilities: record.abilities } : undefined;
}
for (const [name, record] of Object.entries(W)) {
  WEAPON_CONFIGURATIONS["name:" + name] = { familyAbility: FAMILY[record.family], abilities: record.abilities };
}
export const GENERAL_WEAPON_ABILITY_OPTIONS = Object.values(W).flatMap((record) => record.abilities);

/** Base mínima de Acerto por família de arma (regra "Acerto mínimo"). */
export const WEAPON_FAMILY_ATTACK_BASE: Record<string, number> = {
  "Arcos": 5,
  "Bestas": 10,
  "Fogo Longo": 15,
  "Fogo Curto": 15
};
export const WEAPON_MELEE_ATTACK_BASE = 20;

/** Família da arma a partir do nome/id (ex.: "Arcos", "Bestas", "Fogo Curto"). */
export function getWeaponFamily(id?: string, name?: string): string | undefined {
  const idName = id?.replace(/^manual_weapon_/, "").replace(/^it_/, "").replace(/_/g, " ");
  const candidates = [name, idName].filter((value): value is string => Boolean(value?.trim()));
  return candidates.map((candidate) => W_NORMALIZED[normalizeWeaponName(candidate) as keyof typeof W]).find(Boolean)?.family;
}

/**
 * Base de Ataque da arma:
 * - corpo a corpo (demais famílias e armas de punho/arremesso): 20
 * - Arcos: 5
 * - Bestas: 10
 * - armas de fogo (Fogo Longo/Fogo Curto): 15
 */
export function getWeaponAttackBase(id?: string, name?: string): number {
  const family = getWeaponFamily(id, name);
  if (family) return WEAPON_FAMILY_ATTACK_BASE[family] ?? WEAPON_MELEE_ATTACK_BASE;
  const text = normalizeWeaponName(`${name || ""} ${id ? String(id).replace(/^manual_weapon_/, "").replace(/_/g, " ") : ""}`);
  if (/\barco(s)?\b/.test(text)) return 5;
  if (/\bbesta(s)?\b/.test(text)) return 10;
  if (/\b(rifle|mosquete|carabina|pistola|revolver|escopeta|bacamarte|metralhadora|fogo)\b/.test(text)) return 15;
  return WEAPON_MELEE_ATTACK_BASE;
}
