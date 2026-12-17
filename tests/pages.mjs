import { chromium,firefox } from 'playwright';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { once } from 'node:events';

const server=spawn(process.execPath,['scripts/serve.mjs','--pages'],{env:{...process.env,PORT:'0'},stdio:['ignore','pipe','inherit']});
try {
    const [startup]=await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Local server exited')})]);
    const root=startup.toString().trim();
    assert.ok(root.startsWith('http://127.0.0.1:'));
    for (const engine of [chromium,firefox]) {
        const browser=await engine.launch();
        try {
            for(const lang of ['fr','en'])for(const js of [true,false]){
                const target=root+(lang==='fr'?'':'index-en.html');
                const page=await browser.newPage({javaScriptEnabled:js,viewport:{width:js?1280:320,height:900}});
                const issues=[];
                page.on('pageerror',err=>issues.push(err.message));
                await page.route('**/*',r=>r.request().url().startsWith(root)?r.continue():r.abort());
                await page.goto(target);
                assert.equal(await page.locator('html').getAttribute('lang'),lang);
                assert.equal(await page.locator('.hit').count(),12);
                assert.equal(await page.locator('.matrix i').count(),200);
                assert.equal(await page.locator('tbody a[href*="#corpus-"]').count(),12);
                const read=await page.evaluate(()=>({
                    overflow:document.documentElement.scrollWidth>innerWidth,
                    broken:[...document.querySelectorAll('a[href^="#"]')].filter(a=>!document.getElementById(a.hash.slice(1))).map(a=>a.hash),
                    files:[...document.links].filter(a=>a.origin===location.origin).map(a=>a.pathname.split('/jsonld-content-consistency-demo/')[1])
                }));
                assert.equal(read.overflow,false);
                assert.deepEqual(read.broken,[]);
                for(const file of read.files)assert.ok(existsSync('build/pages/'+(file||'index.html')),file);
                for(let i=0;i<8;i++){
                    if(js)await page.goto(target+'?scenario=S'+i+'#comprendre');
                    const link=page.locator('#S'+i);
                    const route=lang==='fr'?'/bibliotheque/concordance-json-ld':'/en/library/json-ld-consistency';
                    assert.equal(await link.getAttribute('href'),'https://www.edikka.com'+route+'?scenario='+i+'#experiment');
                    if(js)assert.equal(await link.getAttribute('aria-current'),'true');
                }
                assert.deepEqual(issues,[]);
                console.log(engine.name(),lang,js?'JS':'HTML','OK');
                await page.close();
            }
        }finally{await browser.close()}
    }
}finally{server.kill()}
