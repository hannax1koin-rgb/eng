import React from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FaPlus, FaDownload } from "react-icons/fa";
import { BiSolidTrash } from "react-icons/bi";
import toast from "react-hot-toast";

import AppSelect from "../../ui/AppSelect/AppSelect";
import Button from "../../ui/Button/Button";
import FileInput from "../../ui/FileInput/FileInput";
import Input from "../../ui/Input/Input";
import Loading from "../../common/Loading/Loading";
import getFileUrl from "../../../utils/getDownladLink";
import { PROJECT_SOURCE_LINK_OPTIONS } from "../../../constants/projectSourceLinkOptions";
import { getProjectSourceLinkOptions, updateProjectSourceLinks } from "../../../api/projectSourceLinksAPI";
import { translateError } from "../../../utils/errorTranslator";

const formatDateForInput = (value) => {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return date.toISOString().split("T")[0];
};

const createEmptyRow = () => ({
  source: null,
  date: "",
  file: [],
  existingFile: null,
});

export default function ProjectSourceLinksForm({ projectId, sourceLinks = [] }) {
  const queryClient = useQueryClient();

  const { data: savedSourceOptions = [] } = useQuery({
    queryKey: ["projectSourceLinkOptions"],
    queryFn: () => getProjectSourceLinkOptions(),
  });

  const sourceOptions = React.useMemo(() => {
    const optionMap = new Map();
    const currentProjectOptions = sourceLinks.map((item) => ({
      value: item.source,
      label: item.source,
    }));

    [...PROJECT_SOURCE_LINK_OPTIONS, ...savedSourceOptions, ...currentProjectOptions].forEach((option) => {
      const value = typeof option?.value === "string" ? option.value.trim() : "";
      if (!value) return;

      const key = value.toLowerCase();
      if (!optionMap.has(key)) {
        optionMap.set(key, { value, label: option?.label || value });
      }
    });

    return Array.from(optionMap.values());
  }, [savedSourceOptions, sourceLinks]);

  const defaultRows = React.useMemo(() => {
    if (!Array.isArray(sourceLinks) || sourceLinks.length === 0) {
      return [createEmptyRow()];
    }

    return sourceLinks.map((item) => ({
      source: item.source ? { value: item.source, label: item.source } : null,
      date: formatDateForInput(item.date),
      file: [],
      existingFile: item.file || null,
    }));
  }, [sourceLinks]);

  const {
    control,
    register,
    handleSubmit,
    setError,
    clearErrors,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      sourceLinks: defaultRows,
    },
  });

  React.useEffect(() => {
    reset({ sourceLinks: defaultRows });
  }, [defaultRows, reset]);

  const { fields, append, remove } = useFieldArray({
    control,
    name: "sourceLinks",
  });

  const watchedSourceLinks = useWatch({
    control,
    name: "sourceLinks",
  }) || [];

  const mutation = useMutation({
    mutationFn: updateProjectSourceLinks,
    onSuccess: () => {
      toast.success("تم حفظ الربط على المصادر بنجاح");
      queryClient.invalidateQueries({ queryKey: ["project", projectId] });
      queryClient.invalidateQueries({ queryKey: ["projectSourceLinkOptions"] });
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const onSubmit = (data) => {
    try {
      const rows = data.sourceLinks || [];

      if (rows.length === 0) {
        setError("sourceLinks", {
          type: "manual",
          message: "يجب إضافة مصدر واحد على الأقل",
        });
        return;
      }

      const hasInvalidRow = rows.some((row, index) => {
        const hasFile = row?.file?.[0] || row?.existingFile;

        if (!row?.source?.value) {
          setError(`sourceLinks.${index}.source`, {
            type: "manual",
            message: "المصدر مطلوب",
          });
          return true;
        }

        if (!row?.date) {
          setError(`sourceLinks.${index}.date`, {
            type: "manual",
            message: "التاريخ مطلوب",
          });
          return true;
        }

        if (!hasFile) {
          setError(`sourceLinks.${index}.file`, {
            type: "manual",
            message: "الملف مطلوب",
          });
          return true;
        }

        return false;
      });

      if (hasInvalidRow) {
        return;
      }

      const formData = new FormData();
      const payload = rows.map((row, index) => {
        if (row.file?.[0]) {
          formData.append(`file_${index}`, row.file[0]);
        }

        return {
          source: row.source.value,
          date: row.date,
          existingFile: row.existingFile || null,
        };
      });

      formData.append("sourceLinks", JSON.stringify(payload));
      mutation.mutate({ projectId, formData });
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  if (mutation.isPending) {
    return <Loading />;
  }

  const formLevelError = errors.sourceLinks && !Array.isArray(errors.sourceLinks)
    ? errors.sourceLinks.message
    : null;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h3 className="text-lg font-bold text-gray-900">الربط علي المصادر</h3>
          <p className="text-sm text-gray-500 mt-1">
            أضف ملفًا واحدًا لكل مصدر من المصادر المتاحة ثم احفظ التعديلات.
          </p>
        </div>

        <Button
          type="button"
          icon={<FaPlus />}
          onClick={() => {
            clearErrors("sourceLinks");
            append(createEmptyRow());
          }}
        >
          إضافة مصدر
        </Button>
      </div>

      {formLevelError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600 text-sm flex items-center">
            <span className="ml-2">⚠️</span>
            {formLevelError}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {fields.map((field, index) => {
          const selectedSources = watchedSourceLinks
            .filter((_, currentIndex) => currentIndex !== index)
            .map((item) => item?.source?.value)
            .filter(Boolean);

          const availableOptions = sourceOptions.filter(
            (option) => !selectedSources.includes(option.value)
          );

          const existingFile = watchedSourceLinks?.[index]?.existingFile;
          const fileRegistration = register(`sourceLinks.${index}.file`, {
            validate: {
              requiredFile: (files) => {
                if (files?.[0] || existingFile) return true;
                return "الملف مطلوب";
              },
            },
          });

          return (
            <div
              key={field.id}
              className={`border rounded-lg p-4 bg-gray-50 hover:bg-gray-100 transition-colors ${
                errors.sourceLinks?.[index] ? "border-red-300 bg-red-50" : "border-gray-200"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-4">
                  <Controller
                    name={`sourceLinks.${index}.source`}
                    control={control}
                    rules={{
                      required: "المصدر مطلوب",
                      validate: (value) => {
                        if (!value?.value) return true;

                        const duplicate = watchedSourceLinks.some((item, currentIndex) => (
                          currentIndex !== index && item?.source?.value === value.value
                        ));

                        return !duplicate || "لا يمكن تكرار نفس المصدر";
                      },
                    }}
                    render={({ field: controllerField, fieldState }) => (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          المصدر <span className="text-red-500">*</span>
                        </label>
                        <AppSelect
                          options={availableOptions}
                          isCreatable
                          value={controllerField.value}
                          onChange={(value) => {
                            controllerField.onChange(value);
                            clearErrors(`sourceLinks.${index}.source`);
                          }}
                          isInvalid={!!fieldState.error}
                          error={fieldState.error?.message}
                          placeholder={
                            availableOptions.length === 0
                              ? "تم اختيار جميع المصادر"
                              : "اختر المصدر"
                          }
                          isClearable={false}
                        />
                      </div>
                    )}
                  />

                  <Input
                    type="date"
                    label="التاريخ"
                    rules={{ required: "التاريخ مطلوب" }}
                    {...register(`sourceLinks.${index}.date`, {
                      required: "التاريخ مطلوب",
                    })}
                    error={errors.sourceLinks?.[index]?.date}
                  />

                  <div>
                    <FileInput
                      label="ملف المصدر"
                      id={`source-link-file-${field.id}`}
                      existingFiles={existingFile ? [existingFile] : []}
                      {...fileRegistration}
                      onChange={(event) => {
                        fileRegistration.onChange(event);
                        clearErrors(`sourceLinks.${index}.file`);
                      }}
                    />
                    {errors.sourceLinks?.[index]?.file && (
                      <p className="text-red-500 text-xs mt-1 flex items-center">
                        <span className="ml-1">⚠️</span>
                        {errors.sourceLinks[index].file.message}
                      </p>
                    )}
                  </div>

                  {existingFile && (
                    <div className="flex items-center gap-2 text-sm">
                      <a
                        href={getFileUrl(existingFile)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700"
                      >
                        <FaDownload />
                        عرض الملف الحالي
                      </a>
                    </div>
                  )}
                </div>

                <Button
                  type="button"
                  variant="danger"
                  size="icon"
                  className="mt-8"
                  onClick={() => {
                    remove(index);
                    clearErrors("sourceLinks");
                  }}
                  disabled={fields.length === 1}
                >
                  <BiSolidTrash />
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {false && fields.length >= PROJECT_SOURCE_LINK_OPTIONS.length && (
        <p className="text-sm text-amber-600 flex items-center">
          <span className="ml-1">ℹ️</span>
          تم إضافة جميع المصادر المتاحة.
        </p>
      )}

      <div className="flex justify-end">
        <Button type="submit">حفظ الربط على المصادر</Button>
      </div>
    </form>
  );
}
