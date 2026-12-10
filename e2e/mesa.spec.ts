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
