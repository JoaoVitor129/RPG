import { useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, MonitorUp, Moon, Sun, X } from "lucide-react";
import { ClueCard, type Discovery } from "./Clues";
import { Interviews, PhotoCard, type OpenPhoto } from "./Supplement";
import { photos } from "./extras";
import {
  clues,
  locationById,
  mapImage,
  mapTitle,
  places,
  type Period,
} from "./data";
import { usePreference } from "./preferences";
import { present } from "./Presentation";
import { Surface } from "./Surface";

export function MapPage({
  openPhoto,
  ...discovery
}: Discovery & { openPhoto: OpenPhoto }) {
  const [period, setPeriod] = usePreference<Period>("mapa", "dia", (value) =>
    value === "noite" ? value : "dia",
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const place = locationById(selected);

  function select(id: string) {
    setSelected(id);
    if (window.matchMedia("(max-width: 820px)").matches)
      window.requestAnimationFrame(() =>
        document
          .getElementById("local-selecionado")
          ?.scrollIntoView({ block: "nearest" }),
      );
  }
  return (
    <section className="map-page page-width">
      <header className="page-title">
        <div>
          <h1>Santa Aurora</h1>
          <p>Mapa da investigação · Minas Gerais</p>
        </div>
        <div className="map-tools">
          <div
            className="period-toggle"
            role="group"
            aria-label="Horário do mapa"
          >
            <button
              type="button"
              aria-pressed={period === "dia"}
              onClick={() => setPeriod("dia")}
            >
              <Sun size={17} /> Dia
            </button>
            <button
              type="button"
              aria-pressed={period === "noite"}
              onClick={() => setPeriod("noite")}
            >
              <Moon size={17} /> Noite
            </button>
          </div>
          <button
            type="button"
            className="quiet"
            onClick={() => {
              if (
                window.confirm(
                  "A imagem original tem nomes e indicações impressas, incluindo o Pomar Valença. Exibir a arte completa aos jogadores?",
                )
              )
                setMessage(
                  present(period)
                    ? "Mapa enviado à apresentação."
                    : "Autorize pop-ups no navegador para abrir a apresentação.",
                );
            }}
          >
            <MonitorUp size={17} /> Apresentar mapa
          </button>
        </div>
      </header>
      {message && (
        <p className="inline-status" role="status">
          {message}
        </p>
      )}
      <div className="map-layout-simple">
        <div className="map-sheet">
          <Surface
            src={mapImage(period)}
            alt={mapTitle(period)}
            className="map-surface"
          >
            {places.map(
              (item, index) =>
                item.point && (
                  <button
                    key={item.id}
                    type="button"
                    className="map-marker"
                    aria-label={item.name}
                    aria-pressed={selected === item.id}
                    style={{
                      left: item.point.x + "%",
                      top: item.point.y + "%",
                    }}
                    onClick={() => select(item.id)}
                  >
                    <span aria-hidden="true">
                      {item.id === "casa" ? "11" : index + 1}
                    </span>
                    <span className="map-tip" aria-hidden="true">
                      {item.name}
                    </span>
                  </button>
                ),
            )}
          </Surface>
          <div className="map-caption">
            <span>Selecione um local no mapa para consultar suas pistas.</span>
            <details>
              <summary>Outros locais</summary>
              <div className="unmarked">
                {places
                  .filter((item) => !item.point)
                  .map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => select(item.id)}
                    >
                      {item.name}
                    </button>
                  ))}
              </div>
            </details>
          </div>
        </div>
        {place ? (
          <aside
            id="local-selecionado"
            className="location-panel"
            aria-label={place.name}
          >
            <header>
              <div>
                <span className="case-id">Local de investigação</span>
                <h2>{place.name}</h2>
              </div>
              <button
                type="button"
                className="icon-action"
                title="Fechar local"
                aria-label="Fechar local"
                onClick={() => setSelected(null)}
              >
                <X size={20} />
              </button>
            </header>
            {!place.point && (
              <p className="subtle">Local sem indicação na ilustração.</p>
            )}
            {place.id === "casa" && (
              <p className="subtle">Posição aproximada do cadastro anterior.</p>
            )}
            <Interviews place={place.id} {...discovery} />
            <h3>Pistas no local</h3>
            {clues.some((clue) => clue.locations.includes(place.id)) ? (
              clues
                .filter((clue) => clue.locations.includes(place.id))
                .map((clue) => (
                  <ClueCard key={clue.id} clue={clue} {...discovery} compact />
                ))
            ) : (
              <p className="subtle">Sem pistas cadastradas neste local.</p>
            )}
            {photos
              .filter((photo) => photo.location === place.id)
              .map((photo) => (
                <div key={photo.id} className="photo-clue">
                  <PhotoCard photo={photo} open={openPhoto} />
                  <Link to={"/fotos?visao=mestre&foto=" + photo.id}>
                    Abrir foto na visão do mestre
                  </Link>
                </div>
              ))}
          </aside>
        ) : (
          <aside
            className="location-panel empty-location"
            aria-label="Consulta de locais"
          >
            <MapPin size={26} strokeWidth={1.4} />
            <h2>Selecione um local</h2>
            <p>
              Consulte as evidências disponíveis em cada ponto de Santa Aurora.
            </p>
          </aside>
        )}
      </div>
    </section>
  );
}
