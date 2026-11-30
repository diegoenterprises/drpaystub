import React, { Component } from "react";
import { Link } from "react-router-dom";
import { Spinner } from "react-bootstrap";
import moment from "moment";
import { axios } from "../../../HelperFunctions/axios";
import DashboardLayout from "./layout/DashboardLayout";
import { Panel, Status, money } from "../../surface/Panel";
import { IconDocument, IconFile, IconShield, IconAlert, IconCheck } from "../../surface/Icons";

// Remembered on this browser only, so the next file needs fewer fields.
const SUBMITTER_KEY = "saurellius.efile.submitter";
const SUBMITTER_FIELDS = ["companyName", "ein", "bsoUserId", "contactName", "contactPhone", "contactEmail", "address1", "address2", "city", "state", "zip"];

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(SUBMITTER_KEY) || "{}") || {};
  } catch (e) {
    return {};
  }
}

const KINDS = [
  ["N", "None apply (most private employers)"],
  ["T", "Tax-exempt 501(c), not government"],
  ["S", "State or local government"],
  ["Y", "State or local government, also 501(c)(3)"],
  ["F", "Federal government"],
];
const EMPLOYMENT = [
  ["R", "Regular, files Form 941"],
  ["F", "Regular, files Form 944"],
  ["A", "Agriculture, Form 943"],
  ["H", "Household, Schedule H"],
  ["M", "Military"],
  ["Q", "Medicare qualified government"],
  ["X", "Railroad, CT-1"],
];

class MyW2s extends Component {
  state = {
    records: [],
    loading: true,
    selected: {},
    box11Types: {},
    submitter: readSaved(),
    employer: { kindOfEmployer: "N", employmentCode: "R", signaturePin: "" },
    efileState: "idle",
    efileErrors: [],
    efileName: "",
  };

  componentDidMount() {
    this.fetchW2s();
  }

  getBaseUrl = () => {
    if (process.env.REACT_APP_MODE === "live") return process.env.REACT_APP_FRONTEND_URL_LIVE;
    return process.env.REACT_APP_BACKEND_URL_LOCAL;
  };

  fetchW2s = async () => {
    try {
      const token = localStorage.getItem("tokens");
      const { data } = await axios.get(`${this.getBaseUrl()}api/w2-wizard/my-w2s`, {
        headers: { Authorization: `bearer ${token}` },
      });
      const records = Array.isArray(data) ? data : [];
      const selected = {};
      records.filter((r) => r.taxYear === "2026").forEach((r) => (selected[r._id] = true));
      const first = records.find((r) => r.taxYear === "2026");
      const submitter = { ...this.state.submitter };
      if (first && !submitter.companyName) {
        submitter.companyName = first.employerName || "";
        submitter.ein = first.employerEIN || "";
        submitter.address1 = first.efile?.employerAddress1 || "";
        submitter.address2 = first.efile?.employerAddress2 || "";
        submitter.city = first.efile?.employerCity || "";
        submitter.state = first.efile?.employerState || "";
        submitter.zip = first.efile?.employerZip || "";
      }
      this.setState({ records, selected, submitter, loading: false });
    } catch (e) {
      this.setState({ loading: false });
    }
  };

  handleDownload = (zipFile) => {
    const cleanPath = (zipFile || "").replace(/^public\//, "");
    window.open(this.getBaseUrl() + cleanPath);
  };

  setSubmitter = (field) => (e) => this.setState({ submitter: { ...this.state.submitter, [field]: e.target.value } });
  setEmployer = (field) => (e) => this.setState({ employer: { ...this.state.employer, [field]: e.target.value } });
  toggle = (id) => this.setState({ selected: { ...this.state.selected, [id]: !this.state.selected[id] } });
  setBox11 = (id) => (e) => this.setState({ box11Types: { ...this.state.box11Types, [id]: e.target.value } });

  prepareEfile = async (e) => {
    e.preventDefault();
    const ids = Object.keys(this.state.selected).filter((id) => this.state.selected[id]);
    this.setState({ efileState: "working", efileErrors: [] });
    try {
      const token = localStorage.getItem("tokens");
      const response = await fetch(`${this.getBaseUrl()}api/w2-wizard/efile`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          ids,
          submitter: this.state.submitter,
          employers: { default: this.state.employer },
          box11Types: this.state.box11Types,
        }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        this.setState({ efileState: "error", efileErrors: body.errors || ["The e-file could not be prepared. Try again."] });
        return;
      }
      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") || "";
      const name = (disposition.match(/filename="([^"]+)"/) || [])[1] || "W2REPORT.txt";
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      try {
        const keep = {};
        SUBMITTER_FIELDS.forEach((f) => (keep[f] = this.state.submitter[f] || ""));
        localStorage.setItem(SUBMITTER_KEY, JSON.stringify(keep));
      } catch (err) {
        // storage unavailable: nothing to remember
      }
      this.setState({ efileState: "done", efileName: name });
    } catch (err) {
      this.setState({ efileState: "error", efileErrors: ["The e-file could not be prepared. Check your connection and try again."] });
    }
  };

  renderField(label, field, props = {}) {
    return (
      <div className="form-group">
        <label>{label}</label>
        <input className="form-control" value={this.state.submitter[field] || ""} onChange={this.setSubmitter(field)} {...props} />
      </div>
    );
  }

  renderEfile(records2026) {
    const { selected, employer, efileState, efileErrors, efileName, box11Types } = this.state;
    const chosen = records2026.filter((r) => selected[r._id]);
    const needs11 = chosen.filter((r) => r.efile && r.efile.needsBox11Type);
    const ready = chosen.length > 0 && needs11.every((r) => box11Types[r._id]);
    return (
      <Panel
        icon={<IconShield />}
        label="SSA e-file"
        title="File Copy A electronically"
        tag={efileState === "done" ? "File ready" : `${chosen.length} selected`}
        tagTone={efileState === "done" ? "ok" : "info"}
        className="dx-efile"
      >
        <p className="dx-empty" style={{ marginTop: 0 }}>
          Download an EFW2 wage file for the selected 2026 W-2s. Upload it at SSA Business Services Online (BSO) instead of mailing Copy A. BSO checks the file when you upload it.
        </p>
        <form onSubmit={this.prepareEfile}>
          <div className="dx-efile-grid">
            {this.renderField("Submitter company name", "companyName", { required: true })}
            {this.renderField("Submitter EIN", "ein", { required: true, placeholder: "12-3456789", inputMode: "numeric" })}
            {this.renderField("BSO User ID", "bsoUserId", { required: true, maxLength: 8, placeholder: "8 characters", autoCapitalize: "characters" })}
            {this.renderField("Contact name", "contactName", { required: true })}
            {this.renderField("Contact phone", "contactPhone", { required: true, inputMode: "tel" })}
            {this.renderField("Contact email", "contactEmail", { required: true, type: "email", maxLength: 40 })}
            {this.renderField("Street address", "address1")}
            {this.renderField("Suite or room (optional)", "address2")}
            {this.renderField("City", "city")}
            {this.renderField("State", "state", { maxLength: 2 })}
            {this.renderField("ZIP", "zip")}
            <div className="form-group">
              <label>Kind of employer</label>
              <select className="form-control" value={employer.kindOfEmployer} onChange={this.setEmployer("kindOfEmployer")}>
                {KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Employment code</label>
              <select className="form-control" value={employer.employmentCode} onChange={this.setEmployer("employmentCode")}>
                {EMPLOYMENT.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Employer Signature PIN (optional)</label>
              <input className="form-control" value={employer.signaturePin} onChange={this.setEmployer("signaturePin")} placeholder="S-123456-7" />
            </div>
          </div>

          {needs11.length > 0 && (
            <div style={{ margin: "6px 0 16px" }}>
              <Status tone="warn" icon={<IconAlert />} title="Box 11 needs one answer">
                SSA files box 11 in two places. Choose the kind of plan for each W-2 below.
              </Status>
              {needs11.map((r) => (
                <div className="form-group" key={r._id} style={{ marginTop: 10 }}>
                  <label>{r.employeeFirstName} {r.employeeLastName}, box 11</label>
                  <select className="form-control" value={box11Types[r._id] || ""} onChange={this.setBox11(r._id)}>
                    <option value="">Choose</option>
                    <option value="457">Section 457 distribution or contribution</option>
                    <option value="non457">Not section 457</option>
                  </select>
                </div>
              ))}
            </div>
          )}

          {efileState === "error" && (
            <div style={{ marginBottom: 14 }}>
              <Status tone="bad" icon={<IconAlert />} title="Fix these before the file can be made">
                <ul className="dx-errors">{efileErrors.map((m) => <li key={m}>{m}</li>)}</ul>
              </Status>
            </div>
          )}
          {efileState === "done" && (
            <div style={{ marginBottom: 14 }}>
              <Status tone="ok" icon={<IconCheck />} title="File downloaded">
                {efileName}. Sign in to SSA BSO, choose Report Wages to Social Security, then Submit Wage File, and upload it.
              </Status>
            </div>
          )}

          <div className="dx-actions">
            <button type="submit" className="sx-btn is-primary" disabled={!ready || efileState === "working"}>
              <span className="sx-btn-text">{efileState === "working" ? "Preparing…" : "Download e-file (.txt)"}</span>
            </button>
            <a className="sx-btn is-quiet" href="https://www.ssa.gov/bso/bsowelcome.htm" target="_blank" rel="noopener noreferrer">
              <span className="sx-btn-text">Open SSA BSO</span>
            </a>
          </div>
        </form>
      </Panel>
    );
  }

  render() {
    const { records, loading, selected } = this.state;
    const records2026 = records.filter((r) => r.taxYear === "2026");

    return (
      <DashboardLayout>
        <div className="dx-head">
          <div>
            <div className="sx-label">Form W-2</div>
            <h1 className="dx-title">My W-2s</h1>
          </div>
          <div className="dx-actions">
            <Link to="/w2-wizard" className="sx-btn is-primary"><span className="sx-btn-text">Create W-2</span></Link>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: 60 }}>
            <Spinner animation="border" variant="primary" />
          </div>
        ) : records.length === 0 ? (
          <Panel icon={<IconDocument />} label="Form W-2" title="No W-2s yet" tag="None" tagTone="muted">
            <p className="dx-empty">Paid 2026 Forms W-2 appear here, ready to download and e-file.</p>
            <Link to="/w2-wizard" className="sx-btn is-primary"><span className="sx-btn-text">Create W-2</span></Link>
          </Panel>
        ) : (
          <div className="dx-w2s">
            <Panel icon={<IconFile />} label="Paid W-2s" title={`${records.length} on file`} tag={`${records2026.length} for 2026`} tagTone="info">
              <div className="dx-list">
                {records.map((rec) => {
                  const eligible = rec.taxYear === "2026";
                  return (
                    <div className="dx-row dx-w2-row" key={rec._id}>
                      <label className="dx-check" title={eligible ? "Include in the e-file" : "Only 2026 W-2s can be e-filed here"}>
                        <input type="checkbox" checked={!!selected[rec._id]} disabled={!eligible} onChange={() => this.toggle(rec._id)} />
                      </label>
                      <div className="dx-row-main">
                        <div className="dx-row-title">{rec.employeeFirstName} {rec.employeeLastName} · {rec.employerName || "No employer name"}</div>
                        <div className="dx-row-sub">
                          SSN ending {rec.ssnLast4 || "----"} · EIN {rec.employerEIN || "—"} · Box 1 {rec.box1 ? money(rec.box1) : "—"} · {rec.taxYear || "—"} · created {rec.createdAt ? moment(rec.createdAt).format("MMM D, YYYY") : "—"}
                        </div>
                      </div>
                      <button type="button" className="sx-btn is-quiet" onClick={() => this.handleDownload(rec.zipFile)} disabled={!rec.zipFile}>
                        <span className="sx-btn-text">Download</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </Panel>
            {records2026.length > 0 && this.renderEfile(records2026)}
          </div>
        )}
      </DashboardLayout>
    );
  }
}

export default MyW2s;
