import type { Campaign } from "../domain/campaign";
import type { BattleMap, Location } from "../domain/cartography";
import type { Evidence } from "../domain/evidence";
import type { InvestigationBoard } from "../domain/investigation";

export type Illustrations = {
  evidence: Evidence[];
  maps: BattleMap[];
  locations: Location[];
  board: InvestigationBoard;
};

const discovery: Record<string, [string, string]> = {
  cartazes: [
    "local-1",
    "No quadro de avisos da Praça Central, ao lado do coreto.",
  ],
  "cartaz-rafael": [
    "local-1",
    "No mesmo quadro de avisos da Praça Central, afixado ao lado do cartaz do casal.",
  ],
  "mensagens-rafael": [
    "local-4",
    "No celular de Rafael, guardado entre os pertences deixados na Pousada Primavera.",
  ],
  fundadores: [
    "local-6",
    "Emoldurada no corredor da Prefeitura. Uma cópia pode estar no arquivo municipal.",
  ],
  investigador: [
    "local-4",
    "Na gaveta da mesa do quarto de Rafael na Pousada Primavera.",
  ],
  oficina: [
    "local-3",
    "No livro de serviços sobre o balcão da Oficina do Elias. A folha traz o cabeçalho Oficina Ribeiro.",
  ],
  policia: [
    "local-5",
    "Na pasta de ocorrências arquivadas da Delegacia, sob o número 048/2023.",
  ],
  espantalho: [
    "local-10",
    "Entre as fotografias de reconhecimento reunidas perto da entrada do Pomar Valença.",
  ],
  "jornal-seca": [
    "local-6",
    "Entre os recortes históricos do arquivo da Prefeitura.",
  ],
  augusto: [
    "local-9",
    "Na escrivaninha da Casa abandonada do fundador, entre os papéis de Augusto.",
  ],
  sacrificios: [
    "local-7",
    "Em um armário da sacristia da Capela, guardado como livro de registros.",
  ],
  manuscrito: [
    "local-9",
    "No fundo falso de uma gaveta da Casa abandonada do fundador.",
  ],
  "mapa-antigo": [
    "local-6",
    "Na mapoteca da Prefeitura, entre as plantas municipais de 1926.",
  ],
  "cartaz-festa": [
    "local-1",
    "No mural da Praça Central, junto aos avisos da Festa da Colheita.",
  ],
};

const columns = [
  ["cartazes", "cartaz-rafael", "mensagens-rafael", "investigador", "policia"],
  ["fundadores", "jornal-seca", "oficina", "cartaz-festa", "mapa-antigo"],
  ["espantalho", "augusto", "sacrificios", "manuscrito"],
];
const places = new Map(
  columns.flatMap((items, col) =>
    items.map(
      (id, row) =>
        ["quadro-e-" + id, { x: 95 + 360 * col, y: 105 + 186 * row }] as const,
    ),
  ),
);

export function installHarvestIllustrations(
  campaign: Campaign,
  pack: Illustrations,
): Campaign {
  const art = new Map(pack.evidence.map((item) => [item.id, item]));
  const builtIn = new Set(
    pack.evidence
      .filter(
        (item) =>
          ![
            "cartaz-rafael",
            "mensagens-rafael",
            "jornal-seca",
            "cartaz-festa",
          ].includes(item.id),
      )
      .map((item) => item.id),
  );
  const evidence = campaign.evidence.map((item) => {
    const illustration = art.get(item.id);
    if (!illustration) return item;
    const [, hint] = discovery[item.id];
    return {
      ...item,
      image: item.image ?? illustration.image,
      shareMedia: item.image || item.document ? item.shareMedia : true,
      discovery: item.discovery || hint,
    };
  });
  for (const item of pack.evidence) {
    if (builtIn.has(item.id) || evidence.some((entry) => entry.id === item.id))
      continue;
    const [locationId, hint] = discovery[item.id];
    evidence.push({ ...item, locationId, discovery: hint });
  }
  const sources = new Set(evidence.map((item) => item.id));
  const nodes = campaign.board.nodes.map((node) => {
    const position = places.get(node.id);
    if (position) return { ...node, ...position };
    const revelation = /^quadro-r-([0-5])$/.exec(node.id);
    return revelation
      ? { ...node, x: 1530, y: 65 + Number(revelation[1]) * 175 }
      : node;
  });
  for (const node of pack.board.nodes) {
    if (
      node.source?.kind !== "evidence" ||
      builtIn.has(node.source.id) ||
      !sources.has(node.source.id) ||
      nodes.some((item) => item.id === node.id)
    )
      continue;
    nodes.push({ ...node, ...places.get(node.id) });
  }
  const ids = new Set(nodes.map((item) => item.id));
  const edges = [
    ...campaign.board.edges,
    ...pack.board.edges.filter(
      (item) =>
        item.id.startsWith("ilustrado-") &&
        ids.has(item.from) &&
        ids.has(item.to) &&
        !campaign.board.edges.some((edge) => edge.id === item.id),
    ),
  ];
  return {
    ...campaign,
    evidence,
    board: { nodes, edges },
    locations: [
      ...campaign.locations,
      ...pack.locations.filter(
        (item) =>
          !campaign.locations.some((location) => location.id === item.id),
      ),
    ],
    maps: [
      ...pack.maps.filter(
        (item) => !campaign.maps.some((map) => map.id === item.id),
      ),
      ...campaign.maps,
    ],
  };
}
