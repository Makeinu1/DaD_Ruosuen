// #197 headings are historical search inputs, not the adjudication source.
// Each new answer has a spoken variant and a nearby unsupported claim that must stay empty.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';
const cases = [
  [17,'松明はいくら？','全品必ず在庫がある？',/松明1CP.*ロープ1GP.*DM判断/],
  [23,'紙とペンはいくら？','登攀用具がないと進めない？',/ペン2CP.*紙2SP.*登攀用具25GP/],
  [24,'治癒のポーションはいくら？','水中呼吸は必ず4本買える？',/50GP.*200GP.*数量は未決/],
  [25,'星路教会で聞き込みたい','教会に行けば必ず会える？',/信仰や年始.*魔石の品質.*居合わせた人/],
  [27,'灯守の仕事は？','地図院で即日昇格できる？',/測量.*照明.*自動で認めない/],
  [21,'塔の三つの記録','塔の資料を全部持ち帰れる？',/閲覧が決まったときだけ.*多数.*発見できなかった.*一部.*書き写し/],
  [32,'ゲートからどちらへ？','ゲートで強制的に3番へ進む？',/3番.*7番.*無判定.*まだD100を振らない/],
  [38,'65番からどこで曲がる？','分岐を間違えると死亡確定？',/二本の枝道.*正解を指ささない.*未整備/],
  [41,'隠密に失敗した','隠密失敗で自動的に全員戦闘？',/警戒.*半数.*無料の攻撃はない/],
  [42,'狼に話しかける','話せば狼を必ず仲間にできる？',/距離.*DC10.*DC13.*正体を知らない/],
  [43,'岩棚に上がりたい','岩棚からなら絶対に見つからない？',/Z1.*Z6.*見えた所だけ.*自動で奇襲成功にはしない/],
  [52,'巨狼の体力が半分になったら？','HPが半分になれば必ず勝ち？',/暫定HP52.*一度.*即死.*AC16/],
  [55,'岩の影を比べたい','捜査に失敗したらもう絶対に咲かない？',/無判定.*正解判定を要求しない.*DC12の案/],
  [59,'採集条件の情報はいくら？','鯨の目撃がないと群生情報は0GP？',/20GP.*40GP.*下位額を含む.*目撃は不要/],
  [62,'上映なしで続けたい','見なかったら自動失敗？',/Aは今日.*Bは今日.*Cは工房.*DはFin.*希望者.*続く/],
  [64,'鯨の速さと耐久力は？','鯨には必ず伝説的抵抗がある？',/AC14.*HP280.*120ft.*80ft.*足さない/],
  [69,'鯨に反撃される？','一度触れたら必ず攻撃される？',/離脱を優先.*報復.*加えない/],
  [73,'鯨が倒れたら？','鯨は倒しても自動復活する？',/非致死.*落下.*復活させず.*上映なし/],
  [77,'ベルはどうして待っていた？','ベルが情報源を必ず明かす？',/大きな狼.*心配で.*作らない/],
  [83,'一人だけ鯨を見た','映像を見れば必ず100GP？',/50GP.*100GP.*全員の目撃は不要.*買付なし/],
  [89,'タッカーに装備で払ってほしい','現物払いと現金を両方満額もらえる？',/計0〜10GP.*暫定.*現物払い.*差額/],
  [90,'まだ発言していない人がいる','全員に過去の開示を強制する？',/会話は止めない.*話していない人に戻す/],
  [91,'ベルに途中で話しかける','掛け合いを毎回途中で止める？',/13行.*生の会話.*途中で止めない/],
];

(async () => {
  const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
  try {
    const ctx = await browser.newContext({viewport:{width:1024,height:600},reducedMotion:'reduce'});
    ctx.setDefaultTimeout(10000);
    const errors = [];
    ctx.on('page', page => page.on('pageerror', e => errors.push(e.message)));
    const dm = await ctx.newPage();
    await dm.goto(base+'/dm.html');
    const [pl] = await Promise.all([dm.waitForEvent('popup'),dm.click('#btnLaunchProj')]);
    await pl.setViewportSize({width:854,height:480});
    await dm.click('[data-jump-chap="town"]');
    await pl.locator('.img-layer.visible[src*="ST-002-"]').waitFor();
    const stage = () => dm.evaluate(() => [
      localStorage.ruosuen_e01_dm_presenter_v32, localStorage.ruosuen_e01_projector_state_v1
    ]);
    const before = await stage();
    await dm.click('#btnReferenceDesk');
    const search = dm.locator('#referenceQuery');
    const result = dm.locator('#referenceResults .qa-item');
    const doc = readFileSync(join(__dirname,
      '../dm/episode-01/proposals/e01-q16-dm-edit/part-07-question-coverage.md'),'utf8');
    const rows = doc.split('\n').filter(line=>/^\| H\d\d \|/.test(line)).map(line=>line.slice(0,-2).split(' | '));
    assert.equal(rows.length,92);
    let single=0, split=0;
    for (const [,scene,title,targets] of rows) {
      const names = targets.split(' ／ ');
      if (names.length === 1) single++;
      else split++;
      for (const name of names) {
        // Split headings are a pair or triple of separate lookups, not one combined rule.
        const query = names.length===1 ? title : name;
        await search.fill(query);
        assert.equal(await result.count(),1,scene+' '+query);
        assert.ok((await result.locator('summary').innerText()).endsWith(name),query);
        assert.ok(await result.locator('.qa-a').isVisible(),query);
      }
    }
    for (const [index,question,unsupported,pattern] of cases) {
      await search.fill(question);
      assert.equal(await result.count(),1,question);
      assert.match(await result.locator('.qa-a').innerText(),pattern,question);
      assert.ok((await result.locator('summary').innerText()).endsWith(rows[index-1][3]),question);
      await search.fill(unsupported);
      assert.equal(await result.count(),0,unsupported);
    }
    assert.equal(single,80);
    assert.equal(split,12);
    for (const keyword of ['薬','鏡']) {
      await search.fill(keyword);
      // A price and a ruling can both be relevant. Short inputs must not close the answers.
      assert.ok(await result.count() > 1,keyword);
      for (const row of await result.all()) assert.ok(await row.locator('.qa-a').isVisible(),keyword);
    }
    await search.fill('鏡はいくら？');
    assert.equal(await result.count(),1);
    assert.match(await result.locator('.qa-a').innerText(),/鏡.*5GP/);
    const data = require("../dm/episode-01/session-console/data/episode01-data.json");
    let answers=0, variants=0;
    for (const scene of data.scenes) for (const item of scene.qa) {
      answers++;
      for (const question of [item.q,...item.aliases]) {
        await search.fill(question);
        assert.equal(await result.count(),1,question);
        assert.equal((await result.locator('.qa-a').innerText()).replace(/\s/g,''),item.a.replace(/\s/g,''),question);
      }
      variants+=item.aliases.length;
    }
    assert.deepEqual([answers,variants],[109,484]);
    console.log('PASS: '+answers+' answers and '+variants+' aliases resolve to their exact approved text');
    await dm.keyboard.press('Escape');
    const after = await stage();
    assert.ok(before[0]===after[0] && before[1]===after[1]);
    assert.doesNotMatch(await pl.locator('body').innerText(),/閉鎖|先回り|DC12|暫定|未決|おせっかい/);
    assert.deepEqual(errors,[]);
    console.log('PASS: '+single+' direct, '+split+' split headings; '+cases.length+
      ' natural questions and '+cases.length+' negatives, unchanged DM and PL');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
