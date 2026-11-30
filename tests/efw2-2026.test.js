"use strict";

// EFW2 tax year 2026 file. Positions are read back with the numbers printed in
// SSA Publication No. 42-007 (TY2026, dated 11/12/2026), not with the builder's
// own tables: see docs/certification/efw2/ssa-efw2-ty2026-layout-notes.md.

const test = require("node:test");
const assert = require("node:assert/strict");
const { buildEfw2File, validSignaturePin } = require("../services/w2/efw2");

const field = (line, start, length) => line.slice(start - 1, start - 1 + length);

const SUBMITTER = {
  ein: "12-3456789",
  bsoUserId: "abcd1234",
  contactName: "Dana Whitfield",
  contactPhone: "(215) 555-0100",
  contactEmail: "payroll@example.com",
  companyName: "Ledger Street Bakery LLC",
  address1: "100 Ledger Way",
  address2: "Suite 2",
  city: "Philadelphia",
  state: "PA",
  zip: "19103",
};

function w2(overrides = {}) {
  return {
    taxYear: "2026",
    employerEIN: "12-3456789",
    employerName: "Ledger Street Bakery LLC",
    employerAddress1: "100 Ledger Way",
    employerCity: "Philadelphia",
    employerState: "PA",
    employerZip: "19103",
    employeeSSN: "123-45-6789",
    employeeFirstName: "Jordan",
    employeeLastName: "Example",
    employeeAddress1: "200 Record Street",
    employeeAddress2: "Apt 4",
    employeeCity: "Philadelphia",
    employeeState: "PA",
    employeeZip: "19104-1234",
    box1: "52000",
    box2: "4060",
    box3: "52000",
    box4: "3224",
    box5: "52000",
    box6: "754",
    ...overrides,
  };
}

function build(list, extra = {}) {
  return buildEfw2File({ submitter: SUBMITTER, w2s: list.map((formData, i) => ({ label: `W-2 ${i + 1}`, formData })), ...extra });
}

function lines(result) {
  assert.equal(result.ok, true, result.errors.join(" | "));
  assert.ok(result.text.endsWith("\r\n"));
  const out = result.text.split("\r\n");
  assert.equal(out.pop(), "");
  for (const line of out) {
    assert.equal(line.length, 512);
    assert.match(line, /^[\x20-\x7e]+$/);
  }
  return out;
}

test("EFW2 2026: record order RA RE RW RT RF for a plain W-2 (no RO, no RU, no RS)", () => {
  const out = lines(build([w2()]));
  assert.deepEqual(out.map((l) => l.slice(0, 2)), ["RA", "RE", "RW", "RT", "RF"]);
});

test("EFW2 2026: RA submitter fields at the publication's positions", () => {
  const [ra] = lines(build([w2()]));
  assert.equal(field(ra, 3, 9), "123456789");
  assert.equal(field(ra, 12, 8), "ABCD1234");
  assert.equal(field(ra, 20, 4), "    "); // vendor code only for off-the-shelf software
  assert.equal(field(ra, 29, 1), "0");
  assert.equal(field(ra, 36, 2), "98");
  assert.equal(field(ra, 38, 57).trimEnd(), "LEDGER STREET BAKERY LLC");
  assert.equal(field(ra, 95, 22).trimEnd(), "SUITE 2"); // location address
  assert.equal(field(ra, 117, 22).trimEnd(), "100 LEDGER WAY"); // delivery address
  assert.equal(field(ra, 139, 22).trimEnd(), "PHILADELPHIA");
  assert.equal(field(ra, 161, 2), "PA");
  assert.equal(field(ra, 163, 5), "19103");
  assert.equal(field(ra, 217, 57).trimEnd(), "LEDGER STREET BAKERY LLC");
  assert.equal(field(ra, 396, 27).trimEnd(), "DANA WHITFIELD");
  assert.equal(field(ra, 423, 15).trimEnd(), "2155550100");
  assert.equal(field(ra, 446, 40).trimEnd(), "payroll@example.com"); // email may be lower case
  assert.equal(field(ra, 500, 1), "L");
  assert.equal(field(ra, 501, 12), " ".repeat(12));
});

test("EFW2 2026: RE employer fields, Tax Jurisdiction blank, signature PIN at 319", () => {
  const pin = "S-123456-6";
  assert.equal(validSignaturePin(pin), true);
  const out = lines(build([w2()], { employers: { default: { kindOfEmployer: "N", employmentCode: "R", signaturePin: pin } } }));
  const re = out[1];
  assert.equal(field(re, 3, 4), "2026");
  assert.equal(field(re, 7, 1), " ");
  assert.equal(field(re, 8, 9), "123456789");
  assert.equal(field(re, 26, 1), "0");
  assert.equal(field(re, 40, 57).trimEnd(), "LEDGER STREET BAKERY LLC");
  assert.equal(field(re, 119, 22).trimEnd(), "100 LEDGER WAY");
  assert.equal(field(re, 163, 2), "PA");
  assert.equal(field(re, 165, 5), "19103");
  assert.equal(field(re, 174, 1), "N");
  assert.equal(field(re, 219, 1), "R");
  assert.equal(field(re, 220, 1), " ");
  assert.equal(field(re, 319, 10), pin);
  assert.equal(field(re, 329, 184), " ".repeat(184));
});

test("EFW2 2026: RW employee identity and boxes 1-7 in cents with an assumed decimal", () => {
  const rw = lines(build([w2({ box1: "52,000.99", box7: "1234.56" })]))[2];
  assert.equal(field(rw, 3, 9), "123456789");
  assert.equal(field(rw, 12, 15).trimEnd(), "JORDAN");
  assert.equal(field(rw, 42, 20).trimEnd(), "EXAMPLE");
  assert.equal(field(rw, 66, 22).trimEnd(), "APT 4");
  assert.equal(field(rw, 88, 22).trimEnd(), "200 RECORD STREET");
  assert.equal(field(rw, 132, 2), "PA");
  assert.equal(field(rw, 134, 5), "19104");
  assert.equal(field(rw, 139, 4), "1234");
  assert.equal(field(rw, 188, 11), "00005200099"); // $52,000.99, not rounded
  assert.equal(field(rw, 199, 11), "00000406000");
  assert.equal(field(rw, 210, 11), "00005200000");
  assert.equal(field(rw, 221, 11), "00000322400");
  assert.equal(field(rw, 232, 11), "00005200000");
  assert.equal(field(rw, 243, 11), "00000075400");
  assert.equal(field(rw, 254, 11), "00000123456");
  assert.equal(field(rw, 265, 11), " ".repeat(11)); // "Blank" fields are blanks, not zeros
  assert.equal(field(rw, 276, 11), "00000000000"); // unused money fields are zeros
  assert.equal(field(rw, 496, 17), " ".repeat(17));
});

test("EFW2 2026: box 12 codes go to their RW and RO fields, codes TP/TT/TA in the new RO fields", () => {
  const out = lines(
    build([
      w2({
        box12aCode: "D",
        box12aAmount: "3000.50",
        box12bCode: "DD",
        box12bAmount: "8000",
        box12cCode: "TP",
        box12cAmount: "8400",
        box12dCode: "TT",
        box12dAmount: "1500.25",
        box14bCode1: "102",
        box14bCode2: "201",
        box8: "300",
        retirementPlan: true,
      }),
    ])
  );
  assert.deepEqual(out.map((l) => l.slice(0, 2)), ["RA", "RE", "RW", "RO", "RT", "RU", "RF"]);
  const [, , rw, ro, rt, ru, rf] = out;
  assert.equal(field(rw, 287, 11), "00000300050"); // D
  assert.equal(field(rw, 463, 11), "00000800000"); // DD
  assert.equal(field(rw, 486, 1), "0");
  assert.equal(field(rw, 488, 1), "1"); // retirement plan
  assert.equal(field(rw, 489, 1), "0");
  assert.equal(field(rw, 490, 3), "102"); // primary tipped occupation code
  assert.equal(field(rw, 493, 3), "201"); // secondary
  assert.equal(field(ro, 12, 11), "00000030000"); // box 8 allocated tips
  assert.equal(field(ro, 23, 11), "00000000000"); // combined A+B: through TY2025 only
  assert.equal(field(ro, 232, 11), "00000840000"); // TP
  assert.equal(field(ro, 243, 11), "00000150025"); // TT
  assert.equal(field(ro, 254, 21), " ".repeat(21));
  assert.equal(field(rt, 3, 7), "0000001");
  assert.equal(field(rt, 10, 15), "000000005200000");
  assert.equal(field(rt, 145, 15), "000000000300050"); // D
  assert.equal(field(rt, 295, 15), "000000000800000"); // DD
  assert.equal(field(ru, 3, 7), "0000001");
  assert.equal(field(ru, 10, 15), "000000000030000");
  assert.equal(field(ru, 310, 15), "000000000840000"); // TP
  assert.equal(field(ru, 325, 15), "000000000150025"); // TT
  assert.equal(field(rf, 8, 9), "000000001");
});

test("EFW2 2026: codes A and B use the separate RO fields, never the combined one", () => {
  const ro = lines(build([w2({ box12aCode: "A", box12aAmount: "12.40", box12bCode: "B", box12bAmount: "2.90" })]))[3];
  assert.equal(field(ro, 1, 2), "RO");
  assert.equal(field(ro, 23, 11), "00000000000");
  assert.equal(field(ro, 155, 11), "00000001240");
  assert.equal(field(ro, 166, 11), "00000000290");
});

test("EFW2 2026: box 11 split by section 457, one RE per employer, totals and RF count", () => {
  const out = lines(
    build([
      w2({ box11: "500", box11Type: "457" }),
      w2({ employeeSSN: "123-45-6790", employeeFirstName: "Sam", box1: "1000", box11: "250", box11Type: "non457" }),
      w2({ employerEIN: "98-7654321", employerName: "Harbor Lane Studio Inc", employeeSSN: "222-33-4444" }),
    ])
  );
  assert.deepEqual(out.map((l) => l.slice(0, 2)), ["RA", "RE", "RW", "RW", "RT", "RE", "RW", "RT", "RF"]);
  assert.equal(field(out[2], 353, 11), "00000050000"); // 457
  assert.equal(field(out[2], 375, 11), "00000000000");
  assert.equal(field(out[3], 375, 11), "00000025000"); // not 457
  const rt = out[4];
  assert.equal(field(rt, 3, 7), "0000002");
  assert.equal(field(rt, 10, 15), "000000005300000"); // 52,000 + 1,000
  assert.equal(field(rt, 235, 15), "000000000050000");
  assert.equal(field(rt, 265, 15), "000000000025000");
  assert.equal(field(out[5], 8, 9), "987654321");
  assert.equal(field(out[8], 8, 9), "000000003");
});

test("EFW2 2026: names and addresses are upper-case ASCII without accents", () => {
  const rw = lines(build([w2({ employeeFirstName: "José", employeeLastName: "Muñoz-O'Neil", employeeCity: "Peñuelas" })]))[2];
  assert.equal(field(rw, 12, 15).trimEnd(), "JOSE");
  assert.equal(field(rw, 42, 20).trimEnd(), "MUNOZ-O'NEIL");
  assert.equal(field(rw, 110, 22).trimEnd(), "PENUELAS");
});

test("EFW2 2026: the file is refused with plain reasons when required facts are missing", () => {
  const bad = buildEfw2File({
    submitter: { ...SUBMITTER, bsoUserId: "123", contactEmail: "nope", ein: "07-1234567" },
    w2s: [{ label: "Jordan", formData: w2({ employeeSSN: "666-12-3456", box11: "100" }) }],
    employers: { default: { signaturePin: "S-123456-7" } },
  });
  assert.equal(bad.ok, false);
  const all = bad.errors.join(" | ");
  assert.match(all, /BSO User ID/);
  assert.match(all, /Contact email/);
  assert.match(all, /Submitter EIN/);
  assert.match(all, /Jordan: .*Social Security number|Jordan: the SSN cannot be filed/);
  assert.match(all, /box 11 has an amount/);
  assert.match(all, /Signature PIN/);
});

test("EFW2 2026: duplicate SSNs under one employer are refused", () => {
  const out = build([w2(), w2({ box1: "10" })]);
  assert.equal(out.ok, false);
  assert.match(out.errors.join(" "), /same SSN/);
});

test("EFW2 2026: Employer Signature PIN check digit (Luhn)", () => {
  assert.equal(validSignaturePin("S-123456-6"), true);
  assert.equal(validSignaturePin("S-123456-7"), false);
  assert.equal(validSignaturePin("S-12345-6"), false);
  assert.equal(validSignaturePin("123456-6"), false);
});
