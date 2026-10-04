import { chromium, firefox } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import { readFile, writeFile, mkdir, mkdtemp } from "node:fs/promises";
import { existsSync } from "node:fs";
import { spawn, spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  demoProfile,
  scenario,
  documentGenerator,
  initial,
  analyzePage,
} from "../build/test-api.mjs";
const root = process.cwd(),
  url =
    process.env.BASE_URL ||
    "http://127.0.0.1:4186/jsonld-content-consistency-demo/";
const evidence = "test-results";
await mkdir(evidence, { recursive: true });
let server;
if (!process.env.BASE_URL) {
  server = spawn(process.execPath, ["scripts/serve.mjs"], {
    env: { ...process.env, PORT: "4186" },
    stdio: ["ignore", "pipe", "inherit"],
  });
  await new Promise((resolve, reject) => {
    server.stdout.once("data", resolve);
    server.once("error", reject);
    server.once("exit", (code) => reject(new Error("Server exited " + code)));
  });
}
const observations = [];
const fixture = (name, html) => ({
  name,
  mimeType: "text/html",
  buffer: Buffer.from(html),
});
async function untilDone(page) {
  await page.waitForFunction(
    () =>
      document.querySelector("#report-state")?.textContent === "Analyse à jour",
    {},
    { timeout: 30000 },
  );
}
async function download(page, id) {
  const [d] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("#" + id).click(),
  ]);
  return readFile(await d.path(), "utf8");
}
async function run(type, name) {
  const opts = { headless: true };
  if (
    name === "chromium" &&
    existsSync("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
  )
    opts.executablePath =
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  const browser = await type.launch(opts);
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1050 },
    acceptDownloads: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const cases = [];
  try {
    await page.goto(url);
    await page.locator(".comparison-card").first().waitFor();
    assert.equal(await page.locator("#scenario").inputValue(), "S1");
    assert.equal(await page.locator(".verdict.good").count(), 1);
    await page.screenshot({
      path: `${evidence}/${name}-desktop.png`,
      fullPage: true,
    });
    cases.push("S1 : architecture A en écart, B concordante");
    await page.locator("#apply-scenario").click();
    await page.waitForFunction(
      () =>
        document.querySelector("#comparison").getAttribute("aria-busy") ===
        "false",
    );
    assert.equal(await page.locator("#scenario").inputValue(), "S0");
    await page.locator("#apply-scenario").press("Enter");
    await page.waitForFunction(
      () =>
        document.querySelector("#comparison").getAttribute("aria-busy") ===
        "false",
    );
    assert.equal(await page.locator("#scenario").inputValue(), "S1");
    cases.push("Action éditoriale : retour avant puis correction au clavier");
    for (const id of ["S0", "S3", "S4", "S5", "S6", "S7"]) {
      await page.locator("#scenario").selectOption(id);
      await page.waitForFunction(
        () =>
          document.querySelector("#comparison")?.getAttribute("aria-busy") ===
          "false",
      );
      assert.equal(
        await page.locator(".verdict.good").count(),
        ["S0", "S6"].includes(id) ? 2 : id === "S7" ? 0 : 1,
      );
    }
    assert.ok(
      (await page.locator("#scenario-lesson").innerText()).includes("cache"),
    );
    cases.push("Scénarios, journal éditorial et cache");
    await page
      .locator("#files")
      .setInputFiles(fixture("temoin.html", scenario("S1").inputs[0].html));
    await page.locator("#profile-id").fill("mon-gabarit");
    await page.locator("#preview").click();
    await page.locator("#preview-result").waitFor({ state: "visible" });
    assert.equal(await page.locator(".preview-item").count(), 5);
    const profileDownload = await download(page, "download-profile");
    const parsed = JSON.parse(profileDownload);
    assert.equal(parsed.id, "mon-gabarit");
    cases.push("Import témoin, assistant de profil et prévisualisation");
    await page.locator("#analyze").click();
    await untilDone(page);
    await page.locator("#results button").first().click();
    assert.ok(
      (await page.locator("#proof-json").innerText()).includes("/dateModified"),
    );
    assert.equal(
      await page.evaluate(() => document.activeElement.id),
      "proof-title",
    );
    await page.locator("#close-proof").click();
    assert.ok(
      (
        await page.evaluate(() =>
          document.activeElement.getAttribute("aria-label"),
        )
      ).startsWith("Voir la preuve"),
    );
    cases.push("Preuve par champ, focus puis retour au déclencheur");
    const json = JSON.parse(await download(page, "export-json"));
    assert.equal(json.summary.differences, 1);
    await page.locator("#delimiter").selectOption(";");
    assert.ok((await download(page, "export-csv")).includes('"file";'));
    cases.push("Exports JSON / CSV");
    await page
      .locator("#profile-file")
      .setInputFiles({
        name: "profile.json",
        mimeType: "application/json",
        buffer: Buffer.from(profileDownload),
      });
    await page.waitForFunction(
      () =>
        document.querySelector("#report-state").textContent ===
        "Rapport obsolète",
    );
    assert.equal(await page.locator("#export-json").isDisabled(), true);
    assert.equal(await page.locator("#results tr").count(), 0);
    cases.push("Réimport du profil et invalidation du rapport");
    await page.locator("#load-corpus").click();
    const start = performance.now();
    await page.locator("#analyze").click();
    await untilDone(page);
    const ms = performance.now() - start;
    const corpus = JSON.parse(await download(page, "export-json"));
    assert.equal(corpus.summary.pages, 200);
    assert.equal(corpus.summary.differences, 12);
    assert.equal(corpus.summary.concordant, 188);
    assert.equal(corpus.summary.incomplete, 0);
    const args = [
      "build/cli.mjs",
      "--root",
      "fixtures/corpus",
      "--profile",
      "profiles/journal-demo.json",
    ];
    const cli = spawnSync(process.execPath, args, {
      encoding: "utf8",
      maxBuffer: 40 * 1024 * 1024,
    });
    assert.equal(cli.status, 1);
    const cr = JSON.parse(cli.stdout);
    assert.deepEqual(
      corpus.pages.map((p) => ({
        file: p.file,
        hash: p.inputSha256,
        findings: p.findings,
      })),
      cr.pages.map((p) => ({
        file: p.file,
        hash: p.inputSha256,
        findings: p.findings,
      })),
    );
    cases.push(
      `200 pages, 12 identifiants exacts : parité navigateur / CLI (${Math.round(ms)} ms, téléchargement exclu)`,
    );
    await page.locator("#filter").selectOption("ecart");
    assert.equal(await page.locator("#results tr").count(), 15);
    await page.locator("#search-file").fill("article-004");
    assert.equal(await page.locator("#results tr").count(), 1);
    await page.locator("#sort").click();
    await page.locator("#search-file").fill("");
    await page.locator("#filter").selectOption("all");
    assert.equal(await page.locator("#results tr").count(), 100);
    await page.locator("#more-results").click();
    assert.equal(await page.locator("#results tr").count(), 200);
    cases.push("Filtres, tri annoncé, pagination de la table");
    await page.locator("#marker").fill("article.inexistant");
    await page.locator("#analyze").click();
    await untilDone(page);
    assert.equal(
      JSON.parse(await download(page, "export-json")).summary.incomplete,
      200,
    );
    cases.push("Marqueur absent : 200 pages non déterminées, zéro faux vert");
    const cancellationHTML = documentGenerator(initial).replace(
      "</body>",
      "<div>" +
        "<p>Texte de charge fictive.</p>".repeat(3000) +
        "</div></body>",
    );
    await page
      .locator("#files")
      .setInputFiles(
        Array.from({ length: 200 }, (_, i) =>
          fixture(`cancel-${i}.html`, cancellationHTML),
        ),
      );
    await page.locator("#analyze").click();
    await page.locator("#cancel").click();
    assert.match(await page.locator("#live").innerText(), /annulée/);
    assert.notEqual(
      await page.locator("#report-state").innerText(),
      "Analyse à jour",
    );
    cases.push("Annulation réelle du worker");
    await page.locator("#reset").click();
    assert.equal(await page.locator("#report").isVisible(), false);
    assert.equal(
      await page.locator("#file-summary").innerText(),
      "Aucun fichier sélectionné.",
    );
    cases.push("Réinitialisation fichiers, profil et rapport");
    await page.locator("#load-example").click();
    await page.waitForFunction(
      () => !document.querySelector("#analyze").disabled,
    );
    const requests = [];
    page.on("request", (r) => requests.push(r.url()));
    const sentinel = "https://import-sentinel.example";
    let hostile = documentGenerator(initial)
      .replace(
        "</head>",
        `<link rel="stylesheet" href="${sentinel}/css"><link rel="preload" as="image" href="${sentinel}/preload"><style>@import url('${sentinel}/import');body{background:url('${sentinel}/bg')}</style><script src="${sentinel}/script"></script><script type="application/ld+json">{"@context":"${sentinel}/context","@id":"${sentinel}/id","sameAs":"${sentinel}/sameas"}</script></head>`,
      )
      .replace(
        "</body>",
        `<img src="${sentinel}/img" srcset="${sentinel}/srcset 2x"><iframe src="${sentinel}/frame" srcdoc="&lt;img src='${sentinel}/srcdoc'&gt;"></iframe><form action="${sentinel}/form"><input autofocus></form><object data="${sentinel}/object"></object><a href="${sentinel}/link">lien</a><script>fetch('${sentinel}/inline');localStorage.setItem('executed','yes')</script></body>`,
      );
    await page
      .locator("#files")
      .setInputFiles(fixture("sentinelle.html", hostile));
    await page.locator("#preview").click();
    await page.locator("#preview-result").waitFor({ state: "visible" });
    await page.locator("#analyze").click();
    await untilDone(page);
    const hostileReport = JSON.parse(await download(page, "export-json"));
    assert.equal(hostileReport.summary.incomplete, 1);
    assert.equal(requests.length, 0);
    assert.equal(
      await page.evaluate(() => localStorage.getItem("executed")),
      null,
    );
    assert.equal(
      await page.locator('img[src*="sentinel"],iframe,object').count(),
      0,
    );
    cases.push(
      "Sentinelles réseau : zéro requête pendant parsing, preuves et exports",
    );
    await context.setOffline(true);
    await page
      .locator("#files")
      .setInputFiles(fixture("offline.html", hostile));
    await page.locator("#analyze").click();
    await untilDone(page);
    assert.equal(
      JSON.parse(await download(page, "export-json")).summary.incomplete,
      1,
    );
    assert.equal(requests.length, 0);
    await context.setOffline(false);
    cases.push("Même traitement hors connexion après chargement des assets");
    await page.getByText("Profil JSON avancé", { exact: true }).click();
    await page.locator("#profile-json").fill('{"invalid":');
    await page.locator("#apply-profile").click();
    assert.equal(await page.locator("#profile-error").isVisible(), true);
    await page.screenshot({
      path: `${evidence}/${name}-error.png`,
      fullPage: true,
    });
    await page.locator("#reset").click();
    await page.locator("#load-example").click();
    await page.locator("#analyze").click();
    await untilDone(page);
    await page.locator("#results button").first().click();
    const axe = await new AxeBuilder({ page }).analyze();
    await writeFile(
      `${evidence}/${name}-axe.json`,
      JSON.stringify(axe.violations, null, 2),
    );
    assert.equal(
      axe.violations.length,
      0,
      JSON.stringify(
        axe.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => n.target),
        })),
      ),
    );
    cases.push("États d’erreur, preuve ouverte : axe sans violation détectée");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({
      path: `${evidence}/${name}-mobile.png`,
      fullPage: true,
    });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    await page.locator("#comprendre").scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `${evidence}/${name}-mobile-comparison.png`,
    });
    await page.locator("#proof").scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${evidence}/${name}-mobile-proof.png` });
    await page.setViewportSize({ width: 320, height: 760 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    await page.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(
      await page.evaluate(
        () => getComputedStyle(document.documentElement).scrollBehavior,
      ),
      "auto",
    );
    cases.push("390 / 320 px sans débordement global et mouvement réduit");
    const nojs = await browser.newContext({ javaScriptEnabled: false });
    const np = await nojs.newPage();
    await np.goto(url);
    assert.equal(await np.locator(".reference-card").count(), 2);
    assert.ok(
      (await np.locator("noscript").first().innerText()).includes("JavaScript"),
    );
    for (const href of [
      "./profiles/journal-demo.json",
      "./profiles/profile.schema.json",
      "./reference-report.json",
      "./fixtures/scenarios/S1-saisies-separees.html",
    ]) {
      const response = await nojs.request.get(new URL(href, url).href);
      assert.equal(response.status(), 200);
    }
    await np.screenshot({
      path: `${evidence}/${name}-nojs.png`,
      fullPage: true,
    });
    await nojs.close();
    cases.push(
      "HTML initial, référence calculée et téléchargements sans JS sous sous-répertoire",
    );
    const source = await context.request.get(
      new URL("fixtures/robustness/injected.html", url).href,
    );
    const initialSource = await source.text();
    const fixturePage = await context.newPage();
    await fixturePage.goto(
      new URL("fixtures/robustness/injected.html", url).href,
    );
    await fixturePage.waitForFunction(
      () => document.documentElement.dataset.jsonldReady === "true",
    );
    const rendered = await fixturePage.content();
    const before = await analyzePage(
      {
        name: "injected-source.html",
        html: initialSource,
        mode: "html_source",
        provenance: "Fixture locale avant scripts",
      },
      demoProfile,
    );
    const after = await analyzePage(
      {
        name: "injected-dom.html",
        html: rendered,
        mode: "dom_snapshot",
        provenance: "Fixture locale après data-jsonld-ready=true",
      },
      demoProfile,
    );
    assert.equal(before.scripts, 0);
    assert.equal(after.concordant, true);
    await writeFile(
      `${evidence}/${name}-source-dom.json`,
      JSON.stringify({ before, after }, null, 2),
    );
    await fixturePage.close();
    cases.push(
      "Fixture JavaScript : HTML sans script LD, DOM prêt avec script LD",
    );
    const naked = await browser.newContext({
      viewport: { width: 1280, height: 900 },
    });
    await naked.route(url, async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace(
        /<meta\s+http-equiv="Content-Security-Policy"[^>]*>/,
        "",
      );
      await route.fulfill({ response, body });
    });
    const bare = await naked.newPage();
    await bare.goto(url);
    await bare.locator("#load-example").click();
    await bare.waitForFunction(
      () => !document.querySelector("#analyze").disabled,
    );
    assert.equal(
      await bare.locator('meta[http-equiv="Content-Security-Policy"]').count(),
      0,
    );
    const unguardedRequests = [];
    bare.on("request", (r) => unguardedRequests.push(r.url()));
    await bare.locator("#files").setInputFiles(fixture("no-csp.html", hostile));
    await bare.locator("#analyze").click();
    await untilDone(bare);
    await bare.locator("#results button").first().click();
    await download(bare, "export-json");
    await download(bare, "export-csv");
    assert.deepEqual(unguardedRequests, []);
    assert.equal(
      await bare.evaluate(() => localStorage.getItem("executed")),
      null,
    );
    await naked.close();
    cases.push(
      "Parseur sans CSP dans un contexte de test isolé : zéro requête issue des imports",
    );
    const keyboard = await context.newPage();
    await keyboard.goto(url);
    await keyboard.keyboard.press("Tab");
    assert.equal(
      await keyboard.evaluate(() => document.activeElement.className),
      "skip",
    );
    await keyboard.keyboard.press("Enter");
    assert.ok(keyboard.url().endsWith("#main"));
    await keyboard.locator("#load-example").focus();
    await keyboard.keyboard.press("Enter");
    await keyboard.locator("#analyze").focus();
    await keyboard.keyboard.press("Enter");
    await untilDone(keyboard);
    await keyboard.locator("#results button").first().focus();
    await keyboard.keyboard.press("Enter");
    assert.equal(
      await keyboard.evaluate(() => document.activeElement.id),
      "proof-title",
    );
    await keyboard.close();
    cases.push(
      "Clavier : évitement, activation des commandes et focus de la preuve",
    );
    assert.deepEqual(errors, []);
    observations.push({
      browser: name,
      version: browser.version(),
      corpusMs: ms,
      cases,
      errors,
    });
  } catch (e) {
    await page.screenshot({
      path: `${evidence}/${name}-failure.png`,
      fullPage: true,
    });
    throw e;
  } finally {
    await browser.close();
  }
}
try {
  await run(chromium, "chromium");
  await run(firefox, "firefox");
  await writeFile(
    `${evidence}/browsers.json`,
    JSON.stringify(observations, null, 2),
  );
  console.log(JSON.stringify(observations, null, 2));
} finally {
  server?.kill("SIGTERM");
}
