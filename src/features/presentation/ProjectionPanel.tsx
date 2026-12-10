import { useState } from "react";
import { MonitorUp } from "lucide-react";
import { Button } from "../../components/ui/button";
import { TextArea, TextField, TextSelect } from "../../components/shared/forms";
import type { Campaign } from "../../domain/campaign";
import { useWorkspace } from "../../stores/workspace";
import {
  boardSlide,
  initiativeSlide,
  publish,
  publishEvidence,
  publishMap,
  publishPortrait,
  rollSlide,
} from "./channel";

export function ProjectionPanel({ campaign }: { campaign?: Campaign }) {
  const [mode, setMode] = useState("text");
  const [choice, setChoice] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const feedback = useWorkspace((state) => state.feedback);
  const sources: Record<string, { id: string; name: string }[]> = {
    npc: campaign?.npcs ?? [],
    creature: campaign?.creatures ?? [],
    location: campaign?.locations.filter((item) => !item.hidden) ?? [],
    map: campaign?.maps ?? [],
    evidence:
      campaign?.evidence
        .filter((item) => item.revealed)
        .map((item) => ({ id: item.id, name: item.title })) ?? [],
    initiative:
      campaign?.combats
        .filter((item) => item.frame.status !== "ended")
        .map((item) => ({ id: item.id, name: item.title })) ?? [],
  };
  const rolls = campaign
    ? [
        ...campaign.rolls,
        ...campaign.combats.flatMap((item) =>
          item.log.flatMap((log) => (log.roll ? [log.roll] : [])),
        ),
      ].filter((item) => !item.secret)
    : [];
  sources.roll = rolls.map((item) => ({
    id: item.id,
    name: item.label + " · " + item.total,
  }));
  async function show() {
    setBusy(true);
    setError("");
    try {
      if (mode === "text")
        publish({ kind: "narration", title: title.trim() || "Narração", body });
      else if (campaign) {
        switch (mode) {
          case "npc": {
            const item = campaign.npcs.find((item) => item.id === choice);
            if (item)
              await publishPortrait(item.name, item.publicText, item.portrait);
            break;
          }
          case "creature": {
            const item = campaign.creatures.find((item) => item.id === choice);
            if (item) await publishPortrait(item.name, "", item.portrait);
            break;
          }
          case "location": {
            const item = campaign.locations.find(
              (item) => item.id === choice && !item.hidden,
            );
            if (item)
              await publishPortrait(item.name, item.publicText, item.image);
            break;
          }
          case "map": {
            const item = campaign.maps.find((item) => item.id === choice);
            if (item) await publishMap(campaign.id, item, campaign.locations);
            break;
          }
          case "evidence":
            await publishEvidence(campaign.id, choice);
            break;
          case "initiative": {
            const item = campaign.combats.find(
              (item) => item.id === choice && item.frame.status !== "ended",
            );
            if (item) publish(initiativeSlide(campaign.id, item));
            break;
          }
          case "board":
            publish(boardSlide(campaign));
            break;
          case "roll": {
            const item = rolls.find((item) => item.id === choice);
            const slide = item && rollSlide(item);
            if (slide) publish(slide);
            break;
          }
        }
      }
      feedback("Conteúdo enviado à apresentação.");
    } catch {
      setError("Não foi possível enviar o conteúdo.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel panel-section">
      <header className="section-head">
        <h2>Apresentação dos jogadores</h2>
      </header>
      <div className="stack">
        <TextSelect
          label="Conteúdo da apresentação"
          value={mode}
          onChange={(event) => {
            setMode(event.target.value);
            setChoice("");
          }}
        >
          <option value="text">Texto narrativo</option>
          {campaign &&
            [
              ["npc", "NPC"],
              ["creature", "Criatura"],
              ["location", "Local"],
              ["map", "Mapa"],
              ["evidence", "Evidência ou documento"],
              ["initiative", "Iniciativa"],
              ["roll", "Rolagem pública"],
              ["board", "Quadro de investigação"],
            ].map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
        </TextSelect>
        {mode === "text" && (
          <>
            <TextField
              label="Título da narração"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
            <TextArea
              label="Texto para os jogadores"
              value={body}
              onChange={(event) => setBody(event.target.value)}
            />
          </>
        )}
        {sources[mode] && (
          <TextSelect
            label="Registro a apresentar"
            value={choice}
            onChange={(event) => setChoice(event.target.value)}
          >
            <option value="">Selecione</option>
            {sources[mode].map((item, index) => (
              <option key={item.id + index} value={item.id}>
                {item.name}
              </option>
            ))}
          </TextSelect>
        )}
      </div>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <Button
          variant="primary"
          disabled={
            busy ||
            (mode === "text"
              ? !body.trim()
              : mode !== "board" &&
                !sources[mode]?.some((item) => item.id === choice))
          }
          onClick={() => void show()}
        >
          <MonitorUp size={16} /> Enviar à apresentação
        </Button>
        <Button asChild>
          <a href="#/apresentacao" target="_blank" rel="noreferrer">
            Abrir tela dos jogadores
          </a>
        </Button>
        <Button disabled={busy} onClick={() => publish({ kind: "black" })}>
          Apagar tela
        </Button>
      </div>
    </section>
  );
}
