import React from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import { InvestigationApp } from "./investigation/App";
import "./investigation/styles.css";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <HashRouter>
      <InvestigationApp />
    </HashRouter>
  </React.StrictMode>,
);
