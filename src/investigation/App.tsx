import { useState } from "react";
import {
  Camera,
  Fingerprint,
  Map as MapIcon,
  Maximize,
  MonitorOff,
  ScanEye,
} from "lucide-react";
import {
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { ClueViewer, Gallery } from "./Clues";
import { type Clue, clues } from "./data";
import { MapPage } from "./MapPage";
import { Photos } from "./Supplement";
import { present, Presentation } from "./Presentation";
import { usePreference } from "./preferences";

export function InvestigationApp() {
  const { pathname } = useLocation();
  return pathname === "/apresentacao" ? <Presentation /> : <Master />;
}

function Master() {
  const [found, setFound] = usePreference<string[]>(
    "descobertas",
    [],
    (value) =>
      Array.isArray(value)
        ? clues.filter((clue) => value.includes(clue.id)).map((clue) => clue.id)
        : [],
  );
  const [activeClue, setActiveClue] = useState<Pick<
    Clue,
    "id" | "title"
  > | null>(null);
  const [message, setMessage] = useState("");
  const props = {
    found,
    toggle: (id: string) =>
      setFound((current) =>
        current.includes(id)
          ? current.filter((item) => item !== id)
          : [...current, id],
      ),
    open: setActiveClue,
  };
  function fullscreen() {
    if (!document.documentElement.requestFullscreen) {
      setMessage("Tela cheia indisponível neste navegador.");
      return;
    }
    const action = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();
    void action.catch(() =>
      setMessage("Tela cheia indisponível neste navegador."),
    );
  }
  return (
    <>
      <header className="top-header">
        <div className="header-inner page-width">
          <NavLink to="/mapa" className="case-brand">
            <span className="case-mark">
              <ScanEye size={23} strokeWidth={1.5} />
            </span>
            <span>
              <strong>A Última Colheita</strong>
              <small>Central do Mestre</small>
            </span>
          </NavLink>
          <nav aria-label="Abas principais">
            <NavLink to="/mapa">
              <MapIcon size={17} /> Mapa
            </NavLink>
            <NavLink to="/pistas">
              <Fingerprint size={17} /> Pistas
            </NavLink>
            <NavLink to="/fotos">
              <Camera size={17} /> Fotos
            </NavLink>
          </nav>
          <div className="header-actions">
            <span className="header-progress">
              {found.length} de {clues.length} descobertas
            </span>
            <button
              type="button"
              className="icon-action"
              title="Apagar apresentação"
              aria-label="Apagar apresentação"
              onClick={() => {
                setMessage(
                  present(null)
                    ? "Apresentação em preto."
                    : "Não foi possível atualizar a apresentação.",
                );
              }}
            >
              <MonitorOff size={18} />
            </button>
            <button
              type="button"
              className="icon-action"
              title="Tela cheia"
              aria-label="Tela cheia"
              onClick={fullscreen}
            >
              <Maximize size={17} />
            </button>
          </div>
        </div>
      </header>
      {message && (
        <div className="app-status page-width" role="status">
          <span>{message}</span>
          <button
            type="button"
            aria-label="Dispensar mensagem"
            onClick={() => setMessage("")}
          >
            ×
          </button>
        </div>
      )}
      <main>
        <Routes>
          <Route
            path="/mapa"
            element={<MapPage {...props} openPhoto={setActiveClue} />}
          />
          <Route
            path="/pistas"
            element={<Gallery {...props} emptyProgress={() => setFound([])} />}
          />
          <Route
            path="/evidencias"
            element={<Navigate to="/pistas" replace />}
          />
          <Route
            path="/fotos"
            element={<Photos open={setActiveClue} found={found} />}
          />
          <Route path="*" element={<Navigate to="/mapa" replace />} />
        </Routes>
      </main>
      {activeClue && (
        <ClueViewer
          clue={activeClue}
          close={() => setActiveClue(null)}
          discovery={
            clues.some((clue) => clue.id === activeClue.id)
              ? {
                  found: found.includes(activeClue.id),
                  toggle: () => props.toggle(activeClue.id),
                }
              : undefined
          }
        />
      )}
    </>
  );
}
