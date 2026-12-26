import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const p = await b.newPage();
p.setDefaultTimeout(4000);
p.on("pageerror", console.error);
await p.goto(process.env.APP_URL || "http://localhost:4173");
await p.waitForSelector(".game");
for (const width of [1280, 768, 390, 320]) {
  await p.setViewportSize({ width, height: 844 });
  await p.screenshot({ path: "/tmp/arc" + width + ".png", fullPage: true });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth === innerWidth),
  );
}
for (const s of ["#profile", "#close", "#search"]) await p.click(s);
await p.fill("[type=search]", "prism");
assert.equal(await p.locator(".game").count(), 1);
for (const s of ["#search", "[data-heart]", "#tabs button:last-child"])
  await p.click(s);
assert.equal(await p.locator(".game").count(), 1);
for (const s of [
  ".game",
  "#enter",
  "dialog #close",
  "#host",
  "#close",
  ".game",
  "#close",
  "#join",
])
  await p.click(s);
await p.waitForTimeout(450);
await p.screenshot({ path: "/tmp/join.png" });
await b.close();
