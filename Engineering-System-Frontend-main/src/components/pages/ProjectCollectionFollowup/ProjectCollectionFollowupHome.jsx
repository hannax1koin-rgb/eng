// src/components/pages/ProjectCollectionFollowup/SupplyOrdersFinancialBranchReport.jsx
import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";

// Components
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import DataTable from "../../common/DataTabel/DataTable";
import Loading from "../../common/Loading/Loading";
import { getPurchasesOfficeList } from "../../../api/purchasesOfficeAPI";
import { getProcurements } from "../../../api/procurementsAPI";

const styles = {
  page: "space-y-6 px-1 pb-4",
  hero: "rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-slate-100 p-5 shadow-sm sm:p-6",
  heroRow: "flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between",
  actions: "flex flex-wrap items-center gap-2 sm:gap-3",
  tableWrapper: "overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm",
  empty: "flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 text-center",
  emptyTitle: "text-base font-semibold text-slate-700",
  emptyText: "mt-2 text-sm text-slate-500",
};

const fetchSupplyOrdersReport = async ({ page, limit, globalFilter }) => {
  const purchasesParams = {
    page: 1,
    limit: 1000,
    search: globalFilter,
    taskTypes: "امر توريد,طلب تدبير",
  };

  const purchasesResponse = await getPurchasesOfficeList(purchasesParams);
  const purchasesDocs = purchasesResponse.data.docs || [];

  const procResponse = await getProcurements({ page: 1, limit: 1000 });
  const procurementDocs = procResponse.data || [];

  const merged = [];
  const processedTaskIds = new Set();

  purchasesDocs.forEach((doc) => {
    const history = doc.supplyOrdersHistory || [];
    const taskId = doc.taskId?._id || doc.taskId;
    if (taskId) processedTaskIds.add(taskId.toString());

    if (history.length > 0) {
      history.forEach((order) => {
        merged.push({
          ...order,
          orderNumber: order.supplyOrderNumber || doc.supplyOrderNumber,
          orderDate: order.supplyOrderDate ? new Date(order.supplyOrderDate).toLocaleDateString("ar-EG") : "-",
          disbursedValue: order.spentValue || 0,
          projectName: doc.projectName || order.projectName || doc.mainProject?.name,
          projectCode: doc.projectCode || doc.mainProject?.code || "-",
          companyName: doc.companyId?.companyName || order.companyName || "-",
          employeeName: order.employeeName || doc.responsibleEmployee || "-",
          settlementEntryDate: order.settlementEntryDate,
          settlementExitDate: order.settlementExitDate,
          _id: `${doc._id}_${order.supplyOrderNumber}_${order.supplyOrderDate}`,
        });
      });
    } else {
      merged.push({
        orderNumber: doc.supplyOrderNumber || "-",
        orderDate: doc.createdAt ? new Date(doc.createdAt).toLocaleDateString("ar-EG") : "-",
        disbursedValue: 0,
        projectName: doc.projectName || doc.mainProject?.name || "-",
        projectCode: doc.projectCode || doc.mainProject?.code || "-",
        companyName: doc.companyId?.companyName || "-",
        employeeName: doc.responsibleEmployee || "-",
        _id: doc._id,
      });
    }
  });

  procurementDocs.forEach((proc) => {
    if (!processedTaskIds.has(proc._id.toString())) {
      merged.push({
        orderNumber: proc.name || "-",
        orderDate: new Date(proc.createdAt).toLocaleDateString("ar-EG"),
        disbursedValue: 0,
        projectName: proc.project?.name || "-",
        projectCode: proc.project?.code || "-",
        companyName: proc.company?.companyName || "-",
        employeeName: proc.createdBy?.fullNameArabic || "-",
        _id: proc._id,
      });
    }
  });

  const total = merged.length;
  const totalPages = Math.ceil(total / limit);
  const paginatedData = merged.slice(page * limit, (page + 1) * limit);

  return {
    data: paginatedData,
    total,
    totalPages,
    page: page + 1,
    limit,
  };
};

export default function SupplyOrdersFinancialBranchReport() {
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState([]);
  const [sorting, setSorting] = useState([]);

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["supply-orders-financial-branch", pageIndex, pageSize, globalFilter, sorting, columnFilters],
    queryFn: () =>
      fetchSupplyOrdersReport({
        page: pageIndex,
        limit: pageSize,
        sorting,
        columnFilters,
        globalFilter,
      }),
    keepPreviousData: true,
  });

  const columns = useMemo(
    () => [
      { id: "serial", header: "م", accessorKey: "serial", cell: ({ row }) => <span className="font-medium text-slate-700">{row.index + 1 + pageIndex * pageSize}</span>, enableSorting: false, enableFilter: false, size: 50 },
      { id: "orderNumber", header: "رقم أمر التوريد", accessorKey: "orderNumber", cell: ({ row }) => <span className="font-semibold text-slate-900">{row.original.orderNumber}</span>, meta: { filterType: "text" } },
      { id: "companyName", header: "اسم الشركة", accessorKey: "companyName", cell: ({ row }) => <span className="text-slate-700">{row.original.companyName}</span>, meta: { filterType: "text" } },
      { id: "projectName", header: "مسمى المشروع", accessorKey: "projectName", cell: ({ row }) => <span className="text-slate-700">{row.original.projectName}</span>, meta: { filterType: "text" } },
      { id: "disbursedValue", header: "قيمة المنصرف", accessorKey: "disbursedValue", cell: ({ row }) => <span className="font-mono text-sm font-semibold text-emerald-700">{row.original.disbursedValue?.toLocaleString()} ج.م</span>, meta: { filterType: "number" } },
      { id: "employeeName", header: "اسم الموظف", accessorKey: "employeeName", cell: ({ row }) => <span className="text-slate-700">{row.original.employeeName}</span>, meta: { filterType: "text" } },
      { id: "orderDate", header: "تاريخ أمر التوريد", accessorKey: "orderDate", cell: ({ row }) => <span className="text-slate-700">{row.original.orderDate}</span>, meta: { filterType: "date" } },
      { id: "settlementEntryDate", header: "تاريخ دخول التسوية للفرع", accessorKey: "settlementEntryDate", cell: ({ row }) => <span className="text-slate-700">{row.original.settlementEntryDate ? new Date(row.original.settlementEntryDate).toLocaleDateString("ar-EG") : "—"}</span>, meta: { filterType: "date" } },
      { id: "settlementExitDate", header: "تاريخ خروج التسوية من الفرع", accessorKey: "settlementExitDate", cell: ({ row }) => <span className="text-slate-700">{row.original.settlementExitDate ? new Date(row.original.settlementExitDate).toLocaleDateString("ar-EG") : "—"}</span>, meta: { filterType: "date" } },
    ],
    [pageIndex, pageSize],
  );

  const filterOptionRows = useMemo(
    () =>
      (data?.data || []).map((row) => ({
        orderNumber: row.orderNumber,
        companyName: row.companyName,
        projectName: row.projectName,
        disbursedValue: row.disbursedValue,
        employeeName: row.employeeName,
        orderDate: row.orderDate,
        settlementEntryDate: row.settlementEntryDate,
        settlementExitDate: row.settlementExitDate,
      })),
    [data?.data],
  );

  const handleExport = () => {
    toast.success("سيتم التصدير قريباً");
  };

  return (
    <section className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.heroRow}>
          <PageTitle
            title="بيان بأوامر التوريد التي تم إرسالها للفرع المالي"
            subTitle="عرض أوامر التوريد مع تفاصيل الصرف والتسويات في واجهة موحدة وقابلة للتصفية"
          />

          <div className={styles.actions}>
            <Button variant="secondary" onClick={handleExport}>تصدير البيانات</Button>
            <Button variant="secondary" onClick={() => refetch()}>{isFetching ? "جارِ التحديث..." : "تحديث البيانات"}</Button>
          </div>
        </div>
      </header>

      {data?.data?.length > 0 ? (
        <div className={styles.tableWrapper}>
          <DataTable
            showTableToolbar
            routeSlug="supply-orders-financial-branch"
            tableName="main"
            data={data?.data || []}
            columns={columns}
            columnFilterMode="dropdown"
            filterOptionRows={filterOptionRows}
            loading={isLoading}
            pageCount={data?.totalPages || 0}
            totalRecords={data?.total || 0}
            pageIndex={pageIndex}
            pageSize={pageSize}
            sorting={sorting}
            onPageChange={setPageIndex}
            onPageSizeChange={setPageSize}
            onSortingChange={setSorting}
            columnFilters={columnFilters}
            onColumnFiltersChange={(updater) => {
              setColumnFilters(updater);
              setPageIndex(0);
            }}
            globalFilter={globalFilter}
            onGlobalFilterChange={setGlobalFilter}
          />
        </div>
      ) : (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>لا توجد أوامر توريد مطابقة للبحث الحالي</p>
          <p className={styles.emptyText}>قم بتعديل خيارات البحث أو إعادة تحميل البيانات لعرض أحدث السجلات.</p>
        </div>
      )}
    </section>
  );
}
