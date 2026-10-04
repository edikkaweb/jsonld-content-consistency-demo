# Textes d’intégration préparés — non appliqués à Edikka

Proposition FR pour la V1 française. La traduction et la publication sur les parcours FR/EN du site constituent un lot ultérieur explicitement autorisé.

## Insight Données structurées SEO/GEO

Emplacement : après le passage consacré à la concordance ou à « Maintenir une chaîne CMS → gabarit → page servie ».

**Votre page a changé. Votre JSON-LD aussi ?**

Une révision peut atteindre la page sans atteindre son balisage. Dans cette démonstration, deux gabarits produisent le même article fictif, à partir de saisies séparées ou d’un enregistrement éditorial commun. Modifiez une date, un auteur, une réponse FAQ ou une rubrique, puis examinez les valeurs réellement extraites. Un cas de cache désynchronisé et un cas de date commune erronée montrent aussi les limites de l’architecture.

Le contrôleur permet ensuite de déclarer les sélecteurs de votre gabarit, d’examiner plusieurs fichiers HTML localement et d’exporter les preuves. Il établit une concordance selon ce profil ; il ne certifie ni l’exactitude du contenu, ni l’éligibilité Google, ni un effet SEO/GEO.

Liens proposés, à vérifier au moment de l’intégration :

- **Démonstration et contrôle local** : `https://edikkaweb.github.io/jsonld-content-consistency-demo/`.
- **Code et commande locale** : `https://github.com/edikkaweb/jsonld-content-consistency-demo`.
- **Protocole et limites** : `https://github.com/edikkaweb/jsonld-content-consistency-demo/blob/main/METHOD.md`.

## Carte de bibliothèque

**Page & JSON-LD — revue de concordance**

**Ce qu’on observe.** Un JSON valide peut décrire une ancienne version de la page. Une source commune réduit la duplication, mais un cache décalé recrée l’écart ; deux valeurs égales peuvent aussi partager une erreur.

Huit scénarios fictifs, un profil de gabarit réutilisable et un contrôle par lot exécuté localement. Dates, auteurs, FAQ et fils d’Ariane, avec preuves par champ et exports JSON/CSV. Corpus reproductible de 200 pages : 12 mutations connues, 188 témoins.

Boutons discrets : « Essayer la démonstration » / « Code et CLI » / « Lire le protocole ». Si les liens externes s’ouvrent dans un autre onglet, annoncer « nouvel onglet » dans le libellé accessible et utiliser `rel="noopener"`.

Aucun compteur d’instrument, édition d’archive, DOI, référencement au sitemap ou affirmation de publication Edikka n’est modifié par ce document.
