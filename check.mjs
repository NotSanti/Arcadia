import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--allow-loopback-in-peer-connection",
    "--disable-features=WebRtcHideLocalIpsWithMdns",
  ],
});
const pages = [];
const context = await b.newContext();
if (process.env.SIMULATE_PEERS)
  await context.route("**/deps/peerjs.js*", (route) =>
    route.fulfill({ path: "test-peer.mjs", contentType: "text/javascript" }),
  );
const url = process.env.APP_URL || "http://localhost:5173";
try {
  async function join(index, link) {
    const p = await context.newPage();
    await p.setViewportSize({ width: [390, 320, 768][index], height: 844 });
    pages.push(p);
    p.on("pageerror", (e) => console.log("error", e.message));
    p.setDefaultTimeout(21000);
    await p.goto(link);
    if (!index) await p.click("#host");
    await p.fill("[name=player]", ["Alex", "Bea", "Kit"][index]);
    await p.click("form button");
    await p.waitForSelector("#code");
    console.log("connected", index);
    return p;
  }
  const host = await join(0, url);
  await host.click("#edit");
  await host.click("[data-pick=None]");
  await host.check("[value=Gaming]");
  await host.selectOption("[name=speed]", "0.6");
  await host.click("#settings .primary");
  await join(1, host.url());
  await join(2, host.url());
  await host.waitForSelector(".people li:nth-child(3)");
  await pages[1].reload();
  await pages[1].waitForSelector("#code");
  await host.waitForSelector("#begin:enabled");
  assert.equal(await host.locator(".people li").count(), 3);
  await host.screenshot({ path: "/tmp/lobby.png", fullPage: true });
  await host.click("#begin");
  const givers = new Set();
  for (let i = 0; i < 3; i++) {
    await Promise.all(
      pages.map((p) =>
        p.waitForSelector("#clue input,.headline", { state: "attached" }),
      ),
    );
    await host.waitForFunction(
      () => JSON.parse(sessionStorage.trail).state.phase === "clue",
    );
    await Promise.all(
      pages.map((p) =>
        p.waitForFunction(
          () => JSON.parse(sessionStorage.trail).state.phase === "clue",
        ),
      ),
    );
    const giver =
      pages[
        (
          await Promise.all(pages.map((p) => p.locator("#clue input").count()))
        ).indexOf(1)
      ];
    givers.add(giver);
    const others = pages.filter((p) => p !== giver);
    await giver.fill("#clue input", "A treasure map");
    await giver.click("#clue button");
    await others[0].waitForSelector("#slider");
    await others[0].screenshot({ path: "/tmp/guess.png", fullPage: true });
    await Promise.all(
      others.map(async (p) => {
        assert.equal(await p.locator(".target").count(), 0);
        assert.equal(
          await p.evaluate(() => JSON.parse(sessionStorage.trail).secret.value),
          undefined,
        );
        await p.press("#slider", "ArrowRight");
        await p.click("#lock");
      }),
    );
    await host.waitForSelector(".target");
    await host.screenshot({ path: "/tmp/result.png", fullPage: true });
    await host.click("#next");
    console.log("round", i + 1);
  }
  assert.equal(givers.size, 3);
  await Promise.all(pages.map((p) => p.waitForSelector("details")));
  await host.screenshot({ path: "/tmp/final.png", fullPage: true });
  await host.click("#back");
  await host.waitForSelector("#edit");
  await host.click("#leave");
  await host.click("#confirm");
  await Promise.any(pages.slice(1).map((p) => p.waitForSelector("#edit")));
  await Promise.all(pages.slice(1).map((p) => p.waitForSelector("#code")));
  console.log("complete with refresh and host handoff");
} catch (e) {
  for (const p of pages)
    console.error((await p.locator("body").innerText()).slice(0, 300));
  throw e;
} finally {
  await b.close();
}
