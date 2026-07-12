// MultiSelectColumnFilter.jsx
import React, { useEffect, useRef, useState } from "react";
import { FaTimes } from "react-icons/fa";
import Button from "../../ui/Button/Button";

export default function MultiSelectColumnFilter({ column, onClose, options = [] }) {
  const currentFilter = column.getFilterValue() || [];
  const [selectedValues, setSelectedValues] = useState(currentFilter);
  const containerRef = useRef(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [onClose]);

  const handleToggle = (value) => {
    setSelectedValues((prev) => {
      if (prev.includes(value)) {
        return prev.filter((v) => v !== value);
      } else {
        return [...prev, value];
      }
    });
  };

  const handleSelectAll = () => {
    setSelectedValues(options);
  };

  const handleDeselectAll = () => {
    setSelectedValues([]);
  };

  const handleApply = () => {
    column.setFilterValue(selectedValues.length > 0 ? selectedValues : undefined);
    onClose();
  };

  const handleClear = () => {
    setSelectedValues([]);
    column.setFilterValue(undefined);
    onClose();
  };

  return (
    <div
      ref={containerRef}
      className={`
        w-80 min-w-[18rem] max-w-[24rem]
        bg-primary-50 dark:bg-primary-800
        border border-primary-500 dark:border-primary-600
        rounded-lg shadow-xl p-4
        text-primary-content-50 dark:text-primary-content-800
        z-50
      `}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-medium">تصفية حسب: {column.columnDef.header}</h3>
        <button
          onClick={onClose}
          className="text-muted-foreground hover:text-foreground p-1 rounded hover:bg-accent transition-colors"
          aria-label="إغلاق"
        >
          <FaTimes className="w-5 h-5" />
        </button>
      </div>

      <div className="space-y-4 text-start">
        {/* Select/Deselect All Buttons */}
        <div className="flex gap-2 text-xs">
          <button
            type="button"
            onClick={handleSelectAll}
            className="px-3 py-1 bg-primary-100 dark:bg-primary-700 rounded hover:bg-primary-200 dark:hover:bg-primary-600 transition-colors"
          >
            اختر الكل
          </button>
          <button
            type="button"
            onClick={handleDeselectAll}
            className="px-3 py-1 bg-primary-100 dark:bg-primary-700 rounded hover:bg-primary-200 dark:hover:bg-primary-600 transition-colors"
          >
            إلغاء الكل
          </button>
        </div>

        {/* Options List */}
        <div className="max-h-64 overflow-y-auto space-y-2">
          {options.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              لا توجد خيارات متاحة
            </p>
          ) : (
            options.map((option) => (
              <label
                key={option}
                className="flex items-center gap-3 p-2 rounded hover:bg-primary-100 dark:hover:bg-primary-700 cursor-pointer transition-colors"
              >
                <input
                  type="checkbox"
                  checked={selectedValues.includes(option)}
                  onChange={() => handleToggle(option)}
                  className="w-4 h-4 text-primary-500 rounded border-border focus:ring-primary-500 cursor-pointer"
                />
                <span className="text-sm flex-1">{option}</span>
              </label>
            ))
          )}
        </div>

        {/* Selected Count */}
        {selectedValues.length > 0 && (
          <div className="text-xs text-muted-foreground">
            محدد: {selectedValues.length} من {options.length}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3 justify-end pt-4 border-t border-border">
          <Button variant="outline" size="sm" onClick={handleClear}>
            مسح
          </Button>
          <Button size="sm" onClick={handleApply}>
            تطبيق
          </Button>
        </div>
      </div>
    </div>
  );
}