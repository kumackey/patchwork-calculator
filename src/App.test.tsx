import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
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

test("simulator: a human can buy or advance, and the CPU replies", async () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Simulator" }));
  expect(
    screen.getByRole("heading", { name: /Player 1's turn/ }),
  ).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /^Advance/ }));
  expect(
    screen.getByRole("heading", { name: /Player 2's turn/ }),
  ).toBeVisible();
  // CPU は輪の並び次第で続けて 2 手指すこともあるので、手番ではなく記録で確かめる
  const log = await screen.findByRole("list", { name: "Log" });
  await waitFor(() =>
    expect(within(log).getAllByRole("listitem")).toHaveLength(2),
  );
  expect(within(log).getAllByRole("listitem")[0]).toHaveTextContent(
    /^Player 2 /,
  );
});

test("simulator: upcoming patches show their costs", () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Simulator" }));
  const upcoming = screen.getByRole("list", { name: "Upcoming patches" });
  const [first] = within(upcoming).getAllByRole("listitem");
  assert.isDefined(first);
  const [cost, time] = (first.getAttribute("title") ?? "").split(/[-(]/);
  expect(first).toHaveTextContent(`Button cost ${cost}`);
  expect(first).toHaveTextContent(`Time cost ${time}`);
});

test("simulator: CPU vs CPU can be played to the end", async () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Simulator" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Player 1" }), {
    target: { value: "profit" },
  });
  fireEvent.change(screen.getByRole("combobox", { name: "Player 2" }), {
    target: { value: "easy" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Finish game" }));
  expect(screen.getByRole("region", { name: "Result" })).toHaveTextContent(
    /wins!/,
  );
  const run = screen.getByRole("button", { name: "Run 1000 games" });
  fireEvent.click(run);
  await waitFor(() => expect(run).toBeEnabled(), { timeout: 10_000 });
  expect(screen.getByRole("table", { name: "Match result" })).toBeVisible();
});

test("simulator: a match with the hard CPU plays fewer games", () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Simulator" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Player 1" }), {
    target: { value: "hard" },
  });
  expect(
    screen.getByRole("button", { name: "Run 100 games" }),
  ).toBeInTheDocument();
});
