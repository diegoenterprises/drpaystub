"use strict";

// Profile pictures. Only real images are accepted (checked by content), and
// the stored name is random: see ./safeImageUpload.
const path = require("path");
const { safeImageUpload } = require("./safeImageUpload");

const UPLOAD_DIRECTORY = path.join(__dirname, "../uploads");

module.exports = {
  UPLOAD_DIRECTORY,
  single(field) {
    return safeImageUpload({
      field,
      directory: UPLOAD_DIRECTORY,
      prefix: "image",
      maxBytes: 5 * 1024 * 1024,
      types: ["png", "jpeg", "gif", "webp"],
    });
  },
};
