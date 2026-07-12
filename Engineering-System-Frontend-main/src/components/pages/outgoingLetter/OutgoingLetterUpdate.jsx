import React, { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getOutgoingLetterById,
  updateOutgoingLetter,
} from "../../../api/outgoingLettersAPI";
import { getProjects } from "../../../api/projectApi";
import Input from "../../ui/Input/Input";
import Button from "../../ui/Button/Button";
import FileInput from "../../ui/FileInput/FileInput";
import AppSelect from "../../ui/AppSelect/AppSelect";
import PageTitle from "../../ui/PageTitle/PageTitle";
import toast from "react-hot-toast";
import { translateError } from "../../../utils/errorTranslator";
import Loading from "../../common/Loading/Loading";
import getFileUrl from "../../../utils/getDownladLink";
import { FaFilePdf, FaFileWord } from "react-icons/fa";

// Enhanced Textarea with modern design (same as incoming form)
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

export default function OutgoingLetterUpdate() {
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
    queryKey: ["outgoingLetter", id],
    queryFn: () => getOutgoingLetterById(id),
    select: (res) => res.data,
  });

  // Fetch projects for dropdown
  const { data: projectsData } = useQuery({
    queryKey: ["projects"],
    queryFn: () => getProjects({ page: 1, limit: 1000 }),
  });

  const projects = projectsData?.data || [];
  const projectOptions = projects.map((p) => ({
    value: p._id,
    label: p.projectName || p.name || "غير معروف",
  }));

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  // Populate form when letter data arrives
  useEffect(() => {
    if (letter) {
      reset({
        registrationNumber: letter.registrationNumber || "",
        projectId: letter.projectId?._id || "",
        subject: letter.subject || "",
        fileWord: [], // file inputs are uncontrolled; we don't set value
        filePDF: [],
      });
    }
  }, [letter, reset]);

  const mutation = useMutation({
    mutationFn: (formData) => updateOutgoingLetter({ id, formData }),
    onSuccess: () => {
      toast.success("تم تحديث الخطاب الصادر بنجاح");
      queryClient.invalidateQueries({ queryKey: ["outgoingLetter", id] });
      queryClient.invalidateQueries({ queryKey: ["outgoingLetters"] });
      navigate("/outgoing-letters");
    },
    onError: (err) => {
      toast.error(translateError(err) || "حدث خطأ أثناء التحديث");
    },
  });

  const onSubmit = (data) => {
    try {
      const formData = new FormData();

      formData.append("registrationNumber", data.registrationNumber);
      formData.append("projectId", data.projectId);
      formData.append("subject", data.subject);

      if (data.fileWord?.[0]) {
        formData.append("fileWord", data.fileWord[0]);
      }
      if (data.filePDF?.[0]) {
        formData.append("filePDF", data.filePDF[0]);
      }

      mutation.mutate(formData);
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  if (letterLoading) return <Loading />;
  if (letterError) return <div className="text-red-500">خطأ: {letterErrorData.message}</div>;
  if (!letter) return <div>الخطاب الصادر غير موجود</div>;

  return (
    <section>
      <div className="mb-4">
        <PageTitle title="تحديث الخطاب الصادر" />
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

      <form onSubmit={handleSubmit(onSubmit)}>
        {/* Basic fields row: registrationNumber + project */}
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

          {/* Project */}
          <div>
            <Controller
              name="projectId"
              control={control}
              rules={{ required: "المشروع مطلوب" }}
              render={({ field, fieldState }) => (
                <AppSelect
                  label="اسم المشروع"
                  options={projectOptions}
                  value={projectOptions.find((option) => option.value === field.value) || null}
                  onChange={(selected) => field.onChange(selected?.value)}
                  isInvalid={!!fieldState.error}
                  error={fieldState.error?.message}
                  isRequired
                />
              )}
            />
          </div>
        </div>

        {/* Remaining fields */}
        <div className="grid grid-cols-1 gap-4 mb-4 border-b pb-6">
          {/* Subject - using Textarea */}
          <div>
            <Textarea
              label="الوصف / الموضوع"
              rows={5}
              {...register("subject", {
                required: "الموضوع مطلوب",
                minLength: { value: 3, message: "الموضوع قصير جداً" },
              })}
              error={errors.subject}
            />
          </div>

          {/* Existing files display */}
          {(letter.filePDF || letter.fileWord) && (
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">الملفات الحالية:</label>
              <div className="flex gap-4">
                {letter.filePDF && (
                  <a
                    href={getFileUrl(letter.filePDF)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-blue-600 hover:underline bg-blue-50 px-3 py-2 rounded-md"
                  >
                    <FaFilePdf className="text-red-500" />
                    <span>الملف PDF الحالي</span>
                  </a>
                )}
                {letter.fileWord && (
                  <a
                    href={getFileUrl(letter.fileWord)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-blue-600 hover:underline bg-blue-50 px-3 py-2 rounded-md"
                  >
                    <FaFileWord className="text-blue-500" />
                    <span>الملف Word الحالي</span>
                  </a>
                )}
              </div>
            </div>
          )}

          {/* File uploads for replacement */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Controller
              name="fileWord"
              control={control}
              render={({ field: { onChange, value, ...rest } }) => (
                <FileInput
                  label="استبدال ملف Word (اختياري)"
                  id="fileWord"
                  accept=".doc,.docx"
                  onChange={(e) => onChange(e.target.files)}
                  {...rest}
                />
              )}
            />
            <Controller
              name="filePDF"
              control={control}
              render={({ field: { onChange, value, ...rest } }) => (
                <FileInput
                  label="استبدال ملف PDF (اختياري)"
                  id="filePDF"
                  accept=".pdf"
                  onChange={(e) => onChange(e.target.files)}
                  {...rest}
                />
              )}
            />
          </div>
          <p className="text-xs text-gray-500 mt-1">
            إذا لم تختر ملفًا جديدًا، سيبقى الملف القديم كما هو.
          </p>
        </div>

        {/* Action buttons */}
        <div className="mt-4 flex gap-2">
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "جاري الحفظ..." : "تحديث"}
          </Button>
        </div>
      </form>
    </section>
  );
}