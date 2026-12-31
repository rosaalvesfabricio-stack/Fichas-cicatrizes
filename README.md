# Cicatrizes — Extensão Oficial para Owlbear Rodeo 2

Extensão completa da **Ficha do Mercenário** para o sistema de RPG **Cicatrizes (v0.9)** no Owlbear Rodeo 2.

## Versão 0.10.0 — Ferramentas de mesa

- **Bandeja de Dados** (botão ⚄ Bandeja): rola d4, d6, d8, d10, d12, d20 e d100 com quantidade (1–50) e modificador, ou qualquer fórmula livre no formato `2d6+3`. Guarda as últimas 20 rolagens no navegador com botão **Repetir** e permite escolher se a rolagem é registrada na mesa (histórico da sala, transmissão e Discord) ou apenas local.
- **Assistente de Criação** (botão ✦ Assistente): fluxo em 4 passos — Identidade, Raça e sub-raça, Atributos e Revisão. Trabalha em um rascunho e só grava na ficha ao clicar em **Aplicar na Ficha**. Aplica mínimos e passivos raciais e mostra os pontos investidos acima do mínimo racial; o limite total de pontos da campanha continua sendo definido pelo Mestre.
- **Modo compacto** (botão ▦): reduz espaçamentos, ícones e textos de apoio da ficha para caber melhor em popovers pequenos; a preferência fica salva no navegador.
- **Prévia de impressão / PDF** (botão 🖨): gera localmente uma ficha A4 completa (resumo, atributos, perícias, ofícios, combate, cicatrizes, feitos, magias, inventário, montaria e anotações) em um iframe isolado, com botão **Imprimir / Salvar em PDF** e suporte a Ctrl+P.
- **Linha do Tempo de Filly** (botão 📜): abre `timeline.html`, página autocontida publicada junto com a extensão, em uma janela do Owlbear (`OBR.modal.open`) ou nova aba no modo local.
- Os manifestos da raiz e de `public/` agora apontam para a mesma versão (`0.10.0`); antes o manifesto publicado em `dist/` estava defasado em relação ao da raiz. O workflow de publicação e validação continua em `.github/workflows/deploy.yml`; pull requests executam o build, sem publicar no Pages.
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

O backend usa o `GITHUB_TOKEN` configurado como variável secreta no Render; esse token nunca é enviado à extensão. O Mestre compartilha a URL do backend com a sala ao salvá-la nas Configurações. O endpoint de backup aceita apenas fichas do tipo Jogador, tem limite por IP e grava somente na pasta de backups.


## Backup completo de grupos no GitHub

Ao salvar ou atualizar um grupo, a extensão cria um backup versionado em `backups/grupos/<nome-do-grupo>-<id>/`. Cada grupo contém `grupo.json` (manifesto com o nome do grupo e a lista de integrantes) e uma pasta `personagens/` com um JSON individual para cada integrante. Cada arquivo individual inclui nome do personagem, nome do jogador, ficha completa e os dados do token, incluindo referências de imagem/retrato e metadados. A edição de uma ficha integrante também atualiza os backups de todos os grupos que contêm aquele personagem. Todos os arquivos de uma atualização são gravados em um único commit Git.
