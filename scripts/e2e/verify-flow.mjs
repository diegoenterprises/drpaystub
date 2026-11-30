// Pay stub -> final PDFs with verification codes -> public lookup.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const B = process.env.E2E_BASE || "http://127.0.0.1:5055";
const j = async (r) => ({ status: r.status, body: await r.json().catch(() => null) });
const post = async (p, body) => j(await fetch(B + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));
const log = (label, v) => console.log(label.padEnd(36), typeof v === "string" ? v : JSON.stringify(v).slice(0, 320));
const stored = {
  company_name: "Ledger Street Bakery LLC", company_city: "Philadelphia", company_state: "PENNSYLVANIA", emailAddress: "owner@example.com",
  worker_type: "Employee", employee_name: "Jordan Example", ssid: "XXX-XX-6789", employee_city: "Philadelphia", employee_state: "PENNSYLVANIA",
  maritial_status: "Single Taxpayers", employment_status: "Salary", annual_salary: "78000", pay_frequency: "Bi-Weekly", startDate: "11/09/2026",
  pay_dates: ["22/11/2026", "06/12/2026"], actual_pay_dates: ["27/11/2026", "11/12/2026"], check_numbers: ["7001", "7002"],
  hire_date: "01/03/2021", EmployeeHiredIn2021: false, additions: [], deductions: [], otherBenefits: [], company_website: "ledgerstreet.example",
};
const fd = new FormData(); fd.append("params", JSON.stringify(stored)); fd.append("company_image", "null");
const id = (await j(await fetch(B + "/api/paystub/save-stub", { method: "POST", body: fd }))).body.paystub._id;
const t = await post("/api/paystub/templates", { paystubId: id, template: 1, format: "mailer", printGuides: true });
log("mailer preview", t.body.templates);
await post("/api/paystub/redeem-coupon", { paystubId: id, code: "LOCAL-E2E-CODE" });
const z = await post("/api/paystub/getZip", { paystubId: id, template: 1, format: "mailer", printGuides: false });
log("final (mailer, no printed lines)", { format: z.body.format, verifications: z.body.verifications });
const code = z.body.verifications[0].code;
const v = await j(await fetch(`${B}/api/verify/${code}`));
log("lookup", v.body);
log("lookup with dashes, lower case", (await j(await fetch(`${B}/api/verify/${code.toLowerCase().replace(/(.{4})/g, "$1-")}`))).body.status);
const typo = code.slice(0, 5) + (code[5] === "A" ? "B" : "A") + code.slice(6);
log("one character mistyped", await j(await fetch(`${B}/api/verify/${typo}`)));
// Fingerprint of the issued file matches the record; an edited copy does not.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verify-"));
const zipBytes = Buffer.from(await (await fetch(`${B}/${z.body.zipSrc.replace(/^public\//, "")}`)).arrayBuffer());
fs.writeFileSync(path.join(dir, "s.zip"), zipBytes);
execFileSync("unzip", ["-q", "-o", path.join(dir, "s.zip"), "-d", dir]);
const pdfs = fs.readdirSync(dir).filter((f) => f.endsWith(".pdf"));
const hashes = pdfs.map((f) => createHash("sha256").update(fs.readFileSync(path.join(dir, f))).digest("hex"));
log("issued file matches the record", hashes.includes(v.body.documentSha256));
const edited = Buffer.from(fs.readFileSync(path.join(dir, pdfs[0]))); edited[edited.length - 20] ^= 1;
log("edited file matches", createHash("sha256").update(edited).digest("hex") === v.body.documentSha256);
fs.writeFileSync(path.join(dir, "first.pdf"), fs.readFileSync(path.join(dir, pdfs[0])));
console.log("PDF_DIR", dir);
let limited = 0; for (let i = 0; i < 35; i++) if ((await fetch(`${B}/api/verify/${code}`)).status === 429) limited++;
log("rate limit after 30 a minute", limited > 0);
