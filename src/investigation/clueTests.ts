export type ClueTest = {
  skill: "Investigação" | "Percepção" | "Ocultismo";
  attribute: "INT" | "PRE";
  difficulty: number;
};

const investigation = (difficulty: number): ClueTest => ({
  skill: "Investigação",
  attribute: "INT",
  difficulty,
});
const perception = (difficulty: number): ClueTest => ({
  skill: "Percepção",
  attribute: "PRE",
  difficulty,
});

const clueTests: Record<string, ClueTest> = {
  P03: investigation(10),
  P05: investigation(10),
  P06: investigation(10),
  P07: investigation(15),
  P08: perception(15),
  P10: investigation(10),
  P12: investigation(15),
  A01: investigation(10),
  A06: perception(10),
  A09: investigation(10),
  A14: investigation(10),
  A17: perception(10),
};

export function discoveryTest(id: string): ClueTest | undefined {
  return clueTests[id];
}
