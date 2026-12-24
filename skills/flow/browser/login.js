// Opens a browser window, waits while you log in, then saves the session (cookies and local storage).
// Run it in your own terminal: node login.js <loginPageUrl> <stateFile>
// It never reads or asks for a password: you type it into the page itself.
const fs = require('fs');
const readline = require('readline');
const { launch, isLocal } = require('./kit');

const [pageUrl, stateFile] = process.argv.slice(2);
const quit = (message, code = 1) => { console.log(message); process.exit(code); }; // also ends Chromium
const cancel = () => quit('No session saved: cancelled.');
if (!stateFile) quit('Usage: node login.js <loginPageUrl> <stateFile>', 2);
fs.rmSync(stateFile, { force: true }); // an old session must not pass for a new one
if (!process.stdin.isTTY) quit('No session saved: there is no terminal. Run this in your own terminal.', 2);
process.on('SIGINT', cancel);

(async () => {
    // Read the terminal from the start: a key pressed before the question is taken here and dropped.
    const terminal = readline.createInterface({ input: process.stdin, output: process.stdout });
    terminal.on('close', cancel); // Ctrl-C or Ctrl-D
    const local = isLocal(pageUrl); // a bad certificate is accepted there only
    const browser = await launch({ headless: Boolean(process.env.LOGIN_HEADLESS_FOR_TESTS) });
    const context = await browser.newContext({ ignoreHTTPSErrors: local, viewport: null });
    const page = await context.newPage();
    await page.goto(pageUrl);
    await new Promise((resolve, reject) => {
        terminal.on('line', () => { terminal.off('close', cancel).close(); resolve(); });
        page.on('close', () => reject(new Error('the window was closed before Enter')));
        console.log('Log in in the browser window, then press Enter here.');
    });
    // The session is as good as the password while it lasts: for the owner only.
    fs.writeFileSync(stateFile, JSON.stringify(await context.storageState()), { mode: 0o600 });
    quit('Session saved.', 0);
})().catch((e) => quit(`No session saved: ${e.message.split('\n')[0]}`));
