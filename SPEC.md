# SPEC — Ordo: Central do Mestre

## 1. Contexto

Desenvolver uma aplicação web completa para auxiliar mestres de RPG do sistema Ordem Paranormal.

A aplicação deve funcionar como uma central de gerenciamento de campanhas, personagens, criaturas, combates, investigações, mapas, evidências e acontecimentos paranormais.

A primeira campanha disponibilizada será "A Última Colheita", inspirada em horror folclórico e no episódio Espantalho da série Supernatural.

A aplicação deve ser genérica e reutilizável para futuras campanhas, evitando acoplamento entre o código e o conteúdo narrativo.

Referência conceitual de aplicação:

https://paulohenriqueas.github.io/OrdemParanormal-MVP/

Não copiar integralmente o código, identidade visual ou assets da aplicação de referência.

## 2. Objetivo

Permitir que o mestre conduza uma sessão completa utilizando apenas a aplicação.

O sistema deverá centralizar:

- Campanhas.
- Sessões.
- Fichas de personagens.
- NPCs.
- Criaturas paranormais.
- Combates.
- Mapas interativos.
- Evidências.
- Rolagem de dados.
- Eventos de terror.
- Medidores narrativos.
- Anotações.
- Documentos.
- Apresentação de informações aos jogadores.

Priorizar agilidade durante a utilização em mesa, reduzindo a quantidade de cliques necessários para executar ações frequentes.

## 3. Stack tecnológica

Utilizar:

- React.
- TypeScript com strict mode.
- Vite.
- Tailwind CSS.
- shadcn/ui.
- Zustand.
- React Router com HashRouter.
- Dexie.js e IndexedDB.
- React Konva para mapas interativos.
- Lucide React.
- Vitest.
- React Testing Library.
- Playwright.
- ESLint.
- Prettier.

A aplicação deverá funcionar inicialmente sem backend.

Não utilizar serviços pagos, APIs que exijam assinatura ou dependências de infraestrutura externa para as funcionalidades essenciais.

Preparar o deploy no GitHub Pages através de GitHub Actions.

## 4. Identidade visual

### 4.1 Direção artística

A identidade visual deve ser inspirada na atmosfera de Ordem Paranormal, especialmente na estética de suas ilustrações, quadrinhos e materiais de investigação.

Não utilizar uma estética fotorealista.

Características das ilustrações:

- Arte digital 2D.
- Semirrealismo estilizado.
- Traços de quadrinhos de terror.
- Contornos desenhados.
- Sombras profundas.
- Texturas de pincel.
- Anatomia expressiva.
- Iluminação dramática.
- Paleta dessaturada.
- Horror sobrenatural.
- Personagens visualmente consistentes.

Evitar:

- Fotografias realistas.
- Aparência de renderização 3D.
- Estética medieval genérica.
- Estética cartoon infantil.
- Excesso de neon.
- Interfaces futuristas.
- Imagens oficiais protegidas utilizadas sem autorização.

Criar identidade própria, sem reproduzir logotipos ou ilustrações oficiais.

### 4.2 Interface

Utilizar uma interface predominantemente escura.

Paleta inicial:

- Background principal: #101013.
- Background secundário: #17171C.
- Superfícies: #202026.
- Bordas: #38343B.
- Vermelho principal: #A52D35.
- Vermelho de destaque: #D45B5B.
- Texto principal: #E8E3DB.
- Texto secundário: #A6A1AA.
- Sangue: #B52B35.
- Morte: #85858A.
- Conhecimento: #C6A04D.
- Energia: #9356C7.
- Medo: #D8D8E0.

Utilizar tipografia temática nos títulos e tipografia altamente legível nos textos e informações de combate.

Adicionar texturas discretas, documentos envelhecidos e elementos ocultistas sem comprometer a legibilidade.

Não transformar todas as informações em cards. Utilizar tabelas, abas, painéis laterais e listas quando forem mais eficientes.

### 4.3 Assets

Criar uma estrutura para armazenamento de imagens:

- assets/characters
- assets/npcs
- assets/creatures
- assets/locations
- assets/maps
- assets/evidence
- assets/items
- assets/symbols
- assets/textures

Permitir upload, substituição, remoção e visualização ampliada de imagens.

Caso não existam imagens disponíveis, utilizar placeholders temáticos próprios.

Não buscar imagens fotorealistas automaticamente na internet.

Criar um arquivo ART_DIRECTION.md contendo as diretrizes artísticas e prompts individuais para geração posterior de cada asset.

## 5. Navegação

Criar menu lateral recolhível com os seguintes módulos:

- Dashboard.
- Campanhas.
- Sessões.
- Agentes.
- NPCs.
- Bestiário.
- Combate.
- Mapas.
- Investigação.
- Evidências.
- Inventário.
- Dados.
- Anotações.
- Configurações.

Disponibilizar uma barra superior contendo:

- Campanha ativa.
- Sessão ativa.
- Busca global.
- Rolagem rápida de dados.
- Acesso ao modo mestre.
- Acesso ao modo apresentação.

## 6. Dashboard do mestre

Exibir:

- Nome da campanha.
- Imagem de capa.
- Resumo da história.
- Sessão atual.
- Dia e período atual.
- Quantidade de agentes.
- NEX individual.
- VD de referência do grupo.
- Status dos personagens.
- Próximos acontecimentos.
- NPCs relevantes.
- Pistas descobertas.
- Pistas pendentes.
- Objetivos atuais.
- Medidores narrativos.
- Anotações recentes.

Disponibilizar ações rápidas:

- Rolar dados.
- Sortear evento de terror.
- Aumentar ou diminuir suspeita.
- Avançar horário.
- Avançar dia.
- Iniciar combate.
- Abrir mapa.
- Revelar evidência.
- Registrar anotação.

## 7. Gerenciamento de campanhas

Implementar CRUD completo de campanhas.

Cada campanha deverá possuir:

- ID.
- Nome.
- Descrição.
- História pública.
- História secreta.
- Imagem de capa.
- Status.
- Data de criação.
- Sessões.
- Agentes.
- NPCs.
- Criaturas.
- Mapas.
- Evidências.
- Itens.
- Eventos.
- Medidores personalizados.
- Configurações próprias.

Permitir criar campanhas vazias ou utilizar modelos predefinidos.

Permitir duplicar, arquivar, importar e exportar campanhas.

Garantir isolamento entre os dados de campanhas diferentes.

## 8. Gerenciamento de sessões

Cada sessão deverá possuir:

- Número.
- Título.
- Data.
- Resumo.
- Introdução narrada.
- Objetivos.
- Cenas planejadas.
- NPCs envolvidos.
- Locais.
- Evidências.
- Eventos programados.
- Combates previstos.
- Anotações do mestre.
- Resumo pós-sessão.

Cada cena poderá possuir:

- Título.
- Descrição para o mestre.
- Texto para leitura aos jogadores.
- Imagem.
- Trilha sonora opcional.
- NPCs relacionados.
- Testes sugeridos.
- DT dos testes.
- Consequências de sucesso.
- Consequências de falha.
- Pistas relacionadas.

Permitir marcar cenas como pendentes, em andamento, concluídas ou ignoradas.

Não obrigar o mestre a executar cenas em uma ordem linear.

## 9. Fichas dos agentes

Criar fichas editáveis compatíveis com os principais conceitos de Ordem Paranormal.

### Dados gerais

- Nome.
- Retrato.
- Idade.
- Origem.
- Classe.
- Trilha.
- NEX.
- Patente.
- Histórico.
- Personalidade.
- Objetivos.

### Atributos

- Agilidade.
- Força.
- Intelecto.
- Presença.
- Vigor.

### Recursos

- PV atual e máximo.
- PE atual e máximo.
- SAN atual e máxima.
- Defesa.
- Esquiva.
- Bloqueio.
- Deslocamento.
- Limite de PE por turno.

### Informações complementares

- Perícias.
- Poderes.
- Habilidades.
- Rituais.
- Armas.
- Proteções.
- Equipamentos.
- Inventário.
- Condições.
- Afinidade elemental.
- Anotações.

Permitir:

- Editar valores manualmente.
- Aplicar dano.
- Recuperar PV.
- Gastar PE.
- Recuperar PE.
- Aplicar dano mental.
- Recuperar SAN.
- Adicionar condições.
- Rolar testes diretamente da ficha.
- Duplicar personagens.

Exibir barras visuais de PV, PE e SAN.

Não inventar regras oficiais.

Quando uma regra depender da edição do livro ou não estiver especificada, permitir configuração manual e documentar a limitação.

## 10. NPCs

Implementar cadastro completo de NPCs.

Campos:

- Nome.
- Retrato.
- Idade.
- Ocupação.
- Localização.
- Personalidade.
- Aparência.
- Motivação.
- História.
- Informações públicas.
- Informações secretas.
- Conhecimento sobre o paranormal.
- Segredos.
- Relacionamentos.
- Pistas que pode fornecer.
- Diálogos sugeridos.
- Status.
- Nível de confiança.
- Nível de hostilidade.
- Ficha de combate opcional.

Permitir relacionar NPCs com locais, evidências, sessões e outros NPCs.

Criar filtros por localização, status e participação na investigação.

## 11. Bestiário

Implementar cadastro de criaturas paranormais.

Cada criatura deverá possuir:

- Nome.
- Imagem.
- Descrição.
- Elemento principal.
- Elementos secundários.
- VD.
- PV.
- Defesa.
- Deslocamento.
- Atributos.
- Perícias.
- Resistências.
- Vulnerabilidades.
- Imunidades.
- Presença perturbadora.
- Ataques.
- Ações.
- Habilidades passivas.
- Habilidades especiais.
- Enigma de Medo.
- Comportamento.
- Condições de manifestação.
- Estratégias sugeridas para o mestre.
- Fases de combate.

Permitir marcar o Enigma de Medo como resolvido ou não resolvido.

A resolução deverá alterar as habilidades configuradas da criatura.

Diferenciar a ficha original da criatura de suas instâncias utilizadas em combate.

Alterações de PV durante um combate não deverão modificar o cadastro original.

## 12. Sistema de combate

Criar um painel de gerenciamento de combate.

Funcionalidades:

- Adicionar agentes, NPCs e criaturas.
- Rolar iniciativa.
- Editar iniciativa manualmente.
- Ordenar participantes.
- Avançar turno.
- Voltar turno.
- Controlar rodadas.
- Aplicar dano.
- Aplicar cura.
- Gastar recursos.
- Aplicar condições.
- Controlar duração das condições.
- Rolar ataques.
- Rolar dano.
- Registrar acontecimentos.
- Ativar habilidades.
- Controlar fases de chefes.
- Resolver Enigmas de Medo.
- Encerrar combate.
- Desfazer ações recentes.

Exibir a ficha do participante ativo em um painel lateral.

Permitir que habilidades automáticas sejam aplicadas no início ou final do turno, mediante configuração.

Registrar um histórico das ações.

O mestre deverá poder sobrescrever qualquer cálculo automático.

## 13. Sistema de dados

Implementar um motor de rolagem independente da interface.

Suportar:

- D4.
- D6.
- D8.
- D10.
- D12.
- D20.
- D100.
- Múltiplos dados.
- Modificadores positivos e negativos.
- Expressões como 2d8+5.
- Seleção do maior resultado.
- Seleção do menor resultado.
- Margem de ameaça configurável.
- Multiplicador de crítico configurável.

Implementar testes de perícia com quantidade de d20 baseada no atributo, seleção do resultado apropriado e aplicação de bônus.

Permitir testes com DT configurável.

Exibir:

- Dados individuais.
- Resultado selecionado.
- Modificadores.
- Resultado final.
- DT.
- Sucesso ou falha.
- Personagem responsável.
- Horário da rolagem.

Utilizar uma fonte de aleatoriedade adequada, preferencialmente Web Crypto.

Manter histórico de rolagens por sessão.

Permitir rolagens secretas do mestre.

## 14. Sistema de eventos de terror

Criar um módulo genérico de tabelas aleatórias.

Cada tabela deverá possuir:

- Nome.
- Descrição.
- Tipo de dado.
- Eventos.
- Peso ou intervalo de resultados.
- Condições de ativação.
- Histórico.
- Configuração de repetição.

Disponibilizar botão para sortear eventos.

Permitir selecionar manualmente um evento.

Exibir descrição narrativa, consequências opcionais e testes sugeridos.

Não aplicar dano mental automaticamente sem confirmação do mestre.

Criar inicialmente uma tabela 1d12 denominada "Eventos de Terror de Santa Aurora":

1. Um agente acorda com terra debaixo das unhas, mesmo sem ter saído do quarto.
2. Uma fotografia antiga mostra um dos agentes ao lado dos fundadores da cidade.
3. O telefone de um desaparecido liga para os agentes. Do outro lado, apenas respiração e folhas.
4. Uma maçã perfeitamente saudável está cheia de dentes humanos.
5. Uma criança desenha cinco espantalhos e escreve os nomes dos agentes embaixo deles.
6. O espantalho aparece em uma fotografia, embora não estivesse presente no momento do registro.
7. Todos os relógios da pousada param simultaneamente.
8. Um morador chama um agente pelo nome de uma vítima desaparecida há décadas.
9. Uma pessoa desaparecida bate na janela, mas não deixa pegadas.
10. Um agente escuta sua própria voz pedindo socorro dentro do pomar.
11. Todos os moradores da lanchonete interrompem suas conversas e olham para um agente.
12. Uma raiz cresce dentro da mochila de um personagem.

Permitir editar, excluir e adicionar eventos.

## 15. Medidores narrativos

Criar um sistema genérico de medidores configuráveis.

Cada medidor deverá possuir:

- Nome.
- Descrição.
- Valor mínimo.
- Valor máximo.
- Valor atual.
- Cor.
- Visibilidade.
- Estágios.
- Consequências por estágio.
- Histórico de alterações.

### 15.1 Suspeita dos moradores

Valor inicial: 0.

Valor máximo: 5.

Estágios:

0 — Hospitalidade: moradores receptivos e prestativos.

1 — Curiosidade: moradores fazem perguntas sobre os agentes.

2 — Vigilância: agentes começam a ser observados.

3 — Obstrução: documentos desaparecem e acessos são bloqueados.

4 — Hostilidade: moradores tentam impedir a investigação.

5 — Caçada: moradores abandonam a aparência de hospitalidade e confrontam os agentes.

Permitir aumentar e diminuir o valor diretamente pelo dashboard.

### 15.2 Manifestação paranormal

Criar um segundo medidor opcional, de 0 a 6.

Representa o avanço da manifestação da entidade ancestral.

0 — Dormência.
1 — Sussurros.
2 — Alterações ambientais.
3 — Atividade das raízes.
4 — Enfraquecimento da Membrana.
5 — Manifestação iminente.
6 — Despertar da entidade.

Ambos os medidores são mecânicas narrativas homebrew.

Não confundir esses medidores com SAN ou regras oficiais de Ordem Paranormal.

## 16. Sistema de mapas

Implementar mapas interativos utilizando React Konva.

Permitir:

- Upload de mapas.
- Zoom.
- Pan.
- Modo tela cheia.
- Grid quadrado opcional.
- Ajuste do tamanho do grid.
- Criação de marcadores.
- Criação de tokens.
- Movimentação de tokens.
- Associação de tokens com personagens.
- Medição de distância.
- Anotações.
- Áreas ocultas.
- Fog of war manual.
- Revelação de regiões.
- Marcadores exclusivos do mestre.

Tipos de mapa:

- Mapa regional.
- Mapa da cidade.
- Mapa de estabelecimento.
- Mapa de combate.

Ao selecionar um marcador, abrir as informações do local correspondente.

Cada local poderá possuir:

- Nome.
- Imagem.
- Descrição pública.
- Descrição secreta.
- NPCs.
- Pistas.
- Evidências.
- Eventos.
- Mapa interno.
- Status de exploração.

Criar um mapa inicial esquemático e editável de Santa Aurora.

Locais obrigatórios:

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
- Árvore ancestral, inicialmente oculta.

## 17. Sistema de investigação

Criar um quadro de investigação inspirado em murais de evidências.

Permitir criar nós representando:

- Pessoas.
- Locais.
- Documentos.
- Objetos.
- Acontecimentos.
- Criaturas.
- Hipóteses.
- Revelações.

Permitir conectar nós através de relações visuais.

Exemplos:

- Pessoa esteve em determinado local.
- Documento menciona determinado NPC.
- Evidência pertence a uma vítima.
- Acontecimento está relacionado a um ritual.

Permitir arrastar, reorganizar, editar e excluir nós.

Persistir posições e conexões.

Criar uma visão exclusiva do mestre com todas as relações e uma visão pública contendo apenas informações reveladas.

## 18. Evidências e documentos

Cada evidência deverá possuir:

- Título.
- Tipo.
- Imagem.
- Documento opcional.
- Descrição pública.
- Descrição secreta.
- Local de descoberta.
- NPC relacionado.
- Sessão relacionada.
- Teste sugerido.
- DT sugerida.
- Informações complementares.
- Revelações associadas.
- Status de descoberta.
- Visibilidade.

Tipos:

- Fotografia.
- Carta.
- Diário.
- Jornal.
- Documento policial.
- Gravação.
- Objeto.
- Símbolo.
- Mapa.
- Mensagem.

Permitir revelar evidências individualmente aos jogadores.

Criar visualização ampliada sem informações secretas.

Permitir impressão de evidências em formato apropriado para utilização presencial.

Não esconder pistas essenciais atrás de um único teste obrigatório.

## 19. Modo apresentação

Criar uma segunda interface para exibição aos jogadores.

Essa interface deverá poder ser aberta em outra janela do navegador ou monitor.

O mestre poderá selecionar o conteúdo apresentado:

- Imagem de NPC.
- Criatura.
- Local.
- Mapa.
- Evidência.
- Documento.
- Texto narrativo.
- Ordem de iniciativa.
- Resultado público de rolagem.
- Tela escura.

Sincronizar as janelas através de BroadcastChannel e persistência local quando necessário.

Não exibir:

- Segredos.
- PV ocultos de criaturas.
- Enigmas não resolvidos.
- Anotações privadas.
- Eventos futuros.
- Marcadores ocultos.
- Rolagens secretas.

Utilizar modelos de dados públicos separados para evitar exposição acidental pela interface.

O modo apresentação local não representa uma barreira de segurança contra usuários com acesso ao mesmo perfil do navegador ou às ferramentas de desenvolvimento.

## 20. Anotações

Implementar editor de anotações com suporte a Markdown.

Permitir associar anotações a:

- Campanhas.
- Sessões.
- Personagens.
- NPCs.
- Criaturas.
- Locais.
- Evidências.

Disponibilizar busca textual, tags, favoritos e salvamento automático.

## 21. Persistência

Utilizar IndexedDB para armazenar dados e imagens.

Implementar:

- Versionamento do schema.
- Migrações.
- Salvamento automático.
- Exportação completa de campanha.
- Importação de campanha.
- Validação dos arquivos importados.
- Backup manual.
- Restauração de backup.
- Tratamento de conflitos de IDs.
- Confirmação antes de operações destrutivas.

O backup deverá incluir todos os dados e assets necessários para restaurar a campanha.

Não depender exclusivamente de localStorage.

Não enviar informações da campanha para serviços externos.

## 22. Campanha inicial: A Última Colheita

Criar seed idempotente contendo a campanha inicial.

### Configuração

- Nome: A Última Colheita.
- Sistema: Ordem Paranormal.
- Localidade: Santa Aurora, cidade fictícia de Minas Gerais.
- Quantidade de agentes: 5.
- NEX inicial: 15%.
- VD de referência do grupo: 75.
- Sessões planejadas: 5.
- Ciclo narrativo: 7 dias.
- Elemento principal: Sangue.
- Elemento secundário: Morte.
- Temática: horror folclórico, investigação e sobrevivência.

Criar cinco espaços de personagens editáveis, sem definir classes ou atributos definitivos.

### História secreta

Em 1926, Santa Aurora sofreu uma seca devastadora.

Augusto Valença, um dos fundadores, encontrou um manuscrito ocultista contendo um ritual que prometia devolver a fertilidade à terra.

O ritual foi realizado diante de uma árvore ancestral, utilizando duas vítimas humanas como oferendas.

Uma manifestação paranormal atravessou a Membrana.

A entidade passou a utilizar um espantalho como extensão física.

Durante cem anos, moradores mantiveram um pacto, oferecendo duas pessoas por ano em troca da prosperidade da cidade.

A verdadeira entidade está vinculada à árvore ancestral e utiliza a prosperidade para manter a população no local.

No centenário do primeiro ritual, a manifestação está próxima de se completar.

Os agentes precisam descobrir a verdade, impedir os próximos sacrifícios e romper o vínculo paranormal.

### Gancho inicial

A Ordem envia cinco agentes para investigar o desaparecimento de um casal e de um investigador particular.

A última mensagem do investigador foi:

"Eles sabem que estou procurando. Todo mundo aqui sabe. Tem alguma coisa naquele pomar. Se eu não voltar, não confiem em ninguém."

### NPCs iniciais

Antônio Valença:

- Prefeito.
- 63 anos.
- Líder do pacto.
- Acredita que os sacrifícios são necessários para proteger a população.

Dona Marta:

- Comerciante.
- 52 anos.
- Proprietária da lanchonete.
- Recebe os viajantes escolhidos como oferendas.

Delegado Ferreira:

- 46 anos.
- Participa do pacto por medo.
- Pode se tornar aliado dos agentes.

Helena Valença:

- 22 anos.
- Neta do prefeito.
- Desconhece a verdadeira extensão do pacto.
- Pode se tornar uma futura oferenda.

Sebastião:

- 81 anos.
- Tentou impedir um sacrifício décadas atrás.
- Conhece parte da verdade sobre a árvore ancestral.

Elias:

- Mecânico local.
- Responsável por dificultar a saída dos viajantes escolhidos.
- Guarda pertences de desaparecidos.

### Sessões iniciais

Sessão 1 — Sejam bem-vindos a Santa Aurora.

Sessão 2 — Aquilo que anda à noite.

Sessão 3 — O preço da prosperidade.

Sessão 4 — A noite da colheita.

Sessão 5 — As raízes do mal.

Criar resumos e objetivos iniciais editáveis, sem inventar uma narrativa definitiva para todas as cenas.

### Cronograma narrativo

Dia 1: chegada dos agentes.

Dia 2: chegada de um novo casal de viajantes.

Dia 3: escolha das próximas oferendas.

Dia 4: perseguição aos marcados.

Dia 5: Festa da Colheita.

Dia 6: preparação do sacrifício.

Dia 7: tentativa de conclusão do pacto.

Os acontecimentos devem ser editáveis, adiáveis e canceláveis.

### Revelações principais

1. Os desaparecimentos seguem um padrão anual.
2. Parte dos moradores participa de um pacto.
3. O espantalho é uma manifestação paranormal.
4. Os sacrifícios sustentam o vínculo.
5. A árvore ancestral é a fonte do poder.
6. A entidade está próxima de despertar completamente.

Associar pelo menos três possíveis fontes de pistas a cada revelação.

### Evidências iniciais

- Cartazes de desaparecidos.
- Fotografias dos fundadores.
- Diário do investigador.
- Diário de Augusto Valença.
- Livro de sacrifícios.
- Registros da oficina.
- Registros policiais.
- Mapa antigo da cidade.
- Fotografias do espantalho.
- Manuscrito ocultista.

Criar registros iniciais editáveis, com placeholders para os documentos e imagens definitivos.

## 23. Boss inicial: Ceifador da Colheita

Criatura homebrew com valores preliminares e editáveis.

### Estatísticas

- VD: 80.
- Elementos: Sangue, Morte e Medo.
- PV: 150.
- Defesa: 20.
- Deslocamento: 9 metros.
- AGI: 2.
- FOR: 3.
- INT: 1.
- PRE: 2.
- VIG: 3.

### Presença perturbadora

3d6 de dano mental.

Vontade DT 20 reduz à metade.

### Resistências

- Dano físico: 5.
- Sangue: 10.

### Vulnerabilidade

- Morte.

### Ações

Ceifar:

- Teste de ataque: 3d20+10, mantendo o maior d20.
- Dano: 2d8+5 de corte.

Raízes da Colheita:

- Alcance curto.
- Reflexos DT 20.
- Em caso de falha, aplica a condição agarrado.
- Permitir configurar duração e forma de escapar.

Voz dos Mortos:

- Vontade DT 20.
- Em caso de falha, aplica a condição abalado por uma rodada.

### Habilidades passivas

Regeneração Profana:

Recupera 15 PV no início do turno enquanto o Enigma de Medo estiver ativo.

Imobilidade:

Permanece inanimado durante o dia, exceto quando a árvore ancestral está ameaçada.

Retorno da Colheita:

Se reduzido a 0 PV antes da resolução do Enigma de Medo, pode retornar na noite seguinte.

### Enigma de Medo

Destruir a árvore ancestral rompe o vínculo da criatura.

Ao marcar o Enigma de Medo como resolvido:

- Desativar Regeneração Profana.
- Desativar Retorno da Colheita.
- Remover as resistências configuradas.

Não restaurar automaticamente o PV da criatura ao resolver o enigma.

Permitir desfazer a resolução.

### Outras criaturas

Criar registros preliminares para:

- Enraizados.
- Devotos da Colheita.
- Mãe das Raízes.

A Mãe das Raízes deve ser tratada inicialmente como ameaça narrativa, sem combate convencional obrigatório.

Todas as fichas homebrew devem possuir identificação de conteúdo não oficial e permitir ajustes de balanceamento.

## 24. Direção artística da campanha

Criar prompts individuais em ART_DIRECTION.md para:

- Capa da campanha.
- Seis NPCs iniciais.
- Ceifador da Colheita.
- Enraizados.
- Devotos da Colheita.
- Mãe das Raízes.
- Todos os estabelecimentos.
- Pomar.
- Árvore ancestral.
- Festa da Colheita.
- Evidências ilustradas.
- Mapas.

Manter consistência visual entre todos os assets.

Prompt-base:

"Ilustração digital 2D de horror sobrenatural brasileiro, estética de graphic novel de terror investigativo, personagens semirrealistas estilizados, contornos expressivos desenhados à mão, sombras profundas, texturas de pincel, iluminação dramática, cores dessaturadas, atmosfera ocultista e perturbadora, composição narrativa, arte original."

Negative prompt:

"Photorealistic, photography, hyperrealism, 3D render, CGI, plastic skin, childish cartoon, generic medieval fantasy, excessive neon, stock photo, watermark, logo."

Não gerar imagens definitivas utilizando serviços externos sem autorização.

## 25. Arquitetura

Organizar o projeto por funcionalidades e domínios.

Estrutura sugerida:

    src/
      app/
      components/
        ui/
        layout/
        shared/
      features/
        dashboard/
        campaigns/
        sessions/
        characters/
        npcs/
        bestiary/
        combat/
        dice/
        maps/
        investigation/
        evidence/
        inventory/
        events/
        meters/
        notes/
        presentation/
      domain/
        models/
        rules/
      infrastructure/
        database/
        repositories/
        backup/
      stores/
      hooks/
      seeds/
      assets/
      utils/
      tests/

Separar:

- Componentes visuais.
- Regras de negócio.
- Persistência.
- Estado da aplicação.
- Modelos de domínio.
- Dados da campanha.

Evitar componentes excessivamente grandes.

Evitar duplicação de regras.

Não utilizar any sem justificativa documentada.

Criar interfaces de repositório que permitam adicionar um backend futuramente.

## 26. Experiência de utilização

Priorizar desktop, especialmente resoluções de 1366x768 e 1920x1080.

Garantir funcionamento em tablets e dispositivos móveis.

Implementar:

- Feedback visual das ações.
- Estados vazios.
- Mensagens de erro.
- Confirmações.
- Tooltips.
- Navegação por teclado.
- Contraste adequado.
- Atalhos configuráveis.
- Busca global.
- Salvamento automático.

Atalhos sugeridos:

- Ctrl+K: busca global.
- Ctrl+Shift+D: rolagem de dados.
- Ctrl+Shift+E: evento de terror.
- Ctrl+Shift+M: mapas.

Evitar interceptar atalhos quando o usuário estiver digitando em campos editáveis.

## 27. Testes

Criar testes unitários para:

- Motor de dados.
- Cálculo de testes.
- Aplicação de dano.
- Recuperação de recursos.
- Iniciativa.
- Avanço de turnos.
- Regeneração de criaturas.
- Resolução de Enigma de Medo.
- Medidores narrativos.
- Sorteio de eventos.
- Validação de importações.
- Isolamento entre campanhas.

Criar testes de integração para persistência e gerenciamento das entidades.

Criar testes E2E para:

1. Abrir a aplicação.
2. Selecionar A Última Colheita.
3. Editar um agente.
4. Rolar um teste.
5. Iniciar combate.
6. Aplicar dano ao Ceifador.
7. Avançar turno e validar regeneração.
8. Resolver o Enigma de Medo.
9. Validar desativação da regeneração.
10. Sortear evento de terror.
11. Alterar suspeita.
12. Revelar uma evidência.
13. Validar o modo apresentação.
14. Exportar campanha.
15. Importar campanha.
16. Recarregar a página e validar persistência.

## 28. Critérios de aceite

A aplicação será considerada funcional quando:

- Todos os módulos implementados estiverem acessíveis pela navegação.
- Os botões executarem ações reais.
- Não existirem funcionalidades simuladas apresentadas como concluídas.
- Os dados permanecerem salvos após recarregar a página.
- A campanha inicial estiver disponível automaticamente.
- Os cinco agentes puderem ser editados.
- O boss possuir ficha funcional.
- O combate permitir controle de turnos e recursos.
- Os eventos de terror puderem ser sorteados.
- Os medidores narrativos funcionarem.
- Os mapas permitirem interação.
- As evidências puderem ser reveladas.
- O modo apresentação não exibir informações secretas na interface.
- A campanha puder ser exportada e restaurada.
- O build finalizar sem erros.
- Os testes essenciais passarem.
- O projeto puder ser publicado no GitHub Pages.

## 29. Estratégia de implementação

Antes de implementar:

1. Inspecionar o repositório atual.
2. Identificar código e configurações existentes.
3. Criar um plano de implementação.
4. Registrar decisões arquiteturais.
5. Criar um arquivo TASKS.md com as etapas e seus status.

Implementar em fases:

Fase 1 — Fundação:

- Setup.
- Arquitetura.
- Design system.
- Layout.
- Navegação.
- Banco local.
- Campanhas.
- Dashboard.
- Seed inicial.

Fase 2 — Fichas e dados:

- Agentes.
- NPCs.
- Bestiário.
- Motor de dados.
- Inventário.

Fase 3 — Combate:

- Iniciativa.
- Turnos.
- Condições.
- Recursos.
- Habilidades.
- Enigmas de Medo.

Fase 4 — Controle narrativo:

- Sessões.
- Eventos de terror.
- Medidores.
- Cronograma.
- Anotações.

Fase 5 — Investigação:

- Mapas.
- Tokens.
- Fog of war.
- Evidências.
- Quadro de investigação.

Fase 6 — Finalização:

- Modo apresentação.
- Backup.
- Importação.
- Exportação.
- Testes.
- Documentação.
- Deploy.

Ao finalizar cada fase:

- Executar lint.
- Executar typecheck.
- Executar testes.
- Executar build.
- Corrigir erros encontrados.
- Atualizar TASKS.md.

Não interromper a implementação apenas para apresentar um plano.

Prosseguir autonomamente quando não existirem bloqueios relevantes.

Não excluir código existente sem necessidade.

Não executar push ou publicar a aplicação sem autorização explícita.

## 30. Entregáveis

Entregar:

- Código-fonte funcional.
- README.md.
- SPEC.md.
- TASKS.md.
- ARCHITECTURE.md.
- ART_DIRECTION.md.
- Configuração de GitHub Actions.
- Testes automatizados.
- Seed da campanha inicial.
- Instruções de execução.
- Instruções de backup.
- Instruções de publicação.

Ao concluir, apresentar:

- Funcionalidades implementadas.
- Funcionalidades pendentes.
- Decisões técnicas.
- Limitações conhecidas.
- Resultado dos testes.
- Resultado do build.
- Comandos para executar o projeto.

Comece agora pela inspeção do repositório e implementação da Fase 1.