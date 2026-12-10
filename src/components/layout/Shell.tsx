import { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Fingerprint,
  LayoutDashboard,
  Map,
  Swords,
  ChevronDown,
  CircleAlert,
  Dices,
  Eye,
  Menu,
  MonitorUp,
  PanelLeftClose,
  ScanEye,
  Search,
  X,
} from "lucide-react";
import { Button } from "../ui/button";
import { Dialog } from "../ui/dialog";
import { modules } from "./modules";
import { safe, useCampaign, useWorkspace } from "../../stores/workspace";
import { DiceForm } from "../../features/records/DiceForm";
import { orderedSessions, noteTitle } from "../../domain/narrative";

const mobileShortcuts = [
  ["/", "Mesa", LayoutDashboard],
  ["/evidencias", "Pistas", Fingerprint],
  ["/combate", "Combate", Swords],
  ["/mapas", "Mapas", Map],
] as const;
const masterPaths = [
  "/",
  "/mapas",
  "/evidencias",
  "/npcs",
  "/combate",
  "/anotacoes",
  "/configuracoes",
];
const masterModules = masterPaths.flatMap((path) =>
  modules.filter((module) => module.path === path),
);

export function Brand() {
  return (
    <Link to="/" className="brand">
      <span className="brand-mark">
        <ScanEye size={23} strokeWidth={1.35} />
      </span>
      <span>
        <strong>ORDO</strong>
        <small>CENTRAL DO MESTRE</small>
      </span>
    </Link>
  );
}

export function Shell() {
  const {
    load,
    campaigns,
    selected,
    select,
    notice,
    error,
    clear,
    loading,
    update,
  } = useWorkspace();
  const campaign = useCampaign();
  const [compact, setCompact] = useState(
    () => localStorage.getItem("ordo.compact") === "1",
  );
  const [mobile, setMobile] = useState(false);
  const [dialog, setDialog] = useState<"search" | "dice" | null>(null);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (
        (event.target as HTMLElement | null)?.closest(
          "input, textarea, select, [contenteditable]",
        )
      )
        return;
      if (event.ctrlKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setQuery("");
        setDialog("search");
      }
      if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === "d") {
        event.preventDefault();
        setDialog("dice");
      }
      if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === "m") {
        event.preventDefault();
        navigate("/mapas");
      }
      if (
        pathname !== "/" &&
        event.ctrlKey &&
        event.shiftKey &&
        event.key.toLowerCase() === "e"
      ) {
        event.preventDefault();
        navigate("/eventos");
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [navigate, pathname]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(clear, 4400);
    return () => window.clearTimeout(timer);
  }, [notice, clear]);

  const searchable = [
    ...modules.map((item) => ({ label: item.label, path: item.path })),
    ...campaigns.map((item) => ({
      label: item.name,
      path: "/campanhas",
      id: item.status === "active" ? item.id : undefined,
    })),
    ...(campaign?.agents.map((item) => ({
      label: item.name,
      path: "/agentes",
    })) ?? []),
    ...(campaign?.eventTables.map((item) => ({
      label: item.name,
      path: "/eventos",
    })) ?? []),
    ...(campaign?.meters.map((item) => ({
      label: item.name,
      path: "/medidores",
    })) ?? []),
    ...(campaign?.notes.map((item) => ({
      label: noteTitle(item),
      path: "/anotacoes?note=" + encodeURIComponent(item.id),
    })) ?? []),
    ...(campaign?.sessions.map((item) => ({
      label: item.title,
      path: "/sessoes",
    })) ?? []),
    ...(campaign?.npcs.map((item) => ({ label: item.name, path: "/npcs" })) ??
      []),
    ...(campaign?.items.map((item) => ({
      label: item.name,
      path: "/inventario",
    })) ?? []),
    ...(campaign?.creatures.map((item) => ({
      label: item.name,
      path: "/bestiario",
    })) ?? []),
    ...(campaign?.locations.map((item) => ({
      label: item.name,
      path: "/mapas",
    })) ?? []),
    ...(campaign?.evidence.map((item) => ({
      label: item.title,
      path: "/evidencias",
    })) ?? []),
  ]
    .filter((item) =>
      item.label
        .toLocaleLowerCase("pt-BR")
        .includes(query.toLocaleLowerCase("pt-BR").trim()),
    )
    .slice(0, 12);

  return (
    <div
      className={`shell ${compact ? "compact" : ""} ${mobile ? "mobile-open" : ""}`}
    >
      <a
        className="skip"
        href="#workspace"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("workspace")?.focus();
        }}
      >
        Ir para o conteúdo
      </a>
      {mobile && (
        <button
          className="nav-backdrop"
          aria-label="Fechar navegação"
          onClick={() => setMobile(false)}
        />
      )}
      <aside className="sidebar">
        <div className="brand-row">
          <Brand />
          <Button
            size="icon"
            variant="ghost"
            className="collapse"
            title={compact ? "Expandir menu" : "Recolher menu"}
            aria-label={compact ? "Expandir menu" : "Recolher menu"}
            onClick={() => {
              localStorage.setItem("ordo.compact", compact ? "0" : "1");
              setCompact(!compact);
            }}
          >
            <PanelLeftClose size={15} />
          </Button>
        </div>
        <nav className="navigation" aria-label="Navegação principal">
          <div className="nav-group">
            {masterModules.map((item) => (
              <NavLink
                end={item.path === "/"}
                to={item.path}
                key={item.path}
                title={item.label}
                onClick={() => setMobile(false)}
              >
                <item.icon size={16} strokeWidth={1.75} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        </nav>
        <div className="sidebar-foot">
          <span className="local-dot" />
          <span>Dados locais</span>
        </div>
      </aside>
      <div className="desk">
        <header className="topbar">
          <Button
            size="icon"
            variant="ghost"
            className="mobile-toggle"
            aria-label="Abrir navegação"
            onClick={() => setMobile(!mobile)}
          >
            <Menu size={21} />
          </Button>
          <div className="context">
            <label className="select-wrap">
              <span>Campanha ativa</span>
              <select
                aria-label="Campanha ativa"
                value={selected ?? ""}
                onChange={(event) => select(event.target.value || null)}
              >
                {!selected && <option value="">Sem campanha</option>}
                {campaigns
                  .filter((item) => item.status === "active")
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
              </select>
              <ChevronDown size={13} />
            </label>
            <label className="select-wrap session-select">
              <span>Sessão ativa</span>
              <select
                aria-label="Sessão ativa"
                value={campaign?.activeSession ?? ""}
                onChange={(event) => {
                  const id = event.target.value;
                  if (campaign)
                    safe(
                      update(campaign.id, () => ({
                        activeSession: id || null,
                      })),
                    );
                }}
              >
                <option value="">Sem sessão</option>
                {orderedSessions(campaign?.sessions ?? []).map((item) => (
                  <option value={item.id} key={item.id}>
                    Sessão {String(item.number).padStart(2, "0")}
                  </option>
                ))}
              </select>
              <ChevronDown size={13} />
            </label>
          </div>
          <div className="top-actions">
            <Button
              className="search-button"
              onClick={() => {
                setQuery("");
                setDialog("search");
              }}
              aria-label="Busca global"
            >
              <Search size={16} />
              <span>Buscar...</span>
              <kbd>Ctrl K</kbd>
            </Button>
            <Button
              size="icon"
              aria-label="Rolagem rápida"
              title="Rolagem rápida"
              onClick={() => setDialog("dice")}
            >
              <Dices size={17} />
            </Button>
            <Link className="master-indicator" to="/" title="Modo mestre">
              <Eye size={15} />
              <span>Mestre</span>
            </Link>
            <Button className="present-button" asChild>
              <a
                href="#/apresentacao"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Abrir apresentação"
              >
                <MonitorUp size={15} />
                <span>Apresentar</span>
              </a>
            </Button>
          </div>
        </header>
        <main className="workspace" id="workspace" tabIndex={-1}>
          {loading ? (
            <p className="empty" role="status">
              Carregando a central...
            </p>
          ) : (
            <Outlet />
          )}
        </main>
        <nav className="mobile-dock" aria-label="Acesso rápido no celular">
          {mobileShortcuts.map(([path, label, Icon]) => (
            <button
              key={path}
              type="button"
              aria-current={pathname === path ? "page" : undefined}
              onClick={() => {
                navigate(path);
                setMobile(false);
              }}
            >
              <Icon size={19} />
              <span>{label}</span>
            </button>
          ))}
          <button
            type="button"
            aria-expanded={mobile}
            onClick={() => setMobile(!mobile)}
          >
            <Menu size={19} />
            <span>Mais</span>
          </button>
        </nav>
      </div>
      {(error || notice) && (
        <div
          className={`toast ${error ? "error" : ""}`}
          role={error ? "alert" : "status"}
        >
          {error && <CircleAlert size={17} />}
          {error || notice}
          <Button
            variant="ghost"
            size="icon"
            onClick={clear}
            aria-label="Dispensar mensagem"
          >
            <X size={15} />
          </Button>
        </div>
      )}
      {dialog === "search" && (
        <Dialog title="Busca global" close={() => setDialog(null)}>
          <input
            aria-label="Buscar na central"
            placeholder="Campanhas, registros e módulos"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoFocus
          />
          <div className="search-results">
            {searchable.length === 0 && <p>Nenhum resultado.</p>}
            {searchable.map((item, index) => (
              <Link
                key={index}
                to={item.path}
                onClick={() => {
                  if ("id" in item && typeof item.id === "string")
                    select(item.id);
                  setDialog(null);
                }}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </Dialog>
      )}
      {dialog === "dice" && (
        <Dialog title="Rolagem rápida" close={() => setDialog(null)}>
          <DiceForm campaign={campaign} />
        </Dialog>
      )}
    </div>
  );
}
