import React, { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { useParams, useNavigate } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FaTimes } from "react-icons/fa";
import { getMaterialTransaction, updateMaterialTransaction } from "../../../api/materialsAPI";
import { getCompanies } from "../../../api/companyAPI";
import { getProjects } from "../../../api/projectApi";
import { getAllContracts } from "../../../api/contractAPI";
import Input from "../../ui/Input/Input";
import Button from "../../ui/Button/Button";
import AppSelect from "../../ui/AppSelect/AppSelect";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Loading from "../../common/Loading/Loading";
import toast from "react-hot-toast";
import Card from "../../ui/Card/Card";

const transactionTypes = [
  { value: 'تسكين علي الشركات', label: 'تسكين علي الشركات' },
  { value: 'تحويل داخلي', label: 'تحويل داخلي' },
  { value: 'تحويل خارجي', label: 'تحويل خارجي' },
  { value: 'تسكين علي العقود', label: 'تسكين علي العقود' }
];

const materialTypes = [
  { value: 'حديد', label: 'حديد' },
  { value: 'اسمنت', label: 'اسمنت' },
  { value: 'طوب', label: 'طوب' },
  { value: 'سيراميك', label: 'سيراميك' },
  { value: 'خرسانة', label: 'خرسانة' },
  { value: 'اخشاب', label: 'اخشاب' },
  { value: 'صحي', label: 'صحي' },
  { value: 'متنوع', label: 'متنوع' }
];

export default function MaterialUpdate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm();

  // Fetch material transaction data
  const { data: materialTransaction, isLoading } = useQuery({
    queryKey: ["materialTransaction", id],
    queryFn: () => getMaterialTransaction(id),
    enabled: !!id,
  });

  // Fetch dropdown data
  const { data: companies } = useQuery({
    queryKey: ["companies"],
    queryFn: () => getCompanies({ page: 1, limit: 100 }),
  });

  const { data: projects } = useQuery({
    queryKey: ["projects"],
    queryFn: () => getProjects({ page: 1, limit: 100 }),
  });

  const { data: contracts } = useQuery({
    queryKey: ["contracts"],
    queryFn: () => getAllContracts({ page: 1, limit: 100 }),
  });

  const updateMutation = useMutation({
    mutationFn: (data) => updateMaterialTransaction(id, data),
    onSuccess: () => {
      toast.success("تم تحديث المعاملة بنجاح!");
      queryClient.invalidateQueries({ queryKey: ["materialTransactions"] });
      queryClient.invalidateQueries({ queryKey: ["materialTransaction", id] });
      navigate("/materials");
    },
    onError: (error) => {
      toast.error("حدث خطأ أثناء تحديث المعاملة");
    },
  });

  // Populate form when material transaction data is loaded
  useEffect(() => {
    if (materialTransaction?.data) {
      const data = materialTransaction.data;

      // Basic transaction info
      setValue("transactionType", transactionTypes.find(t => t.value === data.transactionType));
      setValue("materialType", materialTypes.find(m => m.value === data.materialType));
      setValue("quantity", data.quantity);
      setValue("unit", data.unit);
      setValue("value", data.value);
      setValue("authorizedQuantity", data.authorizedQuantity);
      setValue("authorizedValue", data.authorizedValue);
      setValue("notes", data.notes);
      setValue("status", data.status);

      // Conditional fields based on material type
      if (data.diameter !== undefined) setValue("diameter", data.diameter);
      if (data.grade) setValue("grade", data.grade);
      if (data.brickType) setValue("brickType", data.brickType);
      if (data.ceramicType) setValue("ceramicType", data.ceramicType);
      if (data.concreteGrade) setValue("concreteGrade", data.concreteGrade);
      if (data.woodType) setValue("woodType", data.woodType);
      if (data.sanitaryType) setValue("sanitaryType", data.sanitaryType);
      if (data.miscellaneousType) setValue("miscellaneousType", data.miscellaneousType);
      if (data.transferReason) setValue("transferReason", data.transferReason);
    }
  }, [materialTransaction, setValue]);

  // Populate select fields after options are loaded
  useEffect(() => {
    if (materialTransaction?.data && projects?.data && companies?.data) {
      const data = materialTransaction.data;

      // Set project
      if (data.project) {
        const projectId = typeof data.project === 'object' ? data.project._id : data.project;
        const projectOption = projects.data.find(p => p._id === projectId);
        if (projectOption) {
          setValue("project", { value: projectOption._id, label: projectOption.name });
        }
      }

      // Set company
      if (data.company) {
        const companyId = typeof data.company === 'object' ? data.company._id : data.company;
        const companyOption = companies.data.find(c => c._id === companyId);
        if (companyOption) {
          setValue("company", { value: companyOption._id, label: companyOption.companyName });
        }
      }

      // Set fromCompany
      if (data.fromCompany) {
        const fromCompanyId = typeof data.fromCompany === 'object' ? data.fromCompany._id : data.fromCompany;
        const fromCompanyOption = companies.data.find(c => c._id === fromCompanyId);
        if (fromCompanyOption) {
          setValue("fromCompany", { value: fromCompanyOption._id, label: fromCompanyOption.companyName });
        }
      }

      // Set toCompany
      if (data.toCompany) {
        const toCompanyId = typeof data.toCompany === 'object' ? data.toCompany._id : data.toCompany;
        const toCompanyOption = companies.data.find(c => c._id === toCompanyId);
        if (toCompanyOption) {
          setValue("toCompany", { value: toCompanyOption._id, label: toCompanyOption.companyName });
        }
      }
    }
  }, [materialTransaction, projects, companies, setValue]);

  const onSubmit = (data) => {
    try {
      const formData = new FormData();

      // Add basic fields
      Object.keys(data).forEach(key => {
        if (key !== 'files' && data[key] !== undefined) {
          if (typeof data[key] === 'object') {
            formData.append(key, JSON.stringify(data[key]));
          } else {
            formData.append(key, data[key]);
          }
        }
      });

      // Add files
      if (data.files && data.files.length > 0) {
        Array.from(data.files).forEach(file => {
          formData.append('files', file);
        });
      }

      updateMutation.mutate(formData);
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  if (isLoading) return <Loading />;

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">
          تعديل معاملة الخامات
        </h1>
        <Button
          variant="secondary"
          onClick={() => navigate("/materials")}
          icon={<FaTimes />}
        >
          إلغاء
        </Button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {!materialTransaction?.data && (
          <div className="text-center py-8">
            <p>جاري تحميل بيانات المعاملة...</p>
          </div>
        )}

        {materialTransaction?.data && (
          <>
        {/* Transaction Type */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Controller
            name="transactionType"
            control={control}
            rules={{ required: "نوع المعاملة مطلوب" }}
            render={({ field }) => (
              <AppSelect
                label="نوع المعاملة"
                options={transactionTypes}
                value={field.value}
                onChange={field.onChange}
                error={errors.transactionType?.message}
                isDisabled={true} // Disable editing transaction type
              />
            )}
          />

          <Controller
            name="materialType"
            control={control}
            rules={{ required: "نوع الخامة مطلوب" }}
            render={({ field }) => (
              <AppSelect
                label="نوع الخامة"
                options={materialTypes}
                value={field.value}
                onChange={field.onChange}
                error={errors.materialType?.message}
                isDisabled={true} // Disable editing material type
              />
            )}
          />
        </div>

        {/* Project */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Controller
            name="project"
            control={control}
            rules={{ required: "المشروع مطلوب" }}
            render={({ field }) => (
              <AppSelect
                label="المشروع"
                options={projects?.data?.map(p => ({ value: p._id, label: p.name })) || []}
                value={field.value}
                onChange={field.onChange}
                error={errors.project?.message}
                isDisabled={true} // Disable editing project
              />
            )}
          />

          {/* Company - conditional */}
          {['تسكين علي الشركات', 'تحويل داخلي', 'تحويل خارجي'].includes(materialTransaction?.data?.transactionType) && (
            <Controller
              name="company"
              control={control}
              rules={{ required: "الشركة مطلوبة" }}
              render={({ field }) => (
                <AppSelect
                  label="الشركة"
                  options={companies?.data?.map(c => ({ value: c._id, label: c.companyName })) || []}
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.company?.message}
                  isDisabled={true} // Disable editing company
                />
              )}
            />
          )}
        </div>

        {/* Material Details */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="الكمية"
            type="number"
            {...register("quantity", { required: "الكمية مطلوبة", min: 0 })}
            error={errors.quantity?.message}
          />
          <Input
            label="الوحدة"
            {...register("unit", { required: "الوحدة مطلوبة" })}
            error={errors.unit?.message}
          />
          <Input
            label="القيمة"
            type="number"
            {...register("value", { required: "القيمة مطلوبة", min: 0 })}
            error={errors.value?.message}
          />
        </div>

        {/* Authorizations */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="الكمية المعتمدة"
            type="number"
            {...register("authorizedQuantity", { min: 0 })}
            error={errors.authorizedQuantity?.message}
          />
          <Input
            label="القيمة المعتمدة"
            type="number"
            {...register("authorizedValue", { min: 0 })}
            error={errors.authorizedValue?.message}
          />
        </div>

        {['تحويل داخلي', 'تحويل خارجي'].includes(materialTransaction?.data?.transactionType) && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Controller
                name="fromCompany"
                control={control}
                rules={{ required: "الشركة المحول منها مطلوبة" }}
                render={({ field }) => (
                  <AppSelect
                    label="من الشركة"
                    options={companies?.data?.map(c => ({ value: c._id, label: c.companyName })) || []}
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.fromCompany?.message}
                    isDisabled={true}
                  />
                )}
              />
              <Controller
                name="toCompany"
                control={control}
                rules={{ required: "الشركة المحول إليها مطلوبة" }}
                render={({ field }) => (
                  <AppSelect
                    label="إلى الشركة"
                    options={companies?.data?.map(c => ({ value: c._id, label: c.companyName })) || []}
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.toCompany?.message}
                    isDisabled={true}
                  />
                )}
              />
            </div>
            <Input
              label="سبب التحويل"
              {...register("transferReason", { required: "سبب التحويل مطلوب" })}
              error={errors.transferReason?.message}
            />
          </div>
        )}

        {/* Files and Notes */}
        <div className="space-y-4">
          <Input
            label="الملاحظات"
            {...register("notes")}
          />
        </div>

            {/* Submit */}
            <div className="flex justify-end gap-4">
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate("/materials")}
              >
                إلغاء
              </Button>
              <Button
                type="submit"
                loading={updateMutation.isPending}
              >
                {updateMutation.isPending ? "جاري التحديث..." : "تحديث"}
              </Button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
