import type { Finding } from "./findings";

export type MapFinding = Omit<Finding, "photo" | "x" | "y"> & {
  place: "entrada" | "cemiterio" | "arvore";
};

export const mapFindings: MapFinding[] = [
  {
    id: "M01",
    place: "entrada",
    kind: "pista",
    title: "Última corrida para a pousada",
    where: "Preso com fita no verso da placa de entrada",
    description:
      "Um recibo rasgado traz ‘Rafael N.’ e ‘Pousada Primavera’. Quem juntou as pontas do papel reconhece o destino. Isso aponta para o quarto onde estão P03 e P05.",
  },
  {
    id: "M02",
    place: "entrada",
    kind: "pista",
    title: "Rubrica no aviso de desvio",
    where: "Prancheta no abrigo da estrada",
    description:
      "O caminhão da festa ganhou permissão para seguir pela estrada de serviço do pomar. A rubrica está borrada. Use o aviso com o panfleto P14 para contrapor o itinerário público ao desvio.",
  },
  {
    id: "M03",
    place: "entrada",
    kind: "item",
    title: "Binóculo de campo",
    where: "Bolsa esquecida sob o banco do abrigo",
    description:
      "Uma lente está arranhada, mas o binóculo ainda funciona. Serve para observar o caminho de serviço, identificar quem atravessa a cerca ou ler placas à distância.",
  },
  {
    id: "M04",
    place: "entrada",
    kind: "item",
    title: "Kit de primeiros socorros",
    where: "Caixa de vistoria atrás da placa",
    description:
      "Contém gaze, esparadrapo e luvas. O grupo pode usá-lo para improvisar um curativo ou prestar primeiros socorros. Aplique as regras da mesa.",
  },
  {
    id: "M05",
    place: "cemiterio",
    kind: "pista",
    title: "Duas lápides sem sobrenome",
    where: "Fileira antiga junto ao muro",
    description:
      "Duas lápides trazem apenas as iniciais e o mesmo ano de 1926. Cruze a data com o diário P10 e o livro P11. As lápides sugerem um par esquecido, mas as iniciais não identificam as pessoas.",
  },
  {
    id: "M06",
    place: "cemiterio",
    kind: "pista",
    title: "Papel de embrulho da sacristia",
    where: "Preso sob uma pedra atrás do ossário",
    description:
      "No papel há o desenho de uma prateleira, a palavra ‘sacristia’ e o número de um armário. A anotação orienta a busca de P11 na capela.",
  },
  {
    id: "M07",
    place: "cemiterio",
    kind: "item",
    title: "Lanterna de cabeça",
    where: "Armário de manutenção atrás do portão",
    description:
      "A bateria ainda tem carga. Ilumina mãos e caminho durante uma leitura, curativo ou busca noturna.",
  },
  {
    id: "M08",
    place: "cemiterio",
    kind: "item",
    title: "Cartão de memória",
    where: "Estojo plástico preso atrás do livro de visitas",
    description:
      "Tem imagens noturnas tremidas da cerca do pomar. Um clarão aparece sempre no mesmo trecho. Se o grupo examinar o material com a foto P08, pode escolher onde começar a busca.",
  },
  {
    id: "M09",
    place: "arvore",
    kind: "pista",
    title: "Símbolos sob a casca",
    where: "Três incisões junto à base do tronco",
    description:
      "Os riscos repetem a figura do manuscrito P12, dividida em três partes. O padrão indica quais raízes correspondem ao desenho. Se o grupo já tem P12, pode comparar as marcas ali mesmo.",
  },
  {
    id: "M10",
    place: "arvore",
    kind: "pista",
    title: "Marcas de arrasto entre as raízes",
    where: "Solo úmido do lado oposto à entrada do pomar",
    description:
      "O sulco contorna o tronco e termina numa passagem baixa da cerca. Ele aponta uma rota de aproximação ou retirada. Não revela quem deixou as marcas.",
  },
  {
    id: "M11",
    place: "arvore",
    kind: "item",
    title: "Corda com nós de distância",
    where: "Enrolada num poste na borda da clareira",
    description:
      "Corda de trabalho com nós regulares. Serve para marcar o caminho de volta, puxar equipamento ou ajudar a retirar alguém da clareira.",
  },
  {
    id: "M12",
    place: "arvore",
    kind: "item",
    title: "Sinalizadores luminosos",
    where: "Estojo estanque sob uma tábua junto à cerca",
    description:
      "Dois bastões de luz química. O grupo pode usá-los para marcar uma saída ou sinalizar a posição de alguém no escuro.",
  },
];
