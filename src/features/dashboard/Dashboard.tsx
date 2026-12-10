import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ChevronRight,
  CircleDot,
  Clock3,
  Dices,
  Fingerprint,
  Map,
  MapPin,
  Minus,
  NotebookPen,
  Plus,
  Radar,
  Shield,
  Sparkles,
  Swords,
  Users,
  Zap,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import {
  advanceClock,
  changeMeter,
  makeId,
  periods,
  type Campaign,
  type Meter,
} from "../../domain/campaign";
import { randomIndex } from "../../domain/dice";
import { safe, useCampaign, useWorkspace } from "../../stores/workspace";
import { coverUrl } from "../campaigns/cover";
import { DiceForm } from "../records/DiceForm";

export function NoteForm({
  campaign,
  complete,
}: {
  campaign: Campaign;
  complete?: () => void;
}) {
  const [body, setBody] = useState("");
  const update = useWorkspace((state) => state.update);
  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        const note = body.trim();
        if (!note) return;
        safe(
          update(
            campaign.id,
            (current) => ({
              notes: [
                { id: makeId(), body: note, at: new Date().toISOString() },
                ...current.notes,
              ],
            }),
            "Anotação registrada.",
          ).then(() => {
            setBody("");
            complete?.();
          }),
        );
      }}
    >
      <label>
        Anotação
        <textarea
          rows={4}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Registre o que aconteceu em mesa..."
          autoFocus
        />
      </label>
      <Button variant="primary" type="submit" disabled={!body.trim()}>
        Salvar anotação
      </Button>
    </form>
  );
}

function MeterRow({
  meter,
  adjust,
}: {
  meter: Meter;
  adjust: (delta: number) => void;
}) {
  return (
    <div className={`meter ${meter.id === "manifestacao" ? "violet" : ""}`}>
      <div className="meter-title">
        <strong>{meter.name}</strong>
        <span>
          {meter.value} <small>/ {meter.stages.length - 1}</small>
        </span>
      </div>
      <div className="meter-segments" aria-hidden="true">
        {meter.stages.slice(1).map((stage, index) => (
          <i
            key={index}
            className={index < meter.value ? "filled" : ""}
            title={stage.name}
          />
        ))}
      </div>
      <div className="meter-footer">
        <p title={meter.stages[meter.value].consequence}>
          <span className="meter-dot" />
          {meter.stages[meter.value].name}
        </p>
        <div className="actions">
          <Button
            size="icon"
            aria-label={"Diminuir " + meter.name}
            disabled={!meter.value}
            onClick={() => adjust(-1)}
          >
            <Minus size={14} />
          </Button>
          <Button
            size="icon"
            aria-label={"Aumentar " + meter.name}
            disabled={meter.value >= meter.stages.length - 1}
            onClick={() => adjust(1)}
          >
            <Plus size={14} />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function Dashboard() {
  const campaign = useCampaign();
  const { update } = useWorkspace();
  const [dialog, setDialog] = useState<"dice" | "note" | "event" | null>(null);
  const [event, setEvent] = useState<{ index: number; text: string }>();
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        (event.target as HTMLElement | null)?.closest(
          "input, textarea, select, [contenteditable]",
        )
      )
        return;
      if (
        campaign?.events.length &&
        event.ctrlKey &&
        event.shiftKey &&
        event.key.toLowerCase() === "e"
      ) {
        event.preventDefault();
        setEvent(undefined);
        setDialog("event");
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [campaign]);
  if (!campaign)
    return (
      <section className="page-stack">
        <header className="page-heading">
          <div>
            <p className="eyebrow">Central do mestre</p>
            <h1>Dashboard</h1>
          </div>
        </header>
        <div className="panel empty">
          <BookOpen size={28} />
          <h2>Nenhuma campanha ativa</h2>
          <Button asChild variant="primary">
            <Link to="/campanhas">Abrir campanhas</Link>
          </Button>
        </div>
      </section>
    );

  const session = campaign.sessions.find(
    (item) => item.id === campaign.activeSession,
  );
  const sessionNumber = session ? campaign.sessions.indexOf(session) + 1 : 0;
  const cover = coverUrl(campaign.cover);
  const found = campaign.evidence.filter((item) => item.discovered).length;
  const combatActive = campaign.combats.some(
    (item) => item.frame.status !== "ended",
  );
  const next = campaign.timeline
    .filter((item) => item.day >= campaign.day)
    .slice(0, 3);
  const dayIsLast = campaign.day >= campaign.cycle;
  const clock = (wholeDay: boolean) =>
    safe(
      update(
        campaign.id,
        (current) => advanceClock(current, wholeDay),
        "Cronograma atualizado.",
      ),
    );

  return (
    <div className="dashboard page-stack">
      <header className="page-heading dashboard-heading">
        <div>
          <p className="eyebrow">
            <span className="red-square" /> Central do mestre
          </p>
          <h1>Dashboard</h1>
        </div>
        <Button asChild>
          <Link to="/campanhas">
            <BookOpen size={16} /> Gerenciar campanha <ArrowUpRight size={14} />
          </Link>
        </Button>
      </header>
      <section className="hero" aria-label="Campanha ativa">
        {cover && <img className="hero-image" src={cover} alt="" />}
        <div className="hero-shade" />
        <div className="hero-content">
          <span className="hero-tag">
            <span className="local-dot" /> Campanha ativa
          </span>
          <h2>{campaign.name}</h2>
          {campaign.description && <p>{campaign.description}</p>}
          <div className="hero-meta">
            {campaign.region && (
              <span>
                <MapPin size={14} /> {campaign.region}
              </span>
            )}
            <span>
              <CircleDot size={13} /> {campaign.system}
            </span>
          </div>
        </div>
      </section>
      <section className="stat-strip panel" aria-label="Contexto da mesa">
        <div className="stat">
          <span className="stat-icon">
            <CalendarDays size={19} />
          </span>
          <div>
            <small>Sessão atual</small>
            <strong>
              {sessionNumber
                ? "Sessão " + String(sessionNumber).padStart(2, "0")
                : "Sem sessão"}
            </strong>
          </div>
        </div>
        <div className="stat">
          <span className="stat-icon">
            <Clock3 size={19} />
          </span>
          <div>
            <small>Tempo narrativo</small>
            <strong>
              Dia {campaign.day} <span>· {periods[campaign.period]}</span>
            </strong>
          </div>
        </div>
        <div className="stat">
          <span className="stat-icon">
            <Users size={19} />
          </span>
          <div>
            <small>Agentes</small>
            <strong>
              {campaign.agents.length} <span>em campo</span>
            </strong>
          </div>
        </div>
        <div className="stat">
          <span className="stat-icon">
            <Shield size={19} />
          </span>
          <div>
            <small>VD de referência</small>
            <strong>{campaign.referenceVd}</strong>
          </div>
        </div>
      </section>
      <div className="dashboard-grid">
        <div className="dashboard-column">
          <section className="panel panel-section">
            <header className="section-head">
              <h2>
                <Zap size={18} /> Ações rápidas
              </h2>
            </header>
            <div className="quick-actions">
              <Button onClick={() => setDialog("dice")}>
                <Dices size={17} /> Rolar dados
              </Button>
              <Button
                onClick={() => {
                  setEvent(undefined);
                  setDialog("event");
                }}
                disabled={!campaign.events.length}
              >
                <Sparkles size={17} /> Evento de terror
              </Button>
              <Button
                onClick={() => clock(false)}
                disabled={dayIsLast && campaign.period === periods.length - 1}
              >
                <Clock3 size={17} /> Avançar horário
              </Button>
              <Button onClick={() => clock(true)} disabled={dayIsLast}>
                <CalendarDays size={17} /> Avançar dia
              </Button>
              <Button asChild>
                <Link to={combatActive ? "/combate" : "/combate?novo=1"}>
                  <Swords size={17} />{" "}
                  {combatActive ? "Abrir combate" : "Iniciar combate"}
                </Link>
              </Button>
              <Button asChild>
                <Link to="/mapas">
                  <Map size={17} /> Abrir mapa
                </Link>
              </Button>
              <Button asChild>
                <Link to="/evidencias">
                  <Fingerprint size={17} /> Revelar evidência
                </Link>
              </Button>
              <Button onClick={() => setDialog("note")}>
                <NotebookPen size={17} /> Registrar anotação
              </Button>
            </div>
          </section>
          <section className="panel panel-section">
            <header className="section-head">
              <h2>
                <Users size={18} /> Agentes em campo
              </h2>
              <Link className="section-link" to="/agentes">
                Ver agentes <ChevronRight size={14} />
              </Link>
            </header>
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
                    </tr>
                  </thead>
                  <tbody>
                    {campaign.agents.map((agent, index) => (
                      <tr key={agent.id}>
                        <th scope="row">
                          <span className="agent-avatar">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          {agent.name}
                        </th>
                        <td>{agent.nex}%</td>
                        {[agent.hp, agent.effort, agent.sanity].map(
                          (resource, i) => (
                            <td key={i}>
                              {resource
                                ? resource.current + "/" + resource.max
                                : "—"}
                            </td>
                          ),
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted">Nenhum agente cadastrado.</p>
            )}
          </section>
          <section className="panel panel-section">
            <header className="section-head">
              <h2>
                <NotebookPen size={18} /> Anotações recentes
              </h2>
              <Link className="section-link" to="/anotacoes">
                Ver anotações <ChevronRight size={14} />
              </Link>
            </header>
            {campaign.notes.length ? (
              <ul className="record-list">
                {campaign.notes.slice(0, 3).map((note) => (
                  <li key={note.id}>{note.body}</li>
                ))}
              </ul>
            ) : (
              <p className="muted">Nenhuma anotação registrada.</p>
            )}
          </section>
        </div>
        <div className="dashboard-column">
          <section className="panel panel-section">
            <header className="section-head">
              <h2>
                <Activity size={18} /> Medidores narrativos
              </h2>
            </header>
            {campaign.meters.length ? (
              campaign.meters.map((meter) => (
                <MeterRow
                  key={meter.id}
                  meter={meter}
                  adjust={(delta) =>
                    safe(
                      update(campaign.id, (current) => ({
                        meters: current.meters.map((item) =>
                          item.id === meter.id
                            ? changeMeter(item, delta)
                            : item,
                        ),
                      })),
                    )
                  }
                />
              ))
            ) : (
              <p className="muted">Nenhum medidor nesta campanha.</p>
            )}
          </section>
          <section className="panel panel-section">
            <header className="section-head">
              <h2>
                <Radar size={18} /> Próximos acontecimentos
              </h2>
            </header>
            {next.length ? (
              <ul className="timeline">
                {next.map((item, index) => (
                  <li key={index}>
                    <span>Dia {item.day}</span>
                    {item.title}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">Nenhum acontecimento programado.</p>
            )}
          </section>
          <section className="panel panel-section">
            <header className="section-head">
              <h2>
                <BookOpen size={18} /> Objetivos atuais
              </h2>
            </header>
            {session?.objectives.length ? (
              <ul className="record-list objectives">
                {session.objectives.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="muted">Selecione uma sessão com objetivos.</p>
            )}
            {session && (
              <p className="muted session-caption">{session.title}</p>
            )}
          </section>
          <section className="panel panel-section">
            <header className="section-head">
              <h2>
                <Fingerprint size={18} /> Pistas
              </h2>
              <Link className="section-link" to="/evidencias">
                Ver evidências <ChevronRight size={14} />
              </Link>
            </header>
            <div className="clue-stats">
              <span>
                <strong>{found}</strong> descobertas
              </span>
              <span>
                <strong>{campaign.evidence.length - found}</strong> pendentes
              </span>
            </div>
            {found > 0 && (
              <ul className="record-list">
                {campaign.evidence
                  .filter((item) => item.discovered)
                  .map((item) => (
                    <li key={item.id}>{item.title}</li>
                  ))}
              </ul>
            )}
          </section>
          <section className="panel panel-section">
            <header className="section-head">
              <h2>
                <Users size={18} /> NPCs relevantes
              </h2>
              <Link className="section-link" to="/npcs">
                Ver NPCs <ChevronRight size={14} />
              </Link>
            </header>
            {campaign.npcs.length ? (
              <ul className="record-list">
                {campaign.npcs.slice(0, 3).map((npc) => (
                  <li key={npc.id}>
                    {npc.name}
                    <small>{npc.role}</small>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">Nenhum NPC cadastrado.</p>
            )}
          </section>
        </div>
      </div>
      {dialog === "dice" && (
        <Dialog title="Rolagem rápida" close={() => setDialog(null)}>
          <DiceForm campaign={campaign} />
        </Dialog>
      )}
      {dialog === "note" && (
        <Dialog title="Registrar anotação" close={() => setDialog(null)}>
          <NoteForm campaign={campaign} complete={() => setDialog(null)} />
        </Dialog>
      )}
      {dialog === "event" && (
        <Dialog title={campaign.eventTable} close={() => setDialog(null)}>
          {event && (
            <div className="event-result">
              <span className="eyebrow">Resultado {event.index + 1}</span>
              <p>{event.text}</p>
            </div>
          )}
          <Button
            variant="primary"
            disabled={!campaign.events.length}
            onClick={() => {
              const index = randomIndex(campaign.events.length);
              const text = campaign.events[index];
              setEvent({ index, text });
              safe(
                update(campaign.id, (current) => ({
                  activity: [
                    { body: text, at: new Date().toISOString() },
                    ...current.activity,
                  ],
                })),
              );
            }}
          >
            <Dices size={17} /> Sortear evento
          </Button>
        </Dialog>
      )}
    </div>
  );
}
