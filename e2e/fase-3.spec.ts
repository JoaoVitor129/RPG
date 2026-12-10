import { expect, test, type Page } from "@playwright/test";
import { resolve } from "node:path";

async function addActor(page: Page, label: string) {
  await page
    .getByRole("button", { name: "Adicionar participante", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByLabel("Ficha de origem")
    .selectOption({ label });
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Adicionar", exact: true })
    .click();
}
async function initiative(page: Page, label: string, number: string) {
  await page
    .getByRole("button", { name: "Editar iniciativa de " + label, exact: true })
    .click();
  await page.getByRole("dialog").getByLabel("Valor de iniciativa").fill(number);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Salvar iniciativa" })
    .click();
}
async function damage(page: Page, value: string) {
  await page.getByRole("button", { name: "Aplicar dano", exact: true }).click();
  await page.getByRole("dialog").getByLabel("Quantidade").fill(value);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Aplicar", exact: true })
    .click();
}

test("conduz um combate com iniciativa, regeneração, Enigma, retorno de turno e histórico", async ({
  page,
  context,
}) => {
  await page.goto("/#/painel");
  await page
    .getByRole("link", { name: "Iniciar combate", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByLabel("Nome do combate")
    .fill("Confronto no pomar");
  await page
    .getByRole("dialog")
    .getByLabel("Adicionar todos os agentes da campanha")
    .uncheck();
  await page
    .getByRole("button", { name: "Criar combate", exact: true })
    .click();
  await addActor(page, "Criatura · Ceifador da Colheita");
  await addActor(page, "Agente · Agente 1");
  await initiative(page, "Agente 1", "10");
  await initiative(page, "Ceifador da Colheita", "20");
  await page
    .getByRole("button", { name: "Iniciar turnos", exact: true })
    .click();
  await expect(
    page.getByText("Turno de Ceifador da Colheita", { exact: true }),
  ).toBeVisible();
  const players = await context.newPage();
  await players.goto("/#/apresentacao");
  await page.getByRole("button", { name: "Exibir iniciativa" }).click();
  await expect(
    players.getByRole("heading", { name: "Confronto no pomar" }),
  ).toBeVisible();
  await damage(page, "40");
  await expect(page.getByText("110/150", { exact: true })).toBeVisible();
  await expect(players.getByText("110/150", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Avançar turno" }).click();
  await expect(players.locator('[aria-current="step"]')).toContainText(
    "Agente 1",
  );
  await page.getByRole("button", { name: "Avançar turno" }).click();
  await expect(page.getByText("125/150", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Resolver Enigma", exact: true })
    .click();
  await damage(page, "20");
  await page.getByRole("button", { name: "Avançar turno" }).click();
  await page.getByRole("button", { name: "Avançar turno" }).click();
  await expect(page.getByText("105/150", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("105/150", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Voltar turno", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Voltar turno", exact: true })
    .click();
  await expect(
    page.getByText("Turno de Agente 1", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Encerrar combate", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Encerrar combate", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Combates encerrados" }),
  ).toBeVisible();
  await expect(
    players.getByRole("heading", { name: "Confronto no pomar" }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Bestiário", exact: true }).click();
  const bestiary = page.getByRole("article").filter({
    has: page.getByRole("heading", { name: "Ceifador da Colheita" }),
  });
  await expect(bestiary.getByText("150", { exact: true })).toBeVisible();
  await expect(
    bestiary.getByText("Regeneração Profana", { exact: true }),
  ).toBeVisible();
});

test("edita e filtra evidência e expõe anexos autorizados sem segredos", async ({
  page,
  context,
}) => {
  await page.goto("/#/evidencias");
  await page
    .getByRole("button", { name: "Nova evidência", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Título", { exact: true }).fill("Carta encontrada");
  await dialog
    .getByLabel("Descrição pública")
    .fill("Um recado para os agentes.");
  await dialog
    .getByLabel("Informações secretas")
    .fill("A chave está com a testemunha.");
  await dialog
    .getByLabel("Imagem", { exact: true })
    .setInputFiles(resolve("src/assets/locations/harvest.webp"));
  await dialog.getByLabel("Documento ou gravação").setInputFiles({
    name: "recado.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Recado público"),
  });
  await dialog.getByLabel("Incluir imagem e documento ao apresentar").check();
  await dialog.getByRole("button", { name: "Salvar evidência" }).click();
  await page
    .getByRole("searchbox", { name: "Buscar evidências" })
    .fill("Carta encontrada");
  const card = page.getByRole("article").filter({
    has: page.getByRole("heading", { name: "Carta encontrada", exact: true }),
  });
  await expect(
    card.getByRole("button", { name: "Exibir", exact: true }),
  ).toBeDisabled();
  await card.getByRole("button", { name: "Descobrir", exact: true }).click();
  await page.getByLabel("Estado", { exact: true }).selectOption("found");
  await expect(card).toBeVisible();
  await page.getByLabel("Estado", { exact: true }).selectOption("");
  await card.getByRole("button", { name: "Revelar", exact: true }).click();
  const player = await context.newPage();
  await player.goto("/#/apresentacao");
  await card.getByRole("button", { name: "Exibir", exact: true }).click();
  await expect(
    player.getByRole("img", { name: "Imagem de Carta encontrada" }),
  ).toBeVisible();
  await expect(player.getByRole("link", { name: "recado.txt" })).toBeVisible();
  await expect(player.getByText("A chave está com a testemunha.")).toHaveCount(
    0,
  );
  await card.getByRole("button", { name: "Ocultar", exact: true }).click();
  await expect(
    player.getByRole("heading", { name: "Carta encontrada" }),
  ).toHaveCount(0);
});

test("confirma o reset da campanha preservando o conteúdo", async ({
  page,
}) => {
  await page.goto("/#/painel");
  await page.getByRole("button", { name: "Avançar dia", exact: true }).click();
  await page
    .getByRole("button", { name: "Aumentar Suspeita dos moradores" })
    .click();
  await expect(page.getByText("Curiosidade", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Registrar anotação", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Anotação", exact: true })
    .fill("Plano antes da mesa");
  await page.getByRole("button", { name: "Salvar anotação" }).click();
  await page.getByRole("link", { name: "Campanhas", exact: true }).click();
  const reset = page.getByRole("button", {
    name: "Resetar campanha A Última Colheita",
  });
  await reset.click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Cancelar", exact: true })
    .click();
  await reset.click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Confirmar reset", exact: true })
    .click();
  await page.getByRole("link", { name: "Dashboard", exact: true }).click();
  await expect(page.getByText("Hospitalidade", { exact: true })).toBeVisible();
  await expect(page.getByText("Dia 1", { exact: false })).not.toHaveCount(0);
  await expect(
    page.getByText("Plano antes da mesa", { exact: true }),
  ).toBeVisible();
});
