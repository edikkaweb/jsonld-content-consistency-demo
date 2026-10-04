import { build } from "esbuild";
import Ajv from "ajv";
import standalone from "ajv/dist/standalone/index.js";
import { mkdir, writeFile, readFile, cp, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import schema from "./profile-schema.mjs";
await mkdir("src/generated", { recursive: true });
await mkdir("build", { recursive: true });
const ajv = new Ajv({
  code: { source: true, esm: true },
  allErrors: true,
  strict: false,
});
const validator = ajv.compile(schema);
await writeFile(
  "src/generated/profile-validator.js",
  standalone(ajv, validator),
);
await writeFile(
  "profiles/profile.schema.json",
  JSON.stringify(schema, null, 2) + "\n",
);
const common = {
  bundle: true,
  target: "es2022",
  format: "esm",
  mainFields: ["module", "main"],
  logLevel: "warning",
};
for (const entry of ["test-api", "cli", "generate"])
  await build({
    ...common,
    platform: "node",
    entryPoints: [`src/${entry}.ts`],
    outfile: `build/${entry}.mjs`,
  });
execFileSync(process.execPath, ["build/generate.mjs"], { stdio: "inherit" });
await rm("dist", { recursive: true, force: true });
await mkdir("dist/assets", { recursive: true });
for (const entry of ["app", "worker"])
  await build({
    ...common,
    platform: "browser",
    entryPoints: [`src/${entry}.ts`],
    outfile: `dist/assets/${entry}.js`,
    minify: true,
    sourcemap: true,
  });
let licenses = "Third-party licenses — runtime / generated validator\n\n";
for (const [name, file] of [
  ["parse5", "LICENSE"],
  ["entities", "LICENSE"],
  ["jsonc-parser", "LICENSE.md"],
  ["ajv", "LICENSE"],
])
  licenses +=
    `\n=== ${name} ===\n` +
    (await readFile(`node_modules/${name}/${file}`, "utf8"));
licenses = licenses.replace(/\r\n/g, "\n").trimEnd() + "\n";
await writeFile("THIRD_PARTY_LICENSES.txt", licenses);
await writeFile("dist/THIRD_PARTY_LICENSES.txt", licenses);
await cp("public", "dist", { recursive: true });
await cp("profiles", "dist/profiles", { recursive: true });
await cp("fixtures", "dist/fixtures", { recursive: true });
for (const name of [
  "README.md",
  "METHOD.md",
  "PROFILES.md",
  "TESTING.md",
  "CHANGELOG.md",
  "LICENSE",
  "SOURCES.md",
  "INTEGRATION.md",
]) {
  try {
    await cp(name, `dist/${name}`);
  } catch {}
}
const { scenario, demoProfile, analyzeBatch, escapeHTML } = await import(
  "../build/test-api.mjs?build=" + Date.now()
);
const s = scenario("S1");
const report = await analyzeBatch(s.inputs, demoProfile);
await writeFile(
  "dist/reference-report.json",
  JSON.stringify(report, null, 2) + "\n",
);
const reference = report.pages
  .map((page, i) => {
    const f = page.findings.find((f) => f.rule_id === "modified");
    return `<article class="reference-card"><h3>${i ? "Source éditoriale commune" : "Saisies séparées"}</h3><p><strong>${f.status === "ecart" ? "Écart détecté" : "Concordance observée"}</strong></p><dl><dt>Date dans la page</dt><dd>${escapeHTML(f.htmlRaw.text)}</dd><dt>Date dans le JSON-LD</dt><dd>${escapeHTML(f.jsonRaw)}</dd></dl><p>${escapeHTML(f.reason)}</p></article>`;
  })
  .join("");
let template = await readFile("src/index.html", "utf8");
template = template.replace("<!--REFERENCE-->", reference);
await writeFile("dist/index.html", template);
await writeFile("dist/.nojekyll", "");
console.log(
  "Build : dist/ (application statique) ; build/cli.mjs (commande locale).",
);
