/**
 * FormField Component
 * Reusable form field wrapper with label, validation, and error display
 */

import React from "react";

export default function FormField({
  label,
  required = false,
  error = null,
  hint = null,
  children,
  className = "",
}) {
  return (
    <div className={`block ${className}`}>
      {label && (
        <label className="mb-2 block text-sm font-bold text-slate-700">
          {label}
          {required && <span className="text-red-500"> *</span>}
        </label>
      )}
      
      {children}
      
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
