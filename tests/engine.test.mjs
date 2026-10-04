import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, mkdir, mkdtemp, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import {
  analyzePage,
  analyzeBatch,
  demoProfile,
  scenario,
  initial,
  documentGenerator,
  jsonGenerator,
  jsonForHTML,
  safeJSON,
  htmlTree,
  select,
  parseSelector,
  dateValue,
  compareDates,
  dayIn,
  csv,
  validateProfile,
  stable,
  LIMITS,
} from "../build/test-api.mjs";
const input = (html, name = "test.html") => ({
  name,
  html,
  mode: "html_source",
  provenance: "fixture de robustesse",
});
const page = (html, p = demoProfile) => analyzePage(input(html), p);
const doc = () => documentGenerator(structuredClone(initial));
const replaceJSON = (html, value) =>
  html.replace(
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${typeof value === "string" ? value : jsonForHTML(value)}</script>`,
  );
const mutate = (fn) => {
  const j = jsonGenerator(structuredClone(initial));
  fn(j["@graph"], j);
  return replaceJSON(doc(), j);
};
const finding = (r, id) => r.findings.find((f) => f.rule_id === id);
const extraScript = (html, text) =>
  html.replace(
    "</head>",
    `<script type="application/ld+json">${text}</script></head>`,
  );
for (const id of ["S0", "S1", "S2", "S3", "S4", "S5", "S6", "S7"])
  test(`Scénario ${id} : lecture des sorties`, async () => {
    const s = scenario(id);
    const r = await analyzeBatch(s.inputs, demoProfile);
    assert.equal(r.pages[0].concordant, ["S0", "S6"].includes(id));
    assert.equal(r.pages[1].concordant, id !== "S7");
    assert.equal(r.summary.incomplete, 0);
    if (id === "S6") {
      assert.equal(finding(r.pages[0], "modified").status, "concordant");
      assert.notEqual(
        s.htmlRecord.modified,
        s.editorialJournal.lastRealRevision,
      );
    }
    if (id === "S2")
      assert.equal(finding(r.pages[0], "published").status, "concordant");
  });
test("200 pages : exactitude des 12 identifiants ET des règles attendues", async () => {
  const oracle = JSON.parse(await readFile("fixtures/oracle.json"));
  const inputs = [];
  for (let i = 1; i <= 200; i++) {
    const name = `article-${String(i).padStart(3, "0")}.html`;
    inputs.push(input(await readFile("fixtures/corpus/" + name, "utf8"), name));
  }
  const start = performance.now();
  const r = await analyzeBatch(inputs, demoProfile);
  assert.equal(r.summary.concordant, 188);
  assert.equal(r.summary.incomplete, 0);
  assert.deepEqual(
    r.pages
      .filter((p) => p.findings.some((f) => f.status === "ecart"))
      .map((p) => p.file.slice(0, -5))
      .sort(),
    oracle.mutations.map((m) => m.id).sort(),
  );
  for (const m of oracle.mutations)
    assert.deepEqual(
      r.pages
        .find((p) => p.file === m.id + ".html")
        .findings.filter((f) => f.status === "ecart")
        .map((f) => f.rule_id)
        .sort(),
      m.expectedRules.sort(),
    );
  assert.deepEqual(
    oracle.mutations.reduce(
      (a, m) => ((a[m.category] = (a[m.category] || 0) + 1), a),
      {},
    ),
    { date: 4, author: 3, faq: 3, breadcrumb: 2 },
  );
  await mkdir("test-results", { recursive: true });
  await writeFile(
    "test-results/corpus.json",
    JSON.stringify(
      {
        elapsedMs: performance.now() - start,
        summary: r.summary,
        mutatedIds: oracle.mutations.map((m) => m.id),
        inputBytes: inputs.reduce((n, i) => n + Buffer.byteLength(i.html), 0),
        node: process.version,
      },
      null,
      2,
    ),
  );
});
test("ISO, français, impossibles et ambiguës", () => {
  assert.equal(dateValue("1er octobre 2026", "fr").normalized, "2026-10-01");
  assert.equal(dateValue("29 février 2024", "fr").normalized, "2024-02-29");
  assert.throws(() => dateValue("2026-02-29"), /impossible/);
  assert.throws(() => dateValue("04/05/2026", "fr"), /ambigu/);
  assert.throws(() => dateValue("2026-10-04T12:00:00"), /fuseau/);
  assert.throws(() => dateValue("2026-10-04T25:00:00Z"), /impossible/);
});
test("Offsets équivalents, précision et heure d’été", () => {
  const a = dateValue("2026-03-29T01:30:00Z"),
    b = dateValue("2026-03-29T03:30:00+02:00");
  assert.equal(compareDates(a, b), true);
  assert.equal(
    dayIn(dateValue("2026-03-28T23:30:00Z"), "Europe/Paris"),
    "2026-03-29",
  );
  assert.equal(
    dayIn(dateValue("2026-10-25T23:30:00Z"), "Europe/Paris"),
    "2026-10-26",
  );
  assert.equal(compareDates(dateValue("2026-03-29"), b, "Europe/Paris"), true);
  assert.throws(() => compareDates(dateValue("2026-03-29"), b), /Fuseau/);
});
test("Texte différent de deux attributs concordants", async () => {
  const r = await page(
    doc().replace(">2026-09-18</time>", ">19 septembre 2026</time>"),
  );
  assert.equal(finding(r, "modified").status, "ecart");
  const p = structuredClone(demoProfile);
  p.rules[1].source = "attribute";
  p.rules[1].attribute = "datetime";
  assert.equal(
    finding(
      await page(
        doc().replace(">2026-09-18</time>", ">19 septembre 2026</time>"),
        p,
      ),
      "modified",
    ).status,
    "ecart",
  );
});
test("Date future et modification antérieure : règles explicites", async () => {
  const r = await page(mutate((g) => (g[0].dateModified = "2026-08-01")));
  assert.equal(finding(r, "modified.chronology").status, "ecart");
  const future = await page(mutate((g) => (g[0].dateModified = "2027-01-01")));
  assert.equal(finding(future, "modified.reference").status, "ecart");
});
test("Zéro règle, optionnelle seule, sélecteurs interdits : configuration invalide", () => {
  for (const s of [".a:first-child", ".a,.b", "a + b", "div >", "[x~=y]"])
    assert.throws(() => parseSelector(s));
  assert.throws(() => validateProfile({ ...demoProfile, rules: [] }));
  assert.throws(() =>
    validateProfile({
      ...demoProfile,
      rules: demoProfile.rules.map((r) => ({ ...r, expected: false })),
    }),
  );
  assert.equal(
    select(htmlTree('<div><p class="x"><b>oui</b></p></div>'), "div > p.x")
      .length,
    1,
  );
});
test("Champ absent et plusieurs correspondances ne passent pas", async () => {
  const absent = await page(doc().replace('class="modified"', 'class="autre"'));
  assert.equal(finding(absent, "modified").status, "non_determine");
  const multi = await page(
    doc().replace(
      "</article>",
      '<time class="modified">2026-09-18</time></article>',
    ),
  );
  assert.equal(finding(multi, "modified").status, "non_determine");
  assert.equal(multi.concordant, false);
});
test("Hors profil et absence source ≠ absence sur le site", async () => {
  assert.equal(
    (await page(doc().replace("journal-v1", "inconnu"))).concordant,
    false,
  );
  const r = await page(doc().replace(/<script[\s\S]*?<\/script>/, ""));
  assert.match(
    finding(r, "json.absent").reason,
    /présence après exécution de JavaScript non vérifiée/,
  );
  assert.equal(r.concordant, false);
});
test("NA autorisé uniquement par justification et règle optionnelle", async () => {
  const p = structuredClone(demoProfile);
  p.rules[4].expected = false;
  p.rules[4].absence = "not_applicable";
  p.rules[4].absenceReason = "Ce gabarit autorise les articles sans FAQ.";
  const r = await page(
    mutate((g) => g.pop()).replace('class="faq"', 'class="no-faq"'),
    p,
  );
  assert.equal(finding(r, "faq").status, "non_applicable");
  assert.equal(
    finding(
      await page(doc().replace('class="faq"', 'class="no-faq"'), p),
      "faq",
    ).status,
    "non_determine",
  );
  assert.equal(r.concordant, true);
  p.rules[4].expected = true;
  assert.throws(() => validateProfile(p));
});
test("Plusieurs auteurs locaux et Organization inline", async () => {
  const r = structuredClone(initial);
  r.authors.push({
    name: "Atelier fictif",
    url: "https://atelier.example/equipe",
  });
  let html = documentGenerator(r);
  const j = jsonGenerator(r);
  j["@graph"][2]["@type"] = "Organization";
  j["@graph"][0].author.reverse();
  html = replaceJSON(html, j);
  const result = await page(html);
  assert.equal(result.concordant, true);
});
test("Référence externe non résolue, aucun verdict d’identité", async () => {
  const r = await page(
    mutate(
      (g) => (g[0].author = [{ "@id": "https://external.example/personne" }]),
    ),
  );
  assert.equal(finding(r, "authors").status, "non_determine");
  assert.match(finding(r, "authors").reason, /non résolue/);
});
test("Descriptions répétées cohérentes ne sont pas une anomalie", async () => {
  const r = await page(
    mutate((g) =>
      g.push({
        "@id": initial.url + "#article",
        dateModified: initial.modified,
      }),
    ),
  );
  assert.equal(r.concordant, true);
});
test("Descriptions concurrentes deviennent ambiguës", async () => {
  const r = await page(
    mutate((g) =>
      g.push({ "@id": initial.url + "#article", dateModified: "2026-09-19" }),
    ),
  );
  assert.equal(finding(r, "modified").status, "non_determine");
});
test("Deux articles candidats : relation URL ou @id, jamais premier arbitraire", async () => {
  const html = mutate((g) =>
    g.push({
      "@id": "#related",
      "@type": "Article",
      url: "https://atelier.example/autre",
      dateModified: initial.modified,
    }),
  );
  assert.equal((await page(html)).concordant, true);
  const p = structuredClone(demoProfile);
  p.rules[1].entity.by = "unique";
  assert.equal(
    finding(await page(html, p), "modified").status,
    "non_determine",
  );
  p.rules[1].entity = { types: ["Article"], by: "id", id: "#article" };
  assert.equal((await page(html, p)).concordant, true);
});
test("Scripts multiples : couverture partielle avec conservation du script utilisable", async () => {
  const r = await page(extraScript(doc(), '{ "bad": }'));
  assert.equal(r.partial, true);
  assert.equal(r.concordant, false);
  assert.equal(finding(r, "modified").status, "concordant");
  assert.equal(finding(r, "json.script-2").status, "invalide");
});
test("Clés dupliquées détectées avant écrasement", async () => {
  assert.throws(() => safeJSON('{"a":1,"a":2}'), /dupliquée/);
  const r = await page(
    extraScript(
      doc(),
      '{"@context":"https://schema.org","dateModified":"A","dateModified":"B"}',
    ),
  );
  assert.equal(r.partial, true);
  assert.match(finding(r, "json.script-2").reason, /dupliquée/);
});
test("Contextes distants, aliases et mots-clés non pris en charge", async () => {
  for (const replacement of [
    { "@context": { "@vocab": "https://schema.org/" } },
    { "@context": "https://sentinel.example/context" },
    { "@context": "https://schema.org", "@list": [] },
  ]) {
    const r = await page(replaceJSON(doc(), replacement));
    assert.equal(finding(r, "json.script-1").status, "non_pris_en_charge");
    assert.equal(r.concordant, false);
  }
});
test("Scripts dans pre/code/template et attributs ne sont pas actifs", async () => {
  const fake = '<script type="application/ld+json">not json</script>';
  const html = doc().replace(
    "</body>",
    `<pre>${fake}</pre><code>${fake}</code><template>${fake}</template><div data-example="&lt;script type=application/ld+json&gt;"></div></body>`,
  );
  const r = await page(html);
  assert.equal(r.scripts, 1);
  assert.equal(r.concordant, true);
});
test("Racine tableau, objets imbriqués et tableaux de types", async () => {
  const j = jsonGenerator(initial);
  const g = j["@graph"];
  g[0]["@type"] = ["Article", "CreativeWork"];
  g[0].author = [g[1]];
  g.splice(1, 1);
  assert.equal(
    (
      await page(
        replaceJSON(
          doc(),
          g.map((o) => ({ "@context": "https://schema.org", ...o })),
        ),
      )
    ).concordant,
    true,
  );
});
test("Cycle légitime ne crée pas de boucle ni d’anomalie métier", async () => {
  const r = await page(
    mutate((g) => {
      g[0].isPartOf = { "@id": "#cycle" };
      g.push({
        "@type": "WebPage",
        "@id": "#cycle",
        hasPart: { "@id": "#article" },
      });
    }),
  );
  assert.equal(r.concordant, true);
});
test("Relative sans base : identité non déterminée ; jamais base GitHub", async () => {
  const p = structuredClone(demoProfile);
  delete p.pageUrl;
  p.rules[1].entity = { types: ["Article"], by: "id", id: "#article" };
  const r = await page(
    mutate((g) => (g[0]["@id"] = "#article")),
    p,
  );
  assert.equal(r.concordant, false);
  assert.ok(r.findings.some((f) => /base explicite/.test(f.reason)));
});
test("FAQ réordonnée, balises, espaces et entités HTML", async () => {
  const r = await page(
    mutate((g) => {
      g[3].mainEntity.reverse();
      g[3].mainEntity[1].acceptedAnswer.text =
        "Le <strong>support</strong> est&nbsp; disponible   le samedi.";
    }),
  );
  assert.equal(finding(r, "faq").status, "concordant");
});
test("Questions dupliquées, réponses multiples : ambiguïté signalée", async () => {
  let r = await page(mutate((g) => g[3].mainEntity.push(g[3].mainEntity[0])));
  assert.equal(finding(r, "faq").status, "non_determine");
  r = await page(
    mutate(
      (g) =>
        (g[3].mainEntity[0].acceptedAnswer = [
          g[3].mainEntity[0].acceptedAnswer,
          { "@type": "Answer", text: "autre" },
        ]),
    ),
  );
  assert.equal(finding(r, "faq").status, "non_determine");
});
test("FAQ : négation, nombre, ponctuation et lien conservés", async () => {
  for (const text of [
    "Le support n’est pas disponible le samedi.",
    "Le support est disponible le samedi !",
    "Le support est disponible 2 samedis.",
    'Le <a href="https://other.example">support</a> est disponible le samedi.',
  ])
    assert.equal(
      finding(
        await page(
          mutate((g) => (g[3].mainEntity[0].acceptedAnswer.text = text)),
        ),
        "faq",
      ).status,
      "ecart",
    );
});
test("FAQ question textuelle sans identifiant et details fermé", async () => {
  const p = structuredClone(demoProfile);
  p.rules[4].policy.faqKey = "question";
  const r = await page(
    mutate((g) => {
      g[3].mainEntity.forEach((q) => delete q.identifier);
      g[3].mainEntity.reverse();
    }),
    p,
  );
  assert.equal(r.concordant, true);
});
test("Fil : dernière entrée non liée et politique de page courante", async () => {
  const r = await page(
    mutate((g) => (g[2].itemListElement[2].item = initial.url)),
  );
  assert.equal(finding(r, "breadcrumb").status, "concordant");
  const p = structuredClone(demoProfile);
  p.rules[3].policy.lastUnlinked = "both_absent";
  assert.equal(
    finding(
      await page(
        mutate((g) => (g[2].itemListElement[2].item = initial.url)),
        p,
      ),
      "breadcrumb",
    ).status,
    "ecart",
  );
});
test("Fil : positions ambiguës et lien vide", async () => {
  assert.equal(
    finding(
      await page(mutate((g) => (g[2].itemListElement[1].position = 1))),
      "breadcrumb",
    ).status,
    "non_determine",
  );
  assert.equal(
    finding(
      await page(
        doc().replace('href="https://atelier.example/journal/"', 'href=""'),
      ),
      "breadcrumb",
    ).status,
    "non_determine",
  );
});
test("URL : relatives résolues et distinctions conservées", async () => {
  assert.equal(
    (
      await page(
        doc().replace(
          'href="https://atelier.example/journal/"',
          'href="/journal/"',
        ),
      )
    ).concordant,
    true,
  );
  for (const url of [
    "http://atelier.example/journal/",
    "https://www.atelier.example/journal/",
    "https://atelier.example/Journal/",
    "https://atelier.example/journal",
    "https://atelier.example/journal/?x=1",
  ])
    assert.equal(
      finding(
        await page(mutate((g) => (g[2].itemListElement[0].item = url))),
        "breadcrumb",
      ).status,
      "ecart",
    );
});
test("Base et URL déclarée : ambiguïtés explicites", async () => {
  let r = await page(
    doc().replace(
      "</head>",
      '<base href="https://a.example/"><base href="https://b.example/"></head>',
    ),
  );
  assert.equal(r.concordant, false);
  r = await analyzePage(
    { ...input(doc()), referenceUrl: "https://atelier.example/autre" },
    demoProfile,
  );
  assert.match(finding(r, "input").reason, /différentes/);
});
test("Empreintes, provenance et constats déterministes", async () => {
  const a = await page(doc()),
    b = await page(doc());
  assert.equal(stable(a), stable(b));
  assert.equal(a.inputSha256.length, 64);
  assert.ok(
    finding(a, "modified").provenance.some(
      (p) => p.script === 1 && p.pointer.endsWith("/dateModified"),
    ),
  );
  assert.ok(finding(a, "modified").htmlExcerpt[0].includes('class="modified"'));
});
test("Protection JSON, profondeur, taille et sérialisation HTML", async () => {
  assert.throws(() => safeJSON('{"__proto__":{"polluted":true}}'), /interdite/);
  assert.throws(
    () => safeJSON("[".repeat(42) + "0" + "]".repeat(42)),
    /Profondeur/,
  );
  assert.throws(
    () => safeJSON(JSON.stringify({ x: "a".repeat(100001) })),
    /trop longue/,
  );
  assert.equal({}.polluted, undefined);
  const r = structuredClone(initial);
  r.title = '</script><img src="https://sentinel.example/escape">';
  assert.equal((await page(documentGenerator(r))).scripts, 1);
  assert.equal(
    (await page("x".repeat(LIMITS.fileBytes + 1))).concordant,
    false,
  );
  await assert.rejects(() => analyzeBatch([], demoProfile));
});
test("CSV : formules neutralisées, guillemets et séparateurs stables", async () => {
  const r = await analyzeBatch([input(doc(), "=SUM(1,2).html")], demoProfile);
  const out = csv(r, ";");
  assert.ok(out.startsWith('\uFEFF"file";'));
  assert.ok(out.includes('"\'=SUM(1,2).html"'));
  assert.ok(out.includes('""text""'));
  assert.throws(() => csv(r, "|"));
});
test("CLI, manifeste, codes de sortie et confinement des symlinks", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "jsonld-test-"));
  await writeFile(path.join(dir, "page.html"), scenario("S1").inputs[0].html);
  const args = [
    "build/cli.mjs",
    "--root",
    dir,
    "--profile",
    "profiles/journal-demo.json",
  ];
  let p = spawnSync(process.execPath, args, { encoding: "utf8" });
  assert.equal(p.status, 1);
  const r = JSON.parse(p.stdout);
  assert.equal(
    r.pages[0].findings.find((f) => f.rule_id === "modified").status,
    "ecart",
  );
  await writeFile(
    path.join(dir, "page.html"),
    doc().replace('class="modified"', 'class="x"'),
  );
  assert.equal(
    spawnSync(process.execPath, args, { encoding: "utf8" }).status,
    0,
  );
  assert.equal(
    spawnSync(process.execPath, [...args, "--strict"], { encoding: "utf8" })
      .status,
    3,
  );
  const outside = await mkdtemp(path.join(tmpdir(), "jsonld-outside-"));
  await writeFile(path.join(outside, "outside.html"), doc());
  await symlink(
    path.join(outside, "outside.html"),
    path.join(dir, "escape.html"),
  );
  assert.equal(
    spawnSync(process.execPath, args, { encoding: "utf8" }).status,
    2,
  );
});

test("Blocs de présentation et espaces conservent les mots séparés", async () => {
  const r = await page(
    mutate(
      (g) =>
        (g[3].mainEntity[0].acceptedAnswer.text =
          "<p>Le support est disponible</p><p>le samedi.</p>"),
    ),
  );
  assert.equal(finding(r, "faq").status, "concordant");
});
