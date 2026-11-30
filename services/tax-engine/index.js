"use strict";

const core = require("./us-federal-2026");
const { createAuthoritativeFederalPayrollService } = require(
  "./authoritative-federal-payroll-2026"
);
const { createAuthoritativeW2Service } = require("./authoritative-w2-2026");
const { ERROR_CODES, PayrollTaxError } = require("./errors");

module.exports = {
  ...core,
  ERROR_CODES,
  PayrollTaxError,
  createAuthoritativeFederalPayrollService,
  createAuthoritativeW2Service,
};
