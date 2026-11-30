"use strict";

// Fills the IRS's 2026 Form W-2 (templates/fw2.pdf) from validated data.
//
// The template is the IRS's own fill-in PDF. Its first page is the IRS notice
// that Copy A printed from it is for information only and must not be filed
// with the SSA (file electronically through SSA Business Services Online, or
// on the official scannable form). That page is kept in every output.

const fs = require("fs");
const path = require("path");
const { PDFDocument, rgb, degrees, StandardFonts } = require("pdf-lib");

const TEMPLATE_PATH = path.join(__dirname, "..", "..", "templates", "fw2.pdf");

// Copy A uses f1_XX / c1_X; every other copy uses f2_XX / c2_X.
const COPIES = Object.freeze([
  { prefix: "CopyA", f: "f1", c: "c1", box12: "Line12_ReadOrder" },
  { prefix: "Copy1", f: "f2", c: "c2", box12: "Box12_ReadOrder" },
  { prefix: "CopyB", f: "f2", c: "c2", box12: "Box12_ReadOrder" },
  { prefix: "CopyC", f: "f2", c: "c2", box12: "Box12_ReadOrder" },
  { prefix: "Copy2", f: "f2", c: "c2", box12: "Box12_ReadOrder" },
  { prefix: "CopyD", f: "f2", c: "c2", box12: "Box12_ReadOrder" },
]);

function joinLines(parts) {
  return parts.map((part) => (part === undefined || part === null ? "" : String(part).trim())).filter(Boolean);
}

/** Field values for one W-2, from the request and its validated values. */
function buildFillData(raw, normalized) {
  const d = { ...raw, ...normalized };
  const cityLine = (city, state, zip) => joinLines([city, joinLines([state, zip]).join(" ")]).join(", ");
  return {
    employeeSSN: normalized.employeeSSN,
    employerEIN: normalized.employerEIN,
    employerNameAndAddress: joinLines([
      d.employerName,
      d.employerAddress1,
      d.employerAddress2,
      cityLine(d.employerCity, d.employerState, d.employerZip),
    ]).join("\n"),
    controlNumber: d.controlNumber,
    employeeFirstName: d.employeeFirstName,
    employeeLastName: d.employeeLastName,
    employeeSuffix: d.employeeSuffix,
    employeeFullAddress: joinLines([
      d.employeeAddress1,
      d.employeeAddress2,
      cityLine(d.employeeCity, d.employeeState, d.employeeZip),
    ]).join("\n"),
    box1: d.box1, box2: d.box2, box3: d.box3, box4: d.box4, box5: d.box5, box6: d.box6,
    box7: d.box7, box8: d.box8, box10: d.box10, box11: d.box11,
    box12: ["a", "b", "c", "d"].map((letter) => [d[`box12${letter}Code`], d[`box12${letter}Amount`]]),
    statutoryEmployee: d.statutoryEmployee === true || d.statutoryEmployee === "true",
    retirementPlan: d.retirementPlan === true || d.retirementPlan === "true",
    thirdPartySickPay: d.thirdPartySickPay === true || d.thirdPartySickPay === "true",
    box14a: (normalized.box14aLines || []).join("\n"),
    box14b: normalized.box14bCodes || [],
    stateLines: [1, 2].map((line) => ({
      state: d[`state${line}`],
      employerStateId: d[`employerStateId${line}`],
      stateWages: d[`stateWages${line}`],
      stateTax: d[`stateTax${line}`],
      localWages: d[`localWages${line}`],
      localTax: d[`localTax${line}`],
      localityName: d[`localityName${line}`],
    })),
  };
}

function fillCopy(form, copy, data) {
  const name = (suffix) => `topmostSubform[0].${copy.prefix}[0].${suffix}`;
  const setText = (suffix, value) => {
    if (value === undefined || value === null || value === "") return;
    try {
      form.getTextField(name(suffix)).setText(String(value));
    } catch (_) {
      // a field missing from one copy is left blank
    }
  };
  const setCheck = (suffix, on) => {
    if (!on) return;
    try {
      form.getCheckBox(name(suffix)).check();
    } catch (_) {
      // a field missing from one copy is left blank
    }
  };
  const { f, c } = copy;

  setText(`BoxA_ReadOrder[0].${f}_01[0]`, data.employeeSSN); // a
  setText(`Col_Left[0].${f}_02[0]`, data.employerEIN); // b
  setText(`Col_Left[0].${f}_03[0]`, data.employerNameAndAddress); // c
  setText(`Col_Left[0].${f}_04[0]`, data.controlNumber); // d
  setText(`Col_Left[0].FirstName_ReadOrder[0].${f}_05[0]`, data.employeeFirstName); // e
  setText(`Col_Left[0].LastName_ReadOrder[0].${f}_06[0]`, data.employeeLastName);
  setText(`Col_Left[0].${f}_07[0]`, data.employeeSuffix);
  setText(`Col_Left[0].${f}_08[0]`, data.employeeFullAddress); // f

  setText(`Col_Right[0].Box1_ReadOrder[0].${f}_09[0]`, data.box1);
  setText(`Col_Right[0].${f}_10[0]`, data.box2);
  setText(`Col_Right[0].Box3_ReadOrder[0].${f}_11[0]`, data.box3);
  setText(`Col_Right[0].${f}_12[0]`, data.box4);
  setText(`Col_Right[0].Box5_ReadOrder[0].${f}_13[0]`, data.box5);
  setText(`Col_Right[0].${f}_14[0]`, data.box6);
  setText(`Col_Right[0].Box7_ReadOrder[0].${f}_15[0]`, data.box7);
  setText(`Col_Right[0].${f}_16[0]`, data.box8);
  // Box 9 (f_17) stays blank on the 2026 form.
  setText(`Col_Right[0].Box10_ReadOrder[0].${f}_18[0]`, data.box10);
  setText(`Col_Right[0].${f}_19[0]`, data.box11);

  data.box12.forEach(([code, amount], index) => {
    setText(`Col_Right[0].${copy.box12}[0].${f}_${20 + index * 2}[0]`, code);
    setText(`Col_Right[0].${copy.box12}[0].${f}_${21 + index * 2}[0]`, amount);
  });

  setCheck(`Col_Right[0].Statutory_ReadOrder[0].${c}_2[0]`, data.statutoryEmployee);
  setCheck(`Col_Right[0].Retirement_ReadOrder[0].${c}_3[0]`, data.retirementPlan);
  setCheck(`Col_Right[0].${c}_4[0]`, data.thirdPartySickPay);

  setText(`Col_Right[0].${f}_28[0]`, data.box14a); // 14a Other (multi-line)
  setText(`Col_Right[0].${f}_29[0]`, data.box14b[0]); // 14b first code
  setText(`Col_Right[0].${f}_30[0]`, data.box14b[1]); // 14b second code

  const [one, two] = data.stateLines;
  setText(`Boxes15_ReadOrder[0].Box15_ReadOrder[0].${f}_31[0]`, one.state);
  setText(`Boxes15_ReadOrder[0].${f}_32[0]`, one.employerStateId);
  setText(`Boxes15_ReadOrder[0].${f}_33[0]`, two.state);
  setText(`Boxes15_ReadOrder[0].${f}_34[0]`, two.employerStateId);
  setText(`Box16_ReadOrder[0].${f}_35[0]`, one.stateWages);
  setText(`Box16_ReadOrder[0].${f}_36[0]`, two.stateWages);
  setText(`Box17_ReadOrder[0].${f}_37[0]`, one.stateTax);
  setText(`Box17_ReadOrder[0].${f}_38[0]`, two.stateTax);
  setText(`Box18_ReadOrder[0].${f}_39[0]`, one.localWages);
  setText(`Box18_ReadOrder[0].${f}_40[0]`, two.localWages);
  setText(`Box19_ReadOrder[0].${f}_41[0]`, one.localTax);
  setText(`Box19_ReadOrder[0].${f}_42[0]`, two.localTax);
  setText(`${f}_43[0]`, one.localityName);
  setText(`${f}_44[0]`, two.localityName);
}

/**
 * @param {object} fillData from buildFillData
 * @param {{ preview?: boolean }} options a preview carries PREVIEW marks
 * @returns {Promise<Uint8Array>} the flattened PDF
 */
async function renderW2(fillData, options = {}) {
  const pdfDoc = await PDFDocument.load(fs.readFileSync(TEMPLATE_PATH), { ignoreEncryption: true });
  const form = pdfDoc.getForm();
  for (const copy of COPIES) fillCopy(form, copy, fillData);
  form.flatten();

  if (options.preview) {
    const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    for (const page of pdfDoc.getPages()) {
      const { width, height } = page.getSize();
      page.drawText("PREVIEW", {
        x: width / 2 - 170,
        y: height * 0.55,
        size: 80,
        font: bold,
        color: rgb(0.45, 0.45, 0.45),
        opacity: 0.2,
        rotate: degrees(-35),
      });
      page.drawText("PREVIEW - NOT FOR FILING OR DISTRIBUTION", {
        x: width / 2 - 170,
        y: height - 22,
        size: 12,
        font: bold,
        color: rgb(0.7, 0.15, 0.15),
        opacity: 0.8,
      });
    }
  }
  pdfDoc.setProducer("Saurellius by Dr. Paystub Corp.");
  pdfDoc.setCreator("Saurellius");
  return pdfDoc.save({ updateFieldAppearances: false });
}

module.exports = { COPIES, TEMPLATE_PATH, buildFillData, fillCopy, renderW2 };
