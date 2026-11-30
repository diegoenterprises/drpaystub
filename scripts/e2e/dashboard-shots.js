"use strict";
// Dashboard screenshots with a signed-in demo user and a few paid orders.
const { chromium } = require("playwright");
const path = require("path");
const BASE = process.env.E2E_BASE || "http://127.0.0.1:5055";
(async () => {
  const theme = process.argv[2] || "light";
  const { token } = await (await fetch(`${BASE}/__test/login`)).json();
  // Two paid orders owned by the demo user.
  for (const [emp, co, dates, pays] of [["Jordan Example", "Ledger Street Bakery LLC", ["22/11/2026", "06/12/2026"], ["27/11/2026", "11/12/2026"]], ["Sam Rivera", "Harbor Lane Studio Inc", ["31/12/2026"], ["05/01/2027"]]]) {
    const fd = new FormData();
    fd.append("params", JSON.stringify({ company_name: co, company_state: "PENNSYLVANIA", emailAddress: "o@example.com", worker_type: "Employee", employee_name: emp, ssid: "XXX-XX-6789", employee_state: "PENNSYLVANIA", maritial_status: "Single Taxpayers", employment_status: "Salary", annual_salary: "78000", pay_frequency: "Bi-Weekly", startDate: "11/09/2026", pay_dates: dates, actual_pay_dates: pays, check_numbers: dates.map((_, i) => String(i + 1)), hire_date: "01/01/2020", EmployeeHiredIn2021: false, additions: [], deductions: [], otherBenefits: [] }));
    fd.append("company_image", "null");
    const r = await (await fetch(`${BASE}/api/paystub/save-stub`, { method: "POST", body: fd, headers: { Authorization: `Bearer ${token}` } })).json();
    await fetch(`${BASE}/api/paystub/redeem-coupon`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ paystubId: r.paystub._id, code: "LOCAL-E2E-CODE" }) });
    await fetch(`${BASE}/api/paystub/getZip`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ paystubId: r.paystub._id, template: 1 }) });
  }
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 1000 }, colorScheme: theme });
  await ctx.addInitScript(([t, th]) => { try { localStorage.setItem("tokens", t); localStorage.setItem("theme", th); } catch (e) {} document.addEventListener("DOMContentLoaded", () => document.documentElement.setAttribute("data-theme", th)); }, [token, theme]);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => { if (!/Stripe\.js/.test(e.message)) errors.push(e.message); });
  await page.goto(BASE + "/dashboard");
  await page.waitForSelector(".dx-title", { timeout: 20000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(__dirname, "shots", `dashboard-${theme}.png`), fullPage: true });
  console.log(JSON.stringify({ errors }));
  await browser.close();
})();
