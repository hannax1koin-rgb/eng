import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { BiCheckCircle, BiTime, BiUndo } from "react-icons/bi";
import {
  getOfficeSubCompletionSetting,
  saveTaskSubCompletion,
} from "../../../api/officeSubCompletionSettingsAPI";
import { getTaskWorkflowById, requestTaskFulfillment } from "../../../api/taskWorkflowAPI";
import Button from "../../ui/Button/Button";

const FULFILLMENT_TYPES = [
  { value: "data", label: "استيفاء بيانات" },
  { value: "documents", label: "استيفاء مستندات" },
  { value: "review", label: "استيفاء مراجعة" },
  { value: "other", label: "استيفاء آخر" },
];

const getUserName = (user) =>
  user?.fullNameArabic || user?.name || user?.username || user?.email || "-";

const toId = (value) => String(value?._id || value || "");

const formatDateTime = (value) =>
  value ? new Date(value).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }) : "-";

const formatDuration = (durationMs) => {
  if (!durationMs) return "-";
  const hours = Math.floor(durationMs / (1000 * 60 * 60));
  const minutes = Math.max(1, Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60)));
  return hours ? `${hours} ساعة و ${minutes} دقيقة` : `${minutes} دقيقة`;
};

const statusByType = (trail, type) =>
  trail.find((item) => toId(item.typeId) === toId(type._id) || item.label === type.label);

const invalidateTaskQueries = (queryClient, taskWorkflowId, officeKey) => {
  queryClient.invalidateQueries({ queryKey: ["task-detail", taskWorkflowId] });
  queryClient.invalidateQueries({ queryKey: ["manager-tasks", officeKey] });
  queryClient.invalidateQueries({ queryKey: ["employee-tasks", officeKey] });
};

export default function OfficeSubCompletionPicker({
  officeKey,
  taskWorkflowId,
  currentValue = "",
  taskSnapshot = null,
}) {
  const queryClient = useQueryClient();
  const [isFulfillmentOpen, setIsFulfillmentOpen] = useState(false);
  const [fulfillmentType, setFulfillmentType] = useState(FULFILLMENT_TYPES[0].value);
  const [fulfillmentNotes, setFulfillmentNotes] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["office-sub-completion-setting", officeKey],
    queryFn: () => getOfficeSubCompletionSetting(officeKey),
    enabled: Boolean(officeKey && taskWorkflowId),
  });

  const { data: taskData } = useQuery({
    queryKey: ["task-detail", taskWorkflowId],
    queryFn: () => getTaskWorkflowById(taskWorkflowId),
    enabled: Boolean(taskWorkflowId && !taskSnapshot),
  });

  const completionMutation = useMutation({
    mutationFn: saveTaskSubCompletion,
    onSuccess: () => {
      toast.success("تم حفظ التمام الفرعي");
      invalidateTaskQueries(queryClient, taskWorkflowId, officeKey);
    },
    onError: (error) => {
      toast.error(error?.response?.data?.message || "تعذر حفظ التمام الفرعي");
    },
  });

  const fulfillmentMutation = useMutation({
    mutationFn: () =>
      requestTaskFulfillment(taskWorkflowId, {
        fulfillmentType,
        notes: fulfillmentNotes.trim(),
      }),
    onSuccess: () => {
      toast.success("تم تسجيل الاستيفاء وإرجاع المهمة");
      setIsFulfillmentOpen(false);
      setFulfillmentNotes("");
      invalidateTaskQueries(queryClient, taskWorkflowId, officeKey);
    },
    onError: (error) => {
      toast.error(error?.response?.data?.message || "تعذر تسجيل الاستيفاء");
    },
  });

  const task = taskData?.data || taskSnapshot;
  const currentStep = task?.route?.find((step) => step.order === (task.currentStepOrder || 1));
  const trail = useMemo(() => currentStep?.subCompletionTrail || [], [currentStep]);
  const selectedValue = currentValue || currentStep?.subCompletionType?.label || "";
  const officeTypes = (data?.data?.types || []).filter((type) => type.isActive !== false);
  const stepLabels = Array.isArray(currentStep?.subCompletionLabels)
    ? currentStep.subCompletionLabels.map((label) => String(label || "").trim()).filter(Boolean)
    : [];
  const types = stepLabels.length
    ? stepLabels.map((label) => officeTypes.find((type) => String(type.label || "").trim() === label)).filter(Boolean)
    : [];
  const completedLabels = new Set(
    trail.filter((item) => item.status !== "returned").map((item) => item.label),
  );
  const firstIncompleteType = types.find(
    (type) => !completedLabels.has(type.label) && !statusByType(trail, type),
  );
  const canActOnCurrentStep = currentStep?.officeKey === officeKey && task?.status !== "completed";

  const handleFulfillmentSubmit = (event) => {
    event.preventDefault();
    if (!fulfillmentNotes.trim()) {
      toast.error("يرجى كتابة ملاحظات الاستيفاء");
      return;
    }
    fulfillmentMutation.mutate();
  };

  if (!officeKey || !taskWorkflowId) return null;

  return (
    <div className="mt-4 border-t border-slate-200 pt-4">
      <div className="mb-3 flex flex-col gap-1">
        <p className="text-xs font-bold text-slate-500">مسار التمامات الفرعية</p>
        {selectedValue ? <p className="text-sm font-bold text-primary">الحالي: {selectedValue}</p> : null}
      </div>

      {isLoading ? (
        <p className="text-sm text-slate-500">جاري تحميل أنواع التمام الفرعي...</p>
      ) : types.length ? (
        <div className="flex flex-wrap items-stretch gap-2">
          {types.map((type, index) => {
            const trailItem = statusByType(trail, type);
            const isCompleted = Boolean(trailItem && trailItem.status !== "returned");
            const isNext = firstIncompleteType?._id === type._id;
            const disabled = !canActOnCurrentStep || !isNext || completionMutation.isPending;

            return (
              <React.Fragment key={type._id}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    completionMutation.mutate({
                      taskWorkflowId,
                      officeKey,
                      subCompletionTypeId: type._id,
                      subCompletionTypeLabel: type.label,
                    })
                  }
                  className={`min-w-44 rounded-md border px-3 py-2 text-right text-sm transition-colors disabled:cursor-not-allowed ${
                    isCompleted
                      ? "border-green-200 bg-green-50 text-green-800"
                      : isNext
                        ? "border-primary bg-primary/5 text-primary hover:bg-primary/10"
                        : "border-slate-200 bg-slate-50 text-slate-400"
                  }`}
                >
                  <span className="flex items-center gap-2 font-bold">
                    {isCompleted ? <BiCheckCircle className="size-4" /> : null}
                    {type.label}
                  </span>
                  <span className="mt-1 block text-[11px]">
                    {isCompleted ? "تم الإغلاق" : isNext ? "الخطوة الحالية" : "بانتظار السابق"}
                  </span>
                  {isCompleted ? (
                    <span className="mt-2 flex flex-col gap-1 text-[10px] text-green-700">
                      <span>التاريخ: {formatDateTime(trailItem.completedAt)}</span>
                      <span>المدة: {formatDuration(trailItem.durationMs)}</span>
                      <span>الموظف: {getUserName(trailItem.completedBy)}</span>
                    </span>
                  ) : null}
                </button>
                {index < types.length - 1 ? (
                  <span className="self-center text-slate-300">←</span>
                ) : null}
              </React.Fragment>
            );
          })}
        </div>
      ) : (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-700">
          لا توجد إتمامات فرعية مطلوبة لهذه الخطوة.
        </p>
      )}

      <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm text-amber-800">
            <BiTime className="size-4" />
            <span>الاستيفاء يرجع المهمة للخطوة السابقة مع حفظ الملاحظات في خط السير.</span>
          </div>
          <Button
            variant="warning"
            size="sm"
            icon={<BiUndo />}
            disabled={!canActOnCurrentStep || fulfillmentMutation.isPending}
            onClick={() => setIsFulfillmentOpen((value) => !value)}
          >
            استيفاء
          </Button>
        </div>

        {isFulfillmentOpen ? (
          <form onSubmit={handleFulfillmentSubmit} className="mt-3 grid gap-3 md:grid-cols-[220px_1fr_auto]">
            <select
              className="rounded-md border border-amber-200 bg-white px-3 py-2 text-sm"
              value={fulfillmentType}
              onChange={(event) => setFulfillmentType(event.target.value)}
            >
              {FULFILLMENT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
            <textarea
              className="min-h-10 rounded-md border border-amber-200 bg-white px-3 py-2 text-sm"
              rows={2}
              value={fulfillmentNotes}
              onChange={(event) => setFulfillmentNotes(event.target.value)}
              placeholder="ملاحظات الاستيفاء"
            />
            <Button variant="warning" size="sm" type="submit" loading={fulfillmentMutation.isPending}>
              حفظ
            </Button>
          </form>
        ) : null}
      </div>
    </div>
  );
}
