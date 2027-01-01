# Cicatrizes — Extensão Oficial para Owlbear Rodeo 2

Extensão completa da **Ficha do Mercenário** para o sistema de RPG **Cicatrizes (v0.9)** no Owlbear Rodeo 2.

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

O backend oferece `GET /health` e `POST /api/roll`. Não é necessário criar um bot nem convidá-lo para o servidor.

**Segurança:** não coloque a URL do webhook no GitHub ou na extensão. O backend aplica validação básica dos dados e limite simples de requisições por IP; no plano gratuito do Render, o serviço pode adormecer após inatividade, causando demora na primeira rolagem.

## Salvar fichas NPC no bestiário pelo painel do Mestre

A aba Mestre permite selecionar um único token NPC no mapa e gravar uma cópia completa da ficha em `public/fichas/inimigos/`. O salvamento não altera a ficha do token. Novas fichas aparecem também no seletor de importação do bestiário.

Configure no Render, em Environment:
- `GITHUB_TOKEN`: Fine-grained Personal Access Token com acesso somente a este repositório e permissão **Contents: Read and write**.
- `BESTIARY_UPLOAD_KEY`: chave aleatória longa (recomendado 32 caracteres ou mais), criada por você. Ela protege o endpoint de gravação.
- `GITHUB_REPOSITORY`: `rosaalvesfabricio-stack/Fichas-cicatrizes`.

Depois, na extensão, abra Configurações e informe a URL do backend Render e a mesma `BESTIARY_UPLOAD_KEY`. **Não coloque o valor de `GITHUB_TOKEN` na extensão**; ele deve permanecer exclusivamente no Render. A chave de autorização da extensão é diferente do token do GitHub.

O endpoint de gravação aceita apenas fichas classificadas como NPC. O endpoint lista e carrega fichas do repositório para o seletor de importação.


## Backup automático das fichas de jogadores

Quando um jogador abre e edita sua própria ficha pela aba **Grupo**, a extensão sincroniza a alteração com os grupos salvos e envia uma cópia ao backend. O backend grava/atualiza `backups/fichas-jogadores/<id-do-integrante>.json` no GitHub. Cada atualização gera um commit, preservando as versões anteriores no histórico do Git.

O backend usa o `GITHUB_TOKEN` configurado como variável secreta no Render; esse token nunca é enviado à extensão. O Mestre compartilha a URL do backend com a sala ao salvá-la nas Configurações. O endpoint de backup aceita apenas fichas do tipo Jogador, tem limite por IP e grava somente na pasta de backups. Na v0.16.0, ao salvar uma ficha de grupo sem token, o jogador também chama `POST /api/group-member-backup` para atualizar seu arquivo dentro do grupo no GitHub (merge feito pelo backend) e avisa o Mestre por broadcast para consolidar a metadata da sala; se o backend falhar, o envio fica em fila local para nova tentativa.


## Backup completo de grupos no GitHub

Ao salvar ou atualizar um grupo, a extensão cria um backup versionado em `backups/grupos/<nome-do-grupo>-<id>/`. Cada grupo contém `grupo.json` (manifesto com o nome do grupo e a lista de integrantes) e uma pasta `personagens/` com um JSON individual para cada integrante. Cada arquivo individual inclui nome do personagem, nome do jogador, ficha completa e os dados do token, incluindo referências de imagem/retrato e metadados. A edição de uma ficha integrante também atualiza os backups de todos os grupos que contêm aquele personagem. Todos os arquivos de uma atualização são gravados em um único commit Git.
