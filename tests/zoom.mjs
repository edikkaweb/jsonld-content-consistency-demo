import { chromium } from "playwright";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
const dir = await mkdtemp(path.join(tmpdir(), "jsonld-zoom-"));
const ext = path.join(dir, "extension");
await mkdir(ext);
await writeFile(
  path.join(ext, "manifest.json"),
  JSON.stringify({
    manifest_version: 3,
    name: "Local test zoom",
    version: "1.0",
    permissions: ["tabs"],
    host_permissions: ["http://127.0.0.1/*"],
    background: { service_worker: "background.js" },
  }),
);
await writeFile(
  path.join(ext, "background.js"),
  "chrome.tabs.onUpdated.addListener((id,change,tab)=>{if(change.status==='complete'&&tab.url?.startsWith('http://127.0.0.1:'))chrome.tabs.setZoom(id,2)});",
);
const context = await chromium.launchPersistentContext(
  path.join(dir, "profile"),
  {
    channel: "chromium",
    headless: true,
    viewport: null,
    args: [
      `--disable-extensions-except=${ext}`,
      `--load-extension=${ext}`,
      "--window-size=1440,1050",
    ],
  },
);
try {
  let worker =
    context.serviceWorkers()[0] ||
    (await context.waitForEvent("serviceworker"));
  const page = await context.newPage();
  await page.goto(
    process.env.BASE_URL ||
      "http://127.0.0.1:4185/jsonld-content-consistency-demo/",
  );
  await worker.evaluate(async () => {
    const tabs = await chrome.tabs.query({});
    const t = tabs.find((t) => t.url?.startsWith("http://127.0.0.1:"));
    await chrome.tabs.setZoom(t.id, 2);
  });
  await page.waitForFunction(
    () => devicePixelRatio >= 2 && !!document.querySelector(".comparison-card"),
  );
  const zoom = await worker.evaluate(async () => {
    const tabs = await chrome.tabs.query({});
    const t = tabs.find((t) => t.url?.startsWith("http://127.0.0.1:"));
    return { factor: await chrome.tabs.getZoom(t.id), url: t.url };
  });
  assert.equal(zoom.factor, 2);
  const metrics = await page.evaluate(() => ({
    innerWidth,
    devicePixelRatio,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  assert.ok(metrics.scrollWidth <= metrics.innerWidth);
  const cdp = await context.newCDPSession(page);
  const capture = async (file) => {
    const result = await cdp.send("Page.captureScreenshot", {
      format: "png",
      fromSurface: true,
      captureBeyondViewport: false,
    });
    await writeFile(file, Buffer.from(result.data, "base64"));
  };
  await capture("test-results/chromium-zoom200.png");
  await page.locator("#load-example").click();
  await page.locator("#analyze").click();
  await page.waitForFunction(
    () =>
      document.querySelector("#report-state").textContent === "Analyse à jour",
  );
  await page.locator("#results button").first().click();
  await page.locator("#proof").scrollIntoViewIfNeeded();
  await capture("test-results/chromium-zoom200-proof.png");
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  await writeFile(
    "test-results/zoom.json",
    JSON.stringify(
      {
        browser: context.browser().version(),
        zoom,
        metrics,
        tests: [
          "Native browser zoom via chrome.tabs.setZoom",
          "No page overflow at 200%",
          "Analysis and proof usable at 200%",
        ],
      },
      null,
      2,
    ),
  );
  console.log(JSON.stringify({ zoom, metrics }));
} finally {
  await context.close();
}
