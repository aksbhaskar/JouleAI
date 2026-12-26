// Walks the real page in a browser and runs the real google-apps-script.js against a fake sheet.
// Nothing leaves this machine. Usage: node drive.js <screenshot-dir>
const fs = require("fs"), http = require("http"), path = require("path"), vm = require("vm");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "../../..");
const SHOTS = path.resolve(process.argv[2] || "verify-shots");
const TYPES = { ".html": "text/html", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png" };
let failures = 0;
const check = (name, ok, got) => {
  if (!ok) failures++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` (got ${JSON.stringify(got)})`}`);
};

const server = http.createServer((req, res) => {
  const name = new URL(req.url, "http://localhost").pathname;
  fs.readFile(path.join(ROOT, name === "/" ? "index.html" : name), (err, body) => {
    res.writeHead(err ? 404 : 200, { "Content-Type": TYPES[path.extname(name)] || "text/html" });
    res.end(err ? "" : body);
  });
});

function backend() {
  const tabs = {}, mail = [], headerWrites = [];
  const tab = (name) => (tabs[name] ??= []);
  const sheet = (rows) => ({
    getLastRow: () => rows.length,
    getLastColumn: () => rows[0].length,
    getRange: () => ({
      getValues: () => [[...rows[0]]],
      setValues([header]) { rows[0] = [...header]; headerWrites.push([...header]); return this; },
      setFontWeight() {},
    }),
    appendRow: (row) => rows.push(row),
  });
  const sandbox = {
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    SpreadsheetApp: { getActiveSpreadsheet: () => ({
      getSheetByName: (n) => tabs[n] && sheet(tabs[n]), insertSheet: (n) => sheet(tab(n)) }) },
    MailApp: { sendEmail: (...args) => mail.push(args) },
    ContentService: { MimeType: {}, createTextOutput: (text) => ({ setMimeType: () => text }) },
  };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "google-apps-script.js"), "utf8"), sandbox);
  const rows = (name) => (tabs[name] || []).slice(1).map((r) => Object.fromEntries(tabs[name][0].map((h, i) => [h, r[i]])));
  return { post: (contents) => sandbox.doPost({ postData: { contents } }), rows, mail, headerWrites };
}

function surveyHeaders() {
  const api = backend();
  for (const fields of [{}, {}, { role: "founder" }, { role: "student" }]) {
    const response = api.post(JSON.stringify({ type: "survey", email: "test@example.com", ...fields }));
    check("survey submission succeeds", JSON.parse(response).ok, response);
  }
  const rows = api.rows("survey");
  check("only new survey columns need a header write", api.headerWrites.length === 2, api.headerWrites);
  check("later answers reach their new column", rows.length === 4 && rows[2].role === "founder" && rows[3].role === "student", rows);
}

async function visit(browser, viewport, query = "") {
  const context = await browser.newContext({ viewport });
  context.setDefaultTimeout(8000);
  const page = await context.newPage();
  const api = backend(), net = { down: false, posts: 0 }, stray = [], errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === base) return route.continue();
    if (url.hostname !== "script.google.com") { stray.push(url.href); return route.abort(); }
    net.posts++;
    if (net.down) return route.abort();
    await route.fulfill({ body: api.post(route.request().postData()), contentType: "application/json",
      headers: { "Access-Control-Allow-Origin": "*" } });
  });
  await page.goto(base + "/" + query);
  await page.locator(".launch-shield").waitFor({ state: "detached" }); // the 2 s launch curtain eats input
  return { page, api, net, stray, errors };
}

// full-page screenshot once animations settle (3 s at most, as a looping one never does), and a check that nothing is wider than the window
async function look(page, name) {
  await page.evaluate(() => Promise.race([
    Promise.allSettled(document.getAnimations().map((a) => a.finished)),
    new Promise((done) => setTimeout(done, 3000)),
  ]));
  await page.screenshot({ path: path.join(SHOTS, name + ".png"), fullPage: true });
  const [content, screen] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  check(`${name}: no sideways scroll`, content <= screen, [content, screen]);
}
const join = async (page, email) => { await page.fill("#email", email); await page.click("#waitlist button"); };
const onQuestion = (page, n) => page.waitForFunction((want) =>
  document.querySelector("#count").textContent.startsWith(want + " /") && !document.querySelector(".stage.out, .stage.in") && !moving, n);

async function happyPath(browser) {
  const { page, api, net, stray, errors } = await visit(browser, { width: 1280, height: 800 }, "?ref=friend_1");
  await look(page, "desktop-home");
  await join(page, "not-an-email");
  check("bad email is refused, nothing sent", net.posts === 0 && (await page.textContent("#status")) === "please enter a valid email", net.posts);
  await join(page, "=test@example.com");
  await onQuestion(page, 1);
  const [row = {}] = api.rows("waitlist");
  check("signup row: email with formula guard", row.email === "'=test@example.com", row);
  check("signup row: referral code", row.ref === "'friend_1", row);
  check("invite link carries the saved code", (await page.inputValue("#invite-link")).endsWith("?ref=" + row.code.slice(1)), row.code);
  check("one notification email", api.mail.length === 1, api.mail);

  await page.keyboard.press("b"); // founder
  await onQuestion(page, 2);
  await page.click('.opt[data-value="other"]');
  check("single choice: empty other blocks next", await page.isDisabled("#next"));
  await page.fill("#otherInput", "lynx");
  await page.press("#otherInput", "Enter");
  await onQuestion(page, 3);
  for (let i = 0; i < 4; i++) await page.locator(".opt").nth(i).click();
  const picked = await page.locator('.opt[aria-pressed="true"]').count();
  check("pick up to 3 keeps 3", picked === 3, picked);
  await look(page, "desktop-survey");
  await page.click("#back");
  await onQuestion(page, 2);
  check("back keeps the written answer", (await page.inputValue("#otherInput")) === "lynx");
  await page.click("#next");
  for (const n of [3, 4, 5, 6]) { await onQuestion(page, n); await page.click("#skip"); }
  await page.getByText("thank you.").waitFor();
  const [survey = {}] = api.rows("survey");
  check("survey row: answers", survey.role === "founder" && survey.browser === "other: lynx", survey);
  check("survey row: skipped questions left out", !("blockers" in survey) && !("price" in survey), survey);
  check("signup and survey: no other site contacted, no page errors", !stray.length && !errors.length, { stray, errors });
}

async function brokenEndpoint(browser) {
  const { page, api, net, stray, errors } = await visit(browser, { width: 390, height: 844 });
  await look(page, "mobile-home");
  net.down = true;
  await join(page, "test@example.com");
  await page.getByText("something went wrong. please try again.").waitFor();
  check("failed signup can be retried", await page.isEnabled("#waitlist button"));
  net.down = false;
  await page.click("#waitlist button");
  await onQuestion(page, 1);
  await page.click('.opt[data-value="student"]');
  await onQuestion(page, 2);
  await look(page, "mobile-survey");
  net.down = true;
  for (const n of [2, 3, 4, 5, 6]) { await onQuestion(page, n); await page.click("#skip"); }
  await page.locator("#retry").waitFor();
  net.down = false;
  await page.click("#retry");
  await page.getByText("thank you.").waitFor();
  const rows = api.rows("survey");
  check("survey retry saves the answers once", rows.length === 1 && rows[0].role === "student", rows);
  check("failures and retries: no other site contacted, no page errors", !stray.length && !errors.length, { stray, errors });
}

let base;
(async () => {
  surveyHeaders();
  fs.mkdirSync(SHOTS, { recursive: true });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  try {
    await Promise.all([happyPath, brokenEndpoint].map((run) =>
      run(browser).catch((e) => check(`${run.name} finished`, false, e.message.split("\n")[0]))));
  } finally { await browser.close(); server.close(); }
  console.log(failures ? `${failures} failed` : `all passed, screenshots in ${SHOTS}`);
  process.exitCode = failures ? 1 : 0;
})();
