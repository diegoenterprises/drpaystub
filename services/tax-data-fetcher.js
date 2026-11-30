"use strict";

const crypto = require("node:crypto");
const RULE_PACK = require("./tax-engine/rules/us-federal-2026");

const CURRENT_TAX_YEAR = RULE_PACK.taxYear;
const LOG_PREFIX = "[TaxSourceMonitor]";
const MAX_ARTIFACT_BYTES = 25 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 20_000;
const MAX_REDIRECTS = 3;
const OFFICIAL_HOSTS = new Set(["www.irs.gov", "irs.gov", "www.ssa.gov", "ssa.gov"]);

function validateOfficialUrl(value, sourceId) {
  const url = new URL(value);
  if (
    url.protocol !== "https:" ||
    url.username !== "" ||
    url.password !== "" ||
    !OFFICIAL_HOSTS.has(url.hostname)
  ) {
    throw new TypeError(
      `Source ${sourceId || "unknown"} must use an official IRS or SSA HTTPS host`
    );
  }
  return url;
}

function validateSource(source) {
  if (!source || typeof source !== "object") {
    throw new TypeError("Source manifest entry must be an object");
  }
  if (typeof source.id !== "string" || !/^[A-Z0-9][A-Z0-9-]{2,79}$/.test(source.id)) {
    throw new TypeError("Source manifest entry must provide a stable source id");
  }
  const url = validateOfficialUrl(source.url, source.id);
  if (
    source.sha256 !== undefined &&
    (typeof source.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(source.sha256))
  ) {
    throw new TypeError(`Source ${source.id} has an invalid SHA-256 digest`);
  }
  return { id: source.id, url: url.toString(), sha256: source.sha256 };
}

function boundedPositiveInteger(value, fallback, name, maximum) {
  const resolved = value === undefined ? fallback : value;
  if (!Number.isSafeInteger(resolved) || resolved <= 0 || resolved > maximum) {
    throw new TypeError(`${name} must be a positive safe integer no greater than ${maximum}`);
  }
  return resolved;
}

async function readBoundedBody(response, maxArtifactBytes) {
  if (response.body && typeof response.body[Symbol.asyncIterator] === "function") {
    const chunks = [];
    let total = 0;
    for await (const chunk of response.body) {
      const bytes = Buffer.from(chunk);
      total += bytes.length;
      if (total > maxArtifactBytes) {
        response.body.destroy?.();
        if (typeof response.body.cancel === "function") {
          try {
            await response.body.cancel();
          } catch {
            // The size violation is the authoritative error for this observation.
          }
        }
        throw new Error("Official artifact exceeds the configured byte limit");
      }
      chunks.push(bytes);
    }
    return Buffer.concat(chunks, total);
  }

  if (typeof response.arrayBuffer !== "function") {
    throw new Error("Official artifact response did not provide a readable body");
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > maxArtifactBytes) {
    throw new Error("Official artifact exceeds the configured byte limit");
  }
  return bytes;
}

async function fetchArtifact(source, { fetchImpl, timeoutMs, maxArtifactBytes }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  timeout.unref?.();
  try {
    let currentUrl = source.url;
    for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount += 1) {
      const response = await fetchImpl(currentUrl, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          Accept: "application/pdf,application/octet-stream;q=0.9",
          "User-Agent": "DrPaystub-Official-Tax-Source-Monitor/2.0",
        },
      });
      if (!response) {
        throw new Error("HTTP unavailable");
      }
      if (response.status >= 300 && response.status < 400) {
        if (redirectCount === MAX_REDIRECTS) {
          throw new Error("Official artifact exceeded the redirect limit");
        }
        const location = response.headers?.get?.("location");
        if (!location) {
          throw new Error("Official artifact redirect omitted its location");
        }
        currentUrl = validateOfficialUrl(new URL(location, currentUrl), source.id).toString();
        continue;
      }
      if (response.ok !== true) {
        throw new Error(`HTTP ${response.status || "unavailable"}`);
      }
      const contentLengthHeader = response.headers?.get?.("content-length");
      if (contentLengthHeader !== undefined && contentLengthHeader !== null) {
        const contentLength = Number(contentLengthHeader);
        if (!Number.isSafeInteger(contentLength) || contentLength < 0) {
          throw new Error("Official artifact returned an invalid content length");
        }
        if (contentLength > maxArtifactBytes) {
          throw new Error("Official artifact exceeds the configured byte limit");
        }
      }
      const bytes = await readBoundedBody(response, maxArtifactBytes);
      if (bytes.length === 0) {
        throw new Error("Official artifact has an invalid byte length");
      }
      return bytes;
    }
    throw new Error("Official artifact redirect processing failed");
  } finally {
    clearTimeout(timeout);
  }
}

async function verifyOfficialSourceArtifacts(options = {}) {
  const manifest = (options.sources || RULE_PACK.sourceArtifacts).map(validateSource);
  if (manifest.length === 0) {
    throw new TypeError("Source manifest must contain at least one official source");
  }
  const duplicateIds = manifest.filter(
    (source, index) => manifest.findIndex((candidate) => candidate.id === source.id) !== index
  );
  if (duplicateIds.length > 0) {
    throw new TypeError(`Source manifest contains duplicate id ${duplicateIds[0].id}`);
  }
  const sources = manifest.filter((source) => source.sha256);
  const unmonitoredSourceIds = manifest
    .filter((source) => !source.sha256)
    .map((source) => source.id);
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  if (typeof fetchImpl !== "function") {
    throw new TypeError("A standards-compatible fetch implementation is required");
  }
  const timeoutMs = boundedPositiveInteger(
    options.timeoutMs,
    REQUEST_TIMEOUT_MS,
    "timeoutMs",
    120_000
  );
  const maxArtifactBytes = boundedPositiveInteger(
    options.maxArtifactBytes,
    MAX_ARTIFACT_BYTES,
    "maxArtifactBytes",
    100 * 1024 * 1024
  );
  const observations = [];

  for (const source of sources) {
    try {
      const bytes = await fetchArtifact(source, {
        fetchImpl,
        timeoutMs,
        maxArtifactBytes,
      });
      const observedSha256 = crypto.createHash("sha256").update(bytes).digest("hex");
      observations.push({
        id: source.id,
        url: source.url,
        expectedSha256: source.sha256,
        observedSha256,
        byteLength: bytes.length,
        status: observedSha256 === source.sha256 ? "verified" : "drift_detected",
      });
    } catch (error) {
      observations.push({
        id: source.id,
        url: source.url,
        expectedSha256: source.sha256,
        observedSha256: null,
        byteLength: null,
        status: "verification_error",
        error: error instanceof Error ? error.message : "Unknown verification error",
      });
    }
  }

  let status = "verified";
  if (observations.some((entry) => entry.status === "verification_error")) {
    status = "verification_error";
  } else if (observations.some((entry) => entry.status === "drift_detected")) {
    status = "drift_detected";
  } else if (unmonitoredSourceIds.length > 0) {
    status = "incomplete_source_coverage";
  }

  return {
    schemaVersion: "1.0.0",
    taxYear: CURRENT_TAX_YEAR,
    rulePackId: RULE_PACK.id,
    rulePackVersion: RULE_PACK.version,
    status,
    productionEnabled: RULE_PACK.productionEnabled,
    verifiedArtifactCount: observations.filter((entry) => entry.status === "verified").length,
    artifactCount: observations.length,
    unmonitoredSourceIds,
    observations,
  };
}

async function runFullAudit(options = {}) {
  const now = options.now || (() => new Date());
  const result = await verifyOfficialSourceArtifacts(options);
  const timestamp = now();
  if (!(timestamp instanceof Date) || Number.isNaN(timestamp.valueOf())) {
    throw new TypeError("Source monitor clock returned an invalid date");
  }
  const report = { ...result, observedAt: timestamp.toISOString() };
  const summary = `${report.status}; ${report.verifiedArtifactCount}/${report.artifactCount} immutable artifacts verified; ${report.unmonitoredSourceIds.length} sources lack immutable bytes`;
  if (report.status === "verified") {
    console.log(`${LOG_PREFIX} ${summary}`);
  } else {
    console.error(`${LOG_PREFIX} ${summary}`);
  }
  return report;
}

function initTaxDataFetcher() {
  const cron = require("node-cron");
  console.log(
    `${LOG_PREFIX} Scheduling official-source digest verification for Tax Year ${CURRENT_TAX_YEAR}`
  );
  const task = cron.schedule("17 6 * * *", async () => {
    try {
      await runFullAudit();
    } catch (error) {
      console.error(`${LOG_PREFIX} Scheduled verification failed:`, error.message);
    }
  });

  const startupTimer = setTimeout(async () => {
    try {
      await runFullAudit();
    } catch (error) {
      console.error(`${LOG_PREFIX} Startup verification failed:`, error.message);
    }
  }, 10_000);
  startupTimer.unref?.();
  return task;
}

module.exports = {
  CURRENT_TAX_YEAR,
  MAX_ARTIFACT_BYTES,
  REQUEST_TIMEOUT_MS,
  initTaxDataFetcher,
  runFullAudit,
  verifyOfficialSourceArtifacts,
};
