import React from "react";

/** Panel with icon, caps label, optional title and a state tag on the right. */
export const Panel = ({ icon, label, title, tag, tagTone = "info", children, className = "", ...rest }) => (
  <section className={`sx-panel ${className}`} {...rest}>
    {(icon || label || tag) && (
      <header className="sx-head">
        {icon && <span className="sx-head-icon">{icon}</span>}
        <div>
          {label && <div className="sx-label">{label}</div>}
          {title && <div className="sx-head-title">{title}</div>}
        </div>
        {tag && <span className={`sx-tag is-${tagTone}`}>{tag}</span>}
      </header>
    )}
    {children}
  </section>
);

export const Toggle = ({ checked, onChange, label, hint, name, id }) => (
  <label className="sx-toggle" htmlFor={id || name}>
    <input type="checkbox" id={id || name} name={name} checked={!!checked} onChange={(e) => onChange && onChange(e.target.checked)} />
    <span className="sx-toggle-track"><span className="sx-toggle-thumb" /></span>
    <span>
      <span className="sx-toggle-label">{label}</span>
      {hint && <span className="sx-toggle-hint">{hint}</span>}
    </span>
  </label>
);

export const Status = ({ tone = "info", icon, title, children }) => (
  <div className={`sx-status is-${tone}`} role={tone === "bad" ? "alert" : undefined}>
    {icon}
    <div>
      {title && <div className="sx-status-title">{title}</div>}
      {children && <div className="sx-status-body">{children}</div>}
    </div>
  </div>
);

export const money = (value) => {
  const n = Number(String(value === undefined || value === null ? "" : value).replace(/[$,]/g, ""));
  if (!Number.isFinite(n)) return "$0.00";
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
};
