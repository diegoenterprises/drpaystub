const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const sharp = require("sharp");
const QRCode = require("qrcode");
const { detectImageType } = require("../middlewares/safeImageUpload");
const { readCompanyLogo } = require("./company-logo");
const { verificationUrl, shortVerificationUrl, formatCode } = require("./verification");

// ─── Saurellius Logo (SVG → PNG buffer, cached at module load) ──────────────
var _logoBuffer = null;
(function loadLogo() {
  var svgCandidates = [
    path.resolve(__dirname, "../assets/saurellius-logo.svg"),
    path.resolve(__dirname, "../client/public/saurellius-logo.svg"),
    path.resolve(__dirname, "../client/src/assets/img/saurellius-logo.svg"),
  ];
  var svgPath = null;
  for (var i = 0; i < svgCandidates.length; i++) {
    if (fs.existsSync(svgCandidates[i])) { svgPath = svgCandidates[i]; break; }
  }
  if (!svgPath) { console.warn("[PDF] Saurellius logo SVG not found — using fallback"); return; }
  sharp(svgPath)
    .resize(120, 120, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 0 } })
    .png()
    .toBuffer()
    .then(function(buf) { _logoBuffer = buf; console.log("[PDF] Saurellius logo loaded ("+buf.length+" bytes)"); })
    .catch(function(err) { console.warn("[PDF] Logo conversion failed:", err.message); });
})();

// ─── Document metadata ───────────────────────────────────────────────────────
// Every PDF says what actually produced it. A pay statement prepared here is the
// employer's own record, rendered by Saurellius; it must never claim to come
// from another company's payroll system.
const DOCUMENT_METADATA = Object.freeze({
  producer: "Saurellius by Dr. Paystub Corp.",
  creator: "Saurellius",
  author: "Dr. Paystub Corp.",
});

const PROVENANCE_LINE =
  "Prepared with Saurellius by Dr. Paystub Corp. from information supplied by the employer.";

function documentInfo(params, generationDate) {
  return {
    Title: "Pay Statement - " + ((params && params.employee_name) || "Employee"),
    Author: DOCUMENT_METADATA.author,
    Subject: "Pay Statement " + ((params && params.date) || ""),
    Keywords: "pay statement, earnings",
    Creator: DOCUMENT_METADATA.creator,
    Producer: DOCUMENT_METADATA.producer,
    CreationDate: generationDate,
    ModDate: generationDate,
  };
}

function generateDocumentHash(params) {
  const payload = JSON.stringify({
    company: params.company_name,
    employee: params.employee_name,
    date: params.date,
    net: params.net_pay,
    ts: params._generationTimestamp,
  });
  return crypto.createHash("sha256").update(payload).digest("hex").substring(0, 16).toUpperCase();
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

// Shortens a label so it never runs into the next column (current font).
function fitLabel(doc, text, maxWidth) {
  var label = String(text === undefined || text === null ? "" : text);
  if (doc.widthOfString(label) <= maxWidth) return label;
  while (label.length > 1 && doc.widthOfString(label + "...") > maxWidth) {
    label = label.slice(0, -1);
  }
  return label.replace(/\s+$/, "") + "...";
}

function fmt$(val) {
  const n = parseFloat(val);
  if (isNaN(n)) return "$0.00";
  return "$" + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function numberToWords(num) {
  if (num === 0) return "ZERO";
  const ones = ["","ONE","TWO","THREE","FOUR","FIVE","SIX","SEVEN","EIGHT","NINE",
    "TEN","ELEVEN","TWELVE","THIRTEEN","FOURTEEN","FIFTEEN","SIXTEEN","SEVENTEEN","EIGHTEEN","NINETEEN"];
  const tens = ["","","TWENTY","THIRTY","FORTY","FIFTY","SIXTY","SEVENTY","EIGHTY","NINETY"];
  function convert(n) {
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
    if (n < 1000) return ones[Math.floor(n / 100)] + " HUNDRED" + (n % 100 ? " " + convert(n % 100) : "");
    if (n < 1000000) return convert(Math.floor(n / 1000)) + " THOUSAND" + (n % 1000 ? " " + convert(n % 1000) : "");
    return convert(Math.floor(n / 1000000)) + " MILLION" + (n % 1000000 ? " " + convert(n % 1000000) : "");
  }
  const dollars = Math.floor(Math.abs(num));
  const cents = Math.round((Math.abs(num) - dollars) * 100);
  return convert(dollars) + " DOLLARS AND " + (cents < 10 ? "0" : "") + cents + "/100";
}

// ─── PDFKit Direct Paystub Renderer ──────────────────────────────────────────
// Renders paystubs directly using PDFKit's built-in Helvetica fonts.
// Zero system-font dependencies. Works on any OS including Azure Linux.
// Layout matches the reference earnings statement + check voucher design.

// ─── 6 Template Color Themes ─────────────────────────────────────────────────
// Matches the original EJS template CSS variables
var TEMPLATE_THEMES = {
  1: { TABLE_BG: [222,225,240], BORDER_CLR: [171,186,225], ENG_WORDS: [208,210,212], TOTAL_BG: [208,210,212] },       // Blue
  2: { TABLE_BG: [249,215,215], BORDER_CLR: [243,179,179], ENG_WORDS: [243,179,179], TOTAL_BG: [243,179,179] },       // Red/Pink
  3: { TABLE_BG: [241,217,235], BORDER_CLR: [231,193,221], ENG_WORDS: [231,193,221], TOTAL_BG: [231,193,221] },       // Purple/Mauve
  4: { TABLE_BG: [223,241,235], BORDER_CLR: [192,229,217], ENG_WORDS: [192,229,217], TOTAL_BG: [192,229,217] },       // Green
  5: { TABLE_BG: [245,228,177], BORDER_CLR: [239,217,151], ENG_WORDS: [239,217,151], TOTAL_BG: [239,217,151] },       // Gold
  6: { TABLE_BG: [179,245,239], BORDER_CLR: [136,221,213], ENG_WORDS: [136,221,213], TOTAL_BG: [136,221,213] },       // Teal
};

// ─── Mailer geometry (letter sheet, Z-fold pressure-seal self-mailer) ───────
// Positions in points (72 per inch), measured from the top and left edges.
// Published stock specifications used:
//  - Greatland 80349 "11\" Pressure Seal Multi-Purpose Z Fold Form", 8 1/2 x 11:
//    horizontal perforations 1/2", 3 2/3", 4 1/16", 6 5/6", 7 1/3", 7 5/6";
//    vertical perforations 1/2" left and right.
//  - Greatland 80346 / 80499 (8 1/2 x 14 pressure seal): the same 1/2" side
//    strips and a 1/2" strip "from the top".
//  - Laser check stock with the check at the bottom (Designs n Print 3442,
//    Taylor 9709B, Ennis/PrintXcel 3673 series): perforations every 3 2/3",
//    so the check is the bottom third and detaches at 7 1/3".
// A Z-fold puts the folds at 3 2/3" and 7 1/3". When the sheet is folded, the
// 1/2" strip at the top and the strips either side of the 7 1/3" fold stack
// on one long edge of the sealed mailer, and the side strips form its two
// short edges: the recipient tears off both sides and that edge to open it.
// The 4 1/16" perforation on the blank form is not drawn: its purpose is not
// published, and a line there would run through the earnings table.
const MAILER_GUIDES = Object.freeze({
  pageWidth: 612,
  pageHeight: 792,
  sideStripLeft: 36, // 1/2"
  sideStripRight: 576, // 8 1/2" - 1/2"
  topStrip: 36, // 1/2"
  foldUpper: 264, // 3 2/3"
  stripAboveCheck: 492, // 6 5/6"
  checkPerforation: 528, // 7 1/3": lower fold, check detaches here
  stripBelowCheck: 564, // 7 5/6"
});

// Areas the printed content must stay inside (between the tear strips).
const STATEMENT_AREA = Object.freeze({ x: 48, y: 44, width: 516, bottom: 486 });
const VOUCHER_AREA = Object.freeze({ x: 48, y: 570, width: 516, bottom: 786 });

// The standard (digital) layout: the original design at full size, with one
// dashed line above the check.
const STANDARD_STATEMENT_AREA = Object.freeze({ x: 30, y: 14, width: 552, bottom: 545 });
const STANDARD_VOUCHER_AREA = Object.freeze({ x: 30, y: 561, width: 552, bottom: 784 });
const STANDARD_TEAR_LINE_Y = 555;

const FORMATS = Object.freeze(["standard", "mailer"]);

/** Layout choice from the request: { format, printGuides }. */
function normalizeLayout(options) {
  const o = options || {};
  const format = FORMATS.includes(o.format) ? o.format : "standard";
  return {
    format,
    // Tear and fold lines are printed on the mailer layout unless the stock is
    // already perforated.
    printGuides: format === "mailer" ? o.printGuides !== false && o.printGuides !== "false" && o.printGuides !== "0" : false,
    verification: o.verification || null,
    preview: Boolean(o.preview),
  };
}

// The original single tear line and side marks of the standard layout.
function drawStandardGuides(doc) {
  var R = 582;
  doc.save();
  doc.dash(5, { space: 3 });
  doc.moveTo(30, STANDARD_TEAR_LINE_Y).lineTo(R, STANDARD_TEAR_LINE_Y).lineWidth(0.7).strokeColor([102, 102, 102]).stroke();
  doc.undash();
  doc.restore();
  doc.save();
  doc.rotate(90, { origin: [R + 10, 210] });
  doc.font("Helvetica").fontSize(6).fillColor([102, 102, 102]);
  doc.text("\u00A9 2024, 2025, 2026, SAURELLIUS", R + 7, 210, { lineBreak: false });
  doc.restore();
  doc.save();
  doc.rotate(90, { origin: [R + 10, 470] });
  doc.font("Helvetica-Bold").fontSize(7).fillColor([0, 0, 0]);
  doc.text("TEAR HERE", R + 7, 479, { lineBreak: false });
  doc.moveTo(R + 7, 470).lineTo(R + 13, 470).lineTo(R + 10, 475.5).closePath().fill([0, 0, 0]);
  doc.restore();
}

function perforation(doc, x1, y1, x2, y2) {
  doc.save();
  doc.dash(3, { space: 2 });
  doc.moveTo(x1, y1).lineTo(x2, y2).lineWidth(0.5).strokeColor([120, 120, 120]).stroke();
  doc.undash();
  doc.restore();
}

// Tear-off perforations, the fold mark and their labels, drawn on top of the
// page at the positions above.
function drawMailerGuides(doc) {
  var G = MAILER_GUIDES;
  var GRAY = [110, 110, 110];
  perforation(doc, G.sideStripLeft, 0, G.sideStripLeft, G.pageHeight);
  perforation(doc, G.sideStripRight, 0, G.sideStripRight, G.pageHeight);
  [G.topStrip, G.stripAboveCheck, G.checkPerforation, G.stripBelowCheck].forEach(function(yy) {
    perforation(doc, 0, yy, G.pageWidth, yy);
  });

  // Upper fold: short marks in both side strips (a fold, not a perforation).
  doc.save();
  doc.lineWidth(0.6).strokeColor(GRAY);
  doc.moveTo(6, G.foldUpper).lineTo(30, G.foldUpper).stroke();
  doc.moveTo(G.pageWidth - 30, G.foldUpper).lineTo(G.pageWidth - 6, G.foldUpper).stroke();
  doc.restore();
  doc.font("Helvetica").fontSize(5).fillColor(GRAY);
  doc.text("FOLD", 8, G.foldUpper + 2, { lineBreak: false });
  doc.text("FOLD", G.pageWidth - 28, G.foldUpper + 2, { lineBreak: false });

  // Side-strip labels, reading up the left strip and down the right strip.
  doc.save();
  doc.rotate(-90, { origin: [20, 400] });
  doc.font("Helvetica-Bold").fontSize(5.5).fillColor(GRAY);
  doc.text("TEAR OFF SIDE STRIP ALONG PERFORATION", 20 - 80, 400 - 3, { width: 160, align: "center", lineBreak: false });
  doc.restore();

  doc.save();
  doc.rotate(90, { origin: [G.pageWidth - 20, 150] });
  doc.font("Helvetica").fontSize(6).fillColor([102, 102, 102]);
  doc.text("\u00A9 2024, 2025, 2026, SAURELLIUS", G.pageWidth - 20 - 60, 150 - 3, { width: 120, align: "center", lineBreak: false });
  doc.restore();

  // "TEAR HERE" in the right strip, pointing down at the strips around the
  // lower fold (tearing them off also separates the check).
  var tearLabelCenter = G.stripAboveCheck - 44;
  doc.save();
  doc.rotate(90, { origin: [G.pageWidth - 20, tearLabelCenter] });
  doc.font("Helvetica-Bold").fontSize(7).fillColor([0, 0, 0]);
  doc.text("TEAR HERE", G.pageWidth - 20 - 30, tearLabelCenter - 3.5, { width: 60, align: "center", lineBreak: false });
  doc.restore();
  doc.moveTo(G.pageWidth - 23, G.stripAboveCheck - 12).lineTo(G.pageWidth - 17, G.stripAboveCheck - 12)
    .lineTo(G.pageWidth - 20, G.stripAboveCheck - 6).closePath().fill([0, 0, 0]);

  // Strip labels.
  doc.font("Helvetica").fontSize(5).fillColor(GRAY);
  doc.text("TEAR OFF", G.sideStripLeft + 6, G.topStrip / 2 - 2.5, { lineBreak: false });
  doc.text("TEAR OFF", G.sideStripLeft + 6, (G.stripAboveCheck + G.checkPerforation) / 2 - 2.5, { lineBreak: false });
  doc.text("TEAR OFF  \u00B7  CHECK SEPARATES AT THE FOLD", G.sideStripLeft + 6, (G.checkPerforation + G.stripBelowCheck) / 2 - 2.5, { lineBreak: false });
}

// Scale and offset that fit a block drawn in the original design coordinates
// (sourceX..sourceX+sourceWidth, sourceTop..sourceBottom) into an area.
function fitTransform(area, sourceX, sourceWidth, sourceTop, sourceBottom) {
  var scale = Math.min(area.width / sourceWidth, (area.bottom - area.y) / Math.max(1, sourceBottom - sourceTop));
  var tx = area.x + (area.width - sourceWidth * scale) / 2 - sourceX * scale;
  var ty = area.y - sourceTop * scale;
  return { scale: scale, tx: tx, ty: ty };
}

// Lowest point of the statement block in design coordinates, from the row counts.
function statementBottom(params) {
  var TH = 19, TR = 17;
  var nEarn = (params.earnings_labels && params.earnings_labels.length > 0) ? params.earnings_labels.length : 1;
  var nDed = (params.deduction_labels || []).length;
  var nBen = Math.min(6, (Array.isArray(params.benefits_labels) ? params.benefits_labels : []).filter(function(label, i) {
    var amount = Array.isArray(params.benefits_amount) ? params.benefits_amount[i] : "";
    return String(label || "").trim() !== "" || String(amount || "").trim() !== "";
  }).length);
  var left = 158 + TH + nEarn * TR + TR + TH + nDed * TR + TR + 2;
  var right = 158 + TH + nBen * TR + TH + TR * Math.max(2, 5 - nBen);
  return Math.max(left, right, 150);
}

function drawPaystub(doc, params, template, qrBuffer, layoutOptions) {
  var layout = normalizeLayout(layoutOptions);
  var mailer = layout.format === "mailer";
  var tpl = template || 1;
  var theme = TEMPLATE_THEMES[tpl] || TEMPLATE_THEMES[1];

  const PW = 612; // page width (letter)
  const L = 30;   // left margin
  const R = PW - 30; // right edge

  // Colors (RGB arrays for PDFKit) — theme-driven
  const TABLE_BG   = theme.TABLE_BG;
  const BORDER_CLR = theme.BORDER_CLR;
  const YELLOW     = [255, 255, 204]; // #ffffcc
  const GRAY_BG    = theme.ENG_WORDS;
  const BLUE_DARK  = [0, 82, 161];    // #0052a1
  const RED_CHECK  = [244, 131, 108]; // #f4836c
  const WHITE      = [255, 255, 255];
  const BLACK      = [0, 0, 0];
  const GRAY       = [102, 102, 102];
  const DARK_LINE  = [103, 100, 100]; // #676464

  // helper: draw rect with fill + stroke
  const box = (x, y, w, h, fill, strokeClr, lw) => {
    doc.save();
    doc.rect(x, y, w, h).fill(fill);
    if (strokeClr) doc.rect(x, y, w, h).lineWidth(lw || 0.5).strokeColor(strokeClr).stroke();
    doc.restore();
  };

  // ══════════════════════════════════════════════════════════════
  // SECTION 1: EARNINGS STATEMENT
  // ══════════════════════════════════════════════════════════════
  // Drawn in the original design coordinates, fitted between the top tear
  // strip and the strip above the check (STATEMENT_AREA).
  var fit1 = fitTransform(mailer ? STATEMENT_AREA : STANDARD_STATEMENT_AREA, L, R - L, 14, statementBottom(params));
  doc.save();
  doc.translate(fit1.tx, fit1.ty);
  doc.scale(fit1.scale);

  // Company logo uploaded on Step 1 (optional), then the company name beside it.
  var nameX = L;
  var companyLogo = readCompanyLogo(params.company_logo_path);
  if (companyLogo) {
    try {
      doc.image(companyLogo, L, 16, { fit: [46, 38], align: "center", valign: "center" });
      nameX = L + 54;
    } catch (e) {
      nameX = L; // an image PDFKit cannot draw is left out
    }
  }

  // Company name (italic bold, top-left)
  doc.font("Helvetica-BoldOblique").fontSize(15).fillColor(BLACK);
  doc.text(fitLabel(doc, params.company_name || "Company", 300 - nameX - 10), nameX, 24, { lineBreak: false });
  doc.font("Helvetica-Oblique").fontSize(9).fillColor(BLACK);
  doc.text(params.state || "", nameX, 42, { lineBreak: false });

  // "Earnings Statement" title (right of center)
  doc.font("Helvetica-Bold").fontSize(19).fillColor(BLACK);
  doc.text("Earnings Statement", 300, 24, { lineBreak: false });

  // Saurellius hexagon S logo
  if (_logoBuffer) {
    try {
      doc.image(_logoBuffer, 538, 14, { width: 38, height: 38 });
    } catch (e) { /* fallback below */ }
  }
  if (!_logoBuffer) {
    // Fallback: draw simplified hexagon S in purple-blue gradient colors
    var cx = 557, cy = 33, r = 16;
    doc.save();
    doc.moveTo(cx, cy - r).lineTo(cx + r * 0.866, cy - r * 0.5)
       .lineTo(cx + r * 0.866, cy + r * 0.5).lineTo(cx, cy + r)
       .lineTo(cx - r * 0.866, cy + r * 0.5).lineTo(cx - r * 0.866, cy - r * 0.5)
       .closePath().lineWidth(2.5).strokeColor([124, 92, 252]).stroke();
    doc.font("Helvetica-Bold").fontSize(16).fillColor([124, 92, 252]);
    doc.text("S", cx - 5.5, cy - 8, { lineBreak: false });
    doc.restore();
  }
  doc.fillOpacity(1);

  // Period info (right side)
  var py = 52;
  doc.font("Helvetica").fontSize(9.5);
  doc.fillColor(GRAY).text("Period Start:", 300, py, { lineBreak: false });
  doc.fillColor(BLACK).text(params.startDate || "", 410, py, { lineBreak: false });
  py += 15;
  doc.fillColor(GRAY).text("Period Ending:", 300, py, { lineBreak: false });
  doc.fillColor(BLACK).text(params.endDate || params.pay_date || params.actualPayDate || "", 410, py, { lineBreak: false });
  py += 15;
  doc.fillColor(GRAY).text("Pay date:", 300, py, { lineBreak: false });
  doc.fillColor(BLACK).text(params.actualPayDate || params.date || "", 410, py, { lineBreak: false });

  // Employee info (left side, below company)
  var ey = 62;
  doc.font("Helvetica").fontSize(9).fillColor(BLACK);
  doc.text("SSN: " + (params.ssid || "XXX-XX-XXXX"), L, ey, { lineBreak: false });
  ey += 13;
  doc.text("Taxable Marital Status: " + (params.filing_status_label || params.maritial_status || ""), L, ey, { lineBreak: false });
  ey += 13;
  // The withholding basis actually used for this statement (filing status and
  // dependents, state, rule year), supplied by the tax engine.
  var withholdingLines = Array.isArray(params.withholding_lines) ? params.withholding_lines.slice(0, 4) : [];
  if (withholdingLines.length > 0) {
    doc.text("Exemptions/Allowances:", L, ey, { lineBreak: false });
    ey += 12;
    withholdingLines.forEach(function(line, lineIndex) {
      doc.text(fitLabel(doc, line, 250), L + 10, ey, { lineBreak: false });
      ey += 11;
    });
  }

  // Employee name + state (right-center)
  doc.font("Helvetica-Bold").fontSize(13).fillColor(BLACK);
  doc.text(params.employee_name || "", 300, 114, { lineBreak: false });
  doc.font("Helvetica").fontSize(10).fillColor(BLACK);
  doc.text(params.state || "", 300, 131, { lineBreak: false });

  // ═══════════ TABLES AREA ═══════════
  var y = 158;
  var TH = 19; // table header height
  var TR = 17; // table row height

  // Left table
  var LT = L;
  var LW = 340;
  // Right table
  var RX = LT + LW + 12;
  var RW = R - RX;

  // Earnings column x positions
  var c0 = LT + 5;   // Earnings label
  var c1 = LT + 100; // Rate
  var c2 = LT + 155; // Hours
  var c3 = LT + 210; // This period
  var c4 = LT + 280; // Year to date

  // ── Earnings Header ──
  box(LT, y, LW, TH, TABLE_BG, BORDER_CLR, 0.8);
  doc.font("Helvetica-Bold").fontSize(8).fillColor(BLACK);
  doc.text("Earnings", c0, y + 5, { lineBreak: false });
  doc.text("Rate", c1, y + 5, { lineBreak: false });
  doc.text("Hours", c2, y + 5, { lineBreak: false });
  doc.text("This period", c3, y + 5, { lineBreak: false });
  doc.text("Year to date", c4, y + 5, { lineBreak: false });
  y += TH;

  // Earnings rows
  var earningsLabels = (params.earnings_labels && params.earnings_labels.length > 0)
    ? params.earnings_labels : ["Regular Earnings"];
  var incomeArr = Array.isArray(params.income) ? params.income : [params.income || params.currentTotal || "0"];

  earningsLabels.forEach(function(label, i) {
    box(LT, y, LW, TR, WHITE, BORDER_CLR, 0.3);
    doc.font("Helvetica").fontSize(8).fillColor(BLACK);
    doc.text(fitLabel(doc, label, c1 - c0 - 4), c0, y + 4, { lineBreak: false });
    if (params.hourly_rate && i === 0) {
      doc.text(String(params.hourly_rate), c1, y + 4, { lineBreak: false });
      doc.text(String(params.hours_worked || ""), c2, y + 4, { lineBreak: false });
    }
    doc.text(fmt$(incomeArr[i] || incomeArr[0]), c3, y + 4, { lineBreak: false });
    // Each earnings line shows its own year-to-date amount.
    var lineYtd = Array.isArray(params.income_ytd) && params.income_ytd[i] !== undefined
      ? params.income_ytd[i]
      : (params.ytd_gross || incomeArr[i] || incomeArr[0]);
    doc.text(fmt$(lineYtd), c4, y + 4, { lineBreak: false });
    y += TR;
  });

  // Gross Pay row (yellow highlight)
  box(LT, y, LW, TR, YELLOW, BORDER_CLR, 0.8);
  doc.font("Helvetica-Bold").fontSize(8).fillColor(BLACK);
  doc.text("Gross Pay", c1, y + 4, { lineBreak: false });
  doc.text(fmt$(params.currentTotal), c3, y + 4, { lineBreak: false });
  doc.text(fmt$(params.ytd_gross), c4, y + 4, { lineBreak: false });
  y += TR;

  // Deductions Header
  box(LT, y, LW, TH, TABLE_BG, BORDER_CLR, 0.8);
  doc.font("Helvetica-Bold").fontSize(8).fillColor(BLACK);
  doc.text("Deductions", c0, y + 5, { lineBreak: false });
  doc.text("Statutory", c1, y + 5, { lineBreak: false });
  y += TH;

  // Deduction rows
  var dedLabels = params.deduction_labels || [];
  var dedCurrent = params.deductions_current || [];
  var dedYtd = params.deduction_ytd || [];

  dedLabels.forEach(function(label, i) {
    box(LT, y, LW, TR, WHITE, BORDER_CLR, 0.3);
    doc.font("Helvetica").fontSize(8).fillColor(BLACK);
    doc.text(fitLabel(doc, label, c3 - c1 - 4), c1, y + 4, { lineBreak: false });
    doc.text("-" + fmt$(dedCurrent[i] || "0"), c3, y + 4, { lineBreak: false });
    doc.text("-" + fmt$(dedYtd[i] || "0"), c4, y + 4, { lineBreak: false });
    y += TR;
  });

  // Net Pay row (yellow highlight)
  box(LT, y, LW, TR + 2, YELLOW, BORDER_CLR, 0.8);
  doc.font("Helvetica-Bold").fontSize(9).fillColor(BLACK);
  doc.text("Net Pay", c0, y + 4, { lineBreak: false });
  doc.text(fmt$(params.net_pay), c3, y + 4, { lineBreak: false });
  doc.text(fmt$(params.ytd_netPay), c4, y + 4, { lineBreak: false });
  y += TR + 2;

  // ── Right Table: Other Benefits ──
  var rty = 158;
  box(RX, rty, RW, TH, TABLE_BG, BORDER_CLR, 0.8);
  doc.font("Helvetica-Bold").fontSize(7).fillColor(BLACK);
  doc.text("Other Benefits and Information", RX + 5, rty + 5, { lineBreak: false });
  doc.text("Amount", RX + RW - 42, rty + 5, { lineBreak: false });

  // Benefits entered on the form (title and amount), one row each.
  var benefitLabels = Array.isArray(params.benefits_labels) ? params.benefits_labels : [];
  var benefitAmounts = Array.isArray(params.benefits_amount) ? params.benefits_amount : [];
  var benefitRows = [];
  benefitLabels.forEach(function(label, i) {
    if (String(label || "").trim() !== "" || String(benefitAmounts[i] || "").trim() !== "") {
      benefitRows.push([String(label || "Benefit"), benefitAmounts[i]]);
    }
  });
  var MAX_BENEFIT_ROWS = 6;
  if (benefitRows.length > MAX_BENEFIT_ROWS) {
    // Keep the table inside its box: the last row totals whatever did not fit.
    var shown = benefitRows.slice(0, MAX_BENEFIT_ROWS - 1);
    var restTotal = benefitRows.slice(MAX_BENEFIT_ROWS - 1).reduce(function(sum, row) {
      return sum + (parseFloat(row[1]) || 0);
    }, 0);
    shown.push(["Other benefits (" + (benefitRows.length - shown.length) + ")", restTotal]);
    benefitRows = shown;
  }
  var bty = rty + TH;
  benefitRows.forEach(function(row) {
    box(RX, bty, RW, TR, WHITE, BORDER_CLR, 0.3);
    doc.font("Helvetica").fontSize(8).fillColor(BLACK);
    doc.text(fitLabel(doc, row[0], RW - 62), RX + 5, bty + 4, { lineBreak: false });
    doc.text(fmt$(row[1] || "0"), RX + RW - 56, bty + 4, { width: 51, align: "right", lineBreak: false });
    bty += TR;
  });

  box(RX, bty, RW, TH, WHITE, BORDER_CLR, 0.3);
  doc.font("Helvetica-Bold").fontSize(8).fillColor(BLACK);
  doc.text("Important Notes", RX + 5, bty + 5, { lineBreak: false });

  // Notes area (shrinks as benefit rows are added, never below two rows)
  var notesH = TR * Math.max(2, 5 - benefitRows.length);
  box(RX, bty + TH, RW, notesH, WHITE, BORDER_CLR, 0.3);
  if (params.company_notes) {
    doc.font("Helvetica").fontSize(7).fillColor(GRAY);
    doc.text(params.company_notes, RX + 5, bty + TH + 5, { width: RW - 10, height: notesH - 8, ellipsis: true });
  }

  doc.restore(); // end of the statement block

  // ══════════════════════════════════════════════════════════════
  // SECTION 2: CHECK VOUCHER
  // ══════════════════════════════════════════════════════════════
  // Drawn in the original design coordinates (561 to 784), fitted below the
  // tear strip under the check perforation (VOUCHER_AREA).
  y = 561;
  var fit2 = fitTransform(mailer ? VOUCHER_AREA : STANDARD_VOUCHER_AREA, L, R - L, 561, 784);
  doc.save();
  doc.translate(fit2.tx, fit2.ty);
  doc.scale(fit2.scale);

  // ── Holographic gradient fingerprint authentication strip (template-independent) ──
  var barH = 18;
  var barW = R - L;
  var sliceW = 1; // 1pt-wide vertical slices for smooth gradient

  // Holographic color stops: purple → blue → teal → green → gold → magenta → purple
  var holoStops = [
    [148, 103, 189], // purple
    [100, 130, 220], // blue
    [70, 180, 210],  // teal
    [80, 200, 160],  // sea green
    [180, 195, 100], // lime-gold
    [220, 180, 80],  // gold
    [210, 120, 150], // rose
    [170, 100, 200], // magenta
    [148, 103, 189], // back to purple
  ];

  // Draw holographic gradient slices
  for (var s = 0; s < barW; s += sliceW) {
    var t = s / barW;
    var segF = t * (holoStops.length - 1);
    var segI = Math.floor(segF);
    var segT = segF - segI;
    if (segI >= holoStops.length - 1) { segI = holoStops.length - 2; segT = 1; }
    var c0 = holoStops[segI], c1 = holoStops[segI + 1];
    var cr = Math.round(c0[0] + (c1[0] - c0[0]) * segT);
    var cg = Math.round(c0[1] + (c1[1] - c0[1]) * segT);
    var cb = Math.round(c0[2] + (c1[2] - c0[2]) * segT);
    doc.save();
    doc.rect(L + s, y, sliceW + 0.5, barH).fill([cr, cg, cb]);
    doc.restore();
  }

  // Vertical shimmer: lighter band at top, darker at bottom
  doc.save();
  doc.rect(L, y, barW, barH * 0.35).fillOpacity(0.18).fill([255, 255, 255]);
  doc.restore();
  doc.save();
  doc.rect(L, y + barH * 0.7, barW, barH * 0.3).fillOpacity(0.12).fill([0, 0, 0]);
  doc.restore();

  // Fingerprint ridges: concentric arcs with low opacity
  doc.save();
  doc.rect(L, y, barW, barH).clip();
  var fpCx = L + barW * 0.5;
  var fpCy = y + barH * 0.5;
  for (var r = 3; r < 60; r += 2.8) {
    doc.save();
    doc.lineWidth(0.4).strokeOpacity(0.09).strokeColor([255, 255, 255]);
    // Draw partial arcs (fingerprint whorl effect)
    var aStart = -0.8 + (r * 0.05);
    var aEnd = Math.PI + 0.8 - (r * 0.03);
    var pts = 20;
    doc.moveTo(fpCx + r * Math.cos(aStart), fpCy + r * 0.45 * Math.sin(aStart));
    for (var p = 1; p <= pts; p++) {
      var a = aStart + (aEnd - aStart) * (p / pts);
      doc.lineTo(fpCx + r * Math.cos(a), fpCy + r * 0.45 * Math.sin(a));
    }
    doc.stroke();
    doc.restore();
  }
  // Second fingerprint cluster offset right
  var fp2Cx = L + barW * 0.78;
  for (var r2 = 2; r2 < 40; r2 += 3.2) {
    doc.save();
    doc.lineWidth(0.35).strokeOpacity(0.07).strokeColor([255, 255, 255]);
    var a2S = -0.5 + (r2 * 0.04);
    var a2E = Math.PI + 0.5 - (r2 * 0.02);
    doc.moveTo(fp2Cx + r2 * Math.cos(a2S), fpCy + r2 * 0.4 * Math.sin(a2S));
    for (var p2 = 1; p2 <= 16; p2++) {
      var a2 = a2S + (a2E - a2S) * (p2 / 16);
      doc.lineTo(fp2Cx + r2 * Math.cos(a2), fpCy + r2 * 0.4 * Math.sin(a2));
    }
    doc.stroke();
    doc.restore();
  }
  doc.restore(); // unclip

  // Micro-dot texture overlay
  doc.save();
  doc.rect(L, y, barW, barH).clip();
  for (var dx = 0; dx < barW; dx += 6) {
    for (var dy2 = 0; dy2 < barH; dy2 += 4) {
      doc.circle(L + dx + ((dy2 % 8 === 0) ? 1.5 : 0), y + dy2, 0.3).fillOpacity(0.06).fill([255, 255, 255]);
    }
  }
  doc.restore();

  // Text overlay
  doc.fillOpacity(1);
  doc.font("Helvetica-Bold").fontSize(5).fillColor([255, 255, 255]);
  doc.text(
    "VERIFY DOCUMENT AUTHENTICITY: COLOR AREA MUST CHANGE IN TONE GRADUALLY AND EVENLY FROM DARK AT TOP TO LIGHTER AT BOTTOM",
    L + 8, y + 6, { width: barW - 16, align: "center" }
  );
  y += barH + 4;

  // Check number (red, right-aligned)
  var checkNumber = params.check_number || ("D" + Math.floor(100000 + Math.random() * 900000));
  // Verification QR code in the clear corner of the check (quiet zone kept
  // white); the check number sits to its left.
  var QR_SIZE = 46;
  var qrX = R - QR_SIZE;
  var qrY = y - 2;
  if (layout.verification && layout.verification.qrBuffer) {
    doc.image(layout.verification.qrBuffer, qrX, qrY, { width: QR_SIZE, height: QR_SIZE });
  } else {
    doc.save();
    doc.dash(2, { space: 2 });
    doc.rect(qrX + 2, qrY + 2, QR_SIZE - 4, QR_SIZE - 4).lineWidth(0.6).strokeColor(GRAY).stroke();
    doc.undash();
    doc.restore();
    doc.font("Helvetica").fontSize(4.4).fillColor(GRAY);
    doc.text("Verification QR code issued with the final document", qrX + 4, qrY + 13, { width: QR_SIZE - 8, align: "center" });
  }
  doc.save();
  doc.rotate(-90, { origin: [qrX - 4, qrY + QR_SIZE / 2] });
  doc.font("Helvetica-Bold").fontSize(4.4).fillColor(GRAY);
  doc.text("SCAN TO VERIFY", qrX - 4 - QR_SIZE / 2, qrY + QR_SIZE / 2 - 2.2, { width: QR_SIZE, align: "center", lineBreak: false });
  doc.restore();
  doc.font("Helvetica-Bold").fontSize(22).fillColor(RED_CHECK);
  doc.text(String(checkNumber), R - 170, y, { width: 150 - QR_SIZE + 4, align: "right", lineBreak: false });

  // Employee name + state (left)
  y += 8;
  doc.font("Helvetica").fontSize(10).fillColor(BLACK);
  doc.text(params.employee_name || "", L + 15, y, { lineBreak: false });
  doc.font("Helvetica").fontSize(9).fillColor(BLACK);
  doc.text(params.state || "", L + 15, y + 14, { lineBreak: false });

  // Check info (right side)
  var ciL = 300;
  var ciV = 410;
  doc.font("Helvetica").fontSize(9).fillColor(GRAY);
  doc.text("Payroll check number:", ciL, y, { lineBreak: false });
  doc.fillColor(BLACK).text(String(checkNumber), ciV, y, { lineBreak: false });
  doc.fillColor(GRAY).text("Pay date:", ciL, y + 14, { lineBreak: false });
  doc.fillColor(BLACK).text(params.actualPayDate || params.date || "", ciV, y + 14, { lineBreak: false });
  doc.fillColor(GRAY).text("Social Security No", ciL, y + 28, { lineBreak: false });
  doc.fillColor(BLACK).text(params.ssid || "XXX-XX-XXXX", ciV, y + 28, { lineBreak: false });

  // Horizontal rule
  y += 48;
  doc.moveTo(L, y).lineTo(R, y).lineWidth(1.2).strokeColor(DARK_LINE).stroke();
  y += 5;

  // "Pay to the order of:"
  doc.font("Helvetica").fontSize(8).fillColor(GRAY);
  doc.text("Pay to the", L + 5, y + 2, { lineBreak: false });
  doc.text("order of:", L + 5, y + 12, { lineBreak: false });
  doc.font("Helvetica-Bold").fontSize(14).fillColor(BLACK);
  doc.text((params.employee_name || "").toUpperCase(), L + 62, y + 6, { lineBreak: false });

  // Amount in words + dollar amount box
  y += 30;
  doc.font("Helvetica").fontSize(8).fillColor(GRAY);
  doc.text("This amount:", L + 5, y + 4, { lineBreak: false });

  var netPay = parseFloat(params.net_pay) || 0;
  var amountWords = numberToWords(netPay);

  // Words box (gray background)
  box(L + 62, y - 2, 310, 22, GRAY_BG, DARK_LINE, 0.7);
  doc.font("Helvetica-Bold").fontSize(6.5).fillColor(BLACK);
  doc.text(amountWords, L + 68, y + 4, { width: 300, lineBreak: false });

  // Dollar amount box
  box(R - 108, y - 2, 98, 22, WHITE, DARK_LINE, 1.2);
  doc.font("Helvetica-Bold").fontSize(11).fillColor(BLACK);
  doc.text(fmt$(params.net_pay), R - 106, y + 3, { width: 94, align: "center" });

  // Disclaimers
  y += 32;
  doc.font("Helvetica-Bold").fontSize(8).fillColor(BLACK);
  doc.text("THIS IS NOT A CHECK", L + 62, y, { lineBreak: false });
  doc.text("NON-NEGOTIABLE", L + 62, y + 11, { lineBreak: false });
  doc.text("VOID AFTER 180 DAYS", L + 62, y + 22, { lineBreak: false });

  // Authorized signature line
  doc.moveTo(330, y + 14).lineTo(R - 8, y + 14).lineWidth(0.7).strokeColor(DARK_LINE).stroke();
  doc.font("Helvetica").fontSize(7).fillColor(GRAY);
  doc.text(fitLabel(doc, "AUTHORIZED SIGNATURE" + (params.manager ? " (" + params.manager + ")" : ""), 150), 348, y + 18, { lineBreak: false });
  doc.text("VOID AFTER 180 DAYS", 348, y + 28, { lineBreak: false });

  // Signature drawn on the signature pad (a PNG or JPEG data URL). A file path
  // is never accepted here: this value comes from the browser.
  if (params.sign) {
    try {
      var sigData = params.sign;
      if (typeof sigData === "string" && /^data:image\/(?:png|jpeg);base64,/.test(sigData)) {
        var sigBuffer = Buffer.from(sigData.slice(sigData.indexOf(",") + 1), "base64");
        if (detectImageType(sigBuffer, ["png", "jpeg"])) {
          doc.image(sigBuffer, 340, y - 6, { width: 120, height: 24 });
        }
      }
    } catch (e) { /* signature not available, skip */ }
  }

  if (params.company_website) {
    doc.font("Helvetica").fontSize(6).fillColor(GRAY);
    doc.text(fitLabel(doc, String(params.company_website).replace(/^https?:\/\//, "").replace(/\/$/, ""), 200), L + 62, y + 35, { lineBreak: false });
  }

  // Bottom security bar
  y += 46;
  var barW = R - L;
  // Red section
  box(L, y, barW * 0.45, 14, [204, 51, 51], null);
  doc.font("Helvetica-Bold").fontSize(5).fillColor(WHITE);
  doc.text("THE ORIGINAL DOCUMENT HAS SAURELLIUS WATERMARK", L + 8, y + 4, { lineBreak: false });
  // Blue section
  box(L + barW * 0.45, y, barW * 0.55, 14, [196, 203, 229], null);
  doc.font("Helvetica-Bold").fontSize(5).fillColor([51, 51, 51]);
  doc.text("HOLD AT AN ANGLE TO VIEW WHEN CHECKING THE ENDORSEMENT", L + barW * 0.45 + 8, y + 4, { lineBreak: false });

  // Provenance: says plainly, on the page, what produced this statement.
  doc.font("Helvetica").fontSize(6).fillColor(GRAY);
  var provenance = PROVENANCE_LINE;
  if (layout.verification && layout.verification.displayCode) {
    provenance += " Verify at drpaystub.net/verify, code " + layout.verification.displayCode + ".";
  }
  doc.text(provenance, L, Math.min(y + 19, 778), { width: barW, align: "center", lineBreak: false });
  doc.restore(); // end of the check block

  if (!mailer) drawStandardGuides(doc);
  else if (layout.printGuides) drawMailerGuides(doc);
}

// ─── Create Preview PDF ──────────────────────────────────────────────────────
// Generates a preview PDF using PDFKit with built-in Helvetica fonts.
// This replaces the old SVG→sharp→PNG pipeline.

async function createHighResImage(outputPath, params, template, layoutOptions) {
  return new Promise(function(resolve, reject) {
    // If params is not an object (legacy HTML string), create minimal PDF
    if (typeof params !== "object" || params === null || Buffer.isBuffer(params)) {
      var simpleDoc = new PDFDocument({ size: "letter", margin: 50 });
      var simpleStream = simpleDoc.pipe(fs.createWriteStream(outputPath));
      simpleDoc.font("Helvetica-Bold").fontSize(24).text("Pay Statement", { align: "center" });
      simpleDoc.end();
      simpleStream.on("finish", resolve);
      simpleStream.on("error", reject);
      return;
    }

    var doc = new PDFDocument({
      size: "letter",
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      info: documentInfo(params, new Date()),
      compress: true,
      autoFirstPage: true,
    });

    var stream = doc.pipe(fs.createWriteStream(outputPath));
    drawPaystub(doc, params, template, null, { ...(layoutOptions || {}), verification: null, preview: true });

    // Add PREVIEW watermark overlay (only on preview, not final download)
    var pages = doc.bufferedPageRange();
    for (var pi = pages.start; pi < pages.start + pages.count; pi++) {
      doc.switchToPage(pi);
      doc.save();
      doc.translate(306, 396);
      doc.rotate(-45);
      doc.font("Helvetica-Bold").fontSize(72).fillOpacity(0.12).fillColor([120, 120, 120]);
      doc.text("PREVIEW", -180, -30, { width: 360, align: "center" });
      doc.restore();
      doc.save();
      doc.translate(306, 396);
      doc.rotate(-45);
      doc.font("Helvetica-Bold").fontSize(72).fillOpacity(0.08).fillColor([120, 120, 120]);
      doc.text("PREVIEW", -180, 60, { width: 360, align: "center" });
      doc.restore();
    }

    doc.end();

    stream.on("finish", resolve);
    stream.on("error", reject);
  });
}

// ─── Final (purchased) PDF ───────────────────────────────────────────────────
// The same visible pay statement as the preview, without the PREVIEW watermark.
// The file is password-protected because it carries a Social Security number,
// and its metadata names Saurellius as the software that produced it. Nothing
// is hidden in the file: what a reader sees is all there is.

async function generateSecurePDF(imagePath, outputPath, params, options) {
  // imagePath is kept for backward API compatibility; the page is drawn directly.
  // options.verification = { code } adds the verification QR code; the URL is
  // built here so the printed code and the QR always agree.
  var layoutOptions = { format: options && options.format, printGuides: options && options.printGuides };
  if (options && options.verification && options.verification.code) {
    var code = options.verification.code;
    var url = verificationUrl(code);
    // The QR holds the short form in capitals (QR "alphanumeric" mode), which
    // gives a smaller, sturdier pattern; /v/ redirects to /verify/. Error
    // correction "Q" (25%) so a fold, a crease or toner wear still scans.
    var qrText = shortVerificationUrl(code);
    var qrOptions = { type: "png", errorCorrectionLevel: "Q", width: 400, margin: 2, color: { dark: "#000000", light: "#ffffff" } };
    var qrPng;
    try {
      qrPng = await QRCode.toBuffer([{ data: qrText, mode: "alphanumeric" }], qrOptions);
    } catch (qrErr) {
      // Any character outside the alphanumeric set: byte mode still scans.
      qrPng = await QRCode.toBuffer(qrText, qrOptions);
    }
    layoutOptions.verification = { code: code, url: url, displayCode: formatCode(code), qrBuffer: qrPng };
  }

  return new Promise(function(resolve, reject) {
    var generationDate = params._generationTimestamp
      ? new Date(params._generationTimestamp)
      : new Date();
    var docHash = generateDocumentHash(params);

    var doc = new PDFDocument({
      size: "letter",
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      info: documentInfo(params, generationDate),
      permissions: {
        printing: "highResolution",
        modifying: false,
        copying: true,
        annotating: false,
        fillingForms: false,
        contentAccessibility: true,
        documentAssembly: false,
      },
      ownerPassword: crypto.randomBytes(16).toString("hex"),
      userPassword: (options && options.userPassword) || undefined,
      pdfVersion: "1.7",
      compress: true,
      autoFirstPage: true,
    });

    var stream = doc.pipe(fs.createWriteStream(outputPath));
    var tplNum = (options && options.template) || params._template || 1;
    drawPaystub(doc, params, tplNum, null, layoutOptions);
    doc.end();

    stream.on("finish", function() {
      resolve({ path: outputPath, hash: docHash, producer: DOCUMENT_METADATA.producer });
    });
    stream.on("error", function(err) {
      reject(err);
    });
  });
}

// Legacy compatibility stubs
function injectSecurityCSS(html) { return html; }
function fixFontReferences(html) { return html; }

module.exports = {
  MAILER_GUIDES,
  FORMATS,
  normalizeLayout,
  STATEMENT_AREA,
  VOUCHER_AREA,
  fitTransform,
  statementBottom,
  createHighResImage,
  generateSecurePDF,
  DOCUMENT_METADATA,
  PROVENANCE_LINE,
  documentInfo,
  generateDocumentHash,
  injectSecurityCSS,
  fixFontReferences,
};
