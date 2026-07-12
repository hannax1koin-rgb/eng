import React, { forwardRef } from "react";

const ProcurementNameInput = forwardRef(
  (
    {
      label = "اسم طلب التدبير",
      value = "",
      onChange,
      error,
      required = false,
      disabled = false,
      id,
      ...props
    },
    ref,
  ) => {
    const fieldId = id || `procurement-name-${Math.random().toString(36).substr(2, 9)}`;

    return (
      <div className="mb-2">
        <div className="relative">
          <input
            ref={ref}
            type="text"
            id={fieldId}
            value={value ?? ""}
            onChange={(e) => onChange?.(e.target.value)}
            disabled={disabled}
            className={`block px-2.5 pb-2.5 pt-4 w-full text-sm text-heading bg-transparent rounded-lg border appearance-none focus:outline-none focus:ring-0 peer
            ${error ? "border-red-500 focus:border-red-500" : "focus:border-primary-500"}
            ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
            placeholder=" "
            {...props}
          />

          <label
            htmlFor={fieldId}
            className={`absolute text-sm duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-left bg-background px-2
            peer-placeholder-shown:scale-100 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:top-1/2
            peer-focus:top-2 peer-focus:scale-75 peer-focus:-translate-y-4 start-2
            ${error ? "text-red-500" : "text-body peer-focus:text-primary-500"}`}
          >
            {label}
            {required && <span className="text-red-500">*</span>}
          </label>
        </div>

        {error && (
          <p className="text-red-500 text-xs mt-2">
            {typeof error === "string" ? error : error.message}
          </p>
        )}
      </div>
    );
  },
);

export default ProcurementNameInput;