import { useQuery } from "@tanstack/react-query";
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import toast from "react-hot-toast";
import PageTitle from "../../ui/PageTitle/PageTitle";
import { BsBuilding } from "react-icons/bs";
import DataTable from "../../common/DataTabel/DataTable";
import formatNumber from "../../../utils/formatNumber";
import { translateError } from "../../../utils/errorTranslator";
import {
  getCivilianColumnUniqueValues,
  getCivilianProjectsTable,
} from "../../../api/civilianProjectsApi";

const PAGE_TITLE = "مشروعات جهات مدنية";

export default function CivilianProjectsPage() {
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [sorting, setSorting] = useState([]);
  const [columnFilters, setColumnFilters] = useState([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const navigate = useNavigate();

  const filtersAsObject = useMemo(() => {
    return (columnFilters || []).reduce((acc, filter) => {
      const values = Array.isArray(filter?.value) ? filter.value : [filter?.value];
      const normalized = values
        .map((value) => String(value ?? "").trim())
        .filter(Boolean);
      if (normalized.length > 0) acc[filter.id] = normalized;
      return acc;
    }, {});
  }, [columnFilters]);

  const sort = sorting[0] || { id: "beneficiaryEntity", desc: false };

  const { data, isLoading, isFetching, error } = useQuery({
    queryKey: ["civilian-projects-table", pageIndex, pageSize, filtersAsObject, globalFilter, sort],
    queryFn: () =>
      getCivilianProjectsTable({
        page: pageIndex + 1,
        limit: pageSize,
        filters: filtersAsObject,
        search: globalFilter,
        sortBy: sort.id,
        sortOrder: sort.desc ? "desc" : "asc",
      }),
    keepPreviousData: true,
    onError: (queryError) => {
      toast.error(translateError(queryError));
    },
  });

  const aggregatedData = data?.rows || [];
  const totalRows = data?.total || 0;
  const summary = data?.summary || {
    entitiesCount: 0,
    totalProjects: 0,
    totalValue: 0,
    totalProtocols: 0,
  };

  const handleRowClick = (row) => {
    if (row.original.beneficiaryId && row.original.beneficiaryId !== "unknown") {
      navigate(`/projects/owner-entity/${row.original.beneficiaryId}`, {
        state: { beneficiaryName: row.original.beneficiaryEntity },
      });
    }
  };

  const getCellWithStyle = (row, field, className = "") => (
    <span className={`font-medium cursor-pointer hover:text-primary-600 ${className}`} onClick={() => handleRowClick(row)}>
      {formatNumber(row.original[field])}
    </span>
  );

  const columns = [
    {
      id: "beneficiaryEntity",
      header: "الجهة المستفيدة",
      accessorKey: "beneficiaryEntity",
      meta: { filterType: "select", useServerSuggestions: true, suggestionLimit: 500 },
      cell: ({ row }) => (
        <div
          className="flex items-center gap-2 cursor-pointer hover:text-primary-600 transition-colors"
          onClick={() => handleRowClick(row)}
        >
          <BsBuilding className="text-gray-400" size={16} />
          <span className="text-sm font-bold px-2 py-1 rounded-md bg-primary-50 text-primary-700">
            {row.original.beneficiaryEntity}
          </span>
        </div>
      ),
    },
    { id: "projectsCount", header: "عدد المشروعات", accessorKey: "projectsCount", meta: { filterType: "select", useServerSuggestions: true }, cell: ({ row }) => getCellWithStyle(row, "projectsCount") },
    { id: "projectsValue", header: "قيمة المشروعات", accessorKey: "projectsValue", meta: { filterType: "select", useServerSuggestions: true }, cell: ({ row }) => getCellWithStyle(row, "projectsValue", "text-primary-600") },
    { id: "signedProtocolsCount", header: "عدد البروتوكولات الموقعة", accessorKey: "signedProtocolsCount", meta: { filterType: "select", useServerSuggestions: true }, cell: ({ row }) => getCellWithStyle(row, "signedProtocolsCount") },
    { id: "signedProtocolsValue", header: "قيمة البروتوكولات الموقعة", accessorKey: "signedProtocolsValue", meta: { filterType: "select", useServerSuggestions: true }, cell: ({ row }) => getCellWithStyle(row, "signedProtocolsValue") },
    { id: "pendingProtocolsCount", header: "عدد البروتوكولات المطلوب توقيعها", accessorKey: "pendingProtocolsCount", meta: { filterType: "select", useServerSuggestions: true }, cell: ({ row }) => getCellWithStyle(row, "pendingProtocolsCount", "text-orange-600") },
    { id: "protocolBasedDue", header: "المستحق طبقا للبروتوكولات", accessorKey: "protocolBasedDue", meta: { filterType: "select", useServerSuggestions: true }, cell: ({ row }) => getCellWithStyle(row, "protocolBasedDue", "text-blue-600") },
    { id: "executionBasedDue", header: "المستحق طبقا للموقف التنفيذي", accessorKey: "executionBasedDue", meta: { filterType: "select", useServerSuggestions: true }, cell: ({ row }) => getCellWithStyle(row, "executionBasedDue", "text-blue-600") },
    { id: "incoming", header: "الوارد", accessorKey: "incoming", meta: { filterType: "select", useServerSuggestions: true }, cell: ({ row }) => getCellWithStyle(row, "incoming", "text-green-600") },
    { id: "protocolBasedRemaining", header: "المتبقي طبقا للبروتوكولات", accessorKey: "protocolBasedRemaining", meta: { filterType: "select", useServerSuggestions: true }, cell: ({ row }) => getCellWithStyle(row, "protocolBasedRemaining", "text-purple-600") },
    { id: "executionBasedRemaining", header: "المتبقي طبقا للموقف التنفيذي", accessorKey: "executionBasedRemaining", meta: { filterType: "select", useServerSuggestions: true }, cell: ({ row }) => getCellWithStyle(row, "executionBasedRemaining", "text-purple-600") },
    { id: "totalContractsValue", header: "اجمالي التعاقدات", accessorKey: "totalContractsValue", meta: { filterType: "select", useServerSuggestions: true }, cell: ({ row }) => getCellWithStyle(row, "totalContractsValue", "text-blue-600") },
    { id: "totalActualDisbursed", header: "اجمالي الصرف الفعلي", accessorKey: "totalActualDisbursed", meta: { filterType: "select", useServerSuggestions: true }, cell: ({ row }) => getCellWithStyle(row, "totalActualDisbursed", "text-purple-600") },
    { id: "totalDisbursementForms", header: "اجمالي استمارات الصرف", accessorKey: "totalDisbursementForms", meta: { filterType: "select", useServerSuggestions: true }, cell: ({ row }) => getCellWithStyle(row, "totalDisbursementForms", "text-red-600") },
    { id: "ongoingContractsValue", header: "اجمالي التعاقدات الجارية", accessorKey: "ongoingContractsValue", meta: { filterType: "select", useServerSuggestions: true }, cell: ({ row }) => getCellWithStyle(row, "ongoingContractsValue", "text-orange-600") },
    { id: "ongoingProjects", header: "المشروعات الجارية", accessorKey: "ongoingProjects", meta: { filterType: "select", useServerSuggestions: true }, cell: ({ row }) => getCellWithStyle(row, "ongoingProjects") },
    { id: "finishedProjects", header: "المشروعات المنتهية", accessorKey: "finishedProjects", meta: { filterType: "select", useServerSuggestions: true }, cell: ({ row }) => getCellWithStyle(row, "finishedProjects") },
    { id: "pendingInitialDelivery", header: "مشروعات منتظر تسليم ابتدائيا", accessorKey: "pendingInitialDelivery", meta: { filterType: "select", useServerSuggestions: true }, cell: ({ row }) => getCellWithStyle(row, "pendingInitialDelivery") },
    { id: "pendingFinalDelivery", header: "مشروعات منتظر تسليم نهائيا", accessorKey: "pendingFinalDelivery", meta: { filterType: "select", useServerSuggestions: true }, cell: ({ row }) => getCellWithStyle(row, "pendingFinalDelivery") },
  ];

  useEffect(() => {
    if (error?.response?.status === 429) {
      toast.error("تم إرسال عدد كبير من الطلبات. جاري إعادة المحاولة تلقائياً...");
    }
  }, [error]);

  return (
    <section className="p-4">
      <div className="mb-4 flex justify-between items-center">
        <PageTitle title={PAGE_TITLE} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg shadow cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate("/owner-entities")}>
          <div className="text-sm text-gray-500">إجمالي الجهات</div>
          <div className="text-2xl font-bold">{summary.entitiesCount}</div>
          <div className="text-xs text-primary-600 mt-1">عرض كل الجهات</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow"><div className="text-sm text-gray-500">إجمالي المشروعات</div><div className="text-2xl font-bold">{summary.totalProjects}</div></div>
        <div className="bg-white p-4 rounded-lg shadow"><div className="text-sm text-gray-500">إجمالي قيمة المشروعات</div><div className="text-2xl font-bold text-primary-600">{formatNumber(summary.totalValue)}</div></div>
        <div className="bg-white p-4 rounded-lg shadow"><div className="text-sm text-gray-500">إجمالي البروتوكولات الموقعة</div><div className="text-2xl font-bold">{summary.totalProtocols}</div></div>
      </div>

      <div className="rounded-xl bg-base shadow mt-4">
        <DataTable
          data={aggregatedData}
          columns={columns}
          columnFilterMode="dropdown"
          loading={isLoading || isFetching}
          pageCount={Math.ceil(totalRows / pageSize)}
          totalRecords={totalRows}
          pageIndex={pageIndex}
          pageSize={pageSize}
          sorting={sorting}
          columnFilters={columnFilters}
          globalFilter={globalFilter}
          onSearch={(value) => {
            setGlobalFilter(value);
            setPageIndex(0);
          }}
          onPageChange={setPageIndex}
          onPageSizeChange={setPageSize}
          onSortingChange={setSorting}
          onColumnFiltersChange={(nextFilters) => {
            setColumnFilters(nextFilters);
            setPageIndex(0);
          }}
          onRowClick={handleRowClick}
          rowClassName="cursor-pointer hover:bg-gray-50 transition-colors"
          fetchColumnSuggestions={getCivilianColumnUniqueValues}
        />
      </div>

      <div className="mt-4 text-sm text-gray-500 flex items-center gap-2">
        <BsBuilding className="text-gray-400" />
        <span>انقر على أي صف للانتقال إلى صفحة تفاصيل الجهة</span>
      </div>
    </section>
  );
}
