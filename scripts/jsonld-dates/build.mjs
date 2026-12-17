// Run from the root of the unpacked v1.0.0 source after npm ci --ignore-scripts.
// Only the two pinned files are patched, in a disposable copy. The historical build never changes.
import { mkdtempSync, cpSync, copyFileSync, readFileSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join,resolve } from 'node:path';
import assert from 'node:assert/strict';
const {build} = createRequire(resolve('package.json'))('esbuild');
const target=resolve(process.argv[2]||'build/edikka-dates.js');
const root=mkdtempSync(join(tmpdir(),'edikka-dates-'));
try {
    for(const [name,sha] of Object.entries({
        'engine.ts':'179daae7176bad88fdfc9def463d9e8d809219759ce57a38d97b8c44f327a898',
        'types.ts':'b92689b2c282ae13e370cd79105aa61c13f95742e8eca30bd728e604836e3079'
    }))assert.equal(createHash('sha256').update(readFileSync('src/engine/'+name)).digest('hex'),sha);
    cpSync('src',join(root,'src'),{recursive:true});
    copyFileSync('tsconfig.json',join(root,'tsconfig.json'));
    symlinkSync(resolve('node_modules'),join(root,'node_modules'),'dir');
    copyFileSync(new URL('displayed.ts',import.meta.url),join(root,'src/engine/displayed.ts'));
    symlinkSync(resolve('fixtures'),join(root,'fixtures'),'dir');
    execFileSync('patch',['-s','-p1'],{cwd:root,input:readFileSync(new URL('dates.patch',import.meta.url))});
    execFileSync(process.execPath,[resolve('node_modules/typescript/bin/tsc'),'--noEmit'],{cwd:root,stdio:'inherit'});
    const {outputFiles:[compiled]}=await build({absWorkingDir:root,entryPoints:['src/worker.ts'],target:'es2022',
        bundle:true,format:'esm',mainFields:['module','main'],minify:true,write:false,platform:'browser'});
    if (process.argv.includes('--check')) assert.ok(readFileSync(target).equals(compiled.contents),'Rebuild personal dates worker');
    else writeFileSync(target,compiled.contents);
    console.log(target,compiled.contents.length,createHash('sha256').update(compiled.contents).digest('hex'));
} finally {
    rmSync(root,{recursive:true,force:true});
}
