const mongoose = require("mongoose");

// One record per final pay-statement PDF. Only what the public verification
// page shows is kept here, plus the file's fingerprint; never the SSN, the
// addresses or the PDF password.
const StubVerificationSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    paystubId: { type: mongoose.Schema.Types.ObjectId, ref: "paystub", index: true },
    stubIndex: Number,
    template: Number,
    format: { type: String, enum: ["standard", "mailer"], default: "standard" },
    documentSha256: { type: String, required: true },
    status: { type: String, enum: ["valid", "revoked"], default: "valid" },
    revokedAt: Date,
    revokedReason: String,
    summary: {
      employerName: String,
      employeeName: String, // first initial and last name
      workState: String,
      periodStart: String,
      periodEnd: String,
      payDate: String,
      grossPay: String,
      netPay: String,
      ytdGross: String,
      ytdNet: String,
      workerType: String,
      taxRulesYear: Number,
    },
    lookups: { type: Number, default: 0 },
    lastLookupAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model("stubverification", StubVerificationSchema);
