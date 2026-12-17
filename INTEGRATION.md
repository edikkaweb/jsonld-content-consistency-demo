# Edikka et GitHub · Edikka and GitHub

| Langue / Language | Expérience / Experiment | Preuves / Evidence |
| --- | --- | --- |
| Français | [Comparer ma page](https://www.edikka.com/bibliotheque/concordance-json-ld#experiment) | [Reproduire](https://edikkaweb.github.io/jsonld-content-consistency-demo/#methode) |
| English | [Compare my page](https://www.edikka.com/en/library/json-ld-consistency#experiment) | [Reproduce](https://edikkaweb.github.io/jsonld-content-consistency-demo/index-en.html#methode) |

Les anciens liens `?scenario=S0#comprendre` à `?scenario=S7#comprendre` désignent les identifiants, indépendamment de l’ordre des huit cas. Les pages de preuves donnent les huit destinations en HTML. Avec JavaScript, l’entrée demandée est mise en évidence. Les ancres `#gabarits`, `#methode` et le rapport S1 sont conservés.

The eight original case IDs remain stable regardless of teaching order. The evidence pages list all eight links without JavaScript and highlight the selected case when scripts are available. The original form, method anchors and S1 report remain reachable. See the [README](README.md) for reproduction instructions and differences between the historical and teaching variants.

## Archive de la première intégration · 4 octobre 2026


La démonstration est intégrée aux parcours français et anglais d’Edikka, après autorisation distincte de publication. L’application et sa documentation restent en français ; cette langue est annoncée sur les entrées anglaises.

- [Bibliothèque FR](https://www.edikka.com/bibliotheque#github-lab) et [bibliothèque EN](https://www.edikka.com/en/library#github-lab).
- [Insight FR](https://www.edikka.com/insights/seo/donnees-structurees-seo-geo#jsonld-concordance-demo) et [Insight EN](https://www.edikka.com/en/insights/seo/structured-data-seo-geo#jsonld-concordance-demo).

Les textes ci-dessous gardent la proposition éditoriale initiale. La version publiée utilise les composants existants du laboratoire et place l’encart en entrée du contenu de l’Insight.

## Insight Données structurées SEO/GEO

Emplacement : après le passage consacré à la concordance ou à « Maintenir une chaîne CMS → gabarit → page servie ».

**Votre page a changé. Votre JSON-LD aussi ?**

Une révision peut atteindre la page sans atteindre son balisage. Dans cette démonstration, deux gabarits produisent le même article fictif, à partir de saisies séparées ou d’un enregistrement éditorial commun. Modifiez une date, un auteur, une réponse FAQ ou une rubrique, puis examinez les valeurs réellement extraites. Un cas de cache désynchronisé et un cas de date commune erronée montrent aussi les limites de l’architecture.

Le contrôleur permet ensuite de déclarer les sélecteurs de votre gabarit, d’examiner plusieurs fichiers HTML localement et d’exporter les preuves. Il établit une concordance selon ce profil ; il ne certifie ni l’exactitude du contenu, ni l’éligibilité Google, ni un effet SEO/GEO.

Destinations publiées :

- **Démonstration et contrôle local** : `https://edikkaweb.github.io/jsonld-content-consistency-demo/`.
- **Code et commande locale** : `https://github.com/edikkaweb/jsonld-content-consistency-demo`.
- **Protocole et limites** : `https://github.com/edikkaweb/jsonld-content-consistency-demo/blob/main/METHOD.md`.

## Carte de bibliothèque

**Page & JSON-LD — revue de concordance**

**Ce qu’on observe.** Un JSON valide peut décrire une ancienne version de la page. Une source commune réduit la duplication, mais un cache décalé recrée l’écart ; deux valeurs égales peuvent aussi partager une erreur.

Huit scénarios fictifs, un profil de gabarit réutilisable et un contrôle par lot exécuté localement. Dates, auteurs, FAQ et fils d’Ariane, avec preuves par champ et exports JSON/CSV. Corpus reproductible de 200 pages : 12 mutations connues, 188 témoins.

Boutons discrets : « Essayer la démonstration » / « Code et CLI » / « Lire le protocole ». Si les liens externes s’ouvrent dans un autre onglet, annoncer « nouvel onglet » dans le libellé accessible et utiliser `rel="noopener"`.

Cette intégration ajoute une huitième expérience au laboratoire. Elle ne crée pas un nouvel instrument versionné : compteurs d’instruments, éditions d’archives et DOI sont conservés. Les nouvelles entrées réutilisent les URL existantes d’Edikka.
