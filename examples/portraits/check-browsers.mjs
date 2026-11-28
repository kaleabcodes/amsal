import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium, firefox, webkit } from 'playwright';
import { build, preview } from 'vite';

await build();
const server = await preview({preview:{host:'127.0.0.1',port:0}});
const artifacts = new URL('./artifacts/', import.meta.url);
await mkdir(artifacts, {recursive:true});
try {
  const url = server.resolvedUrls.local[0];
  for (const engine of [chromium, firefox, webkit]) {
    const name = engine.name();
    if (process.env.BROWSER && name !== process.env.BROWSER) continue;
    const browser = await engine.launch(name === 'chromium' && process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {});
    try {
      const page = await browser.newPage({viewport:{width:960,height:720}});
      const errors = [];
      page.on('pageerror', error=>errors.push(error.message));
      await page.goto(url);
      await page.locator('#studies svg').first().waitFor();
      assert.equal(await page.locator('#studies svg').count(), 4);
      for (const angle of [false,true]) {
        await page.locator('#angle').setChecked(angle);
        await page.locator('#neutral').check();
        await page.locator('#studies').screenshot({path:fileURLToPath(new URL(name + (angle ? '-turned' : '-front') + '.png', artifacts))});
      }
      await page.getByRole('button',{name:'Save'}).click();
      await page.waitForFunction(()=>document.querySelector('#status').textContent === 'done');
      await page.locator('#offline').check();
      await page.getByRole('button',{name:'Save'}).click();
      await page.waitForFunction(()=>document.querySelector('#status').textContent === 'blocked');
      await page.getByRole('button', { name: 'Start a round' }).click();
      const choices = page.locator('#trial select');
      assert.equal(await choices.count(), 4);
      for (const choice of await choices.all()) await choice.selectOption('hirut');
      assert.match(await page.locator('#score').innerText(), /^1\/4 correct/);
      await page.getByRole('button', { name: 'Start a round' }).click();
      assert.equal(await page.locator('#trial select:disabled').count(), 0);
      assert.equal(await page.locator('#score').innerText(), '');
      await page.goto(url + 'benchmark.html');
      await page.waitForFunction(()=>typeof window.sample === 'function');
      const samples = [];
      for (const count of [1,12,48]) {
        for (const portrait of [false,true]) {
          const sample = await page.evaluate(([n,p])=>window.sample(n,p),[count,portrait]);
          samples.push(sample);
          assert.equal(sample.offscreenWrites,0);
        }
      }
      samples.push(await page.evaluate(()=>window.sample(48,true,true)));
      assert.deepEqual(errors, []);
      await writeFile(new URL(name + '.json', artifacts), JSON.stringify({browser:browser.version(),samples},null,2));
      console.log(name, 'passed');
    } finally { await browser.close(); }
  }
} finally { await new Promise(resolve => server.httpServer.close(resolve)); }
