import { useEffect, useMemo, useRef } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import Button from "../../ui/Button/Button";
import OfficeSubCompletionPicker from "../../common/OfficeSubCompletionPicker/OfficeSubCompletionPicker";

export const TASK_OFFICE_LINKS = {
  boq_branch: [
    { label: "نظام فرع المقايسات", path: "/boq-workflow" },
    { label: "فروع المقايسات", path: "/boq-branch" },
  ],
  publishing: [
    { label: "استكمال بيانات المشروع", path: "/publishing-office/projects-details" },
    { label: "بيانات المشروع", path: "/publishing-office/projects-data" },
    { label: "التحصيلات", path: "/collections" },
    { label: "مبيعات الكراسات", path: "/booklet-sales" },
    { label: "مذكرات النشر", path: "/publication-memos" },
  ],
  contracts: [
    { label: "استكمال بيانات المشروع", path: "/contracts-office/projects-details" },
    { label: "بيانات المشروع", path: "/contracts-office/projects-data" },
    { label: "الإجراءات", path: "/contracts-office/procedures" },
    { label: "التسجيل المالي", path: "/contracts-office/financial-registration" },
    { label: "مبيعات الكراسات", path: "/contracts-office/booklet-sales" },
    { label: "الإجراءات المالية", path: "/contracts-office/financial-actions" },
  ],
  purchasing: [
    { label: "استكمال بيانات المشروع", path: "/procurement-office/projects-details" },
    { label: "محضر الفتح والبت الفني", path: "/procurement-office/project-procedures" },
    { label: "محضر الفتح والبت المالي", path: "/procurement-office/financial-procedures" },
  ],
  maintenance: [
    { label: "إضافة تقرير صيانة", path: "/maintenance-reports/create" },
  ],
  budget: [
    { label: "تسجيل الموقف المالي", path: "/budget-office/financial-status" },
    { label: "تسجيل المخصص المالي", path: "/budget-office/financial-deductions" },
    { label: "بيان التعاقد/الموازنة/الصرف", path: "/budget-office/contract-budget-statement/form" },
  ],
  accounts: [
    { label: "تسجيل خطابات الضمان", path: "/guarantee-letters/register" },
    { label: "متابعة المستخلصات", path: "/guarantee-letters/claims-tracking" },
  ],
  supplies: [
    { label: "متابعة التسويات", path: "/project-collection-followup/settlements" },
    { label: "تسجيل الموقف المالي", path: "/project-collection-followup/project-status" },
    { label: "نموذج ضريبة المبيعات", path: "/project-collection-followup/sales-tax" },
  ],
};

const DOCUMENT_TYPE_TO_ENTITY_TYPE = {
  Contract: "contract",
  BillOfQuantities: "boq",
  BillOfQuantitie: "boq",
  Procurement: "procurement",
  Subprocurement: "subprocurement",
  ExtractAdvance: "extractAdvance",
  AuthenticationRequest: "authenticationRequest",
  Project: "project",
};

const ENTITY_TYPE_TO_QUERY_KEY = {
  contract: "contractId",
  boq: "boqId",
  procurement: "procurementId",
  subprocurement: "subprocurementId",
  extractAdvance: "extractId",
  authenticationRequest: "authenticationRequestId",
  project: "projectId",
};

export const getTaskEntityType = (documentType) => DOCUMENT_TYPE_TO_ENTITY_TYPE[documentType] || "project";

export const buildTaskOfficeSearch = (task, officeKey) => {
  const params = new URLSearchParams();
  const relatedDocument = task?.relatedDocumentId;
  const docId = relatedDocument?._id || relatedDocument;
  const entityType = getTaskEntityType(task?.relatedDocumentType);
  const queryKey = ENTITY_TYPE_TO_QUERY_KEY[entityType] || "projectId";

  if (task?._id) params.set("taskWorkflowId", task._id);
  if (officeKey) params.set("officeKey", officeKey);
  if (entityType) params.set("entityType", entityType);
  if (docId) {
    params.set("sourceId", docId);
    params.set(queryKey, docId);
  }

  const name =
    relatedDocument?.projectName ||
    relatedDocument?.name ||
    relatedDocument?.title ||
    relatedDocument?.contractNumber ||
    relatedDocument?.projectCode ||
    "";

  if (name) params.set("projectName", name);
  return params.toString();
};

const flattenOptions = (options = []) =>
  options.flatMap((item) => (Array.isArray(item?.options) ? item.options : [item])).filter(Boolean);

export const hasTaskOfficeContext = (searchParams) =>
  Boolean(searchParams?.get("taskWorkflowId") || searchParams?.get("officeKey"));

export const getTaskOfficeContext = (searchParams) => {
  const entityType = searchParams.get("entityType");
  const queryKey = ENTITY_TYPE_TO_QUERY_KEY[entityType] || "";
  const sourceId =
    searchParams.get("sourceId") ||
    (queryKey ? searchParams.get(queryKey) : "") ||
    searchParams.get("contractId") ||
    searchParams.get("boqId") ||
    searchParams.get("procurementId") ||
    searchParams.get("subprocurementId") ||
    searchParams.get("extractId") ||
    searchParams.get("projectId");

  return {
    isTaskContext: hasTaskOfficeContext(searchParams),
    taskWorkflowId: searchParams.get("taskWorkflowId") || "",
    officeKey: searchParams.get("officeKey") || "",
    entityType,
    sourceId,
  };
};

export const findTaskEntityOption = (options, context) => {
  if (!context?.sourceId) return null;

  const allOptions = flattenOptions(options);
  return (
    allOptions.find((option) => option?.value === context.sourceId && (!context.entityType || option?.entityType === context.entityType)) ||
    allOptions.find((option) => option?.value === context.sourceId) ||
    null
  );
};

export function useTaskLinkedEntity({ options, selectedOption, onSelect }) {
  const [searchParams] = useSearchParams();
  const context = useMemo(() => getTaskOfficeContext(searchParams), [searchParams]);
  const selectedRef = useRef("");

  useEffect(() => {
    if (!context.isTaskContext || !context.sourceId || selectedOption?.value === context.sourceId) return;
    if (selectedRef.current === context.sourceId) return;

    const option = findTaskEntityOption(options, context);
    if (!option) return;

    selectedRef.current = context.sourceId;
    onSelect(option);
  }, [context, onSelect, options, selectedOption]);

  return context;
}

export function TaskOfficeNav({ officeKey, selectedLabel = "" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const links = TASK_OFFICE_LINKS[officeKey] || [];
  const query = searchParams.toString();
  const taskWorkflowId = searchParams.get("taskWorkflowId") || "";

  if (!links.length) return null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-col gap-1">
        <p className="text-xs font-bold text-slate-500">مصدر المهمة</p>
        <p className="text-sm font-black text-slate-900">{selectedLabel || "جاري تحميل بيانات المهمة..."}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {links.map((link) => {
          const isActive = location.pathname === link.path;
          return (
            <Button
              key={link.path}
              type="button"
              size="sm"
              variant={isActive ? "primary" : "secondary"}
              disabled={isActive}
              onClick={() => navigate(`${link.path}${query ? `?${query}` : ""}`)}
            >
              {link.label}
            </Button>
          );
        })}
      </div>
      <OfficeSubCompletionPicker officeKey={officeKey} taskWorkflowId={taskWorkflowId} />
    </div>
  );
}
