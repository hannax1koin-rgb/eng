import React, { useEffect } from "react";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { createPanel, updatePanel } from "../../../api/panelsAPI";
import { getProjects } from "../../../api/projectApi";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";
import FileInput from "../../ui/FileInput/FileInput";
import Loading from "../../common/Loading/Loading";

export default function ProjectPanelModalForm({
  projectID: propProjectID,          // optional – if provided, project is fixed
  mode = "create",
  initialData = null,
  onClose,
}) {
  const isUpdateMode = mode === "update";
  const queryClient = useQueryClient();
  const fixedProjectId =
    propProjectID ||
    (typeof initialData?.project === "string"
      ? initialData.project
      : initialData?.project?._id) ||
    "";

  // Fetch projects for dropdown (only needed in create mode or if no fixed project)
  const { data: projectsData, isLoading: isLoadingProjects } = useQuery({
    queryKey: ["projects"],
    queryFn: getProjects,
    enabled: !fixedProjectId,          // only fetch if no project ID is provided
  });

  const projectOptions = projectsData?.data?.map((p) => ({
    value: p._id,
    label: p.name,
  })) || [];

  const {
    control,
    register,
    handleSubmit,
    watch,
    formState: { errors, isValid },
  } = useForm({
    mode: "onChange",
    defaultValues: isUpdateMode
      ? {
          project: fixedProjectId,
          itemsCount: initialData?.itemsCount || 1,
          items: initialData?.v1?.length
            ? initialData.v1.map((item) => ({
                title: item.title,
                count: item.count,
                files: item.files?.map(() => ({ scan: null, zip: null })) || [],
              }))
            : [{ title: "", count: 1, files: [{ scan: null, zip: null }] }],
        }
      : {
          project: fixedProjectId,
          itemsCount: 1,
          items: [{ title: "", count: 1, files: [{ scan: null, zip: null }] }],
        },
  });

  // Main items array (useFieldArray)
  const { fields: itemFields, append: appendItem, remove: removeItem } = useFieldArray({
    control,
    name: "items",
  });

  const globalItemsCount = watch("itemsCount");

  // Sync global items count with item rows
  useEffect(() => {
    const count = parseInt(globalItemsCount) || 0;
    if (count < 1) return;
    const currentLength = itemFields.length;
    if (count > currentLength) {
      for (let i = 0; i < count - currentLength; i++) {
        appendItem({ title: "", count: 1, files: [{ scan: null, zip: null }] });
      }
    } else if (count < currentLength && count > 0) {
      for (let i = currentLength - 1; i >= count; i--) {
        removeItem(i);
      }
    }
  }, [globalItemsCount, appendItem, removeItem, itemFields.length]);

  const createMutation = useMutation({
    mutationFn: createPanel,
    onSuccess: () => {
      toast.success("تم إنشاء اللوحة بنجاح");
      if (fixedProjectId) {
        queryClient.invalidateQueries({ queryKey: ["projectPanels", fixedProjectId] });
        queryClient.invalidateQueries({ queryKey: ["project", fixedProjectId] });
      }
      onClose();
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "حدث خطأ أثناء الإنشاء");
    },
  });

  const updateMutation = useMutation({
    mutationFn: updatePanel,
    onSuccess: () => {
      toast.success("تم إضافة النسخة الثانية بنجاح");
      if (fixedProjectId) {
        queryClient.invalidateQueries({ queryKey: ["projectPanels", fixedProjectId] });
        queryClient.invalidateQueries({ queryKey: ["project", fixedProjectId] });
      }
      onClose();
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "حدث خطأ أثناء التحديث");
    },
  });

  const onSubmit = (data) => {
    try {
      const formData = new FormData();
      if (data.project) {
        formData.append("project", data.project);
      }
      formData.append("itemsCount", data.itemsCount);

      // Items metadata (without file objects)
      const itemsPayload = data.items.map((item) => ({
        title: item.title,
        count: item.count,
      }));
      formData.append("items", JSON.stringify(itemsPayload));

      // Append files
      data.items.forEach((item, itemIdx) => {
        item.files.forEach((fileGroup, fileIdx) => {
          if (fileGroup.scan?.[0]) {
            formData.append(`scan-${itemIdx}-${fileIdx}`, fileGroup.scan[0]);
          }
          if (fileGroup.zip?.[0]) {
            formData.append(`zip-${itemIdx}-${fileIdx}`, fileGroup.zip[0]);
          }
        });
      });

      if (isUpdateMode) {
        updateMutation.mutate({ id: initialData._id, formData });
      } else {
        createMutation.mutate(formData);
      }
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  const isLoading = isLoadingProjects || createMutation.isPending || updateMutation.isPending;

  if (isLoading) {
    return <Loading />;
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Project Field – dropdown if no fixed project, otherwise hidden */}
      {fixedProjectId ? (
        <input type="hidden" {...register("project")} />
      ) : (
        <Controller
          name="project"
          control={control}
          rules={{ required: "المشروع مطلوب" }}
          render={({ field }) => (
            <AppSelect
              label="المشروع"
              options={projectOptions}
              value={projectOptions.find((opt) => opt.value === field.value)}
              onChange={(selected) => field.onChange(selected?.value)}
              error={errors.project?.message}
              isRequired
            />
          )}
        />
      )}

      <Input
        type="number"
        label="عدد العناصر"
        {...register("itemsCount", {
          min: 1,
          required: "هذا الحقل مطلوب",
          validate: (v) => parseInt(v, 10) >= 1 || "يجب أن يكون عدد العناصر 1 على الأقل",
        })}
        error={errors.itemsCount?.message}
        isRequired
      />

      <div className="space-y-8">
        {itemFields.map((itemField, itemIndex) => (
          <ItemRow
            key={itemField.id}
            itemIndex={itemIndex}
            control={control}
            register={register}
            watch={watch}
          />
        ))}
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onClose}>
          إلغاء
        </Button>
        <Button type="submit" disabled={!isValid}>
          {isUpdateMode ? "إضافة نسخة ثانية" : "إنشاء لوحة"}
        </Button>
      </div>
    </form>
  );
}

/**
 * Sub-component for each item row, with nested file uploads
 */
const ItemRow = ({ itemIndex, control, register, watch }) => {
  const {
    fields: fileFields,
    append,
    remove,
  } = useFieldArray({
    control,
    name: `items.${itemIndex}.files`,
  });

  const panelCount = watch(`items.${itemIndex}.count`);

  useEffect(() => {
    const count = parseInt(panelCount) || 0;
    const currentLength = fileFields.length;

    if (count > currentLength) {
      for (let i = 0; i < count - currentLength; i++) {
        append({ scan: null, zip: null });
      }
    } else if (count < currentLength && count > 0) {
      for (let i = currentLength - 1; i >= count; i--) {
        remove(i);
      }
    }
  }, [panelCount, append, remove, fileFields.length]);

  return (
    <div className="bg-white p-4 rounded-lg border border-gray-200 mb-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <Input
          label={`عنوان العنصر ${itemIndex + 1}`}
          {...register(`items.${itemIndex}.title`, { required: "العنوان مطلوب" })}
          placeholder="أدخل عنوان العنصر"
          isRequired
        />
        <Input
          label={`عدد اللوحات للعنصر ${itemIndex + 1}`}
          type="number"
          {...register(`items.${itemIndex}.count`, { min: 1, required: true })}
          isRequired
        />
      </div>

      {/* Nested File Upload Pairs */}
      <div className="grid grid-cols-1 md:grid-cols-1 lg:grid-cols-1 gap-4">
        {fileFields.map((fileField, fileIndex) => (
          <div 
            key={fileField.id}
            className="p-3 bg-gray-50 rounded border border-gray-200"
          >
            <h4 className="font-semibold mb-2 text-sm text-gray-700">
              اللوحة {fileIndex + 1}
            </h4>
            <div className="space-y-2 grid grid-cols-2 md:grid-cols-2 lg:grid-cols-2 gap-4">
              <Controller
                name={`items.${itemIndex}.files.${fileIndex}.scan`}
                control={control}
                render={({ field }) => (
                  <FileInput
                    label="ملف المسح"
                    id={`scan-${itemIndex}-${fileIndex}`}
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    onChange={(e) => field.onChange(e.target.files)}
                  />
                )}
              />
              <Controller
                name={`items.${itemIndex}.files.${fileIndex}.zip`}
                control={control}
                render={({ field }) => (
                  <FileInput
                    label="الملف المضغوط"
                    id={`zip-${itemIndex}-${fileIndex}`}
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    onChange={(e) => field.onChange(e.target.files)}
                  />
                )}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
