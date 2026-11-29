"use strict";

/**
 * Image uploads that cannot be turned into anything else.
 *
 * The file is held in memory, identified by its first bytes (never by the name
 * or the content type the browser sent), and written under a random name with
 * the extension that matches what it actually is. A page, a script or an SVG
 * renamed "logo.png" is refused, and nothing a visitor chooses ever becomes a
 * file name on this server.
 */

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const multer = require("multer");

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const IMAGE_TYPES = Object.freeze({
  png: Object.freeze({
    extension: "png",
    mimetype: "image/png",
    label: "PNG",
    matches: (bytes) => bytes.length > 8 && bytes.subarray(0, 8).equals(PNG_MAGIC),
  }),
  jpeg: Object.freeze({
    extension: "jpg",
    mimetype: "image/jpeg",
    label: "JPEG",
    matches: (bytes) => bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  }),
  gif: Object.freeze({
    extension: "gif",
    mimetype: "image/gif",
    label: "GIF",
    matches: (bytes) => {
      const head = bytes.subarray(0, 6).toString("latin1");
      return head === "GIF87a" || head === "GIF89a";
    },
  }),
  webp: Object.freeze({
    extension: "webp",
    mimetype: "image/webp",
    label: "WebP",
    matches: (bytes) =>
      bytes.length > 12 &&
      bytes.subarray(0, 4).toString("latin1") === "RIFF" &&
      bytes.subarray(8, 12).toString("latin1") === "WEBP",
  }),
});

function detectImageType(bytes, allowed) {
  if (!Buffer.isBuffer(bytes)) return null;
  for (const name of allowed) {
    const type = IMAGE_TYPES[name];
    if (type && type.matches(bytes)) return type;
  }
  return null;
}

function listLabels(allowed) {
  const labels = allowed.map((name) => IMAGE_TYPES[name].label);
  if (labels.length === 1) return labels[0];
  return `${labels.slice(0, -1).join(", ")} or ${labels[labels.length - 1]}`;
}

/**
 * @param {object} options
 * @param {string} options.field      form field that carries the file
 * @param {string} options.directory  folder the image is written to
 * @param {string} options.prefix     start of the stored file name
 * @param {number} options.maxBytes   largest accepted file
 * @param {string[]} options.types    accepted kinds: "png", "jpeg", "gif", "webp"
 */
function safeImageUpload({ field, directory, prefix, maxBytes, types }) {
  if (!field || !directory || !/^[a-z][a-z0-9-]*$/.test(prefix || "")) {
    throw new Error("safeImageUpload needs a field, a directory and a lowercase prefix");
  }
  const allowed = (types || []).filter((name) => IMAGE_TYPES[name]);
  if (allowed.length === 0) throw new Error("safeImageUpload needs at least one image type");

  const parse = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxBytes, files: 1 },
  }).single(field);

  const refuse = (res, status, message) => res.status(status).json({ status: false, success: false, message });

  return function safeImageUploadMiddleware(req, res, next) {
    parse(req, res, (error) => {
      if (error) {
        if (error.code === "LIMIT_FILE_SIZE") {
          const megabytes = Math.max(1, Math.round(maxBytes / (1024 * 1024)));
          return refuse(res, 413, `The image is too large. The limit is ${megabytes} MB.`);
        }
        return refuse(res, 400, "The upload could not be read. Please try again.");
      }
      if (!req.file) return next();

      const type = detectImageType(req.file.buffer, allowed);
      if (!type) {
        req.file = undefined;
        return refuse(res, 400, `Please upload a ${listLabels(allowed)} image.`);
      }

      const filename = `${prefix}-${crypto.randomBytes(16).toString("hex")}.${type.extension}`;
      const target = path.join(directory, filename);
      const bytes = req.file.buffer;
      fs.mkdir(directory, { recursive: true }, (mkdirError) => {
        if (mkdirError) return next(mkdirError);
        // "wx": never replaces a file that is already there.
        fs.writeFile(target, bytes, { flag: "wx", mode: 0o644 }, (writeError) => {
          if (writeError) return next(writeError);
          req.file = {
            fieldname: field,
            filename,
            path: target,
            mimetype: type.mimetype,
            size: bytes.length,
          };
          return next();
        });
      });
    });
  };
}

module.exports = { IMAGE_TYPES, detectImageType, safeImageUpload };
