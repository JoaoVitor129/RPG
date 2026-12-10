import type { Campaign } from "./campaign";

export function resetProgress(campaign: Campaign): Partial<Campaign> {
  return {
    day: 1,
    period: 0,
    activeSession: campaign.sessions[0]?.id ?? null,
    meters: campaign.meters.map((meter) => ({
      ...meter,
      value: 0,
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
  };
}
