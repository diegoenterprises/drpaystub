"use strict";
// Drives the built wizard in a real (headless) browser against the local harness
// (see harness-server.js). Screenshots land in scripts/e2e/shots/.
//   node scripts/e2e/wizard-flow.js [scenarioName ...]
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const BASE = process.env.E2E_BASE || "http://127.0.0.1:5055";
const SHOTS = path.join(__dirname, "shots");
fs.mkdirSync(SHOTS, { recursive: true });

const SCENARIOS = {
  salaryPA: {
    company: { name: "Ledger Street Bakery LLC", address: "100 Ledger Way", city: "Philadelphia", state: "PENNSYLVANIA", zip: "19103", ein: "12-3456789", manager: "Dana Whitfield", logo: "test-logo.png" },
    worker: { type: "Employee", name: "Jordan Example", ssn4: "6789", city: "Philadelphia", state: "PENNSYLVANIA", zip: "19104", filing: "Single Taxpayers", children: "1", otherDependents: "", multipleJobs: false, extra: "25" },
    pay: { kind: "Salary", salary: "78000", start: "09 / Nov / 2026", frequency: "Bi-Weekly", extraPayDates: 1, checks: ["7001", "7002"] },
    promo: "LOCAL-E2E-CODE",
  },
  hourlyNYC2027: {
    company: { name: "Harbor Lane Studio Inc", address: "55 Water St", city: "New York", state: "NEW YORK", zip: "10041", ein: "98-7654321", manager: "Priya Raman" },
    worker: { type: "Employee", name: "Sam Rivera", ssn4: "4321", city: "New York", state: "NEW YORK", zip: "10002", filing: "Married Jointly & Surviving Spouses", children: "2", otherDependents: "1", multipleJobs: true, extra: "" },
    pay: { kind: "Hourly", rate: "42.50", start: "16 / Dec / 2026", frequency: "Semi-Monthly", extraPayDates: 1, hours: ["88", "86.5"], checks: ["2201", "2202"],
      addition: { description: "Bonus", amount: "500", ytd: "500", payDate: "apply-to-all" },
      deduction: { description: "401(k)", amount: "150", ytd: "150", payDate: "apply-to-all" },
      benefit: { title: "Employer health premium", amount: "212.50", payDate: "apply-to-all" } },
    promo: "LOCAL-E2E-CODE",
  },
  contractorTX: {
    company: { name: "Mesa Verde Design Co", address: "9 Canyon Rd", city: "Austin", state: "TEXAS", zip: "78701", ein: "45-1112223", manager: "Lee Ortiz" },
    worker: { type: "Contractor", name: "Avery Stone", ssn4: "1122", city: "Austin", state: "TEXAS", zip: "78702", filing: "Single Taxpayers", children: "", otherDependents: "", multipleJobs: false, extra: "" },
    pay: { kind: "Salary", salary: "60000", start: "01 / Nov / 2026", frequency: "Monthly", extraPayDates: 0, checks: ["88"] },
    promo: "LOCAL-E2E-CODE",
  },
  marylandCounty: {
    company: { name: "Chesapeake Tool Works", address: "12 Dock St", city: "Annapolis", state: "MARYLAND", zip: "21401", ein: "52-0001112", manager: "Pat Nguyen" },
    worker: { type: "Employee", name: "Morgan Hale", ssn4: "9090", city: "Rockville", state: "MARYLAND", zip: "20850", county: "Montgomery", filing: "Head of Household", children: "", otherDependents: "", multipleJobs: false, extra: "" },
    pay: { kind: "Salary", salary: "96000.50", start: "30 / Nov / 2026", frequency: "Weekly", extraPayDates: 5, checks: ["1", "2", "3", "4", "5", "6"] },
    payByCard: true,
  },
};

async function run(name, scenario, browser) {
  const out = { name, problems: [], consoleErrors: [], failedRequests: [], badResponses: [] };
  const context = await browser.newContext({ viewport: { width: 1280, height: 1500 }, acceptDownloads: true });
  const page = await context.newPage();
  page.on("pageerror", (e) => { if (!/Stripe\.js/.test(e.message)) out.problems.push("pageerror: " + e.message); });
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) out.consoleErrors.push(m.text().slice(0, 300)); });
  page.on("requestfailed", (r) => { if (r.url().startsWith(BASE) && !/\.pdf$/.test(r.url())) out.failedRequests.push(`${r.method()} ${r.url()} ${r.failure() && r.failure().errorText}`); });
  page.on("response", (r) => { if (r.url().startsWith(BASE + "/api/") && r.status() >= 400) out.badResponses.push(`${r.status()} ${r.request().method()} ${r.url().replace(BASE, "")}`); });
  const shot = (label) => page.screenshot({ path: path.join(SHOTS, `${name}-${label}.png`), fullPage: true });
  const setDate = async (locator, text) => {
    await locator.click();
    await locator.fill(text);
    await locator.press("Enter");
    await page.keyboard.press("Escape");
  };

  await page.goto(BASE + "/paystubs", { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".auth-gate-cta, #company_name", { timeout: 30000 });
  if (await page.locator(".auth-gate-cta").count()) {
    await page.locator(".terms-checkbox-label input").check();
    await page.locator(".auth-gate-cta").click();
  }

  // ── Step 1 ──
  const c = scenario.company;
  await page.waitForSelector("#company_name");
  await page.fill("#company_name", c.name);
  await page.fill("#company_address", c.address);
  await page.fill("#company_city", c.city);
  await page.selectOption("#company_state", c.state);
  await page.fill("#companyZipCode", c.zip);
  await page.fill("#company_ein", c.ein);
  await page.fill("#emailAddress", "owner@example.com");
  await page.fill("#manager", c.manager);
  if (c.logo) await page.setInputFiles("#company_image", path.join(__dirname, c.logo));
  await shot("1-company");
  await page.click('button:has-text("Employee Information")');

  // ── Step 2 ──
  const w = scenario.worker;
  await page.waitForSelector("#employee_name");
  await page.check(`input[name="employment_status"][value="${w.type}"]`);
  await page.fill("#employee_name", w.name);
  await page.click('input[name="ssid"]');
  await page.keyboard.type(w.ssn4, { delay: 30 });
  await page.fill("#employee_city", w.city);
  await page.selectOption("#employee_state", w.state);
  await page.fill("#employeeZipCode", w.zip);
  if (w.county) {
    await page.waitForSelector("#employee_county", { timeout: 5000 });
    await page.fill("#employee_county", w.county);
  }
  out.countyFieldShown = (await page.locator("#employee_county").count()) > 0;
  await page.selectOption("#maritial_status", w.filing);
  if (w.children) await page.selectOption("#noOfDependants", w.children);
  if (await page.locator("#w4_other_dependents").count()) {
    if (w.otherDependents) await page.selectOption("#w4_other_dependents", w.otherDependents);
    if (w.multipleJobs) await page.check("#w4_multiple_jobs");
    if (w.extra) await page.fill("#w4_extra_withholding", w.extra);
  }
  out.ssnValue = await page.inputValue('input[name="ssid"]');
  await shot("2-worker");
  await page.click('button:has-text("Salary Information")');

  // ── Step 3 ──
  const p = scenario.pay;
  await page.waitForSelector('input[name="employment_status"][value="Salary"]');
  await page.check(`input[name="employment_status"][value="${p.kind}"]`);
  if (p.kind === "Salary") {
    await page.waitForSelector("#annual_salary");
    await page.click("#annual_salary");
    await page.keyboard.type(p.salary, { delay: 20 });
  } else {
    await page.waitForSelector("#hourly_rate");
    await page.fill("#hourly_rate", p.rate);
  }
  await setDate(page.locator("input#payDate").first(), p.start);
  await page.selectOption("#pay_frequency", p.frequency);
  for (let i = 0; i < p.extraPayDates; i++) {
    await page.locator(".addPayDate", { hasText: "Pay Date" }).first().click();
  }
  await page.waitForTimeout(300);
  if (p.kind === "Hourly") {
    const hours = page.locator('input[name="hours_worked"]');
    for (let i = 0; i < p.hours.length; i++) await hours.nth(i).fill(p.hours[i]);
  }
  if (p.addition) {
    await page.locator(".addPayDate", { hasText: "Additions" }).click();
    await page.fill('input[name="description"]', p.addition.description);
    await page.selectOption('select[name="payDate2"]', p.addition.payDate);
    await page.fill('input[name="currentAmount"]', p.addition.amount);
    await page.fill('input[name="ytdAmount"]', p.addition.ytd);
  }
  if (p.deduction) {
    await page.locator(".addPayDate", { hasText: "Deductions" }).click();
    await page.fill('input[name="description2"]', p.deduction.description);
    await page.selectOption('select[name="payDate3"]', p.deduction.payDate);
    await page.fill('input[name="currentAmount2"]', p.deduction.amount);
    await page.fill('input[name="ytdAmount2"]', p.deduction.ytd);
  }
  if (p.benefit) {
    await page.locator(".addPayDate", { hasText: "Benefit" }).click();
    await page.fill('input[name="title"]', p.benefit.title);
    await page.locator('select[name="payDate2"]').last().selectOption(p.benefit.payDate);
    await page.fill('input[name="amount"]', p.benefit.amount);
  }
  out.payTypeRadio = { hourly: await page.isChecked('input[name="employment_status"][value="Hourly"]'), salaried: await page.isChecked('input[name="employment_status"][value="Salary"]') };
  const checks = page.locator('input[name="check_number"]');
  out.payRows = await checks.count();
  for (let i = 0; i < p.checks.length && i < out.payRows; i++) await checks.nth(i).fill(p.checks[i]);
  out.payDateLabels = await page.locator(".paydate-label").allInnerTexts();
  await page.locator("#customCheck1").check({ force: true });
  await shot("3-pay");
  out.invalidBeforeSubmit = await page.evaluate(() => Array.from(document.querySelectorAll("form :invalid")).map((el) => `${el.tagName} name=${el.getAttribute("name")} value=${JSON.stringify(el.value)} msg=${el.validationMessage}`));
  await page.click('button:has-text("Review Your Stub")');

  // ── Step 4 ──
  try {
    await page.waitForSelector('iframe[title^="Paystub preview"], h3.my-3', { timeout: 45000 });
  } catch (error) {
    await shot("stuck");
    out.problems.push("step 4 never appeared; invalid fields: " + JSON.stringify(out.invalidBeforeSubmit));
    await context.close();
    return out;
  }
  out.step4Error = (await page.locator("h3.my-3").count()) ? await page.locator("h3.my-3").innerText() : null;
  if (out.step4Error) {
    await shot("4-error");
    await context.close();
    return out;
  }
  out.previewCount = await page.locator('iframe[title^="Paystub preview"]').count();
  out.previewSrc = await page.locator('iframe[title^="Paystub preview"]').first().getAttribute("src");
  out.taxSummary = await page.locator("form .text-muted[style*='13px'] div").allInnerTexts();
  // all template buttons become available
  await page.waitForFunction(() => Array.from(document.querySelectorAll("form button.btn")).filter((b) => /^Template \d+$/.test(b.textContent.trim())).length === 21, null, { timeout: 120000 }).catch(() => out.problems.push("not all 21 templates finished loading"));
  await page.locator("button", { hasText: /^Template 7$/ }).click();
  out.template7Src = await page.locator('iframe[title^="Paystub preview"]').first().getAttribute("src");
  out.orderSummary = (await page.locator(".checkout-summary").innerText().catch(() => "")).replace(/\s+/g, " ");
  await shot("4-preview");

  let paystubId = null;
  if (scenario.promo) {
    // wrong code first, then the right one
    await page.fill(".checkout-promo-input", "DIEGOX1911");
    await page.click(".checkout-promo-btn");
    await page.waitForSelector(".checkout-promo-error", { timeout: 5000 }).catch(() => out.problems.push("no invalid-code message for the old public code"));
    await page.fill(".checkout-promo-input", scenario.promo);
    await page.click(".checkout-promo-btn");
    await page.waitForSelector('button:has-text("Click here to Download")', { timeout: 15000 });
    await shot("4-free");
    await Promise.all([
      page.waitForURL(/\/paystubs\/success\//, { timeout: 15000 }),
      page.click('button:has-text("Click here to Download")'),
    ]);
  } else if (scenario.payByCard) {
    // The card form itself is Stripe's; here the harness marks the server-side
    // payment as succeeded, exactly as Stripe's confirmation would.
    const state = await (await fetch(BASE + "/__test/state")).json();
    paystubId = state.paystubs[state.paystubs.length - 1].id;
    const before = await page.evaluate(async (id) => {
      const r = await fetch("/api/paystub/getZip", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ paystubId: id, template: 7 }) });
      return r.status;
    }, paystubId);
    out.getZipBeforePayment = before;
    await fetch(`${BASE}/__test/mark-paid/${paystubId}`, { method: "POST" });
    await page.goto(`${BASE}/paystubs/success/${paystubId}?template=7`);
  }
  await page.waitForSelector(".success-download-btn, .success-title--loading", { timeout: 60000 });
  await page.waitForSelector(".success-download-btn", { timeout: 60000 }).catch(() => {});
  out.successUrl = page.url().replace(BASE, "");
  out.successText = (await page.locator(".success-card").innerText()).replace(/\s+/g, " ");
  await shot("5-success");
  if (await page.locator(".success-download-btn").count()) {
    await page.evaluate(() => { window.open = (u) => { window.__opened = u; return null; }; });
    await page.click(".success-download-btn");
    const opened = await page.evaluate(() => window.__opened);
    if (opened) {
      const response = await fetch(opened);
      const bytes = Buffer.from(await response.arrayBuffer());
      out.download = { url: opened.replace(BASE, ""), status: response.status, type: response.headers.get("content-type"), bytes: bytes.length, zipMagic: bytes.slice(0, 2).toString("latin1") === "PK" };
      if (response.status !== 200 || !out.download.zipMagic) out.problems.push("download link did not return a zip");
    } else {
      out.problems.push("download button opened nothing");
    }
    out.downloadedLabel = (await page.locator(".success-download-btn").innerText()).trim();
  } else {
    out.problems.push("success page did not offer the download");
  }
  await context.close();
  return out;
}

(async () => {
  const wanted = process.argv.slice(2);
  const names = wanted.length ? wanted : Object.keys(SCENARIOS);
  const browser = await chromium.launch();
  const results = [];
  for (const name of names) {
    try {
      results.push(await run(name, SCENARIOS[name], browser));
    } catch (error) {
      results.push({ name, crashed: String(error && error.message).slice(0, 600) });
    }
  }
  await browser.close();
  console.log(JSON.stringify(results, null, 1));
})();
