import React, { useEffect, useRef, useState } from "react";
import { connect } from "react-redux";
import "react-responsive-carousel/lib/styles/carousel.min.css";
import AC from "../../../redux/actions/actionCreater";
import { Carousel } from "react-responsive-carousel";
import { Button } from "react-bootstrap";
import "./PayStubForm.scss";
import { axios } from "../../../HelperFunctions/axios";
import { Checkout } from "./Checkout";
import { confirmAlert } from "react-confirm-alert";
import { Panel, Toggle, Status, money } from "../../surface/Panel";
import { SheetDrawing } from "../../surface/Drawings";
import { IconDocument, IconMail, IconMoney, IconGrid, IconAlert, IconCheck } from "../../surface/Icons";

const {
  REACT_APP_MODE,
  REACT_APP_FRONTEND_URL_LOCAL,
  REACT_APP_FRONTEND_URL_LIVE,
  REACT_APP_BACKEND_URL_LOCAL,
} = process.env;

function Step4(props) {
  const intial = {
    loaded: false,
    images: [],
  };
  const [index, setIndex] = useState(0);
  const [paystubCount, setPaystubCount] = useState(0);
  const [template, setTemplate] = useState(() => {
    const preselected = localStorage.getItem("preselectedTemplate");
    if (preselected) {
      localStorage.removeItem("preselectedTemplate");
      const num = parseInt(preselected, 10);
      if (num >= 1 && num <= 21) return num;
    }
    return 1;
  });
  const [paymentStatus, setPaymentStatus] = useState("pending");
  const [pageStatus, setPageStatus] = useState("pending");
  const [email, setEmail] = useState("");
  const [amount, setAmount] = useState(null);
  const [paystubId, setPaystubId] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const TOTAL_TEMPLATES = 21;
  const [templateImages, setTemplateImages] = useState({});
  const [currentImages, setCurrentImages] = useState([]);
  const [userData, setUserData] = useState();
  const [taxSummary, setTaxSummary] = useState([]);
  // PDF format: "standard" (email, upload, plain paper) or "mailer" (Z-fold
  // pressure-seal forms, with or without printed tear and fold lines).
  const [format, setFormat] = useState("standard");
  const [printGuides, setPrintGuides] = useState(true);
  const [layoutPreview, setLayoutPreview] = useState({});
  const [layoutLoading, setLayoutLoading] = useState(false);
  const layoutKey = (num, fmt, guides) => `${num}|${fmt}|${fmt === "mailer" && guides ? 1 : 0}`;
  const downloadQuery = `template=${template}&format=${format}${format === "mailer" ? `&guides=${printGuides ? 1 : 0}` : ""}`;

  // Previews for the mailer layout are made on request, one template at a time.
  useEffect(() => {
    if (!paystubId || format === "standard") return;
    const key = layoutKey(template, format, printGuides);
    if (layoutPreview[key]) return;
    let cancelled = false;
    setLayoutLoading(true);
    axios
      .post("/api/paystub/templates", { paystubId, template, format, printGuides })
      .then(({ data }) => {
        if (!cancelled && Array.isArray(data.templates)) setLayoutPreview((prev) => ({ ...prev, [key]: data.templates }));
      })
      .catch(() => {})
      .finally(() => !cancelled && setLayoutLoading(false));
    return () => { cancelled = true; };
  }, [paystubId, template, format, printGuides]);

  // Turns any failed request into a sentence the customer can act on.
  const describeError = (err) => {
    const data = err && err.response && err.response.data;
    if (data && typeof data.message === "string" && data.message) return data.message;
    if (data && typeof data.detail === "string" && data.detail) return data.detail;
    return "We could not prepare your pay stub. Please go back, check your entries and try again.";
  };

  const componentRef = useRef();

  const handleGetUser = async () => {
    let url = process.env.REACT_APP_BACKEND_URL_LOCAL;
    if (process.env.REACT_APP_MODE === "live") {
      url = process.env.REACT_APP_FRONTEND_URL_LIVE;
    }
    const token = localStorage.getItem("tokens");
    const data = "";
    var config = {
      method: "get",
      url: `${url}api/auth/get-user`,
      headers: {
        Authorization: `bearer ${token}`,
      },
      data: data,
    };
    try {
      const response = await axios(config);
      setUserData(response.data);
    } catch (e) {
      console.log(e);
    }
  };
  useEffect(() => {
    handleGetUser();
  }, []);

  const handleTemplateChange = (tem) => {
    setTemplate(tem);
    const entry = templateImages[tem];
    if (entry) {
      setCurrentImages(Array.isArray(entry) ? entry : entry.images || []);
    }
  };

  useEffect(() => {
    window.scrollTo(0, 0);
    (async () => {
     try {
      props.loadingFn(true);

      const _params = {
        ...props.step1,
        ...props.step2,
        ...props.step3,
        company_image: props.company_image,
        paymentStatus: "draft",
        userId: localStorage.getItem("userId"),
      };
      // const _params = {
      //   company_name: "Raftu",
      //   company_address: "#13",
      //   company_address_2: "Babu school",
      //   company_city: "Mohali",
      //   company_state: "",
      //   companyZipCode: "",
      //   company_phone: "123441232",
      //   company_ein: "33-3412312",
      //   emailAddress: "coco@yopmail.com",
      //   employment_status: "Hourly",
      //   employee_name: "Akhil sharma",
      //   employee_address: "#145,",
      //   employee_address_2: "Phase 8 ",
      //   employee_city: "Punjab",
      //   employee_state: "IOWA",
      //   employeeZipCode: "12121",
      //   employee_Id: "123123",
      //   maritial_status: "Single Taxpayers",
      //   noOfDependants: "",
      //   blindExemptions: "",
      //   ssid: "XXX-XX-1234",
      //   hourly_rate: "20",
      //   pay_frequency: "Weekly",
      //   hours_worked_per_payPeriod: "12",
      //   check_number: "321123",
      //   startDate: "16/06/2023",
      //   pay_dates: ["21/02/2023", "14/02/2023"],
      //   actual_pay_dates: ["25/02/2023", "19/02/2023"],
      //   hire_date: "28/02/2023",
      //   EmployeeHiredIn2021: false,
      //   additions: [],
      //   deductions: [],
      //   check_numbers: ["123123", "321123"],
      //   hours_worked: ["12", "31"],
      // };
      setEmail(_params.emailAddress);
      if (!Array.isArray(_params.pay_dates) || _params.pay_dates.length === 0) {
        setPageStatus("error");
        setErrorMessage("Please go back to the salary step and add at least one pay period.");
        return;
      }
      const paydates = _params.pay_dates.length;
      setPaystubCount(paydates);
      setAmount(20 * paydates);
      const { company_image, ...params } = _params;

      const formData = new FormData();
      formData.append("params", JSON.stringify(params));
      formData.append("company_image", company_image || null);

      const { data } = await axios.post("/api/paystub/save-stub", formData);
      if (data.status === false) {
        setPageStatus("error");
        setErrorMessage(
          typeof data.message === "string" && data.message
            ? data.message
            : "Please go back, check your entries and try again."
        );
        return;
      }
      setPaystubId(data.paystub._id);
      await getPaystubs(data.paystub._id);
     } catch (err) {
      console.error("[Step4] Could not prepare the pay stub:", err);
      setPageStatus("error");
      setErrorMessage(describeError(err));
     } finally {
      props.loadingFn(false);
     }
    })();
  }, []);

  const getPaystubs = async (id) => {
    // Load the user's selected template first (may be preselected from /templates page)
    const initialTemplate = template;
    const { data } = await axios.post("/api/paystub/templates", {
      paystubId: id,
      template: initialTemplate,
    });
    if (data.status === false || data.success === false || !Array.isArray(data.templates)) {
      setPageStatus("error");
      setErrorMessage(
        typeof data.message === "string" && data.message
          ? data.message
          : "We could not prepare your pay stub. Please go back, check your entries and try again."
      );
      return;
    }
    if (Array.isArray(data.taxSummary)) setTaxSummary(data.taxSummary);

    const initialImages = data.templates;
    setTemplateImages((prev) => ({ ...prev, [initialTemplate]: initialTemplate === 1 ? initialImages : { loaded: true, images: initialImages } }));
    setCurrentImages([...initialImages]);
    setPageStatus("show");

    const loadTemplate = async (num) => {
      try {
        const { data } = await axios.post("/api/paystub/templates", {
          paystubId: id,
          template: num,
        });
        if (data.success !== false && data.templates) {
          return { num, loaded: true, images: data.templates };
        } else {
          console.warn(`Template ${num} failed:`, data.message);
          return { num, loaded: true, images: initialImages };
        }
      } catch (err) {
        console.error(`Template ${num} error:`, err);
        return { num, loaded: true, images: initialImages };
      }
    };

    // Load remaining templates in parallel
    const others = [];
    for (let i = 1; i <= TOTAL_TEMPLATES; i++) {
      if (i !== initialTemplate) others.push(loadTemplate(i));
    }
    const results = await Promise.all(others);
    const newMap = { [initialTemplate]: initialTemplate === 1 ? initialImages : { loaded: true, images: initialImages } };
    results.forEach((r) => { newMap[r.num] = { loaded: true, images: r.images }; });
    setTemplateImages(newMap);
  };

  const downloadZip = () => {
    let url = REACT_APP_FRONTEND_URL_LOCAL;
    if (REACT_APP_MODE === "live") {
      url = REACT_APP_FRONTEND_URL_LIVE;
    }
    const redirectUrl = `${url}paystubs/success/${paystubId}?${downloadQuery}`;
    window.location = redirectUrl;
  };

  const shownImages =
    format === "standard" ? currentImages : layoutPreview[layoutKey(template, format, printGuides)] || [];
  const first = taxSummary[0];
  const firstPaid = first && first.paymentDate
    ? `${first.paymentDate.slice(5, 7)}/${first.paymentDate.slice(8, 10)}/${first.paymentDate.slice(0, 4)}`
    : "";
  const fileBase = REACT_APP_MODE === "developement" ? REACT_APP_BACKEND_URL_LOCAL : "https://www.drpaystub.net/";

  return (
    <div className="sx-step4">
      {pageStatus === "pending" && (
        <div className="gen-loading">
          <div className="gen-doc">
            <div className="gen-doc-header" />
            <div className="gen-doc-line gen-doc-line--1" />
            <div className="gen-doc-line gen-doc-line--2" />
            <div className="gen-doc-line gen-doc-line--3" />
            <div className="gen-doc-line gen-doc-line--4" />
            <div className="gen-doc-line gen-doc-line--5" />
            <div className="gen-doc-scan" />
          </div>
          <h3 className="gen-title">Preparing your pay stubs</h3>
          <div className="gen-progress"><div className="gen-progress-bar" /></div>
          <p className="gen-subtitle">Calculating taxes &amp; formatting&hellip;</p>
        </div>
      )}

      {pageStatus === "error" && (
        <div style={{ maxWidth: 720, margin: "24px auto" }}>
          <Status tone="bad" icon={<IconAlert />} title="Pay stub not prepared">
            {errorMessage}
          </Status>
        </div>
      )}

      {pageStatus === "show" && (
        <div className="sx-step">
          <div>
            <Panel
              icon={<IconMoney />}
              label="Step 4 · Preview"
              title={`${paystubCount} pay stub${paystubCount === 1 ? "" : "s"}`}
              tag="Calculated"
              tagTone="ok"
            >
              {first && (
                <div className="sx-hero">
                  <span className="sx-hero-cap">Net pay · paid {firstPaid}</span>
                  <span className="sx-hero-num is-grad">{money((first.netPayCents || 0) / 100)}</span>
                  <span className="sx-hero-cap">
                    {first.workerType === "contractor"
                      ? "Independent contractor, no tax withheld"
                      : `Gross ${money((first.grossCents || 0) / 100)} · ${first.rules && first.rules.federal ? first.rules.federal.taxYear : ""} tax rules`}
                  </span>
                </div>
              )}
              {taxSummary.length > 1 && (
                <div className="sx-rows" style={{ marginTop: 16 }}>
                  {taxSummary.map((item, idx) => (
                    <div className="sx-row" key={idx}>
                      <span className="sx-row-k">
                        Paid {item.paymentDate ? `${item.paymentDate.slice(5, 7)}/${item.paymentDate.slice(8, 10)}/${item.paymentDate.slice(0, 4)}` : ""}
                        {item.workerType !== "contractor" && item.rules && item.rules.federal ? ` · ${item.rules.federal.taxYear} rules` : ""}
                      </span>
                      <span className="sx-row-v">{money((item.netPayCents || 0) / 100)}</span>
                    </div>
                  ))}
                </div>
              )}
            </Panel>

            <Panel icon={<IconMail />} label="PDF format" title="How will you use the stubs?" tag={format === "mailer" ? "Print-ready" : "Standard"} tagTone="info">
              <div className="sx-choices">
                <button type="button" className={`sx-choice ${format === "standard" ? "is-selected" : ""}`} onClick={() => setFormat("standard")} aria-pressed={format === "standard"}>
                  <span className="sx-choice-mark">{format === "standard" && <IconCheck />}</span>
                  <SheetDrawing format="standard" width={72} />
                  <span className="sx-choice-title">Standard PDF</span>
                  <span className="sx-choice-text">For email, uploading to an application, or printing on plain paper.</span>
                </button>
                <button type="button" className={`sx-choice ${format === "mailer" ? "is-selected" : ""}`} onClick={() => setFormat("mailer")} aria-pressed={format === "mailer"}>
                  <span className="sx-choice-mark">{format === "mailer" && <IconCheck />}</span>
                  <SheetDrawing format="mailer" guides={printGuides} width={72} />
                  <span className="sx-choice-title">Print-ready mailer</span>
                  <span className="sx-choice-text">
                    For 8½ × 11 Z-fold pressure-seal forms. Tear strips on both sides and along the fold; the check is the bottom third.
                  </span>
                </button>
              </div>
              {format === "mailer" && (
                <div style={{ marginTop: 16 }}>
                  <Toggle
                    name="printGuides"
                    checked={printGuides}
                    onChange={setPrintGuides}
                    label="Print tear and fold lines"
                    hint="Turn off if your forms are already perforated."
                  />
                </div>
              )}
            </Panel>

            <Panel icon={<IconGrid />} label="Design" title={`Template ${template}`}>
              <div className="sx-template-strip">
                {Array.from({ length: TOTAL_TEMPLATES }, (_, i) => i + 1).map((num) => {
                  const entry = templateImages[num];
                  const ready = format !== "standard" || (num === 1 ? !!entry : entry?.loaded) || num === template;
                  return (
                    <button
                      key={num}
                      type="button"
                      className={`sx-template ${template === num ? "is-selected" : ""}`}
                      disabled={!ready}
                      onClick={() => handleTemplateChange(num)}
                      aria-pressed={template === num}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            </Panel>
          </div>

          <aside className="sx-step-aside">
            <Panel icon={<IconDocument />} label="Your stub" tag={layoutLoading && format !== "standard" ? "Updating" : "Preview"} tagTone={layoutLoading && format !== "standard" ? "muted" : "info"}>
              <Carousel showThumbs={false} showStatus={shownImages.length > 1} showIndicators={shownImages.length > 1} dynamicHeight={false}>
                {shownImages.map((el, idx) => (
                  <div key={`${format}-${printGuides}-${idx}`}>
                    <iframe
                      title={`Paystub preview ${idx + 1}`}
                      src={`${fileBase}${el}#zoom=page-fit`}
                      style={{ width: "100%", height: 520, border: "1px solid var(--sx-line)", borderRadius: 10, background: "#fff" }}
                    />
                  </div>
                ))}
              </Carousel>
              <p className="sx-caption">Previews carry a PREVIEW mark. The final PDFs are password-protected and each has its own verification QR code.</p>
            </Panel>

            <Panel icon={<IconMoney />} label="Checkout" title={`${paystubCount} × $20.00`}>
              {paymentStatus === "pending" ? (
                <Checkout
                  paystubId={paystubId}
                  template={template}
                  downloadQuery={downloadQuery}
                  amount={amount}
                  paydates={paystubCount}
                  setPaymentStatus={setPaymentStatus}
                />
              ) : (
                <>
                  <p style={{ marginBottom: 4 }}>The stubs will also be emailed to</p>
                  <p><strong>{email}</strong></p>
                  <button type="button" onClick={downloadZip} className="sx-btn is-primary" style={{ width: "100%" }}>
                    <span className="sx-btn-text">Download pay stubs</span>
                  </button>
                </>
              )}
            </Panel>
          </aside>
        </div>
      )}
    </div>
  );
}

export default connect((state) => state, {
  loadingFn: AC.loading,
  getUserDataSuccess: AC.getUserDataSuccess,
})(Step4);
