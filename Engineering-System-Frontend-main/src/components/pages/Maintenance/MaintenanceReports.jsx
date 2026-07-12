import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../ui/Button/Button";
import Can from "../../common/Can/Can";
import DataTable from "../../common/DataTabel/DataTable";
import api from "../../../api/axiosInstance";
import { useMaintenanceReports } from "../../../hooks/useMaintenanceReports";
import { saveExcelResponse } from "../../../utils/downloadExcel";

const formatAmount = (amount) =>
  typeof amount === "number" ? `${amount.toLocaleString("ar-EG")} ج.م.` : "—";

const formatDate = (value) => (value ? new Date(value).toLocaleDateString("ar-EG") : "—");

const formatStatus = (isStopped) => (isStopped ? "متوقف" : "نشط");

export default function MaintenanceReports() {
  const [columnFilters, setColumnFilters] = useState([]);
  const [columnVisibility, setColumnVisibility] = useState({});

  const { data: maintenanceReportsRes, isLoading, error } = useMaintenanceReports({
    page: 1,
    limit: 1000,
    search: "",
  });

  const reports = maintenanceReportsRes?.data?.docs || [];

  const filteredData = useMemo(() => {
    if (!columnFilters.length) return reports;

    return reports.filter((row) =>
      columnFilters.every((filter) => {
        const value = row[filter.id];
        if (value === undefined || value === null) return false;

        return String(value).toLowerCase().includes(String(filter.value).toLowerCase());
      })
    );
  }, [reports, columnFilters]);

  const columns = useMemo(
    () => [
      { id: "projectNumber", accessorKey: "projectNumber", header: "رقم المشروع", meta: { filterType: "text" } },
      { id: "company", accessorKey: "company", header: "الشركة", meta: { filterType: "text" } },
      { id: "projectName", accessorKey: "projectName", header: "بيان المشروع", meta: { filterType: "text" } },
      {
        id: "disbursedAmount",
        accessorKey: "disbursedAmount",
        header: "المبلغ المنصرف",
        cell: ({ row }) => formatAmount(row.original.disbursedAmount),
        meta: { filterType: "number" },
      },
      {
        id: "fromDate",
        accessorKey: "fromDate",
        header: "من",
        cell: ({ row }) => formatDate(row.original.fromDate),
        meta: { filterType: "dateRange" },
      },
      {
        id: "toDate",
        accessorKey: "toDate",
        header: "إلى",
        cell: ({ row }) => formatDate(row.original.toDate),
        meta: { filterType: "dateRange" },
      },
      { id: "projectLocations", accessorKey: "projectLocations", header: "الأماكن المشاريع", meta: { filterType: "text" } },
      {
        id: "isStopped",
        accessorKey: "isStopped",
        header: "الحالة",
        cell: ({ row }) => (
          <span
            className={`inline-flex min-w-20 justify-center rounded-full px-3 py-1 text-xs font-semibold ${
              row.original.isStopped ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {formatStatus(row.original.isStopped)}
          </span>
        ),
        meta: { filterType: "text" },
      },
      {
        id: "hallReceiptDate",
        accessorKey: "hallReceiptDate",
        header: "تاريخ الاستلام بالصالة",
        cell: ({ row }) => formatDate(row.original.hallReceiptDate),
        meta: { filterType: "dateRange" },
      },
      {
        id: "actions",
        header: "الإجراءات",
        enableSorting: false,
        enableFilter: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-2 whitespace-nowrap">
            <Link to={`/maintenance-reports/create?id=${row.original._id}`} className="text-sm font-medium text-primary-700 hover:text-primary-900">
              عرض التفاصيل
            </Link>
            <span className="text-slate-300">|</span>
            <Link to={`/maintenance-reports/create?id=${row.original._id}`} className="text-sm font-medium text-slate-700 hover:text-slate-950">
              تعديل
            </Link>
          </div>
        ),
      },
    ],
    []
  );

  const handleExportExcel = async () => {
    const response = await api.post("/maintenance-reports/export", { search: "", filters: {} }, { responseType: "blob" });
    saveExcelResponse(response, "تقارير الصيانة");
  };

  if (error) return <div className="rounded-2xl border border-rose-200 bg-rose-50 px-6 py-8 text-center text-rose-700">حدث خطأ أثناء تحميل تقارير الصيانة</div>;

  return (
    <section dir="rtl" className="space-y-6">
      <header className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="order-2 flex flex-wrap gap-2 lg:order-1">
          </div>
          <div className="order-1 flex-1 lg:order-2 lg:px-6">
            <h1 className="text-center text-xl font-bold leading-relaxed text-slate-900 sm:text-2xl">بيان بالمتوقف تحصيله في قسم الصيانة حتى تاريخ</h1>
            <p className="mt-2 text-center text-sm text-slate-500"></p>
          </div>
          <div className="order-3 flex flex-wrap justify-end gap-2 text-xs sm:text-sm">
          </div>
        </div>
      </header>

      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">سجل التقارير</h2>
            <p className="text-sm text-slate-500">إجمالي النتائج: {filteredData.length}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Can any={["maintenance-reports:create", "collections:create"]}>
              <Link to="/maintenance-reports/create">
                <Button variant="primary">إضافة تقرير</Button>
              </Link>
            </Can>
            <Button variant="secondary" onClick={handleExportExcel}>تصدير Excel</Button>
          </div>
        </div>

        <DataTable
          showTableToolbar
          routeSlug="maintenance-reports"
          tableName="main"
          data={filteredData}
          columns={columns}
          loading={isLoading}
          pageCount={1}
          totalRecords={filteredData.length}
          pageIndex={0}
          pageSize={10}
          sorting={[]}
          columnFilters={columnFilters}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={setColumnVisibility}
          columnFilterMode="dropdown"
          filterOptionRows={reports}
          onPageChange={() => {}}
          onPageSizeChange={() => {}}
          onSortingChange={() => {}}
          onColumnFiltersChange={(updater) => {
            setColumnFilters(updater);
          }}
        />
      </div>
    </section>
  );
}
