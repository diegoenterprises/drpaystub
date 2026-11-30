import React, { Component } from "react";
import { connect } from "react-redux";
import { Link } from "react-router-dom";
import { FaFileAlt, FaUser, FaClock, FaShieldAlt, FaCalendarAlt, FaLock, FaPlus, FaPen, FaEye, FaCheckCircle, FaWpforms } from "react-icons/fa";
import { axios } from "../../../HelperFunctions/axios";
import "./dashboard.css";
import actionCreater from "../../../redux/actions/actionCreater";
import DashboardLayout from "./layout/DashboardLayout";
import WeatherWidget from "./WeatherWidget";
import SubscriptionWidget from "./SubscriptionWidget";
import YTDContinueModal from "./YTDContinueModal";
import "./ytd-modal.css";
import moment from "moment";
import { Panel } from "../../surface/Panel";
import { IconDocument, IconShield, IconPerson, IconQr, IconMoney, IconFile } from "../../surface/Icons";

class Dashboard extends Component {
  constructor(props) {
    super(props);
    this.state = {
      paystubCount: 0,
      totalPeriods: 0,
      recentStubs: [],
      w2Count: 0,
      recentW2s: [],
      loading: true,
      showYTDModal: false,
    };
  }

  componentDidMount() {
    this.fetchStats();
    this.fetchW2Stats();
  }

  fetchStats = async () => {
    try {
      let url = process.env.REACT_APP_BACKEND_URL_LOCAL;
      if (process.env.REACT_APP_MODE === "live") {
        url = process.env.REACT_APP_FRONTEND_URL_LIVE;
      }
      const token = localStorage.getItem("tokens");
      const response = await axios.get(`${url}api/auth/get-paystubs`, {
        headers: { Authorization: `bearer ${token}` },
      });
      const stubs = Array.isArray(response.data) ? response.data : [];
      const totalPeriods = stubs.reduce((sum, s) => sum + ((s.params?.pay_dates || []).length), 0);
      this.setState({
        paystubCount: stubs.length,
        totalPeriods,
        recentStubs: stubs.slice(0, 3),
        loading: false,
      });
    } catch (e) {
      console.log(e);
      this.setState({ loading: false });
    }
  };

  fetchW2Stats = async () => {
    try {
      let url = process.env.REACT_APP_BACKEND_URL_LOCAL;
      if (process.env.REACT_APP_MODE === "live") {
        url = process.env.REACT_APP_FRONTEND_URL_LIVE;
      }
      const token = localStorage.getItem("tokens");
      if (!token) return;
      const { data } = await axios.get(`${url}api/w2-wizard/my-w2s`, {
        headers: { Authorization: `bearer ${token}` },
      });
      const records = Array.isArray(data) ? data : [];
      this.setState({ w2Count: records.length, recentW2s: records.slice(0, 3) });
    } catch (e) {
      console.log(e);
    }
  };

  render() {
    const { userData } = this.props;
    const { paystubCount, totalPeriods, recentStubs, w2Count, recentW2s } = this.state;
    const userName = userData?.firstName || "there";
    const memberSince = userData?.createdAt
      ? new Date(userData.createdAt).toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
        })
      : "---";

    const profileFields = [
      { label: "First Name", done: !!userData?.firstName },
      { label: "Last Name", done: !!userData?.lastName },
      { label: "Email", done: !!userData?.email },
      { label: "Phone", done: !!userData?.phoneNumber },
      { label: "Photo", done: !!userData?.image },
    ];
    const profileDone = profileFields.filter((f) => f.done).length;
    const profilePct = Math.round((profileDone / profileFields.length) * 100);

    const greeting = (() => {
      const h = new Date().getHours();
      if (h < 12) return "Good morning";
      if (h < 17) return "Good afternoon";
      return "Good evening";
    })();

    const latest = recentStubs[0];
    const lp = (latest && latest.params) || {};
    const lastPaid = (() => {
      const dates = lp.actual_pay_dates || [];
      const last = dates[dates.length - 1];
      return last ? moment(last, "DD/MM/YYYY").format("MMM D, YYYY") : null;
    })();
    const stubTitle = (stub) => {
      const p = stub.params || {};
      return `${p.employee_name || "Employee"} · ${p.company_name || "Company"}`;
    };
    const stubMeta = (stub) => {
      const p = stub.params || {};
      const dates = p.actual_pay_dates || [];
      const first = dates[0] ? moment(dates[0], "DD/MM/YYYY").format("MMM D") : "";
      const last = dates[dates.length - 1] ? moment(dates[dates.length - 1], "DD/MM/YYYY").format("MMM D, YYYY") : "";
      return `${dates.length} pay date${dates.length === 1 ? "" : "s"}${first ? ` · ${first}${dates.length > 1 ? ` – ${last}` : ""}` : ""}`;
    };

    return (
      <DashboardLayout>
        <div className="dx-head">
          <div>
            <div className="sx-label">Dashboard</div>
            <h1 className="dx-title">{greeting}, {userName}</h1>
          </div>
          <div className="dx-actions">
            <Link to="/paystubs" className="sx-btn is-primary"><span className="sx-btn-text">Create pay stub</span></Link>
            <Link to="/w2-wizard" className="sx-btn">Create W-2</Link>
          </div>
        </div>

        <div className="dx-grid">
          <Panel
            className="dx-hero"
            icon={<IconDocument />}
            label="Pay stubs"
            title={paystubCount ? `${totalPeriods} pay stub${totalPeriods === 1 ? "" : "s"} in ${paystubCount} order${paystubCount === 1 ? "" : "s"}` : "No pay stubs yet"}
            tag={paystubCount ? "Active" : "Start here"}
            tagTone={paystubCount ? "ok" : "info"}
          >
            <div className="dx-hero-body">
              <div className="dx-stack" aria-hidden="true">
                {[2, 1, 0].map((i) => (
                  <div key={i} className={`dx-stack-sheet dx-stack-${i}`}>
                    {i === 0 && (
                      <>
                        <div className="dx-sheet-top">
                          <b>{lp.company_name || "Your company"}</b>
                          <span>Earnings Statement</span>
                        </div>
                        <div className="dx-sheet-name">{lp.employee_name || "Employee name"}</div>
                        <div className="dx-sheet-lines"><span /><span /><span /></div>
                        <div className="dx-sheet-check">
                          <span>{lastPaid ? `Paid ${lastPaid}` : "Pay date"}</span>
                          <i />
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
              <div className="dx-hero-text">
                {latest ? (
                  <>
                    <span className="sx-hero-cap">Latest order</span>
                    <span className="dx-hero-big">{lp.employee_name || "Employee"}</span>
                    <span className="sx-hero-cap">{lp.company_name}{lastPaid ? ` · last pay date ${lastPaid}` : ""}</span>
                    <div className="dx-hero-actions">
                      <Link to={`/dashboard/paystub/${latest._id}`} className="sx-btn">Open</Link>
                      <button type="button" className="sx-btn" onClick={() => this.setState({ showYTDModal: true })}>Continue with year-to-date</button>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="dx-hero-big">Create your first pay stub</span>
                    <span className="sx-hero-cap">Company, employee and pay in four steps. Federal, state and local taxes are calculated for the pay date.</span>
                    <div className="dx-hero-actions">
                      <Link to="/paystubs" className="sx-btn is-primary"><span className="sx-btn-text">Create pay stub</span></Link>
                    </div>
                  </>
                )}
              </div>
            </div>
          </Panel>

          <Panel icon={<IconMoney />} label="Recent orders" title="Pay stubs" tag={paystubCount ? `${paystubCount} total` : "None"} tagTone="muted">
            {recentStubs.length === 0 ? (
              <p className="dx-empty">Orders you pay for appear here with their PDF passwords.</p>
            ) : (
              <div className="dx-list">
                {recentStubs.map((stub) => (
                  <Link key={stub._id} to={`/dashboard/paystub/${stub._id}`} className="dx-row">
                    <span className="dx-row-icon"><IconFile /></span>
                    <span className="dx-row-text">
                      <b>{stubTitle(stub)}</b>
                      <span>{stubMeta(stub)}</span>
                    </span>
                    <span className="dx-row-go">View</span>
                  </Link>
                ))}
                <Link to="/dashboard/paystub" className="dx-more">All pay stubs</Link>
              </div>
            )}
          </Panel>

          <Panel icon={<IconDocument />} label="Form W-2" title="W-2 forms" tag={w2Count ? `${w2Count} total` : "None"} tagTone="muted">
            {recentW2s.length === 0 ? (
              <p className="dx-empty">2026 Forms W-2 you create appear here.</p>
            ) : (
              <div className="dx-list">
                {recentW2s.map((rec) => (
                  <Link key={rec._id} to="/dashboard/w2s" className="dx-row">
                    <span className="dx-row-icon"><IconFile /></span>
                    <span className="dx-row-text">
                      <b>{[rec.employeeFirstName, rec.employeeLastName].filter(Boolean).join(" ") || "Employee"} · {rec.employerName}</b>
                      <span>Tax year {rec.taxYear} · created {moment(rec.createdAt).format("MMM D, YYYY")}</span>
                    </span>
                    <span className="dx-row-go">Open</span>
                  </Link>
                ))}
                <Link to="/dashboard/w2s" className="dx-more">All W-2 forms</Link>
              </div>
            )}
          </Panel>

          <Panel icon={<IconPerson />} label="Account" title={`Profile ${profilePct}% complete`} tag={profilePct === 100 ? "Complete" : "Incomplete"} tagTone={profilePct === 100 ? "ok" : "warn"}>
            <div className="dx-progress"><span style={{ width: `${profilePct}%` }} /></div>
            <ul className="dx-checklist">
              {profileFields.map((f) => (
                <li key={f.label} className={f.done ? "is-done" : ""}>{f.label}</li>
              ))}
            </ul>
            <div className="sx-row" style={{ borderBottom: "none" }}><span className="sx-row-k">Member since</span><span className="sx-row-v">{memberSince}</span></div>
            <div className="dx-hero-actions">
              <Link to="/dashboard/profile" className="sx-btn">Edit profile</Link>
              <Link to="/dashboard/change-password" className="sx-btn is-quiet">Password</Link>
            </div>
          </Panel>

          <Panel icon={<IconQr />} label="Verification" title="Check a pay stub" tag="Public" tagTone="info">
            <p className="dx-empty" style={{ marginTop: 0 }}>Every final pay stub has a QR code and a verification code. Anyone you send it to can confirm it at drpaystub.net/verify.</p>
            <Link to="/verify" className="sx-btn">Open verification page</Link>
          </Panel>

          <Panel icon={<IconShield />} label="PDF passwords" title="Password-protected files" tag="On" tagTone="ok">
            <p className="dx-empty" style={{ marginTop: 0 }}>Each pay stub PDF opens with the employee's last name, the last four digits of the SSN and the period start date (MMDDYYYY). Passwords are listed in My Documents.</p>
            <Link to="/dashboard/paystub" className="sx-btn">My Documents</Link>
          </Panel>
        </div>

        <div className="dx-widgets">
          <SubscriptionWidget />
          <WeatherWidget />
        </div>

        {this.state.showYTDModal && (
          <YTDContinueModal
            onClose={() => this.setState({ showYTDModal: false })}
            onContinue={() => { this.setState({ showYTDModal: false }); window.location.href = "/paystubs"; }}
            onStartFresh={() => { this.setState({ showYTDModal: false }); localStorage.removeItem("ytd_prefill"); window.location.href = "/paystubs"; }}
          />
        )}
      </DashboardLayout>
    );
  }
}

const mapStateToProps = (state) => ({
  userData: state?.userData,
});

export default connect(mapStateToProps)(Dashboard);
