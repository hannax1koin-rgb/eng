import React, { useEffect } from "react";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import PageTitle from "../../ui/PageTitle/PageTitle";

import { createPanel } from "../../../api/panelsAPI";
import { getProjects } from "../../../api/projectApi";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";
import FileInput from "../../ui/FileInput/FileInput";

import useFormPersistence from "../../../hooks/useFormPersistence";

const PanelsForm = () => {
  const navigate = useNavigate();

  const { control, register, handleSubmit, watch, setValue, formState: { errors, isValid } } = useForm({
  defaultValues: {
    project: "",
    itemsCount: 1,
    items: [{ title: "", count: 1, files: [{ scan: null, zip: null }] }]
  }
});

  const { clearStorage } = useFormPersistence("panels_form", watch, setValue, "create");

  // Main Items Array
  const { fields: itemFields, append: appendItem, remove: removeItem } = useFieldArray({
    control,
    name: "items"
  });

  const globalItemsCount = watch("itemsCount");

  // Sync global items count with item rows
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

  const { data: projectsData, isLoading: isLoadingProjects } = useQuery({ 
    queryKey: ['projects'], 
    queryFn: getProjects 
  });
  
  const projectOptions = projectsData?.data?.map(p => ({ value: p._id, label: p.name })) || [];

  const mutation = useMutation({
    mutationFn: createPanel,
    onSuccess: () => {
      toast.success("تمت الاضافة بنجاح");
      clearStorage();
      navigate("/panels");
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || "حدث خطأ أثناء الإضافة");
    }
  });

  if (isLoadingProjects) {
    return <div className="text-center py-10">جاري تحميل المشاريع...</div>;
  }

  const onSubmit = (data) => {
    try {
      const formData = new FormData();
      formData.append("project", data.project);
      formData.append("itemsCount", data.itemsCount);
      
      // Declare itemsPayload FIRST
      const itemsPayload = data.items.map(item => ({
        title: item.title,
        count: item.count
      }));
      formData.append("items", JSON.stringify(itemsPayload));

      // Append files dynamically (unchanged)
      data.items.forEach((item, itemIdx) => {
        item.files.forEach((fileGroup, fileIdx) => {
          if (fileGroup.scan?.[0]) formData.append(`scan-${itemIdx}-${fileIdx}`, fileGroup.scan[0]);
          if (fileGroup.zip?.[0]) formData.append(`zip-${itemIdx}-${fileIdx}`, fileGroup.zip[0]);
        });
      });

      mutation.mutate(formData);
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  return (
    <>
      <section>
        <div className="mb-4">
          <PageTitle title="اضافة لوحات" />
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
              {mutation.isPending ? "جاري الحفظ..." : "اضافة"}
            </Button>
          </div>
        </form>
      </section>
    </>
  );
};

/**
 * Sub-component to handle the nested "Panels" for each "Item"
 * FIXED: Now properly renders each file input independently
 */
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
                    label={`ملف Scan`}
                    id={`scan-${itemIndex}-${fileIndex}`}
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
                    label={`ملف مضغوط`}
                    id={`zip-${itemIndex}-${fileIndex}`}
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

export default PanelsForm;
