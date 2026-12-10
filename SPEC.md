# SPEC — A Última Colheita | Central do Mestre

## 1. Objetivo

Desenvolver uma aplicação web simples para auxiliar o mestre durante a campanha de Ordem Paranormal RPG "A Última Colheita".

A aplicação deverá funcionar como uma ferramenta de consulta e apresentação de evidências durante as sessões de investigação.

O foco é permitir que o mestre navegue pelo mapa da cidade, consulte as pistas disponíveis em cada estabelecimento e apresente as imagens das evidências aos jogadores.

A aplicação deverá ser hospedada gratuitamente no GitHub Pages.

Priorizar simplicidade, facilidade de utilização e agilidade durante as sessões.

## 2. Reutilização dos materiais existentes

Utilizar exclusivamente os materiais já produzidos para a campanha:

- Mapa diurno de Santa Aurora.
- Mapa noturno de Santa Aurora.
- Imagens individuais das pistas.
- PDF do mestre.
- PDF dos jogadores.

### Regras obrigatórias

- Não gerar novas imagens.
- Não substituir as imagens existentes.
- Não utilizar imagens de bancos de imagens.
- Não redesenhar o mapa.
- Não modificar a estética das pistas.
- Não utilizar inteligência artificial para gerar assets.
- Preservar a resolução e a proporção das imagens originais.
- Reaproveitar os arquivos existentes no repositório.

Antes de iniciar a implementação, identificar todos os assets disponíveis e relacioná-los com os respectivos locais e pistas.

Caso alguma imagem não seja encontrada, registrar a pendência e apresentar uma indicação discreta de imagem indisponível.

Os PDFs deverão ser utilizados como fonte de verdade para as informações da campanha.

## 3. Tecnologias

Utilizar:

- React.
- TypeScript.
- Vite.
- Tailwind CSS.
- React Router com HashRouter.
- Lucide React para ícones.
- JSON ou TypeScript para armazenamento dos dados.

A aplicação deverá ser completamente estática.

Não utilizar backend, banco de dados, autenticação, serviços externos ou APIs pagas.

Utilizar localStorage apenas para persistir as preferências do mestre e as pistas marcadas como descobertas.

Caso o repositório já possua uma estrutura funcional compatível, priorizar seu reaproveitamento.

## 4. Identidade visual

Manter uma estética inspirada em Ordem Paranormal RPG, com aparência de um painel de investigação sobrenatural.

Características:

- Interface escura.
- Tons de preto, cinza e vermelho.
- Texturas discretas.
- Tipografia temática nos títulos.
- Informações facilmente legíveis.
- Elementos ocultistas discretos.
- Destaque para as imagens originais da campanha.

Paleta sugerida:

- Fundo principal: #121214.
- Fundo secundário: #1B1B1F.
- Superfícies: #242428.
- Bordas: #393439.
- Vermelho principal: #A52D35.
- Vermelho de destaque: #C94B4B.
- Texto principal: #E8E3DB.
- Texto secundário: #A6A1AA.

Evitar animações excessivas, menus complexos e elementos que ocupem espaço desnecessariamente.

## 5. Navegação

A aplicação deverá possuir somente duas abas principais:

- Mapa.
- Pistas.

O cabeçalho deverá apresentar:

- Título: A Última Colheita.
- Subtítulo: Central do Mestre.
- Menu de navegação.
- Botão para tela cheia.

Rotas:

- /#/mapa
- /#/pistas

A página inicial deverá ser o mapa.

Não criar páginas adicionais de gerenciamento.

## 6. Aba Mapa

### 6.1 Objetivo

Utilizar o mapa de Santa Aurora como principal ferramenta de navegação da investigação.

O mestre deverá conseguir clicar diretamente nos locais da cidade e consultar as informações e evidências disponíveis.

### 6.2 Exibição do mapa

Utilizar as duas imagens originais já produzidas:

- Santa Aurora durante o dia.
- Santa Aurora durante a noite.

Disponibilizar um seletor simples para alternar entre dia e noite.

O mapa deverá ocupar a maior parte da área disponível na tela.

Implementar:

- Zoom.
- Movimentação do mapa.
- Restaurar enquadramento.
- Tela cheia.
- Locais clicáveis.
- Identificação dos locais ao passar o mouse.

A troca entre os mapas deverá preservar o local selecionado e, quando possível, o enquadramento atual.

### 6.3 Legenda

Não adicionar uma legenda extensa na lateral do mapa.

Caso seja necessário complementar as identificações presentes na imagem original, utilizar uma legenda compacta abaixo do mapa.

Não modificar permanentemente a imagem para inserir marcadores ou legendas.

Os elementos interativos deverão ser implementados como uma camada sobreposta ao mapa original.

### 6.4 Locais interativos

Cadastrar os locais existentes no mapa e nos materiais da campanha.

Locais previstos:

- Entrada da cidade.
- Praça central.
- Lanchonete Boa Safra.
- Oficina do Elias.
- Pousada Primavera.
- Delegacia.
- Prefeitura.
- Capela.
- Cemitério.
- Casa abandonada do fundador.
- Pomar Valença.
- Árvore ancestral.

Validar essa relação com o mapa original e os PDFs antes de cadastrar os locais.

Não inventar estabelecimentos adicionais.

Utilizar coordenadas percentuais relativas às dimensões da imagem.

Permitir coordenadas independentes para os mapas diurno e noturno, caso necessário.

Os marcadores deverão ser discretos e não esconder elementos importantes da ilustração.

### 6.5 Seleção de um local

Ao clicar em um local, abrir um painel lateral direito contendo:

- Nome do local.
- Descrição breve.
- NPCs presentes, apenas como informação narrativa.
- Informações exclusivas do mestre.
- Eventos relevantes.
- Lista de pistas disponíveis.
- Testes necessários para encontrar cada pista.
- DT dos testes, quando aplicável.
- Consequências de falha, quando descritas no PDF.

O painel deverá possuir um botão para fechar e retornar ao mapa.

Em dispositivos móveis, o painel poderá ser apresentado como modal.

### 6.6 Pistas relacionadas ao local

Cada pista deverá ser apresentada como um item clicável contendo:

- Miniatura da imagem original.
- Nome da pista.
- Identificação da evidência.
- Status de descoberta.

Ao clicar na pista, abrir sua imagem em tela cheia.

Permitir marcar uma pista como descoberta.

Uma pista descoberta deverá continuar disponível para consulta.

Uma mesma evidência poderá estar associada a mais de um local.

### 6.7 Exemplo de utilização

1. Os jogadores decidem investigar a Oficina do Elias.
2. O mestre clica na oficina no mapa.
3. O painel apresenta as informações do estabelecimento.
4. O mestre consulta as pistas e os testes necessários.
5. Os jogadores encontram os registros da oficina.
6. O mestre clica na imagem da evidência.
7. A imagem é exibida em tela cheia.
8. Ao fechar a imagem, o mestre retorna ao painel da oficina.

Esse fluxo deverá funcionar com o menor número possível de cliques.

## 7. Aba Pistas

### 7.1 Objetivo

Disponibilizar acesso rápido a todas as evidências da campanha, independentemente do local em que são encontradas.

### 7.2 Galeria

Criar uma galeria de pistas utilizando as imagens originais já produzidas.

Cada card deverá apresentar:

- Miniatura.
- Identificação.
- Nome da pista.
- Local onde pode ser encontrada.
- Categoria.
- Status de descoberta.

Disponibilizar:

- Busca por nome.
- Busca pelo identificador da pista.
- Filtro por local.
- Filtro por categoria.
- Filtro por pistas descobertas.
- Filtro por pistas não descobertas.
- Botão para limpar filtros.

Categorias sugeridas:

- Fotografias.
- Documentos.
- Diários.
- Registros.
- Mensagens.
- Jornais.
- Mapas.
- Manuscritos.

### 7.3 Evidências da campanha

Cadastrar as evidências utilizando as imagens já existentes:

| ID | Evidência |
|---|---|
| P01 | Cartaz de desaparecimento de Lucas e Camila |
| P02 | Cartaz de desaparecimento de Rafael |
| P03 | Últimas mensagens de Rafael |
| P04 | Fotografia dos quatro fundadores de 1926 |
| P05 | Diário do investigador |
| P06 | Registros da oficina |
| P07 | Registros policiais |
| P08 | Fotografia do espantalho |
| P09 | Jornal antigo sobre a grande seca |
| P10 | Diário de Augusto Valença |
| P11 | Livro de sacrifícios |
| P12 | Manuscrito ocultista |
| P13 | Mapa antigo de Santa Aurora |
| P14 | Panfleto da Festa da Colheita |

Validar os nomes e a relação das evidências com os materiais existentes.

Não gerar imagens para substituir arquivos ausentes.

### 7.4 Informações exclusivas do mestre

Cada pista deverá possuir informações complementares para consulta:

- Onde pode ser encontrada.
- Como pode ser encontrada.
- Perícia necessária.
- DT.
- Informação revelada.
- Relação com outras pistas.
- Consequência de falha.
- Transcrição do documento, quando disponível.

Essas informações deverão ser obtidas dos PDFs.

Não inventar informações ausentes nos materiais.

As informações exclusivas do mestre não deverão aparecer no modo apresentação.

## 8. Visualizador de pistas

### 8.1 Objetivo

Permitir que o mestre apresente as imagens das evidências aos jogadores de maneira rápida, sem revelar informações secretas.

O mesmo componente deverá ser utilizado na aba Mapa e na aba Pistas.

### 8.2 Comportamento

Ao clicar em uma pista:

- Abrir um visualizador ocupando toda a tela.
- Utilizar fundo preto.
- Centralizar a imagem original.
- Preservar a proporção da imagem.
- Não cortar partes do documento.
- Permitir zoom.
- Permitir movimentação da imagem ampliada.
- Permitir restaurar o enquadramento.
- Permitir tela cheia através da Fullscreen API.
- Permitir fechar com ESC.

Ao fechar, retornar exatamente ao contexto anterior, preservando:

- Local selecionado.
- Mapa diurno ou noturno.
- Zoom do mapa.
- Filtros da galeria.
- Posição de rolagem.

Não exibir automaticamente a próxima pista, evitando revelações acidentais.

### 8.3 Modo apresentação

Disponibilizar um botão denominado "Apresentar aos jogadores".

Essa ação deverá abrir uma janela separada contendo exclusivamente a imagem selecionada.

A janela de apresentação não deverá exibir:

- Menu de navegação.
- Lista de pistas.
- Informações exclusivas do mestre.
- Localização secreta.
- Testes.
- DT.
- Explicações sobre a evidência.
- Outras imagens da campanha.

Permitir utilizar essa janela em um segundo monitor ou compartilhamento de tela.

Utilizar BroadcastChannel, caso necessário, para atualizar a imagem apresentada quando o mestre selecionar explicitamente outra evidência.

Disponibilizar uma ação para deixar a tela de apresentação preta.

Não atualizar a apresentação apenas porque o mestre está navegando entre as pistas.

### 8.4 Apresentação do mapa

Disponibilizar também uma opção para apresentar o mapa aos jogadores.

Nesse modo, exibir somente a imagem original do mapa selecionado, sem:

- Marcadores secretos.
- Painéis de investigação.
- Informações do mestre.
- Indicadores de pistas.
- Informações sobre locais ocultos adicionadas pela aplicação.

Caso a própria imagem original contenha informações secretas, sinalizar isso ao mestre antes da apresentação.

## 9. Controle de pistas descobertas

Permitir marcar e desmarcar pistas como descobertas.

O status deverá ser compartilhado entre a aba Mapa e a aba Pistas.

Utilizar indicadores visuais discretos:

- Não descoberta.
- Descoberta.

Disponibilizar um contador simples de progresso:

Exemplo: 5 de 14 pistas descobertas.

Persistir esse estado no localStorage.

Disponibilizar uma opção para redefinir todas as pistas mediante confirmação.

Não bloquear a visualização de pistas ainda não descobertas, pois a aplicação é destinada ao mestre.

## 10. Organização do projeto

Separar os dados da campanha dos componentes da interface.

Estrutura sugerida:

    src/
      components/
        layout/
          Header.tsx
          Navigation.tsx
        map/
          InteractiveMap.tsx
          MapMarker.tsx
          LocationPanel.tsx
          MapControls.tsx
        clues/
          ClueCard.tsx
          ClueGallery.tsx
          ClueFilters.tsx
          ClueViewer.tsx
          ClueDetails.tsx
        presentation/
          PresentationViewer.tsx
      pages/
        MapPage.tsx
        CluesPage.tsx
        PresentationPage.tsx
      data/
        locations.json
        clues.json
      hooks/
      types/
      utils/
      App.tsx

    public/
      assets/
        maps/
        clues/

    referencias/
      A_Ultima_Colheita_Mestre.pdf
      A_Ultima_Colheita_Jogadores.pdf

    .github/
      workflows/
        deploy.yml

    SPEC.md
    README.md
    package.json
    vite.config.ts

Preservar os arquivos existentes.

Não duplicar imagens desnecessariamente.

Adaptar os caminhos dos assets conforme os nomes reais dos arquivos encontrados no repositório.

Os PDFs de referência não deverão ser incluídos no diretório público da aplicação.

## 11. Modelo de dados

### 11.1 Localização

    {
      "id": "oficina-elias",
      "name": "Oficina do Elias",
      "positions": {
        "day": {
          "x": 35,
          "y": 62
        },
        "night": {
          "x": 35,
          "y": 62
        }
      },
      "description": "",
      "masterNotes": "",
      "npcs": [],
      "events": [],
      "clueIds": ["P06"],
      "secret": false
    }

As coordenadas são apenas exemplos.

Ajustar os valores conforme o posicionamento real dos estabelecimentos nas imagens existentes.

### 11.2 Pista

    {
      "id": "P06",
      "title": "Registros da oficina",
      "category": "Registros",
      "image": "assets/clues/P06.png",
      "locationIds": ["oficina-elias"],
      "publicDescription": "",
      "publicTranscript": "",
      "masterNotes": "",
      "discovery": {
        "skill": "Investigação",
        "difficulty": null,
        "description": "",
        "failureConsequence": ""
      },
      "relatedClueIds": []
    }

Os campos deverão ser preenchidos conforme os PDFs.

O caminho da imagem deverá corresponder ao arquivo original existente.

Não inventar DT, perícias ou informações narrativas.

## 12. Persistência local

Utilizar localStorage para armazenar:

- Preferência de mapa diurno ou noturno.
- Identificadores das pistas descobertas.
- Preferências de visualização.

Não armazenar cópias das imagens no localStorage.

Não implementar banco de dados.

## 13. GitHub Pages

Configurar o projeto para publicação gratuita no GitHub Pages.

Utilizar:

- Vite.
- HashRouter.
- Configuração correta da propriedade base.
- Caminhos de assets compatíveis com subdiretórios.

Utilizar import.meta.env.BASE_URL quando necessário.

Criar um workflow de publicação automática:

    .github/workflows/deploy.yml

O workflow deverá:

1. Realizar checkout do repositório.
2. Configurar Node.js 22.
3. Instalar dependências com npm ci.
4. Executar validações de código.
5. Executar testes.
6. Executar npm run build.
7. Publicar o diretório dist no GitHub Pages.

Documentar no README:

- Instalação das dependências.
- Execução local.
- Build de produção.
- Configuração do GitHub Pages.
- Publicação através do GitHub Actions.

Não executar push ou publicação sem autorização explícita.

## 14. Privacidade

A aplicação será destinada exclusivamente ao mestre.

Como o GitHub Pages utiliza hospedagem estática, as informações presentes nos arquivos publicados poderão ser acessadas por terceiros.

O modo apresentação deverá impedir a exposição acidental de informações secretas na interface, mas não deverá ser tratado como mecanismo de segurança.

Não publicar os PDFs completos como assets públicos.

Não compartilhar o endereço da central do mestre com os jogadores.

Caso seja necessário manter as informações realmente privadas, permitir executar a aplicação localmente.

## 15. Responsividade

Priorizar a utilização em computadores e notebooks.

Garantir funcionamento adequado nas resoluções:

- 1366x768.
- 1920x1080.

Adaptar a interface para tablets e dispositivos móveis.

O mapa deverá continuar permitindo zoom e movimentação em telas menores.

As imagens das pistas deverão permanecer legíveis e preservar sua proporção original.

## 16. Funcionalidades fora do escopo

Não implementar:

- Sistema de combate.
- Fichas de personagens.
- Fichas de NPCs.
- Fichas de criaturas.
- Ficha do Espantalho.
- Controle de PV, PE ou SAN.
- Rolagem de dados.
- Mecânica de medo.
- Sistema de iniciativa.
- Enigma de Medo.
- Grid de combate.
- Tokens.
- Cadastro de jogadores.
- Inventário.
- Gerenciamento de campanhas.
- Gerenciamento de sessões.
- Login.
- Backend.
- Banco de dados.
- Chat.
- Inteligência artificial.
- Geração de imagens.

Todas as informações e mecânicas de combate continuarão exclusivamente no PDF do mestre.

## 17. Critérios de aceite

A aplicação será considerada concluída quando:

- Possuir somente as abas Mapa e Pistas.
- Utilizar os mapas originais da campanha.
- Permitir alternar entre dia e noite.
- Permitir zoom e movimentação do mapa.
- Possuir locais clicáveis.
- Exibir as pistas relacionadas a cada local.
- Apresentar as informações de investigação do PDF.
- Disponibilizar todas as pistas existentes na galeria.
- Permitir busca e filtragem.
- Utilizar exclusivamente as imagens originais das pistas.
- Permitir abrir as imagens em tela cheia.
- Possuir modo apresentação sem informações secretas adicionais.
- Permitir marcar pistas como descobertas.
- Preservar o progresso após recarregar a página.
- Possuir build funcional.
- Estar preparada para publicação no GitHub Pages.
- Não possuir funcionalidades relacionadas a combate.

## 18. Ordem de implementação

### Etapa 1 — Inspeção

- Analisar o repositório.
- Identificar os mapas existentes.
- Identificar as imagens das pistas.
- Consultar os PDFs.
- Relacionar cada pista aos seus locais.
- Identificar componentes reaproveitáveis.
- Registrar assets ausentes.

### Etapa 2 — Estrutura

- Configurar ou adaptar o projeto.
- Implementar identidade visual.
- Criar navegação com duas abas.
- Criar modelos de dados.

### Etapa 3 — Mapa

- Carregar imagens originais.
- Implementar alternância entre dia e noite.
- Implementar zoom e movimentação.
- Configurar marcadores.
- Implementar painel de locais.
- Relacionar pistas aos estabelecimentos.

### Etapa 4 — Pistas

- Implementar galeria.
- Implementar busca e filtros.
- Implementar visualizador em tela cheia.
- Implementar modo apresentação.
- Implementar controle de descoberta.

### Etapa 5 — Finalização

- Validar informações com os PDFs.
- Validar posicionamento dos marcadores.
- Validar carregamento das imagens.
- Executar testes.
- Executar build.
- Configurar GitHub Pages.
- Documentar a aplicação.

## 19. Instruções finais para o agente

Comece inspecionando o repositório existente.

Reaproveite os componentes úteis do projeto anterior, caso existam.

Remova da interface todas as funcionalidades que não pertencem ao novo escopo, sem excluir os materiais originais da campanha.

Utilize exclusivamente as imagens já produzidas para o mapa e para as pistas.

Não gere, substitua ou redesenhe nenhuma imagem.

Não invente informações narrativas.

Não adicione funcionalidades de combate.

Não transforme a aplicação em um sistema completo de RPG.

Todos os botões apresentados deverão funcionar.

Não entregue apenas um protótipo visual.

Execute a implementação, os testes e o build.

Ao finalizar, informe:

- Funcionalidades implementadas.
- Imagens originais reaproveitadas.
- Arquivos modificados.
- Assets ausentes.
- Informações pendentes.
- Resultado dos testes.
- Resultado do build.
- Comandos para execução local.
- Procedimento de publicação no GitHub Pages.