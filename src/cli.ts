import { readFile, writeFile, readdir, realpath, stat } from "node:fs/promises";
import path from "node:path";
import { analyzeBatch, csv } from "./engine/engine";
import { safeJSON } from "./engine/jsonld";
import { validateProfile } from "./engine/profile";
import { LIMITS, type Input } from "./engine/types";
const help = `Page & JSON-LD — contrôle local\nnode build/cli.mjs --root DOSSIER --profile PROFIL.json [--manifest LOT.json] [--out rapport.json] [--csv rapport.csv] [--delimiter ';'] [--strict]\nManifeste : [{"file":"article.html","mode":"html_source","referenceUrl":"https://example.org/article","provenance":"export CMS"}]\nCodes : 0 = aucun écart (consulter les contrôles incomplets) ; 1 = écart ; 2 = usage/exécution invalide ; 3 = contrôles attendus incomplets en mode strict, même avec écarts.\n`;
try {
  const opts: Record<string, string | boolean> = Object.create(null);
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--help") {
      process.stdout.write(help);
      process.exit(0);
    }
    if (a === "--strict") {
      opts.strict = true;
      continue;
    }
    if (
      ![
        "--root",
        "--profile",
        "--manifest",
        "--out",
        "--csv",
        "--delimiter",
      ].includes(a) ||
      !args[i + 1] ||
      args[i + 1].startsWith("--")
    )
      throw new Error(`Option invalide : ${a}`);
    opts[a.slice(2)] = args[++i];
  }
  if (!opts.root || !opts.profile)
    throw new Error("Dossier racine et profil requis.");
  const profileText = await readFile(String(opts.profile), "utf8");
  const profile = validateProfile(safeJSON(profileText));
  const root = await realpath(String(opts.root));
  if (!(await stat(root)).isDirectory())
    throw new Error("--root doit être un dossier.");
  async function bounded(file: string) {
    const resolved = await realpath(path.resolve(root, file));
    if (resolved !== root && !resolved.startsWith(root + path.sep))
      throw new Error(`Fichier hors du dossier choisi : ${file}`);
    const info = await stat(resolved);
    if (!info.isFile() || info.size > LIMITS.fileBytes)
      throw new Error(`Fichier non régulier ou trop grand : ${file}`);
    return { resolved, size: info.size };
  }
  async function list(dir: string): Promise<string[]> {
    const out: string[] = [];
    for (const e of await readdir(path.join(root, dir), {
      withFileTypes: true,
    })) {
      const relative = path.join(dir, e.name);
      if (e.isDirectory()) out.push(...(await list(relative)));
      else if (/\.html?$/i.test(e.name)) out.push(relative);
      if (out.length > LIMITS.files) throw new Error("Plus de 500 fichiers.");
    }
    return out.sort();
  }
  let entries: any[];
  if (opts.manifest) {
    const raw = safeJSON(await readFile(String(opts.manifest), "utf8"));
    if (!Array.isArray(raw))
      throw new Error("Le manifeste doit être un tableau.");
    entries = raw;
  } else
    entries = (await list("")).map((file) => ({
      file,
      mode: "html_source",
      provenance: "fichier local CLI",
    }));
  if (!entries.length || entries.length > LIMITS.files)
    throw new Error("Entre 1 et 500 fichiers requis.");
  let total = 0;
  const inputs: Input[] = [];
  for (const e of entries) {
    if (
      !e ||
      typeof e.file !== "string" ||
      path.isAbsolute(e.file) ||
      !["html_source", "dom_snapshot"].includes(e.mode || "html_source")
    )
      throw new Error("Entrée de manifeste invalide.");
    const { resolved, size } = await bounded(e.file);
    if ((total += size) > LIMITS.totalBytes)
      throw new Error("Volume total supérieur à 30 Mo.");
    inputs.push({
      name: e.file.replace(/\\/g, "/"),
      html: await readFile(resolved, "utf8"),
      mode: e.mode || "html_source",
      referenceUrl: e.referenceUrl,
      capturedAt: e.capturedAt,
      provenance: e.provenance || "fichier local CLI",
    });
  }
  const report = await analyzeBatch(inputs, profile);
  const json = JSON.stringify(report, null, 2) + "\n";
  if (opts.out) await writeFile(String(opts.out), json);
  else process.stdout.write(json);
  if (opts.csv)
    await writeFile(
      String(opts.csv),
      csv(report, String(opts.delimiter || ",")),
    );
  process.stderr.write(JSON.stringify(report.summary) + "\n");
  process.exitCode =
    opts.strict && report.summary.incomplete
      ? 3
      : report.summary.differences
        ? 1
        : 0;
} catch (e: any) {
  process.stderr.write(`Erreur : ${e.message}\n${help}`);
  process.exitCode = 2;
}
