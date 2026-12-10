import type { Campaign } from "./campaign";
import { orderedSessions } from "./narrative";

export function resetProgress(campaign: Campaign): Partial<Campaign> {
  return {
    day: 1,
    period: 0,
    activeSession: orderedSessions(campaign.sessions)[0]?.id ?? null,
    sessions: campaign.sessions.map((session) => ({
      ...session,
      scenes: session.scenes.map((scene) => ({ ...scene, status: "pending" })),
    })),
    meters: campaign.meters.map((meter) => ({
      ...meter,
      value: meter.initial,
      history: [],
    })),
    evidence: campaign.evidence.map((record) => ({
      ...record,
      discovered: false,
      revealed: false,
    })),
    creatures: campaign.creatures.map((record) => ({
      ...record,
      solved: false,
    })),
    agents: campaign.agents.map((agent) => ({
      ...agent,
      conditions: [],
      hp: agent.hp ? { ...agent.hp, current: agent.hp.max } : null,
      effort: agent.effort
        ? { ...agent.effort, current: agent.effort.max }
        : null,
      sanity: agent.sanity
        ? { ...agent.sanity, current: agent.sanity.max }
        : null,
    })),
    rolls: [],
    combats: [],
    activity: [],
    locations: campaign.locations.map((item) => ({
      ...item,
      status: "unknown",
    })),
    board: {
      nodes: campaign.board.nodes.map((item) => ({ ...item, visible: false })),
      edges: campaign.board.edges.map((item) => ({ ...item, visible: false })),
    },
    eventTables: campaign.eventTables.map((table) => ({
      ...table,
      history: [],
    })),
    timeline: campaign.timeline.map((item) =>
      item.status === "completed" ? { ...item, status: "planned" } : item,
    ),
  };
}
