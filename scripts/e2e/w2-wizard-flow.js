"use strict";
// Drives the W-2 wizard in a headless browser against the local harness.
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");
const BASE = process.env.E2E_BASE || "http://127.0.0.1:5055";
const SHOTS = path.join(__dirname, "shots");
fs.mkdirSync(SHOTS, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1500 }, acceptDownloads: true });
  const { token } = await (await fetch(BASE + "/__test/login")).json();
  await ctx.addInitScript((t) => { try { localStorage.setItem("tokens", t); } catch (e) {} }, token);
  const page = await ctx.newPage();
  const out = { problems: [] };
  page.on("pageerror", (e) => { if (!/Stripe\.js/.test(e.message)) out.problems.push(e.message); });
  page.on("response", async (r) => { if (r.url().includes("w2-wizard/preview")) console.log("PREVIEW", r.status(), (await r.text().catch(() => "")).slice(0, 300)); });
  await page.goto(BASE + "/w2-wizard");
  const gate = page.locator(".w2-auth-gate input[type=checkbox]");
  if (await gate.count()) {
    await gate.check();
    await page.locator(".w2-auth-gate button").first().click();
  }
  const fill = async (name, value) => {
    const el = page.locator(`[name="${name}"]`).first();
    const tag = await el.evaluate((n) => n.tagName);
    if (tag === "SELECT") await el.selectOption(value); else await el.fill(value);
  };
  await page.waitForSelector('[name="employerEIN"]');
  for (const [k, v] of Object.entries({ employerEIN: "12-3456789", employerName: "Ledger Street Bakery LLC", employerAddress1: "100 Ledger Way", employerCity: "Philadelphia", employerState: "PA", employerZip: "19103" })) await fill(k, v);
  await page.click('button:has-text("Continue")');
  await page.waitForSelector('[name="employeeSSN"]');
  for (const [k, v] of Object.entries({ employeeSSN: "123-45-6789", employeeFirstName: "Jordan", employeeLastName: "Example", employeeAddress1: "200 Record Street", employeeCity: "Philadelphia", employeeState: "PA", employeeZip: "19104" })) await fill(k, v);
  await page.click('button:has-text("Continue")');
  await page.waitForSelector('[name="box1"]');
  out.box9Present = (await page.locator('[name="box9"]').count()) > 0;
  for (const [k, v] of Object.entries({ box1: "52000", box2: "4060", box3: "52000", box4: "3224", box5: "52000", box6: "754", box12aCode: "TP", box12aAmount: "8400", box14Line1: "PA SUI 36.40", state1: "PA", employerStateId1: "12345678", stateWages1: "52000", stateTax1: "1596.40" })) await fill(k, v);
  // First without the 14b code: the review step must say what to fix.
  await page.locator('button:has-text("Review")').last().click().catch(() => page.locator('.btn-secondary').last().click());
  await page.waitForSelector('[role="alert"], iframe[title="W-2 Preview"]', { timeout: 30000 });
  out.firstAttempt = (await page.locator('[role="alert"]').innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 200);
  await page.screenshot({ path: path.join(SHOTS, "w2-1-needs-14b.png"), fullPage: true });
  await page.click('button:has-text("Back to wages")');
  await page.waitForSelector('[name="box14bCode1"]');
  await fill("box14bCode1", "102");
  await page.locator('.w2-nav-buttons .btn-secondary').last().click();
  await page.waitForSelector('iframe[title="W-2 Preview"]', { timeout: 30000 }).catch(async (e) => {
    console.log("STATE", (await page.locator(".w2-form-card").first().innerText().catch(() => "")).slice(0, 800));
    throw e;
  });
  out.previewSrc = await page.locator('iframe[title="W-2 Preview"]').getAttribute("src");
  await page.fill('input[placeholder="Promo code"]', "LOCAL-E2E-CODE");
  await page.click('button:has-text("Apply")');
  await page.waitForSelector('.w2-done button >> text=/Download/i', { timeout: 60000 }).catch(() => out.problems.push("no download button after the promo code"));
  await page.evaluate(() => { window.open = (u) => { window.__opened = u; return null; }; });
  const dl = page.locator('.w2-done button', { hasText: /Download/i });
  if (await dl.count()) { await dl.first().click(); out.downloadUrl = await page.evaluate(() => window.__opened); }
  await page.screenshot({ path: path.join(SHOTS, "w2-2-done.png"), fullPage: true });
  out.bodyAfterPayment = (await page.locator(".w2-form-card").innerText()).replace(/\s+/g, " ").slice(0, 300);
  if (out.downloadUrl) { const r = await fetch(out.downloadUrl); out.download = { status: r.status, bytes: (await r.arrayBuffer()).byteLength, disposition: r.headers.get("content-disposition") }; }
  // SSA e-file from My W-2s.
  await page.goto(BASE + "/dashboard/w2s");
  await page.waitForSelector(".dx-efile", { timeout: 30000 }).catch(() => out.problems.push("no e-file panel on My W-2s"));
  const label = (t) => page.locator(".dx-efile .form-group", { hasText: t }).locator("input");
  await label("BSO User ID").fill("ABCD1234");
  await label("Contact name").fill("Dana Whitfield");
  await label("Contact phone").fill("215 555 0100");
  await label("Contact email").fill("payroll@example.com");
  await page.screenshot({ path: path.join(SHOTS, "w2-3-efile-form.png"), fullPage: true });
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 30000 }).catch(() => null),
    page.click('.dx-efile button:has-text("Download e-file")'),
  ]);
  if (!download) {
    out.problems.push("no e-file download");
    out.efileError = (await page.locator(".dx-efile").innerText().catch(() => "")).replace(/\s+/g, " ").slice(-400);
  } else {
    const file = await download.path();
    const text = require("fs").readFileSync(file, "latin1");
    const recs = text.split("\r\n").filter(Boolean);
    out.efile = { name: download.suggestedFilename(), records: recs.map((l) => l.slice(0, 2)).join(" "), allLength512: recs.every((l) => l.length === 512), rwBox1: recs.find((l) => l.startsWith("RW")).slice(187, 198), tipCode: recs.find((l) => l.startsWith("RW")).slice(489, 492) };
  }
  await page.waitForSelector(".dx-efile .sx-status", { timeout: 5000 }).catch(() => {});
  await page.screenshot({ path: path.join(SHOTS, "w2-4-efile-done.png"), fullPage: true });
  await browser.close();
  console.log(JSON.stringify(out, null, 1));
})();
