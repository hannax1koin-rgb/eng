import React, { useState, useMemo, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { HiCalendar, HiCog6Tooth, HiPrinter, HiDocumentArrowDown } from "react-icons/hi2";
import { FaFileExcel } from "react-icons/fa";
import toast from "react-hot-toast";
import Loading from "../../../common/Loading/Loading";
import DataTable from "../../../common/DataTabel/DataTable";
import { getEmployeePerformanceReport } from "../../../../api/workflowActivityAPI";
import { getUnitsTree } from "../../../../api/organizationUnitsAPI";
import { getUsers } from "../../../../api/userAPI";
import { useQuery } from "@tanstack/react-query";
import { exportToExcel } from "../../../../utils/excelExport";

const OFFICE_LABEL_TO_KEY = {
  "مكتب المتابعة": "follow_up",
  "فرع المقايسات": "boq_branch",
  "مكتب النشر": "publishing",
  "مكتب العقود": "contracts",
  "مكتب التوريدات": "supplies",
  "مكتب المشتريات": "purchasing",
  "مكتب الصيانة": "maintenance",
  "مكتب الميزانية": "budget",
  "مكتب الحسابات": "accounts",
};

export default function BranchDepartmentMonitoringTab() {
  const navigate = useNavigate();
  const printRef = useRef(null);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedOfficeName, setSelectedOfficeName] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [reportData, setReportData] = useState(null);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const { data: treeData } = useQuery({
    queryKey: ["units-tree"],
    queryFn: getUnitsTree,
  });

  const { data: usersData } = useQuery({
    queryKey: ["users-all-report"],
    queryFn: () => getUsers({ page: 1, limit: 1000, isDeleted: false }),
  });

  const offices = useMemo(() => {
    if (!treeData) return [];
    const raw = treeData.data || treeData.tree || treeData || [];
    const arr = Array.isArray(raw) ? raw : [];
    const all = [];
    const flatten = (items) => {
      for (const item of items) {
        if (["MAIN_UNIT", "SUB_UNIT", "DEPARTMENT"].includes(item.type)) {
          all.push(item);
        }
        if (item.children?.length) flatten(item.children);
      }
    };
    flatten(arr);
    return all;
  }, [treeData]);

  const users = useMemo(() => {
    if (!usersData) return [];
    const raw = usersData.data || usersData.users || [];
    return Array.isArray(raw) ? raw : [];
  }, [usersData]);

  const filteredUsers = useMemo(() => {
    if (!selectedOfficeName || !users.length) return users;
    const officeKey = OFFICE_LABEL_TO_KEY[selectedOfficeName];
    if (!officeKey) return users;
    return users.filter((u) => {
      if (!u.office) return false;
      const userOffice = u.office.toLowerCase().replace(/\s+/g, "_");
      const normalizedUserOffice = userOffice === "supplies" ? "supply" : userOffice;
      return normalizedUserOffice === officeKey || u.office === selectedOfficeName;
    });
  }, [users, selectedOfficeName]);

  const handleGenerate = async () => {
    if (!fromDate || !toDate) {
      toast.error("يرجى تحديد تاريخ البداية والنهاية");
      return;
    }
    setIsGenerating(true);
    try {
      const officeKey = selectedOfficeName ? OFFICE_LABEL_TO_KEY[selectedOfficeName] : undefined;
      const result = await getEmployeePerformanceReport({
        fromDate,
        toDate,
        officeKey: officeKey || undefined,
        employeeId: selectedEmployee || undefined,
      });
      setReportData(result);
      setHasGenerated(true);
    } catch {
      toast.error("حدث خطأ أثناء توليد التقرير");
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      window.print();
      return;
    }

    const styles = Array.from(document.styleSheets)
      .map((sheet) => {
        try {
          return Array.from(sheet.cssRules || [])
            .map((rule) => rule.cssText)
            .join("\n");
        } catch {
          return "";
        }
      })
      .join("\n");

    const headerHTML = `
      <div class="print-header">
        <div class="print-header-title">تقرير أداء الموظفين</div>
        <div class="print-header-meta">
          <span>من: ${fromDate}</span>
          <span>إلى: ${toDate}</span>
          ${selectedOfficeName ? `<span>المكتب: ${selectedOfficeName}</span>` : ""}
        </div>
      </div>
    `;

    const employeeHTML = (employees || [])
      .map(
        (emp, idx) => `
      <div class="print-employee-section ${idx > 0 ? "print-page-break" : ""}">
        <div class="print-employee-header">
          <span class="print-employee-name">${emp.employeeName}</span>
          <span class="print-employee-summary">
            الإجمالي: ${emp.summary?.totalTasks || 0} مهام | النقاط: ${emp.summary?.totalPoints || 0} | الجزاء: ${emp.summary?.totalPenalty || 0} | الصافي: ${emp.summary?.netTotal || 0}
          </span>
        </div>
        <table class="print-table">
          <thead>
            <tr>
              <th>التاريخ</th>
              <th>عدد المهام</th>
              ${(() => {
                const labelSet = new Set();
                for (const rec of emp.records || []) {
                  if (rec.completions) Object.keys(rec.completions).forEach((k) => labelSet.add(k));
                }
                return Array.from(labelSet).map((l) => `<th>${l}</th>`).join("");
              })()}
              <th>إجمالي النقاط</th>
              <th>إجمالي الجزاء</th>
              <th>الصافي</th>
            </tr>
          </thead>
          <tbody>
            ${(emp.records || [])
              .map(
                (rec) => `
              <tr>
                <td>${rec.date}</td>
                <td>${rec.tasksCount}</td>
                ${(() => {
                  const labelSet = new Set();
                  for (const r of emp.records || []) {
                    if (r.completions) Object.keys(r.completions).forEach((k) => labelSet.add(k));
                  }
                  return Array.from(labelSet)
                    .map((l) => {
                      const c = rec.completions?.[l];
                      if (!c) return '<td class="cell-empty">-</td>';
                      const parts = [];
                      if (c.points) parts.push(`+${c.points}`);
                      if (c.penalty < 0) parts.push(`${c.penalty}`);
                      const val = parts.join(" / ") || "0";
                      const cls = val.includes("-") ? "cell-negative" : "cell-positive";
                      return `<td class="${cls}">${val}</td>`;
                    })
                    .join("");
                })()}
                <td class="cell-positive">${rec.totalPoints || 0}</td>
                <td class="${(rec.totalPenalty || 0) < 0 ? "cell-negative" : ""}">${rec.totalPenalty || 0}</td>
                <td class="${(rec.netTotal || 0) < 0 ? "cell-negative" : "cell-positive"}">${rec.netTotal || 0}</td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `
      )
      .join("");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html dir="rtl">
      <head>
        <meta charset="utf-8">
        <title>تقرير أداء الموظفين</title>
        <style>
          ${styles}
          @page {
            size: A4 landscape;
            margin: 15mm;
          }
          body {
            font-family: 'Segoe UI', Tahoma, sans-serif;
            background: white;
            padding: 0;
            margin: 0;
            color: #1a202c;
          }
          .print-header {
            text-align: center;
            padding: 20px 0 15px;
            border-bottom: 3px double #1a56db;
            margin-bottom: 20px;
          }
          .print-header-title {
            font-size: 22px;
            font-weight: 900;
            color: #1a56db;
          }
          .print-header-meta {
            font-size: 13px;
            color: #4a5568;
            margin-top: 6px;
            display: flex;
            justify-content: center;
            gap: 20px;
          }
          .print-employee-section {
            margin-bottom: 25px;
            page-break-inside: avoid;
          }
          .print-page-break {
            page-break-before: always;
          }
          .print-employee-header {
            background: #eef2ff;
            padding: 10px 14px;
            border-radius: 6px 6px 0 0;
            border: 1px solid #c7d2fe;
            border-bottom: none;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .print-employee-name {
            font-size: 16px;
            font-weight: 800;
            color: #1a56db;
          }
          .print-employee-summary {
            font-size: 12px;
            color: #374151;
          }
          .print-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 12px;
            border: 1px solid #d1d5db;
          }
          .print-table th {
            background: #1a56db;
            color: white;
            padding: 8px 6px;
            font-weight: 700;
            text-align: center;
            border: 1px solid #1e40af;
            white-space: nowrap;
          }
          .print-table td {
            padding: 6px;
            text-align: center;
            border: 1px solid #d1d5db;
          }
          .print-table tr:nth-child(even) {
            background: #f9fafb;
          }
          .print-table tr:hover {
            background: #eef2ff;
          }
          .cell-positive {
            color: #16a34a;
            font-weight: 700;
          }
          .cell-negative {
            color: #dc2626;
            font-weight: 700;
          }
          .cell-empty {
            color: #9ca3af;
          }
          .print-footer {
            text-align: center;
            font-size: 11px;
            color: #9ca3af;
            margin-top: 20px;
            padding-top: 10px;
            border-top: 1px solid #e5e7eb;
          }
          @media print {
            .no-print { display: none !important; }
          }
        </style>
      </head>
      <body>
        ${headerHTML}
        ${employeeHTML}
        <div class="print-footer">تم التوليد في ${new Date().toLocaleDateString("ar-EG")}</div>
        <script>
          window.onload = function() { window.print(); window.close(); }
        <\/script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  const employees = reportData?.employees || [];

  const buildColumns = useCallback((records) => {
    const labelSet = new Set();
    for (const rec of records) {
      if (rec.completions) {
        Object.keys(rec.completions).forEach((k) => labelSet.add(k));
      }
    }
    const completionLabels = Array.from(labelSet);
    const cols = [
      { id: "date", header: "التاريخ", accessorKey: "date", meta: { filterType: "text" } },
      { id: "tasksCount", header: "عدد المهام", accessorKey: "tasksCount", meta: { filterType: "text" } },
      ...completionLabels.map((label) => ({
        id: `completion_${label}`,
        header: label,
        accessorFn: (row) => {
          const c = row.completions?.[label];
          if (!c) return "-";
          const parts = [];
          if (c.points) parts.push(`+${c.points}`);
          if (c.penalty < 0) parts.push(`${c.penalty}`);
          return parts.join(" / ") || "0";
        },
        meta: { filterType: "text" },
        cell: ({ getValue }) => {
          const val = getValue();
          if (!val || val === "-") return <span className="text-gray-400">-</span>;
          if (val.includes("-")) return <span className="text-red-600 font-bold">{val}</span>;
          return <span className="text-green-600 font-bold">{val}</span>;
        },
      })),
      { id: "totalPoints", header: "إجمالي النقاط", accessorFn: (row) => row.totalPoints || 0, meta: { filterType: "text" },
        cell: ({ getValue }) => <span className="text-green-600 font-bold">{getValue()}</span>,
      },
      { id: "totalPenalty", header: "إجمالي الجزاء", accessorFn: (row) => row.totalPenalty || 0, meta: { filterType: "text" },
        cell: ({ getValue }) => {
          const v = getValue();
          return <span className={v < 0 ? "text-red-600 font-bold" : "text-gray-600"}>{v}</span>;
        },
      },
      { id: "netTotal", header: "الصافي", accessorFn: (row) => row.netTotal || 0, meta: { filterType: "text" },
        cell: ({ getValue }) => {
          const v = getValue();
          return <span className={v < 0 ? "text-red-600 font-bold" : "text-green-600 font-bold"}>{v}</span>;
        },
      },
    ];
    return cols;
  }, []);

  return (
    <div className="flex flex-col gap-6 no-print">
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={() => navigate("/calendar")}
          className="bg-white border border-blue-300 hover:bg-blue-50 text-blue-700 px-4 py-2 rounded-lg shadow-sm transition-colors text-sm font-bold flex items-center gap-2"
        >
          <HiCalendar className="size-4" /> تعديل الإجازات الرسمية
        </button>
        <button
          onClick={() => navigate("/performance-rate-settings")}
          className="bg-white border border-purple-300 hover:bg-purple-50 text-purple-700 px-4 py-2 rounded-lg shadow-sm transition-colors text-sm font-bold flex items-center gap-2"
        >
          <HiCog6Tooth className="size-4" /> تعديل معدلات الأداء
        </button>
      </div>

      <div className="bg-white rounded-xl shadow border border-base-200 p-4">
        <h3 className="font-bold text-primary-700 mb-4">توليد تقرير الأداء</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-bold text-gray-600">من تاريخ</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-400 outline-none"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-bold text-gray-600">إلى تاريخ</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-400 outline-none"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-bold text-gray-600">المكتب</label>
            <select
              value={selectedOfficeName}
              onChange={(e) => { setSelectedOfficeName(e.target.value); setSelectedEmployee(""); }}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-400 outline-none bg-white"
            >
              <option value="">كل المكاتب</option>
              {offices.map((office) => (
                <option key={office._id} value={office.name}>{office.name}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-bold text-gray-600">اسم الموظف (اختياري)</label>
            <select
              value={selectedEmployee}
              onChange={(e) => setSelectedEmployee(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-400 outline-none bg-white"
            >
              <option value="">كل الموظفين</option>
              {filteredUsers.map((user) => (
                <option key={user._id} value={user._id}>
                  {user.fullNameArabic || user.fullNameEnglish || user.username}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2 rounded-lg shadow transition-colors text-sm font-bold flex items-center gap-2"
          >
            <HiDocumentArrowDown className="size-5" /> توليد تقرير
          </button>
          {hasGenerated && (
            <>
              <button
                onClick={() => {
                  employees.forEach((emp) => {
                    const cols = buildColumns(emp.records || []);
                    exportToExcel(emp.records || [], cols, emp.employeeName);
                  });
                  toast.success("تم تصدير ملفات الإكسل");
                }}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg shadow transition-colors text-sm font-bold flex items-center gap-2"
              >
                <FaFileExcel className="size-4" /> تصدير إكسل
              </button>
              <button
                onClick={handlePrint}
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg shadow transition-colors text-sm font-bold flex items-center gap-2"
              >
                <HiPrinter className="size-4" /> طباعة
              </button>
            </>
          )}
        </div>
      </div>

      {isGenerating && <Loading />}

      {hasGenerated && !isGenerating && (
        <div ref={printRef} className="bg-white rounded-xl shadow border border-base-200 overflow-hidden">
          <div className="p-4 bg-gradient-to-l from-emerald-400 via-emerald-500 to-emerald-600 border-b border-emerald-400 no-print">
            <h3 className="font-bold text-white">تقرير أداء الموظفين</h3>
            <p className="text-xs text-emerald-100">
              من {fromDate} إلى {toDate}
              {selectedOfficeName && ` - المكتب: ${selectedOfficeName}`}
            </p>
          </div>
          {employees.length === 0 ? (
            <div className="p-8 text-center text-gray-500">لا توجد بيانات للأداء في هذه الفترة</div>
          ) : (
            <div className="p-4 space-y-6">
              {employees.map((emp, idx) => {
                const cols = buildColumns(emp.records || []);
                return (
                  <div key={emp.employeeId || idx} className="border border-gray-200 rounded-lg overflow-hidden">
                    <div className="bg-gray-50 px-4 py-2 border-b border-gray-200 flex justify-between items-center">
                      <span className="font-bold text-primary-700">{emp.employeeName}</span>
                      <span className="text-sm text-gray-600">
                        الإجمالي: {emp.summary?.totalTasks || 0} مهام | النقاط: {emp.summary?.totalPoints || 0} | الجزاء: {emp.summary?.totalPenalty || 0} | الصافي: <span className={emp.summary?.netTotal < 0 ? "text-red-600 font-bold" : "text-green-600 font-bold"}>{emp.summary?.netTotal || 0}</span>
                      </span>
                    </div>
                    <DataTable
                      data={emp.records || []}
                      columns={cols}
                      loading={false}
                      pageIndex={0}
                      pageSize={(emp.records || []).length || 10}
                      pageCount={1}
                      totalRecords={(emp.records || []).length}
                      columnFilterMode="dropdown"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
