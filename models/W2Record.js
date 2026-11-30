const mongoose = require("mongoose");

const W2RecordSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    employerName: String,
    employerEIN: String,
    employeeFirstName: String,
    employeeLastName: String,
    employeeSSN: String,
    taxYear: String,
    box1: String,
    box2: String,
    state1: String,
    pdfFile: { type: String, index: true },
    zipFile: { type: String, index: true },
    filename: String,
    paymentStatus: { type: String, enum: ["draft", "success", "pending"], default: "draft" },
    paymentIntentId: String,
    paidVia: String,
    freeAccess: { type: mongoose.Schema.Types.Mixed, default: null },
    // Set when a subscription plan covered this W-2 (counted once).
    subscriptionUse: { type: mongoose.Schema.Types.Mixed, default: null },
    // Dispute evidence: terms acceptance, checkout and downloads (IP, browser, time).
    evidence: { type: mongoose.Schema.Types.Mixed, default: null },
    // Random file names in storage/w2 (never in the public folder).
    previewFile: { type: String, index: true },
    // Full form data for EFW2 e-file generation
    formData: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("w2record", W2RecordSchema);
