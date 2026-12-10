import {
  LayoutDashboard,
  LibraryBig,
  CalendarDays,
  Users,
  Contact,
  Skull,
  Swords,
  Map,
  Network,
  Fingerprint,
  Backpack,
  Dices,
  NotebookPen,
  Settings,
} from "lucide-react";

export const modules = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard, group: "Central" },
  {
    path: "/campanhas",
    label: "Campanhas",
    icon: LibraryBig,
    group: "Central",
  },
  { path: "/sessoes", label: "Sessões", icon: CalendarDays, group: "Central" },
  { path: "/agentes", label: "Agentes", icon: Users, group: "Registros" },
  { path: "/npcs", label: "NPCs", icon: Contact, group: "Registros" },
  { path: "/bestiario", label: "Bestiário", icon: Skull, group: "Registros" },
  {
    path: "/inventario",
    label: "Inventário",
    icon: Backpack,
    group: "Registros",
    later: "Fase 2",
  },
  {
    path: "/combate",
    label: "Combate",
    icon: Swords,
    group: "Operações",
    later: "Fase 3",
  },
  { path: "/mapas", label: "Mapas", icon: Map, group: "Operações" },
  {
    path: "/investigacao",
    label: "Investigação",
    icon: Network,
    group: "Operações",
  },
  {
    path: "/evidencias",
    label: "Evidências",
    icon: Fingerprint,
    group: "Operações",
  },
  { path: "/dados", label: "Dados", icon: Dices, group: "Ferramentas" },
  {
    path: "/anotacoes",
    label: "Anotações",
    icon: NotebookPen,
    group: "Ferramentas",
  },
  {
    path: "/configuracoes",
    label: "Configurações",
    icon: Settings,
    group: "Ferramentas",
  },
];
export const groups = ["Central", "Registros", "Operações", "Ferramentas"];
export type Module = (typeof modules)[number];
