import { Typography } from '@material-ui/core';
import React, { Component, useEffect, useMemo, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { connect } from 'react-redux';
import * as yup from 'yup';
import InputMask from 'react-input-mask';

import useYupValidationResolver from '../../../HelperFunctions/UseYupValidation';
import './PayStubForm.scss';
import AC from '../../../redux/actions/actionCreater';
import { states } from './states';
import AddressAutocomplete from '../../AddressAutocomplete';
import { Panel } from '../../surface/Panel';
import { W4Drawing } from '../../surface/Drawings';
import { IconPerson, IconBuilding, IconShield } from '../../surface/Icons';

function Step2(props) {
    const [data, setData] = useState(states);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    const validationSchema = useMemo(
        () =>
            yup.object({
                employee_state: yup.string().required('State is required'),
                employment_status: yup.string().nullable().required('Employment status is required'),
                employee_name: yup.string().required('Employment Name is required'),
                ssid: yup.string().required('Employmee SSN is required'),
            }),
        [],
    );
    const resolver = useYupValidationResolver(validationSchema);
    const { handleSubmit, register, errors, control, setValue, watch } = useForm({
        defaultValues: validationSchema.cast({
            employment_status: props.employementStatus,
        }),
        resolver,
    });
    const onSubmit = data => {
        props.selectedState(data.employee_state);
        // "Employee" or "Contractor" is kept under its own name: Step 3 reuses
        // employment_status for Hourly / Salary.
        props.step2Fn({
            ...data,
            worker_type: data.employment_status,
            w4_multiple_jobs: data.w4_multiple_jobs === true,
        });
        props.changeStep(3);
    };

    // State and worker type currently selected (drive the optional tax fields).
    const selectedEmployeeState = watch('employee_state', props.state || '');
    const selectedWorkerType = watch('employment_status', props.employementStatus || '');
    const needsCounty = ['MARYLAND', 'INDIANA'].includes(String(selectedEmployeeState || '').toUpperCase());
    const live = watch();

    const handleEmployeeAddressSelect = (place) => {
        if (place.city) {
            setValue('employee_city', place.city);
            props.handleChange({ target: { name: 'employee_city', value: place.city } }, 2);
        }
        if (place.state) {
            const matched = states.find(s => s.name.toUpperCase() === place.state.toUpperCase());
            if (matched) {
                setValue('employee_state', matched.name);
            }
        }
        if (place.zip) {
            setValue('employeeZipCode', place.zip);
            props.handleChange({ target: { name: 'employeeZipCode', value: place.zip } }, 2);
        }
        if (place.county) {
            // Used for Maryland and Indiana county income tax.
            props.handleChange({ target: { name: 'employee_county', value: place.county } }, 2);
            setTimeout(() => setValue('employee_county', place.county), 0);
        }
        props.handleChange({
            target: { name: 'employee_address_verified', value: JSON.stringify({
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
        }, 2);
    };

    const getAllStates = () => {
        let us_state_options;
        if (data && data.length > 0) {
            us_state_options = data.map(state => {
                return <option value={state.name}>{state.name.substring(0, 1).toUpperCase() + state.name.substring(1).toLowerCase()}</option>;
            });
        }
        return us_state_options;
    };
    let content = props.content;

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="sx-step">
            <div>
                <Panel icon={<IconPerson />} label="Step 2 · Employee" title="Who is being paid" tag={live.employee_name ? 'In progress' : 'Required'} tagTone={live.employee_name ? 'info' : 'warn'}>
                <div className="form-group required" style={{ width: '100%' }}>
                    <label className="label-input">Employment status</label>
                    <div className="position-relative">
                        <div className="form-check-inline">
                            <label className="form-check-label">
                                <input
                                    type="radio"
                                    ref={register}
                                    className={'form-check-input form-radio pl-5' + (errors.employment_status ? 'is-invalid' : '')}
                                    name="employment_status"
                                    onChange={e => props.employementStatusFn(e.target.value)}
                                    // checked={content.employmentStatus == 'Employee' ? true : false}
                                    value="Employee"
                                    // required
                                />
                                Employee
                            </label>
                        </div>
                        <div className="form-check-inline">
                            <label className="form-check-label">
                                <input
                                    ref={register}
                                    type="radio"
                                    className={'form-check-input form-radio pl-5' + (errors.employment_status ? 'is-invalid' : '')}
                                    name="employment_status"
                                    onChange={e => props.employementStatusFn(e.target.value)}
                                    // checked={content.employmentStatus == 'Contractor' ? true : false}
                                    value="Contractor"
                                    // required
                                />
                                Contractor
                            </label>
                        </div>
                        <small id="passwordHelp" className="text-danger">
                            {errors.employment_status && <span>{errors.employment_status.message}</span>}
                        </small>
                    </div>
                </div>
                <div className="form-group required" style={{ width: '100%' }}>
                    <label htmlFor="employee_name" className="label-input">
                        {props.employementStatus == 'Employee' ? 'Employee' : 'Contractor'} Name
                    </label>
                    <input
                        ref={register}
                        type="text"
                        className={'form-control ' + (errors.employee_name ? 'is-invalid' : '')}
                        defaultValue={props.step2.employee_name}
                        placeholder="Diego Usoro"
                        id="employee_name"
                        name="employee_name"
                        // value={content.employee_name}
                        // onChange={e => props.handleChange(e, 2)}
                        // required
                    />
                    <small id="passwordHelp" className="text-danger">
                        {errors.employee_name && <span>{errors.employee_name.message}</span>}
                    </small>
                </div>
                <div className="form-group required" style={{ width: '100%' }}>
                    <label htmlFor="empoyeeSSN" className="label-input">
                        {props.employementStatus == 'Employee' ? 'Employee' : 'Contractor'} SSN (Last 4 Digits)
                    </label>
                    {/* <input
                        type="text"
                        ref={register}
                        className={'form-control ' + (errors.ssid ? 'is-invalid' : '')}
                        placeholder="XXX-XX-____"
                        id="ssid"
                        name="ssid"
                        // value={content.ssid}
                        // onChange={e => props.handleChange(e, 2)}
                        maxLength="11"
                        //onBlur={this.validateEmployeeSSN}
                        // required
                    /> */}
                    <Controller
                        as={InputMask}
                        control={control}
                        className={'form-control ' + (errors.ssid ? 'is-invalid' : '')}
                        defaultValue={props.step2.ssid}
                        placeholder="XXX-XX-____"
                        mask="XXX-XX-9999"
                        name="ssid"
                        //   defaultValue={user.cpf}
                    />
                    <small id="passwordHelp" className="text-danger">
                        {errors.ssid && <span>{errors.ssid.message}</span>}
                    </small>
                </div>
                </Panel>
                <Panel icon={<IconBuilding />} label="Home address" title="Where the employee lives" tag="Sets state and local tax" tagTone="info">
                <div className="form-group" style={{ width: '100%' }}>
                    <label htmlFor="employee_address">
                        Address <span className="text-muted">(Optional)</span>
                    </label>
                    <input type="hidden" ref={register} name="employee_address" value={content.employee_address || props.step2.employee_address || ''} />
                    <AddressAutocomplete
                        className="form-control"
                        placeholder="Ex. 10000 Spice Ln"
                        id="employee_address"
                        name="employee_address_display"
                        value={content.employee_address || props.step2.employee_address || ''}
                        onChange={(val) => {
                            props.handleChange({ target: { name: 'employee_address', value: val } }, 2);
                            setValue('employee_address', val);
                        }}
                        onSelect={(place) => {
                            props.handleChange({ target: { name: 'employee_address', value: place.address } }, 2);
                            setValue('employee_address', place.address);
                            handleEmployeeAddressSelect(place);
                        }}
                        style={{ width: '100%' }}
                    />
                </div>
                <div className="form-group" style={{ width: '100%' }}>
                    <label htmlFor="employee_address">
                        Address 2 <span className="text-muted">(Optional)</span>
                    </label>
                    <input
                        ref={register}
                        type="text"
                        defaultValue={props.step2.employee_address_2}
                        className="form-control"
                        placeholder="Ex. Unit #713"
                        id="employee_address_2"
                        name="employee_address_2"
                        // value={content.employee_address}
                        onChange={e => props.handleChange(e, 2)}
                    />
                </div>
                <div className="form-group" style={{ width: '100%' }}>
                    <label htmlFor="employee_city">
                        City <span className="text-muted">(Optional)</span>
                    </label>
                    <input
                        ref={register}
                        type="text"
                        defaultValue={props.step2.employee_city}
                        className="form-control"
                        placeholder="Houston"
                        id="employee_city"
                        name="employee_city"
                        // value={content.employee_address}
                        onChange={e => props.handleChange(e, 2)}
                    />
                </div>
                <div className="form-group required" style={{ width: '100%' }}>
                    <label htmlFor="employee_state" className="label-input">
                        Select your state{' '}
                    </label>
                    <select
                        ref={register}
                        placeholder="Select State"
                        autoComplete="off"
                        defaultValue={props.state}
                        className={'form-control ' + (errors.state ? 'is-invalid' : '')}
                        id="employee_state"
                        name="employee_state"
                        // onChange={(e) => {props.handleChange(e, 2)}}
                        // value={content.state}
                    >
                        <option value="">Select State</option>
                        {getAllStates()}
                    </select>
                    <small id="passwordHelp" className="text-danger">
                        {errors.employee_state && <span>{errors.employee_state.message}</span>}
                    </small>
                </div>
                {needsCounty && (
                    <div className="form-group" style={{ width: '100%' }}>
                        <label htmlFor="employee_county">
                            County of residence <span className="text-muted">(Optional)</span>
                        </label>
                        <input
                            ref={register}
                            type="text"
                            defaultValue={props.step2.employee_county || content.employee_county || ''}
                            className="form-control"
                            placeholder="Ex. Montgomery County"
                            id="employee_county"
                            name="employee_county"
                        />
                        <small className="text-muted">
                            Maryland and Indiana withhold a county income tax based on where the employee lives.
                        </small>
                    </div>
                )}
                <div className="form-group" style={{ width: '100%' }}>
                    <label htmlFor="employeeZipCode">
                        Zip code <span className="text-muted">(Optional)</span>
                    </label>
                    <input
                        ref={register}
                        type="number"
                        className="form-control"
                        placeholder="Ex. 77072"
                        id="employeeZipCode"
                        defaultValue={props.step2.employeeZipCode}
                        name="employeeZipCode"
                        onChange={e => props.handleChange(e, 2)}
                        max="99999"
                        min="10000"
                    />
                </div>
                <div className="form-group" style={{ width: '100%' }}>
                    <label htmlFor="employee_Id">
                        {props.employementStatus == 'Employee' ? 'Employee' : 'Contractor'} ID <span className="text-muted">(Optional)</span>
                    </label>
                    <input
                        ref={register}
                        type="number"
                        className="form-control"
                        defaultValue={props.step2.employee_Id}
                        placeholder="Ex. 123457"
                        id="employee_Id"
                        name="employee_Id"
                        onChange={e => props.handleChange(e, 2)}
                    />
                </div>
                </Panel>
                <Panel icon={<IconShield />} label="Withholding" title="Form W-4 details" tag={selectedWorkerType === 'Contractor' ? 'Not withheld' : 'Federal and state'} tagTone={selectedWorkerType === 'Contractor' ? 'muted' : 'info'}>
                <div className="form-group" style={{ width: '100%' }}>
                    <label htmlFor="martialStatus">
                        Tax filing status <span className="text-muted">(Form W-4)</span>
                    </label>
                    <select
                        ref={register}
                        placeholder="State"
                        autoComplete="off"
                        defaultValue={props.step2.maritial_status}
                        className="form-control"
                        id="maritial_status"
                        name="maritial_status"
                        // value={content.martialStatus}
                        // onChange={e => props.handleChange(e, 2)}
                    >
                        <option value="Single Taxpayers">Single</option>
                        <option value="Married Jointly & Surviving Spouses">Married filing jointly</option>
                        <option value="Married Filing Separately">Married filing separately</option>
                        <option value="Head of Household">Head of household</option>
                    </select>
                </div>
                <div className="form-group" style={{ width: '100%' }}>
                    <label htmlFor="noOfDependants">
                        Children under 17 <span className="text-muted">(Optional, Form W-4 Step 3)</span>
                    </label>
                    <select
                        ref={register}
                        placeholder="Number of Dependants"
                        autoComplete="off"
                        defaultValue={props.step2.noOfDependants}
                        className="form-control"
                        id="noOfDependants"
                        name="noOfDependants"
                        onChange={e => props.handleChange(e, 2)}
                    >
                        <option value="">None</option>
                        <option value="1">1</option>
                        <option value="2">2</option>
                        <option value="3">3</option>
                        <option value="4">4</option>
                        <option value="5">5</option>
                        <option value="6">6</option>
                        <option value="7">7</option>
                        <option value="8">8</option>
                        <option value="9+">9+</option>
                    </select>
                </div>
                <div className="form-group" style={{ width: '100%' }}>
                    <label htmlFor="blindExemptions">
                        Age 65+ / Blind Exemptions <span className="text-muted">(Optional)</span>
                    </label>
                    <select
                        ref={register}
                        placeholder="Blind exemptions if any"
                        defaultValue={props.step2.blindExemptions}
                        autoComplete="off"
                        className="form-control"
                        id="blindExemptions"
                        name="blindExemptions"
                        onChange={e => props.handleChange(e, 2)}
                    >
                        <option value="">None</option>
                        <option value="1">1</option>
                        <option value="2">2</option>
                        <option value="3">3</option>
                        <option value="4">4</option>
                        <option value="5">5</option>
                        <option value="6">6</option>
                        <option value="7">7</option>
                        <option value="8">8</option>
                        <option value="9+">9+</option>
                    </select>
                </div>

                <div className="form-group" style={{ width: '100%' }}>
                    <label htmlFor="w4_other_dependents">
                        Other dependents <span className="text-muted">(Optional, Form W-4 Step 3)</span>
                    </label>
                    <select
                        ref={register}
                        autoComplete="off"
                        defaultValue={props.step2.w4_other_dependents || ''}
                        className="form-control"
                        id="w4_other_dependents"
                        name="w4_other_dependents"
                    >
                        <option value="">None</option>
                        <option value="1">1</option>
                        <option value="2">2</option>
                        <option value="3">3</option>
                        <option value="4">4</option>
                        <option value="5">5</option>
                        <option value="6">6</option>
                    </select>
                </div>
                <div className="form-group" style={{ width: '100%' }}>
                    <label className="form-check-label" htmlFor="w4_multiple_jobs">
                        <input
                            ref={register}
                            type="checkbox"
                            id="w4_multiple_jobs"
                            name="w4_multiple_jobs"
                            defaultChecked={props.step2.w4_multiple_jobs === true}
                            style={{ marginRight: 8 }}
                        />
                        Two jobs, or married and spouse also works <span className="text-muted">(Form W-4 Step 2)</span>
                    </label>
                </div>
                <div className="form-group" style={{ width: '100%' }}>
                    <label htmlFor="w4_extra_withholding">
                        Extra federal withholding each pay period <span className="text-muted">(Optional, Form W-4 Step 4c)</span>
                    </label>
                    <input
                        ref={register}
                        type="number"
                        min="0"
                        step="0.01"
                        defaultValue={props.step2.w4_extra_withholding || ''}
                        className="form-control"
                        placeholder="Ex. 25.00"
                        id="w4_extra_withholding"
                        name="w4_extra_withholding"
                    />
                </div>
                {selectedWorkerType === 'Contractor' && (
                    <p className="text-muted" style={{ fontSize: 13 }}>
                        Independent contractor: no federal, state, Social Security or Medicare tax is withheld from the payment.
                    </p>
                )}

                </Panel>
                <div className="sx-nav">
                    <span />
                    <button type="submit" className="sx-btn is-primary">
                        <span className="sx-btn-text">Continue to pay</span>
                        <i className="fa fa-chevron-right"></i>
                    </button>
                </div>
            </div>
            <aside className="sx-step-aside">
                <Panel label={selectedWorkerType === 'Contractor' ? 'Contractor' : 'Withholding certificate'} tag="Live" tagTone="info">
                    <W4Drawing
                        worker={selectedWorkerType}
                        name={live.employee_name}
                        ssn={live.ssid}
                        filing={live.maritial_status}
                        twoJobs={live.w4_multiple_jobs === true}
                        children={live.noOfDependants}
                        other={live.w4_other_dependents}
                        extra={live.w4_extra_withholding}
                        state={selectedEmployeeState}
                        county={live.employee_county}
                    />
                    <p className="sx-caption">The stub's federal and state withholding is calculated from these entries.</p>
                </Panel>
            </aside>
        </form>
    );
}
export default connect(state => state, {
    step2Fn: AC.step2,
    selectedState: AC.state,
    employementStatusFn: AC.employementStatus,
})(Step2);
