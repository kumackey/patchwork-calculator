import { fireEvent, render, screen, within } from "@testing-library/react";
import App from "./App";

test("renders patchwork calculator", () => {
  render(<App />);
  const heading = screen.getByText(/Patchwork Calculator/i);
  expect(heading).toBeInTheDocument();
});

test("selection buttons expose their state via aria-pressed", () => {
  render(<App />);
  const income = screen.getByRole("group", { name: "Incomes left" });
  const nine = within(income).getByRole("button", { name: "9" });
  const four = within(income).getByRole("button", { name: "4" });
  expect(nine).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(four);
  expect(four).toHaveAttribute("aria-pressed", "true");
  expect(nine).toHaveAttribute("aria-pressed", "false");

  const sort = screen.getByRole("group", { name: "Sort by" });
  const profit = within(sort).getByRole("button", { name: "Profit" });
  fireEvent.click(profit);
  expect(profit).toHaveAttribute("aria-pressed", "true");
});
