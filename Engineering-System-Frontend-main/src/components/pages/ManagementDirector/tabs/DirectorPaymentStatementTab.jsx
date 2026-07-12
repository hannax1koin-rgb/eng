import React, { useState } from "react";
import { HiMagnifyingGlass } from "react-icons/hi2";
import { FaStar, FaRegStar, FaFileExcel } from "react-icons/fa";
import { useQuery } from "@tanstack/react-query";
import DataTable from "../../../common/DataTabel/DataTable";
import { getPaymentStatement } from "../../../../api/directorDashboardAPI";
import { exportToExcel } from "../../../../utils/excelExport";
import { normalizePaymentStatementRow } from "../../../../utils/paymentStatementFields";

export default function DirectorPaymentStatementTab() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const { data: statementsData, isLoading, refetch } = useQuery({
    queryKey: ["director-payment-statement", fromDate, toDate],
    queryFn: () => getPaymentStatement({ fromDate, toDate }),
  });

  const statements = Array.isArray(statementsData)
    ? statementsData.map(normalizePaymentStatementRow)
    : [];

  const handleSearch = () => {
    refetch();
  };

  const totalPaid = statements.reduce(
    (sum, row) => sum + (row.netExtractWithoutMaterials || row.netExtract || row.contractValue || 0),
    0
  );

  const columns = [
    {
      id: "star",
      header: "",
      cell: ({ row }) => (
        <div className="flex items-center justify-center">
          {(row.original.isStarredNotification || row.original.isUrgent) ? (
            <FaStar className="text-amber-500 size-4" />
          ) : (
            <FaRegStar className="text-gray-300 size-4" />
          )}
        </div>
      ),
      enableSorting: false,
      meta: {},
    },
    {
      id: "committeeNum",
      header: "رقم اللجنة",
      accessorKey: "committeeNum",
      meta: { filterType: "text" },
    },
    {
      id: "contractName",
      header: "اسم العقد",
      accessorKey: "contractName",
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="font-semibold text-sm">{getValue()}</span>,
    },
    {
      id: "priorityType",
      header: "النوع",
      accessorKey: "priorityType",
      meta: { filterType: "text" },
      cell: ({ getValue }) => (
        <span className="bg-blue-50 text-blue-700 rounded-lg px-2 py-0.5 text-xs font-bold inline-block">
          {getValue() || "-"}
        </span>
      ),
    },
    {
      id: "company",
      header: "الشركة",
      accessorFn: (row) => row.company?.companyName || row.company?.name || "-",
      meta: { filterType: "text" },
    },
    {
      id: "organizationalUnit",
      header: "الوحدة التابعة",
      accessorKey: "organizationalUnit",
      meta: { filterType: "text" },
    },
    {
      id: "project",
      header: "المشروع",
      accessorFn: (row) => row.project?.name || "-",
      meta: { filterType: "text" },
    },
    {
      id: "netExtractWithoutMaterials",
      header: "القيمة",
      accessorFn: (row) => {
        const val = row.netExtractWithoutMaterials || row.netExtract || row.contractValue || 0;
        return val.toLocaleString();
      },
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="text-red-600 font-bold">{getValue()}</span>,
    },
    {
      id: "subUnit",
      header: "التمام الفرعي",
      accessorFn: (row) => (row.subUnit === "تم الصرف" ? "تم الصرف" : row.subUnit || "-"),
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="text-green-700 font-semibold">{getValue()}</span>,
    },
    {
      id: "mainUnit",
      header: "التمام الرئيسي",
      accessorFn: (row) => row.mainUnit || "-",
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="font-semibold">{getValue()}</span>,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-white rounded-xl shadow border border-base-200 p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-primary-700 text-lg">بيان الصرف</h3>
          <button
            onClick={() => exportToExcel(statements, columns, "بيان_الصرف")}
            className="bg-primary-100 hover:bg-primary-200 text-primary-700 px-3 py-1.5 rounded text-sm font-bold flex items-center gap-1 transition"
            title="تصدير إكسل"
          >
            <FaFileExcel className="size-4" /> تصدير إكسل
          </button>
        </div>

        <div className="flex flex-wrap items-end gap-4 mb-6 bg-primary-50 p-4 rounded-xl border border-primary-100">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-bold text-primary-600">من تاريخ</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="border border-primary-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-400 outline-none"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-bold text-primary-600">إلى تاريخ</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="border border-primary-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-400 outline-none"
            />
          </div>
          <button
            onClick={handleSearch}
            className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2 rounded-lg shadow transition-colors text-sm font-bold flex items-center gap-2 h-[38px]"
          >
            <HiMagnifyingGlass className="size-5" /> عرض البيان
          </button>
        </div>

        <DataTable
          data={statements}
          columns={columns}
          loading={isLoading}
          pageIndex={0}
          pageSize={statements.length || 10}
          pageCount={1}
          totalRecords={statements.length}
          columnFilterMode="dropdown"
        />

        {statements.length > 0 && (
          <div className="flex items-center justify-between px-4 py-4 bg-primary-50 rounded-b-md border-x border-b border-gray-200 mt-0">
            <span className="text-lg font-bold text-primary-800">إجمالي المنصرف خلال الفترة:</span>
            <span className="text-xl font-bold text-green-700">{totalPaid.toLocaleString()}</span>
          </div>
        )}
      </div>
    </div>
  );
}
