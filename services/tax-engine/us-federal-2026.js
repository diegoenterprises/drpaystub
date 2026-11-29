"use strict";

// Tax-year 2026 federal calculators. Kept as its own module so existing
// callers and the golden-vector tests keep a stable import path.
const { createFederalCore } = require("./federal-core");
const RULE_PACK = require("./rules/us-federal-2026");

module.exports = { ...createFederalCore(RULE_PACK) };
