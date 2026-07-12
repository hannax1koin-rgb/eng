import { useState, useEffect, useRef } from "react";
import { useFloating, offset, flip, shift, autoUpdate } from "@floating-ui/react";

/**
 * ColumnFilterPopup Component - Replaces ColumnFilter
 * A floating popup for filtering table columns
 * 
 * @param {Object} props
 * @param {Object} props.column - TanStack Table column object
 * @param {Function} props.onClose - Callback to close the popup
 */
const ColumnFilterPopup = ({ column, onClose }) => {
  const filterType = column.columnDef.meta?.filterType;
  const options = column.columnDef.meta?.options || [];
  const currentValue = column.getFilterValue();

  // State for different filter types
  const [textValue, setTextValue] = useState(
    filterType === "text" || filterType === "select" ? currentValue || "" : ""
  );
  const [dateStart, setDateStart] = useState(
    filterType === "date" && currentValue?.start ? currentValue.start : ""
  );
  const [dateEnd, setDateEnd] = useState(
    filterType === "date" && currentValue?.end ? currentValue.end : ""
  );
  const [numberMin, setNumberMin] = useState(
    filterType === "number" && currentValue?.min !== undefined ? currentValue.min : ""
  );
  const [numberMax, setNumberMax] = useState(
    filterType === "number" && currentValue?.max !== undefined ? currentValue.max : ""
  );

  const popupRef = useRef(null);

  // Floating UI setup
  const { refs, floatingStyles } = useFloating({
    placement: "bottom-start",
    middleware: [offset(10), flip(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (popupRef.current && !popupRef.current.contains(event.target)) {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  // Close on Escape key
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  const handleApply = () => {
    let filterValue;

    switch (filterType) {
      case "text":
      case "select":
        filterValue = textValue.trim() || undefined;
        break;
      case "date":
        if (dateStart || dateEnd) {
          filterValue = {
            start: dateStart || undefined,
            end: dateEnd || undefined,
          };
        } else {
          filterValue = undefined;
        }
        break;
      case "number":
        if (numberMin !== "" || numberMax !== "") {
          filterValue = {
            min: numberMin !== "" ? Number(numberMin) : undefined,
            max: numberMax !== "" ? Number(numberMax) : undefined,
          };
        } else {
          filterValue = undefined;
        }
        break;
      default:
        filterValue = undefined;
    }

    column.setFilterValue(filterValue);
    onClose();
  };

  const handleClear = () => {
    column.setFilterValue(undefined);
    onClose();
  };

  const renderFilterInput = () => {
    switch (filterType) {
      case "text":
        return (
          <input
            type="text"
            value={textValue}
            onChange={(e) => setTextValue(e.target.value)}
            placeholder="ادخل النص للبحث..."
            className="w-full px-3 py-2 border border-primary-200 rounded-lg text-sm bg-base focus:outline-none focus:border-primary-500 transition-colors"
            autoFocus
          />
        );

      case "select":
        return (
          <select
            value={textValue}
            onChange={(e) => setTextValue(e.target.value)}
            className="w-full px-3 py-2 border border-primary-200 rounded-lg text-sm bg-base focus:outline-none focus:border-primary-500 transition-colors"
            autoFocus
          >
            <option value="">اختر...</option>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        );

      case "date":
        return (
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-primary-600 mb-1">من تاريخ</label>
              <input
                type="date"
                value={dateStart}
                onChange={(e) => setDateStart(e.target.value)}
                className="w-full px-3 py-2 border border-primary-200 rounded-lg text-sm bg-base focus:outline-none focus:border-primary-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs text-primary-600 mb-1">إلى تاريخ</label>
              <input
                type="date"
                value={dateEnd}
                onChange={(e) => setDateEnd(e.target.value)}
                className="w-full px-3 py-2 border border-primary-200 rounded-lg text-sm bg-base focus:outline-none focus:border-primary-500 transition-colors"
              />
            </div>
          </div>
        );

      case "number":
        return (
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-primary-600 mb-1">الحد الأدنى</label>
              <input
                type="number"
                value={numberMin}
                onChange={(e) => setNumberMin(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 border border-primary-200 rounded-lg text-sm bg-base focus:outline-none focus:border-primary-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs text-primary-600 mb-1">الحد الأقصى</label>
              <input
                type="number"
                value={numberMax}
                onChange={(e) => setNumberMax(e.target.value)}
                placeholder="9999"
                className="w-full px-3 py-2 border border-primary-200 rounded-lg text-sm bg-base focus:outline-none focus:border-primary-500 transition-colors"
              />
            </div>
          </div>
        );

      default:
        return <div className="text-sm text-primary-500">نوع الفلتر غير مدعوم</div>;
    }
  };

  return (
    <div
      ref={(node) => {
        refs.setFloating(node);
        popupRef.current = node;
      }}
      style={floatingStyles}
      className="bg-base border border-primary-200 rounded-xl shadow-xl p-4 w-72 z-[9999]"
    >
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-foreground mb-3">
          تصفية: {column.columnDef.header}
        </h3>
        {renderFilterInput()}
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2">
        <button
          onClick={handleApply}
          className="flex-1 bg-primary-500 text-primary-content-500 py-2 rounded-lg text-sm font-semibold hover:bg-primary-600 transition-colors"
        >
          تطبيق
        </button>
        <button
          onClick={handleClear}
          className="flex-1 border border-primary-200 py-2 rounded-lg text-sm hover:bg-primary-50 transition-colors"
        >
          مسح
        </button>
      </div>
    </div>
  );
};

export default ColumnFilterPopup;
