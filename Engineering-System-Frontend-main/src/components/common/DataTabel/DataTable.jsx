import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useQuery } from "@tanstack/react-query";
import { cn } from "../../../lib/utils";
import { BsArrowDown, BsArrowUp } from "react-icons/bs";
import { FaAngleLeft, FaAngleRight, FaArrowsUpDown, FaX } from "react-icons/fa6";
import AppSelect from "../../ui/AppSelect/AppSelect";
import { ThreeDot } from "react-loading-indicators";
import ColumnFilterDropdown from "./ColumnFilterDropdown";
import ColumnSelector from "../ColumnSelector/ColumnSelector";
import { buildColumnPreferenceKey, resolveUserOrDeviceId, toEnglishDigits } from "../../../utils/tablePreferences";
import { getFilterOptionRows } from "../../../api/tableFilterAPI";

const HEADER_BG = "var(--color-primary-700, #1e40af)";
const ROW_EVEN_BG = "var(--color-primary-50, #eff6ff)";

const normalizeFilterValue = (rawValue) => {
  if (rawValue === null || rawValue === undefined) return null;
  if (typeof rawValue === "string" || typeof rawValue === "number" || typeof rawValue === "boolean") {
    const normalized = String(rawValue).trim();
    return normalized || null;
  }
  if (typeof rawValue === "object") {
    const candidate =
      rawValue.label ??
      rawValue.name ??
      rawValue.companyName ??
      rawValue.fullNameArabic ??
      rawValue.value;
    if (candidate === null || candidate === undefined) return null;
    const normalized = String(candidate).trim();
    return normalized || null;
  }
  return null;
};

const extractRenderedText = (node, seen = new WeakSet()) => {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) {
    return node
      .map((item) => extractRenderedText(item, seen))
      .filter(Boolean)
      .join(" ")
      .trim();
  }

  if (React.isValidElement(node)) {
    const childrenText = extractRenderedText(node.props?.children, seen);
    const accessibleText = extractRenderedText(
      node.props?.["aria-label"] ?? node.props?.title ?? node.props?.alt,
      seen,
    );
    return [childrenText, accessibleText].filter(Boolean).join(" ").trim();
  }

  if (typeof node === "object") {
    if (seen.has(node)) return "";
    seen.add(node);
    const candidate =
      node.label ??
      node.name ??
      node.companyName ??
      node.fullNameArabic ??
      node.value;
    return normalizeFilterValue(candidate) || "";
  }

  return "";
};

const extractFilterValues = (rawValue) => {
  if (Array.isArray(rawValue)) {
    return rawValue.map(normalizeFilterValue).filter(Boolean);
  }
  const normalized = normalizeFilterValue(rawValue);
  return normalized ? [normalized] : [];
};

const getValueByPath = (row, path) => {
  if (!row || typeof path !== "string" || !path.includes(".")) return row?.[path];
  return path.split(".").reduce((value, key) => value?.[key], row);
};

const resolveColumnRawValue = (row, columnDefinition, columnId) => {
  const filterValue = columnDefinition?.meta?.filterValue;
  if (typeof filterValue === "function") return filterValue(row);
  if (typeof columnDefinition?.accessorFn === "function") return columnDefinition.accessorFn(row);
  if (columnDefinition?.accessorKey) return getValueByPath(row, columnDefinition.accessorKey);
  return getValueByPath(row, columnId) ?? row?.[columnId];
};

const buildCellPreviewContext = (row, columnDefinition, columnId, rawValue) => ({
  row: {
    original: row,
    index: 0,
    getValue: (id = columnId) =>
      id === columnId
        ? rawValue
        : getValueByPath(row, id) ?? row?.[id],
  },
  getValue: () => rawValue,
  column: {
    id: columnId,
    columnDef: columnDefinition,
  },
  cell: {
    id: `${columnId}-filter-option-preview`,
  },
  table: {},
});

const resolveColumnDisplayValue = (row, columnDefinition, columnId, rawValue) => {
  const filterLabel = columnDefinition?.meta?.filterLabel;
  if (typeof filterLabel === "function") {
    return filterLabel(row, rawValue);
  }
  if (typeof filterLabel === "string") {
    return getValueByPath(row, filterLabel);
  }

  if (typeof columnDefinition?.cell === "function" && filterLabel !== false) {
    try {
      const rendered = columnDefinition.cell(
        buildCellPreviewContext(row, columnDefinition, columnId, rawValue),
      );
      const renderedText = extractRenderedText(rendered);
      if (renderedText) return renderedText;
    } catch {
      // Some custom cells need a full TanStack context; raw values still keep filters usable.
    }
  }

  return rawValue;
};

const normalizeFilterOption = (value, label = value) => {
  const optionValue = normalizeFilterValue(value);
  if (!optionValue) return null;
  const optionLabel = normalizeFilterValue(label) || optionValue;
  return {
    value: optionValue,
    label: optionLabel,
  };
};

const extractFilterOptions = (row, columnDefinition, columnId) => {
  const rawValue = resolveColumnRawValue(row, columnDefinition, columnId);
  const displayValue = resolveColumnDisplayValue(row, columnDefinition, columnId, rawValue);
  const rawValues = Array.isArray(rawValue) ? rawValue : [rawValue];
  const displayValues = Array.isArray(displayValue) ? displayValue : [];

  return rawValues
    .map((value, index) => normalizeFilterOption(value, displayValues[index] ?? displayValue ?? value))
    .filter(Boolean);
};

const mergeFilterOption = (optionMap, option) => {
  if (!option) return;
  const existing = optionMap.get(option.value);
  if (!existing || (existing.label === existing.value && option.label !== option.value)) {
    optionMap.set(option.value, option);
  }
};

const normalizeFilterOptionInput = (option) => {
  if (option === null || option === undefined) return null;
  if (typeof option === "object") {
    return normalizeFilterOption(option.value ?? option.id, option.label ?? option.value ?? option.id);
  }
  return normalizeFilterOption(option, option);
};

const filterMatchesColumn = (row, columnDefinition, columnId, filterValue) => {
  if (Array.isArray(filterValue) && filterValue.length === 0) return true;
  if (!Array.isArray(filterValue) && String(filterValue ?? "").trim() === "") return true;

  const rowValues = extractFilterValues(resolveColumnRawValue(row, columnDefinition, columnId));
  if (Array.isArray(filterValue)) {
    const selectedValues = filterValue.map(String);
    return rowValues.some((value) => selectedValues.includes(String(value)));
  }

  const needle = String(filterValue).trim().toLowerCase();
  return rowValues.some((value) => String(value).toLowerCase().includes(needle));
};

const collectSearchText = (value, seen = new WeakSet()) => {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map((item) => collectSearchText(item, seen)).join(" ");
  if (typeof value === "object") {
    if (seen.has(value)) return "";
    seen.add(value);
    return Object.values(value).map((item) => collectSearchText(item, seen)).join(" ");
  }
  return "";
};

const buildRowSearchText = (row, columnIds) => {
  const columnText = columnIds
    .map((columnId) => collectSearchText(getValueByPath(row, columnId) ?? row?.[columnId]))
    .join(" ");
  return `${columnText} ${collectSearchText(row)}`;
};

const ColumnFilterInput = memo(function ColumnFilterInput({
  columnId,
  value,
  filterType,
  options,
  onChange,
}) {
  const handleChange = useCallback(
    (event) => {
      onChange(columnId, event.target.value);
    },
    [columnId, onChange],
  );

  if (filterType === "select") {
    const fieldId = `column-filter-${columnId}`;
    return (
      <select
        id={fieldId}
        name={fieldId}
        aria-label={`Filter ${columnId}`}
        value={value ?? ""}
        onChange={handleChange}
        className="w-full h-7 px-2 text-xs border border-white/50 rounded-sm bg-white text-foreground focus:outline-none focus:ring-1 focus:ring-white"
      >
        <option value="">الكل</option>
        {(options || []).map((option) => {
          const optionValue = option?.value ?? "";
          const optionLabel = option?.label ?? String(optionValue);
          return (
            <option key={String(optionValue)} value={optionValue}>
              {optionLabel}
            </option>
          );
        })}
      </select>
    );
  }

  const fieldId = `column-filter-${columnId}`;
  return (
    <input
      id={fieldId}
      name={fieldId}
      aria-label={`Filter ${columnId}`}
      type={filterType === "number" ? "number" : "text"}
      value={value ?? ""}
      onChange={handleChange}
      placeholder="فلترة..."
      className="w-full h-7 px-2 text-xs border border-white/50 rounded-sm bg-white text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-white"
    />
  );
});

export default function DataTable({
  data = [],
  columns = [],
  loading = false,
  pageCount = 1,
  totalRecords = 0,
  pageIndex = 0,
  pageSize = 10,
  sorting = [],
  columnFilters = [],
  columnVisibility = {},
  onPageChange,
  onPageSizeChange,
  onSortingChange,
  onSearch,
  globalFilter,
  onGlobalFilterChange,
  onColumnFiltersChange,
  onColumnVisibilityChange,
  enableFooter = false,
  columnFilterMode = "inline",
  filterOptionRows,
  disableServerSuggestions = false,
  fetchColumnSuggestions,
  fetchFilterOptionRows,
  disableBackendFilterOptionRows = false,
  backendFilterOptionRowsLimit = 0,
  highlightFirstRow = false,
  enableRowSelection = false,
  rowSelection = {},
  onRowSelectionChange,
  tableName = "main",
  routeSlug,
  showTableToolbar = true,
  searchPlaceholder = "بحث...",
}) {
  const [isColumnSelectorOpen, setIsColumnSelectorOpen] = useState(false);
  const tableRoute = useMemo(
    () => routeSlug || (typeof window !== "undefined" ? window.location.pathname : "unknown_route"),
    [routeSlug],
  );
  const searchStorageKey = useMemo(() => {
    return `search_${tableRoute}_${tableName}`;
  }, [tableRoute, tableName]);

  const { data: backendFilterOptionRowsResult = { rows: [], mapped: false } } = useQuery({
    queryKey: [
      "data-table-filter-option-rows",
      tableRoute,
      tableName,
      backendFilterOptionRowsLimit,
      Boolean(fetchFilterOptionRows),
    ],
    queryFn: () =>
      typeof fetchFilterOptionRows === "function"
        ? fetchFilterOptionRows({ pathname: tableRoute, limit: backendFilterOptionRowsLimit })
        : getFilterOptionRows({ pathname: tableRoute, limit: backendFilterOptionRowsLimit }),
    enabled:
      columnFilterMode === "dropdown" &&
      !disableBackendFilterOptionRows &&
      typeof fetchColumnSuggestions !== "function",
    staleTime: 5 * 60_000,
    retry: false,
  });

  const backendFilterOptionRows = useMemo(() => {
    if (Array.isArray(backendFilterOptionRowsResult)) return backendFilterOptionRowsResult;
    if (Array.isArray(backendFilterOptionRowsResult?.rows)) return backendFilterOptionRowsResult.rows;
    if (Array.isArray(backendFilterOptionRowsResult?.data)) return backendFilterOptionRowsResult.data;
    return [];
  }, [backendFilterOptionRowsResult]);

  const [internalPageIndex, setInternalPageIndex] = useState(pageIndex);
  const [internalPageSize, setInternalPageSize] = useState(pageSize);

  useEffect(() => { setInternalPageIndex(pageIndex); }, [pageIndex]);
  useEffect(() => { setInternalPageSize(pageSize); }, [pageSize]);

  const activePageIndex = onPageChange ? pageIndex : internalPageIndex;
  const activePageSize = onPageSizeChange ? pageSize : internalPageSize;

  const handlePageChange = useCallback((newPageIndex) => {
    if (onPageChange) {
      onPageChange(newPageIndex);
    } else {
      setInternalPageIndex(newPageIndex);
    }
  }, [onPageChange]);

  const handlePageSizeChange = useCallback((newPageSize) => {
    if (onPageSizeChange) {
      onPageSizeChange(newPageSize);
      onPageChange?.(0);
    } else {
      setInternalPageSize(newPageSize);
      setInternalPageIndex(0);
    }
  }, [onPageSizeChange, onPageChange]);

  const isManualPagination = !!onPageChange;
  const [searchInputValue, setSearchInputValue] = useState(() => {
    try { return localStorage.getItem(searchStorageKey) || ""; } catch { return ""; }
  });
  const [searchText, setSearchText] = useState(() => {
    try { return localStorage.getItem(searchStorageKey) || ""; } catch { return ""; }
  });
  const hasLoadedColumnPrefsRef = useRef(false);
  const [localFilterValues, setLocalFilterValues] = useState(() =>
    Object.fromEntries(
      (columnFilters || []).map((filter) => [filter.id, filter.value ?? (columnFilterMode === "dropdown" ? [] : "")]),
    ),
  );
  const isSyncingFromOutsideRef = useRef(false);

  useEffect(() => {
    if (!onColumnVisibilityChange) return;
    const route = routeSlug || (typeof window !== "undefined" ? window.location.pathname : "unknown_route");
    const key = buildColumnPreferenceKey({
      routeSlug: route,
      tableName,
      identity: resolveUserOrDeviceId(),
    });
    try {
      const saved = localStorage.getItem(key);
      if (!saved) return;
      const parsed = JSON.parse(saved);
      if (!parsed || typeof parsed !== "object") return;
      onColumnVisibilityChange((previous = {}) => ({ ...previous, ...parsed }));
    } catch {
      // Ignore invalid storage values silently.
    } finally {
      hasLoadedColumnPrefsRef.current = true;
    }
  }, [onColumnVisibilityChange, routeSlug, tableName]);

  useEffect(() => {
    if (!hasLoadedColumnPrefsRef.current) return;
    const route = routeSlug || (typeof window !== "undefined" ? window.location.pathname : "unknown_route");
    const key = buildColumnPreferenceKey({
      routeSlug: route,
      tableName,
      identity: resolveUserOrDeviceId(),
    });
    try {
      localStorage.setItem(key, JSON.stringify(columnVisibility || {}));
    } catch {
      // Ignore persistence errors silently.
    }
  }, [columnVisibility, routeSlug, tableName]);

  useEffect(() => {
    if (typeof onColumnFiltersChange !== "function") return;

    isSyncingFromOutsideRef.current = true;
    setLocalFilterValues(
      Object.fromEntries(
        (columnFilters || []).map((filter) => [filter.id, filter.value ?? (columnFilterMode === "dropdown" ? [] : "")]),
      ),
    );
    const timeout = setTimeout(() => {
      isSyncingFromOutsideRef.current = false;
    }, 0);

    return () => clearTimeout(timeout);
  }, [columnFilterMode, columnFilters, onColumnFiltersChange]);

  useEffect(() => {
    if (isSyncingFromOutsideRef.current) return;

    const debounceTimer = setTimeout(() => {
      if (!onColumnFiltersChange) return;
      const nextFilters = Object.entries(localFilterValues)
        .filter(([, value]) => {
          if (Array.isArray(value)) return value.length > 0;
          return value !== undefined && value !== null && String(value).trim() !== "";
        })
        .map(([id, value]) => ({ id, value }));

      onColumnFiltersChange(nextFilters);
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [columnFilterMode, localFilterValues, onColumnFiltersChange]);

  const prevGlobalFilterRef = useRef(undefined);
  useEffect(() => {
    if (globalFilter === undefined) return;
    if (globalFilter === prevGlobalFilterRef.current) return;
    prevGlobalFilterRef.current = globalFilter;
    const normalized = toEnglishDigits(globalFilter || "");
    setSearchInputValue(normalized);
    setSearchText(normalized);
  }, [globalFilter]);

  const searchableColumnIds = useMemo(
    () =>
      (columns || [])
        .map((column) => column.id || column.accessorKey)
        .filter(Boolean)
        .filter((columnId) => columnVisibility?.[columnId] !== false),
    [columnVisibility, columns],
  );
  const externalSearchHandler = onSearch || onGlobalFilterChange;
  const usesServerSearch = typeof externalSearchHandler === "function";
  const columnsById = useMemo(
    () => new Map((columns || []).map((column) => [column.id || column.accessorKey, column]).filter(([id]) => Boolean(id))),
    [columns],
  );

  const filteredData = useMemo(() => {
    let nextData = data || [];

    const query = searchText.trim().toLowerCase();
    if (query && !usesServerSearch) {
      nextData = nextData.filter((row) =>
        toEnglishDigits(buildRowSearchText(row, searchableColumnIds))
          .toLowerCase()
          .includes(query),
      );
    }

    if (!onColumnFiltersChange) {
      const activeColumnFilters = Object.entries(localFilterValues).filter(([, value]) =>
        Array.isArray(value) ? value.length > 0 : String(value ?? "").trim() !== "",
      );

      if (activeColumnFilters.length > 0) {
        nextData = nextData.filter((row) =>
          activeColumnFilters.every(([columnId, value]) =>
            filterMatchesColumn(row, columnsById.get(columnId), columnId, value),
          ),
        );
      }
    }

    return nextData;
  }, [columnsById, data, localFilterValues, onColumnFiltersChange, searchableColumnIds, searchText, usesServerSearch]);

  useEffect(() => {
    try { localStorage.setItem(searchStorageKey, searchInputValue); } catch { /* ignore */ }
  }, [searchStorageKey, searchInputValue]);

  const applySearch = useCallback(() => {
    const nextSearch = toEnglishDigits(searchInputValue).trim();
    setSearchText(nextSearch);
    externalSearchHandler?.(nextSearch);
    handlePageChange(0);
  }, [externalSearchHandler, handlePageChange, searchInputValue]);

  const table = useReactTable({
    data: filteredData,
    columns,
    pageCount: isManualPagination ? pageCount : undefined,
    manualPagination: isManualPagination,
    manualSorting: true,
    manualFiltering: true,
    state: {
      pagination: { pageIndex: activePageIndex, pageSize: activePageSize },
      sorting,
      columnVisibility,
      columnFilters,
      rowSelection,
    },
    enableRowSelection,
    onRowSelectionChange,
    onColumnVisibilityChange,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const handleFilterValueChange = useCallback((columnId, value) => {
    setLocalFilterValues((previous) => ({
      ...previous,
      [columnId]: value,
    }));
  }, []);

  const handleSort = useCallback(
    (columnId) => {
      const currentSort = sorting.find((s) => s.id === columnId);
      let newSorting;

      if (!currentSort) {
        newSorting = [{ id: columnId, desc: false }];
      } else if (!currentSort.desc) {
        newSorting = [{ id: columnId, desc: true }];
      } else {
        newSorting = [];
      }

      onSortingChange?.(newSorting);
    },
    [onSortingChange, sorting],
  );

  const handleClearAllFilters = useCallback(() => {
    setLocalFilterValues({});
    onColumnFiltersChange?.([]);
  }, [onColumnFiltersChange]);

  const handleClearSingleFilter = useCallback(
    (columnId) => {
      setLocalFilterValues((previous) => {
        const next = { ...previous };
        delete next[columnId];
        return next;
      });

      const nextFilters = (columnFilters || []).filter((f) => f.id !== columnId);
      onColumnFiltersChange?.(nextFilters);
    },
    [columnFilters, onColumnFiltersChange],
  );

  const getSortIcon = useCallback(
    (columnId) => {
      const sort = sorting.find((s) => s.id === columnId);
      if (!sort) return <FaArrowsUpDown className="w-4 h-4 opacity-80 text-white" />;
      return sort.desc ? (
        <BsArrowDown className="w-4 h-4 text-white" />
      ) : (
        <BsArrowUp className="w-4 h-4 text-white" />
      );
    },
    [sorting],
  );

  const dropdownFilterValuesByColumn = useMemo(() => {
    if (columnFilterMode !== "dropdown") return {};

    const localSourceRows = Array.isArray(filterOptionRows) ? filterOptionRows : data;
    const hasBackendRows =
      backendFilterOptionRowsResult?.mapped !== false &&
      backendFilterOptionRows.length > 0;
    const sourceRows = hasBackendRows
      ? [...backendFilterOptionRows, ...localSourceRows]
      : localSourceRows;

    return columns.reduce((acc, columnDefinition) => {
      const columnId = columnDefinition.id || columnDefinition.accessorKey;
      if (!columnId) return acc;
      if (!columnDefinition.meta?.filterType) return acc;

      const staticOptions = columnDefinition.meta?.filterOptions ?? columnDefinition.meta?.options;
      if (Array.isArray(staticOptions)) {
        acc[columnId] = staticOptions;
        return acc;
      }

      const optionMap = new Map();
      sourceRows.forEach((row) => {
        extractFilterOptions(row, columnDefinition, columnId).forEach((option) => {
          mergeFilterOption(optionMap, option);
        });
      });
      acc[columnId] = Array.from(optionMap.values());
      return acc;
    }, {});
  }, [
    backendFilterOptionRows,
    backendFilterOptionRowsResult?.mapped,
    columnFilterMode,
    columns,
    data,
    filterOptionRows,
  ]);

  const dropdownOptionLabelsByColumn = useMemo(() => {
    return Object.entries(dropdownFilterValuesByColumn).reduce((acc, [columnId, options]) => {
      acc[columnId] = new Map(
        (options || [])
          .map(normalizeFilterOptionInput)
          .filter(Boolean)
          .map((option) => [option.value, option.label]),
      );
      return acc;
    }, {});
  }, [dropdownFilterValuesByColumn]);

  const activeFilters = useMemo(
    () =>
      Object.entries(localFilterValues)
        .filter(([, value]) =>
          Array.isArray(value) ? value.length > 0 : String(value ?? "").trim() !== "",
        )
        .map(([id, value]) => {
          const column = table.getColumn(id);
          const labelsByValue = dropdownOptionLabelsByColumn[id];
          const displayValue = Array.isArray(value)
            ? value.map((item) => labelsByValue?.get(String(item)) || String(item)).join("، ")
            : labelsByValue?.get(String(value)) || String(value);

          return {
            id,
            label: column?.columnDef?.header || id,
            value: displayValue,
          };
        }),
    [dropdownOptionLabelsByColumn, localFilterValues, table],
  );

  const actualPageCount = isManualPagination ? pageCount : table.getPageCount();
  const actualTotalRecords = isManualPagination ? totalRecords : table.getPrePaginationRowModel().rows.length;

  const startRecord = actualTotalRecords > 0 ? activePageIndex * activePageSize + 1 : 0;
  const endRecord = Math.min((activePageIndex + 1) * activePageSize, actualTotalRecords);

  const renderWithEnglishDigits = useCallback((value) => {
    if (value === null || value === undefined) return value;
    if (typeof value === "string" || typeof value === "number") {
      return toEnglishDigits(value);
    }
    if (Array.isArray(value)) {
      return value.map((item, index) => <React.Fragment key={index}>{renderWithEnglishDigits(item)}</React.Fragment>);
    }
    if (React.isValidElement(value)) {
      const normalizedChildren = renderWithEnglishDigits(value.props?.children);
      return React.cloneElement(value, value.props, normalizedChildren);
    }
    return value;
  }, []);

  return (
    <div className="table-container print-area" id="print-area">
      {showTableToolbar && (
        <div className="mb-4 flex items-center justify-between gap-2 flex-wrap" data-print-hide>
          <div className="flex w-full gap-2 sm:max-w-md">
            <input
              type="text"
              value={searchInputValue}
              onChange={(event) => setSearchInputValue(toEnglishDigits(event.target.value))}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  applySearch();
                }
              }}
              placeholder={searchPlaceholder}
              className="h-10 min-w-0 flex-1 px-3 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
            <button
              type="button"
              onClick={applySearch}
              className="h-10 rounded-md bg-primary-600 px-4 text-sm font-bold text-white transition-colors hover:bg-primary-700"
            >
              بحث
            </button>
          </div>
          {typeof onColumnVisibilityChange === "function" ? (
            <ColumnSelector
              columns={columns}
              columnVisibility={columnVisibility}
              setColumnVisibility={onColumnVisibilityChange}
              isOpen={isColumnSelectorOpen}
              setIsOpen={setIsColumnSelectorOpen}
              buttonLabel="الاعمدة"
              excludeColumns={["actions", "select"]}
            />
          ) : null}
        </div>
      )}
      {activeFilters.length > 0 && (
        <div className="bg-muted/40 px-4 py-3 mb-4 rounded-lg" data-print-hide>
          <div className="flex items-center justify-between mb-2">
            <h6 className="text-sm font-semibold">
              عوامل التصفية الحالية ({activeFilters.length})
            </h6>
            <button
              onClick={handleClearAllFilters}
              className="text-xs bg-red-600 text-white px-3 py-1.5 rounded-full hover:opacity-60 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>مسح الكل</span>
              <FaX size={10} />
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {activeFilters.map((filter) => (
              <div
                key={filter.id}
                className="bg-primary-500/10 border border-primary-500 text-primary text-xs px-3 py-1.5 rounded-full flex items-center gap-2"
              >
                <span className="font-medium">{String(filter.label)}:</span>
                <span className="text-primary/80">{filter.value}</span>
                <button
                  onClick={() => handleClearSingleFilter(filter.id)}
                  className="text-primary/70 hover:text-primary rounded-full p-0.5 hover:bg-primary/10 transition-colors"
                  title="إزالة هذا التصفية"
                >
                  <FaX />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div data-print-table dir="rtl" className="w-full max-h-[70vh] overflow-x-auto overflow-y-auto border border-gray-200 rounded-md">
        <table className="w-full min-w-max text-sm text-nowrap border-collapse">
          <thead className="sticky top-0 z-20">
            {table.getHeaderGroups().map((headerGroup) => (
              <React.Fragment key={headerGroup.id}>
                <tr style={{ backgroundColor: HEADER_BG }}>
                  {headerGroup.headers.map((header) => {
                    const canSort = header.column.columnDef.enableSorting !== false;
                    return (
                      <th
                        key={`${header.column.id}-${header.depth}`}
                        className={cn(
                          "px-3 py-2 text-center whitespace-nowrap font-semibold border border-white/20 text-white",
                          canSort && "cursor-pointer",
                        )}
                        onClick={() => canSort && handleSort(header.column.id)}
                      >
                        <div className="flex items-center justify-center gap-2">
                          {renderWithEnglishDigits(flexRender(header.column.columnDef.header, header.getContext()))}
                          {columnFilterMode === "dropdown" &&
                          header.column.columnDef.meta?.filterType ? (
                            <ColumnFilterDropdown
                              column={header.column.id}
                              values={dropdownFilterValuesByColumn[header.column.id] || []}
                              activeFilters={localFilterValues[header.column.id] || []}
                              onFilterChange={handleFilterValueChange}
                              useServerSuggestions={
                                !disableServerSuggestions &&
                                header.column.columnDef.meta?.useServerSuggestions !== false &&
                                (!Array.isArray(
                                  header.column.columnDef.meta?.filterOptions ??
                                  header.column.columnDef.meta?.options,
                                ) ||
                                  header.column.columnDef.meta?.useServerSuggestions === true)
                              }
                              suggestionLimit={header.column.columnDef.meta?.suggestionLimit || 100}
                              fetchSuggestions={fetchColumnSuggestions}
                              formatOptionLabel={header.column.columnDef.meta?.filterOptionLabel}
                            />
                          ) : null}
                          {canSort && getSortIcon(header.column.id)}
                        </div>
                      </th>
                    );
                  })}
                </tr>

                {columnFilterMode === "inline" && (
                  <tr className="bg-gray-50" data-print-hide>
                    {headerGroup.headers.map((header) => {
                      const filterType = header.column.columnDef.meta?.filterType;
                      return (
                        <th
                          key={`${header.column.id}-filter`}
                          className="px-3 py-2 border border-gray-200 overflow-visible"
                        >
                          {filterType ? (
                            <ColumnFilterInput
                              columnId={header.column.id}
                              value={localFilterValues[header.column.id] ?? ""}
                              filterType={filterType}
                              options={header.column.columnDef.meta?.filterOptions}
                              onChange={handleFilterValueChange}
                            />
                          ) : null}
                        </th>
                      );
                    })}
                  </tr>
                )}
              </React.Fragment>
            ))}
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="text-center py-16 border border-gray-200">
                  <ThreeDot
                    variant="brick-stack"
                    color="var(--color-primary-600)"
                    size="small"
                    text="جاري التحميل ..."
                    textColor="var(--color-primary-600)"
                  />
                </td>
              </tr>
            ) : filteredData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="text-center py-16 border border-gray-200">
                  <span className="text-muted-foreground font-medium">لا توجد بيانات</span>
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row, index) => (
                <tr
                  key={row.id}
                  style={{ backgroundColor: index % 2 === 0 ? ROW_EVEN_BG : "#ffffff" }}
                  className={cn(
                    "hover:bg-primary-100 transition-colors",
                    highlightFirstRow && index === 0 && "ring-2 ring-primary-400",
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={`${row.id}-${cell.id}`}
                      className="px-3 py-2 text-center border border-gray-200"
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>

          {enableFooter && (
            <tfoot>
              {table.getFooterGroups().map((footerGroup) => (
                <tr key={footerGroup.id}>
                  {footerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      className="px-3 py-2 text-center border border-gray-200 bg-muted/40"
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.footer, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </tfoot>
          )}
        </table>
      </div>

      {actualTotalRecords > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-3 bg-muted/30 rounded-b-md border-x border-b border-gray-200" data-print-hide>
          <div className="text-sm text-muted-foreground">
            عرض <span className="font-semibold text-foreground">{toEnglishDigits(startRecord)}</span> إلى{" "}
            <span className="font-semibold text-foreground">{toEnglishDigits(endRecord)}</span> من أصل{" "}
            <span className="font-semibold text-foreground">{toEnglishDigits(actualTotalRecords)}</span> سجل
          </div>

          <div className="flex items-center gap-4">
            <div className="w-35" data-print-hide>
              <AppSelect
                isCreatable={false}
                isClearable={false}
                isSearchable={false}
                size="sm"
                label=""
                value={{ value: activePageSize, label: `${toEnglishDigits(activePageSize)}/ صفحة` }}
                options={[
                  { value: 1, label: toEnglishDigits(1) },
                  { value: 10, label: toEnglishDigits(10) },
                  { value: 25, label: toEnglishDigits(25) },
                  { value: 50, label: toEnglishDigits(50) },
                  { value: 100, label: toEnglishDigits(100) },
                ]}
                onChange={(option) => {
                  handlePageSizeChange(Number(option.value));
                }}
              />
            </div>

            <div className="flex items-center flex-row-reverse gap-2" data-print-hide>
              <button
                onClick={() => handlePageChange(activePageIndex - 1)}
                disabled={activePageIndex === 0}
                className="w-8 h-8 rounded border border-gray-200 disabled:opacity-20 flex items-center justify-center cursor-pointer disabled:cursor-not-allowed hover:bg-primary-500 hover:text-primary-content-500"
              >
                <FaAngleLeft />
              </button>

              {getPaginationPages(activePageIndex + 1, actualPageCount).map((page, index) =>
                page === "..." ? (
                  <span key={index} className="px-2 py-1">
                    ...
                  </span>
                ) : (
                  <button
                    key={index}
                    onClick={() => handlePageChange(Number(page) - 1)}
                    className={cn(
                      "w-8 h-8 flex items-center justify-center rounded border border-gray-200 cursor-pointer",
                      activePageIndex + 1 === page
                        ? "bg-primary-500 text-primary-content-500"
                        : "bg-gray-100 text-black dark:bg-gray-800 dark:text-white",
                    )}
                  >
                    {toEnglishDigits(page)}
                  </button>
                ),
              )}

              <button
                onClick={() => handlePageChange(activePageIndex + 1)}
                disabled={activePageIndex >= actualPageCount - 1}
                className="w-8 h-8 rounded border border-gray-200 disabled:opacity-20 flex items-center justify-center cursor-pointer disabled:cursor-not-allowed hover:bg-primary-500 hover:text-primary-content-500"
              >
                <FaAngleRight />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function getPaginationPages(currentPage, totalPages, maxVisible = 3) {
  const pages = [];

  if (totalPages <= maxVisible) {
    for (let index = 1; index <= totalPages; index += 1) pages.push(index);
  } else {
    const half = Math.floor(maxVisible / 2);
    let start = Math.max(1, currentPage - half);
    let end = Math.min(totalPages, currentPage + half);

    if (currentPage <= half) {
      start = 1;
      end = maxVisible;
    } else if (currentPage + half >= totalPages) {
      start = totalPages - maxVisible + 1;
      end = totalPages;
    }

    for (let index = start; index <= end; index += 1) pages.push(index);

    if (start > 2) pages.unshift("...");
    if (start > 1) pages.unshift(1);

    if (end < totalPages - 1) pages.push("...");
    if (end < totalPages) pages.push(totalPages);
  }

  return pages;
}
