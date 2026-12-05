import { test, expect, type Page, type FrameLocator } from "@playwright/test";

// The live demo in the hero: public/demo/ is the real Termic frontend with
// mocked IPC (scripts/sync-demo.mjs). These checks keep the embed honest on
// every viewport and catch a demo build that no longer boots.

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) < 760;
/** Inline demo only where the scaled app stays readable (frame >= 880 px,
 *  LiveDemo.astro NARROW); tablets open it full size in a new tab. */
const inline = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1000;

/** Text of the visible terminal. xterm's DOM rows use no-break spaces and
 *  split styled runs into spans, so read the rows rather than getByText. */
const terminalText = (page: Page) => page.locator(".demo-stage iframe").evaluate((f: HTMLIFrameElement) =>
  [...f.contentDocument!.querySelectorAll<HTMLElement>(".xterm-rows")]
    .filter((r) => r.offsetParent !== null)
    .map((r) => (r.textContent ?? "").replace(/\u00a0/g, " "))
    .join("\n"));

async function startDemo(page: Page): Promise<FrameLocator> {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.locator(".demo-play").click();
  await expect(page.locator(".demo")).toHaveAttribute("data-state", "live", { timeout: 20_000 });
  return page.frameLocator(".demo-stage iframe");
}

test("poster loads before any demo code, and the frame keeps 16:10", async ({ page }) => {
  const demoRequests: string[] = [];
  page.on("request", (r) => r.url().includes("/demo/") && demoRequests.push(r.url()));
  await page.goto("/", { waitUntil: "networkidle" });
  const poster = page.locator(".demo-poster");
  await expect(poster).toBeVisible();
  expect(await poster.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  expect(demoRequests).toEqual([]);
  const box = await page.locator(".demo-frame").boundingBox();
  expect(box!.width / box!.height).toBeCloseTo(1.6, 1);
});

test("phone: no play button, an honest note instead", async ({ page }) => {
  test.skip(!isPhone(page), "phone only");
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.locator(".demo-play")).toBeHidden();
  await expect(page.locator(".demo-small")).toBeVisible();
});

test("starts, boots without errors, and fits the frame", async ({ page }) => {
  test.skip(!inline(page), "desktop: inline demo");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const app = await startDemo(page);
  await expect(app.getByText(/^projects$/i).first()).toBeVisible({ timeout: 15_000 });
  await expect(app.getByText("mcp-tool-retries").first()).toBeVisible();
  // iframe scaled to the frame, not overflowing it
  const frame = await page.locator(".demo-frame").boundingBox();
  const iframe = await page.locator(".demo-stage iframe").boundingBox();
  expect(Math.abs(iframe!.width - frame!.width)).toBeLessThan(2);
  expect(Math.abs(iframe!.height - frame!.height)).toBeLessThan(2);
  const unmocked = await page.locator(".demo-stage iframe").evaluate((f: HTMLIFrameElement) =>
    [...((f.contentWindow as unknown as { __demoUnmocked: Map<string, number> }).__demoUnmocked ?? new Map()).keys()]);
  expect(unmocked).toEqual([]);
  expect(errors).toEqual([]);
});

test("the sidebar shows agents working, waiting and done", async ({ page }) => {
  test.skip(!inline(page), "desktop: inline demo");
  await startDemo(page);
  const states = () => page.locator(".demo-stage iframe").evaluate((f: HTMLIFrameElement) => {
    const app = (f.contentWindow as unknown as { __demoApp?: { getState(): { tabs: Record<string, { workState?: string; unread?: { reason: string } }[]> } } }).__demoApp;
    return app ? Object.values(app.getState().tabs).flat().map((t) => t.unread?.reason ?? t.workState ?? "idle") : [];
  });
  await expect.poll(states, { timeout: 15_000 }).toEqual(expect.arrayContaining(["working", "attention", "done"]));
});

test("answering the waiting agent with y finishes its turn", async ({ page }) => {
  test.skip(!inline(page), "desktop: inline demo");
  const app = await startDemo(page);
  await app.getByText("hnsw-incremental-rebuild").first().click();
  await expect.poll(() => terminalText(page), { timeout: 15_000 }).toMatch(/Allow Bash\(cargo bench/);
  await app.locator(".xterm:visible").first().click();
  await page.keyboard.press("y");
  await expect.poll(() => terminalText(page), { timeout: 10_000 }).toMatch(/cosine 1536d/);
});

test("theme picker stays open and switches the theme", async ({ page }) => {
  test.skip(!inline(page), "desktop: inline demo");
  const app = await startDemo(page);
  // The demo opens each showcase task once at boot (src/demo/scenario.ts in
  // the Termic repo); a task switch closes the palette, so let that finish.
  await page.waitForTimeout(2500);
  await app.getByRole("button", { name: /Change theme/ }).click();
  await page.waitForTimeout(600);
  await expect(app.getByRole("dialog")).toBeVisible();
  const bg = () => page.locator(".demo-stage iframe").evaluate((f: HTMLIFrameElement) => getComputedStyle(f.contentDocument!.body).backgroundColor);
  const before = await bg();
  await app.getByRole("dialog").getByText("Light", { exact: true }).first().click();
  await expect.poll(bg).not.toBe(before);
});

test("restart reloads a fresh demo", async ({ page }) => {
  test.skip(!inline(page), "desktop: inline demo");
  await startDemo(page);
  await page.locator(".demo-reset").click();
  await expect(page.locator(".demo")).toHaveAttribute("data-state", "live", { timeout: 20_000 });
  await expect(page.locator(".demo-stage iframe")).toHaveCount(1);
});

test("tablet: the button opens the demo full size in a new tab", async ({ page, context }) => {
  test.skip(isPhone(page) || inline(page), "tablet only");
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.locator(".demo-play small")).toHaveText(/new tab/);
  const [popup] = await Promise.all([context.waitForEvent("page"), page.locator(".demo-play").click()]);
  await popup.waitForLoadState();
  expect(popup.url()).toContain("/demo/index.html");
  await expect(popup.getByText("mcp-tool-retries").first()).toBeVisible({ timeout: 15_000 });
  await expect(page.locator(".demo")).toHaveAttribute("data-state", "poster");
});

test("keyboard: starting the demo does not pull focus into it, the skip link leaves it", async ({ page }) => {
  test.skip(!inline(page), "desktop: inline demo");
  await page.goto("/", { waitUntil: "networkidle" });
  await page.locator(".demo-play").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".demo")).toHaveAttribute("data-state", "live", { timeout: 20_000 });
  await page.waitForTimeout(300);
  await page.waitForTimeout(2500); // boot scenario opens every task
  expect(await page.evaluate(() => document.activeElement?.className)).toBe("demo-reset");
  await page.locator(".demo-skip").focus();
  await expect(page.locator(".demo-skip")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.locator(".demo-reset")).toBeFocused();
});

test("no horizontal scroll on the home page", async ({ page }) => {
  for (const width of [360, 390, 834, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `width ${width}`).toBeLessThanOrEqual(width);
  }
});
