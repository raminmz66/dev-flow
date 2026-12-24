// Headless browser helpers for browser checks (see SKILL.md, "Browser checks: how").
// Settings come from the environment:
//   APP_URL        base URL of the app (needed by open())
//   BROWSER_STATE  saved session, from login.js or context.storageState() (for pages behind a login)
//   SHOTS          folder for screenshots (default: ./shots)
//   CONSOLE_NOISE  regular expression; console errors that match it are not collected
// A bad certificate is accepted only on a local host: see isLocal(). open() judges by APP_URL.
// Limit: when a local app redirects to another host, a bad certificate is accepted there too.
const fs = require('fs');
const { chromium } = require('playwright-core');

const APP = (process.env.APP_URL || '').replace(/\/$/, '');
const OUT = process.env.SHOTS || './shots';
const NOISE = process.env.CONSOLE_NOISE ? new RegExp(process.env.CONSOLE_NOISE) : null;

/** chromium.launch(), with the install command in the error when the browser is missing. */
async function launch(options) {
    try {
        return await chromium.launch(options);
    } catch (e) {
        if (!e.message.includes("Executable doesn't exist")) throw e;
        // The version matters: each Playwright release installs its own Chromium build.
        const { version } = require('playwright-core/package.json');
        throw new Error(`Chromium is missing. Install it with: npx playwright@${version} install chromium`);
    }
}

// nip.io and sslip.io resolve a name to the first IPv4 address written in it.
const OCTET = '(25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)';
const FIRST_ADDRESS = new RegExp(`(?:^|[.-])${OCTET}([.-])${OCTET}\\2${OCTET}\\2${OCTET}(?=[.-])`);

/** True for a URL on this machine or a private network. */
function isLocal(url) {
    const host = new URL(url).hostname;
    if (host === '[::1]' || /^localhost$|\.(localhost|local|test)$/.test(host)) return true;
    let address = host;
    // A name with an IPv6 address in it can lead anywhere, so it does not count.
    if (/\.(nip|sslip)\.io$/.test(host) && !/--|([0-9a-f]{1,4}-){7}|[0-9a-f]{32}/.test(host)) {
        const m = host.match(FIRST_ADDRESS);
        if (m) address = [m[1], m[3], m[4], m[5]].join('.');
    }
    if (!/^\d+(\.\d+){3}$/.test(address)) return false;
    const [a, b] = address.split('.').map(Number);
    return a === 10 || a === 127 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
}

async function open(viewport = { width: 1440, height: 900 }) {
    if (!APP) throw new Error('Set APP_URL');
    fs.mkdirSync(OUT, { recursive: true });
    const state = process.env.BROWSER_STATE;
    const browser = await launch({ args: ['--disable-gpu'] });
    let context;
    let page;
    try {
        context = await browser.newContext({ ignoreHTTPSErrors: isLocal(APP), viewport, ...(state ? { storageState: state } : {}) });
        page = await context.newPage();
    } catch (e) {
        await browser.close(); // or the script never ends
        throw e;
    }
    const errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => {
        if (m.type() === 'error' && !NOISE?.test(m.text())) errors.push('console: ' + m.text().slice(0, 200));
    });
    page.on('dialog', async (d) => { errors.push('dialog: ' + d.message().slice(0, 200)); await d.dismiss(); });
    return { browser, context, page, errors };
}

/** Screenshot of the page, or of one element when a locator is given. Returns the file path. */
async function shot(page, name, locator) {
    const path = `${OUT}/${name}.png`;
    await (locator ? locator.screenshot({ path }) : page.screenshot({ path }));
    return path;
}

module.exports = { APP, open, shot, launch, isLocal };
