# Etapas de implementação

- [x] Inspecionar o workspace e registrar decisões de arquitetura.
- [x] Fase 1 — Setup, design system, layout, navegação, banco local, campanhas, dashboard e seed.
- [x] Fase 2 — Fichas, NPCs, bestiário, motor de dados e inventário.
- [x] Fase 3 — Combate, recursos, condições e Enigmas de Medo.
- [x] Fase 4 — Sessões, eventos, medidores, cronograma e anotações.
- [x] Fase 5 — Mapas Konva, fog of war, evidências e investigação.
- [x] Fase 6 — Apresentação, restauração integral, navegação mobile e testes.

A Fase 1 inclui controles de mesa que operam sobre o seed e testes do fluxo de campanhas. Os módulos de fases futuras aparecem identificados na navegação.

## Verificação da Fase 1

- [x] ESLint e TypeScript strict.
- [x] 10 testes de domínio, persistência e interface.
- [x] 5 cenários Playwright no Edge, incluindo backup com capa e projeção em duas janelas.
- [x] Build estático concluído.
- [x] Inspeção visual em 1366×768, 1920×1080 e 390×844.

## Verificação da Fase 2

- Migração do IndexedDB e restauração de arquivos da Fase 1.
- Rolagem por atributo, seleção de dados, DT, ameaça de crítico e histórico.
- Fichas editáveis, recursos de agentes, relações de NPCs, Enigma no bestiário e inventário vinculado.
- Testes de regressão da Fase 1, cenários novos no Playwright e build estático.

## Verificação da Fase 3

- Motor de iniciativa, rodadas, turnos, condições, efeitos automáticos, Enigma, desfazer e encerramento.
- Reset confirmado do progresso e gestão de evidências com descoberta, revelação, imagens, anexos e impressão.
- Migração da base local v1/v2 e regressão dos fluxos anteriores no navegador.

## Verificação da Fase 4

- Gestão de sessões e cenas independentes, incluindo leitura pública e estados persistentes.
- Tabelas de terror com pesos ou intervalos, condições, repetição, seleção manual e histórico.
- Medidores com limites e estágios configuráveis, cronograma com reagendamento e caderno Markdown com salvamento automático.
- Migração do IndexedDB v3, regressão das fases anteriores, build estático e publicação.

## Verificação da Fase 5

- Mapas com imagem, grid, navegação, medição, marcadores, tokens e neblina por região.
- Quadro com posições persistentes, relações editáveis, evidências e projeção filtrada.
- Migração das coordenadas e da visibilidade da Fase 4, testes em navegador e publicação.

## Verificação da Fase 6

- Troca de módulos pela barra inferior em viewport móvel.
- Texto público e tela escura sincronizados entre abas.
- Exportação e restauração integral com conflito, preservando a campanha em andamento.
