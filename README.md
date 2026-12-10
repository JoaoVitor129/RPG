# Ordo — Central do Mestre

Aplicação local para mestrar campanhas de Ordem Paranormal. A versão 0.2 entrega a Fase 2 e abre com **A Última Colheita**, uma campanha de horror folclórico em Santa Aurora, Minas Gerais.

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
- Em **Agentes**, edite a ficha, cadastre perícias, aplique dano e recuperação e role testes. Campos vazios indicam valores a definir pela mesa.
- Em **NPCs**, relacione os registros a locais, sessões, evidências e outros NPCs. Em **Bestiário**, edite ações, passivas e resistências e configure o que o Enigma de Medo desativa.
- Em **Inventário**, atribua itens aos agentes, ajuste quantidades e controle o estoque do grupo. Em **Dados**, filtre o histórico por sessão e envie resultados públicos à apresentação.

## Regras configuráveis

O teste de perícia usa o maior d20 entre tantos dados quanto o atributo. Com atributo zero, usa o menor de dois d20. O bônus da perícia é somado ao resultado escolhido. A ficha permite ajustar a expressão e a seleção manualmente para variações da mesa. O sucesso automático em 20 natural pode ser ligado ou desligado. No crítico, o multiplicador é aplicado à quantidade de dados da expressão de dano e o modificador é somado uma vez. Defesa, limites de PE, condições e demais valores dependentes da ficha são preenchidos pelo mestre.

## Backup de campanha

Use **Exportar** na linha da campanha para baixar um arquivo `.ordo.json` com registros, histórico e imagens. Em **Importar**, selecione o arquivo salvo para restaurar uma cópia com um ID distinto. Os backups da Fase 1 continuam compatíveis. Faça a exportação antes de limpar os dados do site ou trocar de perfil.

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

A Fase 2 inclui fichas, NPCs, bestiário, inventário e dados. Iniciativa, turnos e aplicação automática de passivas durante combate pertencem à Fase 3. Consulte [TASKS.md](TASKS.md) para o planejamento, [ARCHITECTURE.md](ARCHITECTURE.md) para as decisões técnicas, [ART_DIRECTION.md](ART_DIRECTION.md) para a produção de assets e [SPEC.md](SPEC.md) para a especificação integral. Os medidores e as criaturas de Santa Aurora são homebrew.
