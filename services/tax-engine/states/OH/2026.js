"use strict";

// Ohio employer withholding rule packs for wages PAID in 2026.
//
// Ohio changed its withholding tables during 2026:
//   * 2026-01-01 .. 2026-07-31: the tables that took effect October 1, 2025 (Rev. 09/25).
//     The Department's bulletin of February 19, 2026 told employers to keep using them.
//   * 2026-08-01 onward: the tables revised 07/26, "Effective August 1, 2026".
//
// Layout of params.brackets (Optional Computer Formula, annual taxable wage TW):
//   WD = (base + rate x (TW - over)) / PP   for the row where TW is more than `over`
//   and not more than the next row's `over`.

const RETRIEVED_ON = "2026-11-29";
const PUBLISHER = "Ohio Department of Taxation";

const packOctober2025Tables = {
  stateCode: "OH",
  stateName: "OHIO",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  notes:
    "Tables effective October 1, 2025 (Rev. 09/25), still in force for wages paid January 1 through July 31, 2026.",
  sources: [
    {
      title: "Employer Withholding Taxes: Optional Computer Formula (Effective October 1, 2025)",
      publisher: PUBLISHER,
      url: "https://dam.assets.ohio.gov/image/upload/tax.ohio.gov/employer_withholding/2025%20Withholding%20Tables/WHT_OptionalComputerFormula_2025.pdf",
      revision: "Rev. 09/25",
      retrievedOn: RETRIEVED_ON,
      pages: "p. 1",
    },
    {
      title: "Employer Withholding Taxes - Percentage Method (Effective October 1, 2025)",
      publisher: PUBLISHER,
      url: "https://dam.assets.ohio.gov/image/upload/tax.ohio.gov/employer_withholding/2025%20Withholding%20Tables/WHT_PercentageMethod_2025.pdf",
      revision: "Effective October 1, 2025",
      retrievedOn: RETRIEVED_ON,
      pages: "p. 1",
    },
    {
      title: "Current Ohio Withholding Tables (bulletin: continue using the tables that took effect on October 1, 2025)",
      publisher: PUBLISHER,
      url: "https://content.govdelivery.com/accounts/OHTAX/bulletins/4093e65",
      revision: "February 19, 2026",
      retrievedOn: RETRIEVED_ON,
      pages: "bulletin",
    },
    {
      title: "Ohio State Income Tax Withholding, bulletin NFC-25-1758202227 (cross-check)",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2025/1758202227.htm",
      revision: "Published November 6, 2025",
      retrievedOn: RETRIEVED_ON,
      pages: "bulletin",
    },
  ],
  params: {
    exemptionAmount: 650,
    brackets: [
      { over: 0, base: 0, rate: 0.01775 },
      { over: 26050, base: 462.39, rate: 0.0299 },
      { over: 100000, base: 2673.5, rate: 0.0364 },
    ],
  },
};

const packAugust2026Tables = {
  stateCode: "OH",
  stateName: "OHIO",
  taxYear: 2026,
  effectiveFrom: "2026-08-01",
  status: "official",
  hasWageIncomeTax: true,
  notes:
    "Tables revised 07/26, effective for wages paid on and after August 1, 2026. No later Ohio tables were found as of 2026-11-29. " +
    "Rates and thresholds were read from the Department's Percentage Method sheet. The two annual base amounts were read from the NFC bulletin, " +
    "because the bold formula digits on the Rev. 07/26 computer formula sheet were not machine-readable. They equal 26,050 x 0.016 and 416.80 + 73,950 x 0.0299.",
  sources: [
    {
      title: "Employer Withholding Taxes: Optional Computer Formula (Effective August 1, 2026)",
      publisher: PUBLISHER,
      url: "https://dam.assets.ohio.gov/image/upload/tax.ohio.gov/employer_withholding/2026%20Withholding%20Tables/WHT_OptionalComputerFormula_2026.pdf",
      revision: "Rev. 07/26",
      retrievedOn: RETRIEVED_ON,
      pages: "p. 1",
    },
    {
      title: "Employer Withholding Taxes - Percentage Method (Effective August 1, 2026)",
      publisher: PUBLISHER,
      url: "https://dam.assets.ohio.gov/image/upload/tax.ohio.gov/employer_withholding/2026%20Withholding%20Tables/WHT_PercentageMethod_2026.pdf",
      revision: "Effective August 1, 2026",
      retrievedOn: RETRIEVED_ON,
      pages: "p. 1",
    },
    {
      title: "Ohio State Income Tax Withholding, bulletin NFC-26-1786990318 (annual base amounts $416.80 and $2,627.91)",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1786990318.htm",
      revision: "Published September 23, 2026",
      retrievedOn: RETRIEVED_ON,
      pages: "bulletin",
    },
  ],
  params: {
    exemptionAmount: 650,
    brackets: [
      { over: 0, base: 0, rate: 0.016 },
      { over: 26050, base: 416.8, rate: 0.0299 },
      { over: 100000, base: 2627.91, rate: 0.034 },
    ],
  },
};

module.exports = [packOctober2025Tables, packAugust2026Tables];
