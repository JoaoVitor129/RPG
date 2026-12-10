import { npcCombat, npcSchema } from "../domain/sheets";

export const harvestCombatNpcs: Partial<
  Record<string, ReturnType<typeof npcCombat.parse>>
> = {
  antonio: npcCombat.parse({
    hp: 22,
    defense: 13,
    initiative: "1d20+2",
    movement: 9,
    attributes: { agi: 1, for: 1, int: 2, pre: 3, vig: 1 },
    actions:
      "Quer ganhar tempo para o rito. Use a bengala apenas contra quem fecha a saída. Se ficar isolado ou com 11 PV ou menos, propõe uma troca e tenta escapar.",
    attacks: [
      {
        name: "Bengala",
        attack: "1d20+4",
        damage: "1d6+1",
        description: "Corpo a corpo, dano de impacto.",
      },
      {
        name: "Cerquem a saída",
        description:
          "Em vez de atacar, aponta uma passagem a um devoto que possa ouvi-lo. O devoto decide como bloquear a passagem no próprio turno.",
      },
    ],
  }),
  ferreira: npcCombat.parse({
    hp: 28,
    defense: 15,
    initiative: "2d20+5",
    movement: 9,
    attributes: { agi: 2, for: 2, int: 1, pre: 1, vig: 2 },
    actions:
      "Busca cobertura e tenta conter antes de atirar. O registro das oferendas e uma saída para os civis podem fazê-lo mudar de lado. Se aliado, protege a retirada.",
    attacks: [
      {
        name: "Revólver",
        attack: "2d20+5",
        damage: "2d6",
        description: "Alcance curto, dano balístico. Use o maior d20.",
      },
      {
        name: "Contenção",
        test: "Fortitude",
        difficulty: 14,
        description:
          "Corpo a corpo. Na falha, alvo fica agarrado até Ferreira soltar ou o alvo gastar uma ação e passar em Atletismo DT 14.",
      },
    ],
  }),
  elias: npcCombat.parse({
    hp: 24,
    defense: 14,
    initiative: "1d20+2",
    movement: 9,
    attributes: { agi: 1, for: 3, int: 1, pre: 1, vig: 2 },
    actions:
      "Trava uma passagem e tenta pegar o objeto ou a pessoa que o culto quer. Recua se o contornarem ou se chegar a 12 PV.",
    attacks: [
      {
        name: "Chave inglesa",
        attack: "3d20+5",
        damage: "1d8+3",
        description: "Corpo a corpo, dano de impacto. Use o maior d20.",
      },
      {
        name: "Empurrão",
        test: "Fortitude",
        difficulty: 15,
        description:
          "Corpo a corpo. Na falha, empurra o alvo 3 m em direção à saída ou para longe da prova.",
      },
    ],
  }),
};

export const devoto = npcSchema.parse({
  id: "devoto-da-colheita",
  name: "Devoto da Colheita",
  role: "Vigia do pacto · use uma cópia por inimigo",
  age: null,
  secret: "Tem mais medo do Ceifador do que dos agentes.",
  combat: {
    hp: 15,
    defense: 13,
    initiative: "1d20+2",
    movement: 9,
    attributes: { agi: 1, for: 2, int: 1, pre: 1, vig: 1 },
    actions:
      "Prioriza separar a vítima do resgate. Em dupla, um bloqueia a rota e o outro conduz o refém. Foge quando a árvore cai ou quando fica sozinho sem apoio.",
    attacks: [
      {
        name: "Facão",
        attack: "2d20+3",
        damage: "1d6+2",
        description: "Corpo a corpo, dano de corte. Use o maior d20.",
      },
      {
        name: "Laço",
        test: "Reflexos",
        difficulty: 13,
        description:
          "Alcance de 3 m. Na falha, alvo fica agarrado até o devoto perder a corda ou o alvo gastar uma ação e passar em Atletismo DT 13.",
      },
    ],
  },
});

export const ceifadorTactics = {
  special:
    "Uma ação ofensiva por turno. Presença perturbadora na primeira manifestação diante de cada personagem. Raízes: alcance curto e um alvo. O alvo agarrado pode gastar uma ação e tentar Atletismo DT 20 para escapar. Voz dos Mortos: um alvo em alcance curto que possa ouvir.",
  phases:
    "Vínculo intacto · Regenera 15 PV no início do turno e persegue os marcados.\nVínculo rompido · Desative resistências, regeneração e retorno ao resolver o Enigma. O Ceifador ainda pode lutar com as ações restantes.",
};
