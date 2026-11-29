"use strict";

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const test = require("node:test");

const RULE_PACK = require("../services/tax-engine/rules/us-federal-2026");
const {
  runFullAudit,
  verifyOfficialSourceArtifacts,
} = require("../services/tax-data-fetcher");

function digest(bytes) {
  return crypto.createHash("sha256").update(bytes).digest("hex");
}

function source(id, bytes, overrides = {}) {
  return {
    id,
    url: `https://www.irs.gov/pub/irs-pdf/${id.toLowerCase()}.pdf`,
    sha256: digest(bytes),
    ...overrides,
  };
}

function response(bytes, options = {}) {
  const body = Buffer.from(bytes);
  const headers = new Map(
    Object.entries({
      "content-length": String(body.length),
      ...(options.headers || {}),
    }).map(([name, value]) => [name.toLowerCase(), value])
  );
  return {
    ok: options.ok ?? true,
    status: options.status ?? 200,
    headers: {
      get(name) {
        return headers.get(name.toLowerCase()) ?? null;
      },
    },
    async arrayBuffer() {
      return Uint8Array.from(body).buffer;
    },
  };
}

test("official-source monitor verifies exact immutable bytes and reports the pack status", async () => {
  const bytes = Buffer.from("official-source-bytes-v1");
  const result = await verifyOfficialSourceArtifacts({
    sources: [source("IRS-TEST-2026", bytes)],
    fetchImpl: async (url, options) => {
      assert.equal(url, "https://www.irs.gov/pub/irs-pdf/irs-test-2026.pdf");
      assert.equal(options.method, "GET");
      assert.equal(options.redirect, "manual");
      return response(bytes);
    },
  });

  assert.equal(result.status, "verified");
  assert.equal(result.productionEnabled, RULE_PACK.productionEnabled);
  assert.equal(result.rulePackId, RULE_PACK.id);
  assert.equal(result.verifiedArtifactCount, 1);
  assert.equal(result.artifactCount, 1);
  assert.deepEqual(result.unmonitoredSourceIds, []);
  assert.equal(result.observations[0].observedSha256, digest(bytes));
});

test("digest mismatch and retrieval failure are explicit, non-green observations", async () => {
  const expected = Buffer.from("expected");
  const changed = Buffer.from("changed");
  const drift = await verifyOfficialSourceArtifacts({
    sources: [source("IRS-DRIFT-2026", expected)],
    fetchImpl: async () => response(changed),
  });
  assert.equal(drift.status, "drift_detected");
  assert.equal(drift.verifiedArtifactCount, 0);
  assert.equal(drift.observations[0].status, "drift_detected");

  const failure = await verifyOfficialSourceArtifacts({
    sources: [source("IRS-FAILURE-2026", expected)],
    fetchImpl: async () => {
      throw new Error("network unavailable");
    },
  });
  assert.equal(failure.status, "verification_error");
  assert.equal(failure.observations[0].status, "verification_error");
  assert.equal(failure.observations[0].error, "network unavailable");
});

test("official sources without immutable bytes remain incomplete and are never fetched", async () => {
  let fetchCalls = 0;
  const result = await verifyOfficialSourceArtifacts({
    sources: [
      {
        id: "SSA-CBB-2026",
        url: "https://www.ssa.gov/OACT/cola/cbb.html",
      },
    ],
    fetchImpl: async () => {
      fetchCalls += 1;
      throw new Error("must not fetch an unpinned artifact");
    },
  });

  assert.equal(result.status, "incomplete_source_coverage");
  assert.equal(result.artifactCount, 0);
  assert.deepEqual(result.unmonitoredSourceIds, ["SSA-CBB-2026"]);
  assert.equal(fetchCalls, 0);
});

test("manifest validation rejects non-official hosts, bad digests, duplicates, and emptiness", async () => {
  const bytes = Buffer.from("manifest");
  await assert.rejects(
    verifyOfficialSourceArtifacts({
      sources: [
        {
          id: "BAD-HOST-2026",
          url: "https://irs.gov.attacker.example/p15.pdf",
        },
      ],
      fetchImpl: async () => response(bytes),
    }),
    /official IRS or SSA HTTPS host/
  );
  await assert.rejects(
    verifyOfficialSourceArtifacts({
      sources: [source("IRS-BAD-DIGEST", bytes, { sha256: "not-a-digest" })],
      fetchImpl: async () => response(bytes),
    }),
    /invalid SHA-256 digest/
  );
  await assert.rejects(
    verifyOfficialSourceArtifacts({
      sources: [source("IRS-DUPLICATE", bytes), source("IRS-DUPLICATE", bytes)],
      fetchImpl: async () => response(bytes),
    }),
    /duplicate id IRS-DUPLICATE/
  );
  await assert.rejects(
    verifyOfficialSourceArtifacts({ sources: [], fetchImpl: async () => response(bytes) }),
    /at least one official source/
  );
});

test("redirects cannot escape official hosts", async () => {
  const bytes = Buffer.from("redirected");
  const result = await verifyOfficialSourceArtifacts({
    sources: [source("IRS-REDIRECT", bytes)],
    fetchImpl: async () =>
      response("", {
        ok: false,
        status: 302,
        headers: { location: "https://attacker.example/source.pdf" },
      }),
  });

  assert.equal(result.status, "verification_error");
  assert.match(result.observations[0].error, /official IRS or SSA HTTPS host/);
});

test("declared and observed artifact sizes are bounded", async () => {
  const bytes = Buffer.from("too large");
  const declared = await verifyOfficialSourceArtifacts({
    sources: [source("IRS-LENGTH", bytes)],
    maxArtifactBytes: 4,
    fetchImpl: async () => response(bytes),
  });
  assert.equal(declared.status, "verification_error");
  assert.match(declared.observations[0].error, /byte limit/);

  const observed = await verifyOfficialSourceArtifacts({
    sources: [source("IRS-OBSERVED", bytes)],
    maxArtifactBytes: 4,
    fetchImpl: async () =>
      response(bytes, { headers: { "content-length": "1" } }),
  });
  assert.equal(observed.status, "verification_error");
  assert.match(observed.observations[0].error, /byte limit/);
});

test("audit report uses an injected deterministic clock and preserves incomplete status", async () => {
  const originalError = console.error;
  const messages = [];
  console.error = (...parts) => messages.push(parts.join(" "));
  try {
    const report = await runFullAudit({
      sources: [
        {
          id: "SSA-CBB-2026",
          url: "https://www.ssa.gov/OACT/cola/cbb.html",
        },
      ],
      fetchImpl: async () => {
        throw new Error("must not fetch an unpinned artifact");
      },
      now: () => new Date("2026-08-14T12:34:56.000Z"),
    });
    assert.equal(report.observedAt, "2026-08-14T12:34:56.000Z");
    assert.equal(report.status, "incomplete_source_coverage");
    assert.match(messages[0], /incomplete_source_coverage/);
  } finally {
    console.error = originalError;
  }
});
