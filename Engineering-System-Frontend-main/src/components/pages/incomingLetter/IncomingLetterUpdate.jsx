import React, { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import PageTitle from "../../ui/PageTitle/PageTitle";
import { getIncomingLetterById, updateIncomingLetter } from "../../../api/incomingLettersAPI";
import { getProjects } from "../../../api/projectApi";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";
import FileInput from "../../ui/FileInput/FileInput";
import Loading from "../../common/Loading/Loading";

// Enhanced Textarea with modern design and black text
const Textarea = React.forwardRef(({ label, error, rows = 5, ...props }, ref) => {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="block text-sm font-semibold text-gray-800 mb-1">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        rows={rows}
        className={`block w-full rounded-lg border-2 border-gray-200 bg-gray-50 p-3 text-base text-black shadow-sm transition-colors focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200 ${
          error ? "border-red-400 bg-red-50" : ""
        }`}
        {...props}
      />
      {error && <p className="text-red-500 text-sm mt-1 font-medium">{error.message}</p>}
    </div>
  );
});
Textarea.displayName = "Textarea";

const IncomingLetterUpdate = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Fetch letter data
  const {
    data: letter,
    isLoading: letterLoading,
    isError: letterError,
    error: letterErrorData,
  } = useQuery({
    queryKey: ["incomingLetter", id],
    queryFn: () => getIncomingLetterById(id),
    select: (res) => res.data,
  });

  // Fetch projects for dropdown
  const { data: projectsRes } = useQuery({
    queryKey: ["projects"],
    queryFn: () => getProjects({ page: 1, limit: 1000 }),
  });

  const projects = projectsRes?.data || [];
  const projectOptions = projects.map((p) => ({
    value: p._id,
    label: p.projectName || p.name || "غير معروف",
  }));

  const {
    control,
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      registrationNumber: "",
      registrationType: "",
      subject: "",
      projectId: "",
      attachments: [],
    },
  });

  const registrationType = watch("registrationType");

  // Populate form when letter data arrives
  useEffect(() => {
    if (letter) {
      reset({
        registrationNumber: letter.registrationNumber || "",
        registrationType: letter.registrationType || "",
        subject: letter.subject || "",
        projectId: letter.projectId?._id || "",
        attachments: [], // we don't pre-fill attachments field with existing files
      });
    }
  }, [letter, reset]);

  const mutation = useMutation({
    mutationFn: (formData) => updateIncomingLetter({ id, formData }),
    onSuccess: () => {
      toast.success("تم تحديث الخطاب الوارد بنجاح");
      queryClient.invalidateQueries({ queryKey: ["incomingLetter", id] });
      queryClient.invalidateQueries({ queryKey: ["incomingLetters"] });
      navigate("/incoming-letters");
    },
    onError: (error) => {
      let errorMessage = "حدث خطأ أثناء التحديث";

      if (error.response) {
        const { status, data } = error.response;

        if (status === 400) {
          errorMessage = data?.message || "بيانات غير صحيحة. يرجى التحقق من المدخلات";
        } else if (status === 401) {
          errorMessage = "غير مصرح لك بتحديث الخطابات. يرجى تسجيل الدخول مرة أخرى";
        } else if (status === 403) {
          errorMessage = "ليس لديك صلاحية لتحديث هذا الخطاب";
        } else if (status === 404) {
          errorMessage = "الخطاب غير موجود";
        } else if (status === 409) {
          errorMessage = data?.message || "رقم القيد موجود بالفعل";
        } else if (status === 413) {
          errorMessage = "الملفات كبيرة جداً. الرجاء تقليل حجم الملفات";
        } else if (status === 422) {
          errorMessage = data?.message || "بيانات غير صالحة. تحقق من الحقول المطلوبة";
        } else if (status === 500) {
          errorMessage = "خطأ في الخادم. يرجى المحاولة لاحقاً";
        } else {
          errorMessage = data?.message || `خطأ في الخادم (${status})`;
        }
      } else if (error.request) {
        errorMessage = "لا يمكن الاتصال بالخادم. تحقق من اتصالك بالإنترنت";
      } else if (error.message) {
        if (error.message.includes("network") || error.message.includes("Network")) {
          errorMessage = "خطأ في الشبكة. تحقق من اتصالك بالإنترنت";
        } else if (error.message.includes("timeout")) {
          errorMessage = "انتهت مهلة الطلب. يرجى المحاولة مرة أخرى";
        } else if (error.message.includes("File too large")) {
          errorMessage = "حجم الملف كبير جداً. الحد الأقصى مسموح به";
        } else {
          errorMessage = `خطأ: ${error.message}`;
        }
      }

      toast.error(errorMessage, {
        duration: 6000,
        position: "top-center",
        style: {
          background: "#fee2e2",
          color: "#991b1b",
          border: "1px solid #fecaca",
          padding: "16px",
          fontSize: "14px",
          fontWeight: "bold",
        },
      });
    },
  });

  const onSubmit = (data) => {
    try {
      const formData = new FormData();

    formData.append("registrationNumber", data.registrationNumber);
    formData.append("registrationType", data.registrationType);
    formData.append("subject", data.subject);

    if (data.registrationType === "مكتب فني" && data.projectId) {
      formData.append("projectId", data.projectId);
    }

    if (data.attachments && data.attachments.length > 0) {
      Array.from(data.attachments).forEach((file) => {
        formData.append("attachments", file);
      });
    }

    mutation.mutate(formData);
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  const handleReset = () => {
    if (letter) {
      reset({
        registrationNumber: letter.registrationNumber || "",
        registrationType: letter.registrationType || "",
        subject: letter.subject || "",
        projectId: letter.projectId?._id || "",
        attachments: [],
      });
    }
    toast.success("تم إعادة تعيين النموذج");
  };

  if (letterLoading) return <Loading />;
  if (letterError) return <div className="text-red-500">خطأ: {letterErrorData.message}</div>;
  if (!letter) return <div>الخطاب الوارد غير موجود</div>;

  return (
    <section>
      <div className="mb-4">
        <PageTitle title="تحديث الخطاب الوارد" />
      </div>

      {mutation.isPending && (
        <div className="mb-4 p-3 bg-blue-50 text-blue-700 rounded-lg flex items-center gap-2">
          <svg
            className="animate-spin h-5 w-5 text-blue-700"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
          جاري تحديث الخطاب...
        </div>
      )}

      {mutation.isError && !mutation.isPending && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg">
          فشل تحديث الخطاب. يرجى المحاولة مرة أخرى.
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)}>
        {/* Basic fields row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 border-b pb-6">
          {/* Registration Number */}
          <div>
            <Input
              label="رقم القيد"
              {...register("registrationNumber", {
                required: "رقم القيد مطلوب",
                maxLength: { value: 100, message: "رقم القيد طويل جداً" },
              })}
              type="text"
              error={errors.registrationNumber}
            />
          </div>

          {/* Registration Type */}
          <div>
            <Controller
              name="registrationType"
              control={control}
              rules={{ required: "النوع مطلوب" }}
              render={({ field, fieldState }) => {
                const options = [
                  { value: "مكتب فني", label: "مكتب فني" },
                  { value: "افراد", label: "افراد" },
                  { value: "تدريب و عمليات", label: "تدريب و عمليات" },
                  { value: "ماليات", label: "ماليات" },
                ];
                return (
                  <AppSelect
                    label="نوع المكاتبة"
                    options={options}
                    value={options.find((opt) => opt.value === field.value) || null}
                    onChange={(selected) => field.onChange(selected?.value)}
                    isInvalid={!!fieldState.error}
                    error={fieldState.error?.message}
                    isRequired
                  />
                );
              }}
            />
          </div>
        </div>

        {/* Remaining fields in separate grid */}
        <div className="grid grid-cols-1 gap-4 mb-4 border-b pb-6">
          {/* Subject */}
          <div>
            <Textarea
              label="موضوع الخطاب"
              rows={5}
              {...register("subject", {
                required: "الموضوع مطلوب",
                minLength: { value: 3, message: "الموضوع قصير جداً" },
              })}
              error={errors.subject}
            />
          </div>

          {/* Project (visible only if registrationType is "مكتب فني") */}
          {registrationType === "مكتب فني" && (
            <div>
              <Controller
                name="projectId"
                control={control}
                rules={{
                  required:
                    registrationType === "مكتب فني" ? "المشروع مطلوب" : false,
                }}
                render={({ field }) => (
                  <AppSelect
                    label="اسم المشروع"
                    options={projectOptions}
                    value={projectOptions.find((option) => option.value === field.value) || null}
                    onChange={(selected) => field.onChange(selected?.value)}
                    error={errors.projectId?.message}
                  />
                )}
              />
            </div>
          )}

          {/* Attachments */}
          <div>
            <Controller
              name="attachments"
              control={control}
              render={({ field: { onChange, ...rest } }) => (
                <FileInput
                  label="المرفقات (إضافة مرفقات جديدة)"
                  id="attachments"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  onChange={(e) => onChange(e.target.files)}
                  {...rest}
                />
              )}
            />
            <p className="text-xs text-gray-500 mt-1">
              مسموح: PDF, JPG, PNG, DOC (بحجم أقصى 10MB)
            </p>
            {letter.attachments?.length > 0 && (
              <div className="mt-2">
                <p className="text-sm font-medium text-gray-700 mb-1">المرفقات الحالية:</p>
                <ul className="list-disc list-inside text-sm text-blue-600 space-y-1">
                  {letter.attachments.map((att, idx) => {
                    // بناء رابط الملف (عدّل حسب تخزينك)
                    const fileUrl = att.fileUrl.startsWith("http")
                      ? att.fileUrl
                      : `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/${att.fileUrl.replace(/^\/+/, "")}`;
                    return (
                      <li key={att._id || idx}>
                        <a
                          href={fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:underline"
                        >
                          {att.fileName || `مرفق ${idx + 1}`}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="mt-4 flex gap-2">
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "جاري الحفظ..." : "تحديث"}
          </Button>
          <Button type="button" variant="secondary" onClick={handleReset}>
            إعادة تعيين
          </Button>
        </div>
      </form>
    </section>
  );
};

export default IncomingLetterUpdate;
