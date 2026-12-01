import {readFileSync,writeFileSync} from 'node:fs';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const script="'use strict';\n"+['engine.mjs','ui.mjs','app.mjs'].map(p=>read(p).replace(/^import .*\n/gm,'').replace(/^export /gm,'')).join('\n');
const page=read('template.html').replace('/* CSS */',()=>read('style.css')).replace('/* JS */',()=>script.replaceAll('</script','<\\/script'));
writeFileSync(new URL('index.html',import.meta.url),page);
