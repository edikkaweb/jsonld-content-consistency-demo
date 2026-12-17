// Do not infer the reference from the generated pages. Verify the pinned inputs
// before and after the legacy build, then compare the real CLI outputs by file and rule.
import { readFileSync as read, writeFileSync as put, mkdirSync, cpSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
const hash=data=>createHash('sha256').update(data).digest('hex');
const json=file=>JSON.parse(read(file,'utf8'));
const corpus='fixtures/corpus', original='profiles/journal-demo.json';
const pinned='cb06c9a5e8d710836cd022a6ed9eda99e5180d738da871f00be84d333dd46602';
function verify(){
    const files=readdirSync(corpus).filter(n=>n.endsWith('.html')).sort();
    assert.equal(files.length,200);
    assert.equal(hash(Buffer.concat(files.map(n=>read(corpus+'/'+n)))),pinned);
    assert.equal(hash(read('fixtures/oracle.json')),'4167e5c1c06cb8958efe4518b91eea9a38d63ed716dfab26d8eaa0e62e7ddbe6');
    assert.equal(hash(read(original)),'01828676d7cd8452f04836ff248c35374b2583c95b615aedc2e021fc82cef5ad');
    return files;
}
function run(args,expected=0){
    const c=spawnSync(process.execPath,args,{stdio:'inherit'});
    assert.equal(c.status,expected,args[0]+' exit');
}
const files=verify(), changes=json('fixtures/oracle.json').mutations;
run(['scripts/build.mjs']);
verify();
const output='build/pages';
cpSync('dist',output,{recursive:true});
mkdirSync(output+'/results',{recursive:true});
for (const name of [original,'fixtures/oracle.json',...files.map(n=>corpus+'/'+n)]) {
    assert.ok(read(output+'/'+name).equals(read(name)),name);
}
const result=output+'/results/';
put(result+'wrong-marker.json',JSON.stringify({...json(original),marker:'article[data-template="other"]'},null,2)+'\n');
for(const wrong of [false,true]){
    const target=result+(wrong?'unmatched':'matched');
    run(['build/cli.mjs','--root',corpus,'--profile',wrong?result+'wrong-marker.json':original,'--out',target+'.json','--csv',target+'.csv','--strict'],wrong?3:1);
    const r=json(target+'.json'),s=r.summary;
    assert.deepEqual([s.pages,s.concordant,s.differences,s.incomplete],wrong?[200,0,0,200]:[200,188,12,0]);
    assert.equal(r.pages.length,200);
    let flagged=0;
    for(const [i,page] of r.pages.entries()){
        assert.equal(page.file,files[i]);
        assert.equal(page.inputSha256,hash(read(corpus+'/'+page.file)));
        const expected=wrong?[]:changes.find(row=>row.id+'.html'===page.file)?.expectedRules||[];
        const rules=page.findings.filter(f=>f.status==='ecart').map(f=>f.rule_id);
        assert.deepEqual(rules.sort(),[...expected].sort(),page.file);
        flagged+=rules.length;
    }
    assert.equal(flagged,wrong?0:15);
    if(!wrong)assert.equal(s.findings,2000);
}
// A separate, versioned date reader. It is never used for the 200-page benchmark.
run(['scripts/jsonld-dates/build.mjs','build/personal.js']);
run(['scripts/jsonld-dates/series.mjs','build/personal.js',original,result+'dates.json']);
assert.equal(hash(read('build/personal.js')),'c010776e139596bad43b07bfbe00d470a42ee0e0703368a702239b368b257868');
assert.equal(hash(read(result+'dates.json')),'2aef2d8604457b58124d066f296e891086559b76337d4d4fa6a61481888d705d');
cpSync('build/personal.js',output+'/assets/personal.js');
const reports=['matched.json','matched.csv','unmatched.json','unmatched.csv','dates.json','wrong-marker.json'];
put(output+'/SHA256SUMS',[...reports.map(n=>'results/'+n),'assets/personal.js','reference-report.json','fixtures/oracle.json',original,...files.map(n=>corpus+'/'+n)].map(n=>hash(read(output+'/'+n))+'  '+n).join('\n')+'\n');
const {render}=await import('./render.mjs');
for(const lang of ['fr','en'])put(output+(lang==='fr'?'/index.html':'/index-en.html'),render(lang,changes,json(result+'dates.json').stats,pinned));
for(const file of ['evidence.css','links.js'])cpSync('scripts/evidence/'+file,output+'/'+file);
console.log('Verified both 200-page runs and the separate date series in '+output);
