// Fixed expectations authored separately from the personal-date worker.
// This is a regression series, not an estimate of accuracy across the web.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const [worker,profilePath,output,option] = process.argv.slice(2);
const sha = value=>createHash('sha256').update(value).digest('hex');
const day='2026-10-02', previous='2026-10-01';
const scenarios = {
    concordant:[
        ['fr','<time class="modified">1ᵉʳ octobre 2026</time>',previous],
        ['en','<span class="modified">Updated on 2 October 2026</span>'],
        ['fr','<time class="modified">02/10/2026</time>'],
        ['fr','<p>Révision <span class="modified">2 oct. 2026</span></p>'],
        ['fr','<div class="modified">Mis à jour le <b>2 octobre 2026</b></div>'],
        ['fr','<time class="modified" datetime="2026-10-02">2 oct. 2026</time>'],
        ['en','<header><time class="modified">October 2, 2026</time></header>'],
        ['en','<article><p class="modified">Last updated on 2 Oct 2026</p></article>'],
        ['en-GB','<p lang="fr"><time class="modified">02/10/2026</time></p>'],
        ['en-US','<footer class="modified">10/02/2026</footer>'],
        ['fr','<dl><dt>Révision</dt><dd class="modified">2 octobre 2026</dd></dl>','2026-10-01T22:30:00Z'],
        ['en','<time class="modified" aria-hidden="true">2 October 2026</time>'],
        ['fr','<time class="modified" datetime="2026-10-02">2026-10-02</time>'],
        ['en','<div><span class="modified">Updated: Oct. 2, 2026</span><span hidden>yesterday</span></div>']
    ],
    ecart:[
        ['fr','<time class="modified" datetime="2026-10-02">1er octobre 2026</time>'],
        ['fr','<time class="modified" datetime="2026-10-01">2 oct. 2026</time>'],
        ['fr','<p class="modified">Mis à jour le 2 octobre 2026</p>',previous],
        ['fr','<div class="modified">10/02/2026</div>'],
        ['en-US','<span class="modified">02/10/2026</span>'],
        ['en-GB','<time class="modified">02/10/2026</time>',previous],
        ['en','<div class="modified">October 2, 2026</div>','2026-10-02T23:00:00Z'],
        ['en','<p class="modified">Updated <b>1 Oct 2026</b></p>']
    ],
    non_determine:[
        ['fr','<time class="modified">Publié le 2 octobre 2026</time>'],
        ['en','<time class="modified">Published on October 2, 2026</time>'],
        ['fr','<time class="modified"><span hidden>2 octobre 2026</span></time>'],
        ['','<span class="modified">02/10/2026</span>'],
        ['fr','<time class="modified" hidden datetime="2026-10-02">2026-10-02</time>'],
        ['en','<div hidden><time class="modified">2026-10-02</time></div>'],
        ['fr','<time class="modified" style="display:none">2 octobre 2026</time>'],
        ['en','<div style="DISPLAY: none !important;"><span class="modified">2 October 2026</span></div>'],
        ['fr','<p class="modified"><span style="visibility:hidden">2 oct. 2026</span></p>'],
        ['fr','<time class="modified" datetime="2026-10-02"></time>'],
        ['en','<span class="modified">02/10/2026</span>'],
        ['fr','<p class="modified">1 et 2 octobre 2026</p>'],
        ['en','<footer>Updated today</footer>'],
        ['fr','<time class="modified">2026-10-02</time><time class="modified">2026-10-02</time>']
    ],
    invalide:[
        ['fr','<span class="modified">02/13/2026</span>'],
        ['en','<time class="modified">2026-02-00</time>'],
        ['fr','<span class="modified">31 février 2026</span>'],
        ['en','<p class="modified">29 February 2026</p>']
    ]
};
const items=Object.entries(scenarios).flatMap(([expected,list])=>list.map(([lang,fragment,date=day])=>({lang,expected,fragment,date})));
const inputs=items.map(({lang,fragment,date},i)=>{
    const ld={'@context':'https://schema.org','@type':'Article',datePublished:'2026-01-01',dateModified:date};
    return {name:'date-'+String(i+1).padStart(2,'0')+'.html',mode:'html_source',provenance:'Edikka dates 1',
        html:'<!doctype html><html'+(lang?' lang="'+lang+'"':'')+'><head><title>Article</title><script type="application/ld+json">'+JSON.stringify(ld)+'</script></head><body>'+fragment+'</body></html>'};
});
const sample=JSON.parse(readFileSync(profilePath));
const rule=sample.rules.find(r=>r.id==='modified');
const profile={schemaVersion:'1.0',id:'edikka-html',version:'1.0.0',language:'fr',timezone:'Europe/Paris',marker:'body',
    rules:[{...rule,selector:'.modified',label:'dateModified',scope:'body',entity:{types:rule.entity.types,by:'unique'}}]};
let report;
globalThis.self={postMessage:m=>{if(m.type==='report')report=m.report; if(m.type==='error')throw new Error(m.message)}};
await import(pathToFileURL(resolve(worker)));
await self.onmessage({data:{id:1,kind:'analyze',inputs,profile}});
assert.equal(report.pages.length,items.length);
const results=report.pages.map((p,i)=>{
    const row=p.findings.find(f=>f.rule_id==='modified');
    assert.equal(p.inputSha256,sha(inputs[i].html));
    const {lang,expected}=items[i];
    return {file:p.file,lang,expected,observed:row.status,sha256:p.inputSha256,html:inputs[i].html};
});
const count=(expected,observed)=>results.filter(r=>r.expected===expected && r.observed===observed).length;
const stats={total:items.length,matched:count('concordant','concordant'),flagged:count('ecart','ecart'),
    undetermined:count('non_determine','non_determine'),invalid:count('invalide','invalide'),
    falseAlarms:count('concordant','ecart'),missed:count('ecart','concordant')};
assert.deepEqual(stats,{total:40,matched:14,flagged:8,undetermined:14,invalid:4,falseAlarms:0,missed:0});
assert.equal(report.versions.engine,'1.0.1+edikka.1');
console.log(report.versions.engine,stats);
assert.deepEqual(results.filter(item=>item.expected!==item.observed),[]);
const result=JSON.stringify({series:'edikka-displayed-dates-1',engine:report.versions.engine,workerSha256:sha(readFileSync(worker)),profile,stats,results},null,2)+'\n';
if(option==='--check') assert.equal(readFileSync(output,'utf8'),result);
else writeFileSync(output,result);
