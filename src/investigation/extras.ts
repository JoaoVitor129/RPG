export const photos = [
  { id: "foto-pousada", title: "Pousada Primavera", location: "pousada" },
  { id: "foto-mansao", title: "Casa abandonada do fundador", location: "casa" },
  {
    id: "foto-delegacia",
    title: "Delegacia de Santa Aurora",
    location: "delegacia",
  },
  { id: "foto-oficina", title: "Oficina do Elias", location: "oficina" },
  {
    id: "foto-lanchonete",
    title: "Lanchonete Boa Safra",
    location: "lanchonete",
  },
  {
    id: "foto-espantalho",
    title: "Espantalho sob a lua cheia",
    location: "pomar",
  },
];
export const photoImage = (id: string) =>
  import.meta.env.BASE_URL + "assets/photos/" + id + ".png";

// Percentuais da arte original. Os cômodos são referências de mesa.
export const photoCluePoints: Record<
  string,
  { clue: string; x: number; y: number }[]
> = {
  "foto-pousada": [
    { clue: "P03", x: 80, y: 25 },
    { clue: "P05", x: 94, y: 16 },
  ],
  "foto-mansao": [
    { clue: "P10", x: 20, y: 24 },
    { clue: "P12", x: 26, y: 31 },
  ],
  "foto-delegacia": [{ clue: "P07", x: 17, y: 13 }],
  "foto-oficina": [{ clue: "P06", x: 14, y: 64 }],
};

export const interviews = [
  {
    name: "Sebastião",
    location: "sebastiao",
    test: "Diplomacia",
    dt: 15,
    approach:
      "Converse em particular e pergunte pelo fundador ou mostre o mapa antigo (P13).",
    success:
      "Ele aponta a casa abandonada e diz que Augusto registrava o que descobria. Sugestão de fala: ‘Procurem na escrivaninha. Se abrirem as gavetas, olhem também por baixo.’",
    failure:
      "Ele confirma que conhecia a casa, mas encerra a conversa. O grupo ainda pode investigar o imóvel e procurar as duas pistas.",
    clues: ["P10", "P12"],
  },
  {
    name: "Dona Marta",
    location: "lanchonete",
    test: "Diplomacia",
    dt: 10,
    approach:
      "Mostre o cartaz de Rafael e pergunte sobre os últimos dias dele na cidade.",
    success:
      "Ela indica a Pousada Primavera. Os pertences de Rafael podem conter o celular com as mensagens e o diário.",
    failure:
      "Ela se limita a falar da festa. A pousada continua acessível por conta própria.",
    clues: ["P03", "P05"],
  },
  {
    name: "Elias",
    location: "oficina",
    test: "Diplomacia",
    dt: 15,
    approach:
      "Peça para comparar datas e placas com o livro de serviços, sem acusá-lo.",
    success: "Ele deixa o grupo consultar o livro no balcão. Entregue P06.",
    failure:
      "Ele guarda o livro e pede que voltem depois. Uma nova abordagem ou uma busca discreta ainda pode chegar ao registro.",
    clues: ["P06"],
  },
  {
    name: "Delegado Ferreira",
    location: "delegacia",
    test: "Diplomacia",
    dt: 15,
    approach:
      "Apresente um dos cartazes e peça para cruzar o desaparecimento com ocorrências antigas.",
    success: "Ele permite consultar a ocorrência 048/2023. Entregue P07.",
    failure:
      "Ele se recusa a abrir o arquivo. O grupo pode voltar com mais evidências ou acompanhar a investigação por outra pista.",
    clues: ["P07"],
  },
  {
    name: "Helena Valença",
    location: "prefeitura",
    test: "Diplomacia",
    dt: 10,
    approach:
      "Pergunte sobre a fotografia de 1926 e explique por que a história local importa.",
    success:
      "Ela indica o recorte sobre a seca e a planta antiga no arquivo municipal.",
    failure:
      "Ela só mostra a foto no corredor. O grupo pode procurar o arquivo ou a mapoteca por outra via.",
    clues: ["P04", "P09", "P13"],
  },
  {
    name: "Antônio Valença",
    location: "prefeitura",
    test: "Intuição",
    dt: 15,
    approach:
      "Compare a versão dele sobre a seca com a fotografia dos fundadores ou com o jornal.",
    success:
      "O agente percebe que Antônio evita o assunto quando o Pomar Valença entra na conversa. A planta antiga é uma forma de verificar a ligação.",
    failure:
      "A conversa termina com a versão oficial. A foto e a planta continuam disponíveis para investigação independente.",
    clues: ["P04", "P13"],
  },
];
