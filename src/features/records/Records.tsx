import { useState } from "react";
import { Link } from "react-router-dom";
import { CircleDot, MapPin } from "lucide-react";
import type { Module } from "../../components/layout/modules";
import { Button } from "../../components/ui/button";
import { type Campaign } from "../../domain/campaign";
import { useCampaign, useWorkspace } from "../../stores/workspace";
import { publish } from "../presentation/channel";
import { ResetCampaign } from "../campaigns/ResetCampaign";
import { downloadCampaign } from "../campaigns/Campaigns";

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
  const feedback = useWorkspace((state) => state.feedback);
  const [location, setLocation] = useState<Campaign["locations"][number]>();
  const heading = (text: string) => <h2>{text}</h2>;
  switch (path) {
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
