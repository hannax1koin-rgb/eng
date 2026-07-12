/**
 * Data Table Helper Utilities
 * Provides common patterns for DataTable configuration and data handling
 */

/**
 * Create standard onColumnFiltersChange handler
 * Resets to first page when filters change
 */
export const createFilterChangeHandler = (setColumnFilters, setPageIndex = null) => {
  return (updater) => {
    setColumnFilters(updater);
    if (setPageIndex) {
      setPageIndex(0);
    }
  };
};

/**
 * Safely access nested object properties with fallback
 * @param {Object} obj - The object to access
 * @param {string} path - Dot-separated path (e.g., "company.companyName")
 * @param {*} fallback - Value to return if path is null/undefined
 */
export const safeGet = (obj, path, fallback = "-") => {
  if (!obj || typeof path !== "string") return fallback;
  
  try {
    const value = path.split(".").reduce((current, key) => current?.[key], obj);
    return value ?? fallback;
  } catch {
    return fallback;
  }
};

/**
 * Handle query response with consistent structure
 * Normalizes different API response patterns
 */
export const normalizeQueryResponse = (response) => {
  if (!response) return { data: [], total: 0, pages: 1 };
  
  // Pattern A: { data, pagination: { total, pages } }
  if (response.data && response.pagination) {
    return {
      data: Array.isArray(response.data) ? response.data : [],
      total: response.pagination.total || 0,
      pages: response.pagination.pages || 1,
    };
  }
  
  // Pattern B: { data, total, totalPages }
  if (response.data && response.total !== undefined) {
    return {
      data: Array.isArray(response.data) ? response.data : [],
      total: response.total || 0,
      pages: response.totalPages || Math.ceil((response.total || 0) / 10),
    };
  }
  
  // Pattern C: { data: { docs, pagination } }
  if (response.data?.docs && response.data.pagination) {
    return {
      data: Array.isArray(response.data.docs) ? response.data.docs : [],
      total: response.data.pagination.total || 0,
      pages: response.data.pagination.pages || 1,
    };
  }
  
  return { data: [], total: 0, pages: 1 };
};

/**
 * Create standard useQuery error handler
 * Provides consistent error messages and logging
 */
export const createErrorHandler = (defaultMessage = "حدث خطأ غير متوقع") => {
  return (error) => {
    const message = 
      error?.response?.data?.message ||
      error?.response?.data?.errors?.[0]?.msg ||
      error?.message ||
      defaultMessage;
    
    console.error("Query Error:", { error, message });
    return message;
  };
};

/**
 * Validate that all required DataTable props are provided
 * Helps catch common configuration issues early
 */
export const validateDataTableConfig = ({
  columns = [],
  onColumnFiltersChange,
  data,
  loading,
}) => {
  const warnings = [];
  
  if (!columns || columns.length === 0) {
    warnings.push("No columns defined for DataTable");
  }
  
  if (!onColumnFiltersChange) {
    warnings.push("onColumnFiltersChange not provided - filters won't persist");
  }
  
  if (columns.some(col => col.accessorKey && !col.cell && !col.columnDef)) {
    warnings.push("Some columns may not render correctly - missing cell definition");
  }
  
  if (warnings.length > 0) {
    console.warn("DataTable Configuration Warnings:", warnings);
  }
  
  return warnings;
};

/**
 * Create column with common filter metadata
 * Standardizes column definitions
 */
export const createFilterableColumn = ({
  id,
  header,
  accessorKey,
  filterType = "text",
  filterOptions = null,
  cell = null,
  ...rest
}) => {
  return {
    id,
    header,
    accessorKey,
    cell,
    meta: {
      filterType,
      ...(filterOptions && { filterOptions }),
    },
    ...rest,
  };
};

/**
 * Batch create multiple filterable columns
 * Reduces boilerplate for similar columns
 */
export const createFilterableColumns = (columnDefs = []) => {
  return columnDefs.map(createFilterableColumn);
};

export default {
  createFilterChangeHandler,
  safeGet,
  normalizeQueryResponse,
  createErrorHandler,
  validateDataTableConfig,
  createFilterableColumn,
  createFilterableColumns,
};
