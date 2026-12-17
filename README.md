# HTML et JSON-LD · HTML and JSON-LD

[**Essayer le labo Edikka en français**](https://www.edikka.com/bibliotheque/concordance-json-ld#experiment) · [**Try the Edikka lab in English**](https://www.edikka.com/en/library/json-ld-consistency#experiment)

[Consulter les preuves en français](https://edikkaweb.github.io/jsonld-content-consistency-demo/#results) · [Explore the evidence in English](https://edikkaweb.github.io/jsonld-content-consistency-demo/index-en.html#results)

## Pourquoi 15 écarts sur 12 pages ?

Nous avons modifié une seule valeur du JSON-LD dans chacune des 12 pages. Sur la [page 023](https://edikkaweb.github.io/jsonld-content-consistency-demo/#page-023), le lecteur voit **Élise Marceau** et le code indique **Hugo Delmas**. Le nom diffère et le rapprochement du nom avec l’URL échoue. L’URL est restée identique. Ce double constat se produit pour les trois changements d’auteur.

Un repère adapté retrouve les 12 pages modifiées parmi 200. Un mauvais repère donne zéro écart car aucune page n’est vérifiable. Les 188 témoins suivent un seul gabarit français. La [série complémentaire de 40 exemples de dates](https://edikkaweb.github.io/jsonld-content-consistency-demo/#dates) porte sur le lecteur de dates 1.0.1+edikka.1, en dehors du corpus 1.0.0. Aucune de ces séries ne mesure la fiabilité du moteur sur le Web.

## Why 15 mismatches on 12 pages?

Each of the 12 edited pages contains one changed JSON-LD value. [Page 023](https://edikkaweb.github.io/jsonld-content-consistency-demo/index-en.html#page-023) says **Élise Marceau** in HTML and **Hugo Delmas** in JSON-LD. The name differs and matching it to the profile URL also fails, even though the URL is unchanged. This happens for all three author changes.

The matching profile finds all 12 changed pages out of 200. The wrong marker yields zero mismatches because no page can be checked. All 188 controls share one French template. A [separate 40-example date series](https://edikkaweb.github.io/jsonld-content-consistency-demo/index-en.html#dates) exercises the date reader for user files (1.0.1+edikka.1). Neither series estimates performance on the wider web.

## Reproduire les preuves · Reproduce the results

Node.js 22.12+ · depuis la racine du dépôt / from the repository root

```sh
npm ci && npm run evidence
```

La commande vérifie l’empreinte des entrées avant et après génération, puis exécute deux fois la CLI en mode strict. Les codes **1** (écarts) et **3** (incomplets) sont attendus. Elle compare fichier par fichier les règles observées aux attentes de [fixtures/oracle.json](fixtures/oracle.json). Les rapports JSON et CSV sont sous `build/pages/results/`. Les horodatages des rapports peuvent varier. Pour consulter les pages en local, lancer `npm run preview:pages`.

The command checks input hashes before and after generation, runs the CLI twice in strict mode and checks each file and rule against the expected changes. Exit codes **1** (mismatches) and **3** (incomplete checks) are expected. Open the JSON and CSV reports in `build/pages/results/` or run `npm run preview:pages`. Report timestamps can vary. The archived [1.0.0 release](https://doi.org/10.5281/zenodo.23203463) covers the original experiment. The additional tests are internal regression checks.

The original French simulator is still available locally with `npm run preview` after building. Open [the local server](http://127.0.0.1:4185/jsonld-content-consistency-demo/). Its S5 example demonstrates a stale JSON-LD breadcrumb. The adapted exercise on Edikka reverses the mismatch, so the HTML needs fixing.

## Démonstration historique en local

La démo d’origine en français reste dans `dist/`. Son cas S5 montre le fil d’Ariane périmé dans le JSON-LD. La variante pédagogique sur Edikka inverse cet écart pour faire corriger la page. Deux architectures produisent des fichiers HTML que le moteur relit avec un profil explicite. L’accord ne garantit ni la vérité éditoriale, ni une conformité Schema.org complète, ni un résultat enrichi dans Google.

```sh
npm ci
npm test
npm run check
npm run preview
```

Node.js ≥ 22.12.0. Ouvrir `http://127.0.0.1:4185/jsonld-content-consistency-demo/`. Le build est dans `dist/`, autonome et sans CDN. Pour héberger sous un autre dossier, conserver les chemins relatifs. Ne pas ouvrir `index.html` avec `file://` : les workers ES modules demandent un serveur HTTP(S).

## Votre premier contrôle

1. Dans **Mes gabarits**, importer une page HTML exportée depuis votre CMS, ou choisir « Essayer sur une page fictive ».
2. Déclarer le marqueur du gabarit, l’URL de page, le mode de sélection de l’article et les sélecteurs de chaque champ. Ouvrir les sous-sélecteurs si votre HTML diffère de l’exemple.
3. Prévisualiser : lire les valeurs effectivement trouvées. Zéro correspondance et sélection multiple ne sont pas des réussites.
4. Sauvegarder volontairement le profil JSON, puis importer les autres pages du même gabarit et lancer le lot.
5. Consulter les écarts et contrôles incomplets, ouvrir leurs preuves, exporter le JSON complet ou le CSV. Tout changement de données ou de profil invalide le rapport précédent.

Le bouton « Charger le corpus de 200 pages » utilise des pages fictives incluses dans l’application. Il ne récupère aucun site. La limite de date de référence du profil d’exemple est **2026-10-15** : adaptez-la explicitement dans le JSON pour un autre usage. Un profil se configure, il ne devine pas votre CMS.

## Commande locale

```sh
# Générer la CLI et les fixtures
npm run build

# Corpus : code 1 attendu, car 12 pages contiennent volontairement des écarts
node build/cli.mjs --root fixtures/corpus --profile profiles/journal-demo.json \
  --out rapport.json --csv constats.csv --delimiter ';' --strict

# Vos fichiers, sans navigation ni collecte distante
node build/cli.mjs --root ./mes-pages --profile ./mon-profil.json --out rapport.json

# Métadonnées déclarées par fichier
node build/cli.mjs --root ./mes-pages --manifest ./lot.json \
  --profile ./mon-profil.json --out rapport.json --strict
```

Exemple `lot.json` :

```json
[
  {
    "file": "article.html",
    "mode": "dom_snapshot",
    "referenceUrl": "https://atelier.example/journal/assistance",
    "capturedAt": "2026-10-04T10:00:00+02:00",
    "provenance": "Export manuel du DOM après chargement du composant"
  }
]
```

Les chemins du manifeste sont relatifs à `--root`. Les symlinks qui en sortent sont refusés. La CLI lit seulement des fichiers locaux. `--help` détaille les options.

| Code | Sens                                                                                           |
| ---- | ---------------------------------------------------------------------------------------------- |
| 0    | Aucun écart détecté ; le rapport peut encore contenir des contrôles incomplets en mode normal. |
| 1    | Au moins un écart détecté.                                                                     |
| 2    | Erreur d’usage, de configuration ou d’exécution du lot.                                        |
| 3    | Mode strict : au moins un contrôle attendu est incomplet, même si des écarts existent aussi.   |

Une entrée HTML invalide au sein d’un lot devient un constat `invalide` dans son rapport ; le mode strict renvoie 3. Un profil invalide empêche le lot et renvoie 2. Pour une CI, **utiliser `--strict` et lire le JSON**, pas seulement le code 0.

## Reproduction et fichiers

- [Méthode](METHOD.md) : périmètre, normalisations et limites.
- [Profils](PROFILES.md) : configuration illustrée et schéma.
- [Tests](TESTING.md) : commandes, résultats observés et limites d’accessibilité.
- [Sources datées](SOURCES.md), [changements](CHANGELOG.md), [intégration Edikka FR/EN](INTEGRATION.md).
- `src/engine/` : parsing HTML/JSON, résolution, sélection, dates, comparaison et rapports.
- `src/demo.ts` : enregistrements éditoriaux et générateurs distincts HTML / JSON-LD, S0–S7.
- `fixtures/oracle.json` : attentes écrites indépendamment du moteur ; `src/generate.ts` produit les fixtures.
- `src/worker.ts` : analyse locale en worker ; `src/cli.ts` : même moteur dans Node.
- `scripts/profile-schema.mjs` : source du JSON Schema ; validateur statique généré au build, sans `eval` dans le navigateur.
- `src/index.html` et `public/assets/style.css` : page et design. Le résumé S1 initial est calculé par le moteur au build.

## Confidentialité et publication

Aucun compte, backend, télémétrie, API d’IA ni stockage persistant des imports. Les ressources publiques de l’application et le worker sont chargés initialement ; les URL contenues dans un import ne sont jamais visitées. Les exports peuvent contenir les extraits de vos fichiers : choisissez leur destination de partage vous-même.

La CI vérifie les deux séries et la démo historique. GitHub Actions publie uniquement les preuves bilingues et les fichiers associés de `build/pages/`. Configurer auparavant **Settings → Pages → Source → GitHub Actions**. Les fixtures publiées sont entièrement fictives ; aucun import utilisateur n’entre dans le build. Aucun fichier du site Edikka n’est modifié par ce dépôt.

Démonstration historique en français, preuves en français et en anglais. Code sous [MIT](LICENSE), attribution Edikka / Bertrand Morel.

La [version 1.0.0 est archivée sur Zenodo](https://doi.org/10.5281/zenodo.23203463). Ce DOI identifie l’archive. Aucune certification ni validation humaine indépendante n’est revendiquée.

The [Zenodo DOI](https://doi.org/10.5281/zenodo.23203463) identifies the archived release 1.0.0. No certification or independent human validation is claimed.
