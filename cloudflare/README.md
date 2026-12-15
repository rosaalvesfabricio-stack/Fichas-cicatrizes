# Cloudflare Worker — Discord Cicatrizes

## Publicação
1. Crie um Worker em Cloudflare > Workers & Pages.
2. Cole o conteúdo de `worker.js` no editor e publique.
3. Em Settings > Variables and Secrets, adicione:
   - `DISCORD_WEBHOOK_URL` como **Secret** (URL completa do webhook).
   - `ALLOWED_ORIGINS` como variável de texto: `https://rosaalvesfabricio-stack.github.io`.
4. Use a URL `https://NOME-DO-WORKER.SEU-USUARIO.workers.dev` na configuração Discord da extensão.

## Rotas
- `GET /health`: verificação usada pelo botão Testar Conexão.
- `POST /api/roll`: recebe os mesmos campos de rolagem enviados atualmente pela extensão.

## Segurança
A URL do webhook só existe como Secret no Worker. Não a coloque no código da extensão, em variáveis Vite ou no GitHub.
CORS não impede chamadas feitas fora do navegador. Configure uma regra de Rate Limiting no painel Cloudflare para limitar `POST /api/roll` e reduzir spam/abuso. A regra deve considerar o IP de origem e retornar bloqueio após um limite adequado à sua mesa.
