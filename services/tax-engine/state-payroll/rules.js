"use strict";

/*
 * Employee-paid state payroll taxes (DATA-CONTRACTS.md, section A).
 *
 * Data only. Every number below was read on 2026-11-29 from the official page or
 * document named in `sources` of the same version. Nothing is filled from memory.
 * A few values are arithmetic on official figures and say so in `notes`: an employee
 * rate that is a published share of a published total (WA-PFML, OR-PFML, CO-FAMLI
 * for 2027, DE-PFML, MN-PFML), and the MN-PFML wage base, which Minnesota law defines
 * as the Social Security base rounded to the nearest $1,000 (the agency's own page
 * could not be read, see that entry).
 *
 * Conventions used in this file
 * - `employeeRate` is the share deducted from the employee. Where the law lets the
 *   employer choose the split, it is the MAXIMUM share the employer may deduct, and
 *   `notes` says so.
 * - `wageBaseKind` is "none" exactly when `annualWageBase` is null (no annual wage
 *   limit, or the limit is a dollar cap held in `maxAnnualEmployeeAmount` /
 *   `maxWeeklyEmployeeAmount`). "social-security" means the base is the federal
 *   Social Security contribution and benefit base for that year ($184,500 for 2026,
 *   $192,300 for 2027, both read from ssa.gov). "state" means the state sets its own
 *   figure.
 * - A version that ends on 2026-12-31 with no later version means the 2027 figure was
 *   not officially announced when this file was written. No 2026 figure is carried
 *   into 2027.
 * - `effectiveTo: null` is used only where the rate is fixed in statute with no yearly
 *   re-determination.
 * - Dates refer to the wage payment date.
 */

const RETRIEVED = "2026-11-29";

// ---- shared sources -------------------------------------------------------

const SSA_CBB = {
  title: "Contribution and Benefit Base (2026: $184,500; 2027: $192,300)",
  publisher: "Social Security Administration, Office of the Chief Actuary",
  url: "https://www.ssa.gov/oact/cola/cbb.html",
  retrievedOn: RETRIEVED,
};
const SSA_FACT_SHEET_2027 = {
  title: "2027 Cost-of-Living Adjustment (COLA) Fact Sheet",
  publisher: "Social Security Administration",
  url: "https://www.ssa.gov/news/en/cola/factsheets/2027.html",
  retrievedOn: RETRIEVED,
};

const EDD_RATES = {
  title: "Contribution Rates, Withholding Schedules, and Meals and Lodging Values",
  publisher: "California Employment Development Department (EDD)",
  url: "https://edd.ca.gov/en/payroll_taxes/rates_and_withholding/",
  retrievedOn: RETRIEVED,
};
const EDD_NEWS = {
  title: "Employer News (13 November 2026: 2027 UI, ETT, and SDI rates posted)",
  publisher: "California Employment Development Department (EDD)",
  url: "https://edd.ca.gov/employer-news",
  retrievedOn: RETRIEVED,
};

const HI_WAGE_BASE_2026 = {
  title: "2026 Maximum Weekly Wage Base and Maximum Weekly Benefit Amount (notice dated December 10, 2025)",
  publisher: "Hawaii Department of Labor and Industrial Relations, Disability Compensation Division",
  url: "https://labor.hawaii.gov/dcd/files/2025/12/2026-Maximum-Weekly-Wage-Base.pdf",
  retrievedOn: RETRIEVED,
};
const HI_ABOUT_TDI = {
  title: "About Temporary Disability Insurance",
  publisher: "Hawaii Department of Labor and Industrial Relations, Disability Compensation Division",
  url: "https://labor.hawaii.gov/dcd/home/about-tdi/",
  retrievedOn: RETRIEVED,
};

const NJ_RATES = {
  title: "Division of Employer Accounts: rate information (worker contribution rates and taxable wage bases, 2026 and 2027)",
  publisher: "New Jersey Department of Labor and Workforce Development",
  url: "https://www.nj.gov/labor/ea/employer-services/rate-info/",
  retrievedOn: RETRIEVED,
};
const NJ_PRESS_2026 = {
  title: "NJDOL news release of December 29, 2025 (2026 benefit rates and taxable wage bases)",
  publisher: "New Jersey Department of Labor and Workforce Development",
  url: "https://www.nj.gov/labor/lwdhome/press/2025/20251229_newbenefitrates2026.shtml",
  retrievedOn: RETRIEVED,
};

const NY_WCB_DISABILITY = {
  title: "Introduction to the Disability Benefits Law (Cost)",
  publisher: "New York State Workers' Compensation Board",
  url: "https://www.wcb.ny.gov/content/main/DisabilityBenefits/employee-disability-benefits.jsp",
  retrievedOn: RETRIEVED,
};
const NY_WCL_209 = {
  title: "Workers' Compensation Law section 209 (Contribution of employees)",
  publisher: "New York State Senate, Consolidated Laws",
  url: "https://www.nysenate.gov/legislation/laws/WKC/209",
  retrievedOn: RETRIEVED,
};
const NY_PFL_2026 = {
  title: "New York Paid Family Leave Updates for 2026",
  publisher: "New York State Paid Family Leave",
  url: "https://paidfamilyleave.ny.gov/2026",
  retrievedOn: RETRIEVED,
};
const NY_PFL_2027 = {
  title: "New York Paid Family Leave Updates for 2027",
  publisher: "New York State Paid Family Leave",
  url: "https://paidfamilyleave.ny.gov/2027",
  retrievedOn: RETRIEVED,
};
const NY_DFS_2027 = {
  title: "Decision on Premium Rate for Family Leave Benefits and Maximum Employee Contribution for Coverage Beginning January 1, 2027 (dated August 31, 2026)",
  publisher: "New York State Department of Financial Services",
  url: "https://www.dfs.ny.gov/apps-and-licensing/health-insurers/pfl-rate-decision-2027-page",
  retrievedOn: RETRIEVED,
};

const RI_PRESS_2026 = {
  title: "2026 Tax Rates for Unemployment Insurance and Temporary Disability Insurance (press release, December 18, 2025)",
  publisher: "Rhode Island Department of Labor and Training",
  url: "https://dlt.ri.gov/press-releases/2026-tax-rates-unemployment-insurance-and-temporary-disability-insurance",
  retrievedOn: RETRIEVED,
};
const RI_QUICK_REFERENCE = {
  title: "UI & TDI Quick Reference (effective July 1, 2026)",
  publisher: "Rhode Island Department of Labor and Training",
  url: "https://dlt.ri.gov/sites/g/files/xkgbur571/files/2026-06/7.1.26%20UI%20%26%20TDI%20Quick%20Reference.pdf",
  retrievedOn: RETRIEVED,
};

const WA_TOOLKIT_2026 = {
  title: "Employer Wage Reporting and Premiums Toolkit (updated June 2026)",
  publisher: "Washington State Employment Security Department, Paid Family and Medical Leave",
  url: "https://paidleave.wa.gov/app/uploads/2021/12/Employer-Wage-Reporting-and-Premiums-Toolkit-v25.1-2026.06.26.pdf",
  retrievedOn: RETRIEVED,
};
const WA_ESD_RELEASE_2027 = {
  title: "Paid Family & Medical Leave premium rate increases to 1.2% in 2027 (news release, October 16, 2026)",
  publisher: "Washington State Employment Security Department",
  url: "https://esd.wa.gov/about-us/news-release/2026/paid-family-medical-leave-premium-rate-increases-12-2027",
  retrievedOn: RETRIEVED,
};
const WA_PAID_LEAVE_UPDATES = {
  title: "Updates (2027 premium rate and premium calculation)",
  publisher: "Washington Paid Family and Medical Leave",
  url: "https://paidleave.wa.gov/updates/",
  retrievedOn: RETRIEVED,
};
const WA_CARES_EMPLOYERS = {
  title: "Employer Information",
  publisher: "WA Cares Fund, State of Washington",
  url: "https://wacaresfund.wa.gov/employers",
  retrievedOn: RETRIEVED,
};
const WA_RCW_50B_04_080 = {
  title: "RCW 50B.04.080 (Premium assessment, rate, collection)",
  publisher: "Washington State Legislature",
  url: "https://app.leg.wa.gov/RCW/default.aspx?cite=50B.04.080",
  retrievedOn: RETRIEVED,
};

const MA_RATES = {
  title: "Paid Family and Medical Leave employer contribution rates and calculator (last updated October 1, 2026)",
  publisher: "Massachusetts Department of Family and Medical Leave",
  url: "https://www.mass.gov/info-details/paid-family-and-medical-leave-employer-contribution-rates-and-calculator",
  retrievedOn: RETRIEVED,
};
const MA_WAGES = {
  title: "Wage contributions & reporting for Paid Family and Medical Leave",
  publisher: "Massachusetts Department of Family and Medical Leave",
  url: "https://www.mass.gov/info-details/wage-contributions-reporting-for-paid-family-and-medical-leave",
  retrievedOn: RETRIEVED,
};
const MA_POSTER_2027 = {
  title: "2027 Paid Family and Medical Leave mandatory workplace poster (revised 10/2026)",
  publisher: "Massachusetts Department of Family and Medical Leave",
  url: "https://www.mass.gov/doc/2027-paid-family-and-medical-leave-mandatory-workplace-poster-english/download",
  retrievedOn: RETRIEVED,
};

const CT_CONTRIBUTIONS = {
  title: "Contributions",
  publisher: "Connecticut Paid Leave Authority",
  url: "https://www.ctpaidleave.org/how-ct-paid-leave-works/contributions",
  retrievedOn: RETRIEVED,
};
const CT_REMIT = {
  title: "Remit Contributions",
  publisher: "Connecticut Paid Leave Authority",
  url: "https://www.ctpaidleave.org/remit-contributions?language=en_US",
  retrievedOn: RETRIEVED,
};

const OR_OED_RATES = {
  title: "Current Tax and Contribution Rates",
  publisher: "Oregon Employment Department",
  url: "https://www.oregon.gov/employ/businesses/pages/current-tax-rate.aspx",
  retrievedOn: RETRIEVED,
};
const OR_PAID_LEAVE_EMPLOYEES = {
  title: "Employees and Paid Leave Oregon",
  publisher: "Paid Leave Oregon, Oregon Employment Department",
  url: "https://paidleave.oregon.gov/employees/overview.html",
  retrievedOn: RETRIEVED,
};
const OR_STATUTE_657B_150 = {
  title: "ORS 657B.150 (Contributions)",
  publisher: "Oregon State Legislature, Oregon Revised Statutes chapter 657B",
  url: "https://www.oregonlegislature.gov/bills_laws/ors/ors657B.html",
  retrievedOn: RETRIEVED,
};
const OR_DOR_INSTRUCTIONS_2026 = {
  title: "2026 Oregon Combined Payroll Tax Report Instructions for Oregon employers (150-211-155-2)",
  publisher: "Oregon Department of Revenue",
  url: "https://www.oregon.gov/dor/forms/FormsPubs/combined-payroll_211-155-2_2026.pdf",
  retrievedOn: RETRIEVED,
};
const OR_DOR_STT = {
  title: "Statewide transit tax",
  publisher: "Oregon Department of Revenue",
  url: "https://www.oregon.gov/DOR/programs/businesses/Pages/statewide-transit-tax.aspx",
  retrievedOn: RETRIEVED,
};
const OR_DOR_BULLETIN = {
  title: "Statewide transit tax: implementation of the rate increase paused (bulletin sent December 15, 2025)",
  publisher: "Oregon Department of Revenue",
  url: "https://content.govdelivery.com/accounts/ORDOR/bulletins/3ffaaf1",
  retrievedOn: RETRIEVED,
};

const CO_EMPLOYERS = {
  title: "Employers",
  publisher: "Colorado Department of Labor and Employment, Family and Medical Leave Insurance (FAMLI) Division",
  url: "https://famli.colorado.gov/employers",
  retrievedOn: RETRIEVED,
};
const CO_BULLETIN_SEP = {
  title: "FAMLI Business Brief: Q3 wage reports are due Oct 31 (sent September 30, 2026), section 'Heads-up: 2027 Premium Rate'",
  publisher: "Colorado Department of Labor and Employment",
  url: "https://content.govdelivery.com/accounts/CODLE/bulletins/42d3518",
  retrievedOn: RETRIEVED,
};
const CO_BULLETIN_OCT = {
  title: "FAMLI employer bulletin sent October 21, 2026 (2027 premium rate)",
  publisher: "Colorado Department of Labor and Employment",
  url: "https://content.govdelivery.com/accounts/CODLE/bulletins/42ffc1a",
  retrievedOn: RETRIEVED,
};

const DE_CODE = {
  title: "Delaware Code, Title 19, Chapter 37, Family and Medical Leave Insurance Program (sections 3701 and 3705)",
  publisher: "State of Delaware, Delaware Code Online",
  url: "https://www.delcode.delaware.gov/title19/c037/index.html",
  retrievedOn: RETRIEVED,
};
const DE_GUIDE = {
  title: "Employers & Third Party Administrators (TPAs) Guide to Delaware Paid Leave",
  publisher: "Delaware Department of Labor, Division of Paid Leave",
  url: "https://laborfiles.delaware.gov/main/pfl/Employer_and_TPAs_Guide_to_DPL.pdf",
  retrievedOn: RETRIEVED,
};
const DE_FAQ = {
  title: "How Paid Leave Works FAQs",
  publisher: "Delaware Department of Labor, Division of Paid Leave",
  url: "https://laborfiles.delaware.gov/main/pfl/FAQs/DDOL41583_HowPaidLeaveWorks_FAQs_v1.pdf",
  retrievedOn: RETRIEVED,
};
const DE_REGULATIONS = {
  title: "19 DE Admin. Code 1401, Regulations for Delaware Paid Leave (sections 5.5, 6.5 and 6.6)",
  publisher: "Delaware Department of Labor, Division of Paid Leave",
  url: "https://laborfiles.delaware.gov/main/pfl/Regulations.pdf",
  retrievedOn: RETRIEVED,
};

const MN_STATUTE_PREMIUMS = {
  title: "Minnesota Statutes 2026, section 268B.14 (Premiums), subdivisions 3, 4, 5a and 7",
  publisher: "Minnesota Office of the Revisor of Statutes",
  url: "https://www.revisor.mn.gov/statutes/cite/268B.14",
  retrievedOn: RETRIEVED,
};
const MN_STATUTE_DEFINITIONS = {
  title: "Minnesota Statutes, section 268B.01, subdivision 43 (Taxable wages)",
  publisher: "Minnesota Office of the Revisor of Statutes",
  url: "https://www.revisor.mn.gov/statutes/cite/268B.01",
  retrievedOn: RETRIEVED,
};
const MN_DEED_RELEASE = {
  title: "Paid Leave Premium Rate Unchanged for 2027 (press release, July 31, 2026)",
  publisher: "Minnesota Department of Employment and Economic Development",
  url: "https://mn.gov/deed/newscenter/press-releases/index.jsp?id=1045-762239",
  retrievedOn: RETRIEVED,
};
const MN_HOUSE_RESEARCH = {
  title: "Minnesota Paid Family and Medical Leave (House Research Department, October 2026)",
  publisher: "Minnesota House of Representatives, House Research Department",
  url: "https://www.house.mn.gov/hrd/pubs/mnpfml.pdf",
  retrievedOn: RETRIEVED,
};

const ME_FAQ = {
  title: "Paid Family and Medical Leave (PFML) Frequently Asked Questions for employers (2026)",
  publisher: "Maine Department of Labor",
  url: "https://www.maine.gov/paidleave/docs/2026/employers/faq/employerFAQenglish.pdf",
  retrievedOn: RETRIEVED,
};
const ME_STATUTE = {
  title: "26 M.R.S. section 850-F (Premiums)",
  publisher: "Maine Legislature, Office of the Revisor of Statutes",
  url: "https://legislature.maine.gov/legis/statutes/26/title26sec850-F.html",
  retrievedOn: RETRIEVED,
};

const VT_CCC = {
  title: "Child Care Contribution",
  publisher: "Vermont Department of Taxes",
  url: "https://tax.vermont.gov/business/child-care-contribution",
  retrievedOn: RETRIEVED,
};
const VT_STATUTE = {
  title: "32 V.S.A. section 10553 (Contribution; rate; collection)",
  publisher: "Vermont General Assembly",
  url: "https://legislature.vermont.gov/statutes/section/32/246/10553",
  retrievedOn: RETRIEVED,
};

const AK_RATES_2026 = {
  title: "2026 Unemployment Insurance Tax Rates (page last updated November 18, 2026)",
  publisher: "Alaska Department of Labor and Workforce Development, Employment Security Tax",
  url: "https://labor.alaska.gov/estax/2026-experience-rates.html",
  retrievedOn: RETRIEVED,
};
const AK_FAQ = {
  title: "Employment Security Tax FAQ: wage base, employee rate and employee total by year",
  publisher: "Alaska Department of Labor and Workforce Development, Employment Security Tax",
  url: "https://www.labor.alaska.gov/estax/faq/w1.htm",
  retrievedOn: RETRIEVED,
};

const PA_HIGHLIGHTS = {
  title: "Yearly Tax Highlights (Calendar Year 2026 and Calendar Year 2027)",
  publisher: "Pennsylvania Department of Labor & Industry, Office of Unemployment Compensation Tax Services",
  url: "https://www.pa.gov/agencies/dli/resources/for-employers-and-educators/how-to-file/uc-tax/yearly-tax-highlights",
  retrievedOn: RETRIEVED,
};
const PA_WITHHOLDING = {
  title: "Employee Withholding",
  publisher: "Pennsylvania Department of Labor & Industry, Office of Unemployment Compensation Tax Services",
  url: "https://www.pa.gov/agencies/dli/resources/for-employers-and-educators/how-to-file/uc-tax/employee-withholding",
  retrievedOn: RETRIEVED,
};

const MD_ABOUT = {
  title: "About the program",
  publisher: "Maryland Department of Labor, Family and Medical Leave Insurance (FAMLI)",
  url: "https://paidleave.maryland.gov/about-the-program/",
  retrievedOn: RETRIEVED,
};
const MD_CONTRIBUTIONS = {
  title: "Make contributions",
  publisher: "Maryland Department of Labor, Family and Medical Leave Insurance (FAMLI)",
  url: "https://paidleave.maryland.gov/employers/make-contributions/",
  retrievedOn: RETRIEVED,
};
const MD_FAQ_CONTRIBUTIONS = {
  title: "FAMLI Frequently Asked Questions: Contributions (April 2026)",
  publisher: "Maryland Department of Labor, Family and Medical Leave Insurance (FAMLI)",
  url: "https://paidleave.maryland.gov/files/famli-faqs-contributions-april-2026.pdf",
  retrievedOn: RETRIEVED,
};

// ---- taxes ----------------------------------------------------------------

module.exports = {
  retrievedOn: RETRIEVED,
  taxes: [
    {
      code: "CA-SDI",
      stateCode: "CA",
      label: "CA SDI",
      name: "California State Disability Insurance (SDI)",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",
          status: "official",
          employeeRate: 0.013,
          annualWageBase: null,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "none",
          rounding: "cent-half-up",
          notes:
            "EDD: 'The SDI withholding rate for 2026 is 1.3 percent.' Withheld from the employee's wages. " +
            "There is no taxable wage limit and no maximum withholding: Senate Bill 951 removed both from January 1, 2024.",
          sources: [EDD_RATES],
        },
        {
          effectiveFrom: "2027-01-01",
          effectiveTo: "2027-12-31",
          status: "official",
          employeeRate: 0.014,
          annualWageBase: null,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "none",
          rounding: "cent-half-up",
          notes:
            "EDD: 'The SDI withholding rate for 2027 is 1.4 percent.' and 'Effective January 1, 2024, all wages are subject to SDI contributions.' " +
            "EDD's Employer News item of November 13, 2026 points to this page for the 2027 UI, ETT and SDI rates. " +
            "No taxable wage limit and no maximum withholding.",
          sources: [EDD_RATES, EDD_NEWS],
        },
      ],
    },

    {
      code: "HI-TDI",
      stateCode: "HI",
      label: "HI TDI",
      name: "Hawaii Temporary Disability Insurance (TDI)",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",
          status: "official",
          employeeRate: 0.005,
          annualWageBase: null,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: 7.5,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "none",
          rounding: "cent-half-up",
          notes:
            "Maximum the employer may deduct. The employer may pay the whole cost of TDI coverage or share it. " +
            "The employer may withhold one-half the premium cost but not more than 0.5% of the employee's weekly wage, " +
            "and not more than $7.50 a week in 2026 (0.5% of the 2026 maximum weekly wage base of $1,500.21). " +
            "The limit is weekly: for a longer pay period apply $7.50 for each week in the period. There is no annual wage base. " +
            "The 2027 maximum weekly wage base was not posted as of 2026-11-29, so no 2027 version is given.",
          sources: [HI_WAGE_BASE_2026, HI_ABOUT_TDI],
        },
      ],
    },

    {
      code: "NJ-UI",
      stateCode: "NJ",
      label: "NJ UI",
      name: "New Jersey Unemployment Insurance (UI), worker contribution",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",
          status: "official",
          employeeRate: 0.003825,
          annualWageBase: 44800,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "state",
          rounding: "cent-half-up",
          notes:
            "NJDOL worker rate for January 1, 2026 to December 31, 2026: U.I. 0.003825. " +
            "2026 taxable wage base for UI and WF/SWF (workers and employers): $44,800 per calendar year. " +
            "This is the private-sector worker rate. Workers of governmental reimbursable employers pay 0.000825.",
          sources: [NJ_RATES, NJ_PRESS_2026],
        },
        {
          effectiveFrom: "2027-01-01",
          effectiveTo: "2027-12-31",
          status: "official",
          employeeRate: 0.003825,
          annualWageBase: 46400,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "state",
          rounding: "cent-half-up",
          notes:
            "NJDOL worker rate for January 1, 2027 to December 31, 2027: U.I. 0.003825. " +
            "2027 taxable wage base for UI and WF/SWF (workers and employers): $46,400 per calendar year.",
          sources: [NJ_RATES],
        },
      ],
    },

    {
      code: "NJ-WF-SWF",
      stateCode: "NJ",
      label: "NJ WF/SWF",
      name: "New Jersey Workforce Development / Supplemental Workforce Fund (WF/SWF), worker contribution",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",
          status: "official",
          employeeRate: 0.000425,
          annualWageBase: 44800,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "state",
          rounding: "cent-half-up",
          notes:
            "NJDOL worker rate for January 1, 2026 to December 31, 2026: W.F./S.W.F. 0.000425. " +
            "Same taxable wage base as UI: $44,800 for 2026. UI and WF/SWF together are 0.425% (0.003825 + 0.000425).",
          sources: [NJ_RATES, NJ_PRESS_2026],
        },
        {
          effectiveFrom: "2027-01-01",
          effectiveTo: "2027-12-31",
          status: "official",
          employeeRate: 0.000425,
          annualWageBase: 46400,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "state",
          rounding: "cent-half-up",
          notes:
            "NJDOL worker rate for January 1, 2027 to December 31, 2027: W.F./S.W.F. 0.000425. " +
            "Same taxable wage base as UI: $46,400 for 2027.",
          sources: [NJ_RATES],
        },
      ],
    },

    {
      code: "NJ-TDI",
      stateCode: "NJ",
      label: "NJ TDI",
      name: "New Jersey Temporary Disability Insurance (TDI), worker contribution",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",
          status: "official",
          employeeRate: 0.0019,
          annualWageBase: 171100,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "state",
          rounding: "cent-half-up",
          notes:
            "NJDOL worker rate for January 1, 2026 to December 31, 2026: D.I. 0.0019. " +
            "2026 taxable wage base for TDI and FLI (workers only): $171,100.",
          sources: [NJ_RATES, NJ_PRESS_2026],
        },
        {
          effectiveFrom: "2027-01-01",
          effectiveTo: "2027-12-31",
          status: "official",
          employeeRate: 0.0024,
          annualWageBase: 177100,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "state",
          rounding: "cent-half-up",
          notes:
            "NJDOL worker rate for January 1, 2027 to December 31, 2027: D.I. 0.0024. " +
            "2027 taxable wage base for TDI and FLI (workers only): $177,100.",
          sources: [NJ_RATES],
        },
      ],
    },

    {
      code: "NJ-FLI",
      stateCode: "NJ",
      label: "NJ FLI",
      name: "New Jersey Family Leave Insurance (FLI), worker contribution",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",
          status: "official",
          employeeRate: 0.0023,
          annualWageBase: 171100,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "state",
          rounding: "cent-half-up",
          notes:
            "NJDOL worker rate for January 1, 2026 to December 31, 2026: F.L.I. 0.0023. " +
            "2026 taxable wage base for TDI and FLI (workers only): $171,100. NJDOL lists the employer F.L.I. rate as 0.000000.",
          sources: [NJ_RATES, NJ_PRESS_2026],
        },
        {
          effectiveFrom: "2027-01-01",
          effectiveTo: "2027-12-31",
          status: "official",
          employeeRate: 0.0024,
          annualWageBase: 177100,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "state",
          rounding: "cent-half-up",
          notes:
            "NJDOL worker rate for January 1, 2027 to December 31, 2027: F.L.I. 0.0024. " +
            "2027 taxable wage base for TDI and FLI (workers only): $177,100. NJDOL lists the employer F.L.I. rate as 0.000000.",
          sources: [NJ_RATES],
        },
      ],
    },

    {
      code: "NY-SDI",
      stateCode: "NY",
      label: "NY SDI",
      name: "New York State Disability Benefits (DBL), employee contribution",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: null,
          status: "official",
          employeeRate: 0.005,
          annualWageBase: null,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: 0.6,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "none",
          rounding: "cent-half-up",
          notes:
            "Maximum the employer may deduct. The employer is allowed, but not required, to take the contribution. " +
            "Workers' Compensation Law section 209(3)(a): one-half of one per centum of the employee's wages, " +
            "but not in excess of sixty cents per week. The limit is weekly: apply $0.60 for each week in the pay period. " +
            "The rate is fixed in statute and is not re-set each year, so this version is open-ended.",
          sources: [NY_WCB_DISABILITY, NY_WCL_209],
        },
      ],
    },

    {
      code: "NY-PFL",
      stateCode: "NY",
      label: "NY PFL",
      name: "New York Paid Family Leave (PFL), employee contribution",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",
          status: "official",
          employeeRate: 0.00432,
          annualWageBase: null,
          maxAnnualEmployeeAmount: 411.91,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "none",
          rounding: "cent-half-up",
          notes:
            "2026: employees contribute 0.432% of gross wages each pay period, with a maximum annual contribution of $411.91. " +
            "Stop deducting once $411.91 has been withheld in the calendar year. The cap equals 0.432% of the New York State " +
            "average weekly wage of $1,833.63 over 52 weeks (about $95,300 a year). No employer is required to fund any part of it (Workers' Compensation Law section 209(3)(b)).",
          sources: [NY_PFL_2026, NY_WCL_209],
        },
        {
          effectiveFrom: "2027-01-01",
          effectiveTo: "2027-12-31",
          status: "official",
          employeeRate: 0.00452,
          annualWageBase: null,
          maxAnnualEmployeeAmount: 451.81,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "none",
          rounding: "cent-half-up",
          notes:
            "2027: employees contribute 0.452% of gross wages each pay period, with a maximum annual contribution of $451.81 " +
            "(Department of Financial Services decision dated August 31, 2026). Stop deducting once $451.81 has been withheld in the calendar year. " +
            "The cap equals 0.452% of the New York State average weekly wage of $1,922.25 over 52 weeks (about $99,957 a year). No employer is required to fund any part of it.",
          sources: [NY_PFL_2027, NY_DFS_2027, NY_WCL_209],
        },
      ],
    },

    {
      code: "RI-TDI",
      stateCode: "RI",
      label: "RI TDI",
      name: "Rhode Island Temporary Disability Insurance / Temporary Caregiver Insurance (TDI/TCI)",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",
          status: "official",
          employeeRate: 0.011,
          annualWageBase: 100000,
          maxAnnualEmployeeAmount: 1100,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "state",
          rounding: "cent-half-up",
          notes:
            "DLT: TDI contribution rate 1.1 percent for calendar year 2026, TDI taxable wage base $100,000, maximum TDI contribution $1,100.00. " +
            "Deducted from employee wages ('1.1% of first $100,000 earned'). " +
            "DLT had not published 2027 figures as of 2026-11-29 (the 2026 figures were released on December 18, 2025), so no 2027 version is given.",
          sources: [RI_PRESS_2026, RI_QUICK_REFERENCE],
        },
      ],
    },

    {
      code: "WA-PFML",
      stateCode: "WA",
      label: "WA PFML",
      name: "Washington Paid Family and Medical Leave, employee share of the premium",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",
          status: "official",
          employeeRate: 0.00807159,
          annualWageBase: 184500,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "social-security",
          rounding: "cent-half-up",
          notes:
            "Maximum the employer may withhold. 2026 premium rate is 1.13 percent of gross wages (excluding tips) up to the Social Security cap " +
            "('In 2026 the social security cap is $184,500'). ESD formula: 'Gross wages x 0.0113 x 0.7143 = Employee Share (round to two decimals)'. " +
            "employeeRate = 0.0113 x 0.7143 = 0.00807159. The employer may pay some or all of the employee share. " +
            "Businesses with fewer than 50 employees are exempt from the employer portion but must still remit the employee portion.",
          sources: [WA_TOOLKIT_2026, SSA_CBB],
        },
        {
          effectiveFrom: "2027-01-01",
          effectiveTo: "2027-12-31",
          status: "official",
          employeeRate: 0.008484,
          annualWageBase: 192300,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "social-security",
          rounding: "cent-half-up",
          notes:
            "Maximum the employer may withhold. ESD news release of October 16, 2026: from January 1, 2027 the premium rate is 1.2%, " +
            "employers pay 29.3% of the total premium and employees pay 70.7%. ESD formula: 'Gross wages x .012 = total premium', " +
            "'Total premium x .707 = maximum employee share'. employeeRate = 0.012 x 0.707 = 0.008484. " +
            "Premiums are collected up to the Social Security cap. ESD's 2027 pages do not restate the dollar figure, so the base is the SSA 2027 figure of $192,300. " +
            "The employer may pay some or all of the employee share. Businesses with fewer than 50 employees do not pay the employer portion.",
          sources: [WA_ESD_RELEASE_2027, WA_PAID_LEAVE_UPDATES, SSA_CBB, SSA_FACT_SHEET_2027],
        },
      ],
    },

    {
      code: "WA-CARES",
      stateCode: "WA",
      label: "WA Cares Fund",
      name: "WA Cares Fund (Washington long-term services and supports) premium",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: "2027-12-31",
          status: "official",
          employeeRate: 0.0058,
          annualWageBase: null,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "none",
          rounding: "cent-half-up",
          notes:
            "Premium is 0.58% of gross wages (tips excluded): 'Gross wages x 0.0058 = total premium (round to two decimals)'. " +
            "No wage cap: 'The Social Security cap does not apply.' Paid by the employee only. The employer may elect to pay it on the employee's behalf. " +
            "Do not deduct from an employee who holds an approved exemption letter. " +
            "Period: RCW 50B.04.080(1) has the rate set by the pension funding council 'Beginning January 1, 2026, and biennially thereafter' at no more than .58 percent, " +
            "and ESD states the 2026 rate is 0.58 percent. This version therefore runs to the end of that two-year period, December 31, 2027. " +
            "ESD had not yet issued a separate 2027 statement as of 2026-11-29.",
          sources: [WA_CARES_EMPLOYERS, WA_TOOLKIT_2026, WA_RCW_50B_04_080],
        },
      ],
    },

    {
      code: "MA-PFML-MEDICAL",
      stateCode: "MA",
      label: "MA PFML Medical",
      name: "Massachusetts Paid Family and Medical Leave, medical leave contribution (employee share)",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",
          status: "official",
          employeeRate: 0.0028,
          annualWageBase: 184500,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "social-security",
          rounding: "cent-half-up",
          notes:
            "Maximum the employer may withhold. 2026 total contribution for employers with 25 or more covered individuals is 0.88% of eligible wages. " +
            "'Up to 40% of the medical leave contribution can be withheld from a covered individual's wages (0.28% of eligible wages).' " +
            "The employer pays the remaining 60% (0.42%). Employers with fewer than 25 covered individuals pay no employer share. " +
            "The employee maximum is the same 0.28%. With the family leave line the employee maximum is 0.46% in total. " +
            "Contributions are capped at the Social Security taxable maximum ($184,500 for 2026, from ssa.gov). The employer may pay some or all of the employee share.",
          sources: [MA_RATES, MA_WAGES, SSA_CBB],
        },
        {
          effectiveFrom: "2027-01-01",
          effectiveTo: "2027-12-31",
          status: "official",
          employeeRate: 0.0018,
          annualWageBase: 192300,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "social-security",
          rounding: "cent-half-up",
          notes:
            "Maximum the employer may withhold. Chapter 101 of the Acts of 2026 shifts employer contributions from medical leave to family leave from January 1, 2027. " +
            "2027: 'Up to 100% of the medical leave contribution can be withheld from a covered individual's wages (0.18% of eligible wages).' " +
            "With the family leave line the employee maximum stays 0.46% in total (the 2027 workplace poster: 'up to 0.46%'). " +
            "The same employee maximum applies at employers with fewer than 25 covered individuals. " +
            "Contributions are capped at the Social Security taxable maximum ($192,300 for 2027, from ssa.gov).",
          sources: [MA_RATES, MA_POSTER_2027, MA_WAGES, SSA_CBB, SSA_FACT_SHEET_2027],
        },
      ],
    },

    {
      code: "MA-PFML-FAMILY",
      stateCode: "MA",
      label: "MA PFML Family",
      name: "Massachusetts Paid Family and Medical Leave, family leave contribution (employee share)",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",
          status: "official",
          employeeRate: 0.0018,
          annualWageBase: 184500,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "social-security",
          rounding: "cent-half-up",
          notes:
            "Maximum the employer may withhold. 2026: 'Up to 100% of the family leave contribution can be withheld from a covered individual's wages (0.18% of eligible wages).' " +
            "The same employee maximum applies at employers with fewer than 25 covered individuals. With the medical leave line the employee maximum is 0.46% in total. " +
            "Contributions are capped at the Social Security taxable maximum ($184,500 for 2026, from ssa.gov). The employer may pay some or all of the employee share.",
          sources: [MA_RATES, MA_WAGES, SSA_CBB],
        },
        {
          effectiveFrom: "2027-01-01",
          effectiveTo: "2027-12-31",
          status: "official",
          employeeRate: 0.0028,
          annualWageBase: 192300,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "social-security",
          rounding: "cent-half-up",
          notes:
            "Maximum the employer may withhold. Chapter 101 of the Acts of 2026 shifts employer contributions from medical leave to family leave from January 1, 2027. " +
            "2027: 'Up to 40% of the family leave contribution can be withheld from a covered individual's wages (0.28% of eligible wages).' " +
            "Employers with 25 or more covered individuals pay the remaining 60% (0.42%). Employers with fewer than 25 covered individuals send 0.46% in total and pay no employer share. " +
            "With the medical leave line the employee maximum stays 0.46% in total. " +
            "Contributions are capped at the Social Security taxable maximum ($192,300 for 2027, from ssa.gov).",
          sources: [MA_RATES, MA_POSTER_2027, MA_WAGES, SSA_CBB, SSA_FACT_SHEET_2027],
        },
      ],
    },

    {
      code: "CT-PL",
      stateCode: "CT",
      label: "CT Paid Leave",
      name: "Connecticut Paid Leave (CT Paid Leave), employee contribution",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",
          status: "official",
          employeeRate: 0.005,
          annualWageBase: 184500,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "social-security",
          rounding: "cent-half-up",
          notes:
            "CT Paid Leave Authority: 'The contribution rate of one-half of one percent (0.5%) applies to an employee's total wages up to the Social Security contribution and benefit base.' " +
            "The Board of Directors voted to maintain the rate at 0.5% for 2026. Funded by employee contributions only. " +
            "The Authority links to SSA for the dollar figure: $184,500 for 2026.",
          sources: [CT_REMIT, CT_CONTRIBUTIONS, SSA_CBB],
        },
        {
          effectiveFrom: "2027-01-01",
          effectiveTo: "2027-12-31",
          status: "official",
          employeeRate: 0.005,
          annualWageBase: 192300,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "social-security",
          rounding: "cent-half-up",
          notes:
            "CT Paid Leave Authority: 'The CT Paid Leave Board of Directors has voted to maintain the contribution rate at 0.5% for 2027.' " +
            "Applies to wages up to the Social Security contribution and benefit base: $192,300 for 2027 (from ssa.gov). Funded by employee contributions only.",
          sources: [CT_CONTRIBUTIONS, SSA_CBB, SSA_FACT_SHEET_2027],
        },
      ],
    },

    {
      code: "OR-PFML",
      stateCode: "OR",
      label: "OR Paid Leave",
      name: "Paid Leave Oregon, employee contribution",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",
          status: "official",
          employeeRate: 0.006,
          annualWageBase: 184500,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "social-security",
          rounding: "cent-half-up",
          notes:
            "Oregon Employment Department: 'The 2026 Paid Leave contribution rate is 1% of subject wages up to $184,500 (2026 Social Security taxable maximum wage) per employee.' " +
            "Paid Leave Oregon: 'Employees pay 60% of the total 1% contribution rate up to a maximum wage of $184,500 (for 2026).' employeeRate = 0.01 x 0.60. " +
            "Large employers (25 or more employees) pay the other 40%. Smaller employers pay no employer share but still withhold the employee 60%. " +
            "The employer may choose to pay all or part of the employee share.",
          sources: [OR_OED_RATES, OR_PAID_LEAVE_EMPLOYEES, OR_DOR_INSTRUCTIONS_2026, OR_STATUTE_657B_150],
        },
        {
          effectiveFrom: "2027-01-01",
          effectiveTo: "2027-12-31",
          status: "official",
          employeeRate: 0.006,
          annualWageBase: 192300,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "social-security",
          rounding: "cent-half-up",
          notes:
            "Oregon Employment Department: 'The 2027 Paid Leave contribution rate is 1% of subject wages up to $192,300 (2027 Social Security taxable maximum wage) per employee.' " +
            "2027 rate information was mailed to employers by November 13, 2026. " +
            "ORS 657B.150(2)(b): employee contributions are 60 percent of the total rate. employeeRate = 0.01 x 0.60. " +
            "Employers with fewer than 25 employees are not required to pay the employer contribution but still withhold the employee 60%. " +
            "The employer may elect to pay the employee contribution, in whole or in part, as an employer-offered benefit.",
          sources: [OR_OED_RATES, OR_STATUTE_657B_150, OR_PAID_LEAVE_EMPLOYEES],
        },
      ],
    },

    {
      code: "OR-STT",
      stateCode: "OR",
      label: "OR Transit Tax",
      name: "Oregon statewide transit tax (STT)",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: null,
          status: "official",
          employeeRate: 0.001,
          annualWageBase: null,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "none",
          rounding: "cent-half-up",
          notes:
            "Oregon Department of Revenue: withhold at 'one-tenth of 1 percent or .001' from wages. No wage limit. Withholding began July 1, 2018. " +
            "Applies to wages of Oregon residents wherever the work is performed and to wages of nonresidents for services performed in Oregon. " +
            "House Bill 3991 (2025 special session) would have raised the rate to .002 from January 1, 2026. DOR paused the increase, the measure went to voters as Measure 120, " +
            "and DOR reports 'Measure 120 did not pass in the May 19, 2026 primary election.' DOR: 'Please continue to withhold at the rate of one-tenth of 1 percent or .001.' " +
            "The rate is set by law and is not re-determined each year, so this version is open-ended. " +
            "The TriMet and Lane Transit District payroll taxes are employer-paid and are not part of this tax.",
          sources: [OR_DOR_STT, OR_DOR_INSTRUCTIONS_2026, OR_DOR_BULLETIN],
        },
      ],
    },

    {
      code: "CO-FAMLI",
      stateCode: "CO",
      label: "CO FAMLI",
      name: "Colorado Family and Medical Leave Insurance (FAMLI), employee share of the premium",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",
          status: "official",
          employeeRate: 0.0044,
          annualWageBase: 184500,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "social-security",
          rounding: "cent-half-up",
          notes:
            "Maximum the employer may deduct (half of the premium). FAMLI Division: 'The premiums are set to 0.88% of the employee's wage, with 0.44% paid by the employer and 0.44% paid by the employee.' " +
            "'Premiums are paid on wages up to the Federal Social Security Wage Cap' ($184,500 for 2026, from ssa.gov). " +
            "Businesses with nine or fewer employees send only the employee half (0.44%).",
          sources: [CO_EMPLOYERS, CO_BULLETIN_OCT, SSA_CBB],
        },
        {
          effectiveFrom: "2027-01-01",
          effectiveTo: "2027-12-31",
          status: "official",
          employeeRate: 0.0043,
          annualWageBase: 192300,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "social-security",
          rounding: "cent-half-up",
          notes:
            "Maximum the employer may deduct (half of the premium). Colorado Department of Labor and Employment bulletins of September 30 and October 21, 2026: " +
            "'The 2027 premium rate will be 0.86% of wages, down from 0.88% in 2026', effective January 1, 2027. " +
            "The bulletins state the total rate only. The employee half is 0.43% under the 50/50 split the FAMLI Division publishes. " +
            "Premiums are paid on wages up to the federal Social Security wage cap ($192,300 for 2027, from ssa.gov). " +
            "Businesses with nine or fewer employees send only the employee half.",
          sources: [CO_BULLETIN_OCT, CO_BULLETIN_SEP, CO_EMPLOYERS, SSA_CBB, SSA_FACT_SHEET_2027],
        },
      ],
    },

    {
      code: "DE-PFML",
      stateCode: "DE",
      label: "DE Paid Leave",
      name: "Delaware Paid Leave (Family and Medical Leave Insurance Program), employee share",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",
          status: "official",
          employeeRate: 0.004,
          annualWageBase: 184500,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "social-security",
          rounding: "cent-half-up",
          notes:
            "Maximum the employer may deduct. 19 Del. C. section 3705: for 2025 and 2026 the contribution rates are 0.4% (medical leave), 0.08% (family caregiving leave) " +
            "and 0.32% (parental leave), 0.8% combined, and the employer 'shall deduct not greater than 50%' of the contribution from the employee. employeeRate = 0.8% x 50%. " +
            "This is the rate at employers with 25 or more employees, which carry all three lines. Employers with 10 to 24 employees carry parental leave only " +
            "(0.32%, employee maximum 0.16%). Employers with fewer than 10 employees are not covered. " +
            "Contributions stop at the FICA wage limit each year (regulation 5.5): $184,500 for 2026, from ssa.gov. " +
            "The Division's employer guide gives $183,600 for the year after 2025, which does not match the SSA figure. " +
            "2027: the statute has the Department set the rates for 2027 and later. No 2027 rate was published as of 2026-11-29, so no 2027 version is given.",
          sources: [DE_CODE, DE_GUIDE, DE_FAQ, DE_REGULATIONS, SSA_CBB],
        },
      ],
    },

    {
      code: "MN-PFML",
      stateCode: "MN",
      label: "MN Paid Leave",
      name: "Minnesota Paid Leave (paid family and medical leave), employee share of the premium",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",
          status: "official",
          employeeRate: 0.0044,
          annualWageBase: 185000,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "state",
          rounding: "cent-half-up",
          notes:
            "Maximum the employer may deduct (half of the premium). Premium deductions started January 1, 2026 at 0.88 percent of taxable wages. " +
            "Minn. Stat. 268B.14 subd. 3: employers must pay a minimum of 50 percent of the premium and employees pay the remaining portion through a wage deduction. " +
            "Small employers (30 or fewer employees, with an average-wage test) pay a reduced employer premium of 0.22 percent. The employee half is not reduced. " +
            "Wage base: Minn. Stat. 268B.01 subd. 43 sets it at the Social Security maximum 'rounded to the nearest $1,000'. $184,500 rounds to $185,000. " +
            "This figure is computed from the statute and the SSA base. The agency's own premium page (pl.mn.gov) could not be read, so confirm $185,000 there.",
          sources: [MN_HOUSE_RESEARCH, MN_STATUTE_PREMIUMS, MN_STATUTE_DEFINITIONS, SSA_CBB],
        },
        {
          effectiveFrom: "2027-01-01",
          effectiveTo: "2027-12-31",
          status: "official",
          employeeRate: 0.0044,
          annualWageBase: 192000,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "state",
          rounding: "cent-half-up",
          notes:
            "Maximum the employer may deduct (half of the premium). DEED press release of July 31, 2026: 'The premium rate for Minnesota Paid Leave will remain steady at 0.88% of covered wages in Minnesota for 2027.' " +
            "Minn. Stat. 268B.14 subd. 3: employers must pay a minimum of 50 percent. " +
            "Wage base: Minn. Stat. 268B.01 subd. 43 sets it at the Social Security maximum 'rounded to the nearest $1,000'. The SSA 2027 base of $192,300 rounds to $192,000. " +
            "This figure is computed from the statute and the SSA base. The agency's own premium page (pl.mn.gov) could not be read. " +
            "A House Research Department paper dated October 2026 prints $190,000 for 2027 and calls it the federal base, which does not match SSA. Confirm the 2027 figure on pl.mn.gov.",
          sources: [MN_DEED_RELEASE, MN_HOUSE_RESEARCH, MN_STATUTE_PREMIUMS, MN_STATUTE_DEFINITIONS, SSA_CBB, SSA_FACT_SHEET_2027],
        },
      ],
    },

    {
      code: "ME-PFML",
      stateCode: "ME",
      label: "ME PFML",
      name: "Maine Paid Family and Medical Leave (PFML), employee share of the premium",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",
          status: "official",
          employeeRate: 0.005,
          annualWageBase: 184500,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "social-security",
          rounding: "cent-half-up",
          notes:
            "Maximum the employer may deduct. Maine Department of Labor: for calendar years 2025-2027 the joint contribution rate is 1 percent of wages (employers with 15 or more employees, " +
            "who may deduct up to half from wages) or 0.5 percent (employers with fewer than 15 employees, who may deduct the entire amount). 'No more than 0.5 percent can come from the employee.' " +
            "Premiums exclude wages above the annual base limit set by the Social Security Administration ($184,500 for 2026, from ssa.gov).",
          sources: [ME_FAQ, ME_STATUTE, SSA_CBB],
        },
        {
          effectiveFrom: "2027-01-01",
          effectiveTo: "2027-12-31",
          status: "official",
          employeeRate: 0.005,
          annualWageBase: 192300,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "social-security",
          rounding: "cent-half-up",
          notes:
            "Maximum the employer may deduct. Maine Department of Labor: the rate of 1 percent (15 or more employees) or 0.5 percent (fewer than 15) is set for calendar years 2025-2027. " +
            "'No more than 0.5 percent can come from the employee.' From calendar year 2028 the department sets the premium each year by October 1 (26 M.R.S. section 850-F). " +
            "Premiums exclude wages above the annual base limit set by the Social Security Administration ($192,300 for 2027, from ssa.gov).",
          sources: [ME_FAQ, ME_STATUTE, SSA_CBB, SSA_FACT_SHEET_2027],
        },
      ],
    },

    {
      code: "VT-CCC",
      stateCode: "VT",
      label: "VT Child Care",
      name: "Vermont Child Care Contribution (CCC), employee share",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: null,
          status: "official",
          employeeRate: 0.0011,
          annualWageBase: null,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "none",
          rounding: "cent-half-up",
          notes:
            "Maximum the employer may deduct. Vermont Department of Taxes: employers pay a 0.44% payroll tax on all employee wages earned in Vermont and may withhold " +
            "'a maximum of 25 percent of the required contribution (i.e., 0.11%)' from employee wages. 32 V.S.A. section 10553: the rate is 0.44 percent of covered wages " +
            "and the employer may withhold not more than one quarter of it. No wage limit. Collection began July 1, 2024. " +
            "The rate is fixed in statute and is not re-set each year, so this version is open-ended.",
          sources: [VT_CCC, VT_STATUTE],
        },
      ],
    },

    {
      code: "AK-UI",
      stateCode: "AK",
      label: "AK Unemployment",
      name: "Alaska Unemployment Insurance, employee contribution",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",
          status: "official",
          employeeRate: 0.005,
          annualWageBase: 54200,
          maxAnnualEmployeeAmount: 271,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "state",
          rounding: "cent-half-up",
          notes:
            "Alaska Department of Labor and Workforce Development: 'The 2026 Employee Rate is 0.50%' and 'The 2026 Taxable Wage Base is $54,200.00'. " +
            "The department's table gives an employee total of $271.00 for 2026. Withheld from the employee on wages up to the taxable wage base. " +
            "2027 figures were not posted as of 2026-11-29, so no 2027 version is given.",
          sources: [AK_RATES_2026, AK_FAQ],
        },
      ],
    },

    {
      code: "PA-UC",
      stateCode: "PA",
      label: "PA Unemployment",
      name: "Pennsylvania Unemployment Compensation (UC), employee withholding",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",
          status: "official",
          employeeRate: 0.0007,
          annualWageBase: null,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "none",
          rounding: "cent-half-up",
          notes:
            "Calendar Year 2026: 'Employee contributions (UC withholding) is 0.07 percent (70 cents per $1,000 gross wages).' " +
            "'There is no cap on the gross wages upon which employee withholding is calculated.' The $10,000 taxable wage base applies to the employer tax only. " +
            "Calculate each payroll period, carry to three decimal places, drop the excess and round to the nearest whole cent ($1.235 becomes $1.24).",
          sources: [PA_HIGHLIGHTS, PA_WITHHOLDING],
        },
        {
          effectiveFrom: "2027-01-01",
          effectiveTo: "2027-12-31",
          status: "official",
          employeeRate: 0.0007,
          annualWageBase: null,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "none",
          rounding: "cent-half-up",
          notes:
            "Calendar Year 2027: 'Employee contributions (UC withholding) is 0.07 percent (70 cents per $1,000 gross wages).' " +
            "'There is no cap on the gross wages upon which employee withholding is calculated.' " +
            "Calculate each payroll period, carry to three decimal places, drop the excess and round to the nearest whole cent.",
          sources: [PA_HIGHLIGHTS, PA_WITHHOLDING],
        },
      ],
    },

    {
      code: "MD-FAMLI",
      stateCode: "MD",
      label: "MD FAMLI",
      name: "Maryland Family and Medical Leave Insurance (FAMLI), employee share of the contribution",
      appliesBy: "work-state",
      versions: [
        {
          effectiveFrom: "2027-01-01",
          effectiveTo: "2027-12-31",
          status: "official",
          employeeRate: 0.0045,
          annualWageBase: 192300,
          maxAnnualEmployeeAmount: null,
          maxWeeklyEmployeeAmount: null,
          minAnnualWagesBeforeTax: null,
          wageBaseKind: "social-security",
          rounding: "cent-half-up",
          notes:
            "New in 2027. No contribution applies to wages paid in 2026. 'Payroll deductions begin on January 1, 2027 for wages paid after this date.' Benefits begin in January 2028. " +
            "Maximum the employer may deduct. Maryland Department of Labor: total contribution rate 0.9% for wages paid between January 1, 2027 and December 31, 2027. " +
            "'Employers may withhold up to half the contribution rate (0.45%) from their employees' pay.' " +
            "Employers with fewer than 15 employees remit only the employee half. Contributions apply to wages up to the Social Security wage cap. " +
            "The department gives no dollar figure, so the base is the SSA 2027 figure of $192,300. The cap is applied separately for each job. " +
            "The rate for 2028 is to be announced in November 2027.",
          sources: [MD_FAQ_CONTRIBUTIONS, MD_CONTRIBUTIONS, MD_ABOUT, SSA_CBB, SSA_FACT_SHEET_2027],
        },
      ],
    },
  ],
};
