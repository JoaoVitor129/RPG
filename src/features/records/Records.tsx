import { useState } from "react";
import { Link } from "react-router-dom";
import { CircleDot, MapPin } from "lucide-react";
import type { Module } from "../../components/layout/modules";
import { Button } from "../../components/ui/button";
import { type Campaign } from "../../domain/campaign";
import { safe, useCampaign, useWorkspace } from "../../stores/workspace";
import { publish } from "../presentation/channel";
import { ResetCampaign } from "../campaigns/ResetCampaign";
import { downloadCampaign } from "../campaigns/Campaigns";
import { NoteForm } from "../dashboard/Dashboard";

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
      {campaign ? (
        <RecordsBody key={campaign.id} path={module.path} campaign={campaign} />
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
  const [location, setLocation] = useState<Campaign["locations"][number]>();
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
            <ResetCampaign campaign={campaign} />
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
