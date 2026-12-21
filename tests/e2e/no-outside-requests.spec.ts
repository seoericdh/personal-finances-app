import { expect, test } from "./fixtures";
import { importFixture, openAccounts } from "./helpers";

const OWN_ADDRESS = "localhost:5173";
const LOCAL_ONLY_PROTOCOLS = ["data:", "blob:", "about:"];

function isOutsideRequest(url: string) {
  const address = new URL(url);
  if (LOCAL_ONLY_PROTOCOLS.includes(address.protocol)) {
    return false;
  }
  return address.host !== OWN_ADDRESS;
}

test.describe("Keep financial data on the device", () => {
  test("using every screen makes no request to any other address", async ({
    page,
  }) => {
    const requested: string[] = [];
    page.on("request", (request) => requested.push(request.url()));
    page.on("websocket", (socket) => requested.push(socket.url()));

    await page.goto("/");
    await importFixture(page, "fifteen-months.csv");
    await page.getByRole("tab", { name: "Overview" }).click();
    await page.getByRole("button", { name: "All time", exact: true }).click();
    await openAccounts(page);
    await page
      .getByRole("listitem")
      .first()
      .getByTestId("account-toggle")
      .click();
    await expect(page.getByTestId("account-chart")).toBeVisible();
    await page.reload();
    await expect(page.getByTestId("net-worth-figure")).toBeVisible();

    expect(requested.length).toBeGreaterThan(5);
    expect(requested.some((url) => url.endsWith(".woff2"))).toBe(true);
    expect(requested.filter(isOutsideRequest)).toEqual([]);
  });
});
