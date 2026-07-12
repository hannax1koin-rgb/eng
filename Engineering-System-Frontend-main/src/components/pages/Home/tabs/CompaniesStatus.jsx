
import React, { useEffect, useMemo, useState } from "react";
import DataTable from "../../../common/DataTabel/DataTable";
import ColumnSelector from "../../../common/ColumnSelector/ColumnSelector";
import { useQuery } from "@tanstack/react-query";
import { getCompanies, getCompanyDashboard } from "../../../../api/companyAPI";
import toast from "react-hot-toast";
import formatNumber from "../../../../utils/formatNumber";
import { useExport } from "../ExportContext";
import TableEnterSearch from "./TableEnterSearch";
import { rowMatchesSearch } from "./tableSearchUtils";
import { getVisibleColumnKeys, usePersistentColumnVisibility } from "./useTablePreferences";

export default function CompaniesStatus() {
  const { registerTabData, unregisterTabData } = useExport();
  const [columnFilters, setColumnFilters] = useState([]);
  const [sorting, setSorting] = useState([]);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [isColumnSelectorOpen, setIsColumnSelectorOpen] = useState(false);

  const { data: res, isLoading } = useQuery({
    queryKey: ["companyPosition"],
    queryFn: async () => {
      const companiesRes = await getCompanies({ page: 1, limit: 1000 });
      const companies = companiesRes?.data || [];
      const rows = [];

      for (const company of companies) {
        try {
          const dashboard = await getCompanyDashboard(company._id);
          const d = dashboard?.data || {};
          const overview = d.overview || {};
          const contractsStatus = d.contractsStatus || {};
          rows.push({
            companyName: company.companyName || company.name || "---",
            projectsCount: overview.projectsCount || 0,
            contractsCount: overview.contractsCount || 0,
            totalWorkValue: overview.totalWorkValue || 0,
            totalContractValue: overview.totalContractValue || 0,
            underContractValue: overview.underContractValue || 0,
            boqsCount: overview.boqsCount || 0,
            boqsValue: overview.boqsValue || 0,
            totalActualDisbursed: overview.totalActualDisbursed || 0,
            extractsCount: overview.extractsCount || 0,
            totalExtractValue: overview.totalExtractValue || 0,
            contractsSummary: `${contractsStatus.totalContracts || 0} / ${formatNumber(contractsStatus.totalContractValue || 0)}`,
          });
        } catch {
          rows.push({ companyName: company.companyName || company.name || "---" });
        }
      }

      return { data: rows };
    },
    onSuccess: () => {
      toast.success("تم جلب موقف الشركات بنجاح");
    },
    onError: (error) => {
      toast.error("حدث خطاء اثناء جلب موقف الشركات");
    },
  });

  const columns = useMemo(() => [
    {
      id: "companyName",
      header: "اسم الشركة",
      accessorKey: "companyName",
      cell: ({ row }) => (
        <span className="text-xs font-bold px-2 py-1 rounded-md">
          {row.original.companyName}
        </span>
      ),
    },
    {
      id: "projectsCount", header: "عدد المشروعات", accessorKey: "projectsCount", meta: { filterType: "number" },
    },
    { id: "contractsCount", header: "عدد العقود", accessorKey: "contractsCount", meta: { filterType: "number" } },
    { id: "totalWorkValue", header: "جملة الأعمال", accessorKey: "totalWorkValue", meta: { filterType: "number" }, cell: ({ row }) => formatNumber(row.original.totalWorkValue || 0) },
    { id: "totalContractValue", header: "قيمة التعاقدات", accessorKey: "totalContractValue", meta: { filterType: "number" }, cell: ({ row }) => formatNumber(row.original.totalContractValue || 0) },
    { id: "underContractValue", header: "تحت التعاقد", accessorKey: "underContractValue", meta: { filterType: "number" }, cell: ({ row }) => formatNumber(row.original.underContractValue || 0) },
    { id: "boqsCount", header: "عدد المقايسات", accessorKey: "boqsCount", meta: { filterType: "number" } },
    { id: "boqsValue", header: "قيمة المقايسات", accessorKey: "boqsValue", meta: { filterType: "number" }, cell: ({ row }) => formatNumber(row.original.boqsValue || 0) },
    { id: "totalActualDisbursed", header: "قيمة المنصرف", accessorKey: "totalActualDisbursed", meta: { filterType: "number" }, cell: ({ row }) => formatNumber(row.original.totalActualDisbursed || 0) },
    { id: "extractsCount", header: "عدد الاستمارات", accessorKey: "extractsCount", meta: { filterType: "number" } },
    { id: "totalExtractValue", header: "قيمة الاستمارات", accessorKey: "totalExtractValue", meta: { filterType: "number" }, cell: ({ row }) => formatNumber(row.original.totalExtractValue || 0) },
    { id: "contractsSummary", header: "ملخص التعاقدات", accessorKey: "contractsSummary" },
  ].map((column) => ({
    ...column,
    meta: column.meta?.filterType
      ? column.meta
    : { ...column.meta, filterType: "text" },
  })), []);

  const { columnVisibility, setColumnVisibility } = usePersistentColumnVisibility({
    tableId: "companies_status",
    columns,
  });
  const visibleColumnKeys = useMemo(() => getVisibleColumnKeys(columns, columnVisibility), [columns, columnVisibility]);

  const sourceData = res?.data || [];
  const filteredData = useMemo(() => {
    if (!columnFilters.length) return sourceData;

    return sourceData.filter((row) => {
      return columnFilters.every((filter) => {
        const rawValue = row[filter.id];
        return matchesColumnFilter(rawValue, filter.value);
      });
    });
  }, [sourceData, columnFilters]);
  const searchedData = useMemo(
    () => filteredData.filter((row) => rowMatchesSearch(row, searchTerm, visibleColumnKeys)),
    [filteredData, searchTerm, visibleColumnKeys],
  );
  const pageCount = Math.max(1, Math.ceil(searchedData.length / pageSize));
  const pagedData = searchedData.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);


  useEffect(() => {
    registerTabData("companies_status", searchedData, columns);
    return () => unregisterTabData("companies_status");
  }, [searchedData]);

  return (
    <>
      <section>
        <div className="p-4">
          <h2 className="text-xl text-primary-500">موقف الشركات</h2>
        </div>
        <div className="px-4">
          <TableEnterSearch
            value={searchTerm}
            onChange={(value) => { setSearchTerm(value); setPageIndex(0); }}
            placeholder="بحث..."
          />
        </div>
        <div className="px-4 pb-2 flex justify-end">
          <ColumnSelector
            columns={columns}
            columnVisibility={columnVisibility}
            setColumnVisibility={setColumnVisibility}
            isOpen={isColumnSelectorOpen}
            setIsOpen={setIsColumnSelectorOpen}
            buttonLabel="الاعمدة"
          />
        </div>
        <DataTable
          data={pagedData}
          columns={columns}
          columnFilterMode="dropdown"
        disableServerSuggestions={true}
          filterOptionRows={sourceData}
          loading={isLoading}
          totalRecords={searchedData.length}
          sorting={sorting}
          onSortingChange={setSorting}
          columnFilters={columnFilters}
          onColumnFiltersChange={(filters) => { setColumnFilters(filters); setPageIndex(0); }}
          pageCount={pageCount}
          pageIndex={pageIndex}
          pageSize={pageSize}
          onPageChange={setPageIndex}
          onPageSizeChange={(size) => { setPageSize(size); setPageIndex(0); }}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={setColumnVisibility}
          highlightFirstRow={Boolean(searchTerm)}
          showTableToolbar={false}
        />
      </section>
    </>
  );
}
  const matchesColumnFilter = (cellValue, filterValue) => {
    const normalizedCell = String(cellValue ?? "").toLowerCase();
    if (Array.isArray(filterValue)) {
      if (filterValue.length === 0) return true;
      return filterValue.some((value) => normalizedCell === String(value ?? "").toLowerCase());
    }
    const normalizedFilter = String(filterValue ?? "").trim().toLowerCase();
    if (!normalizedFilter) return true;
    return normalizedCell.includes(normalizedFilter);
  };

