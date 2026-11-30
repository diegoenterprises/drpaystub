import React, { useEffect, useState, useCallback } from "react";
import { useParams, useHistory } from "react-router-dom";
import { axios } from "../../../HelperFunctions/axios";
import SEO from "../../SEO";
import { Panel, Status, money } from "../../surface/Panel";
import { IconShield, IconQr, IconFile, IconCheck, IconAlert, IconDocument } from "../../surface/Icons";
import "./Verify.scss";

const display = (code) => String(code || "").toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/(.{4})(?=.)/g, "$1-");

async function sha256Hex(file) {
  const buffer = await file.arrayBuffer();
  const digest = await window.crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const Verify = () => {
  const { code: codeParam } = useParams();
  const history = useHistory();
  const [input, setInput] = useState(display(codeParam || ""));
  const [state, setState] = useState({ status: codeParam ? "loading" : "idle" });
  const [fileCheck, setFileCheck] = useState(null);
  const [dragging, setDragging] = useState(false);

  const lookup = useCallback(async (code) => {
    setState({ status: "loading" });
    setFileCheck(null);
    try {
      const { data } = await axios.get(`/api/verify/${encodeURIComponent(code)}`);
      setState({ status: "found", data });
    } catch (err) {
      const body = err && err.response && err.response.data;
      const httpStatus = err && err.response && err.response.status;
      setState({
        status: httpStatus === 404 ? "notfound" : httpStatus === 400 ? "invalid" : "error",
        message: (body && body.message) || "Verification is temporarily unavailable. Try again in a few minutes.",
      });
    }
  }, []);

  useEffect(() => {
    if (codeParam) lookup(codeParam);
  }, [codeParam, lookup]);

  const submit = (e) => {
    e.preventDefault();
    const clean = input.replace(/[^0-9A-Za-z]/g, "").toUpperCase();
    if (!clean) return;
    history.push(`/verify/${clean}`);
  };

  const checkFile = async (file) => {
    if (!file || state.status !== "found") return;
    setFileCheck({ status: "checking", name: file.name });
    try {
      const hash = await sha256Hex(file);
      setFileCheck({ status: hash === state.data.documentSha256 ? "match" : "nomatch", name: file.name, hash });
    } catch (e) {
      setFileCheck({ status: "error", name: file.name });
    }
  };

  const data = state.data;
  const s = (data && data.summary) || {};
  const revoked = data && data.status === "revoked";

  return (
    <div className="verify-page">
      <SEO title="Verify a Pay Statement" description="Check a Saurellius pay statement with the verification code printed under its QR code." path="/verify" />
      <div className="verify-wrap">
        <div className="verify-intro">
          <span className="sx-label">Saurellius verification</span>
          <h1>Verify a pay statement</h1>
          <p>Scan the QR code on the check, or enter the code printed on the stub.</p>
        </div>

        <Panel icon={<IconQr />} label="Verification code" className="verify-search">
          <form onSubmit={submit} className="verify-form">
            <input
              className="form-control verify-input"
              value={input}
              onChange={(e) => setInput(display(e.target.value).slice(0, 21))}
              placeholder="XXXX-XXXX-XXXX-XXXX-X"
              aria-label="Verification code"
              autoCapitalize="characters"
              spellCheck={false}
            />
            <button type="submit" className="sx-btn is-primary" disabled={!input.trim()}>
              <span className="sx-btn-text">Verify</span>
            </button>
          </form>
        </Panel>

        {state.status === "loading" && <p className="verify-loading">Checking the code…</p>}

        {(state.status === "notfound" || state.status === "invalid" || state.status === "error") && (
          <div style={{ marginTop: 20 }}>
            <Status tone={state.status === "error" ? "warn" : "bad"} icon={<IconAlert />} title={state.status === "error" ? "Verification unavailable" : state.status === "invalid" ? "Code not valid" : "No match"}>
              {state.message}
            </Status>
          </div>
        )}

        {state.status === "found" && data && (
          <>
            <Panel
              icon={<IconDocument />}
              label="Pay statement"
              title={s.employerName}
              tag={revoked ? "Revoked" : "Issued"}
              tagTone={revoked ? "bad" : "ok"}
              className="verify-result"
            >
              {revoked && (
                <div style={{ marginBottom: 16 }}>
                  <Status tone="bad" icon={<IconAlert />} title="Revoked">
                    This pay statement was withdrawn on {new Date(data.revokedAt).toLocaleDateString()}. Do not rely on it.
                  </Status>
                </div>
              )}
              <div className="verify-hero">
                <div className="sx-hero">
                  <span className="sx-hero-cap">Net pay · paid {s.payDate}</span>
                  <span className="sx-hero-num is-grad">{money(s.netPay)}</span>
                  <span className="sx-hero-cap">Gross {money(s.grossPay)} · {s.employeeName}</span>
                </div>
                <div className="verify-stamp" aria-hidden="true">
                  <IconShield />
                  <span>{display(data.code)}</span>
                </div>
              </div>
              <div className="sx-rows" style={{ marginTop: 18 }}>
                <div className="sx-row"><span className="sx-row-k">Employer</span><span className="sx-row-v">{s.employerName}</span></div>
                <div className="sx-row"><span className="sx-row-k">Employee</span><span className="sx-row-v">{s.employeeName}</span></div>
                <div className="sx-row"><span className="sx-row-k">Pay period</span><span className="sx-row-v">{s.periodStart} – {s.periodEnd}</span></div>
                <div className="sx-row"><span className="sx-row-k">Pay date</span><span className="sx-row-v">{s.payDate}</span></div>
                <div className="sx-row"><span className="sx-row-k">Gross pay</span><span className="sx-row-v">{money(s.grossPay)}</span></div>
                <div className="sx-row"><span className="sx-row-k">Net pay</span><span className="sx-row-v">{money(s.netPay)}</span></div>
                <div className="sx-row"><span className="sx-row-k">Year-to-date gross</span><span className="sx-row-v">{money(s.ytdGross)}</span></div>
                <div className="sx-row"><span className="sx-row-k">Worker type</span><span className="sx-row-v">{s.workerType === "contractor" ? "Independent contractor" : "Employee"}</span></div>
                {s.taxRulesYear ? <div className="sx-row"><span className="sx-row-k">Tax rules</span><span className="sx-row-v">{s.taxRulesYear}</span></div> : null}
                <div className="sx-row"><span className="sx-row-k">Issued</span><span className="sx-row-v">{new Date(data.issuedAt).toLocaleString()}</span></div>
              </div>
              <p className="verify-statement">{data.statement}</p>
            </Panel>

            <Panel
              icon={<IconFile />}
              label="Check the file"
              title="Confirm the PDF is unaltered"
              tag={fileCheck ? (fileCheck.status === "match" ? "Match" : fileCheck.status === "nomatch" ? "No match" : fileCheck.status === "checking" ? "Checking" : "Error") : "Optional"}
              tagTone={fileCheck ? (fileCheck.status === "match" ? "ok" : fileCheck.status === "nomatch" ? "bad" : "muted") : "muted"}
            >
              <label
                className={`verify-drop ${dragging ? "is-dragging" : ""}`}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); checkFile(e.dataTransfer.files[0]); }}
              >
                <input type="file" accept="application/pdf" onChange={(e) => checkFile(e.target.files[0])} />
                <IconFile />
                <span className="verify-drop-title">Drop the PDF here or choose a file</span>
                <span className="verify-drop-text">The file is checked in this browser and is not uploaded.</span>
              </label>
              {fileCheck && fileCheck.status === "match" && (
                <div style={{ marginTop: 14 }}>
                  <Status tone="ok" icon={<IconCheck />} title="File matches">
                    {fileCheck.name} is the file issued with this code.
                  </Status>
                </div>
              )}
              {fileCheck && fileCheck.status === "nomatch" && (
                <div style={{ marginTop: 14 }}>
                  <Status tone="bad" icon={<IconAlert />} title="File does not match">
                    {fileCheck.name} is not the file issued with this code. It may have been changed, or it belongs to a different pay statement.
                  </Status>
                </div>
              )}
              <div className="verify-hash">
                <span>Issued file SHA-256</span>
                <code>{data.documentSha256}</code>
              </div>
            </Panel>
          </>
        )}
      </div>
    </div>
  );
};

export default Verify;
