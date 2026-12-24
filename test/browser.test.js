// Tests for skills/flow/browser. They need Linux, `npm ci`, Playwright's Chromium, `openssl` and `script`.
const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const https = require('node:https');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFile, execFileSync, spawn } = require('node:child_process');

const BROWSER = path.join(__dirname, '..', 'skills', 'flow', 'browser');
const LOGIN = path.join(BROWSER, 'login.js');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dev-flow-test-'));
const fresh = (name) => path.join(tmp, name);
const state = fresh('state.json');
const servers = [];
let url;
let tls;
let onRequest = () => {}; // called when /slow or /late is asked for
// Removed on exit, so a failed or interrupted run leaves nothing behind either.
process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(1));

const NOISE = `<script>console.error('noisy: push server is down'); console.error('real problem');</script>`;
const BROKEN = `<script>alert('hello box')</script><script>throw new Error('boom')</script>`;

// /login stands for "the user has logged in": opening it sets the session cookie.
function app(req, res) {
    const send = (status, body, headers = {}) => {
        res.writeHead(status, { 'content-type': 'text/html', ...headers });
        res.end(body);
    };
    if (req.url === '/slow') return onRequest(); // never answers
    if (req.url === '/late') { onRequest(); return setTimeout(send, 500, 200, '<h1>Late</h1>'); }
    if (req.url === '/broken') return send(200, BROKEN);
    if (req.url === '/login') return send(200, '<h1>Log in</h1>', { 'set-cookie': 'session=ok; Path=/' });
    if (req.url === '/closes') return send(200, '<script>setTimeout(() => window.close(), 500)</script>');
    if (req.url === '/noise') return send(200, NOISE);
    if (req.url === '/home' && /session=ok/.test(req.headers.cookie || '')) return send(200, '<h1>Protected</h1>');
    send(404, 'Not found');
}

const listen = (server, host) => new Promise((resolve) => {
    servers.push(server);
    server.listen(0, host, () => resolve(server.address().port));
});

test.before(async () => {
    url = `http://127.0.0.1:${await listen(http.createServer(app), '127.0.0.1')}`;
    execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=test',
        '-keyout', fresh('key.pem'), '-out', fresh('cert.pem')], { stdio: 'ignore' });
    const cert = { key: fs.readFileSync(fresh('key.pem')), cert: fs.readFileSync(fresh('cert.pem')) };
    const port = await listen(https.createServer(cert, app), '127.0.0.1');
    tls = { local: `https://127.0.0.1:${port}`, other: `https://public.example.com:${port}` };
    fs.writeFileSync(fresh('may-close.js'), chromiumArg('--blink-settings=allowScriptsToCloseWindows=true'));
    fs.writeFileSync(fresh('map-host.js'), chromiumArg('--host-resolver-rules=MAP public.example.com 127.0.0.1'));
    Object.assign(process.env, { APP_URL: `${url}/`, SHOTS: fresh('shots'), BROWSER_STATE: state, CONSOLE_NOISE: 'push server' });
});

test.after(() => {
    for (const s of servers) {
        s.closeAllConnections();
        s.close();
    }
});

// A preload that adds one switch to Chromium, for what a test cannot do from outside.
function chromiumArg(arg) {
    return `const { chromium } = require(${JSON.stringify(require.resolve('playwright-core'))});
const launch = chromium.launch.bind(chromium);
chromium.launch = (o) => launch({ ...o, args: [...(o.args || []), ${JSON.stringify(arg)}] });`;
}
const preload = (name) => ({ NODE_OPTIONS: `--require ${fresh(name)}` });

const testEnv = (extra) => ({ ...process.env, LOGIN_HEADLESS_FOR_TESTS: '1', ...extra });

// Processes (Chromium) that still use this run's folder for their profile.
const leftovers = (dir) => fs.readdirSync('/proc').filter((pid) => {
    try {
        return /^\d+$/.test(pid) && fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').includes(dir);
    } catch {
        return false;
    }
});

async function assertNoBrowserLeft(dir) {
    for (let i = 0; i < 20 && leftovers(dir).length; i++) await new Promise((r) => setTimeout(r, 100));
    assert.deepStrictEqual(leftovers(dir), [], 'Chromium left behind');
}

// Runs login.js in a pseudo-terminal. `keys` is typed once the script asks for Enter.
async function inTerminal(pageUrl, file, keys, env = {}) {
    const dir = fs.mkdtempSync(fresh('run-'));
    const quote = (s) => `'${s.replaceAll("'", "'\\''")}'`;
    const command = `exec ${[process.execPath, LOGIN, pageUrl, file].map(quote).join(' ')}`;
    const child = spawn('script', ['-qec', command, '/dev/null'], { env: testEnv({ SHELL: '/bin/sh', TMPDIR: dir, ...env }) });
    let out = '';
    let typed = false;
    child.stdout.on('data', (d) => {
        out += d;
        if (keys && !typed && out.includes('press Enter here.')) {
            typed = true;
            child.stdin.write(keys);
        }
    });
    const timer = setTimeout(() => child.kill('SIGKILL'), 15000);
    const run = { child, done: new Promise((resolve) => child.on('close', (code) => resolve(code))) };
    if (env.ON_START) env.ON_START(run);
    const code = await run.done;
    clearTimeout(timer);
    await assertNoBrowserLeft(dir);
    return { code, out };
}

function node(args, env = {}) {
    return new Promise((resolve) => {
        // SIGKILL: on SIGTERM a hung script would exit with its own code and look finished.
        const options = { env: testEnv(env), timeout: 10000, killSignal: 'SIGKILL' };
        const child = execFile(process.execPath, args, options, (error, stdout, stderr) => {
            resolve({ code: error ? error.code : 0, out: stdout + stderr });
        });
        child.stdin.end();
    });
}

const stale = (name) => {
    fs.writeFileSync(fresh(name), 'old session', { mode: 0o644 });
    return fresh(name);
};

function assertNoSession(r, file, message) {
    assert.ok(r.code > 0, `exit ${r.code}: ${r.out}`);
    assert.match(r.out, message);
    assert.ok(!fs.existsSync(file), 'a state file is left');
}

test('Enter saves the session, readable by the owner only', async () => {
    fs.writeFileSync(state, 'old session', { mode: 0o644 });
    const r = await inTerminal(`${url}/login`, state, '\r');
    assert.strictEqual(r.code, 0, r.out);
    const cookies = JSON.parse(fs.readFileSync(state, 'utf8')).cookies.map((c) => `${c.name}=${c.value}`);
    assert.deepStrictEqual(cookies, ['session=ok']);
    assert.strictEqual(fs.statSync(state).mode & 0o777, 0o600);
});

// Chromium does not let a page close its own window. The preload lifts that, so the test
// server can stand for the user who closes the window.
test('a window closed before Enter saves nothing', async () => {
    const file = stale('closed.json');
    assertNoSession(await inTerminal(`${url}/closes`, file, null, preload('may-close.js')), file, /window was closed before Enter/);
});

test('Ctrl-C at the prompt saves nothing', async () => {
    const file = stale('ctrl-c.json');
    assertNoSession(await inTerminal(`${url}/login`, file, '\x03'), file, /No session saved: cancelled/);
});

test('Ctrl-D at the prompt saves nothing', async () => {
    const file = stale('ctrl-d.json');
    assertNoSession(await inTerminal(`${url}/login`, file, '\x04'), file, /No session saved: cancelled/);
});

test('Ctrl-C while the page is loading saves nothing', async () => {
    const file = stale('loading.json');
    const ON_START = ({ child }) => { onRequest = () => child.stdin.write('\x03'); };
    assertNoSession(await inTerminal(`${url}/slow`, file, null, { ON_START }), file, /No session saved: cancelled/);
});

test('an interrupt signal saves nothing', async () => {
    const file = stale('signal.json');
    const ON_START = () => {
        onRequest = () => {
            for (const pid of leftovers(file)) {
                if (fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').startsWith(process.execPath)) process.kill(Number(pid), 'SIGINT');
            }
        };
    };
    assertNoSession(await inTerminal(`${url}/slow`, file, null, { ON_START }), file, /No session saved: cancelled/);
});

test('Enter pressed before the question saves nothing', async () => {
    const file = stale('early.json');
    let typed;
    // Once at the very start and once while the page loads; then Ctrl-D, well after the question.
    const ON_START = ({ child }) => {
        child.stdin.write('\r');
        onRequest = () => child.stdin.write('\r');
        child.stdout.on('data', (d) => {
            if (!typed && String(d).includes('press Enter here.')) typed = setTimeout(() => child.stdin.write('\x04'), 500);
        });
    };
    assertNoSession(await inTerminal(`${url}/late`, file, null, { ON_START }), file, /No session saved: cancelled/);
});

test('without a terminal it stops', async () => {
    const file = stale('no-tty.json');
    const r = await node([LOGIN, `${url}/login`, file]);
    assert.strictEqual(r.code, 2, r.out);
    assertNoSession(r, file, /run this in your own terminal/i);
});

test('missing arguments print the usage', async () => {
    const r = await node([LOGIN, `${url}/login`]);
    assert.strictEqual(r.code, 2, r.out);
    assert.match(r.out, /Usage/);
});

test('the window is visible unless a test asks otherwise', async () => {
    const file = stale('no-display.json');
    const env = { LOGIN_HEADLESS_FOR_TESTS: '', DISPLAY: '', WAYLAND_DISPLAY: '' };
    assertNoSession(await inTerminal(`${url}/login`, file, '\r', env), file, /No session saved/);
});

test('a self-signed certificate is accepted on a local host only', async () => {
    const local = fresh('tls-local.json');
    const r = await inTerminal(`${tls.local}/login`, local, '\r');
    assert.strictEqual(r.code, 0, r.out);
    assert.ok(fs.existsSync(local));
    const other = stale('tls-other.json');
    assertNoSession(await inTerminal(`${tls.other}/login`, other, '\r', preload('map-host.js')), other, /ERR_CERT/);
});

test('kit.open() accepts a self-signed certificate only when APP_URL is local', async () => {
    const script = `const { APP, open } = require(${JSON.stringify(path.join(BROWSER, 'kit.js'))});
open().then(async ({ browser, page }) => {
    await page.goto(APP + '/login').then(() => console.log('loaded'), (e) => console.log(e.message));
    await browser.close();
});`;
    const load = (app) => node(['-e', script], { ...preload('map-host.js'), APP_URL: app, BROWSER_STATE: '' });
    assert.match((await load(tls.local)).out, /loaded/);
    assert.match((await load(tls.other)).out, /ERR_CERT/);
});

test('local hosts are this machine and private networks', () => {
    const { isLocal } = require(path.join(BROWSER, 'kit.js'));
    const local = ['localhost', 'app.localhost', 'shop.test', 'nas.local', '[::1]', '127.0.0.1', '127.9.9.9', '10.1.2.3',
        '172.16.0.1', '172.31.255.1', '192.168.0.10', 'app.10.0.0.1.nip.io', 'app-192-168-1-5.sslip.io', '10.0.0.1.web.nip.io'];
    const other = ['example.com', 'localhost.example.com', 'test', 'latest', '8.8.8.8', '11.0.0.1', '172.15.0.1', '172.32.0.1',
        '192.169.0.1', '10.0.0.1.example.com', 'app.8.8.8.8.nip.io', 'nip.io',
        // These services take the first address in the name, and a dashed IPv6 address too.
        '8.8.8.8.10.0.0.1.nip.io', 'app-1.192.168.1.5.sslip.io', '10-0-0-1.2001-db8--1.sslip.io',
        '10.0.0.1.2001-db8-0-0-0-0-0-1.nip.io', '20010db8000000000000000000000001.10.0.0.1.nip.io'];
    for (const host of local) assert.strictEqual(isLocal(`https://${host}:8443/x`), true, host);
    for (const host of other) assert.strictEqual(isLocal(`https://${host}:8443/x`), false, host);
});

test('kit.open() reaches the protected page with the saved session', async () => {
    const { APP, open, shot } = require(path.join(BROWSER, 'kit.js'));
    assert.strictEqual(APP, url);
    const { browser, page } = await open();
    try {
        await page.goto(`${APP}/home`);
        assert.strictEqual(await page.locator('h1').textContent(), 'Protected');
        assert.ok(fs.statSync(await shot(page, 'home')).size > 0);
    } finally {
        await browser.close();
    }
});

const OPEN = `require(${JSON.stringify(path.join(BROWSER, 'kit.js'))}).open().catch((e) => { console.log(e.message); process.exitCode = 1; })`;

test('kit.open() with a missing session file throws and the process ends', async () => {
    const dir = fs.mkdtempSync(fresh('run-'));
    const r = await node(['-e', OPEN], { BROWSER_STATE: fresh('missing.json'), TMPDIR: dir });
    assert.strictEqual(r.code, 1, `did not end by itself: ${r.out}`);
    assert.match(r.out, /ENOENT/);
    await assertNoBrowserLeft(dir);
});

test('CONSOLE_NOISE hides a matching console error and keeps another', async () => {
    const { APP, open } = require(path.join(BROWSER, 'kit.js'));
    const { browser, page, errors } = await open();
    try {
        await page.goto(`${APP}/noise`);
        assert.deepStrictEqual(errors.filter((e) => !e.includes('404')), ['console: real problem']);
    } finally {
        await browser.close();
    }
});

test('page errors and dialogs are collected', async () => {
    const { APP, open } = require(path.join(BROWSER, 'kit.js'));
    const { browser, page, errors } = await open();
    try {
        await page.goto(`${APP}/broken`);
        assert.deepStrictEqual(errors.filter((e) => !e.includes('404')).sort(), ['dialog: hello box', 'pageerror: boom']);
    } finally {
        await browser.close();
    }
});

test('a missing Chromium names the install command', async () => {
    const env = { PLAYWRIGHT_BROWSERS_PATH: fresh('no-browsers') };
    const command = `npx playwright@${require('playwright-core/package.json').version} install chromium`;
    const file = fresh('no-chromium.json');
    const viaLogin = await inTerminal(`${url}/login`, file, null, env);
    const viaKit = await node(['-e', OPEN], env);
    for (const r of [viaLogin, viaKit]) {
        assert.strictEqual(r.code, 1, r.out);
        assert.ok(r.out.includes(command), r.out);
    }
});
