import React, { useCallback, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { AsyncPaginate } from "react-select-async-paginate";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../../../api/axiosInstance";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import toast from "react-hot-toast";
import { TaskOfficeNav, getTaskOfficeContext } from "../ManagerDashboard/taskOfficeNavigation";

const normalizeOptions = (payload) => ({
  options: payload?.results || [],
  hasMore: Boolean(payload?.hasMore),
});

const createSelectStyles = (hasError) => ({
  control: (base, state) => ({
    ...base,
    minHeight: 48,
    borderRadius: 12,
    borderColor: hasError ? "#dc2626" : state.isFocused ? "#2563eb" : "#cbd5e1",
    boxShadow: state.isFocused ? "0 0 0 3px rgba(37, 99, 235, 0.12)" : "none",
    backgroundColor: "#ffffff",
    transition: "all 180ms ease",
    ":hover": {
      borderColor: hasError ? "#dc2626" : "#94a3b8",
    },
  }),
  valueContainer: (base) => ({ ...base, padding: "4px 12px" }),
  placeholder: (base) => ({ ...base, color: "#94a3b8", fontSize: 14 }),
  singleValue: (base) => ({ ...base, color: "#0f172a", fontSize: 14 }),
  menu: (base) => ({
    ...base,
    zIndex: 30,
    borderRadius: 12,
    overflow: "hidden",
    border: "1px solid #e2e8f0",
    boxShadow: "0 10px 30px rgba(2, 6, 23, 0.1)",
  }),
  option: (base, state) => ({
    ...base,
    fontSize: 14,
    backgroundColor: state.isFocused ? "#eff6ff" : "#fff",
    color: "#0f172a",
  }),
});

export default function CreateMaintenanceReportForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    watch,
    formState: { errors },
    setValue,
  } = useForm({
    defaultValues: {
      projectId: null,
      companyId: null,
      disbursedAmount: "",
      fromDate: "",
      toDate: "",
      projectLocations: "",
      isStopped: false,
      hallReceiptDate: "",
      authorityReceiptDate: "",
    },
  });

  React.useEffect(() => {
    const projectId = searchParams.get("projectId");
    const projectName = searchParams.get("projectName");
    const companyId = searchParams.get("companyId");
    const companyName = searchParams.get("companyName");

    if (projectId && projectName) {
      setValue("projectId", { value: projectId, label: projectName });
    }
    if (companyId && companyName) {
      setValue("companyId", { value: companyId, label: companyName });
    }
  }, [searchParams, setValue]);

  const isStopped = watch("isStopped");
  const taskContext = getTaskOfficeContext(searchParams);

  const loadProjectOptions = useCallback(async (search, loadedOptions, { page }) => {
    const res = await api.get("/projects/options", {
      params: { search, page, limit: 10 },
    });

    const normalized = normalizeOptions(res.data);

    return {
      options: normalized.options,
      hasMore: normalized.hasMore,
      additional: { page: page + 1 },
    };
  }, []);

  const loadCompanyOptions = useCallback(async (search, loadedOptions, { page }) => {
    const res = await api.get("/companies/options", {
      params: { search, page, limit: 10 },
    });

    const normalized = normalizeOptions(res.data);

    return {
      options: normalized.options,
      hasMore: normalized.hasMore,
      additional: { page: page + 1 },
    };
  }, []);

  const onSubmit = async (values) => {
    try {
      setIsSubmitting(true);

      await api.post("/maintenance-reports", {
        projectId: values.projectId?.value,
        companyId: values.companyId?.value,
        disbursedAmount: values.disbursedAmount ? Number(values.disbursedAmount) : 0,
        fromDate: values.fromDate || null,
        toDate: values.toDate || null,
        projectLocations: values.projectLocations,
        isStopped: values.isStopped,
        hallReceiptDate: values.isStopped ? values.hallReceiptDate || null : null,
        authorityReceiptDate: values.isStopped ? values.authorityReceiptDate || null : null,
      });

      navigate("/maintenance-reports");
    } catch (error) {
      toast.error(error?.response?.data?.message || "حدث خطأ أثناء حفظ بيان الصيانة");
    } finally {
      setIsSubmitting(false);
    }
  };

  const fieldCardClass = useMemo(
    () =>
      "rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all duration-200 hover:border-slate-300",
    []
  );

  return (
    <div dir="rtl" className="mx-auto w-full max-w-10xl px-4 py-6 md:px-6 lg:px-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
        <div className="flex flex-col gap-6 border-b border-slate-200 pb-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <h1 className="text-2xl font-semibold text-slate-900 md:text-3xl">إضافة بيان الصيانة</h1>
              <p className="max-w-2xl text-sm leading-6 text-slate-600">
                
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-6">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {taskContext.isTaskContext ? (
              <div className={fieldCardClass}>
                <TaskOfficeNav officeKey={taskContext.officeKey} selectedLabel={watch("projectId")?.label} />
              </div>
            ) : (
              <Controller
              name="projectId"
              control={control}
              rules={{ required: "رقم المشروع مطلوب" }}
              render={({ field }) => (
                <div className={fieldCardClass}>
                  <label className="mb-2 block text-sm font-medium text-slate-700">رقم المشروع / بيان الشركة *</label>
                  <AsyncPaginate
                    value={field.value}
                    loadOptions={loadProjectOptions}
                    additional={{ page: 1 }}
                    onChange={field.onChange}
                    styles={createSelectStyles(Boolean(errors.projectId))}
                    placeholder="اختر المشروع"
                  />
                  {errors.projectId && <p className="mt-2 text-xs font-medium text-red-600">{errors.projectId.message}</p>}
                </div>
              )}
              />
            )}

            <Controller
              name="companyId"
              control={control}
              rules={{ required: "اسم الشركة مطلوب" }}
              render={({ field }) => (
                <div className={fieldCardClass}>
                  <label className="mb-2 block text-sm font-medium text-slate-700">اسم الشركة / كود السجل *</label>
                  <AsyncPaginate
                    value={field.value}
                    loadOptions={loadCompanyOptions}
                    additional={{ page: 1 }}
                    onChange={field.onChange}
                    styles={createSelectStyles(Boolean(errors.companyId))}
                    placeholder="اختر الشركة"
                  />
                  {errors.companyId && <p className="mt-2 text-xs font-medium text-red-600">{errors.companyId.message}</p>}
                </div>
              )}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            <div className={fieldCardClass}>
              <Input type="number" label="المبلغ المنصرف" {...register("disbursedAmount", { min: 0 })} error={errors.disbursedAmount} />
            </div>
            <div className={fieldCardClass}>
              <Input type="date" label="من تاريخ" {...register("fromDate", { required: "تاريخ البداية مطلوب" })} error={errors.fromDate} />
            </div>
            <div className={fieldCardClass}>
              <Input
                type="date"
                label="إلى تاريخ"
                {...register("toDate", {
                  required: "تاريخ النهاية مطلوب",
                  validate: (value) => {
                    const fromDate = watch("fromDate");
                    if (fromDate && value && new Date(value) < new Date(fromDate)) {
                      return "تاريخ النهاية يجب أن يكون بعد أو يساوي تاريخ البداية";
                    }
                    return true;
                  },
                })}
                error={errors.toDate}
              />
            </div>
          </div>

          <div className={fieldCardClass}>
            <label className="mb-2 block text-sm font-medium text-slate-700">أماكن المشاريع</label>
            <textarea
              className="block min-h-[110px] w-full resize-y rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition duration-200 placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
              rows={4}
              {...register("projectLocations")}
              placeholder="اكتب مواقع التنفيذ أو الملاحظات المرتبطة بموقع المشروع"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className={`${fieldCardClass} lg:col-span-1`}>
              <label className="mb-3 block text-sm font-medium text-slate-700">حالة المشروع</label>
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <span className={`text-sm font-semibold ${!isStopped ? "text-emerald-700" : "text-slate-500"}`}>غير متوقف</span>
                <button
                  type="button"
                  onClick={() => setValue("isStopped", !isStopped)}
                  className={`relative inline-flex h-8 w-16 items-center rounded-full transition-all duration-300 ${
                    isStopped ? "bg-rose-500" : "bg-emerald-500"
                  }`}
                >
                  <span className={`inline-block h-6 w-6 transform rounded-full bg-white transition-all duration-300 ${isStopped ? "translate-x-9" : "translate-x-1"}`} />
                </button>
                <span className={`text-sm font-semibold ${isStopped ? "text-rose-700" : "text-slate-500"}`}>متوقف</span>
              </div>
            </div>

            {isStopped && (
              <>
                <div className={fieldCardClass}>
                  <Input
                    type="date"
                    label="تاريخ الاستلام في الصالة"
                    {...register("hallReceiptDate", {
                      required: isStopped ? "تاريخ الاستلام في الصالة مطلوب" : false,
                    })}
                    error={errors.hallReceiptDate}
                  />
                </div>

                <div className={fieldCardClass}>
                  <Input
                    type="date"
                    label="تاريخ الاستلام بالهيئة"
                    {...register("authorityReceiptDate", {
                      required: isStopped ? "تاريخ الاستلام بالهيئة مطلوب" : false,
                    })}
                    error={errors.authorityReceiptDate}
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-6">
            <Button type="button" variant="secondary" onClick={() => navigate("/maintenance-reports")}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary" loading={isSubmitting}>
              {isSubmitting ? "جاري الحفظ..." : "حفظ بيان الصيانة"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
