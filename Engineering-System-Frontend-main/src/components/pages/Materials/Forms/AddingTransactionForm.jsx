import React from "react";
import { useForm, Controller } from "react-hook-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createMaterialTransaction, getMaterials, getMaterialTypes } from "../../../../api/materialsAPI";
import { getProjects } from "../../../../api/projectApi";
import { getUsers } from "../../../../api/userAPI";
import { getProcurements } from "../../../../api/procurementsAPI";
import Button from "../../../ui/Button/Button";
import Input from "../../../ui/Input/Input";
import AppSelect from "../../../ui/AppSelect/AppSelect";
import FileInput from "../../../ui/FileInput/FileInput";
import PageTitle from "../../../ui/PageTitle/PageTitle";
import Loading from "../../../common/Loading/Loading";
import toast from "react-hot-toast";
import { translateError } from "../../../../utils/errorTranslator";
import { useNavigate } from "react-router";
import { FaSave, FaTimes } from "react-icons/fa";
import { MATERIAL_TYPES, IRON_DIAMETERS, CEMENT_TYPES, CEMENT_GRADES } from "../../../../constants/materialConstants";

export default function AddingTransactionForm() {
  const navigate = useNavigate();
  const { register, handleSubmit, control, watch, setValue, formState: { errors } } = useForm({
    defaultValues: {
      transactionType: 'اضافة معاملة خامات',
      quantity: 0,
      value: 0
    }
  });

  const materialTypeWatch = watch("materialType");
  const materialType = typeof materialTypeWatch === 'object' ? materialTypeWatch?.value : materialTypeWatch;

  const { data: projectsRes, isLoading: projectsLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => getProjects({ page: 1, limit: 1000 }),
  });

  const { data: materialTypesRes } = useQuery({
    queryKey: ["materialTypes"],
    queryFn: () => getMaterialTypes(),
  });

  const { data: usersRes } = useQuery({
    queryKey: ["usersForMaterials"],
    queryFn: () => getUsers({ page: 1, limit: 1000 }),
  });

  const { data: procurementsRes } = useQuery({
    queryKey: ["procurementsForMaterials"],
    queryFn: () => getProcurements({ page: 1, limit: 1000 }),
    enabled: materialType !== 'حديد' && materialType !== 'اسمنت' && !!materialType
  });

  // Filter users to show only officers (assuming role contains 'ضابط' or similar)
  // Requirement 19: اسم الضابط المستلم هختار قيمته من المستخدمين بعد فلترتهم للضباط بس
  const officerOptions = usersRes?.data
    ?.filter(u => u.role?.includes("ضابط") || u.fullNameArabic?.includes("ضابط"))
    ?.map(u => ({ value: u._id, label: u.fullNameArabic || u.name })) || [];

  const createMutation = useMutation({
    mutationFn: createMaterialTransaction,
    onSuccess: () => {
      toast.success("تم إضافة المعاملة بنجاح");
      navigate("/materials");
    },
    onError: (error) => {
      toast.error(translateError(error) || "حدث خطأ أثناء الإضافة");
    }
  });

  const onSubmit = (data) => {
    try {
      const formData = new FormData();
      Object.keys(data).forEach(key => {
        if (key === 'file' && data[key]?.[0]) {
          formData.append('file', data[key][0]);
        } else if (data[key] !== undefined && data[key] !== null) {
          if (typeof data[key] === 'object' && data[key]?.value !== undefined) {
            formData.append(key, data[key].value);
          } else {
            formData.append(key, data[key]);
          }
        }
      });
      createMutation.mutate(formData);
    } catch (error) {
      toast.error("حدث خطأ أثناء إضافة المعاملة");
    }
  };

  if (projectsLoading) return <Loading />;

  return (
    <div className="p-6">
      <PageTitle title="إضافة معاملة خامات" />
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-white p-6 rounded-lg shadow">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Controller
            name="project"
            control={control}
            rules={{ required: "المشروع مطلوب" }}
            render={({ field }) => (
              <AppSelect
                label="المشروع"
                options={projectsRes?.data?.map(p => ({ value: p._id, label: p.name })) || []}
                {...field}
                error={errors.project?.message}
              />
            )}
          />

          <Controller
            name="materialType"
            control={control}
            rules={{ required: "نوع الخام مطلوب" }}
            render={({ field }) => (
              <AppSelect
                label="نوع الخام"
                options={materialTypesRes?.data?.map(t => ({ value: t.name, label: t.name })) || MATERIAL_TYPES}
                {...field}
                error={errors.materialType?.message}
              />
            )}
          />

          {materialType === 'حديد' && (
            <Controller
              name="diameter"
              control={control}
              rules={{ required: "القطر مطلوب" }}
              render={({ field }) => (
                <AppSelect
                  label="القطر (مم)"
                  options={IRON_DIAMETERS}
                  {...field}
                  error={errors.diameter?.message}
                />
              )}
            />
          )}

          {materialType === 'اسمنت' && (
            <>
              <Controller
                name="cementType"
                control={control}
                rules={{ required: "نوع الاسمنت مطلوب" }}
                render={({ field }) => (
                  <AppSelect
                    label="نوع الاسمنت"
                    options={CEMENT_TYPES}
                    {...field}
                    error={errors.cementType?.message}
                  />
                )}
              />
              <Controller
                name="cementGrade"
                control={control}
                rules={{ required: "رتبة الاسمنت مطلوب" }}
                render={({ field }) => (
                  <AppSelect
                    label="رتبة الاسمنت"
                    options={CEMENT_GRADES}
                    {...field}
                    error={errors.cementGrade?.message}
                  />
                )}
              />
            </>
          )}

          {materialType && materialType !== 'حديد' && materialType !== 'اسمنت' && (
            <Controller
              name="supplyNumber"
              control={control}
              render={({ field }) => (
                <AppSelect
                  label="رقم التوريد"
                  options={procurementsRes?.data?.map(p => ({ value: p.procurementNumber, label: p.procurementNumber })) || []}
                  {...field}
                />
              )}
            />
          )}

          <Input
            label="الكمية"
            type="number"
            step="0.001"
            {...register("quantity", { required: "الكمية مطلوبة" })}
            error={errors.quantity?.message}
          />

          <Input
            label="القيمة"
            type="number"
            step="0.01"
            {...register("value", { required: "القيمة مطلوبة" })}
            error={errors.value?.message}
          />

          <Input
            label="رقم البوليصة"
            {...register("policyNumber")}
          />

          <Input
            label="تاريخ البوليصة"
            type="date"
            {...register("policyDate")}
          />

          <Controller
            name="receivingOfficer"
            control={control}
            render={({ field }) => (
              <AppSelect
                label="اسم الضابط المستلم"
                options={officerOptions}
                {...field}
              />
            )}
          />

          <FileInput
            label="ملف البوليصة (PDF)"
            {...register("file")}
            accept="application/pdf"
          />
        </div>

        <div className="flex justify-end gap-4 mt-8">
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate("/materials")}
            className="flex items-center gap-2"
          >
            <FaTimes /> إلغاء
          </Button>
          <Button
            type="submit"
            disabled={createMutation.isLoading}
            className="flex items-center gap-2"
          >
            <FaSave /> {createMutation.isLoading ? "جاري الحفظ..." : "حفظ المعاملة"}
          </Button>
        </div>
      </form>
    </div>
  );
}
