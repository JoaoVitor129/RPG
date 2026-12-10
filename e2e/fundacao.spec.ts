import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("carrega o seed e persiste os controles de mesa", async ({ page }) => {
  await page.goto("/#/painel");
  await expect(
    page.getByRole("heading", { name: "A Última Colheita" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Aumentar Suspeita dos moradores" })
    .click();
  await expect(page.getByText("Curiosidade", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Avançar horário" }).click();
  await expect(page.getByText("· Tarde")).toBeVisible();
  await page
    .getByRole("button", { name: "Evento de terror", exact: true })
    .click();
  await page.getByRole("button", { name: "Sortear evento" }).click();
  await expect(page.getByText(/Resultado \d+/)).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Registrar anotação" }).click();
  await page
    .getByRole("textbox", { name: "Anotação", exact: true })
    .fill("Verificar o pomar.");
  await page.getByRole("button", { name: "Salvar anotação" }).click();
  await page.reload();
  await expect(page.getByText("Curiosidade", { exact: true })).toBeVisible();
  await expect(page.getByText("Verificar o pomar.")).toBeVisible();
});

test("cria, edita, arquiva, restaura e reimporta uma campanha isolada", async ({
  page,
}) => {
  await page.goto("/#/campanhas");
  await page.getByRole("button", { name: "Nova campanha" }).click();
  await page
    .getByRole("textbox", { name: "Nome", exact: true })
    .fill("Operação Serra Fria");
  await page.getByRole("button", { name: "Salvar campanha" }).click();
  await expect(
    page.getByRole("heading", { name: "Operação Serra Fria" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Editar Operação Serra Fria" })
    .click();
  await page
    .getByRole("textbox", { name: "Descrição", exact: true })
    .fill("Rastreamento na serra.");
  await page.getByRole("button", { name: "Salvar campanha" }).click();
  await expect(page.getByText("Rastreamento na serra.")).toBeVisible();
  await page
    .getByRole("button", { name: "Arquivar Operação Serra Fria" })
    .click();
  await page
    .getByRole("button", { name: "Restaurar Operação Serra Fria" })
    .click();
  const downloadPromise = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Exportar Operação Serra Fria" })
    .click();
  const download = await downloadPromise;
  const json = await download.path();
  expect(json).toBeTruthy();
  await page.locator("input[type=file]").setInputFiles(json!);
  await expect(
    page.getByRole("heading", { name: "Operação Serra Fria" }),
  ).toHaveCount(2);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Operação Serra Fria" }),
  ).toHaveCount(2);
  await page
    .getByRole("button", { name: "Excluir Operação Serra Fria" })
    .first()
    .click();
  await page.getByRole("button", { name: "Confirmar exclusão" }).click();
  await expect(
    page.getByRole("heading", { name: "Operação Serra Fria" }),
  ).toHaveCount(1);
  await page
    .getByLabel("Campanha ativa", { exact: true })
    .selectOption({ label: "A Última Colheita" });
  await page.getByRole("link", { name: "Dashboard", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Agentes em campo" }),
  ).toBeVisible();
});

test("edita um agente, rola dados e publica apenas a descrição pública", async ({
  page,
  context,
}) => {
  await page.goto("/#/agentes");
  await page.getByRole("button", { name: "Editar Agente 1" }).click();
  await page
    .getByRole("textbox", { name: "Nome", exact: true })
    .fill("Agente Rocha");
  await page.getByRole("button", { name: "Salvar agente" }).click();
  await expect(page.getByText("Agente Rocha")).toBeVisible();
  await page
    .getByRole("button", { name: "Rolagem rápida", exact: true })
    .click();
  await page.getByRole("textbox", { name: "Expressão" }).fill("2d8+5");
  await page.getByRole("button", { name: "Rolar", exact: true }).click();
  await expect(
    page.getByText("Modificador: 5", { exact: false }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  const player = await context.newPage();
  await player.goto("/#/apresentacao");
  await page.getByRole("link", { name: "Evidências", exact: true }).click();
  const card = page.getByRole("article").filter({
    has: page.getByRole("heading", { name: "Cartazes de desaparecidos" }),
  });
  await expect(card.getByRole("button", { name: "Exibir" })).toBeDisabled();
  await card.getByRole("button", { name: "Revelar", exact: true }).click();
  await card.getByRole("button", { name: "Exibir" }).click();
  await expect(
    player.getByRole("heading", { name: "Cartazes de desaparecidos" }),
  ).toBeVisible();
  await expect(
    player.getByText("Os mesmos cruzamentos aparecem em vários cartazes."),
  ).toBeVisible();
  await expect(player.getByText("As datas se repetem anualmente.")).toHaveCount(
    0,
  );
  await card.getByRole("button", { name: "Ocultar", exact: true }).click();
  await expect(
    player.getByRole("heading", { name: "Cartazes de desaparecidos" }),
  ).toHaveCount(0);
});

test("mantém as ações alcançáveis em celular", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "A Última Colheita" }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.getByRole("button", { name: "Abrir navegação" }).click();
  await page.getByRole("link", { name: "Mapas", exact: true }).click();
  await page.getByRole("button", { name: "Santa Aurora", exact: true }).click();
  await page
    .getByRole("button", { name: "Árvore ancestral", exact: true })
    .click();
  await expect(page.getByText("Marcador exclusivo do mestre")).toBeVisible();
});

test("embute a capa de Santa Aurora no arquivo de backup", async ({ page }) => {
  await page.goto("/#/campanhas");
  const downloadPromise = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Exportar A Última Colheita" })
    .click();
  const download = await downloadPromise;
  const file = await download.path();
  expect(JSON.parse(await readFile(file!, "utf8")).campaign.cover).toMatch(
    /^data:image\/webp;base64,/,
  );
  await page.locator("input[type=file]").setInputFiles(file!);
  await expect(
    page.getByRole("button", { name: "Ampliar capa de A Última Colheita" }),
  ).toHaveCount(2);
});
