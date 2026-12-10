import { expect, test } from "@playwright/test";

test("abre no mapa e consulta a oficina preservando enquadramento e horário", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL(/#\/mapa$/);
  await expect(
    page.getByRole("navigation", { name: "Abas principais" }).getByRole("link"),
  ).toHaveCount(2);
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
