import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { FaPrint, FaFileExport } from "react-icons/fa";
import Loading from "../../../common/Loading/Loading";
import EmptyState from "../../../common/EmptyState/EmptyState";
import DataTable from "../../../common/DataTabel/DataTable";
import { getPerformanceOfficeStats, getPerformanceEmployeeStats, getPerformanceOfficeTasks } from "../../../../api/taskWorkflowAPI";
import { getAllUsers } from "../../../../api/taskWorkflowAPI";
import formatNumber from "../../../../utils/formatNumber";
import toast from "react-hot-toast";

const OFFICE_KEYS = [
  { key: "accounts",     label: "مكتب الحسابات" },
  { key: "budget",       label: "مكتب الميزانية" },
  { key: "contracts",    label: "مكتب العقود" },
  { key: "follow_up",    label: "مكتب المتابعة" },
  { key: "maintenance",  label: "مكتب الصيانة" },
  { key: "publishing",   label: "مكتب النشر" },
  { key: "purchasing",   label: "مكتب المشتروات" },
  { key: "supplies",     label: "مكتب التوريدات" },
  { key: "boq_branch",   label: "فرع المقايسات" },
];

export default function BranchesDepartments() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedOffice, setSelectedOffice] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [reportData, setReportData] = useState(null);
  const [generating, setGenerating] = useState(false);

  // Fetch offices stats
  const { data: officesRes } = useQuery({
    queryKey: ["performance-office-stats"],
    queryFn: getPerformanceOfficeStats,
    retry: 1,
  });

  // Fetch employees for selected office
  const { data: employeesRes } = useQuery({
    queryKey: ["performance-employee-stats", selectedOffice],
    queryFn: () => getPerformanceEmployeeStats(selectedOffice),
    enabled: !!selectedOffice,
  });

  const employees = useMemo(() => employeesRes?.data || [], [employeesRes]);

  const handleGenerate = async () => {
    if (!selectedOffice) {
      toast.error("يرجى اختيار مكتب");
      return;
    }
    setGenerating(true);
    try {
      const params = {};
      if (fromDate) params.fromDate = fromDate;
      if (toDate) params.toDate = toDate;
      if (selectedEmployee) params.employeeId = selectedEmployee;

      const res = await getPerformanceOfficeTasks(selectedOffice, params);
      setReportData(res?.data || []);
      toast.success("تم إنشاء التقرير");
    } catch (err) {
      toast.error("حدث خطأ أثناء إنشاء التقرير");
    } finally {
      setGenerating(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const reportColumns = useMemo(() => [
    {
      id: "employeeName",
      header: "الموظف",
      accessorFn: (row) => row.employeeName || row.fullNameArabic || "-",
      meta: { filterType: "text" },
    },
    {
      id: "date",
      header: "التاريخ",
      accessorFn: (row) => row.date ? new Date(row.date).toLocaleDateString("ar-EG") : "-",
      meta: { filterType: "text" },
    },
    {
      id: "taskCount",
      header: "عدد المهام",
      accessorKey: "taskCount",
      meta: { filterType: "text" },
    },
    {
      id: "completions",
      header: "التمامات",
      accessorFn: (row) => {
        if (!row.completions) return "-";
        return Object.entries(row.completions)
          .map(([key, val]) => `${key}: ${val}`)
          .join(" | ");
      },
      meta: { filterType: "text" },
    },
    {
      id: "totalPoints",
      header: "اجمالي النقاط",
      accessorFn: (row) => (row.totalPoints || 0).toLocaleString(),
      meta: { filterType: "text" },
    },
    {
      id: "totalPenalty",
      header: "اجمالي الجزاء",
      accessorFn: (row) => (row.totalPenalty || 0).toLocaleString(),
      meta: { filterType: "text" },
      cell: ({ getValue }) => {
        const val = getValue();
        return <span className={Number(val) < 0 ? "text-red-600 font-bold" : ""}>{val}</span>;
      },
    },
    {
      id: "netTotal",
      header: "الصافي",
      accessorFn: (row) => (row.netTotal || 0).toLocaleString(),
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="font-bold">{getValue()}</span>,
    },
  ], []);

  return (
    <section className="p-4 space-y-4" dir="rtl">
      <h2 className="text-xl font-bold mb-4">متابعة الأفرع والأقسام</h2>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">من تاريخ</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">إلى تاريخ</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">المكتب</label>
            <select
              value={selectedOffice}
              onChange={(e) => { setSelectedOffice(e.target.value); setSelectedEmployee(""); }}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
            >
              <option value="">اختر مكتب</option>
              {OFFICE_KEYS.map((off) => (
                <option key={off.key} value={off.key}>{off.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">الموظف (اختياري)</label>
            <select
              value={selectedEmployee}
              onChange={(e) => setSelectedEmployee(e.target.value)}
              disabled={!selectedOffice}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm"
            >
              <option value="">كل الموظفين</option>
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>{emp.fullNameArabic}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 text-sm font-bold hover:bg-gray-50 transition"
          >
            <FaPrint className="size-4" /> طباعة
          </button>
          <button
            onClick={handleGenerate}
            disabled={generating || !selectedOffice}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-500 text-white text-sm font-bold hover:bg-primary-600 transition disabled:opacity-50"
          >
            <FaFileExport className="size-4" /> {generating ? "جاري إنشاء التقرير..." : "توليد تقرير"}
          </button>
        </div>
      </div>

      {/* Report Table */}
      {generating ? (
        <Loading />
      ) : reportData && reportData.length > 0 ? (
        <div className="print-area">
          <h3 className="text-lg font-bold mb-3 text-gray-700">
            تقرير الأداء
            {selectedOffice && ` - ${OFFICE_KEYS.find(o => o.key === selectedOffice)?.label}`}
          </h3>
          <DataTable
            data={reportData}
            columns={reportColumns}
            loading={false}
            pageIndex={0}
            pageSize={reportData.length || 10}
            pageCount={1}
            totalRecords={reportData.length}
            columnFilterMode="dropdown"
        disableServerSuggestions={true}
            showTableToolbar={false}
          />
        </div>
      ) : reportData && reportData.length === 0 ? (
        <EmptyState title="لا توجد نتائج" description="لم يتم العثور على بيانات للفترة المحددة" />
      ) : null}
    </section>
  );
}

