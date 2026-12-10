import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { Shell } from "../components/layout/Shell";
import { modules } from "../components/layout/modules";
import { Dashboard } from "../features/dashboard/Dashboard";
import { MasterTable } from "../features/dashboard/MasterTable";
import { Campaigns } from "../features/campaigns/Campaigns";
import { Records } from "../features/records/Records";

const Presentation = lazy(
  () => import("../features/presentation/Presentation"),
);
const screens = {
  "/mapas": lazy(() =>
    import("../features/maps/MapsPage").then((module) => ({
      default: module.MapsPage,
    })),
  ),
  "/investigacao": lazy(() =>
    import("../features/investigation/InvestigationPage").then((module) => ({
      default: module.InvestigationPage,
    })),
  ),
  "/sessoes": lazy(() =>
    import("../features/sessions/SessionsPage").then((module) => ({
      default: module.SessionsPage,
    })),
  ),
  "/eventos": lazy(() =>
    import("../features/events/EventsPage").then((module) => ({
      default: module.EventsPage,
    })),
  ),
  "/medidores": lazy(() =>
    import("../features/meters/MetersPage").then((module) => ({
      default: module.MetersPage,
    })),
  ),
  "/cronograma": lazy(() =>
    import("../features/timeline/TimelinePage").then((module) => ({
      default: module.TimelinePage,
    })),
  ),
  "/anotacoes": lazy(() =>
    import("../features/notes/NotesPage").then((module) => ({
      default: module.NotesPage,
    })),
  ),
  "/combate": lazy(() =>
    import("../features/combat/CombatPage").then((module) => ({
      default: module.CombatPage,
    })),
  ),
  "/evidencias": lazy(() =>
    import("../features/evidence/EvidencePage").then((module) => ({
      default: module.EvidencePage,
    })),
  ),
  "/agentes": lazy(() =>
    import("../features/agents/Agents").then((module) => ({
      default: module.Agents,
    })),
  ),
  "/npcs": lazy(() =>
    import("../features/npcs/Npcs").then((module) => ({
      default: module.Npcs,
    })),
  ),
  "/bestiario": lazy(() =>
    import("../features/bestiary/Bestiary").then((module) => ({
      default: module.Bestiary,
    })),
  ),
  "/inventario": lazy(() =>
    import("../features/inventory/Inventory").then((module) => ({
      default: module.Inventory,
    })),
  ),
  "/dados": lazy(() =>
    import("../features/dice/DicePage").then((module) => ({
      default: module.DicePage,
    })),
  ),
} as const;

export function App() {
  return (
    <Routes>
      <Route
        path="/apresentacao"
        element={
          <Suspense fallback={null}>
            <Presentation />
          </Suspense>
        }
      />
      <Route element={<Shell />}>
        <Route index element={<MasterTable />} />
        <Route path="painel" element={<Dashboard />} />
        <Route path="campanhas" element={<Campaigns />} />
        {modules
          .filter(
            (module) => !["/", "/painel", "/campanhas"].includes(module.path),
          )
          .map((module) => {
            const Screen = screens[module.path as keyof typeof screens];
            return (
              <Route
                path={module.path}
                key={module.path}
                element={
                  Screen ? (
                    <Suspense
                      fallback={
                        <p className="empty" role="status">
                          Carregando módulo...
                        </p>
                      }
                    >
                      <Screen />
                    </Suspense>
                  ) : (
                    <Records key={module.path} module={module} />
                  )
                }
              />
            );
          })}
        <Route
          path="*"
          element={<p className="empty">Página não encontrada.</p>}
        />
      </Route>
    </Routes>
  );
}
