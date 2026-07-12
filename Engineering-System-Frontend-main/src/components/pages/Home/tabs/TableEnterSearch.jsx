import React, { useEffect, useMemo, useRef } from "react";

export default function TableEnterSearch({
  value,
  onChange,
  placeholder = "بحث...",
  storageKey,
}) {
  const hasRestoredSearchRef = useRef(false);
  const resolvedStorageKey = useMemo(() => {
    if (storageKey) return storageKey;
    const route = typeof window !== "undefined" ? window.location.pathname : "home";
    return `table_enter_search_${route}_${placeholder}`;
  }, [placeholder, storageKey]);

  useEffect(() => {
    if (hasRestoredSearchRef.current) return;
    hasRestoredSearchRef.current = true;
    try {
      const saved = localStorage.getItem(resolvedStorageKey);
      if (saved !== null && saved !== value) onChange(saved);
    } catch {
      // Ignore storage access errors.
    }
  }, [onChange, resolvedStorageKey, value]);

  useEffect(() => {
    try {
      localStorage.setItem(resolvedStorageKey, value || "");
    } catch {
      // Ignore storage access errors.
    }
  }, [resolvedStorageKey, value]);

  return (
    <div className="mb-4 flex flex-col sm:flex-row gap-2" data-print-hide>
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full sm:max-w-md h-10 px-3 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
      />
    </div>
  );
}
