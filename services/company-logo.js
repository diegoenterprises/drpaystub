"use strict";

// Where company logos uploaded on Step 1 are kept, and the only way the
// renderer gets at them. The folder is not served to the web; a logo is used
// for one purpose, drawing it on that customer's own pay stub.

const fs = require("node:fs");
const path = require("node:path");
const { detectImageType } = require("../middlewares/safeImageUpload");

const COMPANY_LOGO_DIRECTORY = path.resolve(
  process.env.COMPANY_LOGO_DIR || path.join(__dirname, "..", "storage", "company-logos")
);
const LOGO_NAME = /^company-logo-[0-9a-f]{32}\.(?:png|jpg)$/;

/**
 * Absolute path of a logo this server stored, or null.
 * @param {object|null} stored the upload record saved with the pay-stub request
 */
function companyLogoPath(stored) {
  const filename = stored && typeof stored === "object" ? stored.filename : null;
  if (typeof filename !== "string" || !LOGO_NAME.test(filename)) return null;
  const candidate = path.join(COMPANY_LOGO_DIRECTORY, filename);
  return fs.existsSync(candidate) ? candidate : null;
}

/**
 * The image bytes for drawing, or null when the path is not one of our stored
 * logos or the file is not a PNG or JPEG.
 */
function readCompanyLogo(logoPath) {
  if (typeof logoPath !== "string" || logoPath === "") return null;
  const resolved = path.resolve(logoPath);
  if (path.dirname(resolved) !== COMPANY_LOGO_DIRECTORY || !LOGO_NAME.test(path.basename(resolved))) return null;
  try {
    const bytes = fs.readFileSync(resolved);
    return detectImageType(bytes, ["png", "jpeg"]) ? bytes : null;
  } catch (_) {
    return null;
  }
}

module.exports = { COMPANY_LOGO_DIRECTORY, companyLogoPath, readCompanyLogo };
