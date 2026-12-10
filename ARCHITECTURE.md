# Arquitetura

- **Aplicação** — React e HashRouter. Rotas estáticas funcionam em subcaminhos do GitHub Pages com base relativa do Vite.
- **Domínio** — Campanhas são agregados com IDs locais para registros internos. Os vínculos entre conteúdo são resolvidos sempre na campanha ativa. Contexto da mesa, sessão e dados de exemplo vivem no agregado.
- **Banco** — Dexie e IndexedDB persistem agregados. A versão 5 migra os marcadores da planta legada para mapas editáveis e organiza evidências e revelações num quadro inicial. As transações de campanha mantêm consistentes recursos e históricos. O marcador do seed garante que excluir a campanha inicial não a recrie.
- **Estado** — Zustand coordena a campanha ativa, as mutações e o feedback da UI. O banco é a fonte de verdade. Apenas preferências de interface usam localStorage.
- **Transferência** — A aplicação exporta JSON v5 e aceita v1 a v4. Importações e duplicações recebem um novo ID de campanha. Imagens, anexos e trilhas viajam com o arquivo.
- **Apresentação** — BroadcastChannel sincroniza evidências reveladas, rolagens públicas, iniciativa, textos marcados para leitura, medidores públicos e tela escura. As anotações e as consequências privadas ficam no agregado do mestre. Anexos autorizados passam por uma tabela separada no IndexedDB.
- **Mapas e quadro** — React Konva mantém viewport e arraste independentes das posições persistidas. As áreas de neblina se sobrepõem em ordem. A projeção achata o mapa e a neblina em uma imagem e inclui só elementos públicos descobertos. O quadro projeta um modelo separado que omite segredos, nós privados e conexões com extremos ocultos.
- **Conteúdo** — Seeds fora dos componentes. Templates são criados a partir do seed ou de uma campanha vazia. Arte provisória original e local.
- **Regras** — O motor de dados é independente da interface e usa Web Crypto. O combate guarda uma instância independente por participante, usa transições puras de turno e persiste checkpoints para desfazer ações. A resolução do Enigma controla efeitos da instância. O encerramento pode transportar o saldo de recursos de agentes para as fichas, inclusive quando estas receberam ajustes durante o encontro.
