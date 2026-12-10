import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Dices,
  Flag,
  MonitorUp,
  Play,
  Plus,
  Swords,
  Trash2,
  Undo2,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import {
  Check,
  EditForm,
  field,
  TextArea,
  TextField,
} from "../../components/shared/forms";
import type { Campaign } from "../../domain/campaign";
import {
  addActors,
  carryResources,
  createCombat,
  endCombat,
  nextTurn,
  orderedParticipants,
  recordCombat,
  removeActor,
  rollInitiatives,
  setInitiative,
  snapshotActor,
  sourceLabels,
  startCombat,
  undoCombat,
  type Combat,
  type Participant,
} from "../../domain/combat";
import { safe, useCampaign, useWorkspace } from "../../stores/workspace";
import {
  initiativeSlide,
  publish,
  synchronizeInitiative,
} from "../presentation/channel";
import { RollBreakdown } from "../records/DiceForm";
import { CampaignRequired, ModuleHeading, NoRecords } from "../sheets/shared";
import { AddActor, InitiativeForm, type Change } from "./CombatForms";
import { ParticipantPanel } from "./ParticipantPanel";
import { harvestEncounters } from "../../seeds/harvestScript";

export function CombatPage() {
  const campaign = useCampaign();
  return campaign ? (
    <CampaignCombat key={campaign.id} campaign={campaign} />
  ) : (
    <div className="page-stack">
      <ModuleHeading title="Combate" label="Operações" icon={Swords} />
      <CampaignRequired />
    </div>
  );
}

function CampaignCombat({ campaign }: { campaign: Campaign }) {
  const [params, setParams] = useSearchParams();
  const [create, setCreate] = useState(false);
  const [archive, setArchive] = useState<Combat>();
  const { update, feedback } = useWorkspace();
  const combat = campaign.combats.find((item) => item.frame.status !== "ended");
  const ended = campaign.combats.filter(
    (item) => item.frame.status === "ended",
  );
  const showCreate = !combat && (create || params.get("novo") === "1");
  const encounter = harvestEncounters[params.get("dia") ?? ""];
  const suggestedNpcs = campaign.npcs.filter(
    (npc) => encounter?.npcs.includes(npc.id) && npc.combat,
  );
  const suggestedBoss =
    encounter?.boss &&
    campaign.creatures.find((creature) => creature.id === "ceifador");
  const closeCreate = () => {
    setCreate(false);
    if (params.has("novo")) setParams({}, { replace: true });
  };

  function change(
    verb: string,
    transform: (current: Combat) => Combat,
    carry = false,
  ) {
    let updated: Combat | undefined;
    return update(
      campaign.id,
      (current) => {
        const currentCombat = current.combats.find(
          (item) => item.id === combat?.id,
        );
        if (!currentCombat)
          throw new Error("O combate não está mais disponível.");
        const next = transform(currentCombat);
        updated = next;
        const actors = new Map(
          currentCombat.frame.participants
            .filter((actor) => actor.source === "agent")
            .map((actor) => [actor.sourceId, actor]),
        );
        return {
          combats: current.combats.map((item) =>
            item.id === next.id ? next : item,
          ),
          ...(carry
            ? {
                agents: current.agents.map((agent) => {
                  const actor = actors.get(agent.id);
                  return actor ? carryResources(agent, actor) : agent;
                }),
              }
            : {}),
        };
      },
      verb || undefined,
    ).then(() => {
      if (updated) synchronizeInitiative(campaign.id, updated);
    });
  }

  return (
    <div className="page-stack">
      <ModuleHeading
        title="Combate"
        label="Operações"
        icon={Swords}
        action={combat ? undefined : "Novo combate"}
        add={combat ? undefined : () => setCreate(true)}
      />
      {combat ? (
        <CombatBoard
          key={combat.id}
          campaign={campaign}
          combat={combat}
          change={change}
          show={() => {
            publish(initiativeSlide(campaign.id, combat));
            feedback("Iniciativa enviada à apresentação.");
          }}
        />
      ) : (
        <div className="panel empty">
          <Swords size={27} />
          <h2>Nenhum combate ativo</h2>
          <Button variant="primary" onClick={() => setCreate(true)}>
            <Plus size={16} /> Preparar combate
          </Button>
        </div>
      )}
      {ended.length > 0 && (
        <section className="panel panel-section">
          <header className="section-head">
            <h2>
              <ClipboardList size={18} /> Combates encerrados
            </h2>
          </header>
          <ul className="record-list">
            {[...ended].reverse().map((item) => (
              <li key={item.id} className="combat-archive">
                <span>
                  {item.title}
                  <small>
                    {item.frame.round} rodada(s) ·{" "}
                    {item.frame.participants.length} participante(s)
                  </small>
                </span>
                <Button onClick={() => setArchive(item)}>Ver histórico</Button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {archive && (
        <Dialog title={archive.title} close={() => setArchive(undefined)}>
          <CombatHistory combat={archive} />
        </Dialog>
      )}
      {showCreate && (
        <Dialog title="Novo combate" close={closeCreate}>
          <EditForm
            close={closeCreate}
            submitLabel="Criar combate"
            save={async (data) => {
              const title = field(data, "title");
              if (!title) throw new Error("Informe o nome do combate.");
              await update(
                campaign.id,
                (current) => {
                  if (
                    current.combats.some(
                      (item) => item.frame.status !== "ended",
                    )
                  )
                    throw new Error("Já existe um combate ativo.");
                  const next = createCombat(title, current.activeSession);
                  const ready = addActors(next, [
                    ...current.npcs
                      .filter((npc) => data.has("npc-" + npc.id) && npc.combat)
                      .map((record) => snapshotActor({ kind: "npc", record })),
                    ...current.creatures
                      .filter((creature) => data.has("creature-" + creature.id))
                      .map((record) =>
                        snapshotActor({ kind: "creature", record }),
                      ),
                    ...(data.has("agents")
                      ? current.agents.map((record) =>
                          snapshotActor({ kind: "agent", record }),
                        )
                      : []),
                  ]);
                  return { combats: [...current.combats, ready] };
                },
                "Combate preparado.",
              );
            }}
          >
            <TextField
              name="title"
              label="Nome do combate"
              defaultValue={encounter?.title ?? "Novo combate"}
              required
              maxLength={120}
              autoFocus
            />
            {suggestedNpcs.map((npc) => (
              <Check
                key={npc.id}
                name={"npc-" + npc.id}
                label={npc.name}
                defaultChecked
              />
            ))}
            {suggestedBoss && (
              <Check
                name={"creature-" + suggestedBoss.id}
                label={suggestedBoss.name}
                defaultChecked
              />
            )}
            <Check
              name="agents"
              label="Adicionar todos os agentes da campanha"
              disabled={!campaign.agents.length}
            />
          </EditForm>
        </Dialog>
      )}
    </div>
  );
}

type BoardChange = (
  label: string,
  transform: (current: Combat) => Combat,
  carry?: boolean,
) => Promise<void>;
type BoardAction =
  | { kind: "add" | "note" | "end" | "previous" }
  | { kind: "initiative" | "remove"; actor: Participant };
function CombatBoard({
  campaign,
  combat,
  change,
  show,
}: {
  campaign: Campaign;
  combat: Combat;
  change: BoardChange;
  show: () => void;
}) {
  const [selected, setSelected] = useState<string>();
  const [action, setAction] = useState<BoardAction>();
  const close = () => setAction(undefined);
  const { frame } = combat;
  const running = frame.status === "running";
  const ordered = orderedParticipants(frame);
  const active = frame.participants.find(
    (actor) => actor.id === frame.activeId,
  );
  const actor =
    frame.participants.find((item) => item.id === selected) ??
    active ??
    ordered[0];
  const hasPrevious = combat.undo.some((item) => item.kind === "turn");
  const run: Change = (notice, transform) => change(notice, transform);
  const navigateTurn = (transform: (fight: Combat) => Combat) =>
    safe(run("", transform).then(() => setSelected(undefined)));

  return (
    <>
      <section className="panel panel-section battle-banner">
        <header className="section-head">
          <h2>
            <Swords size={19} /> {combat.title}
          </h2>
          <span className="eyebrow">
            {running ? "Rodada " + frame.round : "Preparação"}
          </span>
        </header>
        {active && (
          <p className="turn-banner">
            Turno de <strong>{active.name}</strong>
          </p>
        )}
        <div className="actions battle-controls">
          {running ? (
            <>
              <Button variant="primary" onClick={() => navigateTurn(nextTurn)}>
                <ChevronRight size={16} /> Avançar turno
              </Button>
              <Button
                disabled={!hasPrevious}
                onClick={() => setAction({ kind: "previous" })}
              >
                <ChevronLeft size={16} /> Voltar turno
              </Button>
            </>
          ) : (
            <Button
              variant="primary"
              disabled={!ordered.length}
              onClick={() => navigateTurn(startCombat)}
            >
              <Play size={15} /> Iniciar turnos
            </Button>
          )}
          <Button
            disabled={!combat.undo.length}
            onClick={() => navigateTurn((current) => undoCombat(current))}
          >
            <Undo2 size={16} /> Desfazer ação
          </Button>
          <Button disabled={!ordered.length} onClick={show}>
            <MonitorUp size={16} /> Exibir iniciativa
          </Button>
          <Button onClick={() => setAction({ kind: "end" })}>
            <Flag size={16} /> Encerrar combate
          </Button>
        </div>
      </section>
      <div className="battle-grid">
        <section className="panel panel-section initiative-panel">
          <header className="section-head">
            <h2>Iniciativa</h2>
            <Button
              size="icon"
              aria-label="Adicionar participante"
              title="Adicionar participante"
              onClick={() => setAction({ kind: "add" })}
            >
              <Plus size={17} />
            </Button>
          </header>
          {ordered.length > 0 && (
            <Button
              onClick={() =>
                safe(
                  run("Iniciativas roladas.", (current) =>
                    rollInitiatives(
                      current,
                      current.frame.participants.map((item) => item.id),
                    ),
                  ),
                )
              }
            >
              <Dices size={16} /> Rolar iniciativas
            </Button>
          )}
          <ol className="initiative-list">
            {ordered.map((item) => (
              <li
                key={item.id}
                className={item.id === frame.activeId ? "active-turn" : ""}
                aria-current={item.id === frame.activeId ? "step" : undefined}
              >
                <button
                  className="initiative-name"
                  onClick={() => setSelected(item.id)}
                  aria-pressed={actor?.id === item.id}
                >
                  <strong>{item.name}</strong>
                  <small>
                    {item.id === frame.activeId
                      ? "Em turno"
                      : frame.acted.includes(item.id)
                        ? "Já agiu"
                        : sourceLabels[item.source]}
                  </small>
                </button>
                <Button
                  size="icon"
                  title="Editar iniciativa"
                  aria-label={"Editar iniciativa de " + item.name}
                  onClick={() => setAction({ kind: "initiative", actor: item })}
                >
                  {item.initiative ?? "—"}
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  title="Rolar iniciativa"
                  aria-label={"Rolar iniciativa de " + item.name}
                  onClick={() =>
                    safe(
                      run("", (current) => rollInitiatives(current, [item.id])),
                    )
                  }
                >
                  <Dices size={15} />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  title="Remover participante"
                  disabled={item.id === frame.activeId}
                  aria-label={"Remover " + item.name + " do combate"}
                  onClick={() => setAction({ kind: "remove", actor: item })}
                >
                  <Trash2 size={14} />
                </Button>
              </li>
            ))}
          </ol>
          {!ordered.length && (
            <p className="muted">Adicione agentes, NPCs ou criaturas.</p>
          )}
        </section>
        {actor ? (
          <ParticipantPanel
            key={actor.id}
            combat={combat}
            actor={actor}
            change={run}
          />
        ) : (
          <NoRecords text="A ficha do participante aparece aqui." />
        )}
      </div>
      <section className="panel panel-section">
        <header className="section-head">
          <h2>
            <ClipboardList size={18} /> Histórico do combate
          </h2>
          <Button onClick={() => setAction({ kind: "note" })}>
            <Plus size={15} /> Registrar acontecimento
          </Button>
        </header>
        <CombatHistory combat={combat} />
      </section>
      {action?.kind === "add" && (
        <AddActor
          campaign={campaign}
          combat={combat}
          close={close}
          save={(make) =>
            run("Participante adicionado.", (current) =>
              addActors(current, [make(current)]),
            )
          }
        />
      )}
      {action?.kind === "initiative" && (
        <InitiativeForm
          actor={action.actor}
          close={close}
          save={(patch) =>
            run("Iniciativa atualizada.", (current) =>
              setInitiative(current, action.actor.id, patch),
            )
          }
        />
      )}
      {action?.kind === "remove" && (
        <Dialog title="Remover participante" close={close}>
          <p>Remover {action.actor.name} da ordem de iniciativa?</p>
          <EditForm
            close={close}
            submitLabel="Remover"
            save={() =>
              run("Participante removido.", (current) =>
                removeActor(current, action.actor.id),
              )
            }
          />
        </Dialog>
      )}
      {action?.kind === "note" && (
        <Dialog title="Registrar acontecimento" close={close}>
          <EditForm
            close={close}
            submitLabel="Registrar"
            save={(data) =>
              run("Acontecimento registrado.", (current) =>
                recordCombat(current, field(data, "note")),
              )
            }
          >
            <TextArea name="note" label="Acontecimento" required autoFocus />
          </EditForm>
        </Dialog>
      )}
      {action?.kind === "previous" && (
        <Dialog title="Voltar turno" close={close}>
          <p>
            Volta ao ponto anterior à última mudança de turno. Efeitos
            automáticos e ações registradas desde aquele avanço serão desfeitos.
          </p>
          <EditForm
            close={close}
            submitLabel="Voltar turno"
            save={() =>
              run("Turno anterior restaurado.", (current) =>
                undoCombat(current, true),
              ).then(() => setSelected(undefined))
            }
          />
        </Dialog>
      )}
      {action?.kind === "end" && (
        <Dialog title="Encerrar combate" close={close}>
          <p>
            O combate será arquivado com a ordem de iniciativa e o histórico.
          </p>
          <EditForm
            close={close}
            submitLabel="Encerrar combate"
            save={(data) =>
              change("Combate encerrado.", endCombat, data.has("carry"))
            }
          >
            <Check
              name="carry"
              label="Levar os valores atuais de PV, PE, SAN e as condições permanentes para as fichas dos agentes"
              defaultChecked
            />
          </EditForm>
        </Dialog>
      )}
    </>
  );
}
function CombatHistory({ combat }: { combat: Combat }) {
  if (!combat.log.length)
    return <p className="muted">Nenhuma ação registrada.</p>;
  return (
    <ol className="record-list combat-log">
      {[...combat.log].reverse().map((item) => (
        <li key={item.id}>
          {item.roll ? (
            <details>
              <summary>
                {item.message}
                {item.roll.secret && " · Secreta"}
              </summary>
              <RollBreakdown result={item.roll} />
            </details>
          ) : (
            <span>{item.message}</span>
          )}
          <small>
            {new Date(item.at).toLocaleTimeString("pt-BR", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })}
          </small>
        </li>
      ))}
    </ol>
  );
}
