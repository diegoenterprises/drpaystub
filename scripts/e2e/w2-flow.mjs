// W-2 API flow against the local harness (node scripts/e2e/harness-server.js).
const B = process.env.E2E_BASE || "http://127.0.0.1:5055";
const j = async (r) => ({ status: r.status, body: await r.json().catch(() => null) });
const post = async (p, body) => j(await fetch(B + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));
const get = async (p) => j(await fetch(B + p));
const log = (label, v) => console.log(label.padEnd(40), typeof v === "string" ? v : JSON.stringify(v).slice(0, 300));
const form = {
  taxYear: "2026", employerEIN: "12-3456789", employerName: "Ledger Street Bakery LLC", employerAddress1: "100 Ledger Way",
  employerCity: "Philadelphia", employerState: "PA", employerZip: "19103", employeeSSN: "123-45-6789",
  employeeFirstName: "Jordan", employeeLastName: "Example", employeeCity: "Philadelphia", employeeState: "PA", employeeZip: "19104",
  box1: "52000", box2: "4060", box3: "52000", box4: "3224", box5: "52000", box6: "754",
  box12aCode: "TP", box12aAmount: "8400", box14bCode1: "102", box14Line1: "PA SUI 36.40",
  state1: "PA", employerStateId1: "12345678", stateWages1: "52000", stateTax1: "1596.40",
};
log("preview, missing 14b code", await post("/api/w2-wizard/preview", { ...form, box14bCode1: "" }));
log("preview, bad SSN", await post("/api/w2-wizard/preview", { ...form, employeeSSN: "000-00-0000" }));
const p = await post("/api/w2-wizard/preview", form);
log("preview ok", p);
const id = p.body.w2Id;
const pv = await fetch(B + "/" + p.body.previewFile);
log("preview file", { status: pv.status, type: pv.headers.get("content-type"), bytes: (await pv.arrayBuffer()).byteLength });
log("preview file not in /public", (await fetch(B + "/" + p.body.previewFile.split("/").pop())).status);
log("generate before payment", await post("/api/w2-wizard/generate", { w2Id: id }));
log("payment intent", await get(`/api/w2-wizard/payment-intent?w2Id=${id}`));
log("wrong promo code", await post("/api/w2-wizard/redeem-coupon", { w2Id: id, code: "DIEGOX1911" }));
log("pay $1 only", (await j(await fetch(`${B}/__test/w2-mark-paid/${id}?amount=100`, { method: "POST" }))).body);
log("generate, underpaid", await post("/api/w2-wizard/generate", { w2Id: id }));
await fetch(`${B}/__test/w2-mark-paid/${id}`, { method: "POST" });
const g = await post("/api/w2-wizard/generate", { w2Id: id, box1: "999999" });
log("generate, paid", g);
const z = await fetch(B + "/" + g.body.zipFile);
log("zip download", { status: z.status, disposition: z.headers.get("content-disposition"), bytes: (await z.arrayBuffer()).byteLength });
log("guessed file name", (await fetch(`${B}/api/w2-wizard/file/w2-2026-${"0".repeat(32)}.pdf`)).status);
log("path traversal", (await fetch(`${B}/api/w2-wizard/file/..%2F..%2F.env`)).status);
log("e-file export (closed)", (await get(`/api/w2-wizard/efile/${id}`)).status);
const p2 = await post("/api/w2-wizard/preview", { ...form, employeeLastName: "Second" });
log("second W-2 via promo code", await post("/api/w2-wizard/redeem-coupon", { w2Id: p2.body.w2Id, code: "LOCAL-E2E-CODE" }));
log("generate via promo code", (await post("/api/w2-wizard/generate", { w2Id: p2.body.w2Id })).body.success);
