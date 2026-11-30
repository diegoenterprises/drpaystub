// Local end-to-end harness: the real routes, engine and renderer with an
// in-memory database and a fake payment processor. Never used in production.
//
//   1. Build the client against this harness:
//        cd client && BUILD_PATH=/tmp/client-build-e2e REACT_APP_MODE=developement \
//          REACT_APP_BACKEND_URL_LOCAL=http://127.0.0.1:5055/ \
//          REACT_APP_FRONTEND_URL_LOCAL=http://127.0.0.1:5055/ \
//          REACT_APP_STRIPE_MODE=dev REACT_APP_STRIPE_TEST_KEY=pk_test_local_only \
//          GENERATE_SOURCEMAP=false npm run build
//   2. node scripts/e2e/harness-server.js          (CLIENT_BUILD=<folder> to override)
//   3. node scripts/e2e/api-flow.mjs               (API-level checks)
//      node scripts/e2e/wizard-flow.js             (drives the wizard in a headless browser;
//                                                   needs the "playwright" package)
const path = require("path");
const Module = require("module");
const REPO = path.resolve(__dirname, "..", "..");
process.chdir(REPO);
process.env.JWT_SECRET = "local-e2e-secret";
process.env.STRIPE_MODE = "dev";
process.env.STRIPE_TEST_KEY = "sk_test_local_only";
process.env.PAYSTUB_COUPON_CODE = process.env.PAYSTUB_COUPON_CODE || "LOCAL-E2E-CODE";
process.env.W2_FILE_DIR = process.env.W2_FILE_DIR || path.join(require("os").tmpdir(), "w2-e2e-files");

const mongoose = require(path.join(REPO, "node_modules/mongoose"));
const store = new Map();
function setPath(obj, dotted, value) {
  const keys = dotted.split(".");
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) { cur[keys[i]] = cur[keys[i]] || {}; cur = cur[keys[i]]; }
  cur[keys[keys.length - 1]] = value;
}
const Paystub = {
  async create({ params }) { const doc = { _id: new mongoose.Types.ObjectId(), params, createdAt: new Date(), template: undefined }; store.set(String(doc._id), doc); return doc; },
  async findById(id) { return store.get(String(id)) || null; },
  async findByIdAndUpdate(idOrFilter, update) { const id = typeof idOrFilter === "object" && idOrFilter._id ? idOrFilter._id : idOrFilter; const doc = store.get(String(id)); if (!doc) return null; for (const [k, v] of Object.entries(update)) setPath(doc, k, v); return doc; },
  find() { return { lean: async () => [...store.values()] }; },
};
// In-memory W-2 records with the few Mongoose methods the W-2 route uses.
const w2Store = new Map();
function w2Doc(fields) {
  const doc = { _id: new mongoose.Types.ObjectId(), createdAt: new Date(), ...fields };
  Object.defineProperty(doc, "save", { value: async () => { w2Store.set(String(doc._id), doc); return doc; } });
  return doc;
}
const matches = (doc, query) => Object.entries(query).every(([k, v]) => {
  if (k === "$or") return v.some((q) => matches(doc, q));
  if (v && typeof v === "object" && Array.isArray(v.$in)) return v.$in.map(String).includes(String(doc[k]));
  return String(doc[k]) === String(v);
});
const W2Record = {
  async create(fields) { const doc = w2Doc(fields); w2Store.set(String(doc._id), doc); return doc; },
  async findById(id) { return w2Store.get(String(id)) || null; },
  findOne(query) { const doc = [...w2Store.values()].find((d) => matches(d, query)) || null; return { lean: async () => doc, then: (r) => r(doc) }; },
  find(query) { const docs = [...w2Store.values()].filter((d) => matches(d, query)); const chain = { select: () => chain, sort: () => chain, lean: async () => docs }; return chain; },
};
const verifyStore = new Map();
const StubVerification = {
  async create(fields) { if (verifyStore.has(fields.code)) { const e = new Error("duplicate"); e.code = 11000; throw e; } const doc = { _id: new mongoose.Types.ObjectId(), createdAt: new Date(), status: "valid", lookups: 0, ...fields }; verifyStore.set(fields.code, doc); return doc; },
  findOneAndUpdate(query, update) { const doc = verifyStore.get(query.code) || null; if (doc) { if (update.$inc) doc.lookups += 1; Object.assign(doc, update.$set || {}); } return { lean: async () => doc, then: (r) => r(doc) }; },
};
const User = {
  findById() { const p = Promise.resolve(null); p.select = () => p; p.lean = () => p; return p; },
  findByIdAndUpdate: async () => null,
};

const intents = new Map();
const calls = { created: [], retrieved: [] };
function fakeStripe() {
  return {
    paymentIntents: {
      async create(p) { const id = "pi_local_" + (intents.size + 1); const it = { id, client_secret: id + "_secret_local", amount: p.amount, amount_received: 0, status: "requires_payment_method", metadata: p.metadata || {} }; intents.set(id, it); calls.created.push(p); return it; },
      async retrieve(id) { calls.retrieved.push(id); return intents.get(id); },
    },
    customers: { async create() { return { id: "cus_local_1" }; } },
  };
}

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === "stripe") return () => fakeStripe();
  const resolved = (() => { try { return Module._resolveFilename(request, parent, isMain); } catch (e) { return null; } })();
  if (resolved === path.join(REPO, "models/Paystub.js")) return Paystub;
  if (resolved === path.join(REPO, "models/user.js")) return { User };
  if (resolved === path.join(REPO, "models/W2Record.js")) return W2Record;
  if (resolved === path.join(REPO, "models/StubVerification.js")) return StubVerification;
  return originalLoad.apply(this, arguments);
};

const express = require(path.join(REPO, "node_modules/express"));
const { blockUncertifiedGeneratedArtifact } = require(path.join(REPO, "middlewares/taxCertificationContainment"));
const app = express();
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: false }));
app.use(blockUncertifiedGeneratedArtifact);
app.use(express.static(path.join(REPO, "public")));
app.use(express.static(path.join(REPO, "assets")));
app.use("/api/paystub", require(path.join(REPO, "routes/paystub")));
app.use("/api/w2-wizard", require(path.join(REPO, "routes/w2-wizard")));
app.use("/api/verify", require(path.join(REPO, "routes/verify")));
app.use("/api/stripe/webhook", require(path.join(REPO, "routes/stripe-webhook")));
app.get("/__test/w2-state/:id", (req, res) => { const d = w2Store.get(req.params.id); res.json(d ? { paymentStatus: d.paymentStatus, paidVia: d.paidVia, zipFile: d.zipFile || null } : null); });
app.post("/__test/w2-mark-paid/:id", (req, res) => { const doc = w2Store.get(req.params.id); const it = doc && intents.get(doc.paymentIntentId); if (!it) return res.status(404).json({ ok: false }); it.status = "succeeded"; it.amount_received = Number(req.query.amount || it.amount); res.json({ ok: true }); });
// test-only hooks
app.post("/__test/mark-paid/:id", (req, res) => { const doc = store.get(req.params.id); const it = doc && intents.get(doc.params.paymentIntentId); if (!it) return res.status(404).json({ ok: false }); it.status = "succeeded"; it.amount_received = Number(req.query.amount || it.amount); res.json({ ok: true, intent: it }); });
app.get("/__test/state", (req, res) => res.json({ paystubs: [...store.values()].map((d) => ({ id: String(d._id), paymentStatus: d.params.paymentStatus, paidVia: d.params.paidVia, paymentIntentId: d.params.paymentIntentId, freeAccess: d.params.freeAccess, worker_type: d.params.worker_type, employee_county: d.params.employee_county, noOfDependants: d.params.noOfDependants, w4_extra_withholding: d.params.w4_extra_withholding, w4_multiple_jobs: d.params.w4_multiple_jobs, pay_frequency: d.params.pay_frequency, pay_dates: d.params.pay_dates, actual_pay_dates: d.params.actual_pay_dates, annual_salary: d.params.annual_salary, keys: Object.keys(d.params) })), intents: [...intents.values()], created: calls.created }));
// Signed-in demo user for dashboard screenshots (token from /__test/login).
const demoUser = { _id: "6b0c0000000000000000beef", firstName: "April", lastName: "Justice", email: "owner@example.com", role: "user", createdAt: "2025-03-02T00:00:00.000Z", phoneNumber: "", image: "" };
const jwtLib = require(path.join(REPO, "node_modules/jsonwebtoken"));
app.get("/__test/login", (req, res) => res.json({ token: jwtLib.sign({ payload: { user: demoUser._id } }, process.env.JWT_SECRET) }));
app.get("/api/auth/get-user", (req, res) => res.json(demoUser));
app.get("/api/auth/get-paystubs", (req, res) => res.json([...store.values()].filter((d) => d.params.paymentStatus === "success").reverse()));
app.all("/api/*", (req, res) => res.status(404).json({ message: "not available in the local harness" }));
const BUILD = process.env.CLIENT_BUILD || "/tmp/client-build-e2e";
app.use(express.static(BUILD));
app.get("*", (req, res) => res.sendFile(path.join(BUILD, "index.html")));
const port = Number(process.env.PORT || 5055);
app.listen(port, "127.0.0.1", () => console.log("e2e harness on http://127.0.0.1:" + port));
