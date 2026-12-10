import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { Shell } from "../components/layout/Shell";
import { modules } from "../components/layout/modules";
import { Dashboard } from "../features/dashboard/Dashboard";
import { Campaigns } from "../features/campaigns/Campaigns";
import { Records } from "../features/records/Records";

const Presentation = lazy(
  () => import("../features/presentation/Presentation"),
);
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
        <Route index element={<Dashboard />} />
        <Route path="campanhas" element={<Campaigns />} />
        {modules
          .filter(
            (module) => module.path !== "/" && module.path !== "/campanhas",
          )
          .map((module) => (
            <Route
              key={module.path}
              path={module.path}
              element={<Records key={module.path} module={module} />}
            />
          ))}
        <Route
          path="*"
          element={<p className="empty">Página não encontrada.</p>}
        />
      </Route>
    </Routes>
  );
}
