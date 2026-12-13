# Cicatrizes — Extensão Oficial para Owlbear Rodeo 2

Extensão completa da **Ficha do Mercenário** para o sistema de RPG **Cicatrizes (v0.9)** no Owlbear Rodeo 2.

## Versão 0.9.4

- A aba de inventário inclui uma lista aberta de itens do manual, com busca e filtros por tipo; armas, armaduras e escudos têm campos e traços próprios.
- Bônus raciais são sincronizados com a raça e a sub-raça. Dados locais das versões v0.9.2 e v0.9.3 são preservados na migração.
- O workflow de publicação e validação fica em `.github/workflows/deploy.yml`; pull requests executam o build, sem publicar no Pages.
- Os manifestos da raiz e de `public/` apontam para os recursos publicados em `https://rosaalvesfabricio-stack.github.io/Fichas-cicatrizes/`. O `base: "./"` do Vite mantém os bundles acessíveis no caminho de projeto do GitHub Pages e no popover do Owlbear Rodeo.
- O ícone do menu contextual do Owlbear é resolvido relativamente à URL da extensão, então também funciona no caminho de projeto do Pages.
- O Bônus de Dano segue as faixas do manual, incluindo o ajuste de porte e o bônus de TAM dos Colossos do Povo Pedra.

Para publicar, o GitHub Pages deve estar configurado para usar **GitHub Actions**. Cadastre a extensão no Owlbear com o manifesto em `https://rosaalvesfabricio-stack.github.io/Fichas-cicatrizes/manifest.json`.
