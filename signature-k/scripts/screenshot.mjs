import { createRequire } from 'node:module';

const require = createRequire('C:/Users/balaj/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/');
const { chromium } = require('playwright');

const url = process.argv[2];
const out = process.argv[3];
const { delay = 1500, width = 1440, height = 900 } = process.env;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: Number(width), height: Number(height) } });
await page.goto(url, { waitUntil: 'networkidle', timeout: 40000 }).catch((e) => console.log('warn:', e.message));
await page.waitForTimeout(Number(delay));
await page.screenshot({ path: out, fullPage: false });
await browser.close();
console.log('saved', out);