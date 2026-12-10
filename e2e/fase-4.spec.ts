import { expect, test } from "@playwright/test";

test("planeja sessão, altera cenas fora de ordem e projeta só o texto de leitura", async ({
  page,
  context,
}) => {
  await page.goto("/#/sessoes");
  await page.getByRole("button", { name: "Nova sessão", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Título da sessão").fill("Noite na estação");
  await dialog.getByLabel("Data da sessão").fill("2026-12-18");
  await dialog.getByLabel("Introdução narrada").fill("A noite parece imóvel.");
  await dialog
    .getByLabel("Objetivos (um por linha)")
    .fill("Investigar a estação");
  await dialog.getByRole("button", { name: "Salvar sessão" }).click();
  await page
    .getByRole("button", { name: "Ativar sessão", exact: true })
    .click();
  await expect(page.getByLabel("Sessão ativa", { exact: true })).toHaveValue(
    /.+/,
  );
  for (const [title, body] of [
    ["Bilheteria", "A bilheteria está fechada."],
    ["Plataforma", "O apito chega de longe."],
  ]) {
    await page.getByRole("button", { name: "Nova cena" }).click();
    await dialog.getByLabel("Título da cena").fill(title);
    await dialog
      .getByLabel("Descrição para o mestre")
      .fill("O vigia esconde a chave.");
    await dialog.getByLabel("Texto para leitura").fill(body);
    await dialog.getByRole("button", { name: "Salvar cena" }).click();
  }
  await page.getByLabel("Estado da cena Plataforma").selectOption("active");
  await expect(page.getByLabel("Estado da cena Bilheteria")).toHaveValue(
    "pending",
  );
  await page.getByLabel("Estado da cena Bilheteria").selectOption("skipped");
  const scene = page.getByRole("article").filter({
    has: page.getByRole("heading", { name: "Plataforma", exact: true }),
  });
  await scene.getByRole("button", { name: "Ler cena" }).click();
  const player = await context.newPage();
  await player.goto("/#/apresentacao");
  await dialog.getByRole("button", { name: "Apresentar texto" }).click();
  await expect(
    player.getByText("O apito chega de longe.", { exact: true }),
  ).toBeVisible();
  await expect(
    player.getByText("O vigia esconde a chave.", { exact: true }),
  ).toHaveCount(0);
  await page.reload();
  await expect(page.getByLabel("Estado da cena Bilheteria")).toHaveValue(
    "skipped",
  );
});

test("cria medidor com estágios e sorteia tabela ponderada com condição e seleção manual", async ({
  page,
}) => {
  await page.goto("/#/medidores");
  const dialog = page.getByRole("dialog");
  await page.getByRole("button", { name: "Novo medidor", exact: true }).click();
  await dialog.getByLabel("Nome do medidor").fill("Tensão");
  await dialog.getByLabel("Mínimo", { exact: true }).fill("-2");
  await dialog.getByLabel("Valor atual", { exact: true }).fill("-1");
  await dialog.getByRole("button", { name: "Adicionar estágio" }).click();
  await dialog.getByLabel("Nome do estágio").fill("Alerta");
  await dialog.getByLabel("Ativar no valor").fill("0");
  await dialog.getByRole("button", { name: "Salvar medidor" }).click();
  await page.getByRole("button", { name: "Aumentar Tensão" }).click();
  const meter = page.getByRole("article").filter({
    has: page.getByRole("heading", { name: "Tensão", exact: true }),
  });
  await expect(meter.getByText("Alerta", { exact: true })).toBeVisible();
  await page
    .getByRole("link", { name: "Eventos de terror", exact: true })
    .click();
  await page.getByRole("button", { name: "Nova tabela", exact: true }).click();
  await dialog.getByLabel("Nome da tabela").fill("Ruídos");
  await dialog.getByLabel("Método de sorteio").selectOption("weight");
  await dialog.getByLabel("Repetição").selectOption("session");
  await dialog.getByRole("button", { name: "Salvar tabela" }).click();
  await page.getByRole("button", { name: "Novo evento", exact: true }).click();
  await dialog.getByLabel("Título do evento").fill("Batidas");
  await dialog
    .getByLabel("Descrição narrativa")
    .fill("Três batidas sob o piso.");
  await dialog.getByText("Condições de ativação", { exact: true }).click();
  await dialog.getByLabel("Medidor exigido").selectOption({ label: "Tensão" });
  await dialog.getByLabel("Valor mínimo do medidor").fill("1");
  await dialog.getByRole("button", { name: "Salvar evento" }).click();
  await expect(
    page.getByRole("button", { name: "Sortear evento" }),
  ).toBeDisabled();
  await page
    .getByLabel("Selecionar evento manualmente")
    .selectOption({ label: "Batidas · Três batidas sob o piso." });
  await page.getByRole("button", { name: "Registrar seleção" }).click();
  const result = page.getByRole("region", { name: "Último resultado" });
  await expect(
    result.getByText("Seleção manual", { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Medidores", exact: true }).click();
  await page.getByRole("button", { name: "Aumentar Tensão" }).click();
  await page
    .getByLabel("Sessão ativa", { exact: true })
    .selectOption("sessao-2");
  await page
    .getByRole("link", { name: "Eventos de terror", exact: true })
    .click();
  await page.getByRole("button", { name: "Ruídos", exact: true }).click();
  await page.getByRole("button", { name: "Sortear evento" }).click();
  await expect(
    result.getByText("Sorteio por peso", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Sortear evento" }),
  ).toBeDisabled();
});

test("adia, cancela e reabre acontecimentos do cronograma", async ({
  page,
}) => {
  await page.goto("/#/cronograma");
  await page.getByRole("button", { name: "Novo acontecimento" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Título", { exact: true }).fill("Visita ao armazém");
  await dialog.getByLabel("Dia", { exact: true }).fill("2");
  await dialog.getByRole("button", { name: "Salvar acontecimento" }).click();
  const card = page.getByRole("article").filter({
    has: page.getByRole("heading", {
      name: "Visita ao armazém",
      exact: true,
    }),
  });
  await card.getByRole("button", { name: "Adiar", exact: true }).click();
  await dialog.getByRole("button", { name: "Confirmar adiamento" }).click();
  await expect(card.getByText(/Dia 3.*Programado/i)).toBeVisible();
  await card.getByRole("button", { name: "Cancelar acontecimento" }).click();
  await expect(card.getByText(/Cancelado/i)).toBeVisible();
  await page.getByLabel("Mostrar acontecimentos").selectOption("next");
  await expect(card).toHaveCount(0);
  await page.getByLabel("Mostrar acontecimentos").selectOption("all");
  await card.getByRole("button", { name: "Reabrir" }).click();
  await expect(card.getByText(/Dia 3.*Programado/i)).toBeVisible();
});

test("salva Markdown, tags, favoritos e vínculos em tela móvel", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/anotacoes");
  await page.getByRole("button", { name: "Nova anotação" }).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Título da anotação")
    .fill("Rascunho da investigação");
  await dialog
    .getByLabel("Anotação", { exact: true })
    .fill("Primeiro registro");
  await dialog.getByRole("button", { name: "Salvar anotação" }).click();
  await page
    .getByLabel("Texto da anotação")
    .fill("## Pistas\n\n- Luzes no armazém");
  await expect(page.getByText("Salvo", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Texto da anotação")).toHaveValue(
    "## Pistas\n\n- Luzes no armazém",
  );
  await page.getByRole("button", { name: "Prévia Markdown" }).click();
  await expect(
    page.getByRole("heading", { name: "Pistas", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Favoritar", exact: true }).click();
  await page.getByRole("button", { name: "Tags e vínculos" }).click();
  await dialog
    .getByLabel("Tags separadas por vírgula")
    .fill("Preparo, Investigações");
  await dialog.getByLabel("Cartazes de desaparecidos", { exact: true }).check();
  await dialog.getByRole("button", { name: "Salvar vínculos" }).click();
  await page.getByLabel("Só favoritas").check();
  await page.getByLabel("Tag", { exact: true }).selectOption("Preparo");
  await expect(
    page.getByRole("button", { name: "Rascunho da investigação", exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/Cartazes de desaparecidos/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
});
