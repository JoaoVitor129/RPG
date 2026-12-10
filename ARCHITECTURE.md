# Arquitetura

- **Aplicação** — React e HashRouter. Rotas estáticas funcionam em subcaminhos do GitHub Pages com base relativa do Vite.
- **Domínio** — Campanhas são agregados com IDs locais para registros internos. Os vínculos entre conteúdo são resolvidos sempre na campanha ativa. Contexto da mesa, sessão e dados de exemplo vivem no agregado.
- **Banco** — Dexie e IndexedDB persistem agregados. O repositório usa transações de leitura e escrita nas alterações. O seed tem um marcador persistente inserido na mesma transação, de modo que excluir a campanha inicial não a recria.
- **Estado** — Zustand coordena a campanha ativa, as mutações e o feedback da UI. O banco é a fonte de verdade. Apenas preferências de interface usam localStorage.
- **Transferência** — O formato JSON tem envelope versionado e validação. Importações e duplicações recebem um novo ID de campanha, inclusive quando o ID importado conflita. Capas enviadas são incorporadas ao registro como data URLs raster e viajam com o arquivo.
- **Apresentação** — A Fase 1 disponibiliza uma projeção dedicada de evidência ou tela escura com BroadcastChannel. O contrato público só contém título e descrição públicos. O modo local compartilha o perfil do navegador.
- **Conteúdo** — Seeds fora dos componentes. Templates são criados a partir do seed ou de uma campanha vazia. Arte provisória original e local.
- **Regras** — A estimativa de VD, os NEX e o contexto de partida são configuráveis. O Ceifador e os medidores são homebrew. A rolagem rápida cobre expressões aritméticas simples. O motor de testes de perícia e combate é escopo das fases seguintes.
