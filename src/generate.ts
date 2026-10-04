import { readFile, mkdir, writeFile } from "node:fs/promises";
import {
  initial,
  documentGenerator,
  jsonGenerator,
  jsonForHTML,
  demoProfile,
  scenario,
  scenarios,
} from "./demo";
const oracle = JSON.parse(await readFile("fixtures/oracle.json", "utf8"));
await mkdir("fixtures/corpus", { recursive: true });
await mkdir("fixtures/scenarios", { recursive: true });
await writeFile(
  "profiles/journal-demo.json",
  JSON.stringify(demoProfile, null, 2) + "\n",
);
for (let i = 1; i <= 200; i++) {
  const r = structuredClone(initial);
  r.id = `article-${String(i).padStart(3, "0")}`;
  r.url = `https://atelier.example/journal/${r.id}`;
  r.title = `Dossier ${i} — un support qui tient parole`;
  r.breadcrumb[2].name = r.title;
  const graph = jsonGenerator(r);
  const mutation = oracle.mutations.find((m: any) => m.id === r.id);
  if (mutation) {
    const g: any[] = graph["@graph"];
    if (mutation.category === "date") g[0].dateModified = mutation.value;
    if (mutation.category === "author") g[1].name = mutation.value;
    if (mutation.category === "faq")
      g[3].mainEntity[0].acceptedAnswer.text = mutation.value;
    if (mutation.category === "breadcrumb")
      g[2].itemListElement[1].name = mutation.value;
  }
  const html = documentGenerator(r).replace(
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${jsonForHTML(graph)}</script>`,
  );
  await writeFile(`fixtures/corpus/${r.id}.html`, html);
}
for (const s of scenarios)
  for (const input of scenario(s.id).inputs)
    await writeFile(`fixtures/scenarios/${input.name}`, input.html);
const delayed = documentGenerator(initial)
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, "")
  .replace("</body>", '<script src="./inject-jsonld.js"></script></body>');
await writeFile("fixtures/robustness/injected.html", delayed);
await writeFile(
  "fixtures/robustness/inject-jsonld.js",
  `const s=document.createElement('script');s.type='application/ld+json';s.textContent=${JSON.stringify(JSON.stringify(jsonGenerator(initial)))};document.head.append(s);document.documentElement.dataset.jsonldReady='true';\n`,
);
console.log(
  "Corpus déterministe : 200 pages + 16 sorties pédagogiques + fixture DOM.",
);
