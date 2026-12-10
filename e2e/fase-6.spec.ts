import { expect, test } from "@playwright/test";

test("restaura um backup como cópia, preservando o progresso da campanha aberta", async ({
  page,
}) => {
  await page.goto("/#/configuracoes");
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Baixar backup" }).click();
  const file = await (await pending).path();
  if (!file) throw new Error("Backup não baixado.");
  await page.goto("/#/painel");
  await page
    .getByRole("button", { name: "Aumentar Suspeita dos moradores" })
    .click();
  await expect(page.getByText("Curiosidade", { exact: true })).toBeVisible();
  await page.goto("/#/configuracoes");
  await page.getByLabel("Arquivo de backup").setInputFiles(file);
  await page.getByRole("button", { name: "Confirmar restauração" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/#/campanhas");
  await expect(
    page.getByRole("heading", {
      name: "A Última Colheita (backup)",
      exact: true,
    }),
  ).toBeVisible();
  await page.goto("/#/painel");
  await expect(page.getByText("Curiosidade", { exact: true })).toBeVisible();
});

test("abre atalhos móveis e envia texto para outra janela", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const dock = page.getByRole("navigation", {
    name: "Acesso rápido no celular",
  });
  await dock.getByRole("button", { name: "Mapas", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Mapas", exact: true }),
  ).toBeVisible();
  await page.goto("/#/configuracoes");
  const player = await context.newPage();
  await player.goto("/#/apresentacao");
  await page.getByLabel("Texto para os jogadores").fill("A porta se abre.");
  await page.getByRole("button", { name: "Enviar à apresentação" }).click();
  await expect(
    player.getByText("A porta se abre.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Apagar tela" }).click();
  await expect(
    player.getByText("A porta se abre.", { exact: true }),
  ).toHaveCount(0);
});
