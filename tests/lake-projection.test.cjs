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
test('five approved lake WebPs are the actual projection bytes',()=>{
 for(const id of ['010','011','012','013','015']){
  const entry=register.entries.find(e=>e.id==='E01-ST-'+id);
  const a=entry.approved_artwork;
  const file=media.find(m=>m.id===entry.id).file;
  const bytes=read('stills/projection/'+file);
  assert.deepEqual(bytes,read('stills/'+a.path));
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),a.sha256);
  assert.equal(manifest.stills[file],a.sha256);
  assert.equal(entry.projection,'projection/'+file);
 }
});
test('lake old living stage is reset before drawing or loading old layers',()=>{
 const src=read('session-console/assets/live-stage.js').toString();
 assert.match(src,/const adoptedLake=id=>\['010','011','012','013','015'\]\.includes\(id\)/);
 assert.match(src,/adoptedLake\(id\)\|\|!images\[id\+'_M'\]\)\{resetStage\(\);return\}/);
 assert.doesNotMatch(src,/async function lakeshore/);
});
test('past-film routes do not offer the post-whale painting',()=>{
 const src=read('session-console/assets/session.js').toString();
 assert.match(src,/filter\(\(\[v\]\)=>v!=='015'\|\|\['A','B'\]\.includes\(s\.whaleLink\)\)/);
});
