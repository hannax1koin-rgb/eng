/* eslint-disable react-hooks/preserve-manual-memoization */
import React, { useEffect, useMemo, useState } from "react";
import { NavLink, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { translateError } from "../../../utils/errorTranslator";
import { FaArrowRight, FaPaperPlane, FaRegFileAlt, FaTimes, FaUpload } from "react-icons/fa";
import { MdAssignmentTurnedIn, MdOutlineTimeline, MdRule } from "react-icons/md";
import { BsEye } from "react-icons/bs";
import DataTable from "../../common/DataTabel/DataTable";
import { getBillOfQuantitie, getBillOfQuantities, transitionBoqWorkflow } from "../../../api/billOfQuantitieAPI";
import { boqWorkflowStages, formatMoney, getDaysBadgeClass, getPreviousWorkflowStage, getStageKey, getStageWorkConfig, workflowTransitions } from "../../../constants/boqWorkflow";
import BoqDistributionStageFields from "./BoqDistributionStageFields";
import {
  buildDistributionPayload,
  getDistributionRows,
  hydrateDistributionFormState,
  validateDistributionForm,
} from "./boqDistributionUtils";

const distributionActionLabels = {
  DISTRIBUTE: "إرسال لأفرع الإدارة التخصصية للمراجعة",
  RETURN: "إعادة للواء",
};

function getStageArrivalDate(boq) {
  return boq?.workflow?.stageArrivedAt || boq?.updatedAt || boq?.createdAt;
}

function getDaysInStage(boq) {
  const arrivedAt = getStageArrivalDate(boq);
  if (!arrivedAt) return 0;
  return Math.max(0, Math.floor((Date.now() - new Date(arrivedAt).getTime()) / 86400000));
}

function getBoqStage(boq) {
  return boq?.workflow?.currentStage || boq?.lifecycle?.currentStageKey || "BATTALION_REGISTRATION";
}


function hasRouteStage(boq, stageKey) {
  return (boq?.workflow?.assignments || []).some((assignment) => (assignment.routeStage || assignment.stage) === stageKey);
}

function getRouteStageSummary(boq, stageKey) {
  const assignments = (boq?.workflow?.assignments || []).filter((assignment) => (assignment.routeStage || assignment.stage) === stageKey);
  if (!assignments.length) return "—";
  return assignments.map((assignment) => assignment.branchName || assignment.branchReviewerName || assignment.assignedToName || assignment.specializationLabel || assignment.specialization).filter(Boolean).join("، ");
}


function getBranchName(assignment = {}) {
  return assignment.branchName || assignment.assignedToName || (assignment.specialization === "GENERAL" ? "اعتيادي" : "فرع غير محدد");
}

function getBranchRouteKey(assignment = {}) {
  return assignment.branchKey || encodeURIComponent(getBranchName(assignment));
}

function getEmployeeName(assignment = {}) {
  return assignment.branchReviewerName || assignment.assignedToName || "موظف غير محدد";
}

function getEmployeeRouteKey(assignment = {}) {
  return assignment.branchReviewerKey || encodeURIComponent(getEmployeeName(assignment));
}

function getStageRouteLinks(boq, stageKey) {
  const basePath = `/boq-workflow/steps/${stageKey}/${boq?._id}`;
  const assignments = (boq?.workflow?.assignments || []).filter((assignment) => (assignment.routeStage || assignment.stage) === stageKey);

  if (stageKey === "BRANCH_HEAD_ASSIGNMENT") {
    return [...new Map(assignments.map((assignment) => {
      const branchName = getBranchName(assignment);
      return [getBranchRouteKey(assignment), { label: `صفحة ${branchName}`, to: `${basePath}/branch/${getBranchRouteKey(assignment)}` }];
    })).values()];
  }

  if (stageKey === "REVIEWER_REVIEW") {
    return [...new Map(assignments.map((assignment) => {
      const key = `${getBranchRouteKey(assignment)}/employee/${getEmployeeRouteKey(assignment)}`;
      return [key, { label: `${getBranchName(assignment)} / ${getEmployeeName(assignment)}`, to: `${basePath}/branch/${key}` }];
    })).values()];
  }

  if (stageKey === "BRANCH_HEAD_APPROVAL") {
    const allAssignments = boq?.workflow?.assignments || [];
    const reviewBranches = (boq?.workflow?.specializationReviews || []).map((review) => {
      const assignment = allAssignments.find((item) => item.specialization === review.specialization && (item.branchKey || item.branchName || item.assignedToName));
      const branchName = review.branchName || review.branch || (assignment ? getBranchName(assignment) : review.branchKey) || "فرع غير محدد";
      const branchKey = review.branchKey || (assignment ? getBranchRouteKey(assignment) : encodeURIComponent(branchName));
      return [branchKey, { label: `صفحة ${branchName}`, to: `${basePath}/branch/${branchKey}` }];
    });
    const assignmentBranches = allAssignments.map((assignment) => [getBranchRouteKey(assignment), { label: `صفحة ${getBranchName(assignment)}`, to: `${basePath}/branch/${getBranchRouteKey(assignment)}` }]);
    return [...new Map([...reviewBranches, ...assignmentBranches]).values()];
  }

  return [];
}

function getReviewSpecializations(boq) {
  return [
    ...new Set([
      ...(boq?.workflow?.specializationReviews || []).map((review) => review.specialization),
      ...(boq?.workflow?.assignments || []).map((assignment) => assignment.specialization),
    ].filter(Boolean)),
  ];
}

function StageRouteLinks({ boq, stageKey }) {
  const routeLinks = getStageRouteLinks(boq, stageKey);

  if (!routeLinks.length) {
    return (
      <NavLink
        to={`/boq-workflow/steps/${stageKey}/${boq._id}`}
        className="rounded-md bg-[#C8A84B] px-3 py-2 text-xs font-black text-white transition hover:bg-[#b5963f]"
      >
        اختيار
      </NavLink>
    );
  }

  return (
    <div className="flex max-w-[260px] flex-wrap items-center justify-center gap-1">
      {routeLinks.map((link) => (
        <NavLink key={link.to} to={link.to} className="rounded-md bg-[#C8A84B] px-3 py-2 text-xs font-black text-white transition hover:bg-[#b5963f]">
          {link.label}
        </NavLink>
      ))}
    </div>
  );
}

function getBoqValue(boq) {
  return boq?.totalValue || boq?.disciplines?.reduce((sum, item) => sum + Number(item.amount || 0), 0) || boq?.managementValue || boq?.consultantValue || 0;
}

function getCompanyName(boq) {
  return boq?.company?.companyName || boq?.company?.name || boq?.companyName || "—";
}

function getProjectName(boq) {
  return boq?.project?.name || boq?.projectName || "—";
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" }).format(date);
}

function getUnitName(unit) {
  if (Array.isArray(unit)) return unit.map(getUnitName).filter(Boolean).join(" / ") || "—";
  return unit?.name || unit?.label || unit?.unitName || unit || "—";
}

function safeRenderValue(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map(safeRenderValue).filter(Boolean).join("، ");
  if (typeof value === "object") {
    return value.originalname || value.filename || value.name || value.url || value.path || value.label || JSON.stringify(value);
  }
  return String(value);
}

function ReadOnlyInfo({ label, value, highlight = false }) {
  const displayValue = safeRenderValue(value);
  return (
    <div className={`rounded-2xl border p-4 ${highlight ? "border-[#C8A84B]/50 bg-[#FFF8DF]" : "border-slate-200 bg-slate-50"}`}>
      <p className="text-xs font-bold text-slate-500">{label}</p>
      <p className="mt-2 min-h-6 text-sm font-black text-slate-900">{displayValue || "—"}</p>
    </div>
  );
}

function RequirementsPanel({ config }) {
  return (
    <div className="rounded-3xl border border-blue-100 bg-blue-50 p-5 text-blue-950">
      <p className="mb-3 text-lg font-black">متطلبات هذه المرحلة</p>
      <ul className="list-disc space-y-2 pr-5 text-sm leading-7">
        {config.additions.map((item) => <li key={item}>{item}</li>)}
      </ul>
      {Boolean(config.subStatuses?.length) && (
        <p className="mt-4 rounded-2xl bg-white/80 px-4 py-3 text-sm font-black">التمام الفرعي: {config.subStatuses.join(" / ")}</p>
      )}
    </div>
  );
}

function BattalionDataPreview({ boq }) {
  const disciplines = boq?.disciplines || [];
  const attachments = boq?.attachments || {};
  const attachmentLabels = {
    boqExcel: "BOQ Excel",
    boqPdf: "BOQ PDF",
    priceAnalysisPdf: "تحليل الأسعار PDF",
    approvedDrawingsPdf: "الرسومات المعتمدة PDF",
    approvedDrawingsDwg: "الرسومات المعتمدة DWG",
    consultantApprovalPdf: "موافقة الاستشاري PDF",
    companyProfilePdf: "ملف الشركة PDF",
  };

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 border-b border-slate-100 pb-3">
          <h3 className="text-lg font-black text-[#1B3A6B]">بيانات الكتيبة المسجلة</h3>
          <p className="text-sm text-slate-500">عرض للقراءة فقط للبيانات التي تم إدخالها في شاشة تعديل المقايسة.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <ReadOnlyInfo label="المشروع" value={getProjectName(boq)} highlight />
          <ReadOnlyInfo label="الشركة" value={getCompanyName(boq)} highlight />
          <ReadOnlyInfo label="اسم المقايسة" value={boq?.name} />
          <ReadOnlyInfo label="رقم المقايسة" value={boq?.boqNumber || boq?.committeeNumber} />
          <ReadOnlyInfo label="كود الموافقة الأمنية" value={boq?.securityApprovalCode || boq?.securityCode || boq?.securityApprovalNumber} />
          <ReadOnlyInfo label="الوحدة التابع لها" value={getUnitName(boq?.organizationalUnit || boq?.unit)} />
          <ReadOnlyInfo label="مدة المشروع" value={boq?.projectDuration ? `${boq.projectDuration} شهر` : "—"} />
          <ReadOnlyInfo label="المسطح" value={boq?.area} />
          <ReadOnlyInfo label="سعر المتر المسطح" value={boq?.area ? formatMoney(getBoqValue(boq) / Number(boq.area || 1)) : "—"} />
          <ReadOnlyInfo label="سعر الحديد" value={boq?.steelPrice ? formatMoney(boq.steelPrice) : "—"} />
          <ReadOnlyInfo label="سعر الاسمنت" value={boq?.cementPrice ? formatMoney(boq.cementPrice) : "—"} />
          <ReadOnlyInfo label="نسبة التنفيذ" value={boq?.completionPercentage !== undefined ? `${boq.completionPercentage} %` : "—"} />
          <ReadOnlyInfo label="إجمالي القيمة" value={formatMoney(getBoqValue(boq))} highlight />
          <ReadOnlyInfo label="تاريخ الإنشاء" value={formatDate(boq?.createdAt)} />
          <ReadOnlyInfo label="آخر تحديث" value={formatDate(boq?.updatedAt)} />
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="mb-4 text-lg font-black text-[#1B3A6B]">التخصصات والقيم</h3>
        <div className="overflow-hidden rounded-2xl border border-slate-200">
          <table className="w-full text-right text-sm">
            <thead className="bg-slate-100 text-[#1B3A6B]"><tr><th className="p-3">التخصص</th><th className="p-3">القيمة</th></tr></thead>
            <tbody>
              {disciplines.length === 0 && <tr><td className="p-4 text-center text-slate-500" colSpan="2">لا توجد تخصصات مسجلة</td></tr>}
              {disciplines.map((item, index) => <tr key={`${item.type}-${index}`} className="border-t border-slate-100"><td className="p-3 font-bold">{item.label || item.name || item.type || "—"}</td><td className="p-3">{formatMoney(item.amount)}</td></tr>)}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="mb-4 text-lg font-black text-[#1B3A6B]">المرفقات الأساسية وخطاب المقايسة</h3>
        <div className="grid gap-3 md:grid-cols-2">
          {Object.entries(attachmentLabels).map(([key, label]) => {
            const file = attachments?.[key] || boq?.[key];
            return <ReadOnlyInfo key={key} label={label} value={safeRenderValue(file) || "غير مرفق"} />;
          })}
          <ReadOnlyInfo label="خطاب المقايسة" value={attachments?.boqLetter || boq?.boqLetter || boq?.letterScan || "قابل للتوليد/الرفع من إجراءات المرحلة"} highlight />
        </div>
      </section>
    </div>
  );
}

function StageSplitModal({ stage, stageKey, config, boq, formState, updateField, actions, onAction, isPending, onClose }) {
  if (!boq) return null;
  const isBrigadeReview = stageKey === "BRIGADE_REVIEW";
  const fields = isBrigadeReview ? ["letterScan"] : config.primaryFields;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 p-3 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-7xl flex-col overflow-hidden rounded-3xl bg-[#F4F6F9] shadow-2xl" dir="rtl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#1B3A6B] p-5 text-white">
          <div>
            <p className="text-sm text-[#F6E7A6]">صفحة عمل منفصلة للمرحلة</p>
            <h2 className="mt-1 text-2xl font-black">{stage?.order}. {stage?.owner} — {boq.name || boq.boqNumber || "مقايسة"}</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-full bg-white/10 p-3 transition hover:bg-white/20" aria-label="إغلاق"><FaTimes /></button>
        </div>

        <div className="grid flex-1 gap-4 overflow-y-auto p-4 lg:grid-cols-[380px_1fr]">
          <aside className="space-y-4">
            <RequirementsPanel config={config} />
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-4 flex items-center gap-2 text-lg font-black text-[#1B3A6B]"><FaRegFileAlt /> إجراءات وإدخالات المرحلة</h3>
              <div className="grid gap-4">
                {fields.map((field) => <FieldRenderer key={field} field={field} value={formState[field]} onChange={updateField} />)}
              </div>
              <div className="mt-5 flex flex-col gap-3">
                {actions.map(([action, nextStage]) => (
                  <button key={action} disabled={isPending} onClick={() => onAction(action)} className="rounded-xl bg-[#1B3A6B] px-5 py-3 text-sm font-black text-white disabled:opacity-50">
                    <FaPaperPlane className="ml-2 inline" /> {action} إلى {boqWorkflowStages.find((item) => item.key === nextStage)?.owner || nextStage}
                  </button>
                ))}
                <NavLink to={`/bill-of-quantitie/update/${boq._id}`} className="rounded-xl bg-[#C8A84B] px-5 py-3 text-center text-sm font-black text-white">فتح شاشة تعديل المقايسة</NavLink>
                <NavLink to={`/bill-of-quantitie/${boq._id}`} className="rounded-xl bg-slate-900 px-5 py-3 text-center text-sm font-black text-white">فتح التفاصيل الأصلية</NavLink>
              </div>
            </section>
          </aside>

          <section className="min-w-0">
            <BattalionDataPreview boq={boq} />
          </section>
        </div>
      </div>
    </div>
  );
}

function normalizeValue(value) {
  if (value === null || value === undefined) return "";
  return String(value).toLowerCase();
}

function getColumnValue(boq, columnId) {
  const values = {
    name: boq?.name,
    boqNumber: boq?.boqNumber || boq?.committeeNumber,
    companyName: getCompanyName(boq),
    projectName: getProjectName(boq),
    projectDuration: boq?.projectDuration,
    area: boq?.area,
    completionPercentage: boq?.completionPercentage,
    mainUnit: boq?.mainUnit,
    subUnit: boq?.subUnit,
    daysInStage: getDaysInStage(boq),
    totalValue: getBoqValue(boq),
  };

  return values[columnId] ?? boq?.[columnId] ?? "";
}

function applyWorkflowTableFilters(rows, { columnFilters, searchText, sorting }) {
  const search = normalizeValue(searchText).trim();
  const filteredRows = (rows || []).filter((boq) => {
    const matchesSearch = !search || [
      boq?.name,
      boq?.boqNumber,
      boq?.committeeNumber,
      getCompanyName(boq),
      getProjectName(boq),
      boq?.mainUnit,
      boq?.subUnit,
    ].some((value) => normalizeValue(value).includes(search));

    if (!matchesSearch) return false;

    return (columnFilters || []).every((filter) => {
      const rawValue = getColumnValue(boq, filter.id);
      const rowValue = normalizeValue(rawValue);
      const filterValues = Array.isArray(filter.value) ? filter.value : [filter.value];
      const normalizedFilters = filterValues.map((value) => normalizeValue(value)).filter(Boolean);
      if (normalizedFilters.length === 0) return true;

      return normalizedFilters.some((value) => rowValue.includes(value));
    });
  });

  if (!sorting?.length) return filteredRows;

  const [{ id, desc }] = sorting;
  return [...filteredRows].sort((first, second) => {
    const firstValue = getColumnValue(first, id);
    const secondValue = getColumnValue(second, id);
    const firstNumber = Number(firstValue);
    const secondNumber = Number(secondValue);
    const comparison = Number.isFinite(firstNumber) && Number.isFinite(secondNumber)
      ? firstNumber - secondNumber
      : normalizeValue(firstValue).localeCompare(normalizeValue(secondValue), "ar");

    return desc ? -comparison : comparison;
  });
}

function FieldRenderer({ field, value, onChange }) {
  if (field.includes("attachments") || field.includes("Upload") || field.includes("Scan") || field.includes("Pdf") || field.includes("Card") || field.includes("booklets")) {
    return (
      <label className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center">
        <FaUpload className="mx-auto text-[#C8A84B]" />
        <span className="mt-2 block text-sm font-bold">{field}</span>
        <input type="file" className="mt-3 w-full text-xs" onChange={(event) => onChange(field, event.target.files?.[0]?.name || "")} />
      </label>
    );
  }

  if (field.includes("notes") || field.includes("justification") || field.includes("Note")) {
    return (
      <label className="block">
        <span className="mb-1 block text-sm font-bold text-slate-700">{field}</span>
        <textarea value={value || ""} onChange={(event) => onChange(field, event.target.value)} rows="3" className="w-full rounded-xl border border-slate-200 p-3" />
      </label>
    );
  }

  return (
    <label className="block">
      <span className="mb-1 block text-sm font-bold text-slate-700">{field}</span>
      <input value={value || ""} onChange={(event) => onChange(field, event.target.value)} className="w-full rounded-xl border border-slate-200 p-3" />
    </label>
  );
}

export default function BOQWorkflowStep() {
  const { stageKey: stageParam } = useParams();
  const queryClient = useQueryClient();
  const stageKey = getStageKey(stageParam);
  const stage = boqWorkflowStages.find((item) => item.key === stageKey);
  const config = getStageWorkConfig(stageKey);
  const previousStage = getPreviousWorkflowStage(stageKey);
  const [formState, setFormState] = useState({});
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [sorting, setSorting] = useState([]);
  const [columnFilters, setColumnFilters] = useState([]);
  const [columnVisibility, setColumnVisibility] = useState({});
  const [tableSearch, setTableSearch] = useState("");
  const [splitBoqId, setSplitBoqId] = useState("");
  const [selectedBoqId, setSelectedBoqId] = useState("");
  const isDistributionStage = stageKey === "BOQ_DEPT_DISTRIBUTION";

  const { data: boqsResponse, isLoading } = useQuery({
    queryKey: ["boq-workflow-step", stageKey],
    queryFn: () => getBillOfQuantities({ page: 1, limit: 100, workflowStage: stageKey, sortBy: "updatedAt", sortOrder: "desc" }),
  });

  const allRows = useMemo(() => boqsResponse?.data || [], [boqsResponse?.data]);
  const rows = useMemo(
    () => allRows.filter((boq) => getBoqStage(boq) === stageKey || hasRouteStage(boq, stageKey) || (stageKey === "BATTALION_REGISTRATION" && !boq.workflow?.currentStage)),
    [allRows, stageKey],
  );
  const tableRows = useMemo(
    () => applyWorkflowTableFilters(rows, { columnFilters, searchText: tableSearch, sorting }),
    [columnFilters, rows, sorting, tableSearch],
  );
  const paginatedTableRows = useMemo(() => {
    const start = pageIndex * pageSize;
    return tableRows.slice(start, start + pageSize);
  }, [pageIndex, pageSize, tableRows]);
  const selectedBoqSummary = useMemo(
    () => rows.find((boq) => boq._id === selectedBoqId) || tableRows.find((boq) => boq._id === selectedBoqId) || tableRows[0] || rows[0],
    [rows, selectedBoqId, tableRows],
  );
  const activeBoqId = selectedBoqSummary?._id || "";

  const { data: selectedBoqResponse } = useQuery({
    queryKey: ["billOfQuantitie", activeBoqId],
    queryFn: () => getBillOfQuantitie(activeBoqId),
    enabled: Boolean(activeBoqId) && isDistributionStage,
    select: (res) => res.data,
  });

  const selectedBoq = isDistributionStage ? (selectedBoqResponse || selectedBoqSummary) : selectedBoqSummary;
  const distributionRows = useMemo(() => getDistributionRows(selectedBoq), [selectedBoq]);

  useEffect(() => {
    if (!isDistributionStage || !selectedBoqResponse) return;
    setFormState((current) => hydrateDistributionFormState(selectedBoqResponse, distributionRows, current));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBoqResponse, isDistributionStage]);

  useEffect(() => {
    if (!activeBoqId || selectedBoqId) return;
    setSelectedBoqId(activeBoqId);
  }, [activeBoqId, selectedBoqId]);
  const actions = Object.entries(workflowTransitions[stageKey] || {});
  const pageCount = Math.max(1, Math.ceil(tableRows.length / pageSize));

  const transitionMutation = useMutation({
    mutationFn: ({ id, payload }) => transitionBoqWorkflow(id, payload),
    onSuccess: () => {
      toast.success("تم تنفيذ إجراء المرحلة بنجاح");
      queryClient.invalidateQueries({ queryKey: ["boq-workflow-step", stageKey] });
      queryClient.invalidateQueries({ queryKey: ["boq-workflow-live-list"] });
      if (activeBoqId) queryClient.invalidateQueries({ queryKey: ["billOfQuantitie", activeBoqId] });
      if (!isDistributionStage) setFormState({});
    },
    onError: (error) => toast.error(translateError(error) || "تعذر تنفيذ إجراء المرحلة"),
  });

  const updateField = (field, value) => setFormState((current) => ({ ...current, [field]: value }));

  const handleActionForBoq = (boq, action) => {
    if (!boq?._id) {
      toast.error("تعذر تحديد المقايسة");
      return;
    }

    const reviewSpecializations = getReviewSpecializations(boq);
    const payload = {
      action,
      data: formState,
      note: formState.notes || formState.justification || "",
      subStatus: formState.subStatus || "",
    };

    if (stageKey === "BOQ_DEPT_DISTRIBUTION" && action === "DISTRIBUTE") {
      const validationError = validateDistributionForm(formState, getDistributionRows(boq));
      if (validationError) {
        toast.error(validationError);
        return;
      }
      Object.assign(payload, buildDistributionPayload(formState));
    }

    if (stageKey === "BRANCH_HEAD_APPROVAL") {
      if (action === "APPROVE") {
        payload.approvedSpecializations = reviewSpecializations;
        payload.advanceToOfficer = true;
        payload.subStatus = "تم الموافقة ارسل لظابط المقايسات";
      }

      if (action === "RESTUDY") {
        payload.restudySpecializations = reviewSpecializations;
        payload.subStatus = "اعادة دراسة للمراجع";
      }
    }

    transitionMutation.mutate({ id: boq._id, payload });
  };

  const columns = [
    {
      id: "name",
      header: "اسم المقايسة",
      accessorKey: "name",
      cell: ({ row }) => <span className="rounded-md px-2 py-1 text-xs font-bold">{row.original.name || "—"}</span>,
      meta: { filterType: "text", model: "projects" },
    },
    {
      id: "boqNumber",
      header: "رقم المقايسة",
      accessorKey: "boqNumber",
      cell: ({ row }) => <span className="rounded-md px-2 py-1 text-xs font-bold">{row.original.boqNumber || row.original.committeeNumber || "—"}</span>,
      meta: { filterType: "text" },
    },
    {
      id: "companyName",
      header: "اسم الشركة",
      accessorKey: "companyName",
      cell: ({ row }) => <span className="rounded-md px-2 py-1 text-xs font-bold">{getCompanyName(row.original)}</span>,
      meta: { filterType: "text", model: "companies" },
    },
    {
      id: "projectName",
      header: "اسم المشروع",
      accessorKey: "projectName",
      cell: ({ row }) => <span className="rounded-md px-2 py-1 text-xs font-bold">{getProjectName(row.original)}</span>,
      meta: { filterType: "text", model: "projects" },
    },
    {
      id: "projectDuration",
      header: "مدة المشروع",
      accessorKey: "projectDuration",
      cell: ({ row }) => <span className="rounded-md px-2 py-1 text-xs font-bold">{row.original.projectDuration ? `${row.original.projectDuration} شهر` : "—"}</span>,
      meta: { filterType: "number" },
    },
    {
      id: "area",
      header: "مساحة المسطح",
      accessorKey: "area",
      cell: ({ row }) => <span className="rounded-md px-2 py-1 text-xs font-bold">{row.original.area || "—"}</span>,
      meta: { filterType: "number" },
    },
    {
      id: "completionPercentage",
      header: "نسبة التنفيذ",
      accessorKey: "completionPercentage",
      cell: ({ row }) => <span className="rounded-md px-2 py-1 text-xs font-bold">{row.original.completionPercentage ?? "—"} %</span>,
      meta: { filterType: "number" },
    },
    {
      id: "parallelRoute",
      header: "المسار المتوازي",
      accessorKey: "parallelRoute",
      cell: ({ row }) => <span className="rounded-md bg-amber-100 px-2 py-1 text-xs font-bold text-amber-900">{getRouteStageSummary(row.original, stageKey)}</span>,
      meta: { filterType: "text" },
    },
    {
      id: "mainUnit",
      header: "التمام الرئيسي",
      accessorKey: "mainUnit",
      cell: ({ row }) => <span className="rounded-md bg-blue-100 px-2 py-1 text-xs font-bold text-blue-800">{row.original.mainUnit || "—"}</span>,
      meta: { filterType: "text" },
    },
    {
      id: "subUnit",
      header: "التمام الفرعي",
      accessorKey: "subUnit",
      cell: ({ row }) => <span className="rounded-md bg-green-100 px-2 py-1 text-xs font-bold text-green-800">{row.original.subUnit || "—"}</span>,
      meta: { filterType: "text" },
    },
    {
      id: "daysInStage",
      header: "أيام المرحلة",
      accessorKey: "daysInStage",
      cell: ({ row }) => {
        const days = getDaysInStage(row.original);
        return <span className={`rounded-full border px-3 py-1 text-xs font-black ${getDaysBadgeClass(days)}`}>{days > 14 ? "⚠️ " : ""}{days} يوم</span>;
      },
      meta: { filterType: "number" },
    },
    {
      id: "totalValue",
      header: "القيمة",
      accessorKey: "totalValue",
      cell: ({ row }) => <span className="rounded-md px-2 py-1 text-xs font-bold">{formatMoney(getBoqValue(row.original))}</span>,
      meta: { filterType: "number" },
    },
    ...(stageKey === "BRANCH_HEAD_APPROVAL" ? [{
      id: "branchHeadDecision",
      header: "قرار رئيس الفرع",
      enableSorting: false,
      enableFilter: false,
      cell: ({ row }) => (
        <div className="flex flex-wrap items-center justify-center gap-1">
          <button
            type="button"
            disabled={transitionMutation.isPending}
            onClick={() => handleActionForBoq(row.original, "APPROVE")}
            className="rounded-md bg-[#1B3A6B] px-3 py-2 text-xs font-black text-white transition hover:bg-[#142b50] disabled:opacity-50"
          >
            تم الموافقة ارسل لظابط المقايسات
          </button>
          <button
            type="button"
            disabled={transitionMutation.isPending}
            onClick={() => handleActionForBoq(row.original, "RESTUDY")}
            className="rounded-md bg-amber-600 px-3 py-2 text-xs font-black text-white transition hover:bg-amber-700 disabled:opacity-50"
          >
            اعادة دراسة للمراجع
          </button>
        </div>
      ),
    }] : []),
    {
      id: "actions",
      header: "الإجراءات",
      enableSorting: false,
      enableFilter: false,
      cell: ({ row }) => (
        <div className="flex items-center justify-center gap-1">
          {isDistributionStage && (
            <button
              type="button"
              onClick={() => setSelectedBoqId(row.original._id)}
              className={`rounded-md px-3 py-2 text-xs font-black transition ${selectedBoqId === row.original._id || (!selectedBoqId && row.original._id === activeBoqId) ? "bg-[#1B3A6B] text-white" : "bg-slate-200 text-slate-700 hover:bg-slate-300"}`}
            >
              تحديد
            </button>
          )}
          <StageRouteLinks boq={row.original} stageKey={stageKey} />
          <NavLink to={`/bill-of-quantitie/${row.original._id}`}>
            <button type="button" className="rounded-md p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900">
              <BsEye className="h-4 w-4" />
            </button>
          </NavLink>
        </div>
      ),
    },
  ];

  const filterOptionRows = useMemo(() => rows.map((row) => ({
    name: row.name || "",
    boqNumber: row.boqNumber || row.committeeNumber || "",
    companyName: getCompanyName(row),
    projectName: getProjectName(row),
    projectDuration: row.projectDuration ?? "",
    area: row.area ?? "",
    completionPercentage: row.completionPercentage ?? "",
    parallelRoute: getRouteStageSummary(row, stageKey),
    mainUnit: row.mainUnit || "",
    subUnit: row.subUnit || "",
    daysInStage: getDaysInStage(row),
    totalValue: getBoqValue(row),
  })), [rows, stageKey]);

  const handleAction = (action) => {
    if (!selectedBoq?._id) {
      toast.error("اختر مقايسة أولاً");
      return;
    }
    handleActionForBoq(selectedBoq, action);
  };

  const reviewProgress = selectedBoq?.workflow?.specializationReviews || [];
  const splitBoq = rows.find((boq) => boq._id === splitBoqId) || tableRows.find((boq) => boq._id === splitBoqId);

  return (
    <main dir="rtl" className="min-h-screen bg-[#F4F6F9] p-4 text-slate-900">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="rounded-3xl bg-[#1B3A6B] p-6 text-white shadow-lg">
          <NavLink
            to={previousStage ? `/boq-workflow/steps/${previousStage.key}` : "/boq-workflow"}
            className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-bold"
          >
            <FaArrowRight /> {previousStage ? `العودة للمرحلة السابقة: ${previousStage.order}. ${previousStage.owner}` : "العودة للوحة فرع المقايسات"}
          </NavLink>
          <p className="text-sm text-[#F6E7A6]">صفحة عمل مرحلة مستقلة</p>
          <h1 className="mt-2 text-3xl font-black">{stage?.order}. {stage?.owner}</h1>
          <p className="mt-2 text-blue-50">{stage?.description}</p>
        </header>

        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-black text-[#1B3A6B]"><MdOutlineTimeline /> المقايسات داخل المرحلة</h2>
              <p className="text-sm text-slate-500">عرض جدولي بنفس شكل شاشة إدارة المقايسات مع البحث والفرز والتصفية</p>
            </div>
            <span className="rounded-full bg-[#1B3A6B] px-4 py-1 text-sm font-black text-white">{tableRows.length}</span>
          </div>
          <DataTable
            showTableToolbar
            routeSlug={`boq-workflow-${stageKey}`}
            tableName="stage"
            data={paginatedTableRows}
            columns={columns}
            loading={isLoading}
            pageCount={pageCount}
            totalRecords={tableRows.length}
            pageIndex={pageIndex}
            pageSize={pageSize}
            sorting={sorting}
            columnVisibility={columnVisibility}
            onPageChange={setPageIndex}
            onPageSizeChange={setPageSize}
            onSortingChange={(updater) => {
              setSorting(updater);
              setPageIndex(0);
            }}
            onColumnVisibilityChange={setColumnVisibility}
            columnFilters={columnFilters}
            onColumnFiltersChange={(updater) => {
              setColumnFilters(updater);
              setPageIndex(0);
            }}
            columnFilterMode="dropdown"
            filterOptionRows={filterOptionRows}
            searchPlaceholder="بحث في مقايسات المرحلة..."
            onSearch={setTableSearch}
          />
        </section>

        <div className="grid gap-4 lg:grid-cols-[1.1fr_.9fr]">

          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 border-b border-slate-100 pb-4">
              <h2 className="flex items-center gap-2 text-xl font-black text-[#1B3A6B]"><MdRule /> نموذج عمل المرحلة</h2>
              <p className="mt-1 text-sm text-slate-500">نوع الشاشة: {config.displayType}</p>
            </div>

            <div className="mb-4 rounded-2xl bg-blue-50 p-4 text-sm text-blue-900">
              <p className="mb-2 font-black">متطلبات هذه المرحلة</p>
              <ul className="list-disc space-y-1 pr-5">
                {config.additions.map((item) => <li key={item}>{item}</li>)}
              </ul>
              {Boolean(config.subStatuses?.length) && <p className="mt-3 font-bold">التمام الفرعي: {config.subStatuses.join(" / ")}</p>}
            </div>

            {selectedBoq ? (
              <>
                <div className="mb-4 grid gap-3 rounded-2xl bg-slate-50 p-4 md:grid-cols-3">
                  <div><p className="text-xs text-slate-500">المقايسة</p><p className="font-black">{selectedBoq.name}</p></div>
                  <div><p className="text-xs text-slate-500">الرقم</p><p className="font-black">{selectedBoq.boqNumber || selectedBoq.committeeNumber || "—"}</p></div>
                  <div><p className="text-xs text-slate-500">القيمة</p><p className="font-black">{formatMoney(getBoqValue(selectedBoq))}</p></div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {isDistributionStage ? (
                    <div className="md:col-span-2">
                      <BoqDistributionStageFields
                        boq={selectedBoq}
                        rows={distributionRows}
                        formState={formState}
                        onChange={updateField}
                      />
                    </div>
                  ) : (
                    config.primaryFields.map((field) => <FieldRenderer key={field} field={field} value={formState[field]} onChange={updateField} />)
                  )}
                </div>

                {reviewProgress.length > 0 && (
                  <div className="mt-5 rounded-2xl border border-slate-200 p-4">
                    <h3 className="mb-3 flex items-center gap-2 font-black text-[#1B3A6B]"><MdAssignmentTurnedIn /> تتبع المراجعات المتزامنة</h3>
                    <div className="grid gap-2 md:grid-cols-2">
                      {reviewProgress.map((review) => <div key={`${review.specialization}-${review.createdAt}`} className="rounded-xl bg-slate-50 p-3 text-sm">{review.status === "COMPLETED" || review.status === "APPROVED" ? "✅" : review.status === "IN_PROGRESS" ? "🔄" : "⏳"} {review.specialization}: {formatMoney(review.reviewedValue)} ({review.overrunPercent || 0}%)</div>)}
                    </div>
                  </div>
                )}

                <div className="mt-5 flex flex-wrap gap-3">
                  {actions.map(([action, nextStage]) => (
                    <button key={action} disabled={transitionMutation.isPending} onClick={() => handleAction(action)} className="rounded-xl bg-[#1B3A6B] px-5 py-3 font-black text-white disabled:opacity-50">
                      <FaPaperPlane className="ml-2 inline" /> {isDistributionStage ? (distributionActionLabels[action] || action) : action} {!isDistributionStage && `إلى ${boqWorkflowStages.find((item) => item.key === nextStage)?.owner || nextStage}`}
                    </button>
                  ))}
                  {isDistributionStage && (
                    <NavLink to={`/boq-workflow/steps/${stageKey}/${selectedBoq._id}`} className="rounded-xl bg-[#C8A84B] px-5 py-3 font-black text-white">
                      فتح صفحة التوزيع الكاملة
                    </NavLink>
                  )}
                  <NavLink to={`/bill-of-quantitie/${selectedBoq._id}`} className="rounded-xl bg-slate-900 px-5 py-3 font-black text-white">فتح التفاصيل الأصلية</NavLink>
                </div>
              </>
            ) : (
              <p className="rounded-2xl bg-slate-50 p-5 text-center">اختر مقايسة من القائمة أو انتظر وصول مقايسات لهذه المرحلة.</p>
            )}
          </section>
        </div>
      </div>
      <StageSplitModal
        stage={stage}
        stageKey={stageKey}
        config={config}
        boq={splitBoq}
        formState={formState}
        updateField={updateField}
        actions={actions}
        onAction={handleAction}
        isPending={transitionMutation.isPending}
        onClose={() => setSplitBoqId("")}
      />
    </main>
  );
}
