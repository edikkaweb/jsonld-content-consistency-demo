// Static-source checks only. Never infer a displayed day from datetime or JSON-LD.
import { attr, type HNode } from "./html";
import { dateValue } from "./normalize";
import { fail } from "./types";

const calendar = [
  "jan janv janvier january", "fév févr février fev fevr fevrier feb february",
  "mars mar march", "avr avril apr april", "mai may", "juin jun june",
  "juil juill juillet jul july", "août aout aug august", "sep sept septembre september",
  "oct octobre october", "nov novembre november", "déc dec décembre decembre december"
];
const months = new Map(calendar.flatMap((forms, i) => forms.split(" ").map(form => [form, i+1] as const)));

function hidden(n: HNode) {
  if (n.attrs.has("hidden") || ["script","style","template","noscript"].includes(n.tag)) return true;
  const css = attr(n, "style")?.replace(/\/\*[^]*?\*\//g, "");
  return !!css && /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*(?:hidden|collapse)|content-visibility\s*:\s*hidden)\s*(?:!\s*important\s*)?(?:;|$)/i.test(css);
}
function hasHiddenText(n: HNode, masked = false): boolean {
  if (n.tag === "#text") return masked && !!n.text.trim();
  return n.children.some(child => hasHiddenText(child, masked || hidden(child)));
}

export function inspectDate(node: HNode, text: string, property: string) {
  let language;
  for (let n: HNode|undefined = node; n; n=n.parent) {
    language ??= attr(n, "lang");
    if (hidden(n)) fail("non_determine", "Date potentiellement masquée sur la page.");
  }
  if (hasHiddenText(node)) fail("non_determine", "Date potentiellement masquée sur la page.");
  if (!text) fail("non_determine", "Date sans texte visible.");
  const label = text.normalize("NFC");
  if ((property === "dateModified" && /^(?:publié(?:e)?|published)(?:\s|:)/iu.test(label)) ||
      (property === "datePublished" && /^(?:mis(?:e)? à jour|révisé(?:e)?|(?:last )?(?:updated|revised))(?:\s|:)/iu.test(label)))
    fail("non_determine", "Libellé de date contraire au champ choisi.");
  return (language ?? "").trim().toLowerCase();
}

export function displayedDate(raw: string, format: "fr"|"iso"|undefined, lang: string) {
  if (format !== "fr") return dateValue(raw, format);
  const s = raw.normalize("NFC").replace(/[\s\u202f]+/g," ").trim().replace(
    /^(?:(?:mis(?:e)? à jour|publié(?:e)?|révisé(?:e)?)(?: le)?|(?:last )?(?:updated|published|revised)(?: on)?)\s*:?\s+/iu,""
  );
  const iso = (day: number, month: number, year: string) => ({
    ...dateValue(year+"-"+String(month).padStart(2,"0")+"-"+String(day).padStart(2,"0")), raw
  });
  const num = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (num) {
    const [,a,b,y] = num;
    if (/^fr(?:-|$)|^en-(?:gb|au|nz|ie)(?:-|$)/.test(lang)) return iso(+a,+b,y);
    if (/^en-us(?:-|$)/.test(lang)) return iso(+b,+a,y);
    fail("non_determine", "Ordre du jour et du mois ambigu.");
  }
  const normalized = s.toLowerCase();
  const dayFirst = /^(\d{1,2}|1er|1ᵉʳ) ([a-zéû]+)\.? (\d{4})$/u.exec(normalized);
  const monthFirst = /^([a-z]+)\.? (\d{1,2}),? (\d{4})$/.exec(normalized);
  if (dayFirst || monthFirst) {
    const name = dayFirst ? dayFirst[2] : monthFirst![1];
    const month = months.get(name);
    if (month) return iso(parseInt(dayFirst ? dayFirst[1] : monthFirst![2],10),month,(dayFirst || monthFirst)![3]);
  }
  return {...dateValue(s), raw};
}
