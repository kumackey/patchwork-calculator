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

test("placing and restoring a patch keeps the sort order", () => {
  render(<App />);
  const placeButtons = screen.getAllByRole("button", {
    name: /^Mark .* as placed$/,
  });
  const [firstButton] = placeButtons;
  assert.isDefined(firstButton);
  const first = firstButton.getAttribute("aria-label");
  fireEvent.click(firstButton);
  expect(screen.getByRole("status")).toHaveTextContent(/placed\.$/);

  const name = first?.replace(/^Mark (.*) as placed$/, "$1");
  fireEvent.click(screen.getByRole("button", { name: `Restore ${name}` }));
  expect(
    screen.getAllByRole("button", { name: /^Mark .* as placed$/ })[0],
  ).toHaveAttribute("aria-label", first);
});
