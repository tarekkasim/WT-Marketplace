const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
      const page = await browser.newPage({ viewport });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(pathToFileURL(path.resolve(__dirname, '../public/wt-preview.html')).href);
      assert.equal(await page.locator('#grid article').count(), 5);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Horizontal overflow');
      await page.getByRole('button', { name: 'Montering' }).click();
      assert.equal(await page.locator('#grid article').count(), 1);
      await page.getByRole('button', { name: 'Visa uppdrag' }).click();
      await page.getByRole('button', { name: 'Ansök om uppdrag' }).click();
      await page.getByRole('button', { name: 'Mina uppdrag' }).click();
      assert.equal(await page.locator('#grid article').count(), 1);
      await page.getByRole('button', { name: 'Visa uppdrag' }).click();
      assert.equal(await page.getByRole('button', { name: 'Redan ansökt' }).isDisabled(), true);
      await page.getByRole('button', { name: 'Stäng' }).click();
      await page.locator('#nav-add').click();
      await page.locator('#title').fill('Test av cykelflytt');
      await page.locator('#category').selectOption({ label: 'Transport' });
      await page.locator('#description').fill('Flytta en påhittad cykel till ett påhittat förråd.');
      await page.locator('#amount').fill('325');
      await page.getByRole('button', { name: 'Publicera testuppdrag' }).click();
      assert.equal(await page.locator('#grid article').count(), 2);
      await page.getByRole('button', { name: 'Hitta uppdrag' }).click();
      await page.getByRole('searchbox').fill('cykelflytt');
      assert.equal(await page.locator('#grid article').count(), 1);
      await page.locator('#city').selectOption({ label: 'Stockholm' });
      assert.equal(await page.locator('#grid article').count(), 0);
      await page.reload();
      assert.equal(await page.locator('#grid article').count(), 5);
      assert.deepEqual(errors, []);
      await page.close();
      console.log('Passed preview flows at ' + viewport.width + 'px');
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
