# Reusable Column Header Filter (Frontend + Backend Integration)

## Assumptions
- The table component is `src/components/common/DataTabel/DataTable.jsx`.
- The backend exposes:
  - `GET /api/table/:columnName/suggestions?search=&limit=`
  - `GET /api/table?name=value1&name=value2&status=ONGOING`
- Filterable columns are `name`, `code`, `location`, `contractingParty`, and `status`.

## 1) Enable server-backed header filters in your columns

```jsx
const columns = [
  {
    accessorKey: "name",
    header: "Project Name",
    meta: {
      filterType: "select",
      useServerSuggestions: true,
      suggestionLimit: 10,
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    meta: {
      filterType: "select",
      useServerSuggestions: true,
      suggestionLimit: 10,
    },
  },
];
```

## 2) Fetch filtered rows with React Query

```jsx
import { useQuery } from "@tanstack/react-query";
import { getFilteredTableData } from "../../api/tableFilterAPI";
import DataTable from "../../components/common/DataTabel/DataTable";

function ProjectsGrid() {
  const [columnFilters, setColumnFilters] = useState([]);

  const filtersAsQueryParams = useMemo(() => {
    return columnFilters.reduce((acc, item) => {
      acc[item.id] = Array.isArray(item.value) ? item.value : [item.value];
      return acc;
    }, {});
  }, [columnFilters]);

  const { data, isLoading } = useQuery({
    queryKey: ["table-data", filtersAsQueryParams],
    queryFn: () => getFilteredTableData(filtersAsQueryParams),
  });

  return (
    <DataTable
      data={data?.rows ?? []}
      columns={columns}
      loading={isLoading}
      totalRecords={data?.total ?? 0}
      pageCount={1}
      columnFilterMode="dropdown"
      columnFilters={columnFilters}
      onColumnFiltersChange={setColumnFilters}
    />
  );
}
```

## 3) UX and resilience behavior
- Debounce: the filter input is debounced by 400ms before requesting suggestions.
- 429 handling:
  - Frontend shows `Too many requests, please wait a moment.` inside the dropdown.
  - Frontend retries automatically using `Retry-After` (minimum 2 seconds).
- Active filter state is visible on the filter icon badge per column.

## 4) Accessibility support
- Escape closes the dropdown and returns focus to the trigger icon.
- Keyboard navigation with Arrow Up/Down and Enter/Space selection.
- Clicking outside closes the dropdown.
- ARIA roles and labels are included on trigger, dialog, and listbox.
