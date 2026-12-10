# Ordo — Central do Mestre

Aplicação local para mestrar campanhas de Ordem Paranormal. A versão 1.0 entrega a Fase 6 e abre com **A Última Colheita**, uma campanha de horror folclórico em Santa Aurora, Minas Gerais.

## Executar

Requer Node.js 22 e npm. Na pasta que contém `package.json`:

```sh
npm ci
npm run dev
```

Abra a URL Local informada pelo Vite. A aplicação usa IndexedDB no perfil do navegador e mantém dados por origem. Use a mesma URL e porta para retomar a mesa.

## Usar em mesa

- No celular, use a barra inferior para abrir Mesa, Pistas, Combate e Mapas. Toque em **Mais** para acessar os demais módulos e as configurações.
- A tela inicial de **A Última Colheita** reúne sete dias de roteiro. Cada dia traz uma abertura para ler ou projetar, cenas, pistas e entradas dos NPCs. Use **Controles da mesa** para acessar o painel de medidores e horário.
- Em dias com encontro previsto, use **Preparar confronto do dia** para selecionar as fichas sugeridas. Os agentes ficam fora por padrão para que os jogadores cuidem dos próprios turnos e recursos.
- Selecione a campanha e a sessão pela barra superior ou pela página de sessões.
- Altere suspeita e manifestação no dashboard. Avance o período ou o dia dentro do ciclo.
- Use `Ctrl+K` para buscar registros, `Ctrl+Shift+D` para abrir os dados, `Ctrl+Shift+E` para abrir os eventos de terror e `Ctrl+Shift+M` para abrir o mapa.
- Em Evidências, revele uma ficha e use **Exibir**. O botão **Apresentar** abre a projeção em outra janela. Em Configurações, **Tela escura** limpa a projeção.
- Em **Agentes**, edite a ficha, cadastre perícias, aplique dano e recuperação e role testes. Campos vazios indicam valores a definir pela mesa.
- Em **NPCs**, relacione os registros a locais, sessões, evidências e outros NPCs. Em **Bestiário**, edite ações, passivas e resistências e configure o que o Enigma de Medo desativa.
- Em **Inventário**, atribua itens aos agentes, ajuste quantidades e controle o estoque do grupo. Em **Dados**, filtre o histórico por sessão e envie resultados públicos à apresentação.
- Em **Combate**, prepare o encontro, adicione os participantes, role ou edite a iniciativa e inicie os turnos. Use **Exibir iniciativa** para projetar a ordem sem as fichas dos participantes.
- Em **Evidências**, diferencie descoberta de revelação. Vincule registros a locais, NPCs e sessões, anexe imagens ou documentos e imprima a prévia pública. Use **Incluir imagem e documento ao apresentar** para enviar também os arquivos.
- Para testar novamente, use **Resetar campanha** em Configurações ou na linha da campanha. A confirmação reinicia o relógio, os medidores e o progresso das evidências, restaura os recursos e limpa condições, combates e históricos. O preparo escrito, as fichas, os vínculos e o inventário são preservados.

## Preparar e conduzir uma sessão

- Em **Sessões**, cadastre o planejamento, crie cenas e mude o estado de cada uma na ordem em que acontecerem. A leitura da cena permite abrir a imagem, tocar a trilha e projetar apenas o texto preparado para os jogadores. Use o resumo pós-sessão para registrar decisões da mesa.
- Em **Eventos de terror**, configure intervalos do dado ou pesos relativos, condições de ativação e repetição. O sorteio considera os resultados elegíveis no dia, período e sessão atuais. A seleção manual pode registrar um evento mesmo fora das condições. Consequências são mostradas para o mestre aplicar.
- Em **Medidores**, configure os limites, o valor de reset, a cor e os estágios. O estágio em vigor é o último limiar alcançado. O modo apresentação permite exibir os medidores autorizados.
- Em **Cronograma**, programe, adie, conclua ou cancele acontecimentos. O dashboard mostra os próximos itens programados a partir do horário narrativo.
- Em **Anotações**, crie notas e edite Markdown com salvamento automático. Tags, favoritos e vínculos ajudam a encontrar registros da campanha. A prévia exibe texto, listas, tabelas e links.

## Conduzir um combate

Cada participante recebe uma cópia da ficha de origem. Empates de iniciativa seguem a ordem de entrada. Uma alteração de iniciativa pode reorganizar quem ainda vai agir na rodada. A opção **Voltar turno** restaura a situação anterior à última mudança de turno, inclusive os efeitos automáticos. O histórico de desfazer guarda as últimas 30 alterações.

As habilidades podem registrar um acontecimento, alterar um recurso ou aplicar uma condição no início ou fim do turno. O efeito automático atua sobre quem tem a habilidade e fica suspenso com PV igual a zero. Na ativação manual, o mestre escolhe o alvo. Condições com duração são contadas no fim do turno de quem as recebeu. Condições aplicadas durante o próprio turno começam a contar no próximo.

O Ceifador recupera 15 PV no início do turno enquanto o Enigma estiver ativo. O mestre pode ajustar os valores de combate manualmente. Ao encerrar, pode levar o saldo de recursos e as condições permanentes dos agentes de volta às fichas.

## Explorar mapas e investigar

- Em **Mapas**, abra a planta esquemática de Santa Aurora ou adicione um mapa regional, urbano, de estabelecimento ou de combate. Envie uma imagem PNG, JPEG ou WebP ou use a base esquemática. Configure o grid e a distância de cada célula em **Editar mapa**.
- Crie ou arraste marcadores e tokens no modo **Selecionar**. Use **Mover mapa** para navegar, os botões de zoom para aproximar e **Tela cheia** para ampliar a área útil. A ferramenta **Medir** usa dois pontos e a escala do grid.
- Use **Ocultar região** ou **Revelar região** e marque dois cantos do retângulo. Os comandos de neblina permitem cobrir o mapa, limpar a cobertura ou desfazer a região mais recente. **Exibir mapa** envia a versão dos jogadores para a janela de apresentação.
- Os mapas ilustrados de Santa Aurora abrem e são projetados com a coluna de legendas recortada. Use **Ver arte original** para inspecionar a margem no painel do mestre. Os comandos de neblina ficam junto ao mapa, inclusive em tela cheia.
- Em **Investigação**, organize os nós arrastando-os e estabeleça relações com **Conectar nós**. A **Visão pública** mostra os nós revelados e as conexões públicas entre eles. Uma evidência vinculada também precisa estar revelada em **Evidências**. A opção **Exibir quadro** sincroniza essa visão com a apresentação.
- Em **Evidências**, **Ver no mapa** abre o local vinculado. **Adicionar ao quadro** cria um nó inicialmente privado e **Ver no quadro** abre um vínculo existente.

## Regras configuráveis

O teste de perícia usa o maior d20 entre tantos dados quanto o atributo. Com atributo zero, usa o menor de dois d20. O bônus da perícia é somado ao resultado escolhido. A ficha permite ajustar a expressão e a seleção manualmente para variações da mesa. O sucesso automático em 20 natural pode ser ligado ou desligado. No crítico, o multiplicador é aplicado à quantidade de dados da expressão de dano e o modificador é somado uma vez. Defesa, limites de PE, condições e demais valores dependentes da ficha são preenchidos pelo mestre.

## Apresentação para os jogadores

Em **Configurações → Apresentação**, abra a tela dos jogadores em outra aba ou janela do mesmo navegador e perfil. Envie narração, retratos, locais públicos e conteúdo liberado pela mesa. Use **Apagar tela** entre cenas. No celular, essa aba recebe o conteúdo no mesmo aparelho. A apresentação não sincroniza com outros dispositivos.

## Backup e restauração

Em **Configurações → Backup de todas as campanhas**, use **Baixar backup** para guardar o progresso, os registros e os anexos de todas as campanhas do perfil, inclusive as arquivadas. Para transferir o progresso para outro aparelho, abra o site no destino e use **Restaurar backup**. Confira a quantidade de campanhas e confirme.

A restauração mantém as campanhas existentes. Uma versão diferente com o mesmo ID entra como uma cópia identificada por `(backup)`. Campanhas idênticas são ignoradas. Guarde o arquivo em local privado, pois ele contém o material do mestre.

Use **Exportar** na linha da campanha para baixar um arquivo `.ordo.json` com registros, mapas, quadro, histórico, imagens, anexos e trilhas de cenas. Em **Importar**, selecione o arquivo salvo para restaurar uma cópia com um ID distinto. Os backups das Fases 1 a 4 continuam compatíveis. Faça a exportação antes de limpar os dados do site ou trocar de perfil.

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

Consulte [TASKS.md](TASKS.md) para o planejamento, [ARCHITECTURE.md](ARCHITECTURE.md) para as decisões técnicas, [ART_DIRECTION.md](ART_DIRECTION.md) para a produção de assets e [SPEC.md](SPEC.md) para a especificação integral. Os medidores e as criaturas de Santa Aurora são homebrew.
