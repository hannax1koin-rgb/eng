import { useCallback, useMemo, useState } from "react";

const resolveUserIdentifier = () => {
  try {
    const token = localStorage.getItem("token");
    if (!token) return "device";

    const payload = token.split(".")[1];
    if (!payload) return "device";

    const decodedPayload = JSON.parse(atob(payload));
    return decodedPayload?._id || decodedPayload?.id || decodedPayload?.userId || decodedPayload?.sub || "device";
  } catch {
    return "device";
  }
};

const getStorageKey = (tableId) => `table_${tableId}_columns_user_${resolveUserIdentifier()}`;

export const getVisibleColumnKeys = (columns, columnVisibility) => {
  return (columns || [])
    .map((column) => column.id || column.accessorKey)
    .filter(Boolean)
    .filter((columnId) => columnVisibility[columnId] !== false);
};

const buildDefaultVisibility = (columns, defaultVisibleColumnIds = null) => {
  const ids = (columns || []).map((column) => column.id || column.accessorKey).filter(Boolean);

  if (!defaultVisibleColumnIds?.length) {
    return Object.fromEntries(ids.map((id) => [id, true]));
  }

  return Object.fromEntries(ids.map((id) => [id, defaultVisibleColumnIds.includes(id)]));
};

export const usePersistentColumnVisibility = ({ tableId, columns, defaultVisibleColumnIds = null }) => {
  const baseVisibility = useMemo(
    () => buildDefaultVisibility(columns, defaultVisibleColumnIds),
    [columns, defaultVisibleColumnIds],
  );

  const [columnVisibility, setColumnVisibility] = useState(() => {
    try {
      const savedValue = localStorage.getItem(getStorageKey(tableId));
      if (!savedValue) return { ...baseVisibility };

      const parsed = JSON.parse(savedValue);
      if (!parsed || typeof parsed !== "object") return { ...baseVisibility };

      return Object.keys(baseVisibility).reduce((acc, columnId) => {
        acc[columnId] = parsed[columnId] !== false;
        return acc;
      }, {});
    } catch {
      return { ...baseVisibility };
    }
  });

  const updateColumnVisibility = useCallback((updater) => {
    setColumnVisibility((previous) => {
      const next = typeof updater === "function" ? updater(previous) : updater;

      try {
        localStorage.setItem(getStorageKey(tableId), JSON.stringify(next));
      } catch {
        // Swallow storage errors silently to avoid breaking table rendering.
      }

      return next;
    });
  }, [tableId]);

  return { columnVisibility, setColumnVisibility: updateColumnVisibility };
};
