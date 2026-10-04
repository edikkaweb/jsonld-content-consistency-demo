import { analyzeBatch } from "./engine/engine";
import { safeJSON } from "./engine/jsonld";
import { validateProfile } from "./engine/profile";
import { htmlTree, select, textOf, attr } from "./engine/html";
import { LIMITS, fail } from "./engine/types";
self.postMessage({ type: "ready" });
self.onmessage = async (event) => {
  const { id, kind, inputs, profile } = event.data;
  try {
    const p = validateProfile(
      typeof profile === "string" ? safeJSON(profile) : profile,
    );
    if (kind === "preview") {
      const root = htmlTree(inputs[0].html);
      const result = p.rules.map((r) => {
        const scopes = select(root, r.scope);
        const nodes = scopes.length === 1 ? select(scopes[0], r.selector) : [];
        if (
          nodes.length > 1000 ||
          nodes.some((n) => textOf(n).length > LIMITS.valueLength)
        )
          fail(
            "invalide",
            "Limite de prévisualisation dépassée (1 000 valeurs, 100 000 caractères par valeur).",
          );
        return {
          id: r.id,
          label: r.label,
          selector: r.selector,
          scopeCount: scopes.length,
          count: nodes.length,
          values: nodes.map((n) => ({
            text: textOf(n),
            attribute: r.attribute ? attr(n, r.attribute) : null,
          })),
          ambiguous:
            scopes.length !== 1 ||
            (r.cardinality === "one" && nodes.length !== 1),
        };
      });
      self.postMessage({ id, type: "preview", result });
      return;
    }
    const report = await analyzeBatch(inputs, p, (done, total) =>
      self.postMessage({ id, type: "progress", done, total }),
    );
    self.postMessage({ id, type: "report", report });
  } catch (e: any) {
    self.postMessage({
      id,
      type: "error",
      message: e.message,
      status: e.status || "invalide",
    });
  }
};
