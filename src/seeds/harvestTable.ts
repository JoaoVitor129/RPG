import type { Npc } from "../domain/sheets";

export const harvestCombatNpcs: Record<string, NonNullable<Npc["combat"]>> = {
  antonio: {
    hp: 22,
    defense: 13,
    initiative: "1d20+2",
    actions:
      "AGI 1 · FOR 1 · INT 2 · PRE 3 · VIG 1. Bengala (+4, 1d6+1 impacto). Na praça, tenta cercar a saída com os devotos. Se ficar isolado, negocia.",
  },
  ferreira: {
    hp: 28,
    defense: 15,
    initiative: "2d20+5",
    actions:
      "AGI 2 · FOR 2 · INT 1 · PRE 1 · VIG 2. Revólver (maior de 2d20+5, 2d6 balístico). Se os agentes mostrarem o registro das oferendas, pode entregar a chave e lutar ao lado deles.",
  },
  elias: {
    hp: 24,
    defense: 14,
    initiative: "1d20+2",
    actions:
      "AGI 1 · FOR 3 · INT 1 · PRE 1 · VIG 2. Chave inglesa (maior de 3d20+5, 1d8+3 impacto). Bloqueia a passagem e recua se os agentes o contornarem.",
  },
};

export const harvestBeats = [
  {
    title: "Chegada e desaparecimentos",
    place: "Praça, Pousada Primavera e Delegacia",
    lead: "Entregue a missão da Ordem. Na praça estão os cartazes. Na pousada, os pertences de Rafael apontam para o pomar. Na delegacia, o caso de 2023 indica que o casal atual tem precedentes.",
    next: "Se travarem na delegacia, a mensagem de Rafael ainda leva ao pomar.",
    clues: [
      "cartazes",
      "cartaz-rafael",
      "mensagens-rafael",
      "investigador",
      "policia",
    ],
  },
  {
    title: "O novo casal chega",
    place: "Lanchonete Boa Safra e Oficina do Elias",
    lead: "Apresente dois viajantes recém-chegados. Dona Marta se oferece para ajudá-los, e Elias pode reter o veículo. O livro de serviços permite ligar os carros à cronologia.",
    next: "Se os agentes afastarem o casal, deixe essa proteção valer. A escolha de uma nova oferenda vira o problema dos devotos.",
    clues: ["oficina"],
  },
  {
    title: "Quem escolhe as oferendas",
    place: "Prefeitura",
    lead: "A foto dos fundadores, o jornal da seca e a planta de 1926 ligam a família Valença ao pomar e à origem da prosperidade. Helena pode abrir o arquivo se os agentes conquistarem sua confiança.",
    next: "A planta aponta o pomar. A casa antiga guarda o relato de Augusto.",
    clues: ["fundadores", "jornal-seca", "mapa-antigo"],
  },
  {
    title: "Perseguição após o anoitecer",
    place: "Entrada do Pomar Valença",
    lead: "Mostre a fotografia do espantalho e deixe o grupo decidir se segue os marcados ou recua. Use o mapa noturno. A criatura costuma perseguir longe das testemunhas.",
    next: "Se houver combate cedo, o Ceifador pode voltar na noite seguinte enquanto o vínculo com a árvore persistir.",
    clues: ["espantalho"],
  },
  {
    title: "Festa da Colheita",
    place: "Praça e Capela",
    lead: "Use a festa como cobertura para os devotos. Na sacristia, o registro das oferendas mostra o padrão anual. Dê aos agentes uma chance de tirar as vítimas da rota antes de alguém chegar ao pomar.",
    next: "Ferreira pode ceder e ajudar se confrontado com o registro. Se as vítimas já estiverem seguras, os devotos tentam encontrá-las.",
    clues: ["cartaz-festa", "sacrificios"],
  },
  {
    title: "Preparação do sacrifício",
    place: "Casa abandonada do fundador",
    lead: "O diário e o manuscrito revelam o pacto e a árvore ancestral. Sebastião pode indicar onde procurar se a casa estiver fora do alcance.",
    next: "Antes do confronto, deixe o grupo escolher quem protege as vítimas, quem distrai o Ceifador e quem rompe o vínculo.",
    clues: ["augusto", "manuscrito"],
  },
  {
    title: "A última colheita",
    place: "Pomar Valença e árvore ancestral",
    lead: "Conduza o confronto com dois objetivos visíveis: salvar as vítimas e destruir a árvore. Quando a árvore cair, resolva o Enigma na ficha do Ceifador em Combate.",
    next: "A árvore destruída encerra a regeneração, as resistências e o retorno. Se o grupo salvar as vítimas sem destruir a árvore, o ritual é interrompido e a ameaça pode voltar.",
    clues: [],
  },
];
