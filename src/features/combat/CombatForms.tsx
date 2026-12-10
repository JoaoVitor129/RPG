import { useState } from "react";
import { Dialog } from "../../components/ui/dialog";
import {
  Check,
  EditForm,
  field,
  numberField,
  TextArea,
  TextField,
  TextSelect,
} from "../../components/shared/forms";
import type { Campaign } from "../../domain/campaign";
import { makeId } from "../../domain/campaign";
import { labels, modes, type DiceMode } from "../../domain/dice";
import {
  resourceKeys,
  resourceLabels,
  snapshotActor,
  type Combat,
  type CombatAbility,
  type Participant,
  type ResourceKey,
} from "../../domain/combat";

export type Change = (
  label: string,
  action: (combat: Combat) => Combat,
) => Promise<void>;

export function AddActor({
  campaign,
  combat,
  close,
  save,
}: {
  campaign: Campaign;
  combat: Combat;
  close: () => void;
  save: (choice: (current: Combat) => Participant) => Promise<void>;
}) {
  const used = new Set(
    combat.frame.participants
      .filter((item) => item.source === "agent")
      .map((item) => item.sourceId),
  );
  const choices = [
    ...campaign.agents
      .filter((item) => !used.has(item.id))
      .map((record) => ({ kind: "agent" as const, record })),
    ...campaign.npcs.map((record) => ({ kind: "npc" as const, record })),
    ...campaign.creatures.map((record) => ({
      kind: "creature" as const,
      record,
    })),
  ];
  return (
    <Dialog title="Adicionar participante" close={close}>
      {!choices.length ? (
        <p>Cadastre um agente, NPC ou criatura para adicionar ao combate.</p>
      ) : (
        <EditForm
          close={close}
          submitLabel="Adicionar"
          save={async (data) => {
            const choice = choices[Number(field(data, "source"))];
            if (!choice) throw new Error("Escolha uma ficha de origem.");
            await save((current) => {
              const copies = current.frame.participants.filter(
                (actor) =>
                  actor.source === choice.kind &&
                  actor.sourceId === choice.record.id,
              ).length;
              const alias =
                field(data, "alias") ||
                (copies
                  ? choice.record.name.slice(0, 105) + " [" + (copies + 1) + "]"
                  : choice.record.name);
              return snapshotActor(choice, alias);
            });
          }}
        >
          <TextSelect
            name="source"
            label="Ficha de origem"
            required
            defaultValue=""
          >
            <option value="" disabled>
              Selecione
            </option>
            {choices.map((choice, index) => (
              <option key={choice.kind + choice.record.id} value={index}>
                {choice.kind === "agent"
                  ? "Agente"
                  : choice.kind === "npc"
                    ? "NPC"
                    : "Criatura"}{" "}
                · {choice.record.name}
              </option>
            ))}
          </TextSelect>
          <TextField
            name="alias"
            label="Nome em combate"
            placeholder="Opcional"
            maxLength={120}
          />
        </EditForm>
      )}
    </Dialog>
  );
}

export function InitiativeForm({
  actor,
  close,
  save,
}: {
  actor: Participant;
  close: () => void;
  save: (
    patch: Pick<
      Participant,
      "initiative" | "initiativeExpression" | "initiativeMode"
    >,
  ) => Promise<void>;
}) {
  return (
    <Dialog title={"Iniciativa de " + actor.name} close={close}>
      <EditForm
        close={close}
        submitLabel="Salvar iniciativa"
        save={async (data) => {
          const initiative = numberField(data, "initiative");
          const initiativeExpression = field(data, "expression");
          const initiativeMode = field(data, "mode") as DiceMode;
          if (initiative !== null && !Number.isSafeInteger(initiative))
            throw new Error("Informe um valor inteiro para a iniciativa.");
          await save({ initiative, initiativeExpression, initiativeMode });
        }}
      >
        <TextField
          name="initiative"
          label="Valor de iniciativa"
          type="number"
          defaultValue={actor.initiative ?? undefined}
          autoFocus
        />
        <TextField
          name="expression"
          label="Expressão para rolar"
          defaultValue={actor.initiativeExpression}
          required
          maxLength={30}
        />
        <DiceModeField initial={actor.initiativeMode} />
      </EditForm>
    </Dialog>
  );
}

export function DiceModeField({ initial }: { initial: DiceMode }) {
  return (
    <TextSelect label="Seleção dos dados" name="mode" defaultValue={initial}>
      {modes.map((mode) => (
        <option key={mode} value={mode}>
          {labels[mode]}
        </option>
      ))}
    </TextSelect>
  );
}

export function AbilityForm({
  choice,
  close,
  save,
}: {
  choice?: CombatAbility;
  close: () => void;
  save: (ability: CombatAbility) => Promise<void>;
}) {
  const [kind, setKind] = useState<"resource" | "condition" | "none">(
    choice?.effect?.kind ?? "none",
  );
  return (
    <Dialog
      title={choice ? "Editar habilidade" : "Nova habilidade"}
      close={close}
    >
      <EditForm
        close={close}
        submitLabel="Salvar habilidade"
        save={(data) => {
          const label = field(data, "name");
          if (!label) throw new Error("Informe o nome da habilidade.");
          const value = numberField(data, "delta");
          if (kind === "resource" && !value)
            throw new Error("Informe uma alteração diferente de zero.");
          const condition = field(data, "condition");
          if (kind === "condition" && !condition)
            throw new Error("Informe a condição.");
          return save({
            id: choice?.id ?? makeId(),
            name: label,
            description: field(data, "description"),
            timing: field(data, "timing") as CombatAbility["timing"],
            enabled: data.has("enabled"),
            disabledWhenSolved: data.has("enigma"),
            effect:
              kind === "resource"
                ? {
                    kind,
                    resource: field(data, "resource") as ResourceKey,
                    delta: value!,
                  }
                : kind === "condition"
                  ? {
                      kind,
                      name: condition,
                      duration: numberField(data, "duration"),
                    }
                  : null,
          });
        }}
      >
        <TextField
          name="name"
          label="Nome da habilidade"
          required
          maxLength={120}
          defaultValue={choice?.name}
          autoFocus
        />
        <TextArea
          name="description"
          label="Descrição"
          defaultValue={choice?.description}
        />
        <div className="form-grid">
          <TextSelect
            name="timing"
            label="Momento"
            defaultValue={choice?.timing ?? "manual"}
          >
            <option value="manual">Manual</option>
            <option value="start">Início do turno</option>
            <option value="end">Fim do turno</option>
          </TextSelect>
          <TextSelect
            label="Efeito"
            value={kind}
            onChange={(event) => setKind(event.target.value as typeof kind)}
          >
            <option value="none">Registrar no histórico</option>
            <option value="resource">Alterar recurso</option>
            <option value="condition">Adicionar condição</option>
          </TextSelect>
        </div>
        {kind === "resource" && (
          <div className="form-grid">
            <TextSelect
              label="Recurso"
              name="resource"
              defaultValue={
                choice?.effect?.kind === "resource"
                  ? choice.effect.resource
                  : "hp"
              }
            >
              {resourceKeys.map((key) => (
                <option key={key} value={key}>
                  {resourceLabels[key]}
                </option>
              ))}
            </TextSelect>
            <TextField
              type="number"
              name="delta"
              label="Alteração (+ ou −)"
              required
              min={-9999}
              max={9999}
              defaultValue={
                choice?.effect?.kind === "resource"
                  ? choice.effect.delta
                  : undefined
              }
            />
          </div>
        )}
        {kind === "condition" && (
          <div className="form-grid">
            <TextField
              name="condition"
              label="Condição"
              required
              maxLength={120}
              defaultValue={
                choice?.effect?.kind === "condition"
                  ? choice.effect.name
                  : undefined
              }
            />
            <TextField
              name="duration"
              label="Duração em turnos"
              type="number"
              min={1}
              placeholder="Permanente"
              defaultValue={
                choice?.effect?.kind === "condition"
                  ? (choice.effect.duration ?? undefined)
                  : undefined
              }
            />
          </div>
        )}
        <Check
          name="enabled"
          label="Habilidade habilitada"
          defaultChecked={choice?.enabled ?? true}
        />
        <Check
          name="enigma"
          label="Desativar após resolver o Enigma"
          defaultChecked={choice?.disabledWhenSolved ?? false}
        />
        <p className="muted">
          Os efeitos automáticos são aplicados ao próprio participante. Na
          ativação manual, você escolhe o alvo.
        </p>
      </EditForm>
    </Dialog>
  );
}

export function CombatRollForm({
  title,
  formula,
  mode,
  close,
  save,
}: {
  title: string;
  formula: string;
  mode: DiceMode;
  close: () => void;
  save: (expression: string, mode: DiceMode, secret: boolean) => Promise<void>;
}) {
  return (
    <Dialog title={title} close={close}>
      <EditForm
        close={close}
        submitLabel="Rolar"
        save={(data) =>
          save(
            field(data, "expression"),
            field(data, "mode") as DiceMode,
            data.has("secret"),
          )
        }
      >
        <TextField
          name="expression"
          label="Expressão"
          required
          maxLength={30}
          defaultValue={formula}
          autoFocus
        />
        <DiceModeField initial={mode} />
        <Check name="secret" label="Rolagem secreta do mestre" />
      </EditForm>
    </Dialog>
  );
}

export function ResourceOverride({
  actor,
  close,
  save,
}: {
  actor: Participant;
  close: () => void;
  save: (values: Participant["resources"]) => Promise<void>;
}) {
  return (
    <Dialog title={"Recursos de " + actor.name} close={close}>
      <EditForm
        close={close}
        submitLabel="Salvar valores"
        save={(data) => {
          const read = (key: ResourceKey) => {
            const current = numberField(data, key + "-current"),
              max = numberField(data, key + "-max");
            if (current === null && max === null) return null;
            if (current === null || max === null || current > max)
              throw new Error(
                `${resourceLabels[key]} atual deve ter um máximo e respeitar esse máximo.`,
              );
            return { current, max };
          };
          return save({
            hp: read("hp"),
            effort: read("effort"),
            sanity: read("sanity"),
          });
        }}
      >
        {resourceKeys.map((key) => (
          <fieldset key={key} className="form-grid">
            <legend>{resourceLabels[key]}</legend>
            <TextField
              name={key + "-current"}
              label={resourceLabels[key] + " atual"}
              type="number"
              min={0}
              defaultValue={actor.resources[key]?.current}
            />
            <TextField
              name={key + "-max"}
              label={resourceLabels[key] + " máximo"}
              type="number"
              min={0}
              defaultValue={actor.resources[key]?.max}
            />
          </fieldset>
        ))}
      </EditForm>
    </Dialog>
  );
}
