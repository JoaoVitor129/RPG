import type { Evidence } from "../domain/evidence";

type Context = Pick<
  Evidence,
  "locationId" | "npcId" | "sessionId" | "suggestedTest"
>;
export const harvestEvidenceContext: Record<string, Context> = {
  cartazes: {
    locationId: "local-1",
    npcId: null,
    sessionId: "sessao-1",
    suggestedTest: "Percepção",
  },
  fundadores: {
    locationId: "local-6",
    npcId: "antonio",
    sessionId: "sessao-3",
    suggestedTest: "Investigação",
  },
  investigador: {
    locationId: "local-4",
    npcId: null,
    sessionId: "sessao-1",
    suggestedTest: "Investigação",
  },
  augusto: {
    locationId: "local-9",
    npcId: "sebastiao",
    sessionId: "sessao-3",
    suggestedTest: "Investigação",
  },
  sacrificios: {
    locationId: "local-7",
    npcId: "antonio",
    sessionId: "sessao-4",
    suggestedTest: "Ocultismo",
  },
  oficina: {
    locationId: "local-3",
    npcId: "elias",
    sessionId: "sessao-2",
    suggestedTest: "Investigação",
  },
  policia: {
    locationId: "local-5",
    npcId: "ferreira",
    sessionId: "sessao-1",
    suggestedTest: "Investigação",
  },
  "mapa-antigo": {
    locationId: "local-6",
    npcId: "helena",
    sessionId: "sessao-3",
    suggestedTest: "Sobrevivência",
  },
  espantalho: {
    locationId: "local-10",
    npcId: null,
    sessionId: "sessao-2",
    suggestedTest: "Percepção",
  },
  manuscrito: {
    locationId: "local-9",
    npcId: "sebastiao",
    sessionId: "sessao-5",
    suggestedTest: "Ocultismo",
  },
};
