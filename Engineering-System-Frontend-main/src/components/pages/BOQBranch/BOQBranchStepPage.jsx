import React, { useMemo } from "react";
import { NavLink, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BsEye } from "react-icons/bs";
import { getBOQBranches } from "../../../api/boqBranchAPI";
import PageTitle from "../../ui/PageTitle/PageTitle";
import DataTable from "../../common/DataTabel/DataTable";
import Button from "../../ui/Button/Button";

const STEPS = [
  { id: "1", title: "المرحلة 1 — تسجيل المقايسة في الكتيبة", status: "REVIEW" },
  { id: "2", title: "المرحلة 2 — قائد المكتب الفني للواء", status: "TECHNICAL" },
  { id: "3", title: "المرحلة 3 — مساعد المدير للمشروعات", status: "GENERAL" },
  { id: "4", title: "المرحلة 4 — رئيس قسم المقايسات (توزيع)", status: "SENT" },
  { id: "5", title: "المرحلة 5 — رئيس الفرع / ضابط القسم (تعيين)", status: "SENT" },
  { id: "6", title: "المرحلة 6 — الفرد المكلف بالمراجعة", status: "SENT" },
  { id: "7", title: "المرحلة 7 — رئيس الفرع (مراجعة ورفع)", status: "SENT" },
  { id: "8", title: "المرحلة 8 — ضابط قسم المقايسات (تجميع)", status: "SENT" },
  { id: "9", title: "المرحلة 9 — قسم التسجيل (مراجعة الاستشاري)", status: "SENT" },
  { id: "10", title: "المرحلة 10 — الكتيبة بعد الاستشاري", status: "SENT" },
  { id: "11", title: "المرحلة 11 — قسم التسجيل (الكارت)", status: "SENT" },
  { id: "12", title: "المرحلة 12 — ضابط قسم المقايسات (تعيين للكراسات)", status: "SENT" },
  { id: "13", title: "المرحلة 13 — المكلف بالكراسات", status: "APPROVED" },
  { id: "14", title: "المرحلة 14 — رئيس قسم المقايسات (إرسال للتموين)", status: "APPROVED" },
];

const STEP_WORK_SUMMARY = {
  "1": {
    displayType: "إدخال بيانات كاملة",
    additions: ["تسجيل بيانات المقايسة والتخصصات والقيم والمرفقات الأساسية."],
    actions: ["حفظ", "طباعة خطاب المقايسة", "إرسال للواء"],
    subStatus: ["مراجعة", "استيفاء"],
  },
  "2": {
    displayType: "عرض فقط لبيانات المرحلة 1",
    additions: ["عرض جميع بيانات المرحلة الأولى للقراءة فقط.", "تسجيل تاريخ الاستلام وعدد الأيام وعرض المرفقات.", "رفع مسح خطاب المقايسة (Scan)."],
    actions: ["إرسال لقسم المقايسات", "إعادة للكتيبة مع الملاحظات"],
    subStatus: ["مراجعة", "استيفاء"],
  },
  "3": {
    displayType: "عرض فقط",
    additions: ["لا توجد مدخلات جديدة، فقط اعتماد التوجيه الإداري."],
    actions: ["إرسال لقسم المقايسات", "إعادة للكتيبة"],
  },
  "4": {
    displayType: "عرض + توزيع",
    additions: ["كود المشروع (عرض)", "توليد رقم المقايسة تلقائياً وغير قابل للتعديل بعد الحفظ", "تحديد مسارات التوزيع حسب التخصص."],
    actions: ["إرسال للأفرع التخصصية", "إعادة للواء"],
    subStatus: ["مراجعة", "استيفاء"],
  },
  "5": {
    displayType: "تعيين مسؤولين",
    additions: ["عرض بيانات المقايسة والتخصصات الخاصة بالفرع فقط.", "اختيار مسؤول/مسؤولين لكل تخصص."],
    actions: ["حفظ التعيين"],
  },
  "6": {
    displayType: "مراجعة فنية",
    additions: ["تعديل الأسعار ونسبة التنفيذ والوحدة.", "إدخال قيمة الأعمال بعد المراجعة.", "رفع مرفقات مراجعة جديدة."],
    subStatus: ["مراجعة", "استيفاء"],
  },
  "7": {
    displayType: "اعتماد مراجعة الفرع",
    additions: ["اعتماد قيمة الأعمال بعد المراجعة.", "حساب نسبة التجاوز وسعر المتر الجديد.", "إمكانية إعادة الدراسة للمراجع مع نفس سياق المرفقات."],
    actions: ["إرسال لقسم المقايسات", "إعادة دراسة"],
  },
  "8": {
    displayType: "تجميع ومراجعة نهائية داخل قسم المقايسات",
    additions: ["إجمالي قيمة المقايسة.", "قيمة مراجعة كل تخصص والإجمالي.", "نسبة التجاوز الكلية."],
    actions: ["تعيين المسؤول", "حفظ", "إعادة دراسة"],
  },
  "9": {
    displayType: "مراجعة استشاري الهيئة",
    additions: ["متابعة الحالات 9.1 / 9.2 / 9.3.", "إدخال قيمة مراجعة الاستشاري والأسعار الجديدة.", "رفع مراجعة الاستشاري (Scan)."],
  },
  "10": {
    displayType: "موافقة أو إعادة دراسة من الكتيبة",
    additions: ["رفع جواب لا مانع أو جواب إعادة الدراسة.", "في الإعادة: إدخال القيم الجديدة لكل تخصص والأسعار."],
    actions: ["إرسال لقسم التسجيل", "إعادة دراسة لرئيس قسم المقايسات"],
  },
  "11": {
    displayType: "إدارة الكارت",
    additions: ["طباعة/توليد الكارت.", "رفع نسخة الكارت (Scan)."],
    subStatus: ["كارت", "استيفاء"],
  },
  "12": {
    displayType: "تعيين للكراسات",
    additions: ["عرض بيانات المقايسة ومراجعة الاستشاري والكارت.", "اختيار مسؤول الكراسات وحفظ التكليف."],
  },
  "13": {
    displayType: "تنفيذ الكراسات",
    additions: ["رفع الكراسات إجبارياً قبل التحريك.", "إرسال لرئيس القسم بعد الرفع."],
    subStatus: ["جاري عمل الكراسات", "استيفاء"],
  },
  "14": {
    displayType: "إرسال للتموين",
    additions: ["نسبة التجاوز.", "القيمة المتاحة للارتباط.", "إجمالي المقايسات الجاري ارتباطها.", "تاريخ الاستلام بالقسم."],
    actions: ["إرسال لفرع التموين"],
  },
};

export default function BOQBranchStepPage() {
  const navigate = useNavigate();
  const { stepNumber } = useParams();
  const currentStep = STEPS.find((step) => step.id === stepNumber) || STEPS[0];

  const { data, isLoading } = useQuery({
    queryKey: ["boq-branch-step-page", currentStep.id],
    queryFn: () => getBOQBranches({ page: 1, limit: 100, step: currentStep.id, status: currentStep.status }),
  });

  const rows = data?.data || [];

  const columns = useMemo(
    () => [
      { id: "branchCode", header: "كود الفرع", accessorKey: "branchCode" },
      { id: "name", header: "اسم الفرع", accessorKey: "name" },
      {
        id: "boq",
        header: "المقايسة الأصلية",
        accessorKey: "billOfQuantities.name",
        cell: ({ row }) => row.original.billOfQuantities?.name || "—",
      },
      { id: "status", header: "الحالة", accessorKey: "status" },
      {
        id: "actions",
        header: "إجراءات",
        enableSorting: false,
        enableFilter: false,
        cell: ({ row }) => (
          <Button size="sm" variant="outline" icon={<BsEye />} onClick={() => navigate(`/boq-branch/${row.original._id}`)}>
            فتح
          </Button>
        ),
      },
    ],
    [navigate]
  );

  return (
    <div>
      <PageTitle title="فرع المقايسات - صفحات العمل" subTitle="كل صفحة تعرض أعمال المرحلة الحالية وتسمح بفتح التفاصيل والتحريك" />
      <h3 className="text-lg font-bold mb-4">{currentStep.title}</h3>
      <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-4">
        <p className="mb-2 text-xs font-semibold text-blue-700">نوع الشاشة: {STEP_WORK_SUMMARY[currentStep.id]?.displayType || "—"}</p>
        <h4 className="mb-2 text-sm font-bold text-blue-900">الإضافات في هذه المرحلة</h4>
        <ul className="list-disc space-y-1 pr-6 text-sm text-blue-900">
          {(STEP_WORK_SUMMARY[currentStep.id]?.additions || ["لا يوجد إضافات مسجلة لهذه المرحلة بعد."]).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        {Boolean(STEP_WORK_SUMMARY[currentStep.id]?.subStatus?.length) && (
          <>
            <h5 className="mt-3 mb-1 text-sm font-bold text-blue-900">التمام الفرعي</h5>
            <ul className="list-disc space-y-1 pr-6 text-sm text-blue-900">
              {STEP_WORK_SUMMARY[currentStep.id].subStatus.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </>
        )}
        {Boolean(STEP_WORK_SUMMARY[currentStep.id]?.actions?.length) && (
          <>
            <h5 className="mt-3 mb-1 text-sm font-bold text-blue-900">الإجراءات المتاحة</h5>
            <ul className="list-disc space-y-1 pr-6 text-sm text-blue-900">
              {STEP_WORK_SUMMARY[currentStep.id].actions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {STEPS.map((step) => (
          <NavLink
            key={step.id}
            to={`/boq-branch/steps/${step.id}`}
            className={({ isActive }) =>
              `px-3 py-2 rounded-lg text-sm border ${isActive ? "bg-blue-600 text-white border-blue-600" : "bg-white text-gray-700 border-gray-300"}`
            }
          >
            مرحلة {step.id}
          </NavLink>
        ))}
      </div>

      <DataTable
        data={rows}
        columns={columns}
        loading={isLoading}
        routeSlug={`boq-branch-step-${currentStep.id}`}
        tableName="main"
        pageCount={1}
        totalRecords={rows.length}
        pageIndex={0}
        pageSize={100}
        onPageChange={() => {}}
        onPageSizeChange={() => {}}
        onSortingChange={() => {}}
        onColumnVisibilityChange={() => {}}
        onColumnFiltersChange={() => {}}
        sorting={[]}
        columnVisibility={{}}
        columnFilters={[]}
      />
    </div>
  );
}
