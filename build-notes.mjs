import { mkdir, copyFile } from 'node:fs/promises';
import { build } from 'esbuild';
await mkdir('dist',{recursive:true});
for (const file of ['index.html','style.css','script.js','campus-hero.webp','campus-hero-small.webp','rpcau-emblem.webp']) await copyFile(file,'dist/' + file);
await build({entryPoints:['client/notes-auth.mjs'],bundle:true,platform:'browser',format:'esm',target:'es2022',outfile:'dist/notes-auth.js'});
