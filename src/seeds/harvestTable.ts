import type { Npc } from "../domain/sheets";

export const previousHarvestCombatNpcs: Record<
  string,
  Pick<NonNullable<Npc["combat"]>, "hp" | "defense" | "initiative" | "actions">
> = {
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
    next: "Se os agentes afastarem o casal, deixe essa proteção valer. A escolha de uma nova oferenda vira o problema dos devotos.",
    clues: ["oficina"],
  },
  {
    title: "Quem escolhe as oferendas",
    place: "Prefeitura",
    next: "A planta aponta o pomar. A casa antiga guarda o relato de Augusto.",
    clues: ["fundadores", "jornal-seca", "mapa-antigo"],
  },
  {
    title: "Perseguição após o anoitecer",
    place: "Entrada do Pomar Valença",
    next: "Se houver combate cedo, o Ceifador pode voltar na noite seguinte enquanto o vínculo com a árvore persistir.",
    clues: ["espantalho"],
  },
  {
    title: "Festa da Colheita",
    place: "Praça e Capela",
    next: "Ferreira pode ceder e ajudar se confrontado com o registro. Se as vítimas já estiverem seguras, os devotos tentam encontrá-las.",
    clues: ["cartaz-festa", "sacrificios"],
  },
  {
    title: "Preparação do sacrifício",
    place: "Casa abandonada do fundador",
    next: "Antes do confronto, deixe o grupo escolher quem protege as vítimas, quem distrai o Ceifador e quem rompe o vínculo.",
    clues: ["augusto", "manuscrito"],
  },
  {
    title: "A última colheita",
    place: "Pomar Valença e árvore ancestral",
    next: "A árvore destruída encerra a regeneração, as resistências e o retorno. Se o grupo salvar as vítimas sem destruir a árvore, o ritual é interrompido e a ameaça pode voltar.",
    clues: [],
  },
];
