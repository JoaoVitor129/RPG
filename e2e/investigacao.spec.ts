import { expect, test } from "@playwright/test";

test("abre pistas e itens dos três pontos com teste sugerido e guarda o achado", async ({
  page,
}) => {
  await page.goto("/#/mapa");
  for (const [place, title, testLabel] of [
    ["Entrada da cidade", "Binóculo de campo", "Percepção (PRE) · DT 10"],
    ["Cemitério", "Duas lápides sem sobrenome", "Investigação (INT) · DT 10"],
    ["Árvore ancestral", "Símbolos sob a casca", "Ocultismo (INT) · DT 15"],
  ]) {
    await page.getByRole("button", { name: place, exact: true }).click();
    const panel = page.getByRole("complementary", { name: place, exact: true });
    await expect(
      panel
        .getByRole("list", { name: "Pistas e itens opcionais" })
        .getByRole("listitem"),
    ).toHaveCount(4);
    await panel.getByRole("button", { name: title, exact: true }).click();
    const dialog = page.getByRole("dialog", { name: title });
    await expect(
      dialog.getByRole("region", { name: "Teste sugerido" }),
    ).toContainText(testLabel);
    await dialog
      .getByRole("button", { name: "Marcar como encontrado" })
      .click();
    await dialog.getByRole("button", { name: "Fechar", exact: true }).click();
    await expect(
      panel.getByRole("button", { name: title + " ✓", exact: true }),
    ).toBeVisible();
  }
  await page.reload();
  await page
    .getByRole("button", { name: "Entrada da cidade", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Binóculo de campo ✓", exact: true }),
  ).toBeVisible();
});

test("seleciona os três pontos adicionais nos mapas diurno e noturno", async ({
  page,
}) => {
  await page.goto("/#/mapa");
  for (const period of ["Dia", "Noite"]) {
    await page.getByRole("button", { name: period, exact: true }).click();
    for (const [number, name] of [
      ["12", "Entrada da cidade"],
      ["13", "Cemitério"],
      ["14", "Árvore ancestral"],
    ]) {
      const marker = page.getByRole("button", { name, exact: true });
      await expect(marker.locator("span").first()).toHaveText(number);
      await marker.click();
      await expect(
        page
          .getByRole("complementary", { name, exact: true })
          .getByText("Posição aproximada para a mesa."),
      ).toBeVisible();
    }
  }
});

test("abre a casa abandonada pelo mapa e mantém a Prefeitura separada", async ({
  page,
}) => {
  await page.goto("/#/mapa");
  await page
    .getByRole("button", { name: "Prefeitura (Casa Valença)", exact: true })
    .click();
  await expect(
    page.getByRole("complementary", { name: "Prefeitura (Casa Valença)" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Casa abandonada do fundador", exact: true })
    .click();
  const house = page.getByRole("complementary", {
    name: "Casa abandonada do fundador",
    exact: true,
  });
  await house.getByRole("button", { name: /Abrir P10/ }).click();
  await expect(
    page.getByRole("dialog", { name: "Visualizador P10" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(house.getByRole("button", { name: /Abrir P12/ })).toBeVisible();
  await house
    .getByRole("link", { name: "Abrir foto na visão do mestre" })
    .click();
  await expect(page.getByLabel("Imagem do mestre")).toHaveValue("foto-mansao");
});

test("abre uma pista pelo ponto da foto do mestre e retorna à mesma planta", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/mapa");
  await page
    .getByRole("button", { name: "Oficina do Elias", exact: true })
    .click();
  await page
    .getByRole("link", { name: "Abrir foto na visão do mestre" })
    .click();
  await expect(page.getByLabel("Imagem do mestre")).toHaveValue("foto-oficina");
  await page
    .getByRole("button", { name: "Abrir P06 — Registros da oficina" })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Visualizador P06" }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Teste sugerido" }),
  ).toContainText("Investigação (INT) · DT 10");
  await expect(page.getByText(/Com INT 0, role 2d20/)).toBeVisible();
  const popup = context.waitForEvent("page");
  await page.getByRole("button", { name: "Apresentar aos jogadores" }).click();
  const player = await popup;
  await expect(
    player.getByRole("img", { name: "Evidência P06" }),
  ).toBeVisible();
  await expect(player.getByText("Teste sugerido")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Marcar como descoberta", exact: true })
    .click();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Abrir P06 — Registros da oficina" }),
  ).toHaveAttribute("data-found", "true");
  await page
    .getByRole("button", { name: "Abrir achado — Caixa de ferramentas" })
    .click();
  await page
    .getByRole("button", { name: "Marcar como encontrado", exact: true })
    .click();
  await page
    .getByRole("dialog", { name: "Caixa de ferramentas" })
    .getByRole("button", { name: "Fechar", exact: true })
    .click();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Abrir achado — Caixa de ferramentas" }),
  ).toHaveAttribute("data-found", "true");
  await expect(
    page.getByRole("button", { name: "Abrir P06 — Registros da oficina" }),
  ).toHaveAttribute("data-found", "true");
  await expect(page.getByLabel("Imagem do mestre")).toHaveValue("foto-oficina");
  await page.getByLabel("Imagem do mestre").selectOption("foto-mansao");
  await expect(page.locator(".photo-marker")).toHaveCount(2);
  await page.getByRole("button", { name: "Jogadores", exact: true }).click();
  await expect(page.locator(".photo-marker")).toHaveCount(0);
  await expect(page.locator(".finding-marker")).toHaveCount(0);
  await expect(page.getByRole("article")).toHaveCount(6);
});

test("consulta a conversa de Sebastião e abre a pista indicada", async ({
  page,
}) => {
  await page.goto("/#/mapa");
  await page
    .getByRole("button", { name: "Casa de Sebastião", exact: true })
    .click();
  const panel = page.getByRole("complementary", { name: "Casa de Sebastião" });
  await panel.locator("summary").click();
  await expect(panel.getByText("Diplomacia · DT 15")).toBeVisible();
  await expect(panel.getByText("Falha", { exact: true })).toBeVisible();
  await panel
    .getByRole("button", { name: "P12 · Manuscrito ocultista" })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Visualizador P12" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel.getByText("Falha", { exact: true })).toBeVisible();
});

test("apresenta uma das seis fotos sem mostrar a galeria na janela dos jogadores", async ({
  page,
  context,
}) => {
  await page.goto("/#/fotos");
  await expect(page.getByRole("article")).toHaveCount(6);
  for (const img of await page.locator("article img").all()) {
    await img.scrollIntoViewIfNeeded();
    expect(
      await img.evaluate(async (node: HTMLImageElement) => {
        await node.decode();
        return node.naturalWidth;
      }),
    ).toBeGreaterThan(0);
  }
  await page
    .getByRole("button", { name: "Abrir foto de Espantalho sob a lua cheia" })
    .click();
  const popup = context.waitForEvent("page");
  await page.getByRole("button", { name: "Apresentar aos jogadores" }).click();
  const player = await popup;
  await expect(
    player.getByRole("img", { name: "Espantalho sob a lua cheia" }),
  ).toBeVisible();
  await expect(player.getByRole("navigation")).toHaveCount(0);
});

test("abre no mapa e consulta a oficina preservando enquadramento e horário", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL(/#\/mapa$/);
  await expect(
    page.getByRole("navigation", { name: "Abas principais" }).getByRole("link"),
  ).toHaveCount(3);
  await page
    .getByRole("button", { name: "Oficina do Elias", exact: true })
    .click();
  await page.getByRole("button", { name: "Aumentar zoom" }).click();
  const imageLayer = page.locator(".surface-art");
  const before = await imageLayer.getAttribute("style");
  const frame = await page.locator(".surface-viewport").boundingBox();
  if (!frame) throw new Error("Mapa sem enquadramento.");
  await page.mouse.move(frame.x + 70, frame.y + 80);
  await page.mouse.down();
  await page.mouse.move(frame.x + 120, frame.y + 130, { steps: 5 });
  await page.mouse.up();
  await expect(imageLayer).not.toHaveAttribute("style", before ?? "");
  const panned = await imageLayer.evaluate(
    (node) => (node as HTMLElement).style.transform,
  );
  await page.getByRole("button", { name: "Noite", exact: true }).click();
  await expect(
    page.getByRole("img", { name: "Santa Aurora — noite" }),
  ).toBeVisible();
  const location = page.getByRole("complementary", {
    name: "Oficina do Elias",
  });
  await location.getByRole("button", { name: "Marcar descoberta P06" }).click();
  await location
    .getByRole("button", { name: "Abrir P06 — Registros da oficina" })
    .click();
  const viewer = page.getByRole("dialog", { name: "Visualizador P06" });
  await expect(
    viewer.getByRole("img", { name: "Registros da oficina" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
  expect(
    await imageLayer.evaluate((node) => (node as HTMLElement).style.transform),
  ).toBe(panned);
  await expect(
    location.getByRole("button", { name: "Desmarcar P06" }),
  ).toBeVisible();
  await expect(page.getByLabel("Zoom", { exact: true })).toHaveText("135%");
  await page.getByRole("link", { name: "Pistas", exact: true }).click();
  await page.getByLabel("Buscar").fill("p06");
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(
    page.getByRole("button", { name: "Desmarcar P06" }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByText("1 de 14 pistas descobertas")).toBeVisible();
});

test("filtra a galeria e mantém os filtros ao fechar a pista", async ({
  page,
}) => {
  await page.goto("/#/pistas");
  await expect(page.getByRole("article")).toHaveCount(14);
  await page.getByLabel("Categoria", { exact: true }).selectOption("Jornais");
  await page.getByLabel("Local", { exact: true }).selectOption("prefeitura");
  await page.getByLabel("Descoberta", { exact: true }).selectOption("unfound");
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByRole("button", { name: /Abrir P09/ }).click();
  await page.getByRole("button", { name: "Fechar pista" }).click();
  await expect(page.getByLabel("Categoria", { exact: true })).toHaveValue(
    "Jornais",
  );
  await page.getByRole("button", { name: "Marcar descoberta P09" }).click();
  await expect(
    page.getByText("Nenhuma pista corresponde aos filtros."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await expect(page.getByRole("article")).toHaveCount(14);
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Redefinir descobertas" }).click();
  await expect(page.getByText("0 de 14 pistas descobertas")).toBeVisible();
});

test("apresenta apenas a imagem enviada e permite apagar a tela", async ({
  page,
  context,
}) => {
  await page.goto("/#/pistas");
  await page.getByRole("button", { name: /Abrir P01/ }).click();
  const opened = context.waitForEvent("page");
  await page.getByRole("button", { name: "Apresentar aos jogadores" }).click();
  const player = await opened;
  await expect(
    player.getByRole("img", { name: "Evidência P01" }),
  ).toBeVisible();
  await expect(player.getByRole("navigation")).toHaveCount(0);
  await page.getByRole("button", { name: "Fechar pista" }).click();
  await page.getByRole("button", { name: /Abrir P02/ }).click();
  await expect(
    player.getByRole("img", { name: "Evidência P01" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Apresentar aos jogadores" }).click();
  await expect(
    player.getByRole("img", { name: "Evidência P02" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Fechar pista" }).click();
  await page.getByRole("button", { name: "Apagar apresentação" }).click();
  await expect(player.getByRole("img")).toHaveCount(0);
  await player.reload();
  await expect(player.getByRole("img")).toHaveCount(0);
  await page.getByRole("link", { name: "Mapa", exact: true }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Apresentar mapa" }).click();
  const map = player.getByRole("img", { name: "Santa Aurora — dia" });
  await expect(map).toBeVisible();
  expect(
    await map.evaluate(async (img: HTMLImageElement) => {
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    }),
  ).toEqual([1536, 1024]);
  await expect(player.getByRole("button")).toHaveCount(0);
});

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
]) {
  test(`mantém mapa e marcadores acessíveis em ${viewport.width} px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/#/mapa");
    const map = page.getByRole("img", { name: "Santa Aurora — dia" });
    await expect(map).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(viewport.width);
    await page
      .getByRole("button", { name: "Pomar Valença", exact: true })
      .click();
    await expect(
      page.getByRole("complementary", { name: "Pomar Valença" }),
    ).toBeVisible();
  });
}
