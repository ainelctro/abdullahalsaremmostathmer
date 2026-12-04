const { chromium } = require('/usr/local/lib/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({ executablePath: '/root/.cache/ms-playwright/chromium-1243/chrome-linux/chrome', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));

  const log = (...a) => console.log(...a);
  const ok = (c, l) => log(c ? '  ✓ ' + l : '  ✗ ' + l);

  await page.goto('http://127.0.0.1:8899/index.html', { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);

  log('\n=== boot ===');
  ok(await page.locator('#viewTitle').count() === 1, 'page loaded');
  ok(await page.evaluate(() => !!window.Store && !!window.Calc && !!window.Docs), 'modules loaded');
  ok(await page.locator('#kpiGrid .kpi').count() === 4, 'dashboard KPIs rendered');

  log('\n=== seed data ===');
  await page.evaluate(() => { Store.seed(); UI.render(); });
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => Store.state.investors.length) === 6, '6 investors seeded');
  ok(await page.evaluate(() => Store.state.deposits.length) === 10, '10 deposits seeded (incl. doubled tranches)');

  log('\n=== investors view ===');
  await page.click('.nav-item[data-view="investors"]');
  await page.waitForTimeout(250);
  const rows = await page.locator('#invTableBox tbody tr').count();
  ok(rows === 6, 'investor rows rendered: ' + rows);
  const acc = await page.locator('#invTableBox tbody tr').first().locator('td').nth(1).innerText();
  ok(/^AS-\d{4}$/.test(acc.trim()), 'account number shown: ' + acc.trim());
  await page.fill('#invSearch', 'محمد');
  await page.waitForTimeout(250);
  const filtered = await page.locator('#invTableBox tbody tr').count();
  ok(filtered >= 1 && filtered < 6, 'search filters: ' + filtered + ' row(s)');
  await page.fill('#invSearch', '');
  await page.waitForTimeout(200);

  log('\n=== add investor via modal ===');
  await page.click('#invAddBtn');
  await page.waitForTimeout(300);
  ok(await page.locator('#fNameAr').count() === 1, 'investor modal opened');
  await page.fill('#fNameAr', 'سالم العتيبي');
  await page.fill('#fPhone', '0555000999');
  await page.fill('#fRate', '42');
  await page.click('.modal-foot .btn-primary');
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => Store.state.investors.length) === 7, 'investor saved');
  ok(await page.evaluate(() => Store.state.investors.some(i => i.nameAr === 'سالم العتيبي' && i.rate === 42)), 'rate stored');

  log('\n=== deposit flow ===');
  await page.click('.nav-item[data-view="deposits"]');
  await page.waitForTimeout(200);
  await page.click('#depAddBtn');
  await page.waitForTimeout(300);
  const invId = await page.evaluate(() => Store.state.investors.find(i => i.nameAr === 'سالم العتيبي').id);
  await page.selectOption('#dInvestor', invId);
  await page.fill('#dAmount', '50000');
  await page.fill('#dDate', '2025-06-01');
  await page.waitForTimeout(250);
  const calcTxt = await page.locator('#dCalc').innerText();
  ok(/40|45|42/.test(calcTxt), 'live calc panel shows rate/lock info');
  await page.click('.modal-foot .btn-primary');
  await page.waitForTimeout(700);
  ok(await page.evaluate(() => Store.state.deposits.some(d => d.amount === 50000 && d.date === '2025-06-01')), 'deposit saved');
  ok(await page.locator('.modal-title, .modal-head h3').first().innerText().then(t => /قبض|Receipt/.test(t)), 'receipt voucher shown after save');
  await page.click('.modal-foot .btn-ghost');
  await page.waitForTimeout(200);

  log('\n=== payout cycle ===');
  await page.click('.nav-item[data-view="payouts"]');
  await page.waitForTimeout(250);
  await page.click('#cycleAddBtn');
  await page.waitForTimeout(400);
  const cListRows = await page.locator('#cList tbody tr').count();
  ok(cListRows > 0, 'eligible list in cycle modal: ' + cListRows);
  const cListTxt = await page.locator('#cList').innerText();
  ok(/AS-\d{4}/.test(cListTxt), 'account numbers listed in cycle');
  await page.click('.modal-foot .btn-primary');
  await page.waitForTimeout(600);
  ok(await page.evaluate(() => Store.state.cycles.length) > 0, 'cycle created');
  ok(await page.evaluate(() => Store.state.payouts.length) > 0, 'payment vouchers created');

  log('\n=== notifications ===');
  await page.click('.nav-item[data-view="notifications"]');
  await page.waitForTimeout(300);
  const notifTxt = await page.locator('#notifList').innerText();
  log('    notifications: ' + notifTxt.split('\n').slice(0, 3).join(' | ').slice(0, 160));
  ok(await page.locator('#notifList .notif').count() > 0, 'notification list rendered');
  await page.click('#notifGenerate');
  await page.waitForTimeout(500);
  ok(await page.locator('#notifList .notif').count() > 0, 'notification check runs');

  log('\n=== statement ===');
  await page.click('.nav-item[data-view="investors"]');
  await page.waitForTimeout(250);
  await page.locator('#invTableBox tbody tr').first().locator('button[data-act="statement"]').click();
  await page.waitForTimeout(500);
  const stTxt = await page.locator('.modal-body').innerText();
  ok(/كشف حساب|Statement/.test(stTxt), 'statement rendered');
  ok(/AS-\d{4}/.test(stTxt), 'statement shows account no');
  await page.screenshot({ path: '/tmp/shot-statement.png' });
  await page.click('.modal-foot .btn-ghost');
  await page.waitForTimeout(200);

  log('\n=== reports / print HTML ===');
  await page.click('.nav-item[data-view="reports"]');
  await page.waitForTimeout(300);
  ok(await page.locator('.report-card').count() === 9, '9 report cards');
  const printHtml = await page.evaluate(() => {
    Store.state.counters.statement++;
    return Docs.statement(Store.state.investors[0].id, null, null);
  });
  ok(/سند|كشف|Statement/.test(printHtml), 'statement doc html generated');
  ok(/عبدالله الصارم الاستثمارية/.test(printHtml), 'company AR name in doc header');
  ok(/Abdullah Alsarem Investment/.test(printHtml), 'company EN name in doc header');
  const rcpt = await page.evaluate(() => Docs.receipt(Store.state.deposits[0]));
  ok(/سند قبض/.test(rcpt) && /Receipt/.test(rcpt), 'receipt voucher html ok');
  ok(/ر\.س|ريال/.test(rcpt), 'amount in words present');
  const payDoc = await page.evaluate(() => Docs.payment(Store.state.payouts[0]));
  ok(/سند صرف/.test(payDoc), 'payment voucher html ok');
  await page.evaluate(() => { document.getElementById('printRoot').innerHTML = Docs.statement(Store.state.investors[0].id, null, null); });
  await page.emulateMedia({ media: 'print' });
  await page.screenshot({ path: '/tmp/shot-print.png', fullPage: true });
  await page.emulateMedia({ media: 'screen' });

  log('\n=== english toggle ===');
  await page.click('#langToggle');
  await page.waitForTimeout(400);
  const enTitle = await page.locator('#viewTitle').innerText();
  ok(enTitle === 'Reports', 'EN title: ' + enTitle);
  ok(await page.evaluate(() => document.documentElement.dir) === 'ltr', 'dir switched to ltr');
  await page.click('#langToggle');
  await page.waitForTimeout(300);

  log('\n=== voice parsing (no mic needed) ===');
  const v1 = await page.evaluate(() => Voice.extract.intent('توريد محمد عبدالله عشرة آلاف ريال'));
  ok(v1 === 'deposit', 'intent deposit detected');
  const v2 = await page.evaluate(() => Voice.extract.amount('توريد محمد عبدالله عشرة آلاف ريال'));
  ok(v2 && v2.value === 10000, 'arabic words amount = ' + (v2 && v2.value));
  const v3 = await page.evaluate(() => Voice.extract.amount('deposit Mohammed 25000 SAR'));
  ok(v3 && v3.value === 25000, 'digits amount = ' + (v3 && v3.value));
  const v4 = await page.evaluate(() => Voice.extract.amount('توريد 5k ريال'));
  ok(v4 && v4.value === 5000, 'suffix multiplier = ' + (v4 && v4.value));
  const v5 = await page.evaluate(() => Voice.extract.intent('statement Mohammed'));
  ok(v5 === 'statement', 'intent statement detected');
  const v6 = await page.evaluate(() => Voice.extract.date('توريد بتاريخ 2025-03-15'));
  ok(v6 === '2025-03-15', 'date extracted = ' + v6);
  const v7 = await page.evaluate(() => Voice.extract.name('كشف حساب محمد عبدالله الصرعمي'));
  ok(v7 && /محمد/.test(v7.nameAr), 'investor matched: ' + (v7 && v7.nameAr));

  log('\n=== settings ===');
  await page.click('.nav-item[data-view="settings"]');
  await page.waitForTimeout(300);
  ok(await page.locator('#stRate').count() === 1, 'settings rendered');
  await page.fill('#stRate', '42');
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => Store.get('defaultRate')) === 42, 'default rate saved live');
  await page.fill('#stRate', '45');
  await page.waitForTimeout(200);

  log('\n=== screenshots ===');
  await page.click('.nav-item[data-view="dashboard"]');
  await page.waitForTimeout(500);
  await page.screenshot({ path: '/tmp/shot-dashboard.png', fullPage: true });
  await page.click('.nav-item[data-view="investors"]');
  await page.waitForTimeout(400);
  await page.screenshot({ path: '/tmp/shot-investors.png', fullPage: true });

  log('\n=== errors ===');
  if (errors.length) { log('  ⚠ ' + errors.length + ' error(s):'); errors.slice(0, 12).forEach(e => log('    ' + e)); }
  else log('  ✓ no console/page errors');

  await browser.close();
  process.exit(errors.filter(e => e.includes('PAGEERROR')).length ? 1 : 0);
})();
