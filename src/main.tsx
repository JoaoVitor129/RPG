import React from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import { App } from "./app/App";
import "./app/styles.css";
import "./features/sheets/sheets.css";
import "./features/combat/combat.css";
import "./features/evidence/evidence.css";
import "./features/sessions/narrative.css";
import "./features/maps/maps.css";
import "./app/mobile.css";
import "./app/master-table.css";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </React.StrictMode>,
);
