import fs from 'fs';
import puppeteer from 'puppeteer-core';

// Headless Chrome/Edge prints the resume HTML to a real text PDF (selectable,
// parseable by ATS), unlike canvas-based client libraries that embed an image.

const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];

const ALLOWED_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

export const findBrowser = () => CANDIDATES.find((p) => p && fs.existsSync(p)) || null;

// Local Chrome/Edge when installed; on Linux hosts without one (e.g. Render)
// fall back to @sparticuz/chromium, a Chromium build made for servers.
async function launchOptions() {
  const local = findBrowser();
  if (local) {
    // Containers (Render/Docker) run as root without a sandbox-capable kernel setup
    const linux = process.platform === 'linux' ? ['--no-sandbox', '--disable-dev-shm-usage'] : [];
    return { executablePath: local, args: ['--disable-gpu', '--no-first-run', '--no-default-browser-check', ...linux] };
  }
  if (process.platform === 'linux') {
    const { default: chromium } = await import('@sparticuz/chromium');
    // As documented by @sparticuz/chromium: it ships a headless-shell build
    return {
      executablePath: await chromium.executablePath(),
      args: await puppeteer.defaultArgs({ args: [...chromium.args, '--no-first-run', '--no-default-browser-check'], headless: 'shell' }),
      headless: 'shell',
    };
  }
  return null;
}

let browserPromise = null;

const getBrowser = async () => {
  if (browserPromise) {
    const browser = await browserPromise.catch(() => null);
    if (browser?.connected) return browser;
  }
  const opts = await launchOptions().catch((e) => {
    console.error('Chromium setup failed:', e.message);
    return null;
  });
  if (!opts) {
    const err = new Error('No Chrome/Edge found. Set CHROME_PATH in backend/.env.');
    err.code = 'NO_BROWSER';
    throw err;
  }
  browserPromise = puppeteer.launch({ headless: true, ...opts });
  return browserPromise;
};

export const renderPdf = async (html) => {
  const browser = await getBrowser();
  const page = await browser.newPage();
  try {
    // Only web fonts may be fetched; nothing else leaves the machine.
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      const u = req.url();
      if (u.startsWith('data:') || u === 'about:blank') return req.continue();
      try {
        if (ALLOWED_HOSTS.includes(new URL(u).hostname)) return req.continue();
      } catch { /* fall through */ }
      return req.abort();
    });

    // Screen media + A4-width viewport = identical layout to the live preview
    await page.emulateMediaType('screen');
    await page.setViewport({ width: 794, height: 1123 });
    await page.setContent(html, { waitUntil: 'networkidle0', timeout: 20000 }).catch(() => {});
    await page.waitForSelector('html[data-fit-done]', { timeout: 10000 });

    const fit = await page.evaluate(() => window.__resumeFit || null);
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      pageRanges: '1',
    });
    return { pdf: Buffer.from(pdf), fit };
  } finally {
    await page.close().catch(() => {});
  }
};
