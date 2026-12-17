import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { readFileSync, existsSync } from "node:fs";

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
});
try {
  const p = await browser.newPage({
    baseURL: process.env.SITE_URL || "http://127.0.0.1:4187",
    viewport: { width: 375, height: 812 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    window.interactions = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries())
        if (e.interactionId) window.interactions.push(e.duration);
    }).observe({ type: "event", buffered: true, durationThreshold: 16 });
  });
  await p.goto("/");
  const resources = await p.evaluate(() =>
    Array.from(document.scripts, (s) =>
      s.src ? new URL(s.src).pathname : s.textContent,
    ),
  );
  const bytes = resources.reduce(
    (sum, s) =>
      sum +
      gzipSync(s.startsWith("/_astro/") ? readFileSync("dist" + s) : s).length,
    0,
  );
  console.log("JS inicial (gzip, bytes)", bytes);
  assert.ok(bytes < 10000);
  for (const { url } of JSON.parse(readFileSync("dist/cerca.json", "utf8")))
    assert.ok(existsSync("dist" + url + "index.html"), url);
  await p.keyboard.press("Control+k");
  await p.fill("#finder input", "genealogia");
  await p.waitForSelector("#results a");
  await p.keyboard.press("ArrowDown");
  assert.equal(await p.evaluate(() => document.activeElement.tagName), "A");
  await p.keyboard.press("Escape");
  await p.keyboard.press("?");
  await p.waitForSelector("#help");
  await p.keyboard.press("Escape");
  await p.waitForTimeout(300);
  const slowest = await p.evaluate(() => Math.max(0, ...window.interactions));
  console.log("Interacció més lenta a la portada (ms, llindar 16 ms)", slowest);
  assert.ok(slowest < 100);
  for (const route of [
    "/",
    "/mapa/",
    "/blog/gedlint/",
    "/blog/treballar-amb-mi/",
    "/projectes/bonpreu-cli/",
    "/projectes/ha-incendiscat/",
    "/projectes/quiverai-ai-sdk-provider/",
    "/projectes/surtdecasa-mcp/",
    "/projectes/gedlint/",
    "/404.html",
  ]) {
    await p.goto(route);
    if (process.env.SHOTS)
      await p.screenshot({
        path: "/tmp/" + route.replaceAll("/", "_") + ".png",
      });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Desbordament " + route,
    );
    switch (route) {
      case "/mapa/": {
        const old = await p.inputValue("#center");
        await p.locator("#neighbours button").first().click();
        assert.notEqual(await p.inputValue("#center"), old);
        assert.equal(
          await p.locator("#orbit button").count(),
          await p.locator("#neighbours button").count(),
        );
        break;
      }
      case "/blog/treballar-amb-mi/":
        await p.click(".vv-toggle");
        await p.waitForSelector(".vv-toggle.active");
        await p.keyboard.press("Control+k");
        await p.keyboard.press("Escape");
        assert.ok(await p.isVisible(".vv-content"));
        await p.click("#reader");
        assert.ok(await p.isVisible(".post-content > h2"));
        break;
      case "/blog/gedlint/":
        await p.click("#reader");
        assert.equal(await p.isVisible(".connections"), false);
        await p.keyboard.press("Escape");
        assert.ok(await p.isVisible(".connections"));
        break;
      case "/projectes/bonpreu-cli/":
        await p.click("#shop button");
        assert.match(await p.textContent("#cart"), /iogurt/);
        break;
      case "/projectes/ha-incendiscat/":
        await p.locator("[data-pos]").first().click();
        assert.match(await p.getAttribute(".map img", "style"), /scale\(3\)/);
        break;
      case "/projectes/quiverai-ai-sdk-provider/":
        await p.press("#chunks", "Home");
        assert.match(await p.textContent("#fragment"), /^0/);
        break;
      case "/projectes/surtdecasa-mcp/":
        await p.selectOption("#tool", "cartellera");
        assert.match(await p.textContent("#query"), /cartellera/);
        break;
      case "/projectes/gedlint/":
        await p.route("https://pmontp19.github.io/**", (route) =>
          route.fulfill({ body: "gedlint" }),
        );
        await p.click("#load-tree");
        assert.equal(
          await p.getAttribute("iframe", "src"),
          "https://pmontp19.github.io/gedlint",
        );
        break;
      case "/404.html":
        await p.fill("#terminal input", "cd blog");
        await p.press("#terminal input", "Enter");
        await p.waitForURL("**/blog/");
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
