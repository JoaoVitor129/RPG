# Arquitetura

- **Aplicação** — React e HashRouter. Rotas estáticas funcionam em subcaminhos do GitHub Pages com base relativa do Vite.
- **Domínio** — Campanhas são agregados com IDs locais para registros internos. Os vínculos entre conteúdo são resolvidos sempre na campanha ativa. Contexto da mesa, sessão e dados de exemplo vivem no agregado.
- **Banco** — Dexie e IndexedDB persistem agregados. O repositório usa transações de leitura e escrita nas alterações. A versão 2 acrescenta os campos de fichas, itens e histórico em uma migração transacional. O marcador do seed garante que excluir a campanha inicial não a recrie.
- **Estado** — Zustand coordena a campanha ativa, as mutações e o feedback da UI. O banco é a fonte de verdade. Apenas preferências de interface usam localStorage.
- **Transferência** — A aplicação exporta o envelope JSON v2 e aceita v1. Importações e duplicações recebem um novo ID de campanha. Capas, retratos e imagens de itens raster viajam com o arquivo.
- **Apresentação** — BroadcastChannel sincroniza evidências reveladas, rolagens públicas e tela escura. O contrato público é explícito e a janela compartilha o perfil do navegador.
- **Conteúdo** — Seeds fora dos componentes. Templates são criados a partir do seed ou de uma campanha vazia. Arte provisória original e local.
- **Regras** — O motor de dados é independente da interface e usa Web Crypto. Os testes podem receber uma fonte determinística. Recursos são ajustados em transações com limites da ficha. O Enigma no cadastro muda os efeitos ativos sem alterar os PV de referência. As instâncias de combate pertencem à Fase 3.
