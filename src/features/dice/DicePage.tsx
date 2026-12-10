import { useState } from "react";
import { Dices, LockKeyhole, MonitorUp } from "lucide-react";
import { Button } from "../../components/ui/button";
import type { Campaign } from "../../domain/campaign";
import { useCampaign, useWorkspace } from "../../stores/workspace";
import { DiceForm, RollBreakdown } from "../records/DiceForm";
import { publish, rollSlide } from "../presentation/channel";
import { ModuleHeading } from "../sheets/shared";

export function DicePage() {
  const campaign = useCampaign();
  return (
    <div className="page-stack">
      <ModuleHeading title="Dados" label="Ferramentas" icon={Dices} />
      <div className="dashboard-grid">
        <section className="panel panel-section">
          <header className="section-head">
            <h2>Rolagem</h2>
          </header>
          <DiceForm key={campaign?.id} campaign={campaign} />
        </section>
        {campaign && <RollHistory key={campaign.id} campaign={campaign} />}
      </div>
    </div>
  );
}
function RollHistory({ campaign }: { campaign: Campaign }) {
  const [session, setSession] = useState("active");
  const [visibility, setVisibility] = useState("all");
  const feedback = useWorkspace((state) => state.feedback);
  const sessionId =
    session === "active"
      ? campaign.activeSession
      : session === "none"
        ? null
        : session;
  const combatRolls = campaign.combats.flatMap((combat) =>
    combat.log.flatMap((item) => (item.roll ? [item.roll] : [])),
  );
  const rows = [...campaign.rolls, ...combatRolls]
    .sort((a, b) => b.at.localeCompare(a.at))
    .filter(
      (item) =>
        (session === "all" || item.sessionId === sessionId) &&
        (visibility === "all" || item.secret === (visibility === "secret")),
    );
  return (
    <section className="panel panel-section">
      <header className="section-head">
        <h2>Histórico de rolagens</h2>
      </header>
      <div className="filter-bar">
        <label>
          Sessão
          <select
            aria-label="Filtrar rolagens por sessão"
            value={session}
            onChange={(event) => setSession(event.target.value)}
          >
            <option value="active">Sessão ativa</option>
            <option value="all">Todas as sessões</option>
            <option value="none">Sem sessão</option>
            {campaign.sessions.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Visibilidade
          <select
            aria-label="Filtrar visibilidade das rolagens"
            value={visibility}
            onChange={(event) => setVisibility(event.target.value)}
          >
            <option value="all">Todas</option>
            <option value="public">Públicas</option>
            <option value="secret">Secretas</option>
          </select>
        </label>
      </div>
      <ul className="record-list roll-list">
        {rows.map((entry) => (
          <li key={entry.id}>
            <details>
              <summary>
                {entry.secret && <LockKeyhole size={13} aria-label="Secreta" />}
                <strong>{entry.label}</strong>
                <span>{entry.total}</span>
                <small>
                  {entry.actorName || "Mestre"} ·{" "}
                  {new Date(entry.at).toLocaleString("pt-BR")}
                </small>
              </summary>
              <RollBreakdown result={entry} />
              {!entry.secret && (
                <Button
                  onClick={() => {
                    const slide = rollSlide(entry);
                    if (slide) {
                      publish(slide);
                      feedback("Rolagem enviada à apresentação.");
                    }
                  }}
                >
                  <MonitorUp size={15} /> Exibir rolagem
                </Button>
              )}
            </details>
          </li>
        ))}
      </ul>
      {rows.length === 0 && (
        <p className="muted">Nenhuma rolagem neste filtro.</p>
      )}
      {campaign.activity.length > 0 && (
        <details className="sheet-group">
          <summary>Registros anteriores da campanha</summary>
          <ul className="record-list">
            {campaign.activity.map((event, index) => (
              <li key={index}>
                {event.body}
                <small>{new Date(event.at).toLocaleString("pt-BR")}</small>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
