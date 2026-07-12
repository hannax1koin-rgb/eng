// src/components/pages/ProjectStatementRegistration/ProjectStatementRegistration.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";
import { TaskOfficeNav, getTaskOfficeContext } from "../ManagerDashboard/taskOfficeNavigation";

// ---------- STATIC MOCK DATA ----------
// List of projects (for the dropdown)
const projects = [
  { id: "1", code: "PRJ-001", name: "تطوير البنية التحتية" },
  { id: "2", code: "PRJ-002", name: "توريد معدات طبية" },
  { id: "3", code: "PRJ-003", name: "إنشاء محطة معالجة" },
];

// For each project, we have multiple rows in the first table (e.g., sub-projects or branches)
const firstTableData = {
  "1": [
    {
      id: "row1",
      projectCode: "4585551456",
      projectName: "البناء الهندسي رقم 9",
      projectCost: "100,000,000",
      branchCode: "2546",
      branchName: "الفرع 152 للانشاءات",
    },
    {
      id: "row2",
      projectCode: "4585551457",
      projectName: "البناء الهندسي رقم 10",
      projectCost: "85,000,000",
      branchCode: "2547",
      branchName: "فرع القاهرة",
    },
  ],
  "2": [
    {
      id: "row3",
      projectCode: "4585551458",
      projectName: "توريد أجهزة طبية",
      projectCost: "120,000,000",
      branchCode: "2550",
      branchName: "فرع المشتريات",
    },
  ],
  "3": [
    {
      id: "row4",
      projectCode: "4585551459",
      projectName: "محطة معالجة مياه",
      projectCost: "250,000,000",
      branchCode: "2560",
      branchName: "فرع الهندسة",
    },
  ],
};

// Committee data (بيانات اللجنة) – keyed by first table row ID
const committeeData = {
  "row1": [
    { id: "c1", company: "المقاولون العرب", registerNumber: "20526", registerName: "سجل تجاري 1" },
    { id: "c2", company: "شركة الأمل", registerNumber: "454", registerName: "سجل تجاري 2" },
  ],
  "row2": [
    { id: "c3", company: "مؤسسة النور", registerNumber: "1456", registerName: "سجل تجاري 3" },
  ],
  "row3": [
    { id: "c4", company: "مجموعة البناء الحديث", registerNumber: "7890", registerName: "سجل تجاري 4" },
  ],
  "row4": [
    { id: "c5", company: "شركة الطاقة", registerNumber: "1122", registerName: "سجل تجاري 5" },
  ],
};

// Committee members data (بيانات اعضاء اللجنة) – keyed by first table row ID
const committeeMembersData = {
  "row1": [
    { id: "m1", company: "المقاولون العرب", registerNumber: "20526", registerName: "سجل تجاري 1", securityCode: "5454" },
    { id: "m2", company: "شركة الأمل", registerNumber: "454", registerName: "سجل تجاري 2", securityCode: "7018" },
  ],
  "row2": [
    { id: "m3", company: "مؤسسة النور", registerNumber: "1456", registerName: "سجل تجاري 3", securityCode: "44" },
  ],
  "row3": [
    { id: "m4", company: "مجموعة البناء الحديث", registerNumber: "7890", registerName: "سجل تجاري 4", securityCode: "1234" },
  ],
  "row4": [
    { id: "m5", company: "شركة الطاقة", registerNumber: "1122", registerName: "سجل تجاري 5", securityCode: "5678" },
  ],
};

export default function ProjectStatementRegistration() {
  const [searchParams] = useSearchParams();
  const taskContext = useMemo(() => getTaskOfficeContext(searchParams), [searchParams]);
  const [selectedProjectOption, setSelectedProjectOption] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [firstTableRows, setFirstTableRows] = useState([]);
  const [selectedRow, setSelectedRow] = useState(null);

  // Committee table state
  const [committeeRows, setCommitteeRows] = useState([]);
  const [committeeEditingId, setCommitteeEditingId] = useState(null);
  const [committeeEditData, setCommitteeEditData] = useState({});

  // Committee members table state
  const [memberRows, setMemberRows] = useState([]);
  const [memberEditingId, setMemberEditingId] = useState(null);
  const [memberEditData, setMemberEditData] = useState({});

  // Handle project selection
  const handleProjectSelect = (option) => {
    setSelectedProjectOption(option);
    if (option) {
      const project = projects.find(p => p.id === option.value);
      setSelectedProject(project);
      const rows = (firstTableData[option.value] || []).map(r => ({ ...r }));
      setFirstTableRows(rows);
      setSelectedRow(null);
      setCommitteeRows([]);
      setMemberRows([]);
    } else {
      setSelectedProject(null);
      setFirstTableRows([]);
      setSelectedRow(null);
      setCommitteeRows([]);
      setMemberRows([]);
    }
  };

  useEffect(() => {
    if (!taskContext.isTaskContext || selectedProject) return;

    const taskProjectName =
      searchParams.get("projectName") ||
      searchParams.get("name") ||
      searchParams.get("sourceName") ||
      "\u0645\u0635\u062f\u0631 \u0627\u0644\u0645\u0647\u0645\u0629";
    const taskProjectCode =
      searchParams.get("projectCode") ||
      searchParams.get("contractId") ||
      searchParams.get("boqId") ||
      searchParams.get("procurementId") ||
      searchParams.get("subprocurementId") ||
      searchParams.get("extractId") ||
      searchParams.get("projectId") ||
      searchParams.get("sourceId") ||
      taskContext.taskWorkflowId ||
      "";
    const taskOption = {
      value: taskProjectCode || taskContext.taskWorkflowId || "task-project",
      label: taskProjectCode ? `${taskProjectCode} - ${taskProjectName}` : taskProjectName,
    };
    const taskProject = {
      id: taskOption.value,
      code: taskProjectCode || "-",
      name: taskProjectName,
    };

    setSelectedProjectOption(taskOption);
    setSelectedProject(taskProject);
    setFirstTableRows([
      {
        id: "task-row",
        projectCode: taskProject.code,
        projectName: taskProject.name,
        projectCost: "-",
        branchCode: "-",
        branchName: "-",
      },
    ]);
  }, [searchParams, selectedProject, taskContext]);

  // Click on a row in the first table
  const handleRowClick = (row) => {
    setSelectedRow(row);
    // Load committee data for this row
    const committees = (committeeData[row.id] || []).map(c => ({ ...c }));
    setCommitteeRows(committees);
    // Load committee members data for this row
    const members = (committeeMembersData[row.id] || []).map(m => ({ ...m }));
    setMemberRows(members);
    // Reset editing states
    setCommitteeEditingId(null);
    setMemberEditingId(null);
  };

  // ========== Committee Table CRUD ==========
  const addCommitteeRow = () => {
    const newId = Date.now();
    const newRow = { id: newId, company: "", registerNumber: "", registerName: "" };
    setCommitteeRows([...committeeRows, newRow]);
    setCommitteeEditingId(newId);
    setCommitteeEditData(newRow);
  };

  const startEditCommittee = (row) => {
    setCommitteeEditingId(row.id);
    setCommitteeEditData({ ...row });
  };

  const cancelEditCommittee = () => {
    setCommitteeEditingId(null);
    setCommitteeEditData({});
  };

  const saveEditCommittee = () => {
    const updated = committeeRows.map(r => r.id === committeeEditingId ? { ...committeeEditData, id: committeeEditingId } : r);
    setCommitteeRows(updated);
    setCommitteeEditingId(null);
    setCommitteeEditData({});
  };

  const deleteCommittee = (id) => {
    if (window.confirm("هل تريد حذف هذا السجل؟")) {
      setCommitteeRows(committeeRows.filter(r => r.id !== id));
    }
  };

  const handleCommitteeEditChange = (e, field) => {
    setCommitteeEditData(prev => ({ ...prev, [field]: e.target.value }));
  };

  const renderCommitteeRow = (row) => {
    if (committeeEditingId === row.id) {
      return (
        <tr key={row.id} className="bg-yellow-50">
          <td className="border px-2 py-1"><input type="text" value={committeeEditData.company || ""} onChange={(e) => handleCommitteeEditChange(e, "company")} className="w-full border rounded p-1" /></td>
          <td className="border px-2 py-1"><input type="text" value={committeeEditData.registerNumber || ""} onChange={(e) => handleCommitteeEditChange(e, "registerNumber")} className="w-full border rounded p-1" /></td>
          <td className="border px-2 py-1"><input type="text" value={committeeEditData.registerName || ""} onChange={(e) => handleCommitteeEditChange(e, "registerName")} className="w-full border rounded p-1" /></td>
          <td className="border px-2 py-1 text-center">
            <button onClick={saveEditCommittee} className="text-green-600 mx-1">💾</button>
            <button onClick={cancelEditCommittee} className="text-red-600 mx-1">✖</button>
          </td>
        </tr>
      );
    }
    return (
      <tr key={row.id} className="hover:bg-gray-50">
        <td className="border px-2 py-1">{row.company || "-"}</td>
        <td className="border px-2 py-1">{row.registerNumber || "-"}</td>
        <td className="border px-2 py-1">{row.registerName || "-"}</td>
        <td className="border px-2 py-1 text-center">
          <button onClick={() => startEditCommittee(row)} className="text-blue-600 mx-1">✏️</button>
          <button onClick={() => deleteCommittee(row.id)} className="text-red-600 mx-1">🗑️</button>
        </td>
      </tr>
    );
  };

  // ========== Committee Members Table CRUD ==========
  const addMemberRow = () => {
    const newId = Date.now();
    const newRow = { id: newId, company: "", registerNumber: "", registerName: "", securityCode: "" };
    setMemberRows([...memberRows, newRow]);
    setMemberEditingId(newId);
    setMemberEditData(newRow);
  };

  const startEditMember = (row) => {
    setMemberEditingId(row.id);
    setMemberEditData({ ...row });
  };

  const cancelEditMember = () => {
    setMemberEditingId(null);
    setMemberEditData({});
  };

  const saveEditMember = () => {
    const updated = memberRows.map(r => r.id === memberEditingId ? { ...memberEditData, id: memberEditingId } : r);
    setMemberRows(updated);
    setMemberEditingId(null);
    setMemberEditData({});
  };

  const deleteMember = (id) => {
    if (window.confirm("هل تريد حذف هذا العضو؟")) {
      setMemberRows(memberRows.filter(r => r.id !== id));
    }
  };

  const handleMemberEditChange = (e, field) => {
    setMemberEditData(prev => ({ ...prev, [field]: e.target.value }));
  };

  const renderMemberRow = (row) => {
    if (memberEditingId === row.id) {
      return (
        <tr key={row.id} className="bg-yellow-50">
          <td className="border px-2 py-1"><input type="text" value={memberEditData.company || ""} onChange={(e) => handleMemberEditChange(e, "company")} className="w-full border rounded p-1" /></td>
          <td className="border px-2 py-1"><input type="text" value={memberEditData.registerNumber || ""} onChange={(e) => handleMemberEditChange(e, "registerNumber")} className="w-full border rounded p-1" /></td>
          <td className="border px-2 py-1"><input type="text" value={memberEditData.registerName || ""} onChange={(e) => handleMemberEditChange(e, "registerName")} className="w-full border rounded p-1" /></td>
          <td className="border px-2 py-1"><input type="text" value={memberEditData.securityCode || ""} onChange={(e) => handleMemberEditChange(e, "securityCode")} className="w-full border rounded p-1" /></td>
          <td className="border px-2 py-1 text-center">
            <button onClick={saveEditMember} className="text-green-600 mx-1">💾</button>
            <button onClick={cancelEditMember} className="text-red-600 mx-1">✖</button>
          </td>
        </tr>
      );
    }
    return (
      <tr key={row.id} className="hover:bg-gray-50">
        <td className="border px-2 py-1">{row.company || "-"}</td>
        <td className="border px-2 py-1">{row.registerNumber || "-"}</td>
        <td className="border px-2 py-1">{row.registerName || "-"}</td>
        <td className="border px-2 py-1">{row.securityCode || "-"}</td>
        <td className="border px-2 py-1 text-center">
          <button onClick={() => startEditMember(row)} className="text-blue-600 mx-1">✏️</button>
          <button onClick={() => deleteMember(row.id)} className="text-red-600 mx-1">🗑️</button>
        </td>
      </tr>
    );
  };

  const projectOptions = projects.map(p => ({ value: p.id, label: `${p.code} - ${p.name}` }));

  return (
    <div dir="rtl" className="space-y-4">
      {/* Header */}
      <Card className="p-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex flex-col gap-2">
            <span className="border border-gray-300 rounded px-3 py-1 text-sm bg-base">TRDD_UF</span>
            <span className="border border-gray-300 rounded px-3 py-1 text-sm bg-base">20252028</span>
          </div>
          <div className="flex-1 flex justify-center">
            <h1 className="text-xl font-bold bg-primary-500 text-white px-8 py-2 rounded">
              تسجيل بيان المشروع
            </h1>
          </div>
          <div className="flex flex-col gap-2">
            <button className="border border-gray-300 rounded px-3 py-1 text-sm bg-base hover:bg-primary-50">
              قسم المشاريع
            </button>
            <button className="border border-gray-300 rounded px-3 py-1 text-sm bg-base hover:bg-primary-50">
              إدارة العقود
            </button>
          </div>
        </div>
      </Card>

      {/* Project Dropdown */}
      {taskContext.isTaskContext ? (
        <TaskOfficeNav officeKey={taskContext.officeKey} selectedLabel={selectedProjectOption?.label} />
      ) : (
        <Card className="p-4">
          <AppSelect
            options={projectOptions}
            label="\u0627\u062e\u062a\u0631 \u0627\u0644\u0645\u0634\u0631\u0648\u0639"
            placeholder="-- \u0627\u062e\u062a\u0631 \u0645\u0634\u0631\u0648\u0639 --"
            value={selectedProjectOption}
            onChange={handleProjectSelect}
            isClearable
          />
        </Card>
      )}

      {/* First Table (project rows) */}
      {selectedProject && firstTableRows.length > 0 && (
        <Card className="p-4">
          <h3 className="font-bold mb-3">بيانات المشروع</h3>
          <div className="overflow-x-auto">
            <table className="w-full border border-gray-300 text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="border px-3 py-2">رقم المشروع</th>
                  <th className="border px-3 py-2">اسم المشروع</th>
                  <th className="border px-3 py-2">تكلفة المشروع</th>
                  <th className="border px-3 py-2">كود الفرع</th>
                  <th className="border px-3 py-2">اسم الفرع المنفذ</th>
                </tr>
              </thead>
              <tbody>
                {firstTableRows.map((row) => (
                  <tr
                    key={row.id}
                    className={`cursor-pointer hover:bg-gray-100 ${
                      selectedRow?.id === row.id ? "bg-blue-50" : ""
                    }`}
                    onClick={() => handleRowClick(row)}
                  >
                    <td className="border px-3 py-2">{row.projectCode}</td>
                    <td className="border px-3 py-2">{row.projectName}</td>
                    <td className="border px-3 py-2">{row.projectCost}</td>
                    <td className="border px-3 py-2">{row.branchCode}</td>
                    <td className="border px-3 py-2">{row.branchName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Two Parallel Tables (only when a row is selected) */}
      {selectedRow && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Committee Table (بيانات اللجنة) */}
          <Card className="p-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-bold">بيانات اللجنة</h3>
              <Button variant="secondary" size="sm" onClick={addCommitteeRow}>+ إضافة</Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border border-gray-300 text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="border px-2 py-1">الشركة</th>
                    <th className="border px-2 py-1">رقم السجل</th>
                    <th className="border px-2 py-1">رقم اسم السجل</th>
                    <th className="border px-2 py-1">الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {committeeRows.length > 0 ? committeeRows.map(renderCommitteeRow) : (
                    <tr><td colSpan="4" className="text-center py-4 text-gray-500">لا توجد بيانات</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Committee Members Table (بيانات اعضاء اللجنة) */}
          <Card className="p-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-bold">بيانات اعضاء اللجنة</h3>
              <Button variant="secondary" size="sm" onClick={addMemberRow}>+ إضافة</Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border border-gray-300 text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="border px-2 py-1">الشركة</th>
                    <th className="border px-2 py-1">رقم السجل</th>
                    <th className="border px-2 py-1">رقم اسم السجل</th>
                    <th className="border px-2 py-1">كود الموافقة الأمنية</th>
                    <th className="border px-2 py-1">الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {memberRows.length > 0 ? memberRows.map(renderMemberRow) : (
                    <tr><td colSpan="5" className="text-center py-4 text-gray-500">لا توجد بيانات</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {selectedProject && firstTableRows.length === 0 && (
        <div className="text-center py-10 text-gray-500 bg-white shadow rounded-lg">
          لا توجد بيانات لهذا المشروع
        </div>
      )}

      {!selectedProject && !taskContext.isTaskContext && (
        <div className="text-center py-10 text-gray-500 bg-white shadow rounded-lg">
          اختر مشروعاً من القائمة أعلاه
        </div>
      )}
    </div>
  );
}
