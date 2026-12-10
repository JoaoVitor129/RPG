import type { ClueTest } from "./clueTests";

export function TestHint({ test }: { test: ClueTest }) {
  return (
    <section className="clue-test" aria-label="Teste sugerido">
      <span className="case-id">Teste sugerido</span>
      <strong>
        {test.skill} ({test.attribute}) · DT {test.difficulty}
      </strong>
      <p>
        Role {test.attribute} d20, use o maior e some o bônus de {test.skill}.
        Com {test.attribute} 0, role 2d20 e use o menor.
      </p>
    </section>
  );
}
