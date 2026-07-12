import React, { useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FaBell, FaFileExcel, FaFilePdf, FaFileSignature, FaPrint, FaShieldAlt, FaUpload } from "react-icons/fa";
import { MdAssignmentTurnedIn, MdDashboard, MdOutlineTimeline, MdRule } from "react-icons/md";
import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import SectionDivider from "../../ui/SectionDivider/SectionDivider";
import { getBillOfQuantities } from "../../../api/billOfQuantitieAPI";
import {
  OFFICE_WORKFLOW_RELEASE_STAGE,
  boqWorkflowStages,
  boqWorkflowWorkStages,
  calculateOverrun,
  classifications,
  formatMoney,
  getDaysBadgeClass,
  getStageWorkConfig,
  normalizeBoqWorkflowStageKey,
  specializations,
  workflowTransitions,
} from "../../../constants/boqWorkflow";

const attachmentTypes = ["المقايسة Excel", "المقايسة PDF", "عروض وتحليل أسعار", "اللوحات PDF", "اللوحات DWG", "اعتماد الاستشاري", "ملف الشركة"];

function getStageArrivalDate(boq) {
  return boq?.workflow?.stageArrivedAt || boq?.updatedAt || boq?.createdAt;
}

function getDaysInStage(boq) {
  const arrivedAt = getStageArrivalDate(boq);
  if (!arrivedAt) return 0;
  return Math.max(0, Math.floor((Date.now() - new Date(arrivedAt).getTime()) / 86400000));
}

function getBoqStage(boq) {
  const stageKey = boq?.workflow?.currentStage || boq?.lifecycle?.currentStageKey || "BATTALION_REGISTRATION";
  return normalizeBoqWorkflowStageKey(stageKey);
}

function getBoqValue(boq) {
  return boq?.totalValue || boq?.disciplines?.reduce((sum, item) => sum + Number(item.amount || 0), 0) || boq?.managementValue || boq?.consultantValue || 0;
}

function isReleasedToOfficeWorkflow(boq) {
  return getBoqStage(boq) === OFFICE_WORKFLOW_RELEASE_STAGE || Boolean(boq?.workflow?.officeWorkflowReleasedAt);
}

function StatCard({ title, value, hint, icon, color = "bg-[#1B3A6B]" }) {
  return (
    <Card className="rounded-[1.5rem] p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-black text-[#1B3A6B]">{value}</p>
          <p className="mt-1 text-xs text-slate-500">{hint}</p>
        </div>
        <div className={`${color} grid h-12 w-12 place-items-center rounded-2xl text-white`}>{icon}</div>
      </div>
    </Card>
  );
}

function PageSection({ title, subtitle, children, icon }) {
  return (
    <Card className="rounded-[2rem] p-5 shadow-sm">
      <div className="mb-5 flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-black text-[#1B3A6B]">{icon}{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {children}
    </Card>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-bold text-slate-700">{label}</span>
      {children || <input className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none focus:border-[#1B3A6B]" />}
    </label>
  );
}

const boqTabs = [
  { id: "dashboard", label: "لوحة الإدارة" },
  { id: "workflow-stages", label: "صفحات العمل" },
  { id: "live-tasks", label: "المهام الحية" },
  { id: "new-registration", label: "تسجيل مقايسة جديدة" },
  { id: "workflow-actions", label: "الإجراءات والانتقالات" },
  { id: "live-details", label: "تفاصيل مقايسة حقيقية" },
];

export default function BOQWorkflow() {
  const [activeStage, setActiveStage] = useState("REVIEWER_REVIEW");
  const [selectedSpecs, setSelectedSpecs] = useState({});
  const [activeTab, setActiveTab] = useState("dashboard");
  const [selectedBoqId, setSelectedBoqId] = useState("");

  const { data: boqsResponse, isLoading } = useQuery({
    queryKey: ["boq-workflow-live-list"],
    queryFn: () => getBillOfQuantities({ page: 1, limit: 100, sortBy: "updatedAt", sortOrder: "desc" }),
  });

  const boqs = useMemo(() => boqsResponse?.data || [], [boqsResponse?.data]);
  const selectedBoq = boqs.find((boq) => boq._id === selectedBoqId) || boqs[0];
  const currentStage = boqWorkflowStages.find((stage) => stage.key === activeStage);
  const currentStageConfig = getStageWorkConfig(activeStage);
  const nextActions = Object.entries(workflowTransitions[activeStage] || {});
  const total = useMemo(() => Object.values(selectedSpecs).reduce((sum, value) => sum + Number(value || 0), 0), [selectedSpecs]);

  const dashboard = useMemo(() => {
    const completedThisMonth = boqs.filter((boq) => isReleasedToOfficeWorkflow(boq) && new Date(boq.updatedAt).getMonth() === new Date().getMonth()).length;
    return {
      total: boqs.length,
      inProgress: boqs.filter((boq) => !isReleasedToOfficeWorkflow(boq)).length,
      pendingAction: boqs.filter((boq) => getDaysInStage(boq) >= 7 && !isReleasedToOfficeWorkflow(boq)).length,
      completedThisMonth,
    };
  }, [boqs]);

  const reviewRows = selectedBoq?.workflow?.specializationReviews || [];

  // Styling classes
  const panelClass = "border-slate-200 bg-white/95 p-0 shadow-[0_18px_60px_rgba(15,23,42,0.08)]";
  const softButtonClass = "rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-primary-200 hover:text-primary-700 hover:shadow-md disabled:translate-y-0";
  const tableEmptyClass = "py-12 text-center text-sm font-medium text-slate-400";

  return (
    <div dir="rtl" className="min-h-screen bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.10),transparent_32rem),linear-gradient(180deg,#f8fafc_0%,#eef2f7_100%)] px-3 py-4 text-slate-900 sm:px-5 lg:px-8">
      <div className="mx-auto max-w-10xl space-y-6">
        {/* Header Card */}
        <Card className={`${panelClass} overflow-hidden`}>
          <div className="border-b border-slate-100 bg-white px-5 py-6 sm:px-7 lg:px-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-3">
                <span className="inline-flex w-fit rounded-full border border-primary-100 bg-primary-50 px-3 py-1 text-xs font-bold tracking-wide text-primary-700">
                  فرع المقايسات
                </span>
                <div>
                  <h1 className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">إدارة BOQ شاملة</h1>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[30rem]">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-500">إجمالي</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">{dashboard.total}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-500">قيد التنفيذ</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">{dashboard.inProgress}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-500">بانتظار إجراء</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">{dashboard.pendingAction}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold text-slate-500">مكتملة الشهر</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">{dashboard.completedThisMonth}</p>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Tabs Navigation */}
        <Card className="border-slate-200 bg-white/90 p-2 shadow-sm">
          <div className="flex flex-wrap gap-2">
            {boqTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`rounded-xl px-4 py-3 text-sm font-bold transition-all duration-200 sm:px-5 ${
                  activeTab === tab.id
                    ? "bg-slate-950 text-white shadow-lg shadow-slate-950/15"
                    : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                }`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </Card>

        {/* Dashboard Tab */}
        {activeTab === "dashboard" && (
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-4">
              <StatCard title="إجمالي المقايسات" value={dashboard.total} hint="من قاعدة البيانات" icon={<MdDashboard />} />
              <StatCard title="قيد التنفيذ" value={dashboard.inProgress} hint="كل ما لم يصل للإتمام" icon={<MdOutlineTimeline />} color="bg-[#C8A84B]" />
              <StatCard title="بانتظار إجراء" value={dashboard.pendingAction} hint="٧ أيام فأكثر في نفس المرحلة" icon={<FaBell />} color="bg-[#F57C00]" />
              <StatCard title="مكتملة هذا الشهر" value={dashboard.completedThisMonth} hint="حسب تاريخ آخر تحديث" icon={<MdAssignmentTurnedIn />} color="bg-[#2E7D32]" />
            </div>
          </div>
        )}

        {/* Workflow Stages Tab */}
        {activeTab === "workflow-stages" && (
          <Card className={`${panelClass} overflow-hidden`}>
            <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-5 sm:px-7">
              <h2 className="text-xl font-black text-slate-950">صفحات العمل لكل مرحلة</h2>
              <p className="text-sm text-slate-500">افتح صفحة المرحلة للعمل على المقايسات الموجودة بها فقط</p>
            </div>
            <div className="grid gap-3 p-5 md:grid-cols-2 xl:grid-cols-4 sm:p-7">
              {boqWorkflowWorkStages.map((stage) => {
                const count = boqs.filter((boq) => getBoqStage(boq) === stage.key).length;
                return (
                  <NavLink key={stage.key} to={`/boq-workflow/steps/${stage.key}`} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 transition hover:border-[#C8A84B] hover:bg-white hover:shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-black text-[#1B3A6B]">{stage.order}. {stage.owner}</p>
                      <span className="rounded-full bg-[#1B3A6B] px-3 py-1 text-xs font-black text-white">{count}</span>
                    </div>
                    <p className="mt-2 text-xs leading-6 text-slate-500">{stage.description}</p>
                  </NavLink>
                );
              })}
            </div>
          </Card>
        )}

        {/* Live Tasks Tab */}
        {activeTab === "live-tasks" && (
          <Card className={`${panelClass} overflow-hidden`}>
            <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-5 sm:px-7">
              <h2 className="text-xl font-black text-slate-950">لوحة المهام الحية</h2>
              <p className="text-sm text-slate-500">عداد الأيام يعاد حسابه عند فتح الصفحة ولا يستخدم بيانات ثابتة</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-right text-sm">
                <thead className="sticky top-0 bg-slate-100 text-[#1B3A6B]">
                  <tr>{["رقم المقايسة", "الاسم", "المشروع", "الشركة", "المرحلة", "الأيام", "القيمة", "فتح صفحة العمل"].map((head) => <th key={head} className="p-3 font-black">{head}</th>)}</tr>
                </thead>
                <tbody>
                  {isLoading && <tr><td className="p-5 text-center" colSpan="8">جاري تحميل المقايسات...</td></tr>}
                  {!isLoading && boqs.length === 0 && <tr><td className="p-5 text-center" colSpan="8">لا توجد مقايسات مسجلة حالياً</td></tr>}
                  {boqs.map((boq) => {
                    const stageKey = getBoqStage(boq);
                    const days = getDaysInStage(boq);
                    return (
                      <tr key={boq._id} className="border-t border-slate-100 hover:bg-blue-50/60">
                        <td className="p-3 font-bold text-[#1B3A6B]">{boq.boqNumber || boq.committeeNumber || "—"}</td>
                        <td className="p-3">{boq.name}</td>
                        <td className="p-3">{boq.project?.name || "—"}</td>
                        <td className="p-3">{boq.company?.companyName || boq.company?.name || "—"}</td>
                        <td className="p-3">{boqWorkflowStages.find((stage) => stage.key === stageKey)?.owner || stageKey}</td>
                        <td className="p-3"><span className={`rounded-full border px-3 py-1 text-xs font-black ${getDaysBadgeClass(days)}`}>{days > 14 ? "⚠️ " : ""}{days} يوم</span></td>
                        <td className="p-3">{formatMoney(getBoqValue(boq))}</td>
                        <td className="p-3">
                          {stageKey === OFFICE_WORKFLOW_RELEASE_STAGE ? (
                            <NavLink className="rounded-xl bg-emerald-700 px-3 py-2 text-xs font-black text-white" to="/task-workflow">ورك فلو المكاتب</NavLink>
                          ) : (
                            <NavLink className="rounded-xl bg-[#1B3A6B] px-3 py-2 text-xs font-black text-white" to={`/boq-workflow/steps/${stageKey}`}>صفحة المرحلة</NavLink>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* New Registration Tab */}
        {activeTab === "new-registration" && (
          <Card className={`${panelClass} overflow-hidden`}>
            <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-5 sm:px-7">
              <h2 className="text-xl font-black text-slate-950">تسجيل مقايسة جديدة</h2>
              <p className="text-sm text-slate-500">واجهة إدخال تشغيلية؛ الحفظ الفعلي يتم من شاشة إنشاء المقايسة الحالية في النظام</p>
            </div>
            <div className="grid gap-4 p-5 md:grid-cols-2 sm:p-7">
              <Field label="اسم المشروع" />
              <Field label="الشركة" />
              <Field label="كود الموافقة الأمنية" />
              <Field label="اسم المقايسة" />
            </div>
            <div className="border-t border-slate-100 px-5 py-5 sm:px-7">
              <h3 className="mb-4 font-black text-[#1B3A6B]">التصنيف</h3>
              <div className="grid gap-3 md:grid-cols-3">
                {classifications.map((item) => <label key={item} className="rounded-xl border border-slate-200 p-3 cursor-pointer hover:bg-slate-50"><input name="class" type="radio" /> <span className="font-bold">{item}</span></label>)}
              </div>
            </div>
            <div className="border-t border-slate-100 px-5 py-5 sm:px-7">
              <h3 className="mb-4 font-black text-[#1B3A6B]">التخصصات والقيم</h3>
              <div className="grid gap-3 md:grid-cols-2">
                {specializations.map((spec) => (
                  <label key={spec} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                    <input type="checkbox" checked={Object.hasOwn(selectedSpecs, spec)} onChange={(event) => setSelectedSpecs((current) => event.target.checked ? { ...current, [spec]: 0 } : Object.fromEntries(Object.entries(current).filter(([key]) => key !== spec)))} />
                    <span className="w-28 font-bold">{spec}</span>
                    <input type="number" value={selectedSpecs[spec] || ""} onChange={(event) => setSelectedSpecs((current) => ({ ...current, [spec]: event.target.value }))} className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2 py-1" />
                  </label>
                ))}
              </div>
              <p className="mt-4 rounded-xl bg-[#1B3A6B] p-3 text-center font-black text-white">الإجمالي المحسوب: {formatMoney(total)} جنيه</p>
            </div>
            <div className="border-t border-slate-100 px-5 py-5 sm:px-7">
              <h3 className="mb-4 font-black text-[#1B3A6B]">بيانات إضافية</h3>
              <div className="grid gap-4 md:grid-cols-4">
                {["المدة", "المسطح", "سعر المتر", "نسبة التنفيذ"].map((label) => <Field key={label} label={label}><input type="number" className="w-full rounded-xl border border-slate-200 px-3 py-2" /></Field>)}
              </div>
            </div>
            <div className="border-t border-slate-100 px-5 py-5 sm:px-7">
              <h3 className="mb-4 font-black text-[#1B3A6B]">المرفقات</h3>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                {attachmentTypes.map((type) => <div key={type} className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center cursor-pointer hover:border-[#C8A84B] hover:bg-slate-100 transition"><FaUpload className="mx-auto text-[#C8A84B]" /><p className="mt-2 text-sm font-bold">{type}</p></div>)}
              </div>
            </div>
            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
              <Button type="button" variant="secondary" className="rounded-xl"><FaPrint className="inline mr-2" />إنشاء خطاب</Button>
              <NavLink to="/bill-of-quantitie/create" className="block">
                <Button type="button" variant="primary" className="w-full">فتح شاشة الحفظ الفعلية</Button>
              </NavLink>
            </div>
          </Card>
        )}

        {/* Workflow Actions Tab */}
        {activeTab === "workflow-actions" && (
          <Card className={`${panelClass} overflow-hidden`}>
            <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-5 sm:px-7">
              <h2 className="text-xl font-black text-slate-950">الإجراءات والانتقالات</h2>
              <p className="text-sm text-slate-500">المرحلة الحالية: {currentStage?.owner}</p>
            </div>
            <div className="space-y-4 p-5 sm:p-7">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">اختر المرحلة</label>
                <select value={activeStage} onChange={(event) => setActiveStage(event.target.value)} className="w-full rounded-xl border border-slate-200 p-3 font-bold">
                  {boqWorkflowWorkStages.map((stage) => <option key={stage.key} value={stage.key}>{stage.order}. {stage.owner} — {stage.description}</option>)}
                </select>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="font-black text-[#1B3A6B] mb-3">الإجراءات المسموحة</p>
                <div className="flex flex-wrap gap-2">
                  {nextActions.length ? nextActions.map(([action, next]) => <span key={action} className="rounded-full bg-white px-3 py-2 text-sm font-bold shadow-sm border border-slate-200">{action} ← {boqWorkflowStages.find((stage) => stage.key === next)?.owner}</span>) : <span className="text-slate-500">لا توجد إجراءات</span>}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="font-black text-[#1B3A6B] mb-3">متطلبات المرحلة</p>
                <ul className="list-disc space-y-1 pr-5 text-sm text-slate-600">
                  {currentStageConfig.additions.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                <b>تنبيه تجاوز:</b> أي تخصص يتجاوز ٢٠٪ يتطلب مبرر إلزامي قبل الإرسال.
              </div>
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <b>قفل الكراسات:</b> مرحلة الكراسات لا تنتقل للأمام قبل رفع ملف BOOKLETS.
              </div>
              <div className="flex justify-end">
                <NavLink to={`/boq-workflow/steps/${activeStage}`}>
                  <Button variant="primary" className="rounded-xl">فتح صفحة عمل هذه المرحلة</Button>
                </NavLink>
              </div>
            </div>
          </Card>
        )}

        {/* Live Details Tab */}
        {activeTab === "live-details" && (
          <Card className={`${panelClass} overflow-hidden`}>
            <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-5 sm:px-7">
              <h2 className="text-xl font-black text-slate-950">تفاصيل مقايسة حقيقية</h2>
              <p className="text-sm text-slate-500">اختر مقايسة لعرض المرفقات والمراجعات وسجل التدفق</p>
            </div>
            <div className="grid gap-3 border-b border-slate-100 p-5 md:grid-cols-[1fr_auto] md:items-end sm:p-7">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">المقايسة</label>
                <select value={selectedBoq?._id || ""} onChange={(event) => setSelectedBoqId(event.target.value)} className="w-full rounded-xl border border-slate-200 p-3 font-bold">
                  <option value="">-- اختر مقايسة --</option>
                  {boqs.map((boq) => <option key={boq._id} value={boq._id}>{boq.boqNumber || boq.name} — {boqWorkflowStages.find((stage) => stage.key === getBoqStage(boq))?.owner || getBoqStage(boq)}</option>)}
                </select>
              </div>
              {selectedBoq && <NavLink to={`/bill-of-quantitie/${selectedBoq._id}`} className="rounded-xl bg-slate-900 px-4 py-3 text-center text-sm font-black text-white hover:bg-slate-800">فتح التفاصيل الأصلية</NavLink>}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-right text-sm">
                <thead className="bg-slate-100 text-[#1B3A6B]">
                  <tr>{["التخصص", "قيمة الكتيبة", "مراجعة الإدارة", "نسبة التجاوز", "الحالة", "مؤشر"].map((h) => <th key={h} className="p-3 font-black">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {!selectedBoq && <tr><td className="p-5 text-center" colSpan="6">يرجى اختيار مقايسة أولاً</td></tr>}
                  {selectedBoq && reviewRows.length === 0 && <tr><td className="p-5 text-center" colSpan="6">لا توجد مراجعات تخصصية لهذه المقايسة</td></tr>}
                  {selectedBoq && reviewRows.map((row) => {
                    const overrun = Number(row.overrunPercent ?? calculateOverrun(row.originalValue, row.reviewedValue));
                    return (
                      <tr key={`${row.specialization}-${row.createdAt}`} className="border-t border-slate-100">
                        <td className="p-3 font-bold">{row.specialization}</td>
                        <td className="p-3">{formatMoney(row.originalValue)}</td>
                        <td className="p-3">{formatMoney(row.reviewedValue)}</td>
                        <td className="p-3"><span className={`rounded-full px-3 py-1 font-black text-xs ${overrun > 20 ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"}`}>{overrun}%</span></td>
                        <td className="p-3">{row.status}</td>
                        <td className="p-3">{row.status === "COMPLETED" || row.status === "APPROVED" ? "✅" : row.status === "IN_PROGRESS" ? "🔄" : "⏳"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
