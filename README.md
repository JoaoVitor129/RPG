# Ordo — Central do Mestre

Aplicação local para mestrar campanhas de Ordem Paranormal. A versão 0.1 entrega a Fase 1 e abre com **A Última Colheita**, uma campanha de horror folclórico em Santa Aurora, Minas Gerais.

## Executar

Requer Node.js 22 e npm. Na pasta que contém `package.json`:

```sh
npm ci
npm run dev
```

Abra a URL Local informada pelo Vite. A aplicação usa IndexedDB no perfil do navegador e mantém dados por origem. Use a mesma URL e porta para retomar a mesa.

## Usar em mesa

- Selecione a campanha e a sessão pela barra superior ou pela página de sessões.
- Altere suspeita e manifestação no dashboard. Avance o período ou o dia dentro do ciclo.
- Use `Ctrl+K` para buscar registros, `Ctrl+Shift+D` para abrir os dados, `Ctrl+Shift+E` para a tabela de terror no dashboard e `Ctrl+Shift+M` para abrir o mapa.
- Em Evidências, revele uma ficha e use **Exibir**. O botão **Apresentar** abre a projeção em outra janela. Em Configurações, **Tela escura** limpa a projeção.
- Em Agentes, edite nome, NEX e recursos básicos. Campos vazios indicam valores ainda a definir pela mesa.

## Backup de campanha

Use **Exportar** na linha da campanha para baixar um arquivo `.ordo.json`. O arquivo contém todos os registros da campanha e incorpora a imagem de capa. Em **Importar**, selecione o arquivo salvo para restaurar uma cópia com um ID distinto. Faça a exportação antes de limpar os dados do site ou trocar de perfil.

## Verificar

```sh
npm run lint
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
npm run build
```

Para usar um Edge já instalado, defina `ORDO_BROWSER_CHANNEL=msedge` antes de rodar o Playwright. Use `npm run preview` para servir o conteúdo de `dist/`.

## Publicar no GitHub Pages

Quando a publicação for autorizada, coloque o código em um repositório GitHub e selecione **GitHub Actions** como a origem em **Settings → Pages**. Execute manualmente o workflow **GitHub Pages** em **Actions**. O fluxo verifica o código, gera `dist/` e publica o artefato. O Vite usa caminhos relativos e o HashRouter mantém as rotas sob o subdiretório do repositório.

## Escopo e referências

A Fase 1 implementa a fundação, o gerenciamento de campanhas e o dashboard. Os módulos seguintes oferecem registros de referência e alguns controles básicos. Consulte [TASKS.md](TASKS.md) para o planejamento, [ARCHITECTURE.md](ARCHITECTURE.md) para as decisões técnicas, [ART_DIRECTION.md](ART_DIRECTION.md) para a produção de assets e [SPEC.md](SPEC.md) para a especificação integral. Os medidores e as criaturas de Santa Aurora são homebrew.
