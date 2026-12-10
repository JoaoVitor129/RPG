import { expect, test, type Page } from "@playwright/test";
import { resolve } from "node:path";

async function mapPoint(page: Page, x: number, y: number) {
  const canvas = page.getByRole("img", {
    name: "Mapa interativo: Caverna de teste",
  });
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  if (!box) throw new Error("O canvas não está visível.");
  const scale = Math.min(box.width / 1200, box.height / 760);
  return {
    x: box.x + (box.width - 1200 * scale) / 2 + (1200 * scale * x) / 100,
    y: box.y + (box.height - 760 * scale) / 2 + (760 * scale * y) / 100,
  };
}
async function mark(
  page: Page,
  title: string,
  x: string,
  y: string,
  hidden = false,
) {
  await page.getByRole("button", { name: "Marcador", exact: true }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Nome do marcador").fill(title);
  await form.getByLabel("Posição X (%)", { exact: true }).fill(x);
  await form.getByLabel("Posição Y (%)", { exact: true }).fill(y);
  if (hidden)
    await form
      .getByLabel("Marcador exclusivo do mestre", { exact: true })
      .check();
  await form.getByRole("button", { name: "Salvar marcador" }).click();
  await expect(form).toHaveCount(0);
}
test("persiste arraste de token, mede e projeta regiões sem revelar marcadores privados", async ({
  page,
  context,
}) => {
  await page.goto("/#/mapas");
  const dialog = page.getByRole("dialog");
  await page.getByRole("button", { name: "Novo mapa", exact: true }).click();
  await dialog.getByLabel("Nome do mapa").fill("Caverna de teste");
  await dialog.getByLabel("Tipo de mapa").selectOption("battle");
  await dialog.getByLabel("Mostrar grid quadrado").check();
  await dialog.getByLabel("Tamanho da célula (px)").fill("60");
  await dialog.getByRole("button", { name: "Salvar mapa" }).click();
  await expect(
    page.getByRole("img", { name: "Mapa interativo: Caverna de teste" }),
  ).toBeVisible();
  await expect(dialog).toHaveCount(0);
  await mark(page, "Porta de pedra", "62", "54");
  await mark(page, "Segredo da sala", "64", "58", true);
  await page.getByRole("button", { name: "Token", exact: true }).click();
  await dialog
    .getByLabel("Personagem vinculado")
    .selectOption({ label: "Agente · Agente 1" });
  await dialog.getByLabel("Posição X (%)", { exact: true }).fill("25");
  await dialog.getByLabel("Posição Y (%)", { exact: true }).fill("25");
  await dialog.getByRole("button", { name: "Salvar token" }).click();
  await expect(page.getByText("25%, 25%", { exact: true })).toBeVisible();
  const from = await mapPoint(page, 25, 25),
    to = await mapPoint(page, 35, 36);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 12 });
  await page.mouse.up();
  const coords = page.getByText(/^3[45][.,]?[0-9]*%, 3[56][.,]?[0-9]*%$/);
  await expect(coords).toBeVisible();
  const moved = await coords.innerText();
  await page.reload();
  await page.getByRole("button", { name: "Agente 1", exact: true }).click();
  await expect(page.getByText(moved, { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Medir", exact: true }).click();
  for (const x of [20, 30]) {
    const point = await mapPoint(page, x, 42);
    await page.mouse.click(point.x, point.y);
  }
  await expect(page.locator(".canvas-status strong")).toHaveText(/m$/);
  await page.getByRole("button", { name: "Cobrir mapa", exact: true }).click();
  await expect(page.getByText("Mapa coberto.", { exact: true })).toBeVisible();
  const reveal = page.getByRole("button", {
    name: "Revelar região",
    exact: true,
  });
  await reveal.click();
  await expect(reveal).toHaveAttribute("aria-pressed", "true");
  for (const [x, y] of [
    [56, 49],
    [69, 63],
  ]) {
    const point = await mapPoint(page, x, y);
    await page.mouse.click(point.x, point.y);
  }
  await expect(page.getByText("1 região", { exact: true })).toBeVisible();
  const players = await context.newPage();
  await players.goto("/#/apresentacao");
  await page.getByRole("button", { name: "Exibir mapa" }).click();
  await expect(
    players.getByRole("img", { name: "Imagem de Caverna de teste" }),
  ).toBeVisible();
  await expect(
    players.getByText("Porta de pedra", { exact: true }),
  ).toBeVisible();
  await expect(
    players.getByText("Segredo da sala", { exact: true }),
  ).toHaveCount(0);
  const result = await players
    .getByRole("img", { name: "Imagem de Caverna de teste" })
    .evaluate(async (element: HTMLImageElement) => {
      await element.decode();
      const canvas = document.createElement("canvas");
      canvas.width = element.naturalWidth;
      canvas.height = element.naturalHeight;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(element, 0, 0);
      return {
        hidden: Array.from(ctx.getImageData(30, 30, 1, 1).data),
        exposed: Array.from(ctx.getImageData(700, 430, 1, 1).data),
      };
    });
  expect(result.hidden.slice(0, 3).every((value) => value < 20)).toBe(true);
  expect(result.exposed.slice(0, 3).some((value) => value > 20)).toBe(true);
  await page.getByRole("button", { name: "Desfazer região" }).click();
  await expect(
    players.getByText("Porta de pedra", { exact: true }),
  ).toHaveCount(0);
});

test("carrega imagem de mapa e mantém os controles utilizáveis em tela móvel", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/mapas");
  await page.getByRole("button", { name: "Novo mapa", exact: true }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Nome do mapa").fill("Pomar em imagem");
  await form
    .getByLabel("Imagem", { exact: true })
    .setInputFiles(resolve("src/assets/locations/harvest.webp"));
  await form.getByRole("button", { name: "Salvar mapa" }).click();
  await expect(
    page.getByRole("img", { name: "Mapa interativo: Pomar em imagem" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Aumentar zoom", exact: true })
    .click();
  await expect(page.getByText("125%", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Tela cheia", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Sair da tela cheia", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Tela cheia", exact: true }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
});

test("cria conexões no quadro e sincroniza a visão pública conforme a evidência é revelada", async ({
  page,
  context,
}) => {
  await page.goto("/#/investigacao");
  const canvas = page.getByRole("img", {
    name: "Quadro visual de investigação",
  });
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  if (!box) throw new Error("O quadro não está visível.");
  const scale = Math.min(box.width / 2000, box.height / 1300);
  const x = box.x + (box.width - 2000 * scale) / 2 + 100 * scale;
  const y = box.y + (box.height - 1300 * scale) / 2 + 153 * scale;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 150 * scale, y + 50 * scale, { steps: 10 });
  await page.mouse.up();
  const position = page.getByText(/^\d+, \d+$/);
  await expect(position).toBeVisible();
  const savedPosition = await position.innerText();
  const [savedX, savedY] = savedPosition.split(", ").map(Number);
  expect(Math.abs(savedX - 245)).toBeLessThan(10);
  expect(Math.abs(savedY - 155)).toBeLessThan(10);
  await page.reload();
  await expect(page.getByText(savedPosition, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Novo nó", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Título do nó").fill("Rastro na estrada");
  await dialog
    .getByLabel("Descrição pública do nó")
    .fill("As marcas seguem para o pomar.");
  await dialog.getByLabel("Informações do mestre").fill("O rastro é falso.");
  await dialog.getByLabel("Revelar nó aos jogadores").check();
  await dialog.getByRole("button", { name: "Salvar nó" }).click();
  await page.getByRole("button", { name: "Conectar nós", exact: true }).click();
  await dialog
    .getByLabel("Nó de origem")
    .selectOption({ label: "Rastro na estrada" });
  await dialog
    .getByLabel("Nó de destino")
    .selectOption({ label: "Cartazes de desaparecidos" });
  await dialog.getByLabel("Relação", { exact: true }).fill("Corrobora");
  await dialog.getByLabel("Revelar conexão aos jogadores").check();
  await dialog.getByRole("button", { name: "Salvar conexão" }).click();
  await page
    .getByRole("button", { name: "Cartazes de desaparecidos", exact: true })
    .click();
  await page.getByRole("button", { name: "Revelar nó", exact: true }).click();
  const player = await context.newPage();
  await player.goto("/#/apresentacao");
  await page.getByRole("button", { name: "Exibir quadro" }).click();
  await expect(
    player
      .getByRole("list", { name: "Nós revelados" })
      .getByText("Rastro na estrada", { exact: true }),
  ).toBeVisible();
  await expect(
    player.getByText("Cartazes de desaparecidos", { exact: true }),
  ).toHaveCount(0);
  await expect(
    player.getByText("O rastro é falso.", { exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("link", { name: "Abrir evidência", exact: true })
    .click();
  const evidence = page.getByRole("article").filter({
    has: page.getByRole("heading", {
      name: "Cartazes de desaparecidos",
      exact: true,
    }),
  });
  await evidence.getByRole("button", { name: "Revelar", exact: true }).click();
  await expect(
    player.getByRole("list", { name: "Conexões reveladas" }),
  ).toContainText("Corrobora");
  await expect(
    player.getByText("Cartazes de desaparecidos", { exact: true }),
  ).toBeVisible();
  await evidence.getByRole("button", { name: "Ocultar", exact: true }).click();
  await expect(
    player.getByText("Cartazes de desaparecidos", { exact: true }),
  ).toHaveCount(0);
  await evidence
    .getByRole("link", { name: "Ver no quadro", exact: true })
    .click();
  await expect(
    page.getByText("Vínculo ainda restrito", { exact: false }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByText("Corrobora", { exact: false })).toBeVisible();
});
