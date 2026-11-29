"use strict";

// Uploads: only real images, stored under names the visitor does not choose.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const zlib = require("node:zlib");
const express = require("express");

const { detectImageType, safeImageUpload } = require("../middlewares/safeImageUpload");

// A valid 1x1 PNG, built here so the test carries no binary fixture.
function tinyPng() {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (bytes) => {
    let c = 0xffffffff;
    for (const b of bytes) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc(body));
    return Buffer.concat([length, body, sum]);
  };
  const header = Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]); // 1x1, 8-bit RGB
  const pixels = zlib.deflateSync(Buffer.from([0, 124, 92, 252]));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", pixels),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

async function withServer(options, run) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "safe-upload-"));
  const app = express();
  app.post("/upload", safeImageUpload({ directory, ...options }), (req, res) => {
    res.json({ file: req.file || null, hasBuffer: Boolean(req.file && req.file.buffer) });
  });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = `http://127.0.0.1:${server.address().port}/upload`;
  const send = async (bytes, filename, type) => {
    const form = new FormData();
    if (bytes) form.append(options.field, new Blob([bytes], { type }), filename);
    form.append("params", "{}");
    const response = await fetch(url, { method: "POST", body: form });
    return { status: response.status, body: await response.json() };
  };
  try {
    await run({ send, directory });
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

const LOGO = { field: "company_image", prefix: "company-logo", maxBytes: 64 * 1024, types: ["png", "jpeg"] };

test("a real PNG is stored under a random name that keeps nothing of the original name", async () => {
  await withServer(LOGO, async ({ send, directory }) => {
    const { status, body } = await send(tinyPng(), "../../index.html", "text/html");
    assert.equal(status, 200);
    assert.match(body.file.filename, /^company-logo-[0-9a-f]{32}\.png$/);
    assert.equal(body.file.mimetype, "image/png");
    assert.equal(body.file.originalname, undefined);
    assert.equal(body.hasBuffer, false);
    assert.deepEqual(fs.readdirSync(directory), [body.file.filename]);
    assert.deepEqual(fs.readFileSync(path.join(directory, body.file.filename)), tinyPng());
  });
});

test("a page, a script or an SVG is refused even when it is named and labelled as a PNG", async () => {
  await withServer(LOGO, async ({ send, directory }) => {
    const disguised = [
      Buffer.from("<!doctype html><script>alert(1)</script>"),
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
      Buffer.from("GIF89a<script>alert(1)</script>"), // GIF is not accepted for logos
      Buffer.from("%PDF-1.7"),
      Buffer.alloc(0),
    ];
    for (const bytes of disguised) {
      const { status, body } = await send(bytes, "logo.png", "image/png");
      assert.equal(status, 400);
      assert.equal(body.status, false);
      assert.match(body.message, /PNG or JPEG/);
    }
    assert.deepEqual(fs.readdirSync(directory), []);
  });
});

test("an oversized file is refused before anything is written", async () => {
  await withServer(LOGO, async ({ send, directory }) => {
    const big = Buffer.concat([tinyPng(), Buffer.alloc(80 * 1024)]);
    const { status, body } = await send(big, "logo.png", "image/png");
    assert.equal(status, 413);
    assert.match(body.message, /too large/);
    assert.deepEqual(fs.readdirSync(directory), []);
  });
});

test("a request without a file goes straight through", async () => {
  await withServer(LOGO, async ({ send }) => {
    const { status, body } = await send(null);
    assert.equal(status, 200);
    assert.equal(body.file, null);
  });
});

test("the profile-picture uploader takes common image formats and names the file by its real type", async () => {
  const profile = { field: "file", prefix: "image", maxBytes: 64 * 1024, types: ["png", "jpeg", "gif", "webp"] };
  await withServer(profile, async ({ send }) => {
    const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32)]);
    const stored = await send(jpeg, "me.html", "text/html");
    assert.equal(stored.status, 200);
    assert.match(stored.body.file.filename, /^image-[0-9a-f]{32}\.jpg$/);
    const refused = await send(Buffer.from("<html></html>"), "me.jpg", "image/jpeg");
    assert.equal(refused.status, 400);
  });
});

test("types are recognised by content only", () => {
  assert.equal(detectImageType(tinyPng(), ["png"]).extension, "png");
  assert.equal(detectImageType(tinyPng(), ["jpeg"]), null);
  assert.equal(detectImageType(Buffer.from("RIFF0000WEBPVP8 "), ["webp"]).extension, "webp");
  assert.equal(detectImageType("not a buffer", ["png"]), null);
});

test("the stub renderer draws a stored company logo and ignores any other path", async () => {
  const logoDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "company-logos-"));
  process.env.COMPANY_LOGO_DIR = logoDirectory;
  for (const key of Object.keys(require.cache)) {
    if (/services[\\/](company-logo|pdf-generator-pdfkit)\.js$/.test(key)) delete require.cache[key];
  }
  const { companyLogoPath, readCompanyLogo } = require("../services/company-logo");
  const renderer = require("../services/pdf-generator-pdfkit");
  // The renderer converts its own brand mark in the background when it loads.
  await new Promise((resolve) => setTimeout(resolve, 600));
  const filename = `company-logo-${"ab".repeat(16)}.png`;
  fs.writeFileSync(path.join(logoDirectory, filename), tinyPng());
  const outside = path.join(os.tmpdir(), `company-logo-${"cd".repeat(16)}.png`);
  fs.writeFileSync(outside, tinyPng());
  try {
    assert.equal(companyLogoPath({ filename }), path.join(logoDirectory, filename));
    assert.equal(companyLogoPath({ filename: "../../etc/passwd" }), null);
    assert.equal(companyLogoPath({ originalname: "logo.png", path: "public/logo.png" }), null);
    assert.equal(companyLogoPath(null), null);
    assert.ok(readCompanyLogo(path.join(logoDirectory, filename)));
    assert.equal(readCompanyLogo(outside), null);
    assert.equal(readCompanyLogo("/etc/passwd"), null);

    const params = {
      company_name: "Ledger Street Bakery LLC",
      employee_name: "Jordan Example",
      state: "TEXAS",
      earnings_labels: ["Regular Earnings"],
      income: ["1000.00"],
      income_ytd: ["1000.00"],
      deduction_labels: [],
      deductions_current: [],
      deduction_ytd: [],
      currentTotal: "1000.00",
      ytd_gross: "1000.00",
      net_pay: "1000.00",
      ytd_netPay: "1000.00",
    };
    const withLogo = path.join(logoDirectory, "with.pdf");
    const withoutLogo = path.join(logoDirectory, "without.pdf");
    const withForeignPath = path.join(logoDirectory, "foreign.pdf");
    await renderer.createHighResImage(withLogo, { ...params, company_logo_path: path.join(logoDirectory, filename) }, 1);
    await renderer.createHighResImage(withoutLogo, params, 1);
    await renderer.createHighResImage(withForeignPath, { ...params, company_logo_path: outside }, 1);
    const images = (file) => (fs.readFileSync(file).toString("latin1").match(/\/Subtype\s*\/Image/g) || []).length;
    assert.equal(images(withLogo), images(withoutLogo) + 1, "the stored logo is drawn once");
    assert.equal(images(withForeignPath), images(withoutLogo), "a path outside the logo folder is not read");
  } finally {
    fs.rmSync(logoDirectory, { recursive: true, force: true });
    fs.rmSync(outside, { force: true });
    delete process.env.COMPANY_LOGO_DIR;
  }
});
