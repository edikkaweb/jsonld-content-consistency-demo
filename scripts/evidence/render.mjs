import { createHash } from 'node:crypto';
const root='https://edikkaweb.github.io/jsonld-content-consistency-demo/';
const repo='https://github.com/edikkaweb/jsonld-content-consistency-demo';
const paths=['/bibliotheque/concordance-json-ld','/en/library/json-ld-consistency'];
const proof='https://doi.org/10.5281/zenodo.23203463';
const ids=['1','6','2','3','4','5','7','0'];
const cases=[
 ['Version d’origine','Original version'],['Date de révision','Revision date'],['Déploiement','Deployment'],
 ['Signature','Byline'],['Réponse de la FAQ','FAQ answer'],['Fil d’Ariane','Breadcrumbs'],['Deux dates fausses','Two incorrect dates'],['Cache','Cached version']
];
export function render(lang,changes,stats,pinned) {
 const en=lang==='en', t=(fr,english)=>en?english:fr, lab='https://www.edikka.com'+paths[Number(en)];
 const url=root+(en?'index-en.html':'');
 const title=t('HTML et JSON-LD sur 200 pages · Résultats Edikka','HTML and JSON-LD across 200 pages · Edikka results');
 const desc=t('Sur 200 pages fictives, le moteur trouve 12 pages modifiées. Avec un mauvais repère, il ne vérifie aucune page. Consultez les fichiers et refaites le test.', 'An HTML and JSON-LD check finds all 12 changed pages in a set of 200. With the wrong marker it checks none. Explore the results and rerun both tests.');
 const labels={date:t('Date de révision','Revision date'),author:t('Auteur','Author'),faq:'FAQ',breadcrumb:t('Fil d’Ariane','Breadcrumbs')};
 const runs=changes.slice().sort((a,b)=>a.id.localeCompare(b.id));
 const nums=runs.map(m=>m.id.slice(-3));
 const tiles=Array.from({length:200},(_,i)=>nums.includes(String(i+1).padStart(3,'0'))?'<i class="hit"></i>':'<i></i>').join('');
 const rows=runs.map(m=>{
   const n=m.id.slice(-3);
   return '<tr id="page-'+n+'"><th scope="row"><a href="#page-'+n+'">'+n+'</a></th><td>'+labels[m.category]+'</td><td>'+m.expectedRules.length+'</td><td><a href="'+lab+'#corpus-'+n+'">'+t('Rejouer','Replay')+' '+n+'</a></td></tr>';
 }).join('');
 const data={'@context':'https://schema.org','@type':'Dataset','name':title,'description':desc,'url':url,'inLanguage':lang,
    creator:{'@type':'Organization',name:'Edikka',url:'https://www.edikka.com/'},isBasedOn:proof,
    distribution:['matched','unmatched'].flatMap(id=>['json','csv'].map(ext=>({'@type':'DataDownload',name:id+' · '+ext.toUpperCase(),encodingFormat:ext==='csv'?'text/csv':'application/json',contentUrl:root+'results/'+id+'.'+ext})))};
 const files=(id,label)=>'<p class="files">'+label+' <a download href="results/'+id+'.json" aria-label="'+label+' (JSON)">JSON</a> <a download href="results/'+id+'.csv" aria-label="'+label+' (CSV)">CSV</a></p>';
 const datasetHash=createHash('sha256').update(JSON.stringify(data)).digest('base64');
 return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'sha256-${datasetHash}'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'">
<link rel="icon" href="assets/icon.svg" type="image/svg+xml">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="fr" href="${root}">
<link rel="alternate" hreflang="en" href="${root}index-en.html">
<link rel="alternate" hreflang="x-default" href="${root}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
<link rel="stylesheet" href="evidence.css">
<script type="application/ld+json">${JSON.stringify(data)}</script>
<script defer src="links.js"></script>
</head>
<body>
<a class="skip" href="#main">${t('Aller aux résultats','Skip to results')}</a>
<header><strong>Edikka<span>.</span></strong><span>HTML &amp; JSON-LD</span><nav aria-label="${t('Navigation','Navigation')}">
<a href="#methode">${t('Méthode','Method')}</a>
<a href="${repo}">${t('Code source','Source code')}</a>
<a lang="${t('en','fr')}" hreflang="${t('en','fr')}" id="language" href="${t('index-en.html','./')}">${t('English','Français')}</a></nav></header>
<main id="main">
<div class="hero">
<div>
<p class="label">${t('Labo Edikka · Résultats','Edikka Lab · Results')}</p>
<h1>${t('12 pages modifiées.<br><em>15 écarts détectés.</em>','12 pages changed.<br><em>15 mismatches.</em>')}</h1>
<p class="lead">${t('Avec un mauvais repère, le moteur annonce zéro écart. Les 12 modifications sont toujours là. Cette fois, il n’a pu vérifier aucune des 200 pages.','With the wrong marker, the engine reports zero mismatches. All 12 changes are still there. This time it could not check any of the 200 pages.')}</p>
<div class="actions"><a class="btn" href="${lab}#experiment">${t('Essayer sur Edikka','Try the Edikka lab')}</a><a href="#results">${t('Examiner les preuves','View the evidence')}</a></div>
</div>
<figure><figcaption>${t('Les mêmes 200 pages','The same 200 pages')} <span>v1.0.0</span></figcaption>
<div class="matrix" aria-hidden="true">${tiles}</div>
<p class="key"><span>${t('188 en accord','188 matches')}</span><span>${t('12 en écart','12 mismatches')}</span></p>
<div class="readout"><span>${t('Repère adapté','Correct marker')} <code>journal-v1</code></span><strong>200 / 200</strong></div>
<div class="readout"><span>${t('Mauvais repère · contrôle incomplet','Wrong marker · check incomplete')} <code>other</code></span><strong>0 / 200</strong></div>
<p class="note">${t('Pages vérifiées pour chaque repère. La carte montre le premier essai.','Pages checked with each marker. The map shows the first run.')}</p>
</figure>
</div>
<section id="results"><div><p class="label">01 / ${t('Les preuves','Evidence')}</p>
<h2>${t('Pourquoi 15 écarts sur 12 pages ?', 'Why 15 mismatches on 12 pages?')}</h2>
<p>${t('Chaque page modifiée contient une seule valeur changée dans le JSON-LD. Sur les trois pages où le nom de l’auteur change, le moteur signale deux écarts. Le nom diffère et il ne peut plus le relier à l’URL du profil. L’URL reste identique.', 'Each changed page has a single edited JSON-LD value. On the three pages where the author changes, the engine flags two issues. The name differs and the engine can no longer pair it with the profile URL. The URL itself is unchanged.')}</p>
<div id="proof"><h3>${t('Page 023 · La signature','Page 023 · The byline')}</h3>
<dl><div><dt>HTML</dt><dd>Élise Marceau</dd></div><div><dt>JSON-LD</dt><dd>Hugo Delmas</dd></div></dl>
<a href="${repo}/blob/86420a7b5e42cadcd03b4a95934eafcbb71ad70e/fixtures/corpus/article-023.html">${t('Lire le fichier source','Inspect the source file')}</a>
</div>
<p>${t('Les 188 témoins utilisent un seul gabarit. On ne peut pas en déduire un taux de fausses alertes sur le Web.', 'All 188 controls share one template. This test cannot estimate the web-wide false alarm rate.')}</p></div>
<div><table><caption>${t('Les 12 modifications prévues et retrouvées','The 12 expected changes, all detected')}</caption>
<thead><tr><th>Page</th><th>${t('Champ','Field')}</th><th>${t('Écarts','Findings')}</th><th>Edikka</th></tr></thead>
<tbody>${rows}</tbody></table>
<p class="note">${t('Le numéro donne un lien stable vers la ligne. Le rejeu ouvre la page sur Edikka.','Page numbers link to individual rows. Replay opens that page in the Edikka lab.')}</p></div></section>
<section id="methode"><div><p class="label">02 / ${t('Méthode','Method')}</p>
<h2>${t('Rejouer les deux contrôles','Reproduce both checks')}</h2>
<p>${t('Le premier profil cible','The first profile selects')} <code>article[data-template="journal-v1"]</code>. ${t('Le second remplace seulement','The second replaces only')} <code>journal-v1</code> ${t('par','with')} <code>other</code>. ${t('Les 200 contrôles restent alors incomplets.','All 200 checks are then incomplete.')}</p>
<p><a href="${repo}/blob/main/METHOD.md">${t('Lire le protocole','Read the protocol (French)')}</a> · <a href="${proof}">${t('Archive originale','Original archive')} v1.0.0</a></p>
<p>${t('Dans le dépôt, avec Node.js 22.12 ou plus récent','From the repository with Node.js 22.12 or later')}</p>
<pre><code>npm ci &amp;&amp; npm run evidence</code></pre>
<p class="note">${t('La commande vérifie les empreintes, les codes de sortie 1 et 3 en mode strict et les écarts attendus pour chaque fichier. Les horodatages des rapports dépendent de l’exécution.', 'The command verifies the hashes, strict exit codes 1 and 3, and expected findings per file. Report timestamps vary with each run.')}</p></div>
<div id="report"><h3>${t('Rapports du moteur','Engine reports')}</h3>
${files('matched',t('Repère adapté','Correct marker'))}
${files('unmatched',t('Mauvais repère','Wrong marker'))}
<p><a href="fixtures/oracle.json">${t('Modifications prévues','Expected changes')}</a> · <a href="profiles/journal-demo.json">${t('Profil initial','Original profile')}</a> · <a href="results/wrong-marker.json">${t('Profil modifié','Changed profile')}</a></p>
<p class="note">${t('Les fichiers sont en français. Le DOI concerne uniquement l’archive de la version 1.0.0.','The data files are in French. The DOI only covers the original v1.0.0 archive.')}</p>
<details><summary>${t('Vérifier les empreintes SHA-256','Verify SHA-256 checksums')}</summary>
<p>${t('Les 200 fichiers HTML concaténés dans l’ordre des noms, sans séparateur','All 200 HTML documents concatenated in filename order without separators')}</p>
<code>${pinned}</code><p><a download href="SHA256SUMS">${t('Empreintes des fichiers','Download individual checksums')}</a></p>
</details></div></section>
<section id="dates"><div><p class="label">03 / ${t('Contrôle complémentaire','Additional check')}</p>
<h2>${t('Une date masquée compte-t-elle ?', 'Does a hidden date count?')}</h2>
<p>${t('Si le HTML masque la date, le résultat reste indéterminé même quand l’attribut datetime correspond au JSON-LD. Cette lecture statique ne vérifie pas les feuilles de style externes.', 'When the HTML hides a date, the result stays undetermined even if the datetime attribute matches the JSON-LD. This source check cannot evaluate external stylesheets.')}</p></div>
<div><h3>${t('Une série distincte de','A separate series of')} ${stats.total} ${t('cas FR et EN','French and English cases')}</h3>
<p>${t('Le lecteur de dates d’Edikka (1.0.1+edikka.1) a retrouvé les 14 accords et les 8 écarts attendus. Les 14 cas indéterminés et 4 dates impossibles restent à part. 21 pages déclarent le français, 18 l’anglais et une ne précise aucune langue. Ces tests internes ne constituent pas une validation indépendante.', 'The Edikka date reader (1.0.1+edikka.1) found all 14 expected matches and 8 expected mismatches. We count 14 inconclusive cases and 4 impossible dates separately. 21 pages declare French, 18 declare English and one declares neither. These internal tests do not constitute independent validation.')}</p>
<a download href="results/dates.json">${t('Comparer les attentes aux résultats (JSON)','Compare expected and observed results (JSON)')}</a></div></section>
<section id="comprendre"><div><p class="label">04 / ${t('Le labo','The lab')}</p>
<h2>${t('Les huit cas sur Edikka','Eight cases on Edikka')}</h2>
<p>${t('Les identifiants historiques sont conservés. Dans le cas S5 adapté pour l’exercice, le fil d’Ariane de la page doit être corrigé. Les fichiers d’origine sont inchangés.', 'Original case IDs are preserved. In the adapted exercise S5, the breadcrumb on the page needs fixing. The original files are unchanged.')}</p>
<p id="gabarits"><a class="btn" href="${lab}?mode=files#experiment">${t('Tester mon HTML sur Edikka','Test my HTML on Edikka')}</a></p></div>
<div><ol>${ids.map(id=>'<li><a id="S'+id+'" href="'+lab+'?scenario='+id+'#experiment"><span>S'+id+'</span> '+cases[id][Number(en)]+'</a></li>').join('')}</ol>
<a href="reference-report.json">${t('Rapport historique S1 · deux documents','Historical S1 report · two documents')} (JSON)</a></div></section>
</main><footer><strong>Edikka</strong> <a href="${repo}/blob/main/LICENSE">${t('Licence MIT','MIT licence')}</a> <a href="#main">${t('Haut de page','Back to top')}</a></footer>
</body></html>`;
}
