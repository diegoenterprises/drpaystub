"use strict";

// 2026 Form W-2: validation against the 2026 General Instructions for Forms
// W-2 and W-3, and the boxes each value lands in on the IRS's 2026 form.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const { PDFDocument } = require("pdf-lib");

const { validateW2 } = require("../services/w2/validation");
const { buildFillData, fillCopy, COPIES, TEMPLATE_PATH, renderW2 } = require("../services/w2/form");
const { BOX12_CODES, TIPPED_OCCUPATION_CODES } = require("../services/w2/rules-2026");

function request(overrides) {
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
    employeeCity: "Philadelphia",
    employeeState: "PA",
    employeeZip: "19104",
    box1: "52000.00",
    box2: "4060.00",
    box3: "52000.00",
    box4: "3224.00",
    box5: "52000.00",
    box6: "754.00",
    state1: "PA",
    employerStateId1: "12345678",
    stateWages1: "52000.00",
    stateTax1: "1596.40",
    ...overrides,
  };
}

test("a correct 2026 W-2 passes with no errors or warnings", () => {
  const { errors, warnings, normalized } = validateW2(request());
  assert.deepEqual(errors, []);
  assert.deepEqual(warnings, []);
  assert.equal(normalized.employeeSSN, "123-45-6789");
  assert.equal(normalized.employerEIN, "12-3456789");
});

test("the 2026 box 12 code list has TA, TP and TT and no longer has CC", () => {
  for (const code of ["TA", "TP", "TT", "II", "DD", "AA", "W"]) assert.ok(BOX12_CODES[code], code);
  assert.equal(BOX12_CODES.CC, undefined);
  const { errors } = validateW2(request({ box12aCode: "CC", box12aAmount: "100" }));
  assert.match(errors.join(" "), /not a 2026 box 12 code/);
});

test("code TP needs a Treasury Tipped Occupation Code in box 14b; up to two, from the IRS list or 000", () => {
  assert.equal(Object.keys(TIPPED_OCCUPATION_CODES).length, 72); // 71 occupations + "000"
  const tips = { box12aCode: "TP", box12aAmount: "8400.00" };
  assert.match(validateW2(request(tips)).errors.join(" "), /Box 14b/);
  const ok = validateW2(request({ ...tips, box14bCode1: "102", box14bCode2: "000" }));
  assert.deepEqual(ok.errors, []);
  assert.deepEqual(ok.normalized.box14bCodes, ["102", "000"]);
  assert.match(validateW2(request({ ...tips, box14bCode1: "999" })).errors.join(" "), /not a Treasury Tipped Occupation Code/);
  assert.match(validateW2(request({ ...tips, box14bCode1: "102", box14bCode2: "102" })).errors.join(" "), /once/);
  assert.match(validateW2(request({ box14bCode1: "102" })).warnings.join(" "), /only when cash tips/);
});

test("social security: boxes 3 and 7 cannot exceed the $184,500 wage base; box 4 at most $11,439", () => {
  const over = validateW2(request({ box3: "180000", box7: "5000", box4: "11439", box1: "185000", box5: "185000", box6: "2682.50" }));
  assert.match(over.errors.join(" "), /wage base of \$184,500\.00/);
  const tax = validateW2(request({ box3: "184500", box4: "11500", box1: "190000", box5: "190000", box6: "2755" }));
  assert.match(tax.errors.join(" "), /Box 4 cannot exceed \$11,439\.00/);
  const mismatch = validateW2(request({ box4: "3000.00" }));
  assert.match(mismatch.warnings.join(" "), /6\.2% of boxes 3 and 7 is \$3,224\.00/);
});

test("Medicare: box 6 is checked against 1.45% plus 0.9% above $200,000", () => {
  // 250,000 x 1.45% + 50,000 x 0.9% = 3,625 + 450 = 4,075
  const ok = validateW2(request({ box1: "250000", box3: "184500", box4: "11439", box5: "250000", box6: "4075.00", stateWages1: "250000", stateTax1: "7675" }));
  assert.deepEqual(ok.warnings, []);
  const low = validateW2(request({ box1: "250000", box3: "184500", box4: "11439", box5: "250000", box6: "3625.00", stateWages1: "250000", stateTax1: "7675" }));
  assert.match(low.warnings.join(" "), /Medicare tax on box 5 is \$4,075\.00/);
});

test("identifiers, amounts and state lines are checked", () => {
  const bad = validateW2(
    request({
      employeeSSN: "000-12-3456",
      employerEIN: "07-1234567",
      box1: "12,34.5x",
      state1: "ZZ",
      localWages1: "100",
      employeeLastName: "",
    })
  );
  const text = bad.errors.join(" | ");
  assert.match(text, /Box a/);
  assert.match(text, /Box b/);
  assert.match(text, /Box 1/);
  assert.match(text, /"ZZ" is not a state/);
  assert.match(text, /Box 20, line 1/);
  assert.match(text, /Box e/);
  assert.match(validateW2(request({ taxYear: "2025" })).errors.join(" "), /2026 Form W-2/);
  assert.match(validateW2(request({ box9: "123" })).warnings.join(" "), /Box 9 is not used/);
});

test("values land in the right boxes of every copy of the IRS 2026 form, including 14a and 14b", async () => {
  const data = request({
    box12aCode: "TP",
    box12aAmount: "8400.00",
    box12bCode: "TT",
    box12bAmount: "1250.00",
    box14Line1: "PA SUI 36.40",
    box14Line2: "Union dues 240.00",
    box14bCode1: "102",
    retirementPlan: true,
  });
  const { errors, normalized } = validateW2(data);
  assert.deepEqual(errors, []);
  const fill = buildFillData(data, normalized);
  const pdf = await PDFDocument.load(fs.readFileSync(TEMPLATE_PATH), { ignoreEncryption: true });
  assert.equal(pdf.getTitle(), "2026 Form W-2");
  const form = pdf.getForm();
  for (const copy of COPIES) fillCopy(form, copy, fill);
  const read = (copy, suffix) => form.getTextField(`topmostSubform[0].${copy}[0].${suffix}`).getText();
  for (const copy of ["Copy1", "CopyB", "CopyC", "Copy2", "CopyD"]) {
    assert.equal(read(copy, "BoxA_ReadOrder[0].f2_01[0]"), "123-45-6789");
    assert.equal(read(copy, "Col_Right[0].Box1_ReadOrder[0].f2_09[0]"), "52000.00");
    assert.equal(read(copy, "Col_Right[0].Box12_ReadOrder[0].f2_20[0]"), "TP");
    assert.equal(read(copy, "Col_Right[0].Box12_ReadOrder[0].f2_21[0]"), "8400.00");
    assert.equal(read(copy, "Col_Right[0].Box12_ReadOrder[0].f2_22[0]"), "TT");
    assert.equal(read(copy, "Col_Right[0].f2_28[0]"), "PA SUI 36.40\nUnion dues 240.00"); // 14a
    assert.equal(read(copy, "Col_Right[0].f2_29[0]"), "102"); // 14b
    assert.equal(read(copy, "Col_Right[0].f2_30[0]") || "", "");
    assert.equal(read(copy, "Col_Right[0].f2_17[0]") || "", ""); // box 9 blank
    assert.ok(form.getCheckBox(`topmostSubform[0].${copy}[0].Col_Right[0].Retirement_ReadOrder[0].c2_3[0]`).isChecked());
  }
  assert.equal(read("CopyA", "Col_Right[0].Line12_ReadOrder[0].f1_20[0]"), "TP");
  assert.equal(read("CopyA", "Col_Right[0].f1_29[0]"), "102");
});

test("the final PDF is flattened and the preview carries PREVIEW marks", async () => {
  const data = request();
  const { normalized } = validateW2(data);
  const finalBytes = await renderW2(buildFillData(data, normalized), { preview: false });
  const previewBytes = await renderW2(buildFillData(data, normalized), { preview: true });
  const finalDoc = await PDFDocument.load(finalBytes, { ignoreEncryption: true, updateMetadata: false });
  assert.equal(finalDoc.getForm().getFields().length, 0);
  assert.equal(finalDoc.getProducer(), "Saurellius by Dr. Paystub Corp.");
  assert.ok(previewBytes.length > finalBytes.length);
});
