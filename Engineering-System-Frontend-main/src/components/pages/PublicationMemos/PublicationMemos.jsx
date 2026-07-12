import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import AppSelect from "../../ui/AppSelect/AppSelect";
import * as publicationOfficeAPI from "../../../api/publicationOfficeAPI";
import * as contractsOfficeAPI from "../../../api/contractsOfficeAPI";
import { useLocation } from "react-router-dom";
import useEntitySearch from "../PublishingOffice/useEntitySearch";
import { TaskOfficeNav, useTaskLinkedEntity } from "../ManagerDashboard/taskOfficeNavigation";

const resolveBranchData = (details) => {
  const units = details?.organizationalUnit || [];
  if (!Array.isArray(units) || units.length === 0) {
    return {
      branchCode: details?.mainUnit || "-",
      branchName: details?.subUnit || "-",
    };
  }
  const unit = units[0];
  const parent = unit?.parent;
  if (unit?.type === "DEPARTMENT" && parent) {
    return {
      branchCode: parent.name || "-",
      branchName: unit.name || "-",
    };
  }
  if (unit?.type === "SUB_UNIT") {
    return {
      branchCode: unit.name || "-",
      branchName: unit.name || "-",
    };
  }
  return {
    branchCode: unit?.name || details?.mainUnit || "-",
    branchName: unit?.name || details?.subUnit || "-",
  };
};

const memoActions = ["أ", "ب", "ش", "خطاب"];
const taskTypeMapAr = {
  contract: "عقد",
  boq: "مقايسة",
  procurement: "امر توريد",
  extractAdvance: "مستخلص",
};

const panelClass = "border-slate-200 bg-white/95 p-0 shadow-[0_18px_60px_rgba(15,23,42,0.08)]";
const statCardClass = "rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3";
const tableHeadClass = "px-4 py-4 text-right text-xs font-bold uppercase tracking-wide text-slate-500";
const tableCellClass = "border-t border-slate-100 px-4 py-4 align-middle text-sm text-slate-700";
const actionButtonClass = "rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500";

export default function PrintMemorandumsPage() {
  const location = useLocation();
  const isContractsOffice = location.pathname.startsWith("/contracts-office");
  const { options, handleSelect, isLoading: searchLoading } = useEntitySearch();
  const [selectedEntityOption, setSelectedEntityOption] = useState(null);
  const [tableRows, setTableRows] = useState([]);
  const [publicationId, setPublicationId] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const selectedRow = tableRows[0];
  const workspaceLabel = isContractsOffice ? "إدارة العقود" : "مكتب النشر";
  const sourceStatus = selectedEntityOption?.label || "لم يتم اختيار مصدر";

  const dashboardStats = useMemo(
    () => [
      { label: "المذكرات", value: tableRows.length },
      { label: "نوع المصدر", value: selectedEntityOption ? taskTypeMapAr[selectedEntityOption.entityType] || "عقد" : "-" },
      { label: "التصنيف", value: selectedRow?.militaryOrCivil || "-" },
      { label: "الفرع المنفذ", value: selectedRow?.branchName || "-" },
    ],
    [selectedEntityOption, selectedRow, tableRows.length],
  );

  const onEntityChange = async (option) => {
    setSelectedEntityOption(option);
    if (!option) {
      setTableRows([]);
      setPublicationId(null);
      return;
    }

    const selected = await handleSelect(option);
    const details = selected?.details || {};
    const taskType = taskTypeMapAr[option.entityType] || "عقد";
    const { branchName } = resolveBranchData(details);

    try {
      const result = isContractsOffice
        ? await contractsOfficeAPI.findOrCreateContractsOffice({
            taskId: option.value,
            taskType,
            mainProject: details?.project?._id || details?.project,
          })
        : await publicationOfficeAPI.findOrCreatePublicationOffice({
            taskId: option.value,
            taskType,
            mainProject: details?.project?._id || details?.project,
          });
      const pub = result?.data || result;
      setPublicationId(pub._id);

      setTableRows([
        {
          id: details._id || details.id,
          projectCode: details.projectCode || details.code || details.contractNumber || "-",
          projectName: details.projectName || details.name || details.title || "-",
          projectCost: (details.estimatedCost?.value || details.estimatedCost || details.value || 0).toLocaleString(),
          code: pub.projectTypeCode || "-",
          branchName,
          militaryOrCivil: pub.militaryOrCivil || "مدني",
        },
      ]);
    } catch {
      toast.error("فشل تحميل بيانات المشروع");
    }
  };

  const onMilitaryCivilChange = (rowId, value) => {
    setTableRows((prevRows) => prevRows.map((row) => (row.id === rowId ? { ...row, militaryOrCivil: value } : row)));
  };

  const handleActionClick = (row, action) => {
    toast.info(`تم النقر على "${action}" للصف: ${row.projectName}`);
  };

  const handleSave = async () => {
    if (!publicationId) return;
    try {
      setIsSaving(true);
      const payload = {
        militaryOrCivil: tableRows[0]?.militaryOrCivil,
      };
      if (isContractsOffice) {
        await contractsOfficeAPI.updateContractsOffice(publicationId, payload);
      } else {
        await publicationOfficeAPI.updatePublicationOffice(publicationId, payload);
      }
      toast.success("تم حفظ البيانات بنجاح");
    } catch {
      toast.error("فشل حفظ البيانات");
    } finally {
      setIsSaving(false);
    }
  };

  const taskContext = useTaskLinkedEntity({
    options,
    selectedOption: selectedEntityOption,
    onSelect: onEntityChange,
  });

  return (
    <div dir="rtl" className="min-h-screen bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.10),transparent_32rem),linear-gradient(180deg,#f8fafc_0%,#eef2f7_100%)] px-3 py-4 text-slate-900 sm:px-5 lg:px-8">
      <div className="mx-auto max-w-10xl space-y-6">
        <Card className={`${panelClass} overflow-hidden`}>
          <div className="border-b border-slate-100 bg-white px-5 py-6 sm:px-7 lg:px-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-3">
                <span className="inline-flex w-fit rounded-full border border-primary-100 bg-primary-50 px-3 py-1 text-xs font-bold tracking-wide text-primary-700">
                  {workspaceLabel}
                </span>
                <div>
                  <h1 className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">طباعة مذكرات النشر</h1>
                  <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-500">
                    
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[34rem]">
                {dashboardStats.map((stat) => (
                  <div key={stat.label} className={statCardClass}>
                    <p className="text-xs font-semibold text-slate-500">{stat.label}</p>
                    <p className="mt-1 truncate text-lg font-black text-slate-900" title={String(stat.value)}>
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-5 bg-slate-50/70 px-5 py-5 sm:px-7 lg:grid-cols-[1fr_auto] lg:px-8">
            {taskContext.isTaskContext ? (
              <TaskOfficeNav officeKey={taskContext.officeKey} selectedLabel={selectedEntityOption?.label} />
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <AppSelect
                options={options}
                label="اختر المشروع (اسم المشروع / كود المشروع)"
                placeholder="-- اختر من القائمة --"
                value={selectedEntityOption}
                onChange={onEntityChange}
                isLoading={searchLoading}
                isClearable
                />
              </div>
            )}
            <div className="flex flex-col justify-center rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm lg:min-w-64">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">الحالة الحالية</p>
              <p className="mt-1 line-clamp-2 text-sm font-bold text-slate-800">{sourceStatus}</p>
            </div>
          </div>
        </Card>

        <Card className={`${panelClass} overflow-hidden`}>
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-xl font-black text-slate-950">سجل مذكرات النشر</h2>
              <p className="mt-1 text-sm leading-6 text-slate-500"></p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700">
              {tableRows.length ? "جاهز للمراجعة والحفظ" : "بانتظار اختيار مشروع"}
            </div>
          </div>

          <div className="p-5 sm:p-7">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className={tableHeadClass}>رقم المشروع</th>
                      <th className={tableHeadClass}>اسم المشروع</th>
                      <th className={`${tableHeadClass} text-center`}>تكلفة المشروع</th>
                      <th className={`${tableHeadClass} text-center`}>الكود</th>
                      <th className={tableHeadClass}>اسم الفرع المنفذ</th>
                      <th className={`${tableHeadClass} text-center`}>عسكري / مدني</th>
                      <th className={`${tableHeadClass} text-center`}>طباعة مذكرة النشر</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tableRows.length ? (
                      tableRows.map((row) => (
                        <tr key={row.id} className="transition-colors hover:bg-slate-50/80">
                          <td className={`${tableCellClass} text-center font-black text-slate-900`}>{row.projectCode}</td>
                          <td className={`${tableCellClass} min-w-72 font-semibold text-slate-900`}>{row.projectName}</td>
                          <td className={`${tableCellClass} text-center font-bold text-slate-800`}>{row.projectCost}</td>
                          <td className={`${tableCellClass} text-center`}>{row.code}</td>
                          <td className={tableCellClass}>{row.branchName}</td>
                          <td className={`${tableCellClass} text-center`}>
                            <select
                              value={row.militaryOrCivil || "مدني"}
                              onChange={(e) => onMilitaryCivilChange(row.id, e.target.value)}
                              className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-800 shadow-sm outline-none transition focus:border-primary-300 focus:ring-2 focus:ring-primary-100"
                            >
                              <option value="مدني">مدني</option>
                              <option value="عسكري">عسكري</option>
                            </select>
                          </td>
                          <td className={`${tableCellClass} whitespace-nowrap text-center`}>
                            <div className="flex flex-wrap justify-center gap-2">
                              {memoActions.map((action) => (
                                <button key={action} type="button" onClick={() => handleActionClick(row, action)} className={actionButtonClass}>
                                  {action}
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="7" className="py-16 text-center">
                          <div className="mx-auto max-w-lg px-6">
                            <p className="text-lg font-black text-slate-900">ابدأ باختيار مشروع</p>
                            <p className="mt-2 text-sm leading-7 text-slate-500">
                              اختر مشروعاً من القائمة أعلاه لعرض بيانات مذكرات النشر وإظهار إجراءات الطباعة والحفظ.
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {tableRows.length > 0 && (
            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
              <p className="text-sm font-medium text-slate-500">سيتم حفظ التصنيف الحالي وربطه بسجل النشر المحدد.</p>
              <Button onClick={handleSave} variant="primary" loading={isSaving}>
                حفظ البيانات
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
