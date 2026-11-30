"use strict";

// The pay-stub generator end to end at the service level: what the wizard
// stores goes in, the figures printed on each stub come out.
//
// Expected amounts below are worked out by hand from the published tables,
// not copied from the program's output:
//   2026: standard deduction $16,100 single, Form W-4 line 1(g) $8,600,
//         brackets 10% to $12,400, 12% to $50,400, 22% to $105,700,
//         24% to $201,775, 32% to $256,225, 35% to $640,600;
//         Social Security wage base $184,500.
//   2027: standard deduction $16,600 single, line 1(g) $8,600,
//         brackets 10% to $12,800, 12% to $52,025;
//         Social Security wage base $192,300.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const zlib = require("node:zlib");

const { buildPaystubSeries } = require("../services/paystub.service");
const renderer = require("../services/pdf-generator-pdfkit");

function request(overrides) {
  return {
    company_name: "Ledger Street Bakery LLC",
    company_city: "Austin",
    company_state: "TEXAS",
    worker_type: "Employee",
    employee_name: "Jordan Example",
    ssid: "XXX-XX-6789",
    employee_city: "Austin",
    employee_state: "TEXAS",
    maritial_status: "Single Taxpayers",
    employment_status: "Salary",
    annual_salary: "52000",
    pay_frequency: "Weekly",
    startDate: "12/14/2026",
    pay_dates: ["20/12/2026", "27/12/2026"],
    actual_pay_dates: ["28/12/2026", "04/01/2027"],
    check_numbers: ["1", "2"],
    hire_date: "01/01/2020",
    EmployeeHiredIn2021: false,
    additions: [],
    deductions: [],
    otherBenefits: [],
    ...overrides,
  };
}

function line(stub, label) {
  const index = stub.deduction_labels.indexOf(label);
  assert.notEqual(index, -1, `expected a "${label}" line, got: ${stub.deduction_labels.join(", ")}`);
  return { current: stub.deductions_current[index], ytd: stub.deduction_ytd[index] };
}

test("a payment dated in 2027 uses 2027 rules; the one before it uses 2026 rules", () => {
  const [december, january] = buildPaystubSeries(request());

  // 2026: $52,000 - $8,600 = $43,400; $1,240 + 12% of ($43,400 - $19,900) = $4,060; / 52 = $78.08
  assert.equal(december.tax_summary.paymentDate, "2026-12-28");
  assert.equal(december.tax_summary.rules.federal.taxYear, 2026);
  assert.equal(line(december, "Federal Income Tax").current, "78.08");

  // 2027: $1,280 + 12% of ($43,400 - $20,800) = $3,992; / 52 = $76.77
  assert.equal(january.tax_summary.paymentDate, "2027-01-04");
  assert.equal(january.tax_summary.rules.federal.taxYear, 2027);
  assert.equal(line(january, "Federal Income Tax").current, "76.77");

  // Social Security and Medicare rates do not change: 6.2% and 1.45% of $1,000.
  for (const stub of [december, january]) {
    assert.equal(line(stub, "Social Security").current, "62.00");
    assert.equal(line(stub, "Medicare").current, "14.50");
  }
  assert.deepEqual(december.withholding_lines, ["Federal: Single", "State: Texas (no wage income tax)", "Tax rules: 2026"]);
  assert.deepEqual(january.withholding_lines, ["Federal: Single", "State: Texas (no wage income tax)", "Tax rules: 2027"]);
});

test("the rule year follows the payment date, not the period the work was done in", () => {
  // Work done 12/21-12/27/2026, paid 01/04/2027: a 2027 wage payment.
  const [stub] = buildPaystubSeries(
    request({ pay_dates: ["27/12/2026"], actual_pay_dates: ["04/01/2027"], check_numbers: ["9"] })
  );
  assert.equal(stub.endDate, "12/27/2026");
  assert.equal(stub.tax_summary.rules.federal.taxYear, 2027);
  assert.equal(stub.ytd_gross, "1000.00");
});

test("year-to-date figures restart with the first payment of a calendar year", () => {
  const [december, january] = buildPaystubSeries(request());
  // 52 weekly payments in 2026 (January 5 through December 28).
  assert.equal(december.ytd_gross, "52000.00");
  assert.equal(line(december, "Social Security").ytd, "3224.00");
  assert.equal(january.ytd_gross, "1000.00");
  assert.equal(line(january, "Social Security").ytd, "62.00");
  assert.equal(line(january, "Federal Income Tax").ytd, "76.77");
});

test("Social Security stops at the wage base and Additional Medicare starts above $200,000 (2026)", () => {
  const [may, june] = buildPaystubSeries(
    request({
      annual_salary: "480000",
      pay_frequency: "Monthly",
      pay_dates: ["31/05/2026", "30/06/2026"],
      actual_pay_dates: ["29/05/2026", "30/06/2026"],
    })
  );
  // Four earlier payments of $40,000; the fifth reaches the $184,500 base:
  // ($184,500 - $160,000) x 6.2% = $1,519.00, and $184,500 x 6.2% = $11,439.00 for the year.
  assert.equal(may.ytd_gross, "200000.00");
  assert.deepEqual(line(may, "Social Security"), { current: "1519.00", ytd: "11439.00" });
  assert.equal(line(may, "Medicare").current, "580.00");
  // Sixth payment: no Social Security; Medicare 1.45% + 0.9% on the $40,000 above $200,000.
  assert.deepEqual(line(june, "Social Security"), { current: "0.00", ytd: "11439.00" });
  assert.equal(line(june, "Medicare").current, "940.00");
  // $480,000 - $8,600 = $471,400: $58,448 + 35% of ($471,400 - $263,725) = $131,134.25; / 12 = $10,927.85
  assert.equal(line(may, "Federal Income Tax").current, "10927.85");
});

test("the 2027 Social Security wage base is $192,300", () => {
  const [may, june] = buildPaystubSeries(
    request({
      annual_salary: "480000",
      pay_frequency: "Monthly",
      pay_dates: ["31/05/2027", "30/06/2027"],
      actual_pay_dates: ["28/05/2027", "30/06/2027"],
    })
  );
  // ($192,300 - $160,000) x 6.2% = $2,002.60; $192,300 x 6.2% = $11,922.60.
  assert.deepEqual(line(may, "Social Security"), { current: "2002.60", ytd: "11922.60" });
  assert.deepEqual(line(june, "Social Security"), { current: "0.00", ytd: "11922.60" });
  assert.equal(may.tax_summary.rules.federal.socialSecurityWageBaseCents, 19230000);
});

test("an independent contractor's payment has nothing withheld", () => {
  const [stub] = buildPaystubSeries(
    request({ worker_type: "Contractor", pay_dates: ["20/12/2026"], actual_pay_dates: ["28/12/2026"], check_numbers: ["1"] })
  );
  assert.deepEqual(stub.deduction_labels, []);
  assert.equal(stub.net_pay, "1000.00");
  assert.equal(stub.currentTotal, "1000.00");
  assert.equal(stub.filing_status_label, "Independent contractor");
  assert.equal(stub.tax_summary.workerType, "contractor");
  assert.match(stub.withholding_lines.join(" "), /No tax withheld/);
});

test("hourly pay is rate times the hours entered for each pay date", () => {
  const [first, second] = buildPaystubSeries(
    request({
      employment_status: "Hourly",
      annual_salary: undefined,
      hourly_rate: "42.50",
      hours_worked: ["88", "86.5"],
      pay_frequency: "Semi-Monthly",
      pay_dates: ["15/10/2026", "31/10/2026"],
      actual_pay_dates: ["20/10/2026", "05/11/2026"],
    })
  );
  assert.equal(first.income[0], "3740.00"); // 42.50 x 88
  assert.equal(second.income[0], "3676.25"); // 42.50 x 86.5
  assert.equal(second.tax_summary.grossCents, 367625);
});

test("salary is divided by the number of pay periods in the year", () => {
  const cases = [
    ["Weekly", "1500.00"],
    ["Bi-Weekly", "3000.00"],
    ["Semi-Monthly", "3250.00"],
    ["Monthly", "6500.00"],
    ["Quaterly", "19500.00"],
    ["Annually", "78000.00"],
  ];
  for (const [frequency, expected] of cases) {
    const [stub] = buildPaystubSeries(
      request({ annual_salary: "78000", pay_frequency: frequency, pay_dates: ["30/06/2026"], actual_pay_dates: ["30/06/2026"], check_numbers: ["1"] })
    );
    assert.equal(stub.income[0], expected, frequency);
  }
});

test("additions raise taxable pay; deductions come out after tax; typed year-to-date amounts are kept", () => {
  const [stub] = buildPaystubSeries(
    request({
      pay_dates: ["20/12/2026"],
      actual_pay_dates: ["28/12/2026"],
      check_numbers: ["1"],
      additions: [{ description: "Bonus", payDate: "20/12/2026", amount: "500", ytdAmount: "1500" }],
      deductions: [{ description: "Uniforms", payDate: "20/12/2026", amount: "40", ytdAmount: "400" }],
    })
  );
  assert.deepEqual(stub.earnings_labels, ["Regular Earnings", "Bonus"]);
  assert.deepEqual(stub.income, ["1000.00", "500.00"]);
  assert.equal(stub.currentTotal, "1500.00");
  // Social Security and Medicare are charged on the $1,500 actually paid.
  assert.equal(line(stub, "Social Security").current, "93.00");
  assert.equal(line(stub, "Medicare").current, "21.75");
  assert.deepEqual(line(stub, "Uniforms"), { current: "40.00", ytd: "400.00" });
  assert.equal(stub.income_ytd[1], "1500.00");
  const totalDeductions = stub.deductions_current.reduce((sum, value) => sum + Math.round(parseFloat(value) * 100), 0);
  assert.equal(Math.round(parseFloat(stub.net_pay) * 100), 150000 - totalDeductions);
});

test("Form W-4 entries reach the federal calculation and the stub header", () => {
  const plain = buildPaystubSeries(request({ pay_dates: ["20/12/2026"], actual_pay_dates: ["28/12/2026"], check_numbers: ["1"] }))[0];
  const withW4 = buildPaystubSeries(
    request({
      pay_dates: ["20/12/2026"],
      actual_pay_dates: ["28/12/2026"],
      check_numbers: ["1"],
      noOfDependants: "1",
      w4_other_dependents: "1",
      w4_extra_withholding: "25",
    })
  )[0];
  // One child ($2,200 in 2026) and one other dependent ($500): $2,700 a year.
  // Worksheet 1A carries full precision and rounds once at the end:
  // ($4,060 - $2,700) / 52 = $26.1538..., plus $25.00 extra = $51.15.
  assert.equal(line(plain, "Federal Income Tax").current, "78.08");
  assert.equal(line(withW4, "Federal Income Tax").current, "51.15");
  assert.deepEqual(withW4.withholding_lines, [
    "Federal: Single",
    "Form W-4: credits $2,700, extra $25.00 per period",
    "State: Texas (no wage income tax)",
    "Tax rules: 2026",
  ]);

  const twoJobs = buildPaystubSeries(
    request({ pay_dates: ["20/12/2026"], actual_pay_dates: ["28/12/2026"], check_numbers: ["1"], w4_multiple_jobs: true })
  )[0];
  assert.equal(twoJobs.withholding_lines[0], "Federal: Single, two jobs");
  assert.ok(
    parseFloat(line(twoJobs, "Federal Income Tax").current) > 78.08,
    "the Step 2 checkbox uses the higher withholding table"
  );
  // "9+" on the form means nine.
  const nine = buildPaystubSeries(
    request({ pay_dates: ["20/12/2026"], actual_pay_dates: ["28/12/2026"], check_numbers: ["1"], noOfDependants: "9+" })
  )[0];
  assert.equal(nine.withholding_lines[1], "Form W-4: credits $19,800");
  assert.equal(line(nine, "Federal Income Tax").current, "0.00");
});

test("Pennsylvania: flat 3.07% income tax, 0.07% unemployment, Philadelphia wage tax for a city resident", () => {
  const [stub] = buildPaystubSeries(
    request({
      company_city: "Philadelphia",
      company_state: "PENNSYLVANIA",
      employee_city: "Philadelphia",
      employee_state: "PENNSYLVANIA",
      annual_salary: "78000",
      pay_frequency: "Bi-Weekly",
      pay_dates: ["22/11/2026"],
      actual_pay_dates: ["27/11/2026"],
      check_numbers: ["1"],
    })
  );
  assert.equal(line(stub, "PA State Income Tax").current, "92.10"); // 3.07% of $3,000
  assert.equal(line(stub, "PA Unemployment").current, "2.10"); // 0.07% of $3,000
  const wageTax = parseFloat(line(stub, "Philadelphia Wage Tax").current);
  assert.ok(wageTax > 100 && wageTax < 120, `resident wage tax on $3,000 should be about 3.7%, got ${wageTax}`);
});

test("New York City resident: state tax, city resident tax, disability and paid family leave", () => {
  const [stub] = buildPaystubSeries(
    request({
      company_city: "New York",
      company_state: "NEW YORK",
      employee_city: "New York",
      employee_state: "NEW YORK",
      annual_salary: "104000",
      pay_frequency: "Weekly",
      pay_dates: ["20/12/2026"],
      actual_pay_dates: ["28/12/2026"],
      check_numbers: ["1"],
    })
  );
  for (const label of ["NY State Income Tax", "New York City Resident Tax", "NY SDI", "NY PFL"]) {
    assert.ok(parseFloat(line(stub, label).current) >= 0, label);
  }
  // Disability: 0.5% of wages, at most 60 cents a week.
  assert.equal(line(stub, "NY SDI").current, "0.60");
  assert.ok(parseFloat(line(stub, "New York City Resident Tax").current) > 0);
});

test("Maryland withholding follows the county of residence", () => {
  const stubFor = (county, city) =>
    buildPaystubSeries(
      request({
        company_city: "Annapolis",
        company_state: "MARYLAND",
        employee_city: city || "",
        employee_state: "MARYLAND",
        employee_county: county,
        annual_salary: "96000",
        pay_dates: ["20/12/2026"],
        actual_pay_dates: ["28/12/2026"],
        check_numbers: ["1"],
      })
    )[0];
  const montgomery = line(stubFor("Montgomery"), "MD State Income Tax").current;
  assert.equal(line(stubFor("Montgomery County"), "MD State Income Tax").current, montgomery);
  assert.equal(line(stubFor("", "Rockville"), "MD State Income Tax").current, montgomery);
  // Worcester County's rate is lower than Montgomery County's.
  assert.ok(parseFloat(line(stubFor("Worcester"), "MD State Income Tax").current) < parseFloat(montgomery));
  // An unrecognised county is taxed at the highest county rate and says so.
  const unknown = stubFor("Nowhere");
  assert.ok(parseFloat(line(unknown, "MD State Income Tax").current) >= parseFloat(montgomery));
  assert.match(unknown.tax_summary.assumptions.join(" "), /could not be matched/);
});

test("requests that cannot produce a valid stub are refused with a plain message", () => {
  assert.throws(() => buildPaystubSeries(request({ employee_state: "ATLANTIS" })), /Invalid State/);
  assert.throws(() => buildPaystubSeries(request({ pay_dates: [] })), /No pay dates/);
  assert.throws(() => buildPaystubSeries(request({ pay_frequency: "Fortnightly" })), /Invalid Pay Frequency/);
  assert.throws(() => buildPaystubSeries(request({ maritial_status: "Complicated" })), /Invalid Marital Status/);
  assert.throws(
    () =>
      buildPaystubSeries(
        request({ deductions: [{ description: "Advance", payDate: "20/12/2026", amount: "99999", ytdAmount: "0" }] })
      ),
    /less than zero/
  );
});

test("every stub's net pay equals gross pay minus the deductions printed on it", () => {
  const scenarios = [
    request(),
    request({ employee_state: "CALIFORNIA", company_state: "CALIFORNIA", employee_city: "Fresno", company_city: "Fresno", annual_salary: "131000.37", pay_frequency: "Semi-Monthly", pay_dates: ["15/12/2026", "31/12/2026"], actual_pay_dates: ["18/12/2026", "05/01/2027"] }),
    request({ employee_state: "OHIO", company_state: "OHIO", employee_city: "Columbus", company_city: "Columbus", annual_salary: "61250", pay_frequency: "Bi-Weekly", maritial_status: "Married Jointly & Surviving Spouses", noOfDependants: "2" }),
    request({ employee_state: "NEW JERSEY", company_state: "NEW YORK", employee_city: "Hoboken", company_city: "New York", annual_salary: "250000", pay_frequency: "Monthly", pay_dates: ["30/11/2026", "31/12/2026"], actual_pay_dates: ["30/11/2026", "31/12/2026"] }),
  ];
  for (const scenario of scenarios) {
    for (const stub of buildPaystubSeries(scenario)) {
      const gross = Math.round(parseFloat(stub.currentTotal) * 100);
      const deductions = stub.deductions_current.reduce((sum, value) => sum + Math.round(parseFloat(value) * 100), 0);
      assert.equal(Math.round(parseFloat(stub.net_pay) * 100), gross - deductions, `${scenario.employee_state} ${stub.tax_summary.paymentDate}`);
      assert.equal(stub.tax_summary.netPayCents, gross - deductions);
      const ytdGross = Math.round(parseFloat(stub.ytd_gross) * 100);
      const ytdDeductions = stub.deduction_ytd.reduce((sum, value) => sum + Math.round(parseFloat(value) * 100), 0);
      assert.equal(Math.round(parseFloat(stub.ytd_netPay) * 100), ytdGross - ytdDeductions);
      for (const value of [...stub.deductions_current, ...stub.deduction_ytd]) {
        assert.match(value, /^\d+\.\d{2}$/, "amounts are plain dollars and cents");
      }
    }
  }
});

// ── What the printed page shows ──────────────────────────────────────────────

function pageText(bytes) {
  const binary = bytes.toString("latin1");
  const parts = [];
  const pattern = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match;
  while ((match = pattern.exec(binary)) !== null) {
    const header = binary.slice(Math.max(0, match.index - 300), match.index);
    const payload = Buffer.from(match[1], "latin1");
    let content = null;
    if (/\/FlateDecode/.test(header)) {
      try {
        content = zlib.inflateSync(payload).toString("latin1");
      } catch (_) {
        content = null; // image data
      }
    } else {
      content = payload.toString("latin1");
    }
    if (!content) continue;
    for (const array of content.matchAll(/\[((?:<[0-9a-fA-F]*>|-?[\d.]+|\s)+)\]\s*TJ/g)) {
      let text = "";
      for (const hex of array[1].matchAll(/<([0-9a-fA-F]*)>/g)) text += Buffer.from(hex[1], "hex").toString("latin1");
      parts.push(text);
    }
  }
  return parts.join("\n");
}

test("the printed stub shows the engine's figures, the benefits entered on the form, and all four header lines", async () => {
  const [stub] = buildPaystubSeries(
    request({
      pay_dates: ["20/12/2026"],
      actual_pay_dates: ["28/12/2026"],
      check_numbers: ["4471"],
      noOfDependants: "1",
      w4_extra_withholding: "25",
      otherBenefits: [
        { title: "Employer health premium", payDate: "20/12/2026", amount: "212.50" },
        { title: "401(k) match", payDate: "20/12/2026", amount: "30" },
      ],
    })
  );
  const output = path.join(os.tmpdir(), `paystub-service-test-${process.pid}.pdf`);
  try {
    await renderer.createHighResImage(
      output,
      {
        ...stub,
        company_name: "Ledger Street Bakery LLC",
        employee_name: "Jordan Example",
        ssid: "XXX-XX-6789",
        state: "TEXAS",
        startDate: "12/14/2026",
        actualPayDate: "12/28/2026",
      },
      1
    );
    const text = pageText(fs.readFileSync(output));
    for (const expected of [
      "Federal Income Tax",
      "Form W-4: credits $2,200, extra $25.00 per period",
      "Tax rules: 2026",
      "Employer health premium",
      "$212.50",
      "401(k) match",
      "$30.00",
      "Period Ending:",
      "12/20/2026",
      "THIS IS NOT A CHECK",
      renderer.PROVENANCE_LINE,
    ]) {
      assert.ok(text.includes(expected), `the page should show "${expected}"`);
    }
    assert.ok(text.includes(`$${Number(stub.net_pay).toLocaleString("en-US", { minimumFractionDigits: 2 })}`));
  } finally {
    fs.rmSync(output, { force: true });
  }
});
