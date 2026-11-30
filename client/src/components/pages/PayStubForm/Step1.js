import React, { useEffect, useMemo } from "react";
import "./PayStubForm.scss";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import useYupValidationResolver from "../../../HelperFunctions/UseYupValidation";
import { Typography } from "@material-ui/core";
import { connect } from "react-redux";
import AC from "../../../redux/actions/actionCreater";
import { states } from "./states";
import AddressAutocomplete from "../../AddressAutocomplete";
import { Panel } from "../../surface/Panel";
import { StubHeaderDrawing, CheckDrawing } from "../../surface/Drawings";
import { IconBuilding, IconMoney, IconDocument } from "../../surface/Icons";

function Step1(props) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const validationSchema = useMemo(
    () =>
      yup.object({
        company_name: yup.string().required("Company Name is required"),
        emailAddress: yup
          .string()
          .required("A valid Email Address is required"),
        company_image: yup
          .mixed()
          .nullable()
          .test("fileSize", "File too large", (files) => {
            let valid = true;

            for (let index = 0; index < files.length; index++) {
              const formatedSize = files[index].size / (1024 * 1024);
              console.log(formatedSize);
              if (formatedSize > 1) valid = false;
            }

            return valid;
          }),
      }),
    []
  );
  const resolver = useYupValidationResolver(validationSchema);
  const { handleSubmit, register, errors, setValue, watch } = useForm({ resolver });
  const live = watch();
  const [logoSrc, setLogoSrc] = React.useState(null);
  const onSubmit = (data) => {
    // The county of the work location (from the address lookup) is used for
    // county-level payroll taxes. Only the county name is sent.
    let company_county = "";
    try {
      const verified = JSON.parse(props.content.company_address_verified || "{}");
      company_county = verified.county || "";
    } catch (e) {
      company_county = "";
    }
    props.changeStep(2);
    props.step1Fn({ ...data, company_county });
  };

  const handleCompanyAddressSelect = (place) => {
    // Auto-fill city, state, zip from Google Places selection
    if (place.city) {
      setValue("company_city", place.city);
      props.handleChange({ target: { name: "company_city", value: place.city } }, 1);
    }
    if (place.state) {
      const matchedState = states.find(
        (s) => s.name.toUpperCase() === place.state.toUpperCase()
      );
      if (matchedState) {
        setValue("company_state", matchedState.name);
      }
    }
    if (place.zip) {
      setValue("companyZipCode", place.zip);
      props.handleChange({ target: { name: "companyZipCode", value: place.zip } }, 1);
    }
    // Store the full Google-verified address data for security embedding
    props.handleChange({
      target: { name: "company_address_verified", value: JSON.stringify({
        formatted: place.formatted,
        lat: place.lat,
        lng: place.lng,
        placeId: place.placeId,
        city: place.city,
        state: place.state,
        stateCode: place.stateCode,
        zip: place.zip,
        county: place.county,
      }) }
    }, 1);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="sx-step">
      <div>
        <Panel icon={<IconBuilding />} label="Step 1 · Company" title="Company on the stub" tag={live.company_name ? "In progress" : "Required"} tagTone={live.company_name ? "info" : "warn"}>
        <div className="form-group required">
          <label htmlFor="company_name" className="label-input">
            Company Name
          </label>
          <input
            ref={register}
            type="text"
            className={
              "form-control " + (errors.company_name ? "is-invalid" : "")
            }
            placeholder="Ex. Dr. Paystub"
            id="company_name"
            name="company_name"
            defaultValue={props.step1.company_name}
            style={{ width: "100%" }}
          />
          <small id="passwordHelp">
            {errors.company_name && <span>{errors.company_name.message}</span>}
          </small>
        </div>
        <div className="form-group">
          <label htmlFor="company_address">
            Address <span className="text-muted">(Optional)</span>
          </label>
          <input type="hidden" ref={register} name="company_address" value={props.content.company_address || ""} />
          <AddressAutocomplete
            className="form-control"
            placeholder="Ex. 10000 Spice Ln"
            id="company_address"
            name="company_address_display"
            value={props.content.company_address || ""}
            onChange={(val) => props.handleChange({ target: { name: "company_address", value: val } }, 1)}
            onSelect={(place) => {
              props.handleChange({ target: { name: "company_address", value: place.address } }, 1);
              setValue("company_address", place.address);
              handleCompanyAddressSelect(place);
            }}
            style={{ width: "100%" }}
          />
        </div>
        <div className="form-group">
          <label htmlFor="company_address_2">
            Address 2<span className="text-muted">(Optional)</span>
          </label>
          <input
            type="text"
            ref={register}
            className="form-control"
            placeholder="Ex. Unit #713"
            id="company_address_2"
            defaultValue={props.step1?.company_address_2}
            name="company_address_2"
            onChange={(e) => props.handleChange(e, 1)}
            value={props.content.company_address_2}
            style={{ width: "100%" }}
          />
        </div>
        <div className="form-group">
          <label htmlFor="company_city">
            City <span className="text-muted">(Optional)</span>
          </label>
          <input
            type="text"
            ref={register}
            className="form-control"
            placeholder="Ex. Houston"
            id="company_city"
            defaultValue={props.step1?.company_city}
            name="company_city"
            onChange={(e) => props.handleChange(e, 1)}
            value={props.content.company_city}
            style={{ width: "100%" }}
          />
        </div>
        <div className="form-group required" style={{ width: "100%" }}>
          <label htmlFor="company_state" className="label-input">
            State{" "}
          </label>
          <select
            ref={register}
            placeholder="Select State"
            autoComplete="off"
            defaultValue={props.step1?.company_state}
            className={
              "form-control " + (errors.company_state ? "is-invalid" : "")
            }
            id="company_state"
            name="company_state"
          >
            <option value="">Select State</option>
            {states.map((state) => {
              return (
                <option value={state.name}>
                  {state.name.substring(0, 1).toUpperCase() +
                    state.name.substring(1).toLowerCase()}
                </option>
              );
            })}
          </select>
          <small id="passwordHelp" className="text-danger">
            {errors.state && <span>{errors.state.message}</span>}
          </small>
        </div>
        <div className="form-group">
          <label htmlFor="companyZipCode">
            Zip Code <span className="text-muted">(Optional)</span>
          </label>
          <input
            ref={register}
            type="number"
            className="form-control"
            placeholder="Ex. 77072"
            defaultValue={props.step1.companyZipCode}
            id="companyZipCode"
            name="companyZipCode"
            min="0"
            max="99999"
            onChange={(e) => props.handleChange(e, 1)}
            value={props.content.companyZipCode}
            style={{ width: "100%" }}
          />
        </div>
        <div className="form-group">
          <label htmlFor="company_phone">
            Company Phone Number <span className="text-muted">(Optional)</span>
          </label>
          <input
            ref={register}
            type="number"
            className="form-control"
            placeholder="Ex. (535) 123-4567"
            defaultValue={props.step1.company_phone}
            id="company_phone"
            name="company_phone"
            onChange={(e) => props.handleChange(e, 1)}
            value={props.content.company_phone}
            style={{ width: "100%" }}
          />
        </div>
        <div className="form-group">
          <label htmlFor="company_ein">
            Company EIN/SSN <span className="text-muted">(Optional)</span>
          </label>
          <input
            ref={register}
            type="text"
            className="form-control"
            defaultValue={props.step1.company_ein}
            placeholder="Ex. 21-5678232"
            id="company_ein"
            name="company_ein"
            pattern="[0-9]{2}-[0-9]{7}"
            onChange={(e) => props.handleChange(e, 1)}
            value={props.content.company_ein}
            title="Enter EIN in format XX-XXXXXXX"
            maxLength="10"
            style={{ width: "100%" }}
          />
        </div>
        <div className="form-group">
          <label htmlFor="company_website">
            Company Website <span className="text-muted">(Optional, printed on the check)</span>
          </label>
          <input
            ref={register}
            type="url"
            className="form-control"
            placeholder="Ex. https://www.yourcompany.com"
            id="company_website"
            defaultValue={props.step1.company_website}
            name="company_website"
            onChange={(e) => props.handleChange(e, 1)}
            value={props.content.company_website}
            style={{ width: "100%" }}
          />
        </div>
        <div className="form-group required">
          <label htmlFor="emailAddress" className="label-input">
            Your email Address
          </label>
          <input
            type="email"
            className={
              "form-control " + (errors.emailAddress ? "is-invalid" : "")
            }
            placeholder="Your email address"
            id="emailAddress"
            defaultValue={props.step1.emailAddress}
            name="emailAddress"
            // onChange={e => props.handleChange(e, 1)}
            ref={register}
            style={{ width: "100%" }}
          />
          <small id="passwordHelp" className="text-danger">
            {errors.emailAddress && <span>{errors.emailAddress.message}</span>}
          </small>
        </div>
        </Panel>
        <Panel icon={<IconMoney />} label="Pay check" title="Bank and signer printed on the check">
        <div className="form-group required">
          <label htmlFor="bankNumber">Bank Account Number</label>
          <input
            type="number"
            className="form-control"
            placeholder="Bank Account Number"
            id="bankNumber"
            defaultValue={props.step1.bankNumber}
            name="bankNumber"
            ref={register}
            style={{ width: "100%" }}
          />
        </div>
        <div className="form-group required">
          <label htmlFor="routingNumber">Bank Routing Number</label>
          <input
            type="number"
            className="form-control"
            placeholder="Bank Routing Number"
            id="routingNumber"
            defaultValue={props.step1.routingNumber}
            name="routingNumber"
            ref={register}
            style={{ width: "100%" }}
          />
        </div>
        <div className="form-group required">
          <label htmlFor="bank_name">Bank Name</label>
          <input
            type="text"
            className="form-control"
            placeholder="Bank Name"
            id="bank_name"
            defaultValue={props.step1.bank_name}
            name="bank_name"
            ref={register}
            style={{ width: "100%" }}
          />
        </div>
        <div className="form-group required">
          <label htmlFor="bank_street_address">Bank Street Address</label>
          <input
            type="text"
            className="form-control"
            placeholder="Bank Street Number"
            id="bank_street_address"
            defaultValue={props.step1.bank_street_address}
            name="bank_street_address"
            ref={register}
            style={{ width: "100%" }}
          />
        </div>
        <div class="row">
          <div class="col-4">
            <div className="form-group required">
              <label htmlFor="bank_city">Bank City</label>
              <input
                type="text"
                className="form-control"
                placeholder="City"
                id="bank_city"
                defaultValue={props.step1.bank_city}
                name="bank_city"
                ref={register}
                style={{ width: "100%" }}
              />
            </div>
          </div>
          <div class="col-4">
            <div className="form-group" style={{ width: "100%" }}>
              <label htmlFor="bank_state" className="label-input">
                Bank State
              </label>
              <select
                ref={register}
                placeholder="Select State"
                autoComplete="off"
                defaultValue={props.step1?.bank_state}
                className="form-control"
                id="bank_state"
                name="bank_state"
              >
                <option value="">Select State</option>
                {states.map((state) => {
                  return (
                    <option value={state.name}>
                      {state.name.substring(0, 1).toUpperCase() +
                        state.name.substring(1).toLowerCase()}
                    </option>
                  );
                })}
              </select>
              <small id="passwordHelp" className="text-danger">
                {errors.state && <span>{errors.state.message}</span>}
              </small>
            </div>
          </div>
          <div class="col-4">
            <div className="form-group required">
              <label htmlFor="bank_zip">Bank Zipcode</label>
              <input
                type="number"
                className="form-control"
                placeholder="Bank Zipcode"
                id="bank_zip"
                defaultValue={props.step1.bank_zip}
                name="bank_zip"
                ref={register}
                style={{ width: "100%" }}
              />
            </div>
          </div>
        </div>
        <div className="form-group required">
          <label htmlFor="manager">Manager</label>
          <input
            type="text"
            className="form-control"
            placeholder="Manager"
            id="manager"
            defaultValue={props.step1.manager}
            name="manager"
            ref={register}
            style={{ width: "100%" }}
          />
        </div>
        </Panel>
        <Panel icon={<IconDocument />} label="Logo" title="Company logo" tag="Optional" tagTone="muted">
        <div className="form-group">
          <label htmlFor="company_image">PNG or JPEG, up to 2 MB</label>
          <input
            ref={register}
            type="file"
            className=" form-control-file "
            placeholder="Enter company Logo"
            id="company_image"
            name="company_image"
            accept="image/png,image/jpeg"
            onChange={async (e) => {
              let file = e.target.files.item("0");
              props.imageUpload(file);
              setLogoSrc(file ? URL.createObjectURL(file) : null);
            }}
            style={{ borderRadius: 3, width: "100%" }}
          />
          <small id="passwordHelp" className="text-danger">
            {errors.company_image && (
              <span>{errors.company_image.message}</span>
            )}
          </small>
        </div>
        </Panel>
        <div className="sx-nav">
          <span />
          <button type="submit" className="sx-btn is-primary">
            <span className="sx-btn-text">Continue to employee</span>
            <i className="fa fa-chevron-right"></i>
          </button>
        </div>
      </div>
      <aside className="sx-step-aside">
        <Panel label="On the stub" tag="Live" tagTone="info">
          <StubHeaderDrawing
            company={live.company_name}
            state={live.company_state ? live.company_state.charAt(0) + live.company_state.slice(1).toLowerCase() : ""}
            address={props.content.company_address || live.company_address}
            city={live.company_city}
            zip={live.companyZipCode}
            ein={live.company_ein}
            phone={live.company_phone}
            website={live.company_website}
            logoSrc={logoSrc}
          />
          <CheckDrawing company={live.company_name} bank={live.bank_name} manager={live.manager} account={live.bankNumber} />
          <p className="sx-caption">The company block prints at the top of every stub; the bank and signer print on the check.</p>
        </Panel>
      </aside>
    </form>  );
}

export default connect((state) => state, {
  step1Fn: AC.step1,
  imageUpload: AC.imageUpload,
})(Step1);

function convertToUrl(file) {
  return new Promise((res, rej) => {
    const reader = new FileReader();

    reader.addEventListener("load", () => {
      res(reader.result);
    });

    reader.readAsDataURL(file);
  });
}
