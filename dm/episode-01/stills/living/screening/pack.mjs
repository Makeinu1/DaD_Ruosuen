import { readFileSync as read, writeFileSync as write } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
const [out] = process.argv.slice(2).map(p=>resolve(p));
if (!out) throw Error('node pack.mjs <output.html>');
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const source = p=>read(p,'utf8');
const {items}=JSON.parse(source('../manifest.json'));
const data={};
function add(id, path, sha, size){
 const bytes=read(path);
 if(sha && (bytes.length!==size || createHash('sha256').update(bytes).digest('hex')!==sha)) throw Error(path);
 data[id]='data:image/webp;base64,'+bytes.toString('base64');
}
for(const i of items){
 const id=i.file.split('/').pop().replace('.webp','');
 if(!['007v','008','009v','012v','017','027'].includes(id.split('_')[0])&&!id.startsWith('L_moss_'))
   if(!id.includes('_K_')||/^([0-9]+_K_(awning_b|eng_3|walker|skiff|rotor_a40|counterweight|petal))$/.test(id))
   add(id,'../'+i.file.split('/living/')[1],i.webp_sha256,i.webp_bytes);
}
add('017_reference','../../../../npcs/raul/raul-reference-20261130.webp','a6336e3a990aeec0e0c5ef161d3196d43601b647110d6c279ff2396c7684db51',284120);
const newArt=JSON.parse(source('art/manifest.json'));
for(const rec of newArt)add(rec.id,'art/'+rec.id+'.webp',rec.webp.sha256,rec.webp.bytes);
const code='const images='+JSON.stringify(data)+';\n'+source('paint.js')+source('hoist.js')+source('living.js')+source('moss.js')+source('stage.js')+source('desk.js');
write(out,source('frame.html').replace('/*BUNDLE*/',()=>code));
console.log(Object.keys(data).length,'verified',out);
