import { expect, test } from "@playwright/test";

test("edita a ficha, aplica dano e salva um teste de perícia secreto por sessão", async ({
  page,
}) => {
  await page.goto("/#/agentes");
  const agent = page.getByRole("article").filter({
    has: page.getByRole("heading", { name: "Agente 1", exact: true }),
  });
  await agent
    .getByRole("button", { name: "Editar Agente 1", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("textbox", { name: "Nome", exact: true })
    .fill("Agente Rocha");
  await dialog.getByLabel("Agilidade", { exact: true }).fill("0");
  await dialog.getByLabel("PV atual", { exact: true }).fill("18");
  await dialog.getByLabel("PV máximo", { exact: true }).fill("20");
  await dialog.getByRole("button", { name: "Adicionar perícia" }).click();
  await dialog.getByLabel("Nome da perícia").fill("Furtividade");
  await dialog.getByLabel("Bônus da perícia").fill("5");
  await dialog.getByRole("button", { name: "Salvar agente" }).click();
  const rocha = page.getByRole("article").filter({
    has: page.getByRole("heading", { name: "Agente Rocha", exact: true }),
  });
  await rocha
    .getByRole("button", { name: "Aplicar dano", exact: true })
    .click();
  await dialog.getByLabel("Quantidade").fill("3");
  await dialog.getByRole("button", { name: "Aplicar", exact: true }).click();
  await expect(rocha.getByText("15/20", { exact: true })).toBeVisible();
  await rocha
    .getByText("Ficha, perícias e inventário", { exact: true })
    .click();
  await rocha.getByRole("button", { name: "Rolar Furtividade (+5)" }).click();
  await expect(
    dialog.getByText("Agente Rocha · 2d20+5 · Menor dado"),
  ).toBeVisible();
  await dialog.getByLabel("DT", { exact: true }).fill("10");
  await dialog.getByLabel("Rolagem secreta do mestre").check();
  await dialog.getByRole("button", { name: "Rolar", exact: true }).click();
  await expect(dialog.getByText(/DT 10 · (Sucesso|Falha)/)).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Dados", exact: true }).click();
  await page
    .getByLabel("Filtrar visibilidade das rolagens")
    .selectOption("secret");
  await page.getByText("Furtividade", { exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Exibir rolagem" }),
  ).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Furtividade", { exact: true })).toBeVisible();
});

test("vincula e filtra NPCs e transfere itens para um agente", async ({
  page,
}) => {
  await page.goto("/#/npcs");
  await page.getByRole("button", { name: "Novo NPC", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Nome", { exact: true }).fill("Mila");
  await dialog
    .getByLabel("Localização", { exact: true })
    .selectOption({ label: "Praça central" });
  await dialog.getByLabel("Status", { exact: true }).selectOption("Aliado");
  await dialog.getByLabel("Cartazes de desaparecidos", { exact: true }).check();
  await dialog.getByRole("button", { name: "Salvar NPC" }).click();
  await page
    .getByLabel("Filtrar por localização")
    .selectOption({ label: "Praça central" });
  await page.getByLabel("Filtrar por status").selectOption("Aliado");
  await page.getByLabel("Participação na investigação").selectOption("linked");
  await expect(page.getByRole("heading", { name: "Mila" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Dona Marta" })).toHaveCount(
    0,
  );
  await page.getByRole("link", { name: "Inventário", exact: true }).click();
  await page.getByRole("button", { name: "Novo item" }).click();
  await dialog.getByLabel("Nome", { exact: true }).fill("Lanterna");
  await dialog
    .getByLabel("Portador", { exact: true })
    .selectOption({ label: "Agente 1" });
  await dialog.getByLabel("Quantidade", { exact: true }).fill("2");
  await dialog.getByRole("button", { name: "Salvar item" }).click();
  await page
    .getByRole("button", { name: "Diminuir quantidade de Lanterna" })
    .click();
  await expect(page.getByText("Quantidade: 1", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Agentes", exact: true }).click();
  const agent = page.getByRole("article").filter({
    has: page.getByRole("heading", { name: "Agente 1", exact: true }),
  });
  await agent
    .getByText("Ficha, perícias e inventário", { exact: true })
    .click();
  await expect(agent.getByText("1× Lanterna", { exact: true })).toBeVisible();
});

test("resolve e desfaz o Enigma sem mudar PV em tela móvel", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/bestiario");
  const boss = page.getByRole("article").filter({
    has: page.getByRole("heading", { name: "Ceifador da Colheita" }),
  });
  await expect(
    boss.getByText("Regeneração Profana", { exact: true }),
  ).toBeVisible();
  await boss.getByRole("button", { name: "Resolver Enigma" }).click();
  await expect(boss.getByText("Resolvido", { exact: true })).toBeVisible();
  await expect(
    boss.getByText("Regeneração Profana", { exact: true }),
  ).toHaveCount(0);
  await expect(boss.getByText("150", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.reload();
  await boss.getByRole("button", { name: "Desfazer resolução" }).click();
  await expect(
    boss.getByText("Regeneração Profana", { exact: true }),
  ).toBeVisible();
});

test("sincroniza uma rolagem pública com a janela de apresentação", async ({
  page,
  context,
}) => {
  await page.goto("/#/dados");
  await page.getByLabel("Expressão", { exact: true }).fill("1d4+5");
  await page.getByRole("button", { name: "Rolar", exact: true }).click();
  await page.getByText("1d4+5", { exact: true }).click();
  const player = await context.newPage();
  await player.goto("/#/apresentacao");
  await page.getByRole("button", { name: "Exibir rolagem" }).click();
  await expect(
    player.getByRole("heading", { name: "1d4+5", exact: true }),
  ).toBeVisible();
});
