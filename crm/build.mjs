// Gera api/_lib/crm-core.mjs juntando os módulos do servidor do CRM (mesma ideia do build.mjs
// original da Cloudflare, sem embutir as telas, que a Vercel serve como arquivos estáticos).
// Rodar a partir da raiz do repositório:  node crm/build.mjs
import fs from 'node:fs';
const here=new URL('./',import.meta.url);
const read=f=>fs.readFileSync(new URL(f,here),'utf8');
const out='// ARQUIVO GERADO por crm/build.mjs. Não editar à mão: edite crm/*.mjs e rode node crm/build.mjs.\n'
 +read('store.mjs')+'\n'+read('auth.mjs')+'\n'+read('access.mjs')+'\n'+read('worker.mjs')
 +'\nexport {createStore,projection,mergeView,allFiles};\n';
fs.mkdirSync(new URL('../api/_lib/',here),{recursive:true});
fs.writeFileSync(new URL('../api/_lib/crm-core.mjs',here),out);
console.log('api/_lib/crm-core.mjs gerado ('+out.length+' bytes)');
