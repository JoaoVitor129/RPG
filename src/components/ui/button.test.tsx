import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { Button } from "./button";

afterEach(cleanup);
it("executa a ação por teclado em um botão habilitado", async () => {
  const action = vi.fn();
  const user = userEvent.setup();
  render(<Button onClick={action}>Registrar</Button>);
  await user.tab();
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "Registrar" }),
  );
  await user.keyboard("{Enter}");
  expect(action).toHaveBeenCalledOnce();
});
