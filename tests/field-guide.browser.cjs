// Run with session-console/serve.py. Never feed a handout and private sheets to the same print job.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const base = process.env.RUOSUEN_CONSOLE_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
  try {
    const dm = await browser.newPage();
    dm.setDefaultTimeout(10000);
    await dm.goto(base + '/dm.html');
    const [guide] = await Promise.all([
      dm.waitForEvent('popup'),
      dm.getByRole('link', { name: /進行表と配布メモ/ }).first().click(),
    ]);
    await guide.waitForLoadState();
    guide.setDefaultTimeout(5000);
    assert.equal(new URL(guide.url()).pathname, '/field-guide.html');
    const print = () => guide.emulateMedia({ media: 'print' });
    const visible = () => guide.locator('article:visible').evaluateAll(nodes => nodes.map(n => n.id));
    const routes = { '': 'dm', '#dm': 'dm', '#rehearsal': 'rehearsal', '#player': 'player', '#line': 'player', '#unknown': 'dm' };
    for (const [hash, expected] of Object.entries(routes)) {
      await guide.goto(base + '/field-guide.html' + hash);
      await print();
      assert.deepEqual(await visible(), [expected], 'Browser print at ' + hash);
      const text = await guide.locator('body').innerText();
      assert.equal(text.includes('DM専用'), expected !== 'player');
      assert.equal(text.includes('依頼の覚え書き'), expected === 'player');
      if (expected === 'player') {
        assert.match(text, /GATE 1から3番街道へ。/);
        assert.doesNotMatch(text, /巨狼|ラウル|鯨|VLC|月光|Fin\.|終幕|リハーサル/);
      } else {
        assert.match(text, /工房の会話/);
        assert.match(text, /Fin\.後の希望者/);
        assert.doesNotMatch(text, /退けたら湖面か口頭|終了後は旧曲を戻さず、湖で/);
      }
    }
    // Observe real print events; do not replace window.print, body classes or document contents.
    await guide.addInitScript(() => {
      window.addEventListener('beforeprint', () => console.log('print-role:' + document.body.className));
    });
    for (const hash of ['', '#dm', '#player', '#rehearsal', '#line', '#unknown']) {
      await guide.goto(base + '/field-guide.html' + hash);
      await guide.emulateMedia({ media: 'screen' });
      for (const [button, role] of [['進行表だけ印刷', 'dm'], ['依頼メモだけ印刷', 'player'], ['リハーサル票だけ印刷', 'rehearsal']]) {
        const [event] = await Promise.all([
          guide.waitForEvent('console', msg => msg.text().startsWith('print-role:')),
          guide.getByRole('button', { name: button }).click(),
        ]);
        await guide.waitForFunction(() => !document.body.className);
        assert.equal(event.text(), 'print-role:' + role, hash + ' ' + button);
        await print();
        assert.deepEqual(await visible(), [routes[hash]], 'Post-print default ' + hash);
        await guide.emulateMedia({ media: 'screen' });
      }
    }
    // An isolated article can still push its checklist or calibration line onto
    // a second sheet. Verify pagination on Chromium's actual A4 output.
    await print();
    for (const page of ['dm','rehearsal','player','first-table-check']) {
      if (page === 'first-table-check') {
        await guide.setContent(fs.readFileSync(path.resolve(__dirname,'../dm/episode-01/print/first-table-check.html'),'utf8'));
      } else {
        await guide.goto(base + '/field-guide.html#' + page);
        await guide.locator('article#' + page).waitFor();
      }
      const pdf = await guide.pdf({format:'A4',preferCSSPageSize:true,printBackground:true});
      assert.equal(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length,1,page);
    }
    console.log('PASS field-guide | 6 routes, 18 print choices and resets, 4 single-sided A4 originals');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
