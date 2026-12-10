import { useState } from "react";
import { Dices } from "lucide-react";
import { Button } from "../../components/ui/button";
import type { Campaign } from "../../domain/campaign";
import { rollDice } from "../../domain/dice";
import { safe, useWorkspace } from "../../stores/workspace";

export function DiceForm({ campaign }: { campaign?: Campaign }) {
  const [expression, setExpression] = useState("1d20");
  const [result, setResult] = useState<ReturnType<typeof rollDice>>();
  const [error, setError] = useState("");
  const update = useWorkspace((state) => state.update);
  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        try {
          const next = rollDice(expression);
          setResult(next);
          setError("");
          if (campaign)
            safe(
              update(campaign.id, (current) => ({
                activity: [
                  {
                    body: `Rolagem ${expression} = ${next.total}`,
                    at: new Date().toISOString(),
                  },
                  ...current.activity,
                ],
              })),
            );
        } catch (issue) {
          setResult(undefined);
          setError((issue as Error).message);
        }
      }}
    >
      <label>
        Expressão
        <input
          value={expression}
          onChange={(event) => setExpression(event.target.value)}
          autoFocus
        />
      </label>
      <Button type="submit" variant="primary">
        <Dices size={16} /> Rolar
      </Button>
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
      {result && (
        <output className="dice-result">
          <strong>{result.total}</strong>
          <span>
            Dados: {result.dice.join(", ")} · Modificador: {result.modifier}
          </span>
        </output>
      )}
    </form>
  );
}
