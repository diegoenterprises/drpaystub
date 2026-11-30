// Buyer pays and closes the page: the Stripe webhook must finish the order.
const B = process.env.E2E_BASE || "http://127.0.0.1:5055";
const j = async (r) => ({ status: r.status, body: await r.json().catch(() => null) });
const post = async (p, body) => j(await fetch(B + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));
const out = {};

// W-2
const w2 = {
  taxYear: "2026", employerEIN: "12-3456789", employerName: "Ledger Street Bakery LLC", employerAddress1: "100 Ledger Way", employerCity: "Philadelphia", employerState: "PA", employerZip: "19103",
  employeeSSN: "123-45-6789", employeeFirstName: "Jordan", employeeLastName: "Example", employeeAddress1: "200 Record Street", employeeCity: "Philadelphia", employeeState: "PA", employeeZip: "19104",
  box1: "52000", box2: "4060", box3: "52000", box4: "3224", box5: "52000", box6: "754",
};
const preview = await post("/api/w2-wizard/preview", w2);
const w2Id = preview.body.w2Id;
const pi = await j(await fetch(`${B}/api/w2-wizard/payment-intent?w2Id=${w2Id}`));
const intentId = pi.body.secret.split("_secret")[0];
out.w2Before = await j(await fetch(`${B}/__test/w2-state/${w2Id}`)).then((r) => r.body);
await fetch(`${B}/__test/w2-mark-paid/${w2Id}`, { method: "POST" });
out.w2Webhook = (await post("/api/stripe/webhook", { type: "payment_intent.succeeded", data: { object: { id: intentId, amount: 2000 } } })).status;
out.w2After = await j(await fetch(`${B}/__test/w2-state/${w2Id}`)).then((r) => r.body);
out.w2Replay = (await post("/api/stripe/webhook", { type: "payment_intent.succeeded", data: { object: { id: intentId, amount: 2000 } } })).status;
out.w2AfterReplay = await j(await fetch(`${B}/__test/w2-state/${w2Id}`)).then((r) => r.body);

// Pay stub
const stored = {
  company_name: "Ledger Street Bakery LLC", company_city: "Philadelphia", company_state: "PENNSYLVANIA", emailAddress: "owner@example.com",
  worker_type: "Employee", employee_name: "Jordan Example", ssid: "XXX-XX-6789", employee_city: "Philadelphia", employee_state: "PENNSYLVANIA",
  maritial_status: "Single Taxpayers", employment_status: "Salary", annual_salary: "78000", pay_frequency: "Bi-Weekly", startDate: "11/09/2026",
  pay_dates: ["22/11/2026"], actual_pay_dates: ["27/11/2026"], check_numbers: ["7001"],
  hire_date: "01/03/2021", EmployeeHiredIn2021: false, additions: [], deductions: [], otherBenefits: [],
};
const fd = new FormData(); fd.append("params", JSON.stringify(stored)); fd.append("company_image", "null");
const paystubId = (await j(await fetch(B + "/api/paystub/save-stub", { method: "POST", body: fd }))).body.paystub._id;
const ppi = await j(await fetch(`${B}/api/paystub/payment-intent?paystubId=${paystubId}`));
const pIntent = ppi.body.secret.split("_secret")[0];
await fetch(`${B}/__test/mark-paid/${paystubId}`, { method: "POST" });
out.stubWebhook = (await post("/api/stripe/webhook", { type: "payment_intent.succeeded", data: { object: { id: pIntent, amount: 2000 } } })).status;
const state = await j(await fetch(`${B}/__test/state`));
const doc = state.body.paystubs.find((p) => p.id === paystubId);
out.stubAfter = { paymentStatus: doc.paymentStatus, paidVia: doc.paidVia };

// A forged event for an intent that has not succeeded changes nothing.
const preview2 = await post("/api/w2-wizard/preview", { ...w2, employeeSSN: "123-45-6790" });
const pi2 = await j(await fetch(`${B}/api/w2-wizard/payment-intent?w2Id=${preview2.body.w2Id}`));
await post("/api/stripe/webhook", { type: "payment_intent.succeeded", data: { object: { id: pi2.body.secret.split("_secret")[0] } } });
out.unpaidAfterForgedEvent = await j(await fetch(`${B}/__test/w2-state/${preview2.body.w2Id}`)).then((r) => r.body);

console.log(JSON.stringify(out, null, 1));
const ok = out.w2Before.paymentStatus === "draft" && out.w2After.paymentStatus === "success" && out.w2After.zipFile && out.w2AfterReplay.zipFile === out.w2After.zipFile
  && out.stubAfter.paymentStatus === "success" && out.stubAfter.paidVia === "stripe" && out.unpaidAfterForgedEvent.paymentStatus === "draft";
console.log(ok ? "WEBHOOK FLOW OK" : "WEBHOOK FLOW FAILED");
process.exit(ok ? 0 : 1);
