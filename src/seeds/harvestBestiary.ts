export const harvestBestiary = {
  ceifador: {
    homebrew: true,
    movement: 9,
    attributes: { agi: 2, for: 3, int: 1, pre: 2, vig: 3 },
    disturbing: "3d6 de dano mental. Vontade DT 20 reduz à metade.",
    resistances: [
      { type: "Dano físico", value: 5, disabledWhenSolved: true },
      { type: "Sangue", value: 10, disabledWhenSolved: true },
    ],
    vulnerabilities: ["Morte"],
    actions: [
      {
        name: "Ceifar",
        attack: "3d20+10",
        damage: "2d8+5",
        description: "Mantenha o maior d20 no ataque. O dano é de corte.",
      },
      {
        name: "Raízes da Colheita",
        test: "Reflexos",
        difficulty: 20,
        description:
          "Alcance curto, um alvo. Na falha fica agarrado. O alvo pode gastar uma ação e tentar Atletismo DT 20 para se soltar.",
      },
      {
        name: "Voz dos Mortos",
        test: "Vontade",
        difficulty: 20,
        description: "Falha aplica abalado por uma rodada.",
      },
    ],
    passives: [
      {
        name: "Regeneração Profana",
        description:
          "Recupera 15 PV no início do turno enquanto o Enigma estiver ativo.",
        timing: "start",
        heal: 15,
        disabledWhenSolved: true,
      },
      {
        name: "Imobilidade",
        description:
          "Fica inanimado durante o dia, exceto quando a árvore ancestral é ameaçada.",
      },
      {
        name: "Retorno da Colheita",
        description:
          "Se cair a 0 PV antes de resolver o Enigma, pode voltar na noite seguinte.",
        disabledWhenSolved: true,
      },
    ],
    enigma:
      "Destruir a árvore ancestral rompe o vínculo, removendo as resistências, a regeneração e o retorno.",
    behavior: "Persegue os marcados, especialmente no pomar.",
    manifestation:
      "Manifesta-se à noite ou quando a árvore ancestral está ameaçada.",
    strategy:
      "A resolução do Enigma de Medo altera as habilidades disponíveis. Ajuste o balanceamento para a mesa.",
  },
  mae: { narrative: true },
} as const;
