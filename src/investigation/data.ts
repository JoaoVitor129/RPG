export type Period = "dia" | "noite";
export type Point = { x: number; y: number };
export type Place = {
  id: string;
  name: string;
  point: Point;
  reference?: boolean;
};
export type Clue = {
  id: string;
  title: string;
  category: string;
  locations: string[];
  where: string;
};
export const places: Place[] = [
  { id: "praca", name: "Praça Central", point: { x: 51.6, y: 49 } },
  {
    id: "prefeitura",
    name: "Prefeitura (Casa Valença)",
    point: { x: 57.6, y: 39.8 },
  },
  {
    id: "delegacia",
    name: "Delegacia",
    point: { x: 63, y: 51.1 },
  },
  {
    id: "lanchonete",
    name: "Lanchonete Boa Safra",
    point: { x: 43.6, y: 43.9 },
  },
  { id: "pousada", name: "Pousada Primavera", point: { x: 51.6, y: 64.7 } },
  {
    id: "oficina",
    name: "Oficina do Elias",
    point: { x: 67.5, y: 62.8 },
  },
  { id: "capela", name: "Capela de Santa Aurora", point: { x: 47.3, y: 29.7 } },
  { id: "armazem", name: "Armazém Ribeiro", point: { x: 43.1, y: 53.5 } },
  { id: "pomar", name: "Pomar Valença", point: { x: 84.1, y: 11.4 } },
  {
    id: "sebastiao",
    name: "Casa de Sebastião",
    point: { x: 91.4, y: 48.9 },
  },
  {
    id: "casa",
    name: "Casa abandonada do fundador",
    point: { x: 61, y: 30 },
    reference: true,
  },
  {
    id: "entrada",
    name: "Entrada da cidade",
    point: { x: 31, y: 76 },
    reference: true,
  },
  {
    id: "cemiterio",
    name: "Cemitério",
    point: { x: 32, y: 29 },
    reference: true,
  },
  {
    id: "arvore",
    name: "Árvore ancestral",
    point: { x: 87, y: 23 },
    reference: true,
  },
];
export const clues: Clue[] = [
  {
    id: "P01",
    title: "Cartaz de desaparecimento de Lucas e Camila",
    category: "Documentos",
    locations: ["praca"],
    where: "Quadro de avisos da Praça Central, ao lado do coreto.",
  },
  {
    id: "P02",
    title: "Cartaz de desaparecimento de Rafael",
    category: "Documentos",
    locations: ["praca"],
    where: "Quadro de avisos da Praça Central, junto ao cartaz do casal.",
  },
  {
    id: "P03",
    title: "Últimas mensagens de Rafael",
    category: "Mensagens",
    locations: ["pousada"],
    where: "Celular entre os pertences de Rafael na pousada.",
  },
  {
    id: "P04",
    title: "Fotografia dos quatro fundadores de 1926",
    category: "Fotografias",
    locations: ["prefeitura"],
    where: "Corredor da Prefeitura ou arquivo municipal.",
  },
  {
    id: "P05",
    title: "Diário do investigador",
    category: "Diários",
    locations: ["pousada"],
    where: "Gaveta da mesa no quarto de Rafael.",
  },
  {
    id: "P06",
    title: "Registros da oficina",
    category: "Registros",
    locations: ["oficina"],
    where: "Livro de serviços no balcão da Oficina do Elias.",
  },
  {
    id: "P07",
    title: "Registros policiais",
    category: "Registros",
    locations: ["delegacia"],
    where: "Pasta de ocorrências arquivadas, registro 048/2023.",
  },
  {
    id: "P08",
    title: "Fotografia do espantalho",
    category: "Fotografias",
    locations: ["pomar"],
    where: "Registros de reconhecimento perto da entrada do Pomar Valença.",
  },
  {
    id: "P09",
    title: "Jornal antigo sobre a grande seca",
    category: "Jornais",
    locations: ["prefeitura"],
    where: "Recortes históricos no arquivo da Prefeitura.",
  },
  {
    id: "P10",
    title: "Diário de Augusto Valença",
    category: "Diários",
    locations: ["casa"],
    where: "Escrivaninha da casa abandonada do fundador.",
  },
  {
    id: "P11",
    title: "Livro de sacrifícios",
    category: "Registros",
    locations: ["capela"],
    where: "Armário da sacristia da Capela.",
  },
  {
    id: "P12",
    title: "Manuscrito ocultista",
    category: "Manuscritos",
    locations: ["casa"],
    where: "Fundo falso de uma gaveta na casa abandonada do fundador.",
  },
  {
    id: "P13",
    title: "Mapa antigo de Santa Aurora",
    category: "Mapas",
    locations: ["prefeitura"],
    where: "Mapoteca da Prefeitura, entre as plantas de 1926.",
  },
  {
    id: "P14",
    title: "Panfleto da Festa da Colheita",
    category: "Documentos",
    locations: ["praca"],
    where: "Mural da Praça Central.",
  },
];
export const mapTitle = (period: Period) =>
  "Santa Aurora — " + (period === "dia" ? "dia" : "noite");
export const clueImage = (id: string) =>
  import.meta.env.BASE_URL + "assets/clues/" + id + ".webp";
export const mapImage = (period: Period) =>
  import.meta.env.BASE_URL + "assets/maps/santa-aurora-" + period + ".png";
export const locationNames = (clue: Clue) =>
  places
    .filter((place) => clue.locations.includes(place.id))
    .map((place) => place.name)
    .join(" · ");
export const locationById = (id: string | null) =>
  places.find((place) => place.id === id);
