import React from "react";
import { money } from "./Panel";

// Drawn subjects for each step. They update as the form is filled in and use
// the same proportions as the real documents (letter page, 8.5 x 11).

const Blank = ({ w = 90 }) => <span className="sx-placeholder" style={{ display: "inline-block", width: w, height: 9, borderRadius: 3, background: "currentColor", opacity: 0.35, verticalAlign: "middle" }} />;

/** Step 1: the top of the stub, as the company will appear on it. */
export const StubHeaderDrawing = ({ company, state, address, city, zip, ein, phone, website, logoSrc }) => (
  <div className="sx-paper" style={{ padding: 18 }}>
    <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
      <div style={{ width: 46, height: 40, borderRadius: 8, flex: "none", border: logoSrc ? "none" : "1.5px dashed #c7cfdb", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", background: "#fff" }}>
        {logoSrc ? <img src={logoSrc} alt="" style={{ maxWidth: "100%", maxHeight: "100%" }} /> : <span style={{ fontSize: 9, color: "#9aa5b5" }}>LOGO</span>}
      </div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontWeight: 800, fontStyle: "italic", fontSize: 17, lineHeight: 1.15, wordBreak: "break-word" }}>
          {company || <Blank w={150} />}
        </div>
        <div style={{ fontStyle: "italic", fontSize: 11, marginTop: 3, color: "#374151" }}>{state || <Blank w={70} />}</div>
      </div>
    </div>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 12 }}>
      <div style={{ fontWeight: 800, fontSize: 13 }}>Earnings Statement</div>
      <div style={{ fontSize: 10, color: "#6b7280" }}>Period · Pay date</div>
    </div>
    <div style={{ borderTop: "1px solid #e5e7eb", marginTop: 14, paddingTop: 10, display: "grid", gridTemplateColumns: "auto 1fr", rowGap: 5, columnGap: 12, fontSize: 11.5 }}>
      <span style={{ color: "#6b7280" }}>Address</span>
      <span>{[address, [city, zip].filter(Boolean).join(" ")].filter(Boolean).join(", ") || <Blank w={160} />}</span>
      <span style={{ color: "#6b7280" }}>EIN</span>
      <span style={{ fontVariantNumeric: "tabular-nums" }}>{ein || <Blank w={80} />}</span>
      {phone ? (<><span style={{ color: "#6b7280" }}>Phone</span><span>{phone}</span></>) : null}
      {website ? (<><span style={{ color: "#6b7280" }}>Website</span><span>{website}</span></>) : null}
    </div>
    <div style={{ display: "flex", gap: 6, marginTop: 14 }}>
      {[0, 1, 2].map((i) => <div key={i} style={{ height: 8, borderRadius: 3, background: "#dfe4f2", flex: i === 0 ? 3 : 1 }} />)}
    </div>
  </div>
);

const FILING_LABEL = {
  "Single Taxpayers": "Single or Married filing separately",
  "Married Jointly & Surviving Spouses": "Married filing jointly",
  "Married Filing Separately": "Single or Married filing separately",
  "Head of Household": "Head of household",
};

const Box = ({ on }) => (
  <span style={{ display: "inline-flex", width: 13, height: 13, border: "1.4px solid #111827", borderRadius: 2, alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 900, marginRight: 6, flex: "none" }}>{on ? "✓" : ""}</span>
);

/** Step 2: the employee's Form W-4 as entered (or a contractor's 1099 note). */
export const W4Drawing = ({ name, ssn, filing, twoJobs, children, other, extra, worker, state, county }) => {
  if (worker === "Contractor") {
    return (
      <div className="sx-paper" style={{ padding: 18 }}>
        <div style={{ fontWeight: 900, fontSize: 15 }}>Independent contractor</div>
        <div style={{ fontSize: 12, color: "#374151", marginTop: 6 }}>Form 1099-NEC at year end. No tax is withheld from payments.</div>
        <div style={{ marginTop: 14, fontSize: 13 }}><b>{name || <Blank w={140} />}</b></div>
        <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>TIN {ssn || "XXX-XX-____"}</div>
      </div>
    );
  }
  const childCount = children === "9+" ? 9 : Number(children || 0);
  const otherCount = Number(other || 0);
  const credits = childCount * 2200 + otherCount * 500;
  return (
    <div className="sx-paper" style={{ padding: 0 }}>
      <div style={{ display: "flex", alignItems: "stretch", borderBottom: "2px solid #111827" }}>
        <div style={{ padding: "10px 12px", borderRight: "2px solid #111827" }}>
          <div style={{ fontSize: 9 }}>Form</div>
          <div style={{ fontSize: 24, fontWeight: 900, lineHeight: 1 }}>W-4</div>
        </div>
        <div style={{ padding: "10px 12px", flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 800 }}>Employee's Withholding Certificate</div>
          <div style={{ fontSize: 9.5, color: "#4b5563", marginTop: 2 }}>As entered for these pay stubs</div>
        </div>
      </div>
      <div style={{ padding: "10px 14px", fontSize: 11.5, display: "grid", gap: 9 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
          <span><span style={{ fontWeight: 800 }}>Step 1</span> &nbsp;{name || <Blank w={110} />}</span>
          <span style={{ fontVariantNumeric: "tabular-nums" }}>{ssn || "XXX-XX-____"}</span>
        </div>
        <div style={{ display: "grid", gap: 4, paddingLeft: 44 }}>
          {["Single or Married filing separately", "Married filing jointly", "Head of household"].map((label) => (
            <span key={label} style={{ display: "flex", alignItems: "center" }}><Box on={(FILING_LABEL[filing] || "Single or Married filing separately") === label} />{label}</span>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center" }}><span style={{ fontWeight: 800, width: 44 }}>Step 2</span><Box on={twoJobs} />Multiple jobs or spouse works</div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span><span style={{ fontWeight: 800, display: "inline-block", width: 44 }}>Step 3</span>{childCount} child{childCount === 1 ? "" : "ren"} · {otherCount} other</span>
          <b style={{ fontVariantNumeric: "tabular-nums" }}>{money(credits)}</b>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span><span style={{ fontWeight: 800, display: "inline-block", width: 44 }}>4(c)</span>Extra withholding</span>
          <b style={{ fontVariantNumeric: "tabular-nums" }}>{money(extra || 0)}</b>
        </div>
      </div>
      <div style={{ borderTop: "1px solid #e5e7eb", padding: "9px 14px", fontSize: 11.5, display: "flex", justifyContent: "space-between" }}>
        <span>State</span>
        <b>{[state ? state.charAt(0) + state.slice(1).toLowerCase() : null, county].filter(Boolean).join(" · ") || <Blank w={80} />}</b>
      </div>
    </div>
  );
};

/** Step 3: the pay periods as a calendar strip, with the rule year of each pay date. */
export const PayCalendarDrawing = ({ periods = [], perPeriod, frequency }) => (
  <div className="sx-paper" style={{ padding: 16 }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
      <div style={{ fontSize: 12, color: "#6b7280", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>{frequency || "Pay frequency"}</div>
      <div style={{ fontSize: 12, color: "#6b7280" }}>{periods.length} stub{periods.length === 1 ? "" : "s"}</div>
    </div>
    <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: "-0.02em", marginTop: 4, fontVariantNumeric: "tabular-nums" }}>
      {perPeriod ? money(perPeriod) : "$0.00"}
      <span style={{ fontSize: 13, fontWeight: 600, color: "#6b7280", marginLeft: 6 }}>gross per period</span>
    </div>
    <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
      {periods.slice(0, 8).map((p, i) => (
        <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr auto", alignItems: "center", gap: 8, padding: "8px 10px", borderRadius: 10, border: "1px solid #e5e7eb" }}>
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 700 }}>{p.start} – {p.end}</div>
            <div style={{ fontSize: 11.5, color: "#6b7280" }}>Paid {p.payDate}</div>
          </div>
          <span style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: "0.06em", padding: "3px 7px", borderRadius: 6, border: `1.4px solid ${p.year >= 2027 ? "#be01ff" : "#1473ff"}`, color: p.year >= 2027 ? "#9a00cf" : "#1473ff" }}>
            {p.year} RULES
          </span>
        </div>
      ))}
      {periods.length > 8 && <div style={{ fontSize: 12, color: "#6b7280" }}>+ {periods.length - 8} more</div>}
    </div>
  </div>
);

/** Step 4: a letter sheet in either layout, to choose between them. */
export const SheetDrawing = ({ format = "standard", guides = true, width = 120 }) => {
  const h = (width * 11) / 8.5;
  const s = width / 8.5; // px per inch
  const strip = 0.5 * s;
  const mailer = format === "mailer";
  const block = (x, y, w, hh, fill = "#dfe4f2") => <rect x={x} y={y} width={w} height={hh} rx={1.5} fill={fill} />;
  const contentX = mailer ? strip + 0.17 * s : 0.42 * s;
  const contentW = mailer ? width - 2 * strip - 0.34 * s : width - 0.84 * s;
  return (
    <svg width={width} height={h} viewBox={`0 0 ${width} ${h}`} role="img" aria-label={mailer ? "Print-ready mailer sheet" : "Standard sheet"} style={{ display: "block" }}>
      <rect x={0.5} y={0.5} width={width - 1} height={h - 1} rx={3} fill="#fff" stroke="#cbd5e1" />
      {/* statement */}
      {block(contentX, mailer ? 0.62 * s : 0.3 * s, contentW * 0.45, 0.22 * s, "#94a3b8")}
      {block(contentX, (mailer ? 0.95 : 0.65) * s, contentW * 0.62, 0.12 * s)}
      {block(contentX, (mailer ? 1.6 : 1.3) * s, contentW * 0.6, (mailer ? 3.6 : 4.4) * s)}
      {block(contentX + contentW * 0.66, (mailer ? 1.6 : 1.3) * s, contentW * 0.34, 2 * s)}
      {/* check */}
      {block(contentX, (mailer ? 7.95 : 7.85) * s, contentW, 0.2 * s, "#c4b5fd")}
      {block(contentX, (mailer ? 8.4 : 8.3) * s, contentW * 0.5, 0.15 * s)}
      {block(contentX, (mailer ? 9.0 : 9.0) * s, contentW * 0.7, 0.3 * s)}
      {block(contentX + contentW * 0.78, (mailer ? 8.4 : 8.3) * s, contentW * 0.22, contentW * 0.22, "#0f172a")}
      {!mailer && <line x1={0.42 * s} x2={width - 0.42 * s} y1={7.7 * s} y2={7.7 * s} stroke="#64748b" strokeDasharray="4 3" />}
      {mailer && guides && (
        <g stroke="#64748b" strokeDasharray="3 2" strokeWidth={1}>
          <line x1={strip} x2={strip} y1={0} y2={h} />
          <line x1={width - strip} x2={width - strip} y1={0} y2={h} />
          <line x1={0} x2={width} y1={strip} y2={strip} />
          <line x1={0} x2={width} y1={(6 + 5 / 6) * s} y2={(6 + 5 / 6) * s} />
          <line x1={0} x2={width} y1={(7 + 1 / 3) * s} y2={(7 + 1 / 3) * s} />
          <line x1={0} x2={width} y1={(7 + 5 / 6) * s} y2={(7 + 5 / 6) * s} />
        </g>
      )}
      {mailer && (
        <g stroke="#be01ff" strokeWidth={1.2}>
          <line x1={0} x2={strip * 0.7} y1={(3 + 2 / 3) * s} y2={(3 + 2 / 3) * s} />
          <line x1={width - strip * 0.7} x2={width} y1={(3 + 2 / 3) * s} y2={(3 + 2 / 3) * s} />
        </g>
      )}
    </svg>
  );
};

/** Step 1: the bottom of the stub, where the bank and signer print. */
export const CheckDrawing = ({ company, bank, manager, account }) => (
  <div className="sx-paper" style={{ padding: 14, marginTop: 14, borderTop: "3px dashed #cbd5e1" }}>
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11 }}>
      <b>{company || <Blank w={110} />}</b>
      <span style={{ color: "#f4836c", fontWeight: 800, fontSize: 15 }}>0001</span>
    </div>
    <div style={{ fontSize: 10.5, color: "#6b7280", marginTop: 8 }}>Pay to the order of</div>
    <div style={{ height: 8, borderRadius: 3, background: "#dfe4f2", marginTop: 4, width: "70%" }} />
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: 14, gap: 12 }}>
      <div style={{ fontSize: 10.5 }}>
        <div style={{ fontWeight: 700 }}>{bank || <Blank w={90} />}</div>
        <div style={{ color: "#6b7280", fontVariantNumeric: "tabular-nums" }}>{account ? `Acct ••••${String(account).slice(-4)}` : "Account"}</div>
      </div>
      <div style={{ textAlign: "right", fontSize: 10 }}>
        <div style={{ borderTop: "1px solid #111827", width: 130, paddingTop: 3 }}>AUTHORIZED SIGNATURE</div>
        <div style={{ color: "#6b7280" }}>{manager || "Manager"}</div>
      </div>
    </div>
  </div>
);
