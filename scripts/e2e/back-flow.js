"use strict";
// Fills steps 1-3, goes forward to the preview, then presses Back through every
// step and reports which entries survived.
const { chromium } = require("playwright");
const BASE = process.env.E2E_BASE || "http://127.0.0.1:5055";
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 1400 } })).newPage();
  const errs = []; page.on("pageerror", (e) => errs.push(e.message));
  await page.goto(BASE + "/paystubs");
  await page.waitForSelector(".auth-gate-cta, #company_name");
  if (await page.locator(".auth-gate-cta").count()) { await page.locator(".terms-checkbox-label input").check(); await page.locator(".auth-gate-cta").click(); }
  await page.fill("#company_name", "Back Test LLC"); await page.fill("#company_city", "Austin");
  await page.selectOption("#company_state", "TEXAS"); await page.fill("#company_ein", "12-3456789");
  await page.fill("#emailAddress", "owner@example.com");
  await page.click('button:has-text("Continue to employee")');
  await page.waitForSelector("#employee_name");
  await page.check('input[name="employment_status"][value="Employee"]');
  await page.fill("#employee_name", "Pat Back"); await page.click('input[name="ssid"]'); await page.keyboard.type("4321");
  await page.fill("#employee_city", "Dallas"); await page.selectOption("#employee_state", "TEXAS");
  await page.selectOption("#maritial_status", "Head of Household");
  await page.click('button:has-text("Continue to pay")');
  await page.waitForSelector('input[name="employment_status"][value="Salary"]');
  await page.check('input[name="employment_status"][value="Salary"]');
  await page.waitForSelector("#annual_salary"); await page.click("#annual_salary"); await page.keyboard.type("61000");
  const d = page.locator("input#payDate").first(); await d.click(); await d.fill("02 / Nov / 2026"); await d.press("Enter"); await page.keyboard.press("Escape");
  await page.selectOption("#pay_frequency", "Weekly");
  await page.waitForTimeout(300);
  await page.locator('input[name="check_number"]').first().fill("555");
  await page.locator("#customCheck1").check({ force: true });
  const step3 = async () => ({ salary: await page.inputValue("#annual_salary").catch(() => null), start: await page.inputValue("input#payDate").catch(() => null), freq: await page.inputValue("#pay_frequency").catch(() => null), check: await page.locator('input[name="check_number"]').first().inputValue().catch(() => null), terms: await page.isChecked("#customCheck1").catch(() => null) });
  const before3 = await step3();
  await page.click('button:has-text("Review your stub")');
  await page.waitForSelector('button:has-text("Back to pay")', { timeout: 45000 });
  await page.click('button:has-text("Back to pay")');
  await page.waitForSelector("#pay_frequency");
  await page.waitForTimeout(500);
  const after3 = await step3();
  await page.click('button:has-text("Back to employee")');
  await page.waitForSelector("#employee_name"); await page.waitForTimeout(300);
  const after2 = { type: await page.isChecked('input[name="employment_status"][value="Employee"]'), name: await page.inputValue("#employee_name"), ssn: await page.inputValue('input[name="ssid"]'), city: await page.inputValue("#employee_city"), state: await page.inputValue("#employee_state"), filing: await page.inputValue("#maritial_status") };
  await page.click('button:has-text("Back to company")');
  await page.waitForSelector("#company_name"); await page.waitForTimeout(300);
  const after1 = { name: await page.inputValue("#company_name"), city: await page.inputValue("#company_city"), state: await page.inputValue("#company_state"), ein: await page.inputValue("#company_ein"), email: await page.inputValue("#emailAddress") };
  // Forward again with the stepper buttons and check step 3 once more.
  await page.click('button:has-text("Continue to employee")'); await page.waitForSelector("#employee_name");
  await page.click('button:has-text("Continue to pay")'); await page.waitForSelector("#pay_frequency"); await page.waitForTimeout(500);
  const again3 = await step3();
  console.log(JSON.stringify({ before3, after3, after2, after1, again3, errs }, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
