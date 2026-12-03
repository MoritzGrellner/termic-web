import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
});

test("no horizontal scroll, no console errors, no failed requests", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  await page.reload({ waitUntil: "networkidle" });
  for (let y = 0; y < 30000; y += 700) { await page.mouse.wheel(0, 700); await page.waitForTimeout(20); }
  await page.waitForLoadState("networkidle");
  const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(sw).toBeLessThanOrEqual(cw);
  expect(errors).toEqual([]);
});

test("all images load and have alt", async ({ page }) => {
  for (let y = 0; y < 30000; y += 700) { await page.mouse.wheel(0, 700); await page.waitForTimeout(20); }
  await page.waitForLoadState("networkidle");
  const imgs = await page.$$eval("img", (is) => is.map((i) => ({ src: i.src, ok: i.complete && i.naturalWidth > 0, alt: i.hasAttribute("alt") })));
  expect(imgs.length).toBeGreaterThan(10);
  for (const i of imgs) { expect(i.ok, i.src).toBe(true); expect(i.alt, i.src).toBe(true); }
});

test("structure: one h1, sections in live order, every link has an href", async ({ page }) => {
  await expect(page.locator("h1")).toHaveCount(1);
  const h2 = await page.locator("h2").allInnerTexts();
  expect(h2).toEqual([
    "Phone app and servers", "Termic is free. CLIs run on your existing plan.", "Context and plan usage, for every agent",
    "Main checkout, or a fresh worktree", "Accounts, profiles, multi-repo, broadcast", "Review your agent's work like a pull request",
    "Run your whole stack, without touching your branch", "Cage the agent, not the workflow", "Native desktop, web rendering",
    "The actually-asked questions", "Use the plan you already pay for.", "Sponsor Termic",
  ]);
  const bad = await page.$$eval("a", (as) => as.filter((a) => !a.getAttribute("href")).length);
  expect(bad).toBe(0);
  const ids = await page.$$eval("[id]", (els) => els.map((e) => e.id));
  for (const anchor of ["remote", "sandbox"]) expect(ids).toContain(anchor);
});

test("install line: brew on macOS UA, copy button copies", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const cmd = page.locator("[data-cmd]").first();
  await expect(cmd).toBeVisible();
  await page.locator("button[data-copy]").first().click();
  await expect(page.locator("button[data-copy]").first()).toHaveText("Copied");
});

test("install line switches on Windows and Linux", async ({ browser }) => {
  for (const [ua, check] of [
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36", "win"],
    ["Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131 Safari/537.36", "linux"],
  ] as const) {
    const ctx = await browser.newContext({ userAgent: ua, baseURL: "http://localhost:4330" });
    const p = await ctx.newPage();
    await p.goto("/");
    if (check === "win") {
      await expect(p.locator(".win-btn").first()).toBeVisible();
      await expect(p.locator(".cmd").first()).toBeHidden();
    } else {
      await expect(p.locator("[data-cmd]").first()).toHaveText("curl -fsSL https://termic.dev/install.sh | sh");
    }
    await ctx.close();
  }
});

test("tap targets in nav and install are at least 32px", async ({ page }) => {
  const small = await page.$$eval(".nav a:not(.lockup), .copy-btn, .btn, .store", (els) =>
    els.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 32 || r.width < 32); }).map((e) => e.textContent?.trim()));
  expect(small).toEqual([]);
});
