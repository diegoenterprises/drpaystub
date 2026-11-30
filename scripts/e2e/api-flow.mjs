const B = "http://127.0.0.1:5055";
const j = async (r) => ({ status: r.status, body: await r.json().catch(() => null) });
const stored = {
  company_name: "Ledger Street Bakery LLC", company_address: "100 Ledger Way", company_city: "Philadelphia", company_state: "PENNSYLVANIA", companyZipCode: "19103", company_ein: "12-3456789", emailAddress: "owner@example.com",
  worker_type: "Employee", employee_name: "Jordan Example", ssid: "XXX-XX-6789", employee_city: "Philadelphia", employee_state: "PENNSYLVANIA", employeeZipCode: "19104", maritial_status: "Single Taxpayers",
  employment_status: "Salary", annual_salary: "78000", pay_frequency: "Bi-Weekly", startDate: "11/09/2026", pay_dates: ["22/11/2026", "06/12/2026"], actual_pay_dates: ["27/11/2026", "11/12/2026"], check_numbers: ["7001", "7002"],
  hire_date: "01/03/2021", EmployeeHiredIn2021: false, additions: [], deductions: [], otherBenefits: [], paymentStatus: "success", freeAccess: { granted: true }, paymentIntentId: "pi_forged",
};
const save = async (params) => { const fd = new FormData(); fd.append("params", JSON.stringify(params)); fd.append("company_image", "null"); return j(await fetch(B + "/api/paystub/save-stub", { method: "POST", body: fd })); };
const post = async (p, body) => j(await fetch(B + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));
const get = async (p) => j(await fetch(B + p));
const log = (label, v) => console.log(label.padEnd(46), typeof v === "string" ? v : JSON.stringify(v).slice(0, 260));

const s1 = await save(stored);
log("save-stub", { status: s1.status, ok: s1.body.status, paymentStatus: s1.body.paystub?.params?.paymentStatus, forgedFree: s1.body.paystub?.params?.freeAccess, forgedIntent: s1.body.paystub?.params?.paymentIntentId });
const id = s1.body.paystub._id;
const t = await post("/api/paystub/templates", { paystubId: id, template: 1 });
log("templates", { status: t.status, files: t.body.templates, summary: t.body.taxSummary?.map((x) => [x.paymentDate, x.rules.federal.taxYear, x.netPayCents]) });
const prev = await fetch(B + "/" + t.body.templates[0]);
log("preview file served", { status: prev.status, type: prev.headers.get("content-type"), bytes: (await prev.arrayBuffer()).byteLength });
log("getZip before payment", await post("/api/paystub/getZip", { paystubId: id, template: 1 }));
log("payment-intent (no id)", await get("/api/paystub/payment-intent?amount=1&discount=100"));
const pi = await get(`/api/paystub/payment-intent?paystubId=${id}&amount=1&discount=100`);
log("payment-intent (tamper attempt)", pi);
const pi2 = await get(`/api/paystub/payment-intent?paystubId=${id}`);
log("payment-intent again (reused)", { same: pi2.body.secret === pi.body.secret, amount: pi2.body.amount });
log("redeem wrong coupon", await post("/api/paystub/redeem-coupon", { paystubId: id, code: "DIEGOX1911" }));
log("getZip, unpaid intent", await post("/api/paystub/getZip", { paystubId: id, template: 1 }));
log("mark paid too little ($1)", (await j(await fetch(B + `/__test/mark-paid/${id}?amount=100`, { method: "POST" }))).body.ok);
log("getZip, underpaid", await post("/api/paystub/getZip", { paystubId: id, template: 1 }));
log("mark paid in full", (await j(await fetch(B + `/__test/mark-paid/${id}`, { method: "POST" }))).body.ok);
const z = await post("/api/paystub/getZip", { paystubId: id, template: 3 });
log("getZip, paid", z);
const zipRes = await fetch(B + "/" + z.body.zipSrc.replace(/^public\//, ""));
log("zip served", { status: zipRes.status, bytes: (await zipRes.arrayBuffer()).byteLength });
log("legacy guessable name blocked", (await get("/acme-payroll-8-2026-12345-2.pdf")).status);

// coupon path + contractor
const s2 = await save({ ...stored, worker_type: "Contractor", pay_dates: ["22/11/2026"], actual_pay_dates: ["27/11/2026"], check_numbers: ["1"] });
const id2 = s2.body.paystub._id;
const t2 = await post("/api/paystub/templates", { paystubId: id2, template: 2 });
log("contractor summary", t2.body.taxSummary?.map((x) => [x.workerType, x.netPayCents, x.notes]));
log("redeem right coupon", await post("/api/paystub/redeem-coupon", { paystubId: id2, code: "LOCAL-E2E-CODE" }));
log("payment-intent after coupon", await get(`/api/paystub/payment-intent?paystubId=${id2}`));
log("getZip via coupon", await post("/api/paystub/getZip", { paystubId: id2, template: 2 }));

// invalid inputs
log("save-stub bad json", await j(await (async () => { const fd = new FormData(); fd.append("params", "{not json"); return fetch(B + "/api/paystub/save-stub", { method: "POST", body: fd }); })()));
log("save-stub bad state", await save({ ...stored, employee_state: "ATLANTIS" }));
log("save-stub no pay dates", await save({ ...stored, pay_dates: [] }));
log("save-stub negative net", await save({ ...stored, deductions: [{ description: "Advance", payDate: "22/11/2026", amount: "99999", ytdAmount: "0" }] }));
log("templates unknown id", await post("/api/paystub/templates", { paystubId: "507f1f77bcf86cd799439011", template: 1 }));
log("templates bad template", await post("/api/paystub/templates", { paystubId: id, template: 99 }));
log("test-email without admin", (await get("/api/paystub/test-email?to=x@example.com")).status);
const state = (await get("/__test/state")).body;
log("intents created (amount cents)", state.created.map((c) => [c.amount, c.metadata.documents]));
log("paid states", state.paystubs.map((p) => [p.paymentStatus, p.paidVia]));
