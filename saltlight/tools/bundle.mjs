// node tools/bundle.mjs [entry=src/main.js] [out=dist/app.js] [--dev] [--stub]
import {build} from 'esbuild'; import path from 'path';
const a=process.argv.slice(2).filter(x=>!x.startsWith('--')); const entry=a[0]||'src/main.js', out=a[1]||'dist/app.js';
const stub={name:'stub',setup(b){ b.onResolve({filter:/world\/bays\.js$/},()=>({path:path.resolve('world/bays_stub.js')})); }};
await build({entryPoints:[entry],outfile:out,bundle:true,format:'esm',minify:!process.argv.includes('--dev'),target:'es2022',logLevel:'warning',plugins:process.argv.includes('--stub')?[stub]:[]});
console.log('bundled',out);
