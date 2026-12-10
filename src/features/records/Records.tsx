import { Link } from "react-router-dom";
import { CircleDot } from "lucide-react";
import type { Module } from "../../components/layout/modules";
import { Button } from "../../components/ui/button";
import { type Campaign } from "../../domain/campaign";
import { useCampaign, useWorkspace } from "../../stores/workspace";
import { publish } from "../presentation/channel";
import { ResetCampaign } from "../campaigns/ResetCampaign";
import { downloadCampaign } from "../campaigns/Campaigns";
import { BackupPanel } from "../backup/BackupPanel";
import { ProjectionPanel } from "../presentation/ProjectionPanel";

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
      <BackupPanel />
      <ProjectionPanel campaign={campaign} />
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
  const heading = (text: string) => <h2>{text}</h2>;
  switch (path) {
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
