# Arquitetura

- **Aplicação** — React e HashRouter. Rotas estáticas funcionam em subcaminhos do GitHub Pages com base relativa do Vite.
- **Domínio** — Campanhas são agregados com IDs locais para registros internos. Os vínculos entre conteúdo são resolvidos sempre na campanha ativa. Contexto da mesa, sessão e dados de exemplo vivem no agregado.
- **Banco** — Dexie e IndexedDB persistem agregados. A versão 3 migra as evidências e adiciona o estado de combate. As transações de campanha mantêm consistentes recursos, histórico e encerramento. O marcador do seed garante que excluir a campanha inicial não a recrie.
- **Estado** — Zustand coordena a campanha ativa, as mutações e o feedback da UI. O banco é a fonte de verdade. Apenas preferências de interface usam localStorage.
- **Transferência** — A aplicação exporta JSON v3 e aceita v1 e v2. Importações e duplicações recebem um novo ID de campanha. Imagens e anexos viajam com o arquivo.
- **Apresentação** — BroadcastChannel sincroniza evidências reveladas, rolagens públicas, iniciativa e tela escura. O contrato público da iniciativa tem nomes, valores e indicação de quem está em turno. Anexos autorizados passam por uma tabela separada no IndexedDB.
- **Conteúdo** — Seeds fora dos componentes. Templates são criados a partir do seed ou de uma campanha vazia. Arte provisória original e local.
- **Regras** — O motor de dados é independente da interface e usa Web Crypto. O combate guarda uma instância independente por participante, usa transições puras de turno e persiste checkpoints para desfazer ações. A resolução do Enigma controla efeitos da instância. O encerramento pode transportar o saldo de recursos de agentes para as fichas, inclusive quando estas receberam ajustes durante o encontro.
