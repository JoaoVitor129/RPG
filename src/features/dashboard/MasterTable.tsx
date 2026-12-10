import { Link } from "react-router-dom";
import { Fingerprint, Map, Swords } from "lucide-react";
import { Button } from "../../components/ui/button";
import { effectiveCreature } from "../../domain/sheets";
import { advanceClock } from "../../domain/campaign";
import { harvest } from "../../seeds/harvest";
import { harvestBeats } from "../../seeds/harvestTable";
import { harvestEncounters, harvestScript } from "../../seeds/harvestScript";
import { safe, useCampaign, useWorkspace } from "../../stores/workspace";
import { publish } from "../presentation/channel";
import { Dashboard } from "./Dashboard";

export function MasterTable() {
  const campaign = useCampaign();
  const update = useWorkspace((state) => state.update);
  const boss = campaign?.creatures.find((item) => item.id === "ceifador");
  if (
    !campaign ||
    (campaign.id !== harvest.id &&
      !(boss && campaign.evidence.some((item) => item.id === "cartazes")))
  )
    return <Dashboard />;
  const activeBoss = boss && effectiveCreature(boss);
  const npcs = campaign.npcs.filter((item) => item.combat);
  const dayMap =
    campaign.maps.find((item) => item.id === "santa-aurora-dia") ??
    campaign.maps[0];
  const nightMap = campaign.maps.find(
    (item) => item.id === "santa-aurora-noite",
  );

  return (
    <div className="page-stack master-table">
      <header className="page-heading">
        <div>
          <p className="eyebrow">
            Mesa do mestre · Dia {campaign.day} de {campaign.cycle}
          </p>
          <h1>{campaign.name}</h1>
        </div>
        <Link to="/painel">Controles da mesa</Link>
      </header>
      <nav className="master-quick" aria-label="Material da campanha">
        <Link to={dayMap ? "/mapas?map=" + dayMap.id : "/mapas"}>
          <Map size={20} /> Mapa
        </Link>
        <Link to="/evidencias">
          <Fingerprint size={20} /> Pistas
        </Link>
        <button
          type="button"
          onClick={() =>
            document
              .getElementById("fichas-da-mesa")
              ?.scrollIntoView({ block: "start" })
          }
        >
          <Swords size={20} /> Fichas
        </button>
      </nav>
      <section className="panel panel-section master-flow">
        <header className="section-head">
          <h2>Acontecimentos</h2>
          <Button
            disabled={campaign.day >= campaign.cycle}
            onClick={() =>
              safe(
                update(
                  campaign.id,
                  (current) => advanceClock(current, true),
                  "Dia avançado.",
                ),
              )
            }
          >
            Avançar dia
          </Button>
        </header>
        {harvestBeats.map((beat, index) => {
          const script = harvestScript[index];
          const day = index + 1;
          return (
            <details key={beat.title} open={index + 1 === campaign.day}>
              <summary>
                <span className="eyebrow">Dia {index + 1}</span>
                <strong>{beat.title}</strong>
              </summary>
              <div className="master-detail">
                <p className="muted">{beat.place}</p>
                <h3>Para narrar</h3>
                <blockquote>{script.narration}</blockquote>
                <Button
                  onClick={() =>
                    publish({
                      kind: "narration",
                      title: beat.title,
                      body: script.narration,
                    })
                  }
                >
                  Exibir narração
                </Button>
                <h3>Cenas</h3>
                <ol>
                  {script.scenes.map((scene) => (
                    <li key={scene}>{scene}</li>
                  ))}
                </ol>
                {beat.clues.length > 0 && (
                  <>
                    <h3>Pistas disponíveis</h3>
                    <ul className="master-clues">
                      {beat.clues.map((id) => {
                        const clue = campaign.evidence.find(
                          (item) => item.id === id,
                        );
                        if (!clue) return null;
                        const location = campaign.locations.find(
                          (item) => item.id === clue.locationId,
                        );
                        return (
                          <li key={id}>
                            <Link to={"/evidencias?evidence=" + id}>
                              {clue.title}
                            </Link>
                            <span className="muted">
                              {clue.revealed
                                ? "Revelada"
                                : clue.discovered
                                  ? "Encontrada"
                                  : "A descobrir"}
                            </span>
                            {(clue.discovery || location) && (
                              <p>{clue.discovery || location?.name}</p>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </>
                )}
                <h3>Entradas dos NPCs</h3>
                <p>{script.npcs}</p>
                <h3>Confronto</h3>
                <p>{script.encounter}</p>
                <h3>Se o grupo mudar de rumo</h3>
                <p>{beat.next}</p>
                {(day === 4 || day === 7) && nightMap && (
                  <Button asChild>
                    <Link to={"/mapas?map=" + nightMap.id}>
                      Abrir mapa noturno
                    </Link>
                  </Button>
                )}
                {harvestEncounters[String(day)] && (
                  <Button asChild>
                    <Link to={"/combate?novo=1&dia=" + day}>
                      Preparar confronto do dia
                    </Link>
                  </Button>
                )}
              </div>
            </details>
          );
        })}
      </section>
      <section
        className="panel panel-section master-fights"
        id="fichas-da-mesa"
      >
        <header className="section-head">
          <h2>Fichas de combate</h2>
        </header>
        {boss && activeBoss && (
          <details>
            <summary>
              <strong>{boss.name}</strong>{" "}
              <span className="muted">
                Chefe · {boss.hp ?? "—"} PV · Defesa {boss.defense ?? "—"}
              </span>
            </summary>
            <div className="master-detail">
              <p>
                {Object.entries(boss.attributes)
                  .map(
                    ([key, score]) => key.toUpperCase() + " " + (score ?? "—"),
                  )
                  .join(" · ")}
              </p>
              <p>
                VD {boss.vd ?? "—"} · Deslocamento {boss.movement ?? "—"} m ·{" "}
                {boss.elements.join(", ")}
              </p>
              {boss.disturbing && <p>{boss.disturbing}</p>}
              {activeBoss.resistances.length > 0 && (
                <p>
                  Resistências{" "}
                  {activeBoss.resistances
                    .map((item) => item.type + " " + item.value)
                    .join(", ")}
                </p>
              )}
              {boss.vulnerabilities.length > 0 && (
                <p>Vulnerabilidades {boss.vulnerabilities.join(", ")}</p>
              )}
              <ul className="master-clues">
                {activeBoss.actions.map((action) => (
                  <li key={action.name}>
                    <strong>{action.name}</strong>
                    <p>
                      {[
                        action.attack && "Ataque " + action.attack,
                        action.damage && "Dano " + action.damage,
                        action.test && action.test + " DT " + action.difficulty,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <p>{action.description}</p>
                  </li>
                ))}
              </ul>
              {activeBoss.passives.map((item) => (
                <p key={item.name}>
                  <strong>{item.name}</strong> {item.description}
                </p>
              ))}
              <p>
                <strong>Enigma de Medo</strong> {boss.enigma}
              </p>
              {boss.special && <p>{boss.special}</p>}
              {boss.phases && (
                <ul className="master-clues">
                  {boss.phases.split("\n").map((phase) => (
                    <li key={phase}>{phase}</li>
                  ))}
                </ul>
              )}
              <Link to="/bestiario">Abrir bestiário</Link>
            </div>
          </details>
        )}
        {npcs.map(
          (npc) =>
            npc.combat && (
              <details key={npc.id}>
                <summary>
                  <strong>{npc.name}</strong>{" "}
                  <span className="muted">
                    {npc.combat.hp ?? "—"} PV · Defesa{" "}
                    {npc.combat.defense ?? "—"}
                  </span>
                </summary>
                <div className="master-detail">
                  <p>Iniciativa {npc.combat.initiative || "—"}</p>
                  {npc.combat.movement !== null && (
                    <p>Deslocamento {npc.combat.movement} m</p>
                  )}
                  <p>
                    {Object.entries(npc.combat.attributes)
                      .filter(([, value]) => value !== null)
                      .map(([key, value]) => key.toUpperCase() + " " + value)
                      .join(" · ")}
                  </p>
                  <p>{npc.combat.actions}</p>
                  <ul className="master-clues">
                    {npc.combat.attacks.map((action) => (
                      <li key={action.name}>
                        <strong>{action.name}</strong>
                        <p>
                          {[
                            action.attack && "Ataque " + action.attack,
                            action.damage && "Dano " + action.damage,
                            action.test &&
                              action.test + " DT " + action.difficulty,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        <p>{action.description}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              </details>
            ),
        )}
        <div className="actions">
          <Button asChild variant="primary">
            <Link to="/combate?novo=1">Abrir combate</Link>
          </Button>
          <Button asChild>
            <Link to="/npcs">Abrir NPCs</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
