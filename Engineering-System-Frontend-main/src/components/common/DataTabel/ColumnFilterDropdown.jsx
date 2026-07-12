import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import {
  autoUpdate,
  FloatingPortal,
  flip,
  offset,
  shift,
  size,
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
  useRole,
} from "@floating-ui/react";
import { useQuery } from "@tanstack/react-query";
import { FaCheck, FaFilter, FaXmark } from "react-icons/fa6";
import { getColumnSuggestions } from "../../../api/tableFilterAPI";
import useDebouncedValue from "../../../hooks/useDebouncedValue";
import { ImSpinner2 } from "react-icons/im";

const normalizeOption = (value) => {
  if (value === null || value === undefined) return null;
  if (typeof value === "object") {
    const optionValue = value.value ?? value.id ?? "";
    const optionLabel = value.label ?? String(optionValue);
    const normalizedValue = String(optionValue).trim();
    if (!normalizedValue) return null;
    return { value: normalizedValue, label: String(optionLabel).trim() || normalizedValue };
  }

  const normalizedValue = String(value).trim();
  if (!normalizedValue) return null;
  return { value: normalizedValue, label: normalizedValue };
};

const normalizeOptions = (values = []) => {
  const optionMap = new Map();
  values.forEach((value) => {
    const option = normalizeOption(value);
    if (!option) return;
    const existing = optionMap.get(option.value);
    if (!existing || (existing.label === existing.value && option.label !== option.value)) {
      optionMap.set(option.value, option);
    }
  });
  return Array.from(optionMap.values());
};

const unwrapSuggestionResponse = (response) => {
  if (Array.isArray(response)) {
    return { values: response, mapped: true };
  }

  if (Array.isArray(response?.values)) {
    return {
      values: response.values,
      mapped: response.mapped ?? response.isMapped ?? true,
    };
  }

  // Handle our suggestions API format: { options: [...], success: true }
  if (Array.isArray(response?.options)) {
    return {
      values: response.options,
      mapped: true,
    };
  }

  if (Array.isArray(response?.data)) {
    return {
      values: response.data,
      mapped: response.mapped ?? response.isMapped ?? true,
    };
  }

  return { values: [], mapped: response?.mapped ?? response?.isMapped ?? true };
};


const filterOptionsBySearch = (options, search) => {
  const normalizedSearch = search.trim().toLowerCase();
  if (!normalizedSearch) return options;
  return options.filter((option) =>
    `${option.label} ${option.value}`.toLowerCase().includes(normalizedSearch),
  );
};

const mergeOptions = (...optionGroups) => {
  const optionMap = new Map();
  optionGroups.flat().forEach((option) => {
    if (!option) return;
    const existing = optionMap.get(option.value);
    if (!existing || (existing.label === existing.value && option.label !== option.value)) {
      optionMap.set(option.value, option);
    }
  });
  return Array.from(optionMap.values());
};

export default function ColumnFilterDropdown({
  column,
  values = [],
  activeFilters = [],
  onFilterChange,
  useServerSuggestions = false,
  suggestionLimit = 10,
  fetchSuggestions,
  formatOptionLabel,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [draftSelectedValues, setDraftSelectedValues] = useState(() =>
    Array.isArray(activeFilters) ? activeFilters.map(String) : [],
  );
  const selectedValues = draftSelectedValues;
  const selectedSet = useMemo(() => new Set(selectedValues), [selectedValues]);
  const [search, setSearch] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const optionRefs = useRef([]);
  const debouncedSearch = useDebouncedValue(search, 400);
  const searchFieldId = `column-filter-search-${column}`;
  const localOptions = useMemo(() => normalizeOptions(values), [values]);
  const localLabelByValue = useMemo(
    () => new Map(localOptions.map((option) => [option.value, option.label])),
    [localOptions],
  );

  useEffect(() => {
    setDraftSelectedValues(Array.isArray(activeFilters) ? activeFilters.map(String) : []);
  }, [activeFilters]);

  // Floating UI setup
  const { refs, floatingStyles, context, update } = useFloating({
    open: isOpen,
    onOpenChange: setIsOpen,
    placement: "bottom-end",
    strategy: "fixed",
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(8),
      flip({ fallbackAxisSideDirection: "end" }),
      shift({ padding: 8 }),
      size({
        apply({ elements, rects }) {
          Object.assign(elements.floating.style, {
            minWidth: `${Math.max(rects.reference.width, 240)}px`,
            maxWidth: "min(92vw, 360px)",
            maxHeight: "min(70vh, 400px)",
          });
        },
      }),
    ],
  });

  const click = useClick(context);
  const dismiss = useDismiss(context);
  const role = useRole(context, { role: "dialog" });
  const { getReferenceProps, getFloatingProps } = useInteractions([
    click,
    dismiss,
    role,
  ]);

  // Ensure position updates when open or content changes
  useEffect(() => {
    if (isOpen) {
      // Force a position update after the dropdown renders
      requestAnimationFrame(() => update?.());
    }
  }, [isOpen, update]);

  // Re-fetch suggestions when dropdown opens (if server-side)
  const {
    data: suggestionResult = { values: [], mapped: true },
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ["column-filter-suggestions", column, debouncedSearch, suggestionLimit],
    queryFn: async () => {
      const response = fetchSuggestions
        ? await fetchSuggestions({
            column,
            search: debouncedSearch,
            limit: suggestionLimit,
          })
        : await getColumnSuggestions({
            columnName: column,
            search: debouncedSearch,
            limit: suggestionLimit,
          });
      return unwrapSuggestionResponse(response);
    },
    enabled: isOpen && useServerSuggestions,
    staleTime: 60_000,
    retry: false,
  });

  const normalizedRemoteOptions = useMemo(
    () =>
      normalizeOptions(suggestionResult.values).map((option) => {
        const localLabel = localLabelByValue.get(option.value);
        if (localLabel) {
          return { ...option, label: localLabel };
        }
        if (typeof formatOptionLabel === "function") {
          const formattedLabel = formatOptionLabel(option.value, option);
          const normalizedLabel =
            formattedLabel === null || formattedLabel === undefined
              ? ""
              : String(formattedLabel).trim();
          if (normalizedLabel) {
            return { ...option, label: normalizedLabel };
          }
        }
        return option;
      }),
    [formatOptionLabel, localLabelByValue, suggestionResult.values],
  );

  const filteredOptions = useMemo(() => {
    const localMatches = filterOptionsBySearch(localOptions, search);
    const canUseRemote = useServerSuggestions && !error && suggestionResult.mapped !== false;
    if (!canUseRemote) return localMatches;
    return mergeOptions(normalizedRemoteOptions, localMatches).slice(0, 200);
  }, [error, localOptions, normalizedRemoteOptions, search, suggestionResult.mapped, useServerSuggestions]);

  const hasActiveFilters = selectedValues.length > 0;
  const allFilteredSelected =
    filteredOptions.length > 0 &&
    filteredOptions.every((option) => selectedSet.has(option.value));

  // Reset search and active index when dropdown closes
  useEffect(() => {
    if (!isOpen) {
      setSearch("");
      setActiveIndex(0);
      optionRefs.current = [];
    }
  }, [isOpen]);

  // Update active index when filtered options change
  useEffect(() => {
    if (!isOpen) return;
    setActiveIndex((prev) =>
      filteredOptions.length === 0
        ? 0
        : Math.min(Math.max(prev, 0), filteredOptions.length - 1),
    );
  }, [filteredOptions, isOpen]);

  const toggleValue = useCallback(
    (value) => {
      const next = new Set(selectedValues);
      if (next.has(value)) next.delete(value);
      else next.add(value);

      const nextValues = Array.from(next);
      setDraftSelectedValues(nextValues);
      onFilterChange(column, nextValues);
    },
    [selectedValues, column, onFilterChange],
  );

  const handleSelectAll = useCallback(() => {
    const merged = new Set([...selectedValues, ...filteredOptions.map((opt) => opt.value)]);
    const nextValues = Array.from(merged);
    setDraftSelectedValues(nextValues);
    onFilterChange(column, nextValues);
  }, [selectedValues, filteredOptions, column, onFilterChange]);

  const handleClearAll = useCallback(() => {
    setDraftSelectedValues([]);
    onFilterChange(column, []);
  }, [column, onFilterChange]);

  const handleListKeyDown = useCallback(
    (event) => {
      if (!isOpen) return;
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((prev) =>
          filteredOptions.length ? (prev + 1) % filteredOptions.length : 0,
        );
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((prev) =>
          filteredOptions.length
            ? (prev - 1 + filteredOptions.length) % filteredOptions.length
            : 0,
        );
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        const option = filteredOptions[activeIndex];
        if (option) toggleValue(option.value);
      } else if (event.key === "Escape") {
        setIsOpen(false);
        refs.reference.current?.focus();
      }
    },
    [isOpen, filteredOptions, activeIndex, toggleValue, refs],
  );

  // Scroll active option into view
  useEffect(() => {
    if (!isOpen || !optionRefs.current[activeIndex]) return;
    optionRefs.current[activeIndex].scrollIntoView({ block: "nearest" });
  }, [activeIndex, isOpen]);

  // Handle 429 retry logic
  useEffect(() => {
    if (!isOpen || !useServerSuggestions) return;
    if (error?.status !== 429) return;
    if (!search.trim()) return;

    const retryDelay = Math.max(error?.retryAfterMs || 2000, 2000);
    const timeoutId = window.setTimeout(() => {
      refetch();
    }, retryDelay);

    return () => window.clearTimeout(timeoutId);
  }, [error, isOpen, refetch, search, useServerSuggestions]);

  return (
    <div className="relative inline-flex items-center">
        <button
          type="button"
          ref={refs.setReference}
          aria-label={`فلترة عمود ${column}`}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          className={`relative inline-flex h-6 w-6 items-center justify-center rounded border border-white/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
            hasActiveFilters ? "bg-white text-primary-700" : "text-white hover:bg-white/15"
          }`}
          data-column-filter-trigger="true"
          {...getReferenceProps({
            onClick: (e) => {
              e.stopPropagation();
            },
          })}
        >
        <FaFilter size={12} />
        {hasActiveFilters && (
          <span className="absolute -right-1.5 -top-1.5 min-w-4 rounded-full bg-red-500 px-1 text-[10px] font-bold leading-4 text-white">
            {selectedValues.length}
          </span>
        )}
      </button>

      {isOpen && (
        <FloatingPortal>
          <div
            ref={refs.setFloating}
            style={floatingStyles}
            data-column-filter-dropdown="true"
            className="z-[9999] rounded-md border border-gray-200 bg-white p-2 shadow-xl"
            {...getFloatingProps({
              onClick: (e) => e.stopPropagation(),
              onKeyDown: handleListKeyDown,
            })}
          >
            <div className="mb-2 flex items-center gap-2">
              <label htmlFor={searchFieldId} className="sr-only">
                بحث في خيارات التصفية لـ {column}
              </label>
              <input
                autoFocus
                id={searchFieldId}
                name={searchFieldId}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث..."
                className="h-8 w-full rounded border border-gray-300 px-2 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="inline-flex h-7 w-7 items-center justify-center rounded border border-gray-200 text-gray-500 hover:bg-gray-50"
                  aria-label="مسح البحث"
                >
                  <FaXmark size={12} />
                </button>
              )}
            </div>

            <div className="mb-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleSelectAll}
                disabled={allFilteredSelected || filteredOptions.length === 0}
                className="rounded border border-gray-300 px-2 py-1 text-[11px] font-medium text-gray-700 disabled:cursor-not-allowed disabled:opacity-40 hover:bg-gray-50"
              >
                تحديد الكل
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                disabled={!hasActiveFilters}
                className="rounded border border-gray-300 px-2 py-1 text-[11px] font-medium text-gray-700 disabled:cursor-not-allowed disabled:opacity-40 hover:bg-gray-50"
              >
                مسح الكل
              </button>
            </div>

            {isFetching && (
              <div className="mb-2 flex items-center gap-2 rounded border border-gray-100 px-3 py-2 text-xs text-gray-500">
                <ImSpinner2 className="animate-spin" size={12} />
                <span>جاري تحميل الخيارات...</span>
              </div>
            )}

            {error?.status === 429 && (
              <div className="mb-2 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
                تم إرسال عدد كبير من الطلبات، يرجى الانتظار قليلاً.
              </div>
            )}

            <ul
              role="listbox"
              aria-multiselectable="true"
              className="max-h-56 overflow-auto rounded border border-gray-100"
            >
              {!isFetching && filteredOptions.length === 0 ? (
                <li className="px-3 py-2 text-xs text-gray-500">لا توجد نتائج</li>
              ) : (
                filteredOptions.map((option, index) => {
                  const isChecked = selectedSet.has(option.value);
                  const isActive = index === activeIndex;
                  const checkboxId = `column-filter-${column}-${String(option.value).replace(/\s+/g, "-")}`;
                  return (
                    <li
                      key={`${column}-${option.value}`}
                      ref={(el) => (optionRefs.current[index] = el)}
                      role="option"
                      aria-selected={isChecked}
                      className={`border-b border-gray-100 last:border-b-0 ${
                        isActive ? "bg-primary-50" : ""
                      }`}
                    >
                      <label
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleValue(option.value);
                        }}
                        className="flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50"
                      >
                        <span className="truncate">{option.label}</span>
                        <span className="inline-flex items-center gap-1">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            readOnly
                            className="h-3.5 w-3.5 cursor-pointer"
                          />
                          {isChecked && <FaCheck className="text-primary-700" size={10} />}
                        </span>
                      </label>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        </FloatingPortal>
      )}
    </div>
  );
}
