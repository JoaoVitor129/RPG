import { useState } from "react";
import { Link } from "react-router-dom";
import {
  CircleDot,
  Eye,
  EyeOff,
  MapPin,
  MonitorUp,
  Pencil,
  Printer,
} from "lucide-react";
import type { Module } from "../../components/layout/modules";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import { type Campaign } from "../../domain/campaign";
import { safe, useCampaign, useWorkspace } from "../../stores/workspace";
import { evidenceSlide, publish } from "../presentation/channel";
import { downloadCampaign } from "../campaigns/Campaigns";
import { NoteForm } from "../dashboard/Dashboard";
import { DiceForm } from "./DiceForm";

export function Records({ module }: { module: Module }) {
  const campaign = useCampaign();
  return (
    <div className="page-stack">
      <header className="page-heading">
        <div>
          <p className="eyebrow">
            <module.icon size={15} /> {module.group}
          </p>
          <h1>{module.label}</h1>
        </div>
      </header>
      {module.later ? (
        <div className="empty panel">
          <module.icon size={26} />
          <h2>Programado para a {module.later.toLowerCase()}</h2>
          <Button asChild>
            <Link to="/">Voltar ao dashboard</Link>
          </Button>
        </div>
      ) : campaign ? (
        <RecordsBody key={campaign.id} path={module.path} campaign={campaign} />
      ) : module.path === "/dados" ? (
        <div className="panel panel-section">
          <DiceForm />
        </div>
      ) : (
        <div className="empty panel">
          Selecione uma campanha ativa.
          <Button asChild>
            <Link to="/campanhas">Abrir campanhas</Link>
          </Button>
        </div>
      )}
    </div>
  );
}

function RecordsBody({ path, campaign }: { path: string; campaign: Campaign }) {
  const { update, feedback } = useWorkspace();
  const [agentEdit, setAgentEdit] = useState<Campaign["agents"][number]>();
  const [location, setLocation] = useState<Campaign["locations"][number]>();
  const [expanded, setExpanded] = useState<Campaign["evidence"][number]>();
  const [noteQuery, setNoteQuery] = useState("");
  const heading = (text: string) => <h2>{text}</h2>;
  switch (path) {
    case "/sessoes":
      return campaign.sessions.length ? (
        <div className="record-grid">
          {campaign.sessions.map((session, index) => (
            <article className="panel panel-section" key={session.id}>
              <span className="eyebrow">Sessão {index + 1}</span>
              {heading(session.title)}
              <p>{session.summary}</p>
              <ul className="record-list objectives">
                {session.objectives.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
              <Button
                disabled={campaign.activeSession === session.id}
                onClick={() =>
                  safe(
                    update(
                      campaign.id,
                      () => ({ activeSession: session.id }),
                      "Sessão ativada.",
                    ),
                  )
                }
              >
                {campaign.activeSession === session.id
                  ? "Sessão ativa"
                  : "Ativar sessão"}
              </Button>
            </article>
          ))}
        </div>
      ) : (
        <p className="empty">Nenhuma sessão cadastrada.</p>
      );
    case "/agentes":
      return (
        <div className="panel panel-section">
          {campaign.agents.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Agente</th>
                    <th>NEX</th>
                    <th>PV</th>
                    <th>PE</th>
                    <th>SAN</th>
                    <th aria-label="Ações" />
                  </tr>
                </thead>
                <tbody>
                  {campaign.agents.map((agent) => (
                    <tr key={agent.id}>
                      <th scope="row">{agent.name}</th>
                      <td>{agent.nex}%</td>
                      {[agent.hp, agent.effort, agent.sanity].map(
                        (r, index) => (
                          <td key={index}>
                            {r ? (
                              <>
                                <span>
                                  {r.current}/{r.max}
                                </span>
                                <progress
                                  max={r.max || 1}
                                  value={r.current}
                                  aria-label={["PV", "PE", "SAN"][index]}
                                />
                              </>
                            ) : (
                              "—"
                            )}
                          </td>
                        ),
                      )}
                      <td>
                        <Button
                          size="icon"
                          aria-label={"Editar " + agent.name}
                          onClick={() => setAgentEdit(agent)}
                        >
                          <Pencil size={15} />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>Nenhum agente cadastrado.</p>
          )}
          {agentEdit && (
            <AgentEditor
              agent={agentEdit}
              save={(agent) =>
                update(
                  campaign.id,
                  (current) => ({
                    agents: current.agents.map((item) =>
                      item.id === agent.id ? agent : item,
                    ),
                  }),
                  "Agente atualizado.",
                )
              }
              close={() => setAgentEdit(undefined)}
            />
          )}
        </div>
      );
    case "/npcs":
      return campaign.npcs.length ? (
        <div className="record-grid">
          {campaign.npcs.map((npc) => (
            <article className="panel panel-section" key={npc.id}>
              <span className="eyebrow">
                {npc.role}
                {npc.age !== null && " · " + npc.age + " anos"}
              </span>
              {heading(npc.name)}
              <details>
                <summary>Informações do mestre</summary>
                <p>{npc.secret}</p>
              </details>
            </article>
          ))}
        </div>
      ) : (
        <p className="empty">Nenhum NPC cadastrado.</p>
      );
    case "/bestiario":
      return campaign.creatures.length ? (
        <div className="record-grid">
          {campaign.creatures.map((creature) => (
            <article className="panel panel-section" key={creature.id}>
              <span className="eyebrow">
                Homebrew {creature.elements.join(" · ")}
              </span>
              {heading(creature.name)}
              <p>{creature.description}</p>
              {creature.vd !== null && (
                <p className="clue-stats">
                  <span>VD {creature.vd}</span>
                  <span>PV {creature.hp}</span>
                  <span>Defesa {creature.defense}</span>
                </p>
              )}
              <details>
                <summary>Ficha de referência</summary>
                <p>{creature.details}</p>
              </details>
            </article>
          ))}
        </div>
      ) : (
        <p className="empty">Nenhuma criatura cadastrada.</p>
      );
    case "/mapas":
      return campaign.locations.length ? (
        <section className="panel panel-section map-panel">
          <header className="section-head">
            {heading(campaign.region || "Locais da campanha")}
          </header>
          <div className="schematic" aria-label="Mapa esquemático do mestre">
            {campaign.locations.map((item) => (
              <button
                className={item.hidden ? "map-pin hidden-pin" : "map-pin"}
                key={item.id}
                style={{ left: item.x + "%", top: item.y + "%" }}
                aria-label={item.name}
                title={item.name}
                onClick={() => setLocation(item)}
              >
                <MapPin size={17} />
              </button>
            ))}
          </div>
          {location && (
            <div className="map-detail">
              <h3>{location.name}</h3>
              <p>
                {location.hidden
                  ? "Marcador exclusivo do mestre"
                  : "Local da campanha"}
              </p>
            </div>
          )}
          <ul className="map-legend">
            {campaign.locations.map((item) => (
              <li key={item.id}>
                <button onClick={() => setLocation(item)}>
                  {item.name}
                  {item.hidden ? " · oculto" : ""}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="empty">Nenhum local cadastrado.</p>
      );
    case "/investigacao":
      return campaign.revelations.length ? (
        <section className="panel panel-section">
          <header className="section-head">
            {heading("Revelações do mestre")}
          </header>
          <div className="record-list">
            {campaign.revelations.map((item) => (
              <details key={item.title}>
                <summary>{item.title}</summary>
                <ul>
                  {item.sources.map((source) => (
                    <li key={source}>
                      {campaign.evidence.find(
                        (evidence) => evidence.id === source,
                      )?.title ?? source}
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </section>
      ) : (
        <p className="empty">Nenhuma revelação cadastrada.</p>
      );
    case "/evidencias":
      return (
        <>
          <div className="record-grid">
            {campaign.evidence.map((evidence) => (
              <article className="panel panel-section" key={evidence.id}>
                <span className="eyebrow">
                  {evidence.type} ·{" "}
                  {evidence.revealed ? "Revelada" : "Pendente"}
                </span>
                {heading(evidence.title)}
                <p>{evidence.publicText}</p>
                <details>
                  <summary>Informações secretas</summary>
                  <p>{evidence.secret}</p>
                </details>
                <div className="actions">
                  <Button
                    onClick={() => {
                      safe(
                        update(
                          campaign.id,
                          (current) => ({
                            evidence: current.evidence.map((item) =>
                              item.id === evidence.id
                                ? { ...item, revealed: !item.revealed }
                                : item,
                            ),
                          }),
                          evidence.revealed
                            ? "Evidência ocultada."
                            : "Evidência revelada.",
                        ).then(() => {
                          if (evidence.revealed) publish({ kind: "black" });
                        }),
                      );
                    }}
                  >
                    {evidence.revealed ? (
                      <EyeOff size={15} />
                    ) : (
                      <Eye size={15} />
                    )}
                    {evidence.revealed ? "Ocultar" : "Revelar"}
                  </Button>
                  <Button
                    disabled={!evidence.revealed}
                    onClick={() => {
                      publish(evidenceSlide(evidence));
                      feedback("Evidência enviada à apresentação.");
                    }}
                  >
                    <MonitorUp size={15} /> Exibir
                  </Button>
                  <Button
                    disabled={!evidence.revealed}
                    onClick={() => setExpanded(evidence)}
                  >
                    Ampliar
                  </Button>
                </div>
              </article>
            ))}
          </div>
          {!campaign.evidence.length && (
            <p className="empty">Nenhuma evidência cadastrada.</p>
          )}
          {expanded && (
            <Dialog title={expanded.title} close={() => setExpanded(undefined)}>
              <p>{expanded.publicText}</p>
              <Button className="print-button" onClick={() => window.print()}>
                <Printer size={16} /> Imprimir
              </Button>
            </Dialog>
          )}
        </>
      );
    case "/dados":
      return (
        <div className="dashboard-grid">
          <section className="panel panel-section">
            <header className="section-head">
              {heading("Rolagem rápida")}
            </header>
            <DiceForm campaign={campaign} />
          </section>
          <section className="panel panel-section">
            <header className="section-head">
              {heading("Atividade da campanha")}
            </header>
            <ul className="record-list">
              {campaign.activity.slice(0, 20).map((item, index) => (
                <li key={index}>
                  {item.body}
                  <small>{new Date(item.at).toLocaleString("pt-BR")}</small>
                </li>
              ))}
            </ul>
            {!campaign.activity.length && (
              <p className="muted">Nenhuma atividade registrada.</p>
            )}
          </section>
        </div>
      );
    case "/anotacoes":
      return (
        <div className="dashboard-grid">
          <section className="panel panel-section">
            <header className="section-head">{heading("Nova anotação")}</header>
            <NoteForm campaign={campaign} />
          </section>
          <section className="panel panel-section">
            <header className="section-head">
              {heading("Caderno do mestre")}
            </header>
            <input
              placeholder="Buscar anotação"
              aria-label="Buscar anotação"
              value={noteQuery}
              onChange={(event) => setNoteQuery(event.target.value)}
            />
            <ul className="record-list">
              {campaign.notes
                .filter((note) =>
                  note.body
                    .toLocaleLowerCase("pt-BR")
                    .includes(noteQuery.toLocaleLowerCase("pt-BR")),
                )
                .map((note) => (
                  <li key={note.id}>
                    {note.body}
                    <small>{new Date(note.at).toLocaleString("pt-BR")}</small>
                  </li>
                ))}
            </ul>
            {!campaign.notes.length && (
              <p className="muted">Nenhuma anotação registrada.</p>
            )}
          </section>
        </div>
      );
    case "/configuracoes":
      return (
        <section className="panel panel-section">
          <header className="section-head">
            {heading("Dados e apresentação")}
          </header>
          <p className="muted">
            Os dados são armazenados no IndexedDB deste perfil do navegador.
          </p>
          <div className="actions">
            <Button onClick={() => downloadCampaign(campaign)}>
              Exportar campanha ativa
            </Button>
            <Button asChild>
              <Link to="/campanhas">Importar ou gerenciar</Link>
            </Button>
            <Button
              onClick={() => {
                publish({ kind: "black" });
                feedback("Apresentação escurecida.");
              }}
            >
              <CircleDot size={15} /> Tela escura
            </Button>
          </div>
        </section>
      );
    default:
      return null;
  }
}

function AgentEditor({
  agent,
  save,
  close,
}: {
  agent: Campaign["agents"][number];
  save: (agent: Campaign["agents"][number]) => Promise<void>;
  close: () => void;
}) {
  const [issue, setIssue] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Dialog title={"Editar " + agent.name} close={close}>
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          const name = String(fields.get("name")).trim();
          const resource = (key: string) => {
            const max = String(fields.get(key + "-max") ?? "");
            const current = String(fields.get(key + "-current") ?? "");
            if (!max && !current) return null;
            if (!max || !current || Number(current) > Number(max))
              throw new Error(
                "Preencha atual e máximo. O valor atual deve respeitar o máximo.",
              );
            return { current: Number(current), max: Number(max) };
          };
          try {
            if (!name) throw new Error("Informe o nome do agente.");
            const next = {
              ...agent,
              name,
              nex: Number(fields.get("nex")),
              hp: resource("hp"),
              effort: resource("effort"),
              sanity: resource("sanity"),
            };
            setBusy(true);
            setIssue("");
            void save(next)
              .then(close)
              .catch(() => setIssue("Não foi possível salvar o agente."))
              .finally(() => setBusy(false));
          } catch (error) {
            setIssue((error as Error).message);
          }
        }}
      >
        <label>
          Nome
          <input
            name="name"
            maxLength={120}
            required
            defaultValue={agent.name}
            autoFocus
          />
        </label>
        <label>
          NEX (%)
          <input
            name="nex"
            type="number"
            min={0}
            max={100}
            required
            defaultValue={agent.nex}
          />
        </label>
        {(["hp", "effort", "sanity"] as const).map((key, index) => (
          <fieldset className="form-grid" key={key}>
            <legend>{["PV", "PE", "SAN"][index]}</legend>
            <label>
              Atual
              <input
                type="number"
                min={0}
                name={key + "-current"}
                defaultValue={agent[key]?.current}
              />
            </label>
            <label>
              Máximo
              <input
                type="number"
                min={0}
                name={key + "-max"}
                defaultValue={agent[key]?.max}
              />
            </label>
          </fieldset>
        ))}
        {issue && (
          <p className="field-error" role="alert">
            {issue}
          </p>
        )}
        <Button type="submit" variant="primary" disabled={busy}>
          Salvar agente
        </Button>
      </form>
    </Dialog>
  );
}
