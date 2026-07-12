export function serializeColumnFilters(columnFilters) {
  return columnFilters.reduce((acc, f) => {
    if (f.value === null || f.value === undefined || f.value === "") return acc;
    const v = f.value;

    // Date range: { start, end }
    if (typeof v === "object" && ("start" in v || "end" in v)) {
      if (v.start || v.end) {
        acc[f.id] = { mode: "range", value: { start: v.start, end: v.end } };
      }
      return acc;
    }

    // Number range: { min, max }
    if (typeof v === "object" && ("min" in v || "max" in v)) {
      if (v.min !== undefined || v.max !== undefined) {
        acc[f.id] = { mode: "range", value: { min: v.min, max: v.max } };
      }
      return acc;
    }

    // Multi-select values
    if (Array.isArray(v)) {
      if (v.length > 0) {
        acc[f.id] = { mode: "in", value: v };
      }
      return acc;
    }

    // Plain string or number (text, select, enum)
    acc[f.id] = v;
    return acc;
  }, {});
}
