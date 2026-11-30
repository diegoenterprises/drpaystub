import React, { useState, useEffect } from "react";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { axios } from "../../../HelperFunctions/axios";

const { REACT_APP_MODE, REACT_APP_STRIPE_LIVE_KEY, REACT_APP_STRIPE_TEST_KEY } = process.env;

const stripeKey =
  REACT_APP_MODE === "live" ? REACT_APP_STRIPE_LIVE_KEY : REACT_APP_STRIPE_TEST_KEY;
const stripePromise = loadStripe(stripeKey);

const stripeAppearance = () => ({
  theme: "night",
  variables: {
    colorPrimary: "#6366f1",
    colorBackground: "var(--color-bg-card, #1a1d23)",
    colorText: "var(--color-text-primary, #f1f5f9)",
    borderRadius: "12px",
    fontFamily: "inherit",
  },
});

// ─── Inner Payment Form ──────────────────────────────────────────────────────
const W2PaymentForm = ({ secret, onSuccess }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setProcessing(true);
    setError(null);

    const result = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
      confirmParams: {
        return_url: window.location.href,
      },
    });

    if (result.error) {
      setError(result.error.message);
      setProcessing(false);
    } else if (result.paymentIntent?.status === "succeeded") {
      onSuccess(result.paymentIntent);
    } else {
      setProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <PaymentElement />
      {error && (
        <p style={{ color: "var(--color-error)", fontSize: 13, marginTop: 12 }}>{error}</p>
      )}
      <button
        type="submit"
        className="btn btn-secondary"
        disabled={!stripe || processing}
        style={{ width: "100%", marginTop: 20, opacity: processing ? 0.6 : 1 }}
      >
        {processing ? (
          <>
            <i className="fa fa-spinner fa-spin" style={{ marginRight: 8 }}></i>
            Processing...
          </>
        ) : (
          <>
            <i className="fa fa-lock" style={{ marginRight: 8 }}></i>
            Pay $20.00 &amp; Create W-2
          </>
        )}
      </button>
    </form>
  );
};

// ─── Review Row ──────────────────────────────────────────────────────────────
const ReviewRow = ({ label, value }) => {
  if (!value && value !== 0) return null;
  return (
    <tr>
      <td className="review-label">{label}</td>
      <td>{value}</td>
    </tr>
  );
};

// ─── Main Step4 ──────────────────────────────────────────────────────────────
const Step4ReviewPay = ({ data, formData, goToStep }) => {
  const [clientSecret, setClientSecret] = useState(null);
  const [paymentComplete, setPaymentComplete] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [zipFile, setZipFile] = useState(null);
  const [error, setError] = useState(null);
  const [coupon, setCoupon] = useState("");
  const [couponError, setCouponError] = useState(false);
  const [isFree, setIsFree] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(true);
  const [w2Id, setW2Id] = useState(null);
  const [problems, setProblems] = useState([]);
  const [warnings, setWarnings] = useState([]);

  const getBaseUrl = () => {
    if (process.env.REACT_APP_MODE === "live") return process.env.REACT_APP_FRONTEND_URL_LIVE;
    return process.env.REACT_APP_BACKEND_URL_LOCAL;
  };
  const authHeaders = () => {
    const token = localStorage.getItem("tokens");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  useEffect(() => {
    fetchPreview();
  }, []);

  // The server checks the W-2, stores it, and returns a watermarked preview.
  const fetchPreview = async () => {
    setPreviewLoading(true);
    setProblems([]);
    try {
      const { data: resp } = await axios.post(`${getBaseUrl()}api/w2-wizard/preview`, { ...formData, w2Id }, { headers: authHeaders() });
      if (resp.success && resp.previewFile) {
        setPreviewFile(resp.previewFile);
        setW2Id(resp.w2Id);
        setWarnings(resp.warnings || []);
        fetchPaymentIntent(resp.w2Id);
      }
    } catch (err) {
      const body = err && err.response && err.response.data;
      setProblems((body && body.errors) || [(body && body.message) || "The W-2 preview could not be prepared."]);
      setWarnings((body && body.warnings) || []);
    } finally {
      setPreviewLoading(false);
    }
  };

  const fetchPaymentIntent = async (id) => {
    try {
      const { data: resp } = await axios.get(`${getBaseUrl()}api/w2-wizard/payment-intent?w2Id=${encodeURIComponent(id)}`);
      if (resp.free) {
        setIsFree(true);
        handlePaymentSuccess(id);
      } else {
        setClientSecret(resp.secret);
      }
    } catch (err) {
      console.error("[W2Wizard] Payment intent error:", err);
      setError("Failed to initialize payment. Please try again.");
    }
  };

  // Promo codes are checked by the server, never in the browser.
  const handleCoupon = async () => {
    try {
      const { data: resp } = await axios.post(`${getBaseUrl()}api/w2-wizard/redeem-coupon`, { w2Id, code: coupon.trim() });
      if (resp && resp.free) {
        setIsFree(true);
        handlePaymentSuccess(w2Id);
        return;
      }
    } catch (err) {
      // fall through to the invalid-code message
    }
    setCoupon("");
    setCouponError(true);
    setTimeout(() => setCouponError(false), 3000);
  };

  const handlePaymentSuccess = async (idOrIntent) => {
    const id = typeof idOrIntent === "string" ? idOrIntent : w2Id;
    setPaymentComplete(true);
    setGenerating(true);
    setError(null);
    try {
      const { data: resp } = await axios.post(`${getBaseUrl()}api/w2-wizard/generate`, { w2Id: id }, { headers: authHeaders() });
      if (resp.success) {
        setZipFile(resp.zipFile);
      } else {
        setError(resp.message || "PDF creation failed. Please contact support.");
      }
    } catch (err) {
      const body = err && err.response && err.response.data;
      setError((body && body.message) || "PDF creation failed. Please contact support.");
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = () => {
    window.open(`${getBaseUrl()}${zipFile}`);
  };

  const d = formData;
  const checks = [];
  if (d.statutoryEmployee) checks.push("Statutory employee");
  if (d.retirementPlan) checks.push("Retirement plan");
  if (d.thirdPartySickPay) checks.push("Third-party sick pay");

  return (
    <div className="w2-form-card">
      <div style={{ maxWidth: 720, margin: "0 auto" }}>
        <h3 className="w2-section-title" style={{ marginTop: 0 }}>
          <i className="fa fa-eye"></i> Preview Your W-2
        </h3>
        <p className="w2-box-hint" style={{ marginBottom: 16 }}>
          Review your W-2 preview below. All watermarks will be removed from your final document.
          All copies of the IRS 2026 Form W-2 are prepared after payment. Copy A printed from
          this file is for information only: file Copy A with the SSA electronically (Business
          Services Online) or on the official scannable form.
        </p>

        {problems.length > 0 && (
          <div role="alert" style={{ marginBottom: 20, padding: 16, borderRadius: 12, border: "1.5px solid var(--color-error, #ff5252)" }}>
            <p style={{ fontWeight: 700, margin: "0 0 8px" }}>Fix these entries before the W-2 can be prepared:</p>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14 }}>
              {problems.map((p, i) => <li key={i}>{p}</li>)}
            </ul>
            <button type="button" className="btn btn-outline-primary mt-3" onClick={() => goToStep && goToStep(3)}>
              Back to wages
            </button>
          </div>
        )}
        {warnings.length > 0 && (
          <div style={{ marginBottom: 20, padding: 16, borderRadius: 12, border: "1.5px solid var(--color-warning, #f5a524)" }}>
            <p style={{ fontWeight: 700, margin: "0 0 8px" }}>Check these amounts:</p>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14 }}>
              {warnings.map((w, i) => <li key={i}>{w}</li>)}
            </ul>
          </div>
        )}

        {/* ── Watermarked W-2 Preview ── */}
        <div style={{
          marginBottom: 28,
          border: "1.5px solid var(--color-border, #2a2d35)",
          borderRadius: 16,
          overflow: "hidden",
          background: "var(--color-bg-elevated, #1a1d23)",
        }}>
          {previewLoading ? (
            <div style={{ padding: 48, textAlign: "center" }}>
              <i className="fa fa-spinner fa-spin" style={{ fontSize: 28, color: "var(--color-accent, #6366f1)", marginBottom: 12 }}></i>
              <p style={{ color: "var(--color-text-secondary, #94a3b8)", fontSize: 14, margin: 0 }}>
                Loading W-2 preview...
              </p>
            </div>
          ) : previewFile ? (
            <iframe
              title="W-2 Preview"
              src={`${getBaseUrl()}${previewFile}#zoom=page-fit`}
              style={{
                width: "100%",
                height: 820,
                border: "none",
                display: "block",
              }}
            />
          ) : (
            <div style={{ padding: 32, textAlign: "center", color: "var(--color-text-secondary, #94a3b8)" }}>
              <i className="fa fa-file-pdf-o" style={{ fontSize: 32, marginBottom: 12, display: "block" }}></i>
              <p style={{ margin: 0, fontSize: 14 }}>No preview yet. Fix the entries above, then return to this step.</p>
            </div>
          )}
        </div>

        <h3 className="w2-section-title">
          <i className="fa fa-list-alt"></i> Review Details
        </h3>

        {/* Employer Info */}
        <table className="w2-review-table">
          <thead>
            <tr><th colSpan={2}>Employer Information</th></tr>
          </thead>
          <tbody>
            <ReviewRow label="EIN (Box b)" value={d.employerEIN} />
            <ReviewRow label="Employer Name (Box c)" value={d.employerName} />
            <ReviewRow label="Address" value={[d.employerAddress1, d.employerAddress2].filter(Boolean).join(", ")} />
            <ReviewRow label="City, State, ZIP" value={[d.employerCity, d.employerState, d.employerZip].filter(Boolean).join(", ")} />
            <ReviewRow label="Control Number (Box d)" value={d.controlNumber} />
          </tbody>
        </table>

        {/* Employee Info */}
        <table className="w2-review-table">
          <thead>
            <tr><th colSpan={2}>Employee Information</th></tr>
          </thead>
          <tbody>
            <ReviewRow label="SSN (Box a)" value={d.employeeSSN} />
            <ReviewRow label="Name (Box e)" value={[d.employeeFirstName, d.employeeLastName, d.employeeSuffix].filter(Boolean).join(" ")} />
            <ReviewRow label="Address (Box f)" value={[d.employeeAddress1, d.employeeAddress2].filter(Boolean).join(", ")} />
            <ReviewRow label="City, State, ZIP" value={[d.employeeCity, d.employeeState, d.employeeZip].filter(Boolean).join(", ")} />
          </tbody>
        </table>

        {/* Wages & Tax */}
        <table className="w2-review-table">
          <thead>
            <tr><th colSpan={2}>Wages &amp; Tax</th></tr>
          </thead>
          <tbody>
            <ReviewRow label="Box 1 — Wages, tips, compensation" value={d.box1} />
            <ReviewRow label="Box 2 — Federal tax withheld" value={d.box2} />
            <ReviewRow label="Box 3 — Social security wages" value={d.box3} />
            <ReviewRow label="Box 4 — Social security tax" value={d.box4} />
            <ReviewRow label="Box 5 — Medicare wages" value={d.box5} />
            <ReviewRow label="Box 6 — Medicare tax" value={d.box6} />
            <ReviewRow label="Box 7 — SS tips" value={d.box7} />
            <ReviewRow label="Box 8 — Allocated tips" value={d.box8} />
            <ReviewRow label="Box 9 — Verification" value={d.box9} />
            <ReviewRow label="Box 10 — Dependent care" value={d.box10} />
            <ReviewRow label="Box 11 — Nonqualified plans" value={d.box11} />
            {d.box12aCode && <ReviewRow label={`Box 12a — ${d.box12aCode}`} value={d.box12aAmount} />}
            {d.box12bCode && <ReviewRow label={`Box 12b — ${d.box12bCode}`} value={d.box12bAmount} />}
            {d.box12cCode && <ReviewRow label={`Box 12c — ${d.box12cCode}`} value={d.box12cAmount} />}
            {d.box12dCode && <ReviewRow label={`Box 12d — ${d.box12dCode}`} value={d.box12dAmount} />}
            {checks.length > 0 && <ReviewRow label="Box 13" value={checks.join(", ")} />}
            <ReviewRow label="Box 14a — Other" value={[d.box14Line1, d.box14Line2, d.box14Line3].filter(Boolean).join("; ")} />
            <ReviewRow label="Box 14b — Tipped occupation code(s)" value={[d.box14bCode1, d.box14bCode2].filter(Boolean).join(", ")} />
          </tbody>
        </table>

        {/* State & Local */}
        {d.state1 && (
          <table className="w2-review-table">
            <thead>
              <tr><th colSpan={2}>State &amp; Local</th></tr>
            </thead>
            <tbody>
              <ReviewRow label="State 1 (Box 15)" value={`${d.state1} — ${d.employerStateId1 || ""}`} />
              <ReviewRow label="State wages (Box 16)" value={d.stateWages1} />
              <ReviewRow label="State tax (Box 17)" value={d.stateTax1} />
              <ReviewRow label="Local wages (Box 18)" value={d.localWages1} />
              <ReviewRow label="Local tax (Box 19)" value={d.localTax1} />
              <ReviewRow label="Locality (Box 20)" value={d.localityName1} />
              {d.state2 && (
                <>
                  <ReviewRow label="State 2 (Box 15)" value={`${d.state2} — ${d.employerStateId2 || ""}`} />
                  <ReviewRow label="State wages 2 (Box 16)" value={d.stateWages2} />
                  <ReviewRow label="State tax 2 (Box 17)" value={d.stateTax2} />
                  <ReviewRow label="Local wages 2 (Box 18)" value={d.localWages2} />
                  <ReviewRow label="Local tax 2 (Box 19)" value={d.localTax2} />
                  <ReviewRow label="Locality 2 (Box 20)" value={d.localityName2} />
                </>
              )}
            </tbody>
          </table>
        )}

        {/* ── Payment / Download Section ── */}
        <div style={{ marginTop: 32, textAlign: "center" }}>
          {paymentComplete && zipFile ? (
            <div>
              <div style={{
                width: 64, height: 64, borderRadius: "50%",
                background: "linear-gradient(135deg, #10b981, #059669)",
                display: "flex", alignItems: "center", justifyContent: "center",
                margin: "0 auto 16px",
                boxShadow: "0 4px 16px rgba(16,185,129,0.3)",
              }}>
                <i className="fa fa-check" style={{ fontSize: 28, color: "#fff" }}></i>
              </div>
              <h4 style={{ fontWeight: 700, marginBottom: 8, color: "var(--color-text-primary)" }}>
                W-2 Created Successfully!
              </h4>
              <p style={{ fontSize: 14, color: "var(--color-text-secondary)", marginBottom: 20 }}>
                Your IRS 2026 Form W-2 (Copies 1, B, C, 2, D, and Copy A for information only) is ready for download.
              </p>
              <button className="btn btn-secondary" onClick={handleDownload}>
                <i className="fa fa-download" style={{ marginRight: 8 }}></i>
                Download W-2 (ZIP)
              </button>

              {/* ─── E-File CTA ─── */}
              <div style={{
                marginTop: 28, padding: "20px 24px", borderRadius: 16,
                background: "linear-gradient(135deg, rgba(245,158,11,0.08), rgba(217,119,6,0.12))",
                border: "1px solid rgba(245,158,11,0.25)",
                textAlign: "left",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <i className="fa fa-bolt" style={{ color: "#f59e0b", fontSize: 18 }}></i>
                  <strong style={{ fontSize: 15, color: "var(--color-text-primary)" }}>
                    Ready to E-File with the SSA?
                  </strong>
                </div>
                <p style={{ fontSize: 13, color: "var(--color-text-secondary)", margin: "0 0 14px", lineHeight: 1.6 }}>
                  You can electronically file this W-2 directly with the Social Security Administration — <strong>completely free</strong>.
                  Go to your <strong>Dashboard → My W-2s</strong> to download the SSA-ready e-file and submit it through the SSA's Business Services Online portal.
                </p>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <a
                    href="/dashboard/w2s"
                    style={{
                      display: "inline-flex", alignItems: "center", gap: 6,
                      padding: "10px 20px", borderRadius: 12, fontSize: 13, fontWeight: 600,
                      background: "linear-gradient(135deg, #f59e0b, #d97706)",
                      color: "#fff", textDecoration: "none",
                      transition: "transform 0.15s ease",
                    }}
                  >
                    <i className="fa fa-bolt"></i> Go to My W-2s
                  </a>
                  <a
                    href="https://www.ssa.gov/bso/bsowelcome.htm"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "inline-flex", alignItems: "center", gap: 6,
                      padding: "10px 20px", borderRadius: 12, fontSize: 13, fontWeight: 600,
                      background: "transparent",
                      border: "1px solid rgba(245,158,11,0.4)",
                      color: "#f59e0b", textDecoration: "none",
                      transition: "transform 0.15s ease",
                    }}
                  >
                    <i className="fa fa-external-link"></i> Open SSA BSO Portal
                  </a>
                </div>
              </div>
            </div>
          ) : paymentComplete && generating ? (
            <div>
              <div className="gen-loading">
                <div className="gen-doc">
                  <div className="gen-doc-header"></div>
                  <div className="gen-doc-line gen-doc-line--1"></div>
                  <div className="gen-doc-line gen-doc-line--2"></div>
                  <div className="gen-doc-line gen-doc-line--3"></div>
                  <div className="gen-doc-line gen-doc-line--4"></div>
                  <div className="gen-doc-line gen-doc-line--5"></div>
                  <div className="gen-doc-scan"></div>
                </div>
                <p className="gen-title">Preparing your W-2...</p>
                <div className="gen-progress">
                  <div className="gen-progress-bar"></div>
                </div>
                <p className="gen-subtitle">Filling every copy of the IRS 2026 Form W-2</p>
              </div>
            </div>
          ) : error ? (
            <div>
              <p style={{ color: "var(--color-error)", fontWeight: 600 }}>{error}</p>
              <button className="btn btn-secondary" onClick={() => (w2Id ? fetchPaymentIntent(w2Id) : fetchPreview())} style={{ marginTop: 12 }}>
                Try Again
              </button>
            </div>
          ) : clientSecret ? (
            <div>
              <div style={{
                background: "var(--color-bg-elevated)",
                border: "1.5px solid var(--color-border)",
                borderRadius: 20,
                padding: "28px 24px",
                maxWidth: 440,
                margin: "0 auto",
                textAlign: "left",
              }}>
                <div style={{ textAlign: "center", marginBottom: 20 }}>
                  <div style={{
                    display: "inline-flex", alignItems: "center", gap: 8,
                    padding: "8px 20px", borderRadius: 980,
                    background: "var(--gradient-brand-subtle)",
                    border: "1px solid var(--color-border)",
                    fontSize: 15, fontWeight: 700, color: "var(--color-text-primary)",
                  }}>
                    <i className="fa fa-file-text-o" style={{ color: "var(--color-accent)" }}></i>
                    W-2 Preparation — $20.00
                  </div>
                </div>
                {/* ─── Promo Code ─── */}
                <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
                  <input
                    value={coupon}
                    onChange={(e) => { setCoupon(e.target.value); setCouponError(false); }}
                    type="text"
                    placeholder="Promo code"
                    onKeyDown={(e) => e.key === "Enter" && handleCoupon()}
                    style={{
                      flex: 1, padding: "10px 14px", borderRadius: 12, fontSize: 14,
                      border: couponError ? "1.5px solid var(--color-error, #ff5252)" : "1px solid var(--color-border, rgba(255,255,255,0.12))",
                      background: "var(--color-bg-input, #1a1d23)",
                      color: "var(--color-text-primary, #f1f5f9)",
                      outline: "none",
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleCoupon}
                    disabled={!coupon.trim()}
                    style={{
                      padding: "10px 20px", borderRadius: 12, fontSize: 14, fontWeight: 600,
                      border: "none", cursor: coupon.trim() ? "pointer" : "not-allowed",
                      background: coupon.trim() ? "linear-gradient(135deg, #7c5cfc, #6366f1)" : "var(--color-bg-tertiary, #374151)",
                      color: "#fff", opacity: coupon.trim() ? 1 : 0.5,
                      transition: "all 0.15s ease",
                    }}
                  >
                    Apply
                  </button>
                </div>
                {couponError && (
                  <p style={{ color: "var(--color-error, #ff5252)", fontSize: 13, marginTop: -8, marginBottom: 12 }}>Invalid promo code</p>
                )}
                <Elements
                  stripe={stripePromise}
                  options={{
                    clientSecret,
                    appearance: stripeAppearance(),
                  }}
                >
                  <W2PaymentForm
                    secret={clientSecret}
                    onSuccess={handlePaymentSuccess}
                  />
                </Elements>
                <p style={{
                  textAlign: "center", marginTop: 16, marginBottom: 0,
                  fontSize: 12, color: "var(--color-text-tertiary)",
                }}>
                  <i className="fa fa-lock" style={{ marginRight: 4 }}></i>
                  Secured by Stripe &middot; All W-2 copies included
                </p>
              </div>
            </div>
          ) : (
            <div>
              <i className="fa fa-spinner fa-spin" style={{ fontSize: 24, color: "var(--color-accent)" }}></i>
              <p style={{ marginTop: 12, color: "var(--color-text-secondary)" }}>Loading payment form...</p>
            </div>
          )}
        </div>

        {/* Back button (only if not yet paid) */}
        {!paymentComplete && (
          <div className="w2-nav-buttons">
            <button className="btn-outline-back" onClick={() => goToStep(3)}>
              <i className="fa fa-chevron-left" style={{ marginRight: 6, fontSize: 12 }}></i>
              Back
            </button>
            <div></div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Step4ReviewPay;
