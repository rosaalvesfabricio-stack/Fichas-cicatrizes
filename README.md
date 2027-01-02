# Cicatrizes — Extensão Oficial para Owlbear Rodeo 2

Extensão completa da **Ficha do Mercenário** para o sistema de RPG **Cicatrizes (v0.9)** no Owlbear Rodeo 2.

## Versão 0.23.22 - Fichas legadas (v0.9) migradas e tela inicial protegida

- **Fichas antigas salvas em formato legado (v0.9) não travam mais a extensão:** feitos, cicatrizes, montaria e notas gravados como texto passam a ser convertidos automaticamente para o formato atual ao carregar a ficha, preservando todo o conteúdo (feitos com nome, categoria, pré-requisito e efeito; cicatrizes; história; marcos, armas, equipamento, magia, fé e pactos legados vão para as notas).
- **Notas corrompidas recuperadas:** quando as notas antigas tinham sido espalhadas em caracteres por índice, o texto original é reconstruído e guardado em História, sem chaves numéricas.
- **Outros campos legados:** perícias personalizadas antigas (`customSkills`) viram perícias de Ofício/Armas; ajuste antigo de vida (`hpMaxAdjust`) vira Bônus de HP; origem, divindade, moedas e fé são normalizadas; o texto legado de "Nenhuma Cicatriz" é preservado nas notas.
- **Tela inicial à prova de falha de renderização:** um erro ao renderizar a ficha ou uma aba agora é registrado e exibido sem impedir a inicialização do Owlbear SDK, do calendário, da régua e das áreas — e as demais abas continuam acessíveis.
- **Correção automática do armazenamento:** a ficha local migrada é regravada já normalizada, de forma idempotente (recarregar não duplica textos legados).
- **Versão `0.23.22`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.23.21 - Área da placa igual à forma desenhada e arraste seguro na ferramenta Mover

- **Área de acionamento corrigida:** a área da placa agora corresponde exatamente à forma desenhada pelo Mestre. No Owlbear, a posição de um retângulo é o canto superior esquerdo (não o centro), por isso a área ficava deslocada meia largura/altura para cima e para a esquerda. A correção cobre retângulo (canto superior esquerdo, com rotação e escala), círculo e hexágono (centro), triângulo (vértice superior), curva (centro do traçado, incluindo curvas abertas) e linha. A mesma área corrigida vale para o arraste seguro e para o fallback por mudança de cena.
- **Ferramenta Mover padrão:** o modo de arraste seguro (Cicatrizes) passa a ser ativado automaticamente ao usar a ferramenta Mover ou Selecionar do Owlbear sempre que houver placa ativa. Se o Owlbear reverter para o modo padrão da ferramenta durante a troca, a extensão verifica e reativa o modo sozinha, então o comportamento de "entrar na área e ficar preso dentro" funciona na ferramenta Mover normal, sem precisar clicar no ícone "Arraste seguro (Cicatrizes)". Ao desativar a última placa, o modo padrão da ferramenta é restaurado (incluindo o modo nativo do Owlbear).
- **Textos de ajuda atualizados** no painel de Placas de Pressão.
- **Versão `0.23.21`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.23.20 - Assistente de criação salva rascunho e ficha de verdade

- **Rascunho automático do assistente:** cada escolha do assistente (identidade, raça, atributos, arquétipo, feitos, marcos, feitos normais, kit/equipamento, itens livres, perícias e o passo atual) é salva automaticamente neste navegador, uma cópia por alvo (token, ficha salva em edição ou ficha local). Fechar a janela, cancelar ou recarregar não perde mais o progresso: ao reabrir o assistente o rascunho é restaurado com o aviso "Rascunho restaurado".
- **Recomeçar:** novo botão no rodapé do assistente para apagar o rascunho salvo e começar uma ficha do zero; o botão de sair passou a se chamar **Fechar** (mantém o rascunho e a ficha atual).
- **Ficha criada como Jogador:** o assistente (e a opção de ficha em branco) agora marca a ficha criada como **Jogador** (`PLAYER`), em vez de herdar o tipo `NPC` da ficha em branco. Antes a ficha criada podia ficar inacessível para jogadores e fora de "Meus Personagens".
- **Gravação imediata ao criar ficha:** ao clicar em **Criar Ficha**, a ficha é gravada na hora no destino (token, ficha salva do grupo ou ficha local), sem esperar o atraso do salvamento automático. Fechar o popover logo em seguida não descarta mais a ficha recém-criada; se a gravação falhar, o rascunho permanece salvo para tentar de novo.
- **Alvo da ficha lembrado:** o último alvo escolhido (token ou **Ficha Local**) é lembrado ao reabrir a extensão, então uma ficha local criada com o assistente não some mais da tela quando a cena já tem outros tokens.
- **Versão `0.23.20`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.23.19 - Placa de pressão: entra na área e fica preso dentro

- **Entrar na área e travar dentro:** o critério de acionamento da placa passou a ser o **centro do token entrando na área** (ou cruzando a forma). A borda/corpo do token pode encostar ou sobrepor a borda da placa sem acionar; o token continua sendo arrastado, atravessa a borda, e assim que o centro entra na área a placa é acionada e o token fica travado **ali dentro** (com o efeito **Prender**, condição Agarrado ou Restrito). Continuar mexendo o ponteiro não tira o token do lugar, e como ele fica travado/imobilizado não é possível arrastá-lo para fora até que a condição seja removida (ou expire pelos turnos).
- **Formas de linha/curva:** em placas configuradas como linha, curva aberta ou caminho aberto, consideramos "entrar" quando o centro do token cruza a linha.
- **Mesmo critério no modo de arraste e no fallback:** tanto o arraste seguro da página de fundo (ferramentas Mover e Selecionar) quanto a verificação por mudança de cena usam o centro do token; sair da área e entrar de novo volta a acionar a placa (se ela estiver ativa e reutilizável).
- **Textos de ajuda atualizados** no painel de Placas de Pressão.
- **Versão `0.23.19`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.23.18 - Placas de pressão travam durante o arraste de verdade

- **Arraste seguro na página de fundo:** o modo de ferramenta que acompanha o arraste dos tokens agora vive na página de fundo persistente da extensão, que continua ativa mesmo com a ficha fechada. A versão anterior registrava o modo na página da Action, que é fechada quando a ficha abre no popover grande, então o Owlbear arrastava os tokens nativamente e a condição só era aplicada ao soltar.
- **Funciona com Mover e Selecionar:** o Owlbear Rodeo permite arrastar tokens tanto pela ferramenta **Mover** quanto pela **Selecionar**; agora a extensão registra e ativa o modo de arraste seguro nas duas ferramentas (quando há pelo menos uma placa ativa) e restaura o modo padrão da ferramenta quando nenhuma placa está ativa.
- **Trava no contato, sem soltar:** durante o arraste o token é movido pelo modo seguro; assim que encosta ou cruza uma placa ativa, o movimento para no primeiro ponto de contato, a placa é acionada e a página principal aplica a condição oficial (**Agarrado** ou **Restrito**), travando o token na hora. Continuar movendo o ponteiro depois do contato não tira mais o token do lugar.
- **Sem acionamento duplicado:** a página principal ignora o acionamento automático por mudança de cena enquanto o arraste seguro está em andamento e aplica o efeito uma única vez quando a página de fundo avisa o contato (com deduplicação entre janelas).
- **Regras preservadas:** tokens travados ou com condição imobilizadora não iniciam o arraste; turno e permissões continuam valendo; o encaixe no grid é mantido; a seleção em área no vazio continua funcionando; itens de outras camadas seguem com o arraste nativo; ao remover a condição, a trava original é restaurada.
- **Versão `0.23.18`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.23.17 - Placas de pressão travam durante o arraste

- **Placas de pressão no arraste (corrigido):** enquanto houver placa ativa, o Mestre usa um modo próprio da ferramenta Selecionar que acompanha o arraste dos tokens a cada movimento. Assim que o token encosta ou cruza a placa, ele para no primeiro ponto de contato, a placa é acionada e o token trava **na hora**, sem precisar soltar o botão do mouse. Depois de travado, continuar movendo o ponteiro não tira mais o token do lugar.
- **Efeito "Prender":** aplica somente as condições oficiais do sistema (`Agarrado` ou `Restrito`), que deixam o token `locked` imediatamente (inclusive no turno ativo e para o Mestre) e restauram a trava original ao remover a condição.
- **Regras preservadas:** tokens travados ou com condição imobilizadora não iniciam o arraste; turno e permissões continuam valendo; o encaixe no grid é mantido; a seleção em área no vazio continua funcionando; e itens de outras camadas (mapa, formas, props) seguem com o arraste nativo. Sem placas ativas, o modo anterior da ferramenta Selecionar é restaurado.
- **Versão `0.23.17`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.23.16 - Placas no arraste, ataques múltiplos, tema do calendário, guia elemental e vida negativa

- **Placas de pressão durante o arraste:** a placa agora é acionada assim que o token passa por cima, mesmo sem soltar (cruzamento das posições locais do arraste com a cena compartilhada). O efeito "Prender" continua aplicando apenas as condições oficiais do sistema (`Agarrado` ou `Restrito`).
- **Trava por condição:** token com `Agarrado` ou `Restrito` fica `locked` na hora — inclusive o token do turno ativo e o do Mestre — e não pode ser movido; ao remover a condição, a trava original é restaurada.
- **Ataques múltiplos:** o editor de combate e o popover de ataque mostram uma caixa por golpe (1º, 2º, 3º…) com chance de acerto, vantagens e desvantagens individuais. Golpes extras começam com 1 desvantagem por padrão. O painel manual resume a penalidade de cada golpe.
- **Token do turno ativo:** corrigido o retorno do token à posição anterior ao mover durante o próprio turno.
- **Tema do calendário:** o calendário/viagem agora segue o tema da ficha (parchment, cinza, brasas etc.), inclusive quando aberto em janela separada ou recarregado.
- **Guia da Magia Elemental (Herdeiro / Meio Encarnado):** novo guia em cartões sobre Energia Elemental, estilos, elementos, BDE, custos, recuperação e registro, exibido na criação de ficha e na aba Meio-Encarnado.
- **Condições automáticas de vida:** Morrendo e Morto são aplicadas/removidas automaticamente conforme os PV atuais; o limiar de morte considera o novo bônus **Vida Negativa (Bônus)** na seção de bônus da ficha.
- **Versão `0.23.16`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.23.15 - Correção do erro de cena 4002 (armazenamento seguro)

- **Corrige o `Scene error: 4002 Decode error`** que podia aparecer ao abrir a sala depois da v0.23.14: valores grandes salvos pela extensão (principalmente grupos salvos com fichas/retratos) eram gravados de uma vez no metadata da cena e podiam passar do limite de registro/mensagem do Owlbear, derrubando a conexão da cena.
- **Armazenamento em partes:** valores maiores que 16 mil caracteres agora vão para a cena em partes versionadas de até 16 mil caracteres + um manifesto pequeno na cena e um ponteiro na sala. Cada escrita fica bem abaixo de 128 kB (mesmo em UTF-8), então a cena não fragmenta nem fecha com erro.
- **Sem regravação no boot:** a migração de grupos salvos só acontece quando a sala ainda guarda o valor inteiro; se a sala já tem o ponteiro ou os dados vieram da cena, nada é regravado ao abrir a extensão.
- **Validação antes de gravar:** valores não serializáveis, profundos/chaves/listas demais ou acima do limite seguro (1.400.000 caracteres) são recusados com mensagem clara, sem derrubar a sala.
- **Calendário grande** também usa o mesmo esquema seguro de partes, mantendo o formato antigo para calendários pequenos.
- **Versão `0.23.15`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.23.14 — Combate, calendário/viagens, travas e mecanismos por forma

- **Ataque não fecha mais o combate**: executar um golpe pela janela de ataque não altera mais o estado do turno nem encerra o combate; a janela auxiliar não sobrescreve a ficha ativa de outro token e o dano é aplicado somente aos alvos escolhidos.
- **Calendário, viagens e ritmos persistem de verdade**: valores grandes (como grupos salvos) passam a ser guardados no metadata da cena com um ponteiro na sala, liberando o limite de 16 kB da sala. Avançar dias, planejar viagens, salvar rotas e ritmos continuam salvos ao recarregar a página, sair da sala ou fechar e reabrir as janelas, mesmo com a sala cheia.
- **Travas de turno sem oscilação**: durante o combate, tokens fora do turno permanecem travados e não alternam mais entre bloqueado e desbloqueado, pois cada janela lê o estado autoritativo do combate antes de travar ou destravar.
- **Mecanismos exclusivos por forma desenhada**: a seção geral de placas saiu da aba Mesa / Painel do Mestre. Agora o Mestre usa o menu de contexto da forma na camada Desenho (retângulo, círculo, curva, caminho ou linha), escolhe **Mecanismo / placa de pressão** e edita apenas aquela forma em uma janela própria, com criar placa, escolher efeito, testar e remover sem afetar as outras formas.
- **Versão `0.23.14`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.23.13 — Botão da extensão alterna abrir/fechar a janela grande

- **Alternância no botão do topo**: clicar no ícone da extensão abre a janela principal grande; clicar novamente fecha essa janela, em vez de apenas reabri-la. A Action pequena do Owlbear continua sendo fechada automaticamente nos dois casos.
- **Detecção da janela aberta**: a extensão consulta o popover principal no Owlbear antes de decidir entre abrir e fechar, mantendo o comportamento de alternância mesmo após fechar por clique fora ou pelo botão **Fechar ficha**.
- **Demais comportamentos preservados**: a ficha continua abrindo em **OFÍCIOS & ARMAS**, o atalho global **Shift+Espaço** continua alternando entre a janela principal e a ficha compacta à esquerda, e o botão **Fechar ficha** fecha apenas a própria janela.
- **Versão `0.23.13`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.23.12 — Botão da extensão e atalho abrem a janela grande da ficha

- **Botão da extensão no topo igual ao botão lateral/token**: ao clicar no ícone da extensão junto das demais extensões do Owlbear, a Action pequena é substituída automaticamente pelo mesmo popover grande usado quando a ficha é aberta pelo botão lateral ou pelo token. O atalho global **Shift+Espaço** (quando nenhuma ficha está aberta) também abre essa janela grande.
- **Tamanho da janela**: o popover principal abre com até **1500 × 1350**, ajustado ao espaço disponível da tela com uma pequena margem, em vez de ficar limitado à altura reduzida da Action do Owlbear.
- **Aba inicial preservada**: a ficha continua abrindo em **OFÍCIOS & ARMAS**.
- **Versão `0.23.12`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.23.11 — Janela da ficha abre maior e aba inicial restaurada

- **Tamanho da janela da ficha**: a janela principal da ficha passou a reaplicar os limites máximos de largura e altura (`2400 × 1800`) toda vez que era aberta.
- **Abertura padrão restaurada**: a mudança da v0.23.10 foi desfeita; a ficha volta a abrir na aba **OFÍCIOS & ARMAS**.
- **Versão `0.23.11`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.23.9 — Spawn do bestiário corrigido e atalho Shift+Espaço global

- **Spawn do bestiário voltou a funcionar para todas as fichas**: o Owlbear rejeita `image.url` com data URL ao criar itens, então a conversão introduzida na v0.23.7 fazia o `addItems` falhar silenciosamente. Agora o token usa uma URL HTTPS compatível: links do catálogo no GitHub (`raw.githubusercontent.com`) vão direto; links externos sem CORS (como Forgotten Adventures/Piwigo) são servidos pelo proxy `GET /api/image-proxy` do backend, que devolve a própria imagem com `Access-Control-Allow-Origin: *` em uma URL aceita pelo Owlbear, mantendo o link original salvo na ficha. Retratos importados do computador e salvos como data URL na ficha são servidos pelo backend em `GET /api/bestiary/:id/portrait-image`.
- **Erros reais no spawn**: falhas do Owlbear agora aparecem no console e exibem a mensagem real quando disponível, em vez do texto genérico “Não foi possível adicionar a criatura”. Ao salvar um token de volta no bestiário, a extensão recupera o link original quando o token usa uma URL do proxy.
- **Shift+Espaço funciona nos dois sentidos, mesmo com o foco fora da ficha**: além do atalho local, a página de fundo registra uma ação global **Shift+Espaço** no Owlbear. Com a ficha principal aberta e o foco no mapa, o atalho abre a ficha compacta à esquerda; com a compacta aberta, volta para a principal; se nenhuma estiver aberta, abre a ficha principal. O atalho **Espaço** para focar o token continua igual.
- **Versão `0.23.9`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.23.8 — Moedas protegidas para jogadores e catálogo de combate restrito ao Mestre

- **Moedas das fichas bloqueadas para jogadores**: os campos de PL, PO, PP e PC ficam desabilitados para jogadores, e o guard interno ignora qualquer tentativa de alteração manual. Os valores continuam mudando normalmente por gastos, ganhos, desmanche, comércio, baús e transferências durante o jogo. O Mestre (e o modo local) continua podendo ajustar moedas manualmente.
- **Catálogo do manual no combate restrito ao Mestre**: a caixa **Catálogo do Manual • v0.9** da aba Combate deixa de aparecer para jogadores, junto com seus controles e o guard do botão de adicionar. Jogadores continuam vendo e usando os ataques e magias já cadastrados na própria ficha.
- **Versão `0.23.8`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.23.7 — Atalho Shift+Espaço e tokens do bestiário com imagem por URL

- **Atalho da ficha compacta à esquerda trocado para Shift+Espaço**: o antigo atalho **M** conflitava com um atalho nativo do Owlbear Rodeo. Agora **Shift+Espaço** abre/expande a ficha compacta à esquerda, sem interferir no atalho **Espaço** que foca o próprio token (o atalho global ignora Shift+Espaço). Botões, dicas, resumo de atalhos, modal de ajuda e guia rápido foram atualizados.
- **Tokens do bestiário com imagem por URL funcionam de verdade**: links externos (como imagens do Forgotten Adventures/Piwigo) podiam aparecer na prévia da ficha, mas o Owlbear exibia **Image Unavailable** porque o token tentava carregar a URL externa diretamente sem CORS. O spawn agora baixa a imagem pelo novo endpoint do backend `POST /api/image-proxy` e a converte em data URL antes de criar o token, exatamente como as imagens importadas do computador.
- **Proxy de imagens seguro no backend**: o endpoint valida protocolo http(s), bloqueia hosts/IPs privados (proteção contra SSRF), segue redirecionamentos com validação a cada salto, limita o tamanho a 5 MB e aceita apenas PNG, JPEG, WebP e GIF válidos. A extensão também tenta converter links com CORS liberado diretamente no navegador e mantém a URL original como fallback quando necessário; imagens grandes são redimensionadas/comprimidas para caber no limite do bestiário.
- **Retrato original preservado**: o token passa a usar a imagem embutida (data URL) para renderizar em qualquer cliente, enquanto a ficha mantém o link original salvo; ao salvar o token de volta no bestiário, a imagem embutida é enviada como `portraitImage`.
- **Versão `0.23.7`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.23.6 — Correções de Discord, barras de vida, iniciativa, calendário, travamento de turno e placas de pressão

- **Discord com todos os alvos**: a fila de envio de rolagens agora relê e remove apenas o item enviado, evita duplicidades por id, usa trava de worker no armazenamento local, tenta novamente em caso de falha e é retomada automaticamente pelo Mestre. Assim, o botão **Forçar teste** e o **Rolar dano em área** registram no Discord **todos** os alvos, e não apenas um.
- **Barras de vida após dano em área**: as curvas locais das barras de vida são recriadas quando qualquer propriedade visual muda (geometria, posição, cor ou visibilidade) e um broadcast de atualização sincroniza todos os clientes após dano/teste em área.
- **Barras de vida alinhadas na iniciativa**: a janela de iniciativa usa grade com coluna fixa de 64 px para a barra de vida, mantendo todas as barras alinhadas independentemente do nome.
- **Nomes legíveis na iniciativa**: tokens sem membro na iniciativa (como os criados pelo bestiário) usam o texto do token ou o nome da ficha, nunca o UUID.
- **Calendário confiável**: salvar e avançar o relógio é otimista (atualiza a tela na hora), tenta gravar na sala até 3 vezes e não desfaz o avanço quando a leitura da metadata chega defasada, eliminando o erro “não foi possível salvar o avanço do relógio”.
- **Tokens travados fora do turno**: durante o combate, tokens participantes fora do grupo ativo ficam realmente travados (`locked`), com o estado original preservado e restaurado ao entrar no turno ou ao encerrar o combate; o rollback de movimento continua como salvaguarda.
- **Placas de pressão e mecanismos por forma desenhada**: na aba Mesa / Painel do Mestre, qualquer forma da camada Desenho (retângulo, círculo, curva, caminho ou linha) pode virar uma placa de pressão configurável com efeito de **dano** (fórmula configurável, com opção de ignorar RD e gatilho de cicatriz), **prender** (condição Agarrado/Restrito com turnos configuráveis), **mostrar**, **esconder** ou **alternar visibilidade** de alvos, além de **somente aviso**. O efeito dispara quando um token passa por cima — inclusive durante o arraste, sem parar —, pode ser testado pelo Mestre, tem contagem de usos/último acionamento, opção de uso único e é anunciado para todos os clientes.
- **Versão `0.23.6`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.23.5 — Atalho Espaço global e confiável (funciona com a ficha fechada)

- **Espaço funciona com a ficha fechada**: nova página de fundo (`background_url`) registra uma ação global do Owlbear com atalho **Espaço**, então a visão vai direto ao seu token mesmo com o painel da ficha fechado e sem precisar clicar na ficha.
- **Sem vários cliques e sem falhas de foco**: com a ficha aberta, o atalho é atendido tanto pelo painel (quando ele está em foco) quanto pela ação global do Owlbear (quando o foco está no mapa, barra de ferramentas ou outra janela), cobrindo os dois caminhos.
- **Seleção do token**: jogadores focam o token da ficha aberta ou, com a ficha fechada, a ficha principal definida pelo Mestre, o token criado pelo jogador ou o primeiro personagem acessível; o Mestre foca o token selecionado no mapa (ou o da ficha aberta / token próprio).
- **Proteções**: ignora digitação em campos de texto, Shift+Espaço, repetição da tecla e modais abertos; repetições rápidas do atalho global são agrupadas; quando nenhum token seu está disponível, mostra um aviso.
- **Versão `0.23.5`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.23.4 — Itens do livro somente para o Mestre, ficha compacta à esquerda, spawn no centro da visão e retratos do bestiário

- **Itens direto do livro bloqueados para jogadores**: a seção de itens só exibe o botão **📖 Escolher Item do Livro** e a lista do catálogo quando o usuário é o Mestre (ou está em modo local); jogadores continuam podendo adicionar itens manualmente, mas não conseguem puxar itens do livro pela interface nem pelos guardas internos.
- **Ficha compacta fixa à esquerda**: novo botão **◧** na barra superior e atalho **M** (substituído por **Shift+Espaço** na v0.23.7, pois **M** é usado pelo Owlbear) abrem a ficha em uma janela compacta encostada no lado esquerdo da tela, usando o mesmo layout da versão mobile; o botão **⤢ Expandir ficha** (ou o atalho) volta ao painel principal.
- **Spawn do bestiário no centro da visão do Mestre**: os tokens criados pelo bestiário agora usam o ponto central da câmera atual (considerando escala, posição e dimensões da tela), em vez de aparecerem longe; múltiplos spawns são organizados em grade ao redor desse centro.
- **Tokens com imagem personalizada**: imagens importadas do computador são comprimidas e salvas direto na ficha como data URL (sem depender da biblioteca do Owlbear ou de CORS), o retrato do token salvo também é registrado no bestiário, links externos são usados sem `crossOrigin` e o spawn continua funcionando com dimensões padrão mesmo se a imagem não puder ser medida. O backend passou a armazenar e servir o `portraitImage` dos inimigos.
- **Versão `0.23.4`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.23.3 — Barra de espaço foca o próprio token

- **Atalho `Espaço`**: com o painel da ficha em foco, pressionar a barra de espaço centraliza a visão no seu token. Para jogadores, prioriza o token da ficha aberta e depois a ficha principal definida pelo Mestre, o token criado pelo jogador ou o primeiro token de personagem acessível; para o Mestre, prioriza o token selecionado no mapa, depois o da ficha aberta, a ficha principal ou o token próprio. O atalho não dispara enquanto você digita, com Shift, ao repetir a tecla ou com modais abertos.
- **Versão `0.23.3`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.23.2 - Testes e dano em área, áreas salvas, iniciativa com barra de vida e modo compacto, trava de movimento e calendário confiável

- **Templates de área — forçar teste, rolar dano e salvar área**: o painel de templates de área ganhou a seleção de **perícia** com o botão **Forçar teste** (rola 1d100 para cada token afetado usando a ficha e a perícia escolhida), o campo de **fórmula de dano** com o botão **Rolar dano** (aplica o dano a cada alvo com RD, gatilho de cicatriz e atualização das barras de vida) e o bloco **Salvar área** com nome e lista de áreas salvas (aplicar/excluir), guardadas nos metadados da sala.
- **Janela de iniciativa**: cada membro mostra agora uma **barra de vida** ao lado do nome (somente a barra, sem o valor numérico), a janela foi deslocada um pouco para a **esquerda** para não cobrir as ferramentas laterais do Owlbear, ganhou um botão de **modo compacto** ao lado do ✕ (resumo do turno/grupo ativo com os botões essenciais) e o **calendário** foi removido de dentro dela.
- **Trava de movimento fora do turno**: durante o combate, tokens fora do grupo ativo não podem ser movidos, inclusive pelo Mestre; tentativas de movimento são revertidas para a posição anterior (o Mestre só move os tokens do grupo ativo).
- **Calendário que não avançava**: leituras antigas da sala não sobrescrevem mais a data avançada localmente (controle por `updatedAt`), o avanço é confirmado por releitura da metadata antes de atualizar a tela, os controles de avanço foram movidos para cima da grade (sempre visíveis), um aviso de confirmação exibe a data resultante e foi adicionado o botão **＋1 dia** além do avanço configurável de horas.
- **Versão `0.23.2`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.23.1 - Janela de iniciativa em popup, templates de área na ferramenta de desenho, salvar rota no mapa, Itens Equipados no topo e calendário sincronizado

- **Janela de iniciativa em popup fixo**: o botão **🪟 Janela de iniciativa** (e o atalho **I**) agora abre um popup fixo à direita do mapa, com o botão **✕** fechando apenas o popup; a ordem, a rodada, os grupos e os controles de turno continuam iguais.
- **Templates de área na ferramenta de desenho**: os templates de **cone, círculo, linha e cubo** saíram da aba Mesa e viraram um modo (**Template de Área**) dentro da ferramenta de desenho nativa, com painel próprio (`area-tool.html`) para tipo, tamanho, direção, abertura/largura e origem. Clicar no mapa posiciona a origem do template, escolher um token como origem também funciona, e o contorno/prévia destacam os tokens atingidos pela grade.
- **Salvar rota ao confirmar**: ao concluir uma rota na régua, o botão **💾 Salvar rota** aparece direto no mapa, próximo ao último ponto, salvando a rota com nome padrão sem abrir o painel/menu; depois de salvar vira **✅ Rota salva** e pode ser clicado novamente para atualizar a mesma rota.
- **Itens Equipados no topo do inventário**: a seção **Itens Equipados** passou para o início da aba Itens, antes de **Moedas & Inventário do Mercenário**.
- **Botões duplicados unificados**: o botão **▦** duplicado da faixa do calendário foi removido; a faixa inteira do calendário (`#cic-calendar-strip`) agora é clicável (com Enter/Espaço) para abrir o calendário, mantendo apenas o **▦** do modo compacto na barra superior.
- **Calendário ao avançar horas**: ao avançar o relógio (inclusive cruzando dia/mês) a grade do calendário volta ao mês do novo dia atual e atualiza o destaque **Hoje** (`is-today`), mesmo que o usuário tenha navegado para outro mês antes.
- **Versão `0.23.1`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.23.0 — Condições com duração, templates de área, iniciativa em janela própria, notas, fabricação, histórico e sincronização ao vivo

- **Condições com duração**: condições aplicadas a tokens/agora com `remainingTurns` decrementam automaticamente no fim do turno do próprio alvo e, ao expirar, disparam um aviso explícito (toast, registro de auditoria e rolagem no log da sala) indicando qual condição terminou.
- **Templates de área**: nova seção **Templates de Área** na aba Mesa para **cone, círculo, linha e cubo**, com tamanho, direção, abertura/largura e origem em um token. O contorno é desenhado na cena, os tokens atingidos são destacados por anéis locais e o resultado lista cada alvo com a distância calculada pela grade da cena (Chebyshev/Euclidiana/Manhattan).
- **Iniciativa melhorada e janela independente**: botão **🪟 Janela de iniciativa** (atalho **I**) abre uma janela modal própria do Owlbear Rodeo com a ordem de iniciativa, rodada e grupo ativo. Jogadores consecutivos formam o mesmo grupo de turno (agem entre si quando não há inimigos no meio); inimigos formam grupos próprios. O Mestre pode encerrar turnos de todos; o jogador só pode passar o próprio turno (validado no Mestre via broadcast). Durante o combate os tokens só podem ser movidos na própria vez (Mestre livre; inimigos e tokens imobilizados bloqueados), e o grupo ativo recebe um anel de destaque local na cena.
- **Tipo de item “Notas”**: novo tipo de item para cartas, livros, diários e anotações, com editor de conteúdo (escrevível/legível), modo leitura, tipo de documento, valor de referência em PO e integração ao inventário, ao catálogo e à transferência entre tokens/caravana.
- **Atalhos e modo compacto**: atalhos de teclado preservados e ampliados — **R** (Régua), **B** (Bandeja de Dados), **C** (modo compacto), **?** (Ajuda), **I** (janela de iniciativa), além de **Ctrl+Z / Ctrl+Y** (e Ctrl+Shift+Z) para desfazer/refazer.
- **Desfazer/refazer**: histórico de edições por ficha/integrante (até 30 passos) com botões **↶ / ↷** na barra superior e por teclado; cada edição salva registra um snapshot e restaurar aplica a ficha ao token/cópia salva.
- **Sincronização em tempo real**: edições da ficha aberta são transmitidas por broadcast do Owlbear Rodeo e, quando há backend configurado, também por SSE (`/api/live/:room/events` e `/api/live/:room/publish`) para outros dispositivos, ignorando o próprio eco e mensagens antigas por token.
- **Cicatrizes — aviso explícito no dano**: quando um golpe atinge o limiar de cicatriz (2/3 da vida máxima), o log de dano exibe um aviso **⚠ GATILHO DE CICATRIZ** com o dano, limiar e orientação ao Mestre, além de toast e notificação ao jogador.
- **Cicatrizes — Itens Equipados**: nova seção **Itens Equipados** no inventário que lista armaduras, escudos e armas equipados e aplica automaticamente bônus de Defesa, RD, penalidades de iniciativa/movimento e a reação de escudo; os campos manuais continuam como ajustes extras (migração automática evita bônus duplicados de fichas antigas).
- **Cicatrizes — Ataques múltiplos golpe a golpe**: o ataque com vários golpes executa um golpe por vez com **alvo por golpe**, barra de progresso, recarga de arma (munição própria, `ammoMax`/`ammoCurrent`/`reloadCost`) e empunhadura (`Uma Mão`/`Duas Mãos`, considerando escudo equipado) no editor de ações de combate.
- **Cicatrizes — Reação de escudo antes da rolagem**: ao atacar um alvo com escudo equipado, um diálogo pergunta **antes do teste** se a reação de bloqueio será usada; a escolha soma o bônus à Defesa do alvo e fica registrada no log da rolagem.
- **Cicatrizes — Fabricação, desmanche e fórmulas arcanas**: a aba Magia ganhou a **Oficina de Fabricação & Desmanche**: criar projetos (arma, armadura, escudo, poção, item geral ou fórmula arcana) com custo em PO de materiais, dias necessários, Ofício e dificuldade; cada teste de Ofício (d100) avança os dias conforme a margem, conclui o item no inventário ou adiciona a fórmula ao grimório, e o desmanche recupera PO conforme o tipo do item.
- **Régua — rotas persistentes e botões compactos**: a régua ganhou o card **Rotas salvas** (salvar rota nomeada na metadata da sala, parar guardando os pontos, retomar na régua e excluir), com atualização automática dos pontos enquanto a rota está aberta. Os botões locais ✅/🗑 ficaram menores e ancorados no ponto inicial da rota.
- **Versão `0.23.0`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.22.2 — Terreno difícil em todas as formas, fichas sincronizadas na cena e transferência para a caravana

- **Terreno difícil confiável**: as áreas de terreno difícil/muito difícil agora são reavaliadas a qualquer alteração (mover, redimensionar, trocar o nível, adicionar ou remover uma segunda área) e logo após aplicar o menu de terreno. Foram corrigidas as formas **WALL** (polilinha por `points`), **PATH** com curvas cônicas (arcos/elipses respeitam o peso), **TRIANGLE/HEXAGON** (polígonos reais em vez de elipse inscrita), curvas **CURVE** com tolerância maior e itens cujos pontos vêm em coordenadas absolutas. O painel da régua passa a mostrar também os km/dia efetivos da rota quando o terreno reduz o ritmo.
- **Rótulo da régua instantâneo**: distância e tempo do rótulo (`X km · Y dias/h`) são calculados localmente no mesmo quadro do clique/movimento do mouse, com a grade e as áreas de terreno em cache síncrono, e o recálculo oficial do SDK apenas confirma/corrige o valor. A grade é atualizada ao vivo (`scene.grid.onChange`).
- **Transferência para a caravana**: o painel de transferência do inventário ganhou o grupo **Caravana do grupo** (tokens de montaria com `caravan`/`caravan-data`), permitindo que **jogadores** enviem itens e moedas do próprio inventário para a caravana como já fazem para outros jogadores, com baixa atômica no token de origem e fallback de pedido ao Mestre quando o jogador não tem permissão de editar o token da caravana.
- **Base mínima de Acerto das armas**: armas começam na base da regra "Acerto mínimo" (corpo a corpo 20%, Arcos 5%, Bestas 10%, armas de fogo 15%); pontos somam 1:1 até 50% e 2:1 acima, bônus de atributo/manual somam e um valor negativo não reduz abaixo da base. Escudos, ofícios e instrumentos continuam com base 0% e piso 1%. Atualizações de nome/tipo/atributo recalculam o valor na hora, e o catálogo de combate usa a base da arma quando não há treino.
- **Ficha salva propaga para as cópias da cena**: ao salvar uma ficha, todas as cópias do mesmo integrante na cena aberta (tokens colados pelo gerenciador de grupos) recebem a versão nova; jogadores transmitem sempre ao Mestre, que consolida a metadata da sala e alinha as cópias. Novo botão **↻ Sincronizar fichas da mesa** na aba Grupos reaplica a versão mais recente dos grupos salvos a todos os tokens da cena, escolhendo o grupo atualizado mais recentemente em caso de conflito.
- **Versão `0.22.2`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.22.1 — Régua desenhada em tempo real a partir do clique e painel de viagem no token de montaria

- **Régua desenha desde o primeiro clique e segue o mouse em tempo real**: a geometria da prévia (linha tracejada, contorno, pontos clicados e rótulo) agora é atualizada de forma **síncrona** a cada clique e a cada movimento do mouse, exatamente como na Bendy Ruler — sem `requestAnimationFrame`/debounce nem espera pelo cálculo de distância. O primeiro clique já mostra o ponto marcado; ao mover o mouse, a linha parte do ponto clicado até o cursor na hora; cada novo clique fixa o ponto e o segmento seguinte; os pontos clicados ficam visíveis o tempo todo (marcadores maiores: raio 12, contorno escuro e preenchimento claro). O ajuste à grade (`snapPosition`) e o cálculo de distância/tempo continuam em segundo plano, atualizando o rótulo e o painel logo em seguida, sem travar o desenho. Ao concluir (✅, duplo clique, Enter ou arrastar), a rota é persistida imediatamente no `scene.items` com `PATH`, círculos `CONIC` e `LABEL`; o recálculo posterior só atualiza o rótulo no lugar.
- **Clique na régua não abre mais a tela de viagem**: ativar o modo ou clicar no mapa não abre automaticamente o painel/popover da Régua de Viagem — só desenha a régua. O painel continua acessível pelo botão **Ativar régua** dentro dele ou pelo token.
- **Painel de viagem no token de montaria**: tokens na camada `MOUNT` ganharam o menu de contexto **Painel de viagem (Régua de Viagem)**, que abre o painel completo (distância, tempo, terreno, riscos e caravana) em um popover ancorado ao token, com botão de fechar. Os menus **Planejar viagem / calcular com esta montaria** (calculadora/calendário) e **Criar caravana** continuam iguais.
- **Versão `0.22.1`** em manifestos, package, README, HTMLs e URLs de cache.

## Versão 0.22.0 — Régua corrigida no mapa (interação local estilo Bendy Ruler) e distâncias em metros

- **Régua aparece e funciona de verdade no mapa**: a prévia da Régua de Viagem (linha tracejada, contorno, pontos e rótulo) foi reescrita com a API de interação do SDK (`OBR.interaction.startItemInteraction`), a mesma usada pela *Bendy Ruler* de referência. A rota é desenhada na camada `RULER` em tempo real enquanto o cursor se move, sem depender de gravações/leituras no `scene.items` a cada quadro; os itens são atualizados em um único lote por movimento e, ao concluir (✅, duplo clique, Enter ou arrastar), a rota final é persistida no `scene.items` com traçado `PATH`, pontos circulares e rótulo. A prévia é encerrada corretamente ao cancelar (🗑️/Esc), desfazer (Backspace) ou trocar de ferramenta, sem sobrar itens órfãos.
- **Botões ✅/🗑 sincronizados**: os botões no mapa são posicionados junto ao último ponto de forma serializada (sem corridas entre cliques/arrasto) e o clique neles é detectado por `event.target.id`, como na referência.
- **Escala em metros (mapas com células de 1,5 m etc.)**: distâncias menores que 1 km agora aparecem em metros no rotulo do mapa e no painel (ex.: `4,5 m` em vez de `0,0 km`), com unidade `m no mapa` no painel; rotas em km continuam iguais.
- **Painel da régua mais confiável**: a abertura do popover ganhou nova tentativa automática (inclusive no primeiro clique no mapa) e âncora padrão por posição, corrigindo casos em que o painel não aparecia ao ativar o modo.
- **Compatibilidade**: nenhum metadado foi alterado; `travel-state`, `calendar-state`, `caravan`/`caravan-data`, `caravan-active`, `ruler-state` e os demais seguem iguais. Versão `0.22.0` em manifestos, package, HTMLs e URLs de cache.

## Versão 0.21.0 — Régua estilo Bendy Ruler, caravana do grupo e viagem confirmada parada por parada

- **Régua estilo Bendy Ruler**: o modo **Régua de Viagem (km)** agora exibe no mapa os botões **✅** (concluir) e **🗑️** (cancelar) ao lado do último ponto, na camada CONTROL, como na referência *Bendy Ruler*. Clique para adicionar pontos (multipontos/zigzag), ✅/duplo clique/Enter conclui a rota e mantém o traçado na cena (prévia persistente), 🗑️/Esc cancela e Backspace desfaz o último ponto. A distância continua usando a escala e o tipo de medição da grade, com terreno difícil, tempo, chegada e riscos.
- **Caravana do grupo nos tokens de montaria**: tokens na camada **MOUNT** ganharam o botão **Criar caravana** no menu de contexto, que abre a janela do grupo (`caravan.html`) vinculada ao token. Nela o Mestre guarda nome, descrição, **itens** (catálogo, item personalizado, importação do inventário de um personagem ou lista em lote/JSON), **moedas PL/PO/PP/PC** e o **custo diário** da caravana; jogadores veem em modo somente leitura. Os dados ficam nos metadados do token (`caravan`/`caravan-data`), sem substituir `travel-state`, `calendar-state`, `chest-data`, `ruler-state` e demais chaves existentes.
- **Régua move a caravana com confirmação por parada**: ao concluir uma rota multipontos com uma caravana ativa, a régua calcula cada trecho (km, tempo e custo) e gera no mapa o botão **Confirmar viagem** no próximo ponto de parada (também disponível no painel da régua). A caravana só avança quando cada parada é confirmada: o token é movido até o ponto, o custo diário × dias do trecho é **descontado automaticamente** da caixa da caravana (câmbio 1 PL = 10 PO, 1 PO = 10 PP, 1 PP = 10 PC; se faltar dinheiro, paga o disponível e avisa o débito) e o **calendário compartilhado avança** pelo tempo do trecho, fazendo o dia passar na sala. Avançar o trecho na janela de viagem também continua fazendo o dia passar no calendário. O painel da régua permite escolher a caravana ativa, ver caixa, custo do próximo trecho e chegada prevista, e cancelar a rota sem mover o token.
- **Compatibilidade preservada**: metadados existentes (`travel-state`, `calendar-state`, `chest-data`, `merchant-stock`, `merchant-custom-jobs`, `minions`, `primary-player-sheets`, `ruler-state`, `terrain`, `travel-paces`) mantêm formato e função; as novidades usam apenas `caravan`, `caravan-data` (no token) e `caravan-active` (na sala).

## Versão 0.20.0 — Terreno difícil em todas as formas, ritmos personalizados, régua mais fluida, saque, foco de câmera e geradores do Mestre

- **Terreno difícil em qualquer forma desenhada**: o menu de contexto do Mestre agora exibe **Terreno difícil (×2/3)**, **Terreno muito difícil (×1/2)** e **Remover terreno difícil** em formas do pincel **CURVE, SHAPE, PATH, LINE e WALL**. Os menus são registrados por tipo de forma, com filtros explícitos por nível e proteção individual contra falhas de registro.
- **Ritmos personalizados de viagem**: além dos ritmos base (Lento 16, Normal 24, Forçado 32 km/dia), o Mestre pode criar, editar e excluir ritmos próprios para **veículos/montarias** (carroça, cavalo, barco…) e **condições especiais** (chuva, neve, estrada pavimentada…) tanto nas opções do Mestre da régua quanto no planejador de viagem. Ficam salvos na sala (`travel-paces`) e valem para toda a mesa; viagens antigas continuam compatíveis.
- **Régua mais fluida e visível**: a prévia da rota agora atualiza linha, contorno, pontos e rótulo em um único lote por quadro, reaproveita os itens criados (sem recriar/apagar a cada movimento), faz as medições de grade em paralelo e usa cache curto de escala/terreno. Visualmente ganhou contorno escuro sob o tracejado laranja, traço mais grosso, pontos maiores e rótulo maior com fundo mais opaco.
- **Transformar token em saque**: novo menu de contexto do Mestre **Transformar em saque (baú)** em tokens de personagem. O token vira um baú com os itens que carregava (incluindo dados completos de arma/armadura/escudo), as moedas (PL/PO/PP/PC) e abre a janela do baú para conferência/edição.
- **Mercador — nova oferta sem depender do catálogo**: em **Registrar nova oferta** o item do catálogo passou a ser opcional; o Mestre pode digitar nome, tipo, descrição, preço, moeda e imagem (URL ou arquivo enviado) para criar ofertas personalizadas. O campo de imagem aceita URL ou arquivo comprimido (data URL) e o retorno do salvamento fica visível.
- **Foco de câmera corrigido**: a fórmula do viewport foi corrigida (não soma mais coordenadas de mundo com a posição da câmera), então a visão não "voa" mais para longe ao carregar/reentrar. Ao clicar em **Abrir ficha Cicatrizes**, ao escolher um personagem ou ao abrir o painel, a tela centraliza no token; **sem token, abre no centro do mapa**.
- **Régua e viagens para jogadores**: jogadores podem usar o modo **Régua de Viagem**, ver distâncias/tempo/chegada e abrir o planejador (inclusive pelo menu de contexto de montarias e pela **Calculadora de viagem** no calendário) para calcular rotas localmente, sem gravar expedições. Alterações de calendário, expedições e ritmos personalizados continuam exclusivas do Mestre.
- **Geradores do Mestre (aba Mestre)**: **Gerador de Combates** por bioma (13 biomas) com dificuldade sorteada em d100 ou escolhida, usando as criaturas do bestiário (com atalho para abrir a ficha no bestiário), objetivo, terreno, táticas, complicação e recompensa; **Perigos Gerais** (64 perigos em 10 categorias, filtrados por ambiente, com gatilho, teste e consequência); e **Eventos Aleatórios** (120 eventos variados — sociais, comércio, maravilhas, presságios, oportunidades, acidentes, criaturas neutras, mistérios, conflitos, clima, festas e viagem), com sorteio individual, de 3 eventos e histórico na sessão.

## Versão 0.19.0 — Minion em JSON, calendário visual, ofertas editáveis com imagem, baús por proximidade e régua multipontos

- **Exportar ficha do Minion**: cada card de minion/invoção na aba **Magia** ganhou o botão **⇩ Exportar ficha (JSON)**. Ele converte a criação (atributos, PV, RD, iniciativa, porte, perícias oficiais e não oficiais, traços como feitos e ações como ações de combate) em uma ficha Cicatrizes importável por **Importar JSON** para adicionar o minion a um token.
- **Calendário visual**: ao abrir o calendário, além do resumo do dia atual, aparece uma grade mensal com os dias organizados em semanas, navegação de mês/ano e destaque para o dia atual, festivais e Picos. Os dias da semana foram renomeados para **Primeiro Sol** até **Sétimo Sol**, migrando automaticamente nomes antigos salvos.
- **Mercador — editar ofertas e imagens**: o Mestre pode editar qualquer oferta já criada (nome, descrição, tipo, preço, moeda e categoria) em um painel inline e adicionar uma imagem por URL HTTPS ou upload comprimido automaticamente. A imagem aparece no card da oferta; ofertas já existentes continuam compatíveis.
- **Baús por proximidade**: jogadores só abrem e coletam baús usando o **token principal** definido pelo Mestre e quando esse token está adjacente ao baú (até 1,5 célula de distância). O Mestre continua com acesso livre.
- **Régua de Viagem na ferramenta de medida nativa**: a régua deixou de ser uma ferramenta própria e passou a ser um **modo da ferramenta de medida (régua) do Owlbear Rodeo**, com opção de **multipontos (zigzag)**: clique para adicionar pontos, duplo clique ou Enter conclui, Backspace/Delete desfaz o último ponto e Esc cancela. A distância é somada por trecho (pela escala e tipo de medição da grade), com terreno difícil, tempo, chegada e riscos calculados sobre a rota inteira; o botão **Ativar régua** seleciona a ferramenta de medida e o modo Régua de Viagem.

## Versão 0.18.0 — Minions, baús, calendário de Filly, mercador e régua de viagem

- **Painéis preservados ao editar**: ao alterar um campo (inclusive na aba **Pactos**), a ficha não fecha nem recolhe mais os blocos `<details>` abertos da aba atual; o estado aberto/fechado de cada painel é restaurado apenas ao trocar de aba ou reabrir a ficha.
- **Assistente de Minions & Invocações (CCD)**: novo assistente na aba **Magia**, baseado no Cofre (*O Mago — Invocações e Controle*) e no Grimório Mundano. Calcula CCD por runas (1→2 · 2→5 · 3→10 · 4→20 · 5→40 · 6→80), tempo de conjuração (5 s→2 até 1 semana→62) e sigilos (1→1 até 13+→80), com as 20 faixas de CCD (pontos de atributo, perícia, dano base, traços iniciais e ações). Inclui Tamanho × Material (faixas combinadas pelo maior mínimo e maior máximo), atributos físicos e mentais limitados pelo conjurador (Fé sempre 0), os 26 traços do Cofre com pré-requisitos e custos de dificuldade, perícias, ataques (corpo a corpo, à distância uma faixa abaixo, em área duas faixas abaixo, efeito negativo uma faixa abaixo) e habilidades. As criações ficam salvas na ficha (`minions`), podem ser editadas/removidas e ter cada ação enviada à aba **Combate**.
- **Magias na aba Combate**: magias arcanas, milagres e rituais de pacto ganharam o botão **Adicionar ao combate**, que cria uma ação com dano, alcance, tipo de dano e descrição extraídos do texto, usando a perícia da tradição (Arcano, Religião ou Ocultismo) e evitando duplicatas.
- **Moedas do inventário**: o bloco de moedas passou a exibir **PL** na frente, na ordem PL, PO, PP, PC, cada uma com um símbolo (◆ PL, ● PO, ◐ PP, ○ PC), inclusive no comércio e nas transferências.
- **Calendário Onairad (Filly)**: 24 meses, 668 dias por ano (quatro meses com 27 dias), quatro estações de seis meses, semana de 7 dias, 16 festivais e dois Picos (Verão em Carneiro, dias 22–28; Inverno em Lobo, dias 22–28 — mês provisório). O Mestre pode editar a data/hora atual e a estrutura do calendário (meses, dias, semana, relógio, ano de origem) ou restaurar o padrão Onairad; dados antigos do calendário são migrados. Os sete meses sem nome no Cofre (*Foice, Brasa, Véu, Coroa, Lobo, Corvo e Névoa*) são nomes provisórios da extensão e editáveis.
- **Mercador**: ao escolher um item do catálogo em “Registrar nova oferta”, o nome, o preço e a moeda já vêm preenchidos (e continuam editáveis). A categoria **Serviço** agora traz os trabalhos de ofício do livro, sugestões adicionais e trabalhos personalizados que o Mestre pode salvar na lista ou remover, persistidos no token do mercador.
- **Menus de baú/mecanismos**: removidos o menu duplicado de baú e o menu de mecanismos no contexto do Owlbear; permanece apenas um único menu de baú. A opção “mecanismos por hora” não existe mais; os artefatos legados de mecanismos ficam apenas por compatibilidade.
- **Baús v2**: o baú agora permite importar itens do inventário de um personagem da cena ou colar uma lista em lote (`Nome; quantidade; observação` ou JSON), editar cada item depois (nome, quantidade, observação), guardar moedas (PL, PO, PP, PC), cobrar/entregar quantidades escolhidas e **trancar/destrancar** o baú (jogadores não editam nem coletam enquanto trancado; o Mestre vê e edita tudo).
- **Régua de Viagem (km)**: nova ferramenta na barra do Owlbear. Arraste no mapa para medir a distância em km pela escala da grade, compare com o ritmo diário do grupo (16/24/32 km/dia, ou o ritmo/terreno da expedição ativa) e veja o tempo necessário, a chegada prevista no calendário Onairad, o terreno atravessado e os possíveis riscos (Picos, festivais perigosos, terreno muito difícil, passo forçado e chance de encontros/imprevistos por dia) — os riscos só aparecem para os jogadores quando o Mestre os ativa no painel da régua.
- **Terreno difícil em formas do pincel**: com o botão direito em uma forma desenhada com o pincel (PATH, SHAPE ou CURVE), o Mestre pode marcá-la como **Terreno difícil (×2/3)** ou **Terreno muito difícil (×1/2)**, ou remover a marcação. A forma recebe uma tonalidade visual e passa a reduzir o deslocamento e a afetar o tempo e os riscos calculados pela régua.

## Versão 0.17.0 — Magia arcana sem escolas/círculos, alfabetos canônicos e cálculo completo de fórmulas

- **Magias arcanas sem escola nem círculos**: o assistente e a ficha deixaram de classificar fórmulas por escola ou círculo. O que define a fórmula é o **alfabeto rúnico**, o **caminho/elemento** de cada sigilo, as runas, o tempo de conjuração e os parâmetros de efeito.
- **Alfabetos rúnicos selecionáveis**: **Ocidental Antigo** (−40 de dificuldade; até 2 sigilos por runa, máximo 3 sigilos e 3 runas), **Novo Arcano** (metade do tempo de escrita/memorização; até 3 sigilos por runa e 4 runas) e **Tradicional** (sem penalidade extra; até 3 sigilos por runa e 6 runas). O assistente aplica os limites e avisa quando a fórmula excede o alfabeto escolhido.
- **Caminhos, sigilos e níveis**: abas **Orgânico**, **Mineral** e **Elemental** com os elementos do livro, cada um com **nível de 1 a 5** e a porcentagem retirada da chance de sucesso (−40%, −50%, −65%, −80% e −90%), além de sigilo personalizado com caminho e nível.
- **Apenas 4 runas**: **Moldar**, **Mover**, **Aumentar** e **Diminuir**, com efeitos progressivos por quantidade (escala de Aumentar/Diminuir, escala de Moldar e velocidades de Mover).
- **Dificuldade, chance e PPD canônicos**: elemento principal com a maior penalidade, adicionais do mesmo Caminho pela metade arredondada para múltiplo de 5, de outro Caminho integrais, repetição do mesmo elemento a −5 por sigilo extra, penalidade por quantidade de runas (0/−15/−30/−50/−70/−90), bônus do alfabeto e tempo adicional (+20/+50/+80/+120/+200). A chance de conclusão é `Arcano + dificuldade final` entre 0% e 100%. O PPD total soma as tabelas de runas, tempo e sigilos.
- **Dano e ajustes de PPD**: o PPD por alvo/turno define a faixa da tabela de Dano por PPD Total; cada runa de **Aumentar** desloca uma faixa para baixo (cumulativo; a área dos sigilos não reduz PPD), múltiplos alvos dividem o PPD arredondando para baixo e dano contínuo divide o PPD pelos turnos máximos de sustentação.
- **Tempo, distância, área e duração do livro**: tempo mínimo de **5 s** + tempo adicional separado; distância **Toque** por padrão ou 9/18/36/72/144/288+ m por turno com runas de Mover; área/escala por sigilos ampliada pelas runas; duração **Indefinida** ou em **turnos**. Removidos os campos de gestos, palavras/alfabeto e manutenção/sustentação.
- **Custo em fórmulas e memorização**: custo por runas e sigilos (ex.: 18 sigilos + 6 runas = 890 fórmulas) e memorização a 1 fórmula/minuto, reduzida à metade no Novo Arcano.
- **Ficha, catálogo e guia arcano atualizados**: o registro da fórmula e a fórmula manual usam os novos campos (alfabeto, caminho, PPD, chance de conclusão, cálculo de PPD etc.); as fórmulas de referência do catálogo perderam círculo/escola e passaram a usar custo em fórmulas; o guia da Magia Arcana foi reescrito com as regras canônicas.

## Versão 0.16.0 — Guias de magia, assistente arcano, pactos reorganizados e salvamento sem token

- **Guias de magia estruturados**: as abas **Magia**, **Milagres** e **Pactos** ganharam um guia em painel colapsável com cartões curtos (quem pode conjurar, anatomia da fórmula, círculo/dificuldade/PPD, grimório e foco; fé/Graça, divindade, domínios, proibições, votos e tabu; patronos, afinidade, limite de rituais, pagamentos e efeitos escalonados). No **assistente de criação**, um passo dinâmico **Guias de Magia** aparece somente quando os feitos escolhidos liberam essas tradições (por exemplo, *Iniciado no Arcano* / *Arcano Menor*, *Servo dos Pactos* / *Servo do Pacto* ou *Iniciado dos Milagres*) e a revisão lista os guias desbloqueados.
- **Assistente de fórmula arcana**: novo modal em 6 passos (Identidade, Sigilos, Runas, Efeito e Parâmetros, Dificuldade/PPD/Custo e Revisão) aberto pelos botões **✦ Assistente de Fórmula** na aba Magia. Sugere dificuldade e PPD iniciais a partir da quantidade de sigilos e runas (editáveis), monta o texto da fórmula e grava a magia como `Arcana` com todos os campos do grimório (escola, círculo, alfabeto, alcance, área, duração, dano, resistência, componentes, gestos, palavras, manutenção, requisitos, limites, fonte e notas).
- **Aba Pactos reorganizada**: visões **Patronos & Rituais**, **Sem patrono** (quando existem pactos antigos sem vínculo) e **Usurpação**; KPIs no topo; cartões de patrono com cabeçalho compacto, identidade e pagamentos/cláusulas em painéis colapsáveis; rituais com cabeçalho, chips de categoria/nível/estado, efeito pactual separado em **Categoria**, **Pagamento por nível do patrono** e **Efeito escalonado** (com o nível atual destacado) e texto original em `<details>`; catálogo de pactos do livro dentro de `<details>`.
- **Salvamento instantâneo de fichas de grupo sem token**: o jogador salva localmente na hora (com debounce), guarda a cópia no cache local de grupos, avisa o Mestre por broadcast (`saved-sheet-sync`) para que ele consolide a metadata da sala e atualize as cópias na cena, e envia o backup ao GitHub pelo backend. O Mestre continua salvando a metadata diretamente; o jogador não precisa (nem pode) reescrever a metadata da sala.
- **Backup incremental no GitHub pelo backend**: novo endpoint `POST /api/group-member-backup` que lê o manifesto `backups/grupos/<slug>-<id>/grupo.json`, faz merge apenas do integrante alterado e grava o arquivo do integrante + manifesto em um único commit; se o manifesto ainda não existir, monta o backup inicial do grupo com os demais integrantes enviados pelo cliente (`fallbackMembers`). O helper de commit tenta novamente até 3 vezes quando a branch muda durante o salvamento (corridas entre Mestre e jogadores). O endpoint `/api/group-backup` passou a usar o mesmo helper.
- **Fila de backups pendentes**: quando o backend ou o GitHub falha, a ficha continua salva localmente e o backup entra em uma fila persistida em `localStorage` (`cicatrizes_pending_group_backups_v1`), reenviada ao voltar a conexão (`online`), na carga inicial e em tentativas periódicas.
- **Backend Render**: é necessário reimplantar o serviço para expor `POST /api/group-member-backup`; até lá, os backups de grupo de jogadores ficam na fila local e o backup individual em `backups/fichas-jogadores/` continua funcionando.

## Versão 0.12.0 — Feitos Normais com marcos e Perícias por último

- **Feitos Normais no assistente**: novo passo **Feitos Normais** (entre Marcos e Equipamento) para escolher feitos do catálogo descontando os marcos ganhos. O custo e os pré-requisitos vêm do catálogo (Manual — Feitos e Marcos / Comprando Feitos); o gasto é descontado dos marcos concedidos pelo arquétipo e apenas as sobras ficam registradas na ficha.
  - **Marcos**: preenchidos automaticamente conforme o arquétipo e editáveis (por exemplo, para converter Marcos Livres); o passo mostra ganhos, gastos em Feitos Normais e sobras.
  - **Pagamento e Marcos Livres**: Marcos Livres cobrem automaticamente a falta de qualquer tipo de marco; feitos com mais de uma forma de pagamento (ex.: "1 Marco de Combatente ou 1 Marco de Batedor") permitem escolher com qual marco pagar.
  - **Pré-requisitos**: feitos/arquétipos/atributos mínimos são conferidos automaticamente (✓/✗ no cartão e avisos na Revisão); requisitos narrativos ou não catalogados pedem confirmação do Mestre. Feitos sem marcos suficientes ficam bloqueados e a criação é impedida até ajustar a seleção.
  - **Revisão**: novos cartões **Feitos Normais** e **Marcos Restantes** (ganhos, gastos e sobras).
- **Assistente de Criação em 10 passos** (Identidade, Raça e sub-raça, Atributos, Arquétipo, Feitos Iniciais, Marcos, Feitos Normais, Equipamento, Perícias e Revisão): as **Perícias** são o último passo de escolha, imediatamente antes da Revisão. Trabalha em um rascunho novo, permite navegar pelas etapas já visitadas e só substitui a ficha atual ao clicar em **Criar Ficha** na revisão; cancelar/fechar preserva a ficha existente.
  - **+ Nova Ficha**: o botão pergunta como a ficha deve ser criada — **Usar o assistente de criação**, **Criar ficha em branco** ou **Cancelar** (mantém a ficha atual). A Linha do Tempo e o arquivo `timeline.html` foram removidos.
  - **Atributos**: mínimos e máximos raciais, 130 pontos (+20 para Humanos), custo 1:1 até 50 e 2:1 de 51 a 100, com derivados parciais.
  - **Arquétipo detalhado**: descrição dos 8 arquétipos, Feitos Iniciais de Arquétipo, marcos concedidos e os Kits de Combate conforme o Manual de regras (Cicatrizes v0.9).
  - **Feitos Iniciais**: 3 (+1 para Humanos), sendo pelo menos 1 de Dinheiro (Camponês, Cidadão ou Nobre) com rolagem de moedas iniciais; busca no catálogo de Feitos Iniciais e suporte ao feito **Mestre dos Arquétipos** (+1 Feito de Arquétipo).
  - **Equipamento**: escolha do Kit de Combate com opções filtradas por família de arma, categoria de armadura e preço em PO; seleção de itens do catálogo; **Equipamento Improvável** do Ocultista com orçamento igual ao dinheiro inicial; itens gerais livres. A primeira armadura e o primeiro escudo escolhidos já são aplicados em Defesa/RD.
  - **Perícias**: 27 perícias fixas + ofícios, armas e escudos com 150 PPP + 2 por ponto de EDU (+20 de Herdeiro de Ofício), máximo inicial de 60% antes de efeitos e custo 1:1 até 50 / 2:1 depois; armas e escudos do kit já entram como perícias para receber pontos.
  - **Revisão**: resumo completo, derivados e avisos (pontos não distribuídos, feito de dinheiro, kit incompleto, feitos sem marcos etc.) antes de criar a ficha.
- **Bandeja de Dados** (botão ⚄ Bandeja): rola d4, d6, d8, d10, d12, d20 e d100 com quantidade (1–50) e modificador, ou qualquer fórmula livre no formato `2d6+3`. Guarda as últimas 20 rolagens no navegador com botão **Repetir** e permite escolher se a rolagem é registrada na mesa (histórico da sala, transmissão e Discord) ou apenas local.
- **Modo compacto** (botão ▦): reduz espaçamentos, ícones e textos de apoio da ficha para caber melhor em popovers pequenos; a preferência fica salva no navegador.
- **Prévia de impressão / PDF** (botão 🖨): gera localmente uma ficha A4 completa (resumo, atributos, perícias, ofícios, combate, cicatrizes, feitos, magias, inventário, montaria e anotações) em um iframe isolado, com botão **Imprimir / Salvar em PDF** e suporte a Ctrl+P.
- Os manifestos da raiz e de `public/` apontam para a mesma versão (`0.12.0`). O workflow de publicação e validação continua em `.github/workflows/deploy.yml`; pull requests executam o build, sem publicar no Pages.
- O `base: "./"` do Vite mantém os bundles acessíveis no caminho de projeto do GitHub Pages e no popover do Owlbear Rodeo. O Bônus de Dano segue as faixas do manual, incluindo o ajuste de porte e o bônus de TAM dos Colossos do Povo Pedra.

Para publicar, o GitHub Pages deve estar configurado para usar **GitHub Actions**. Cadastre a extensão no Owlbear com o manifesto em `https://rosaalvesfabricio-stack.github.io/Fichas-cicatrizes/manifest.json`.


## Integração de rolagens com Discord (Render + webhook)

A extensão envia as rolagens para um backend hospedado no Render. O backend encaminha os resultados ao Discord usando um webhook armazenado como variável secreta. A URL do webhook nunca é colocada no código da extensão.

1. Crie um webhook no canal do Discord (Editar canal > Integrações > Webhooks > Novo Webhook) e copie a URL.
2. No Render, crie um Web Service conectado a este repositório.
3. Configure Root Directory como `backend`, Build Command como `npm install` e Start Command como `npm start`.
4. Adicione `DISCORD_WEBHOOK_URL` como variável secreta com a URL copiada do Discord.
5. Adicione `ALLOWED_ORIGINS` com `https://rosaalvesfabricio-stack.github.io`.
6. Publique o serviço e copie o endereço `https://...onrender.com`.
7. No Owlbear, abra Configurações (⚙), cole o endereço do serviço, clique em Testar Conexão e depois em Salvar Endereço.

O backend oferece `GET /health`, `POST /api/roll`, `POST /api/image-proxy` (retorna `{ ok, mime, bytes, dataUrl }`) e `GET /api/image-proxy?url=...` (devolve a imagem diretamente com CORS liberado, usado como `image.url` dos tokens do bestiário). Não é necessário criar um bot nem convidá-lo para o servidor.

**Segurança:** não coloque a URL do webhook no GitHub ou na extensão. O backend aplica validação básica dos dados e limite simples de requisições por IP; no plano gratuito do Render, o serviço pode adormecer após inatividade, causando demora na primeira rolagem.

## Salvar fichas NPC no bestiário pelo painel do Mestre

A aba Mestre permite selecionar um único token NPC no mapa e gravar uma cópia completa da ficha em `public/fichas/inimigos/`. O salvamento não altera a ficha do token. Novas fichas aparecem também no seletor de importação do bestiário.

Configure no Render, em Environment:
- `GITHUB_TOKEN`: Fine-grained Personal Access Token com acesso somente a este repositório e permissão **Contents: Read and write**.
- `BESTIARY_UPLOAD_KEY`: chave aleatória longa (recomendado 32 caracteres ou mais), criada por você. Ela protege o endpoint de gravação.
- `GITHUB_REPOSITORY`: `rosaalvesfabricio-stack/Fichas-cicatrizes`.

Depois, na extensão, abra Configurações e informe a URL do backend Render e a mesma `BESTIARY_UPLOAD_KEY`. **Não coloque o valor de `GITHUB_TOKEN` na extensão**; ele deve permanecer exclusivamente no Render. A chave de autorização da extensão é diferente do token do GitHub.

O endpoint de gravação aceita apenas fichas classificadas como NPC. O endpoint lista e carrega fichas do repositório para o seletor de importação. O endpoint `POST /api/image-proxy` recebe `{ "url": "https://..." }` e responde `{ "ok": true, "mime": "...", "dataUrl": "data:image/...;base64,..." }`; o `GET /api/image-proxy?url=...` devolve a imagem original com `Access-Control-Allow-Origin: *` para ser usada diretamente como `image.url` do token (o Owlbear rejeita data URLs nesse campo). O `GET /api/bestiary/:id/portrait-image` serve os bytes de um retrato salvo como data URL na ficha do bestiário.


## Backup automático das fichas de jogadores

Quando um jogador abre e edita sua própria ficha pela aba **Grupo**, a extensão sincroniza a alteração com os grupos salvos e envia uma cópia ao backend. O backend grava/atualiza `backups/fichas-jogadores/<id-do-integrante>.json` no GitHub. Cada atualização gera um commit, preservando as versões anteriores no histórico do Git.

O backend usa o `GITHUB_TOKEN` configurado como variável secreta no Render; esse token nunca é enviado à extensão. O Mestre compartilha a URL do backend com a sala ao salvá-la nas Configurações. O endpoint de backup aceita apenas fichas do tipo Jogador, tem limite por IP e grava somente na pasta de backups. Na v0.16.0, ao salvar uma ficha de grupo sem token, o jogador também chama `POST /api/group-member-backup` para atualizar seu arquivo dentro do grupo no GitHub (merge feito pelo backend) e avisa o Mestre por broadcast para consolidar a metadata da sala; se o backend falhar, o envio fica em fila local para nova tentativa.


## Backup completo de grupos no GitHub

Ao salvar ou atualizar um grupo, a extensão cria um backup versionado em `backups/grupos/<nome-do-grupo>-<id>/`. Cada grupo contém `grupo.json` (manifesto com o nome do grupo e a lista de integrantes) e uma pasta `personagens/` com um JSON individual para cada integrante. Cada arquivo individual inclui nome do personagem, nome do jogador, ficha completa e os dados do token, incluindo referências de imagem/retrato e metadados. A edição de uma ficha integrante também atualiza os backups de todos os grupos que contêm aquele personagem. Todos os arquivos de uma atualização são gravados em um único commit Git.
