const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname,'../dm/episode-01');
const read = p=>fs.readFileSync(path.join(root,p));
const register = JSON.parse(read('stills/asset-register.json'));
const media = JSON.parse(read('session-console/data/episode01-data.json')).mediaItems;
const manifest = JSON.parse(read('session-console/data/source-manifest.json'));
// A2 projection masters adopted in #164. Original artwork stays independently pinned below.
const lakeA2 = {
  '010': 'feee88eb970ed688bcd96a2048e7121d2140d710ec653fde364075ae96a8932a',
  '011': '0fa5d86fe8f0bbb714ad6461587640be8a99cf0983d35486f1b57e29c42f895a',
  '012': 'bc0c85462b315f59cb1d3594ba88ab188efb86a39b1e272ff12fa062c6f9d31a',
  '013': 'e14f14af975b6e575b48b5a241add76ebbea215ae01857d33c3190cc0ea6b407',
  '015': '23253476247d4b00ca69724d64c880c44375dcd6d11710f3cc2e9a0806577056',
};
test('five lake originals are preserved and projection uses the adopted A2 masters',()=>{
 for(const id of ['010','011','012','013','015']){
  const entry=register.entries.find(e=>e.id==='E01-ST-'+id);
  const a=entry.approved_artwork;
  const file=media.find(m=>m.id===entry.id).file;
  const bytes=read('stills/projection/'+file);
  assert.deepEqual(bytes,read('stills/'+a.path));
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),a.sha256);
  const projected=read('stills/hd-pixel-a2/'+id+'.webp');
  assert.equal(crypto.createHash('sha256').update(projected).digest('hex'),lakeA2[id]);
  assert.equal(manifest.stills[file],lakeA2[id]);
  assert.equal(entry.projection,'projection/'+file);
 }
});
test('lake old living stage is reset before drawing or loading old layers',()=>{
 const src=read('session-console/assets/live-stage.js').toString();
 assert.match(src,/const adoptedLake=id=>\['010','011','012','013','015'\]\.includes\(id\)/);
 assert.match(src,/adoptedLake\(id\)\|\|!images\[id\+'_M'\]\)\{resetStage\(\);return\}/);
 assert.doesNotMatch(src,/async function lakeshore/);
});
test('shore offers manual petals only for A/B and keeps exit shortcuts off the free-action card',async()=>{
 const {fresh,take}=await import('../dm/episode-01/session-console/assets/session.js');
 for(const whaleLink of 'ABCD'){
  for(const beatIndex of [0,1,2]){
   const state={...fresh(),returnOrigin:'whale',picture:'E01-ST-010',whaleLink,beatIndex};
   const html=take(state,{chapter:'return'},String);
   assert.equal(html.includes('data-shot="015"'),'AB'.includes(whaleLink));
   assert.ok(html.includes('data-shot="006"'));
   assert.equal(html.includes('data-shot="016"'),beatIndex!==0);
   assert.equal(html.includes('data-finish="skip"'),beatIndex!==0);
  }
 }
});
test('a return without the whale does not offer the petals plate or reveal an unvisited lake',async()=>{
 const {fresh,take}=await import('../dm/episode-01/session-console/assets/session.js');
 for (const returnOrigin of ['lake','away','']) {
  const html=take({...fresh(),returnOrigin,whaleLink:'A',beatIndex:1},{chapter:'return'},String);
  assert.equal(html.includes('data-shot="010"'),returnOrigin==='lake');
  assert.ok(!html.includes('data-shot="015"'));
  assert.ok(html.includes('data-shot="006"'));
 }
});
test('gallery entries match all 30 projected stills, including cave aliases, lake diffs, and tower sketch',()=>{
 const catalog=JSON.parse(read('../art-gallery/catalog.json')).items;
 const flow=JSON.parse(read('../art-gallery/dm-flow.json')).columns.flatMap(c=>c.nodes);
 const images=media.filter(m=>m.type==='image');
 assert.equal(images.length,30);
 const projectionOnly=new Set(['012v','010b','011a','011b','011c','012b','tower-flower-sketch']);
 for(const {id,file,name} of images){
  const scene=id.slice('E01-ST-'.length);
  const entry=catalog.find(e=>e.id===flow.find(n=>n.mediaId===id)?.catalogId);
  assert.equal(entry?.scene,scene,id);
  if(scene.endsWith('v'))assert.equal(entry.scene_title,name,id);
  const plate=projectionOnly.has(scene)?'projection/'+file:'hd-pixel-a2/'+(scene==='007v'?'007':scene)+'.webp';
  assert.equal(entry.path,'dm/episode-01/stills/'+plate,id);
  assert.equal(crypto.createHash('sha256').update(read('stills/'+plate)).digest('hex'),manifest.stills[file],id);
 }
});
test('lake chapter exposes the 9-step projection sequence and tower exposes optional flower sketch',async()=>{
 const {fresh,take,voice}=await import('../dm/episode-01/session-console/assets/session.js');
 const lakeHtml=take(fresh(),{chapter:'lake',mediaId:'E01-ST-010'},String);
 const lakeShots=[...lakeHtml.matchAll(/data-shot="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(lakeShots,['010','011a','011b','011','010b','011c','012','012b','013']);
 const towerHtml=take(fresh(),{chapter:'town',cueId:'garland_tower',mediaId:'E01-ST-021'},String);
 const towerShots=[...towerHtml.matchAll(/data-shot="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(towerShots,['021','tower-flower-sketch']);
 const pinnedTowerHtml=take({...fresh(),pinnedMediaId:'E01-ST-021'},{chapter:'town',cueId:'garland_tower',mediaId:'E01-ST-021'},String);
 assert.ok(!pinnedTowerHtml.includes('data-shot="tower-flower-sketch"'));
 for(const id of ['010','011a','011b','011','010b','011c','012','012b','013','tower-flower-sketch']){
  assert.ok(Array.isArray(voice({...fresh(),picture:'E01-ST-'+id},{chapter:id==='tower-flower-sketch'?'town':'lake',mediaId:'E01-ST-'+id})),id);
 }
});
