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
const count = process.env.PLAYERS === "2" ? 2 : 3;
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
    await p.addInitScript(() => {
      window.pulses = [];
      window.clickCount = 0;
      Object.defineProperty(navigator, "vibrate", {
        value: (ms) => window.pulses.push(ms),
      });
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...args) {
        window.clickCount++;
        return start.apply(this, args);
      };
    });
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
  if (count === 3) await join(2, host.url());
  await host.waitForSelector(`.people li:nth-child(${count})`);
  await pages[1].reload();
  await pages[1].waitForSelector("#code");
  await host.waitForSelector("#begin:enabled");
  assert.equal(await host.locator(".people li").count(), count);
  await host.screenshot({ path: "/tmp/lobby.png", fullPage: true });
  await host.click("#begin");

  await Promise.all(
    pages.map(async (p, index) => {
      await p.waitForSelector("#clue input");
      assert.equal(await p.locator(".instrument").count(), 1);
      assert.equal(await p.locator('[aria-label="Clue 2"]').count(), 0);
      const deadline = await p.getAttribute("#clock", "data-until");
      const genre = await p.innerText(".task h2");
      await p.click("#refresh");
      await p.waitForSelector("#refresh:disabled");
      assert.notEqual(await p.innerText(".task h2"), genre);
      assert.equal(await p.getAttribute("#clock", "data-until"), deadline);
      await p.fill('[aria-label="Clue 1"]', "A treasure map " + index);
    }),
  );
  await host.screenshot({ path: "/tmp/first.png", fullPage: true });
  await pages[1].reload();
  await pages[1].waitForSelector("#clue input");
  assert.equal(await pages[1].inputValue("#clue input"), "A treasure map 1");
  assert(await pages[1].isDisabled("#refresh"));
  for (const [i, p] of pages.entries()) {
    await p.click("#clue .primary");
    await p.waitForSelector('[aria-label="Clue 2"]');
    assert(await p.isEnabled("#refresh"));
    assert.equal(await p.inputValue("#clue input"), "");
    if (!i)
      assert.equal(
        await pages[1].inputValue("#clue input"),
        "A treasure map 1",
      );
    if (i === 1)
      await p.screenshot({ path: "/tmp/second.png", fullPage: true });
    await p.click("#refresh");
    await p.waitForSelector("#refresh:disabled");
    await p.fill("#clue input", "A blue potion " + i);
    await p.click("#clue .primary");
  }
  const givers = new Set();
  for (let i = 0; i < count * 2; i++) {
    await Promise.all(
      pages.map((p) =>
        p.waitForFunction((n) => {
          const s = JSON.parse(sessionStorage.trailV3).state;
          return s.phase === "guess" && s.history.length === n;
        }, i),
      ),
    );
    const giver =
      pages[
        (
          await Promise.all(pages.map((p) => p.locator("#slider").count()))
        ).indexOf(0)
      ];
    givers.add(giver);
    const others = pages.filter((p) => p !== giver);

    await others[0].waitForSelector("#slider");
    if (!i)
      await others[0].screenshot({ path: "/tmp/guess.png", fullPage: true });
    await Promise.all(
      others.map(async (p) => {
        assert.equal(await p.locator(".target").count(), 0);
        assert.equal(
          await p.evaluate(
            () => JSON.parse(sessionStorage.trailV3).secret.value,
          ),
          undefined,
        );
        const box = await p.locator("#slider").boundingBox();
        await p.mouse.click(box.x + box.width * 0.75, box.y + box.width * 0.25);
        assert.equal(await p.getAttribute("#slider", "aria-valuenow"), "75");
        await p.press("#slider", "ArrowRight");
        assert.equal(await p.getAttribute("#slider", "aria-valuenow"), "76");
        if (i === 0 && p === others[0]) {
          const [pulses, clicks] = await p.evaluate(() => [
            window.pulses.length,
            window.clickCount,
          ]);
          assert(pulses > 0 && clicks > 0);
          await p.click("#clicks");
          await p.click("#pulses");
          await p.press("#slider", "ArrowLeft");
          assert.deepEqual(
            await p.evaluate(() => [window.pulses.length, window.clickCount]),
            [pulses, clicks],
          );
        }
        await p.click("#lock");
      }),
    );
    await host.waitForSelector(".pinmark");
    if (!i) {
      await host.waitForFunction(() =>
        [...document.querySelectorAll(".pinmark,.target")].every(
          (el) => getComputedStyle(el).opacity === "1",
        ),
      );
      await host.screenshot({
        animations: "disabled",
        path: "/tmp/result.png",
        fullPage: true,
      });
    }
    await host.click("#next");
    console.log("round", i + 1);
  }
  assert.equal(givers.size, count);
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
