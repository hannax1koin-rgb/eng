import React, { useEffect, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  AlertCircle,
  Calendar,
  CalendarDays,
  CheckCircle,
  Clock,
  Download,
  FileText,
  Lock,
  Upload,
  XCircle,
} from "lucide-react";
import Button from "../../ui/Button/Button";
import FileInput from "../../ui/FileInput/FileInput";
import Loading from "../../common/Loading/Loading";
import { updateProjectDelivery } from "../../../api/projectApi";
import formatDate from "../../../utils/formatDate";
import getFileUrl from "../../../utils/getDownladLink";

const mapDeliveryModule = (moduleData) => ({
  delivered: Boolean(moduleData?.delivered),
  date: moduleData?.date ? String(moduleData.date).slice(0, 10) : "",
  file: [],
});

const getDaysSince = (date) => {
  if (!date) return 0;
  const start = new Date(date);
  const now = new Date();
  const diff = now.getTime() - start.getTime();
  return diff >= 0 ? Math.floor(diff / (1000 * 60 * 60 * 24)) : 0;
};

function DeliveryReadOnlyCard({ title, description, deliveryData }) {
  const daysSinceDelivery = useMemo(
    () => getDaysSince(deliveryData?.date),
    [deliveryData?.date]
  );

  return (
    <div className="rounded-xl border-2 border-green-200 bg-green-50/50 overflow-hidden">
      <div className="p-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-100">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
              <p className="text-sm text-gray-500">{description}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-green-200 bg-green-100 px-4 py-2 text-sm font-medium text-green-700">
            <Lock className="h-4 w-4" />
            تم الحفظ - عرض فقط
          </div>
        </div>

        <div className="mt-6 rounded-xl border-2 border-green-100 bg-gradient-to-br from-white to-gray-50 shadow-lg overflow-hidden">
          <div className="bg-gradient-to-l from-green-500 to-emerald-600 px-6 py-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-white" />
                <h4 className="text-white font-medium">تفاصيل {title}</h4>
              </div>
              <span className="bg-white/20 text-white text-xs px-3 py-1 rounded-full backdrop-blur-sm">
                محفوظة
              </span>
            </div>
          </div>

          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <div className="rounded-xl border border-gray-200 bg-white p-4">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
                  <CalendarDays className="h-5 w-5 text-green-500" />
                  تاريخ التسليم
                </div>
                <p className="text-base font-medium text-gray-900">
                  {deliveryData?.date ? formatDate(deliveryData.date) : "لم يتم تحديد تاريخ"}
                </p>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-4">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
                  <FileText className="h-5 w-5 text-blue-500" />
                  ملف التسليم
                </div>
                {deliveryData?.file ? (
                  <a
                    href={getFileUrl(deliveryData.file)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-100"
                  >
                    <Download className="h-4 w-4" />
                    عرض الملف المرفق
                  </a>
                ) : (
                  <p className="text-sm text-gray-500">لا يوجد ملف مرفق.</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-4 border border-green-100">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <Clock className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-800">{daysSinceDelivery}</p>
                    <p className="text-xs text-gray-600">يوم منذ تاريخ التسليم</p>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-100">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <CheckCircle className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-800">تم اعتماد بيانات {title}</p>
                    <p className="text-xs text-gray-600">لا يمكن تعديل هذا القسم بعد الحفظ</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DeliveryToggleCard({
  title,
  description,
  fieldPrefix,
  delivered,
  register,
  existingFile,
  existingDate,
  dateError,
}) {
  const daysSinceDelivery = useMemo(() => getDaysSince(existingDate), [existingDate]);

  return (
    <div
      className={`rounded-xl border-2 transition-all duration-300 overflow-hidden ${
        delivered
          ? "border-green-200 bg-green-50/50"
          : "border-amber-200 bg-amber-50/50"
      }`}
    >
      <div className="p-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-lg ${
                delivered ? "bg-green-100" : "bg-amber-100"
              }`}
            >
              {delivered ? (
                <CheckCircle className="w-6 h-6 text-green-600" />
              ) : (
                <XCircle className="w-6 h-6 text-amber-600" />
              )}
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
              <p className="text-sm text-gray-500">
                {delivered ? `تم تسجيل ${title}` : description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`px-3 py-1 rounded-full text-sm font-medium ${
                !delivered
                  ? "bg-amber-100 text-amber-700 border border-amber-200"
                  : "bg-gray-100 text-gray-400 border border-gray-200"
              }`}
            >
              {!delivered && "• "}غير مُسلَّم
            </span>
            <span
              className={`px-3 py-1 rounded-full text-sm font-medium ${
                delivered
                  ? "bg-green-100 text-green-700 border border-green-200"
                  : "bg-gray-100 text-gray-400 border border-gray-200"
              }`}
            >
              {delivered && "✓ "}تم التسليم
            </span>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-4 p-4 bg-white rounded-lg border border-gray-100">
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-700">حالة التسليم</p>
            <p className="text-xs text-gray-500">
              {delivered
                ? `إلغاء تسجيل ${title}`
                : `تسجيل بيانات ${title}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const checkbox = document.getElementById(`${fieldPrefix}-delivered`);
              checkbox?.click();
            }}
            className={`
              group relative inline-flex h-8 w-16 items-center rounded-full transition-all duration-300
              focus:outline-none focus:ring-2 focus:ring-offset-2 shadow-sm
              ${
                delivered
                  ? "bg-green-500 focus:ring-green-500 hover:bg-green-600"
                  : "bg-amber-500 focus:ring-amber-500 hover:bg-amber-600"
              }
            `}
          >
            <input
              id={`${fieldPrefix}-delivered`}
              type="checkbox"
              className="sr-only"
              {...register(`${fieldPrefix}.delivered`)}
            />
            <span
              className={`
                inline-block h-6 w-6 transform rounded-full bg-white shadow-lg transition-all duration-300
                ${delivered ? "translate-x-9" : "translate-x-1"}
              `}
            >
              <span
                className={`absolute inset-0 flex items-center justify-center text-[10px] font-bold ${
                  delivered ? "text-green-500" : "text-amber-500"
                }`}
              >
                {delivered ? "ON" : "OFF"}
              </span>
            </span>
          </button>
        </div>

        {delivered && (
          <div className="mt-6 animate-in slide-in-from-top-2 duration-300">
            <div className="bg-gradient-to-br from-white to-gray-50 rounded-xl border-2 border-green-100 shadow-lg overflow-hidden">
              <div className="bg-gradient-to-l from-green-500 to-emerald-600 px-6 py-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-white" />
                    <h4 className="text-white font-medium">تفاصيل {title}</h4>
                  </div>
                  <span className="bg-white/20 text-white text-xs px-3 py-1 rounded-full backdrop-blur-sm">
                    مطلوب
                  </span>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  <div className="relative">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      تاريخ التسليم
                    </label>
                    <div className="relative group">
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 z-10">
                        <CalendarDays className="w-5 h-5 text-gray-400 group-focus-within:text-green-500 transition-colors" />
                      </div>
                      <input
                        type="date"
                        {...register(`${fieldPrefix}.date`, {
                          required: delivered ? "تاريخ التسليم مطلوب" : false,
                        })}
                        className={`
                          w-full pr-12 pl-4 py-3.5 text-right
                          border-2 rounded-xl
                          focus:outline-none focus:ring-4 focus:ring-green-100
                          transition-all duration-200
                          ${
                            dateError
                              ? "border-red-300 bg-red-50/50"
                              : "border-gray-200 bg-white hover:border-green-200 focus:border-green-400"
                          }
                          font-medium
                        `}
                        placeholder="اختر التاريخ"
                      />
                    </div>
                    {dateError && (
                      <p className="mt-2 text-sm text-red-600 flex items-center gap-1">
                        <AlertCircle className="w-4 h-4" />
                        {dateError.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Upload className="w-5 h-5 text-gray-500" />
                      <label className="block text-sm font-semibold text-gray-700">
                        ملف التسليم
                      </label>
                    </div>
                    <div className="rounded-xl border border-gray-200 bg-white p-4">
                      <FileInput
                        label=""
                        id={`${fieldPrefix}-file`}
                        existingFiles={existingFile ? [existingFile] : []}
                        {...register(`${fieldPrefix}.file`)}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-4 border border-green-100">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-green-100 rounded-lg">
                        <Clock className="w-5 h-5 text-green-600" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-gray-800">{daysSinceDelivery}</p>
                        <p className="text-xs text-gray-600">يوم منذ آخر تاريخ مسجل</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-100">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <FileText className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-gray-800">
                          {existingDate ? formatDate(existingDate) : "لم يتم تحديد تاريخ سابق"}
                        </p>
                        <p className="text-xs text-gray-600">آخر تاريخ محفوظ</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProjectDeliveryForm({ project, onClose, submitLabel = "حفظ" }) {
  const queryClient = useQueryClient();
  const initialDeliveryLocked = Boolean(project?.initialDelivery?.delivered);
  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      initialDelivery: mapDeliveryModule(project?.initialDelivery),
      finalDelivery: mapDeliveryModule(project?.finalDelivery),
    },
  });

  useEffect(() => {
    reset({
      initialDelivery: mapDeliveryModule(project?.initialDelivery),
      finalDelivery: mapDeliveryModule(project?.finalDelivery),
    });
  }, [project, reset]);

  const initialDelivered = useWatch({ control, name: "initialDelivery.delivered" });
  const finalDelivered = useWatch({ control, name: "finalDelivery.delivered" });

  useEffect(() => {
    if (initialDeliveryLocked) {
      setValue("initialDelivery.delivered", true);
      setValue(
        "initialDelivery.date",
        project?.initialDelivery?.date ? String(project.initialDelivery.date).slice(0, 10) : ""
      );
      setValue("initialDelivery.file", []);
      return;
    }

    if (!initialDelivered) {
      setValue("initialDelivery.date", "");
      setValue("initialDelivery.file", []);
      setValue("finalDelivery.delivered", false);
      setValue("finalDelivery.date", "");
      setValue("finalDelivery.file", []);
    }
  }, [initialDelivered, initialDeliveryLocked, project?.initialDelivery?.date, setValue]);

  useEffect(() => {
    if (!finalDelivered) {
      setValue("finalDelivery.date", "");
      setValue("finalDelivery.file", []);
    }
  }, [finalDelivered, setValue]);

  const { mutate, isPending } = useMutation({
    mutationFn: updateProjectDelivery,
    onSuccess: () => {
      toast.success("تم تحديث بيانات التسليم بنجاح");
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["project", project?._id] });
      onClose?.();
    },
    onError: (error) => {
      toast.error("حدث خطأ أثناء تحديث بيانات التسليم");
    },
  });

  const onSubmit = (data) => {
    try {
      const formData = new FormData();

      formData.append(
        "initialDelivery[delivered]",
        initialDeliveryLocked
          ? "true"
          : data.initialDelivery.delivered
            ? "true"
            : "false"
      );
      formData.append(
        "finalDelivery[delivered]",
        project?.initialDelivery?.delivered && data.finalDelivery.delivered ? "true" : "false"
      );
      formData.append(
        "initialDelivery[date]",
        initialDeliveryLocked
          ? project?.initialDelivery?.date
            ? String(project.initialDelivery.date).slice(0, 10)
            : ""
          : data.initialDelivery.delivered
            ? data.initialDelivery.date || ""
            : ""
      );
      formData.append(
        "finalDelivery[date]",
        project?.initialDelivery?.delivered && data.finalDelivery.delivered
          ? data.finalDelivery.date || ""
          : ""
      );

      if (!initialDeliveryLocked && data.initialDelivery.file?.[0]) {
        formData.append("initialDelivery.file", data.initialDelivery.file[0]);
      }

      if (project?.initialDelivery?.delivered && data.finalDelivery.file?.[0]) {
        formData.append("finalDelivery.file", data.finalDelivery.file[0]);
      }

      mutate({ id: project._id, formData });
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  if (isPending) {
    return <Loading />;
  }

  const canShowFinalDelivery = Boolean(project?.initialDelivery?.delivered);
  const canSubmit = !initialDeliveryLocked || canShowFinalDelivery;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {initialDeliveryLocked ? (
        <DeliveryReadOnlyCard
          title="التسليم الابتدائي"
          description="تم حفظ بيانات التسليم الابتدائي، لذلك يظهر هذا القسم للعرض فقط."
          deliveryData={project?.initialDelivery}
        />
      ) : (
        <DeliveryToggleCard
          title="التسليم الابتدائي"
          description="قم بتسجيل بيانات التسليم الابتدائي للمشروع أولاً."
          fieldPrefix="initialDelivery"
          delivered={initialDelivered}
          register={register}
          existingFile={project?.initialDelivery?.file}
          existingDate={project?.initialDelivery?.date}
          dateError={errors.initialDelivery?.date}
        />
      )}

      {canShowFinalDelivery && (
        <DeliveryToggleCard
          title="التسليم النهائي"
          description="يظهر بعد اعتماد التسليم الابتدائي ويمكنك من خلاله حفظ النسخة النهائية."
          fieldPrefix="finalDelivery"
          delivered={finalDelivered}
          register={register}
          existingFile={project?.finalDelivery?.file}
          existingDate={project?.finalDelivery?.date}
          dateError={errors.finalDelivery?.date}
        />
      )}

      {canSubmit && (
        <div className="flex justify-end gap-3">
          {onClose && (
            <Button type="button" variant="secondary" onClick={onClose}>
              إلغاء
            </Button>
          )}
          <Button type="submit">{submitLabel}</Button>
        </div>
      )}
    </form>
  );
}
