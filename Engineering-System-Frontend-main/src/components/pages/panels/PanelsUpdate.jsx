import React, { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getPanelById, updatePanel } from "../../../api/panelsAPI";
import { getProjects } from "../../../api/projectApi";
import Input from "../../ui/Input/Input";
import Button from "../../ui/Button/Button";
import FileInput from "../../ui/FileInput/FileInput";
import AppSelect from "../../ui/AppSelect/AppSelect";
import PageTitle from "../../ui/PageTitle/PageTitle";
import toast from "react-hot-toast";

export default function PanelsUpdate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    data: panel,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["panel", id],
    queryFn: () => getPanelById(id),
    select: (res) => res.data,
  });

  const { data: projectsData } = useQuery({
    queryKey: ["projects"],
    queryFn: getProjects,
  });

  const projectOptions =
    projectsData?.data?.map((p) => ({ value: p._id, label: p.name })) || [];

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isValid },
  } = useForm({
    defaultValues: {
      project: "",
      itemsCount: 1,
      items: [{ title: "", count: 1, files: [{ scan: null, zip: null }] }],
    },
  });

  const {
    fields: itemFields,
    append: appendItem,
    remove: removeItem,
  } = useFieldArray({
    control,
    name: "items",
  });

  const globalItemsCount = watch("itemsCount");

  useEffect(() => {
    const count = parseInt(globalItemsCount) || 0;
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

  useEffect(() => {
    if (panel) {
      // If v2 exists, use it, otherwise start fresh for v2
      const targetVersion = (panel.v2 && panel.v2.length > 0) ? panel.v2 : [];
      
      const items = targetVersion.map((item) => ({
          title: item.title || "",
          count: item.count || 1,
          files: item.files?.map(() => ({ scan: null, zip: null })) || [
            { scan: null, zip: null },
          ],
        })) || [{ title: "", count: 1, files: [{ scan: null, zip: null }] }];

      reset({
        project: panel.project?._id || "",
        itemsCount: items.length || 1,
        items: items,
      });
    }
  }, [panel, reset]);

  const mutation = useMutation({
    mutationFn: updatePanel,
    onSuccess: () => {
      toast.success("تم إضافة النسخة الثانية بنجاح");
      queryClient.invalidateQueries({ queryKey: ["panel", id] });
      queryClient.invalidateQueries({ queryKey: ["panels"] });
      navigate("/panels");
    },
    onError: (err) => {
      toast.error("حدث خطأ أثناء التحديث");
    },
  });

  const onSubmit = (data) => {
    try {
      const formData = new FormData();
      formData.append("project", data.project);
      formData.append("itemsCount", data.itemsCount);

      const itemsPayload = data.items.map((item) => ({
        title: item.title,
        count: item.count,
      }));
      formData.append("items", JSON.stringify(itemsPayload));

      // Append files dynamically
      data.items.forEach((item, itemIdx) => {
        item.files.forEach((fileGroup, fileIdx) => {
          if (fileGroup.scan?.[0])
            formData.append(`scan-${itemIdx}-${fileIdx}`, fileGroup.scan[0]);
          if (fileGroup.zip?.[0])
            formData.append(`zip-${itemIdx}-${fileIdx}`, fileGroup.zip[0]);
        });
      });

      mutation.mutate({ id, formData });
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  if (isLoading)
    return <div className="text-center py-10">جاري التحميل...</div>;
  if (isError) return <div className="text-red-500">خطأ: {error.message}</div>;
  if (!panel) return <div>اللوحة غير موجودة</div>;

  return (
    <>
      <section>
        <div className="mb-4">
          <PageTitle title="إضافة النسخة الثانية (v2)" />
        </div>

        <div className="bg-blue-50 p-4 rounded-lg mb-6 border border-blue-200">
          <h3 className="text-blue-800 font-bold mb-2">معلومات النسخة الأولى (v1):</h3>
          <p className="text-blue-700 text-sm">
            سيتم حفظ البيانات المدخلة في "النسخة الثانية" (v2) دون المساس بالنسخة الأولى.
          </p>
          <div className="mt-2 text-xs text-blue-600">
             عدد عناصر النسخة الأولى: {panel.v1?.length || 0}
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 border-b pb-2 mb-2">
            <Controller
              name="project"
              control={control}
              rules={{ required: "المشروع مطلوب" }}
              render={({ field }) => (
                <AppSelect
                  label="المشروع"
                  options={projectOptions}
                  value={projectOptions.find(
                    (option) => option.value === field.value
                  )}
                  onChange={(selected) => field.onChange(selected?.value)}
                />
              )}
            />
            <Input
              type="number"
              label="عدد العناصر"
              {...register("itemsCount", { min: 1 })}
            />
          </div>

          {/* Dynamic Items Section */}
          <div className="space-y-10 my-6">
            {itemFields.map((itemField, itemIndex) => (
              <ItemRow
                key={itemField.id}
                itemIndex={itemIndex}
                control={control}
                register={register}
                watch={watch}
                setValue={setValue}
              />
            ))}
          </div>

          <div>
            <Button type="submit" disabled={mutation.isPending || !isValid}>
              {mutation.isPending ? "جاري الحفظ..." : "حفظ النسخة الثانية"}
            </Button>
          </div>
        </form>
      </section>
    </>
  );
}

const ItemRow = ({ itemIndex, control, register, watch, setValue }) => {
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
          {...register(`items.${itemIndex}.title`)}
          placeholder="أدخل عنوان العنصر"
        />
        <Input
          label={`عدد اللوحات للعنصر ${itemIndex + 1}`}
          type="number"
          {...register(`items.${itemIndex}.count`, { min: 1 })}
        />
      </div>

      {/* Nested File Upload Pairs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {fileFields.map((fileField, fileIndex) => (
          <div
            key={fileField.id}
            className="p-3 bg-gray-50 rounded border border-gray-200"
          >
            <h4 className="font-semibold mb-2 text-sm text-gray-700">
              اللوحة {fileIndex + 1}
            </h4>
            <div className="space-y-2">
              <Controller
                name={`items.${itemIndex}.files.${fileIndex}.scan`}
                control={control}
                render={({ field: { onChange, value, ...rest } }) => (
                  <FileInput
                    label={`ملف Scan (v2)`}
                    id={`scan-v2-${itemIndex}-${fileIndex}`}
                    onChange={(e) => onChange(e.target.files)}
                    {...rest}
                  />
                )}
              />
              <Controller
                name={`items.${itemIndex}.files.${fileIndex}.zip`}
                control={control}
                render={({ field: { onChange, value, ...rest } }) => (
                  <FileInput
                    label={`ملف مضغوط (v2)`}
                    id={`zip-v2-${itemIndex}-${fileIndex}`}
                    onChange={(e) => onChange(e.target.files)}
                    {...rest}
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
