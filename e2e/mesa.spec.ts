import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

test("conduz a campanha a partir da mesa no celular", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "A Última Colheita" }),
  ).toBeVisible();
  await expect(
    page.getByText("No quadro de avisos da Praça Central, ao lado do coreto.", {
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Cartazes de desaparecidos", exact: true })
    .click();
  await expect(page).toHaveURL(/evidence=cartazes/);
  await page
    .getByRole("navigation", { name: "Acesso rápido no celular" })
    .getByRole("button", { name: "Mesa" })
    .click();
  await page.getByRole("button", { name: "Fichas" }).click();
  await page.getByText("Ceifador da Colheita", { exact: true }).click();
  await expect(
    page.getByText("Regeneração Profana", { exact: true }),
  ).toBeVisible();
  await page.getByText("Delegado Ferreira", { exact: true }).click();
  await expect(
    page.getByText("Iniciativa 2d20+5", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Avançar dia" }).click();
  await expect(page.getByText("Mesa do mestre · Dia 2 de 7")).toBeVisible();
  await page.getByRole("link", { name: "Mapa", exact: true }).click();
  await expect(
    page.getByRole("img", { name: "Mapa interativo: Santa Aurora — Dia" }),
  ).toBeVisible();
});

test("projeta só a narração e prepara um confronto com as fichas do mestre", async ({
  page,
  context,
}) => {
  await page.goto("/");
  const player = await context.newPage();
  await player.goto("/#/apresentacao");
  await page.getByRole("button", { name: "Exibir narração" }).click();
  await expect(player.getByText(/O ônibus deixa vocês/)).toBeVisible();
  await expect(player.getByText(/Ferreira aparece na delegacia/)).toHaveCount(
    0,
  );
  await page.getByText("O novo casal chega", { exact: true }).click();
  await page.getByRole("link", { name: "Preparar confronto do dia" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("checkbox", { name: "Elias" })).toBeChecked();
  await expect(
    dialog.getByRole("checkbox", {
      name: "Adicionar todos os agentes da campanha",
    }),
  ).not.toBeChecked();
  await dialog.getByRole("button", { name: "Criar combate" }).click();
  await expect(
    page.getByRole("heading", { name: "Bloqueio na oficina" }),
  ).toBeVisible();
  await expect(page.getByText("Agente 1", { exact: true })).toHaveCount(0);
  await expect(
    page.getByText("Chave inglesa", { exact: true }).first(),
  ).toBeVisible();
});

test("abre o mapa recortado e mantém neblina acessível em tela cheia", async ({
  page,
  context,
}) => {
  await page.goto("/#/mapas?map=santa-aurora-dia");
  await page.getByRole("button", { name: "Tela cheia", exact: true }).click();
  const fog = page.getByRole("group", { name: "Neblina de guerra" });
  await fog.getByRole("button", { name: "Cobrir mapa" }).click();
  await page
    .getByRole("button", { name: "Revelar região", exact: true })
    .click();
  const canvas = page.getByRole("img", {
    name: "Mapa interativo: Santa Aurora — Dia",
  });
  const box = await canvas.boundingBox();
  if (!box) throw new Error("Mapa indisponível.");
  await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.38);
  await page.mouse.click(box.x + box.width * 0.65, box.y + box.height * 0.62);
  await expect(fog.getByText("1 região")).toBeVisible();
  await page.getByRole("button", { name: "Sair da tela cheia" }).click();
  const player = await context.newPage();
  await player.goto("/#/apresentacao");
  await page.getByRole("button", { name: "Exibir mapa" }).click();
  const art = player.getByRole("img", { name: "Imagem de Santa Aurora — Dia" });
  await expect(art).toBeVisible();
  expect(
    await art.evaluate(async (image: HTMLImageElement) => {
      await image.decode();
      return [image.naturalWidth, image.naturalHeight];
    }),
  ).toEqual([872, 800]);
});
