# Page & JSON-LD — revue de concordance

**Votre page a changé. Votre JSON-LD aussi ?**

Démonstration Edikka et contrôleur local de gabarits HTML. Deux architectures produisent de vrais documents, relus par le même moteur que vos imports. Dates, auteurs, fils d’Ariane et FAQ sont comparés selon un profil explicite. Concordance ne signifie ni vérité éditoriale, ni conformité Schema.org intégrale, ni éligibilité Google.

## Essayer

[Ouvrir la démonstration publique](https://edikkaweb.github.io/jsonld-content-consistency-demo/) · [Code source](https://github.com/edikkaweb/jsonld-content-consistency-demo)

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

La CI contrôle le projet puis déploie **seulement `dist/`** via GitHub Actions. Configurer auparavant **Settings → Pages → Source → GitHub Actions**. Les fixtures publiées sont entièrement fictives ; aucun import utilisateur n’entre dans le build. Aucun fichier du site Edikka n’est modifié par ce dépôt.

V1 en français. Code sous [MIT](LICENSE), attribution Edikka / Bertrand Morel.

La [version 1.0.0 est archivée sur Zenodo](https://doi.org/10.5281/zenodo.23203463). Ce DOI identifie l’archive. Aucune certification ni validation humaine indépendante n’est revendiquée.

The [Zenodo DOI](https://doi.org/10.5281/zenodo.23203463) identifies the archived release 1.0.0. No certification or independent human validation is claimed.
