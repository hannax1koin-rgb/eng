import React, { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createMaterialTransaction, updateMaterialTransaction, getMaterialTransaction, getMaterials } from "../../../api/materialsAPI";
import { getCompanies } from "../../../api/companyAPI";
import { getProjects } from "../../../api/projectApi";
import { getAllContracts, getContractsByCompanies, getProportionalAllocations } from "../../../api/contractAPI";
import { getUsers } from "../../../api/userAPI";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";
import FileInput from "../../ui/FileInput/FileInput";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Loading from "../../common/Loading/Loading";
import toast from "react-hot-toast";
import { useNavigate, useParams } from "react-router";
import { FaSave, FaTimes } from "react-icons/fa";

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

// Allowed transaction types per material (from materials.xlsx + updated rules)
const allTransactionValues = transactionTypes.map(t => t.value);
const allExceptExternal = allTransactionValues.filter(v => v !== 'تحويل خارجي');
const allowedTransactionsByMaterial = {
  'حديد': allTransactionValues,
  'اسمنت': allTransactionValues,
  'طوب': allExceptExternal,
  'سيراميك': allExceptExternal,
  'خرسانة': allExceptExternal,
  'اخشاب': allExceptExternal,
  'صحي': allExceptExternal,
  'متنوع': allExceptExternal
};

import useFormPersistence from "../../../hooks/useFormPersistence";

export default function MaterialsForm({ mode = "create" }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [contractAllocations, setContractAllocations] = useState([]);
  const isReadOnly = mode === "read";

  const { register, handleSubmit, control, watch, setValue, formState: { errors } } = useForm();

  const { clearStorage } = useFormPersistence("material_form", watch, setValue, mode);

  const transactionType = watch("transactionType");
  const materialType = watch("materialType");
  const packaging = watch("packaging");

  // State for company allocations when required (cement packed)
  const [companyAllocations, setCompanyAllocations] = React.useState([]);

  // Filtered contracts based on selected companies (for autosplit)
  const [filteredContracts, setFilteredContracts] = useState(null);

  // Users for receivingOfficer select
  const { data: usersRes } = useQuery({
    queryKey: ["usersForMaterials"],
    queryFn: () => getUsers({ page: 1, limit: 200 }),
  });
  const userOptions = usersRes?.data?.map(u => ({ value: u._id, label: u.fullNameArabic || u.name })) || [];

  // Fetch data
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

  const { data: materials } = useQuery({
    queryKey: ["materials"],
    queryFn: getMaterials,
  });

  // Fetch existing transaction for edit and read
  const { data: existingTransaction } = useQuery({
    queryKey: ["materialTransaction", id],
    queryFn: () => getMaterialTransaction(id),
    enabled: (mode === "update" || mode === "read") && !!id,
  });

  // Populate form when data is loaded
  useEffect(() => {
    if (existingTransaction?.data && (mode === "read" || mode === "update")) {
      const data = existingTransaction.data;
      
      // Set basic fields
      if (data.transactionType) setValue("transactionType", data.transactionType);
      if (data.materialType) setValue("materialType", data.materialType);
      if (data.quantity !== undefined) setValue("quantity", data.quantity);
      if (data.unit) setValue("unit", data.unit);
      if (data.value !== undefined) setValue("value", data.value);
      if (data.authorizedQuantity !== undefined) setValue("authorizedQuantity", data.authorizedQuantity);
      if (data.authorizedValue !== undefined) setValue("authorizedValue", data.authorizedValue);
      if (data.notes) setValue("notes", data.notes);
      if (data.status) setValue("status", data.status);
      
      // Set conditional fields based on material type
      if (data.diameter !== undefined) setValue("diameter", data.diameter);
      if (data.cementType) setValue("cementType", data.cementType);
      if (data.cementGrade) setValue("cementGrade", data.cementGrade);
      if (data.packaging) setValue("packaging", data.packaging);
      if (data.brickType) setValue("brickType", data.brickType);
      if (data.ceramicType) setValue("ceramicType", data.ceramicType);
      if (data.concreteGrade) setValue("concreteGrade", data.concreteGrade);
      if (data.woodType) setValue("woodType", data.woodType);
      if (data.sanitaryType) setValue("sanitaryType", data.sanitaryType);
      if (data.miscellaneousType) setValue("miscellaneousType", data.miscellaneousType);
      if (data.transferReason) setValue("transferReason", data.transferReason);

      // Company allocations for packed cement
      if (data.companyAllocations && data.companyAllocations.length > 0) {
        setCompanyAllocations(data.companyAllocations.map(a => ({ company: typeof a.company === 'object' ? a.company._id : a.company, quantity: a.quantity, recipient: a.recipient })));
      }

      // Set transaction-specific fields
      if (data.authorizationNumber) setValue("authorizationNumber", data.authorizationNumber);
      if (data.policyNumber) setValue("policyNumber", data.policyNumber);
      if (data.policyDate) setValue("policyDate", data.policyDate);
      if (data.receivingOfficer) setValue("receivingOfficer", data.receivingOfficer);
      if (data.totalPolicyQuantity !== undefined) setValue("totalPolicyQuantity", data.totalPolicyQuantity);
      if (data.companyRecipient) setValue("companyRecipient", data.companyRecipient);
      if (data.internalTransferPermitNumber) setValue("internalTransferPermitNumber", data.internalTransferPermitNumber);
      if (data.transferDate) setValue("transferDate", data.transferDate);
      if (data.fromProjectOrUnit) setValue("fromProjectOrUnit", data.fromProjectOrUnit);
      if (data.toProjectName) setValue("toProjectName", data.toProjectName);
      if (data.transferType) setValue("transferType", data.transferType);
      if (data.transferResponse) setValue("transferResponse", data.transferResponse);
      
      // Set contract allocations separately
      if (data.contractAllocations && data.contractAllocations.length > 0) {
        setContractAllocations(data.contractAllocations.map(alloc => ({
          contract: typeof alloc.contract === 'object' ? alloc.contract._id : alloc.contract,
          allocatedQuantity: alloc.allocatedQuantity,
          allocatedValue: alloc.allocatedValue
        })));
      }
    }
  }, [existingTransaction, mode, setValue]);

    // Populate select fields after options are loaded
    useEffect(() => {
      if (existingTransaction?.data && projects?.data && companies?.data && (mode === "read" || mode === "update")) {
        const data = existingTransaction.data;
        
        // Set project
        if (data.project) {
          const projectId = typeof data.project === 'object' ? data.project._id : data.project;
          const projectOption = projects.data.find(p => p._id === projectId);
          if (projectOption) {
            setValue("project", projectOption._id);
          }
        }
        
        // Set company
        if (data.company) {
          const companyId = typeof data.company === 'object' ? data.company._id : data.company;
          const companyOption = companies.data.find(c => c._id === companyId);
          if (companyOption) {
            setValue("company", companyOption._id);
          }
        }
        
        // Set fromCompany
        if (data.fromCompany) {
          const fromCompanyId = typeof data.fromCompany === 'object' ? data.fromCompany._id : data.fromCompany;
          const fromCompanyOption = companies.data.find(c => c._id === fromCompanyId);
          if (fromCompanyOption) {
            setValue("fromCompany", fromCompanyOption._id);
          }
        }
        
        // Set toCompany
        if (data.toCompany) {
          const toCompanyId = typeof data.toCompany === 'object' ? data.toCompany._id : data.toCompany;
          const toCompanyOption = companies.data.find(c => c._id === toCompanyId);
          if (toCompanyOption) {
            setValue("toCompany", toCompanyOption._id);
          }
        }

        // Set filteredContracts if contractAllocations exist for update mode
        if (mode === "update" && data.contractAllocations && data.contractAllocations.length > 0 && !filteredContracts) {
          const existingContractIds = data.contractAllocations.map(alloc => typeof alloc.contract === 'object' ? alloc.contract._id : alloc.contract).filter(Boolean);
          if (existingContractIds.length > 0) {
            const relevantContracts = (contracts?.data || []).filter(c => existingContractIds.includes(c._id));
            setFilteredContracts(relevantContracts.map(c => ({ value: c._id, label: `${c.contractNumber || '-'} - ${c.contractName || 'بدون اسم'}`, data: c })));
          }
        }
      }
    }, [existingTransaction, projects, companies, mode, setValue, contracts, filteredContracts]);

  // Mutations
  const createMutation = useMutation({
    mutationFn: createMaterialTransaction,
    onSuccess: () => {
      toast.success("تم إنشاء المعاملة بنجاح");
      clearStorage();
      navigate("/materials");
    },
    onError: (error) => {
      // Handle validation errors
      if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
        error.response.data.errors.forEach(err => toast.error(err));
      } else {
        toast.error("فشل في إنشاء المعاملة");
      }
    }
  });

  const updateMutation = useMutation({
    mutationFn: (data) => updateMaterialTransaction(id, data),
    onSuccess: () => {
      toast.success("تم تحديث المعاملة بنجاح");
      navigate("/materials");
    },
    onError: (error) => {
      // Handle validation errors
      if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
        error.response.data.errors.forEach(err => toast.error(err));
      } else {
        toast.error("فشل في تحديث المعاملة");
      }
    }
  });

  const onSubmit = (data) => {
    try {
      const formData = new FormData();

      Object.keys(data).forEach(key => {
        if (key !== 'files' && data[key] !== undefined) {
          if (typeof data[key] === 'object') {
            formData.append(key, JSON.stringify(data[key]));
          } else {
            formData.append(key, data[key]);
          }
        }
      });

      if (materialType === 'اسمنت' && packaging === 'معبا') {
        const totalAllocated = companyAllocations.reduce((s, a) => s + (parseFloat(a.quantity) || 0), 0);
        if (totalAllocated !== parseFloat(data.quantity || 0)) {
          toast.error('مجموع الكميات الموزعة على الشركات يجب أن يساوي الكمية الكلية');
          return;
        }
        formData.append('companyAllocations', JSON.stringify(companyAllocations));
      }

      if (transactionType === 'تسكين علي العقود') {
        const sumQty = contractAllocations.reduce((s,a) => s + (parseFloat(a.allocatedQuantity) || 0), 0);
        const sumVal = contractAllocations.reduce((s,a) => s + (parseFloat(a.allocatedValue) || 0), 0);
        if (sumQty !== parseFloat(data.quantity || 0)) {
          toast.error('مجموع الكميات المخصصة للعقود يجب أن يساوي الكمية الكلية');
          return;
        }
        if (sumVal !== parseFloat(data.value || 0)) {
          toast.error('مجموع القيم المخصصة للعقود يجب أن يساوي القيمة الكلية');
          return;
        }

        for (const alloc of contractAllocations) {
          if (!alloc.contract) {
            toast.error('جميع التوزيعات يجب أن تكون مرتبطة بعقد');
            return;
          }
          const selected = (filteredContracts || contracts?.data)?.find(x => (x.value || x._id) === alloc.contract);
          const remainingVal = selected?.data?.remainingValue ?? selected?.remainingValue;
          const remainingQty = selected?.data?.materials?.find(m => m.materialType === materialType)?.remainingQuantity ?? selected?.data?.remainingQuantity ?? selected?.remainingQuantity;
          if (remainingVal !== undefined && (parseFloat(alloc.allocatedValue) || 0) > remainingVal) {
            toast.error('احدى التوزيعات تتجاوز قيمة العقد المتاحة');
            return;
          }
          if (remainingQty !== undefined && (parseFloat(alloc.allocatedQuantity) || 0) > remainingQty) {
            toast.error('احدى التوزيعات تتجاوز كمية المادة المتاحة بالعقد');
            return;
          }
        }

        formData.append('contractAllocations', JSON.stringify(contractAllocations));
      }

      if (data.files && data.files.length > 0) {
        Array.from(data.files).forEach(file => {
          formData.append('files', file);
        });
      }

      if (mode === "create") {
        createMutation.mutate(formData);
      } else {
        updateMutation.mutate(formData);
      }
    } catch (error) {
      toast.error("حدث خطأ أثناء حفظ المعاملة");
    }
  };

  const renderConditionalFields = () => {
    if (!materialType) return null;

    switch (materialType) {
      case 'حديد':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="القطر"
              type="number"
              {...register("diameter", { required: "القطر مطلوب" })}
              error={errors.diameter?.message}
              disabled={isReadOnly}
            />
          </div>
        );
      case 'اسمنت':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="نوع الاسمنت"
              {...register("cementType", { required: "نوع الاسمنت مطلوب" })}
              error={errors.cementType?.message}
              disabled={isReadOnly}
            />
            <Input
              label="رتبة الاسمنت"
              {...register("cementGrade", { required: "رتبة الاسمنت مطلوبة" })}
              error={errors.cementGrade?.message}
              disabled={isReadOnly}
            />
          </div>
        );
      case 'طوب':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Controller
              name="brickType"
              control={control}
              rules={{ required: "نوع الطوب مطلوب" }}
              render={({ field }) => (
                <AppSelect
                  label="نوع الطوب"
                  options={[
                    { value: 'أحمر', label: 'أحمر' },
                    { value: 'أسمنتي', label: 'أسمنتي' },
                    { value: 'رملي', label: 'رملي' }
                  ]}
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.brickType?.message}
                  isDisabled={isReadOnly}
                />
              )}
            />
          </div>
        );
      case 'سيراميك':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Controller
              name="ceramicType"
              control={control}
              rules={{ required: "نوع السيراميك مطلوب" }}
              render={({ field }) => (
                <AppSelect
                  label="نوع السيراميك"
                  options={[
                    { value: 'داخلي', label: 'داخلي' },
                    { value: 'خارجي', label: 'خارجي' }
                  ]}
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.ceramicType?.message}
                  isDisabled={isReadOnly}
                />
              )}
            />
          </div>
        );
      case 'خرسانة':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="درجة الخرسانة"
              {...register("concreteGrade", { required: "درجة الخرسانة مطلوبة" })}
              error={errors.concreteGrade?.message}
              disabled={isReadOnly}
            />
          </div>
        );
      case 'اخشاب':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="نوع الخشب"
              {...register("woodType", { required: "نوع الخشب مطلوب" })}
              error={errors.woodType?.message}
              disabled={isReadOnly}
            />
          </div>
        );
      case 'صحي':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="نوع الصحي"
              {...register("sanitaryType", { required: "نوع الصحي مطلوب" })}
              error={errors.sanitaryType?.message}
              disabled={isReadOnly}
            />
          </div>
        );
      case 'متنوع':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="نوع متنوع"
              {...register("miscellaneousType", { required: "النوع مطلوب" })}
              error={errors.miscellaneousType?.message}
              disabled={isReadOnly}
            />
          </div>
        );
      default:
        return null;
    }
  };

  if ((mode === "update" || mode === "read") && !existingTransaction) return <Loading />;

  return (
    <>
      <section>
        <div className="mb-4">
          <PageTitle title={mode === "create" ? "إضافة معاملة خامات جديدة" : mode === "read" ? "عرض معاملة الخامات" : "تعديل معاملة الخامات"} />
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 border-b pb-2 mb-2">
            <Controller
              name="transactionType"
              control={control}
              rules={{ required: "نوع المعاملة مطلوب" }}
              render={({ field, fieldState }) => {
                const allowed = materialType ? (allowedTransactionsByMaterial[materialType] || transactionTypes.map(t=>t.value)) : transactionTypes.map(t=>t.value);
                const options = transactionTypes.filter(t => allowed.includes(t.value));
                return (
                  <AppSelect
                    label="نوع المعاملة"
                    options={options}
                    value={options.find(opt => opt.value === field.value) || field.value}
                    onChange={(selected) => field.onChange(selected?.value || selected)}
                    error={fieldState.error?.message}
                    isDisabled={isReadOnly}
                    isRequired
                  />
                );
              }}
            />

            <Controller
              name="materialType"
              control={control}
              rules={{ required: "نوع الخامة مطلوب" }}
              render={({ field }) => (
                <AppSelect
                  label="نوع الخامة"
                  options={materialTypes}
                  value={materialTypes.find(opt => opt.value === field.value) || field.value}
                  onChange={(selected) => field.onChange(selected?.value || selected)}
                  error={errors.materialType?.message}
                  isDisabled={isReadOnly}
                />
              )}
            />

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
                  isDisabled={isReadOnly}
                />
              )}
            />

            {['تسكين علي الشركات', 'تحويل داخلي'].includes(transactionType) && (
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
                    isDisabled={isReadOnly}
                  />
                )}
              />
            )}

            {materialType === 'اسمنت' && (
              <Controller
                name="packaging"
                control={control}
                render={({ field }) => (
                  <AppSelect
                    label="نوع التعبئة"
                    options={[{ value: 'معبا', label: 'معبا' }, { value: 'مسحوق', label: 'مسحوق' }]}
                    value={field.value}
                    onChange={(selected) => field.onChange(selected?.value)}
                    isDisabled={isReadOnly}
                  />
                )}
              />
            )}

            <Input
              label="الكمية"
              type="number"
              {...register("quantity", { required: "الكمية مطلوبة", min: 0 })}
              error={errors.quantity?.message}
              disabled={isReadOnly}
            />
            <Input
              label="الوحدة"
              {...register("unit", { required: "الوحدة مطلوبة" })}
              error={errors.unit?.message}
              disabled={isReadOnly}
            />
            <Input
              label="القيمة"
              type="number"
              {...register("value", { required: "القيمة مطلوبة", min: 0 })}
              error={errors.value?.message}
              disabled={isReadOnly}
            />

            <Input
              label="الكمية المعتمدة"
              type="number"
              {...register("authorizedQuantity", { min: 0 })}
              error={errors.authorizedQuantity?.message}
              disabled={isReadOnly}
            />
            <Input
              label="القيمة المعتمدة"
              type="number"
              {...register("authorizedValue", { min: 0 })}
              error={errors.authorizedValue?.message}
              disabled={isReadOnly}
            />

            {/* Material specific fields rendered inline */}
            {materialType === 'حديد' && (
              <Input
                label="القطر"
                type="number"
                {...register("diameter", { required: "القطر مطلوب" })}
                error={errors.diameter?.message}
                disabled={isReadOnly}
              />
            )}
            {materialType === 'اسمنت' && (
              <>
                <Input
                  label="نوع الاسمنت"
                  {...register("cementType", { required: "نوع الاسمنت مطلوب" })}
                  error={errors.cementType?.message}
                  disabled={isReadOnly}
                />
                <Input
                  label="رتبة الاسمنت"
                  {...register("cementGrade", { required: "رتبة الاسمنت مطلوبة" })}
                  error={errors.cementGrade?.message}
                  disabled={isReadOnly}
                />
              </>
            )}
            {materialType === 'طوب' && (
              <Controller
                name="brickType"
                control={control}
                rules={{ required: "نوع الطوب مطلوب" }}
                render={({ field }) => (
                  <AppSelect
                    label="نوع الطوب"
                    options={[
                      { value: 'أحمر', label: 'أحمر' },
                      { value: 'أسمنتي', label: 'أسمنتي' },
                      { value: 'رملي', label: 'رملي' }
                    ]}
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.brickType?.message}
                    isDisabled={isReadOnly}
                  />
                )}
              />
            )}

            {materialType === 'سيراميك' && (
              <Controller
                name="ceramicType"
                control={control}
                rules={{ required: "نوع السيراميك مطلوب" }}
                render={({ field }) => (
                  <AppSelect
                    label="نوع السيراميك"
                    options={[{ value: 'داخلي', label: 'داخلي' }, { value: 'خارجي', label: 'خارجي' }]}
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.ceramicType?.message}
                    isDisabled={isReadOnly}
                  />
                )}
              />
            )}

            {materialType === 'خرسانة' && (
              <Input
                label="درجة الخرسانة"
                {...register("concreteGrade", { required: "درجة الخرسانة مطلوبة" })}
                error={errors.concreteGrade?.message}
                disabled={isReadOnly}
              />
            )}

            {materialType === 'اخشاب' && (
              <Input
                label="نوع الخشب"
                {...register("woodType", { required: "نوع الخشب مطلوب" })}
                error={errors.woodType?.message}
                disabled={isReadOnly}
              />
            )}

            {materialType === 'صحي' && (
              <Input
                label="نوع الصحي"
                {...register("sanitaryType", { required: "نوع الصحي مطلوب" })}
                error={errors.sanitaryType?.message}
                disabled={isReadOnly}
              />
            )}

            {materialType === 'متنوع' && (
              <Input
                label="نوع متنوع"
                {...register("miscellaneousType", { required: "النوع مطلوب" })}
                error={errors.miscellaneousType?.message}
                disabled={isReadOnly}
              />
            )}

            {/* Transaction-specific inline fields */}
            {transactionType === 'تسكين علي الشركات' && (
              <>
                <Input
                  label="رقم التفويض"
                  {...register("authorizationNumber")}
                  error={errors.authorizationNumber?.message}
                  disabled={isReadOnly}
                />
                <Input
                  label="رقم البوليصة"
                  {...register("policyNumber")}
                  error={errors.policyNumber?.message}
                  disabled={isReadOnly}
                />
                <Input
                  label="تاريخ البوليصة"
                  type="date"
                  {...register("policyDate")}
                  error={errors.policyDate?.message}
                  disabled={isReadOnly}
                />
                <Controller
                  name="receivingOfficer"
                  control={control}
                  render={({ field }) => (
                    <AppSelect
                      label="اسم الضابط المستلم"
                      options={userOptions}
                      value={userOptions.find(u => u.value === field.value) || null}
                      onChange={(selected) => field.onChange(selected?.value)}
                      isDisabled={isReadOnly}
                    />
                  )}
                />
                <Input
                  label="اجمالي كمية البوليصة"
                  type="number"
                  {...register("totalPolicyQuantity")}
                  error={errors.totalPolicyQuantity?.message}
                  disabled={isReadOnly}
                />
                <Input
                  label="اسم المستلم من الشركة"
                  {...register("companyRecipient")}
                  error={errors.companyRecipient?.message}
                  disabled={isReadOnly}
                />
              </>
            )}

            {transactionType === 'تحويل داخلي' && (
              <>
                <Input
                  label="رقم اذن التحويل الداخلي"
                  {...register("internalTransferPermitNumber")}
                  error={errors.internalTransferPermitNumber?.message}
                  disabled={isReadOnly}
                />
                <Input
                  label="تاريخ التحويل"
                  type="date"
                  {...register("transferDate")}
                  error={errors.transferDate?.message}
                  disabled={isReadOnly}
                />
              </>
            )}

            {transactionType === 'تحويل خارجي' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="اسم المشروع المحول إليه"
                    {...register("toProjectName", { required: "اسم المشروع المحول اليه مطلوب" })}
                    error={errors.toProjectName?.message}
                    disabled={isReadOnly}
                  />
                  <Input
                    label="اسم المشروع المحول منه / الوحدة"
                    {...register("fromProjectOrUnit")}
                    error={errors.fromProjectOrUnit?.message}
                    disabled={isReadOnly}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="نوع التحويل"
                    {...register("transferType")}
                    error={errors.transferType?.message}
                    disabled={isReadOnly}
                  />
                  <Input
                    label="جواب التحويل"
                    {...register("transferResponse")}
                    error={errors.transferResponse?.message}
                    disabled={isReadOnly}
                  />
                </div>
              </div>
            )}

            {transactionType === 'تحويل داخلي' && (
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
                      />
                    )}
                  />
                </div>
                <Input
                  label="سبب التحويل"
                  {...register("transferReason", { required: "سبب التحويل مطلوب" })}
                  error={errors.transferReason?.message}
                  disabled={isReadOnly}
                />
              </div>
            )}

            {/* Ensure the company allocations and contract allocations occupy full width */}
            <div className="col-span-full">
              {materialType === 'اسمنت' && packaging === 'معبا' && (
                <div className="space-y-3">
                  <h4 className="font-medium">توزيع البوليصة على شركات متعددة (معبا)</h4>
                  <div className="space-y-2">
                    {companyAllocations.map((alloc, idx) => (
                      <div key={idx} className="grid grid-cols-1 md:grid-cols-4 gap-2 items-end">
                        <div>
                          <AppSelect
                            label="اسم الشركة"
                            options={companies?.data?.map(c => ({ value: c._id, label: c.companyName })) || []}
                            value={companies?.data?.map(c => ({ value: c._id, label: c.companyName })).find(o => o.value === alloc.company) || null}
                            onChange={(sel) => {
                              const newA = [...companyAllocations];
                              newA[idx].company = sel?.value;
                              setCompanyAllocations(newA);
                            }}
                          />
                        </div>
                        <div>
                          <Input label="الكمية" type="number" value={alloc.quantity} onChange={(e) => {
                            const newA = [...companyAllocations];
                            newA[idx].quantity = parseFloat(e.target.value) || 0;
                            setCompanyAllocations(newA);
                          }} />
                        </div>
                        <div>
                          <Input label="اسم المستلم" value={alloc.recipient || ''} onChange={(e) => {
                            const newA = [...companyAllocations];
                            newA[idx].recipient = e.target.value;
                            setCompanyAllocations(newA);
                          }} />
                        </div>
                        <div>
                          <Button type="button" variant="danger" onClick={() => setCompanyAllocations(companyAllocations.filter((_,i)=>i!==idx))}>حذف</Button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <Button type="button" variant="secondary" onClick={() => setCompanyAllocations([...companyAllocations, { company: '', quantity: 0, recipient: '' }])}>إضافة شركة</Button>
                </div>
              )}

              {transactionType === 'تسكين علي العقود' && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">توزيع العقود</h3>
                  <div className="flex items-center justify-between mb-3">
                      <div className="w-full md:w-1/2">
                      <Controller
                        name="contractCompanies"
                        control={control}
                        render={({ field }) => (
                          <AppSelect
                            label="اختر شركات (يمكن اختيار أكثر من شركة)"
                            options={companies?.data?.map(c => ({ value: c._id, label: c.companyName })) || []}
                            value={field.value}
                            onChange={(val) => field.onChange(val)}
                            isMulti
                            isDisabled={isReadOnly}
                          />
                        )}
                      />
                    </div>
                    <div className="flex gap-2">
                      <button type="button" className="btn-secondary px-3 py-1" onClick={async () => {
                        const selectedCompanies = watch('contractCompanies') || [];
                        const selectedCompanyIds = Array.from(new Set(selectedCompanies.map(c => c.value).filter(Boolean)));
                        if (selectedCompanyIds.length === 0) {
                          // No companies selected — load all contracts instead
                          toast('لم يتم اختيار شركات — سيتم عرض جميع العقود', { icon: 'ℹ️' });
                          const allResp = await getAllContracts({ page: 1, limit: 1000 });
                          const options = (allResp?.data || []).map(c => ({ value: c._id, label: `${c.contractNumber || '-'} - ${c.contractName || 'بدون اسم'}`, data: c }));
                          setFilteredContracts(options);
                          return;
                        }
                        const res = await getContractsByCompanies(selectedCompanyIds);
                        if (res?.data) setFilteredContracts(res.data);
                      }}>عرض عقود الشركات المحددة</button>
                      <button type="button" className="btn-primary px-3 py-1" onClick={async () => {
                        const contractIds = (filteredContracts?.map(c => c.value) || contracts?.data?.filter(c => !c.status || ['approved', 'active'].includes(c.status))?.map(c => c._id) || []).filter(Boolean);
                        if (contractIds.length === 0) {
                          toast('لا توجد عقود متاحة للتقسيم', { icon: '⚠️' });
                          return;
                        }
                        const qty = parseFloat(watch('quantity') || 0);
                        const val = parseFloat(watch('value') || 0);
                        const resp = await getProportionalAllocations({ contractIds, quantity: qty, value: val });
                        if (resp?.data) {
                          setContractAllocations(resp.data.map(a => ({ contract: a.contract, allocatedQuantity: a.allocatedQuantity, allocatedValue: a.allocatedValue })));
                          toast.success('تم توزيع الكميات تلقائياً');
                        } else {
                          toast.error('فشل في توزيع العقود تلقائياً');
                        }
                      }}>تسوية تلقائية</button>
                    </div>
                    <div className="text-sm text-gray-500">يمكنك عرض عقود الشركات المحددة ثم استخدام "تسوية تلقائية" للتقسيم التناسبي</div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse border border-gray-300">
                      <thead>
                        <tr className="bg-gray-50">
                          <th className="border border-gray-300 px-4 py-2">العقد</th>
                          <th className="border border-gray-300 px-4 py-2">الكمية المخصصة</th>
                          <th className="border border-gray-300 px-4 py-2">القيمة المخصصة</th>
                          {mode !== "read" && <th className="border border-gray-300 px-4 py-2">الإجراءات</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {contractAllocations.map((allocation, index) => (
                          <tr key={index}>
                            <td className="border border-gray-300 px-4 py-2">
                              {mode === "read" ? (
                                (filteredContracts || contracts?.data)?.find(c => (c.value || c._id) === allocation.contract)?.data?.contractName ||
                                (filteredContracts || contracts?.data)?.find(c => (c.value || c._id) === allocation.contract)?.data?.contractNumber ||
                                (filteredContracts || contracts?.data)?.find(c => (c.value || c._id) === allocation.contract)?.contractName ||
                                (filteredContracts || contracts?.data)?.find(c => (c.value || c._id) === allocation.contract)?.contractNumber ||
                                'غير محدد'
                              ) : (
                                <select
                                  value={allocation.contract || ''}
                                  onChange={(e) => {
                                    const newAllocations = [...contractAllocations];
                                    newAllocations[index].contract = e.target.value;
                                    setContractAllocations(newAllocations);
                                  }}
                                  className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  disabled={isReadOnly}
                                  >
                                  <option value="">اختر العقد</option>
                                  {(filteredContracts || contracts?.data)
                                    ?.map(c => {
                                      const id = c.value || c._id;
                                      const data = c.data || c;
                                      // Check if contractName is available, otherwise use contractNumber or a placeholder
                                      const displayName = data.contractName && data.contractName !== '' ? data.contractName : (data.contractNumber || 'بدون اسم');
                                      return (
                                        <option key={id} value={id}>
                                          {displayName} ({data.contractNumber || '-'}) - {data.status || data?.status || ''}
                                        </option>
                                      );
                                    })}
                                </select>
                              )}
                            </td>
                            <td className="border border-gray-300 px-4 py-2">
                              {mode === "read" ? (
                                allocation.allocatedQuantity
                              ) : (
                                <input
                                  type="number"
                                  className="w-full p-2 border rounded"
                                  value={allocation.allocatedQuantity}
                                  onChange={(e) => {
                                    const val = parseFloat(e.target.value) || 0;
                                    const contractId = allocation.contract;
                                    const selected = (filteredContracts || contracts?.data)?.find(x => (x.value || x._id) === contractId);
                                    const remainingQty = selected?.data?.remainingQuantity ?? selected?.remainingQuantity;
                                    if (remainingQty !== undefined && val > remainingQty) {
                                      toast.error('الكمية المخصصة اكبر من الباقى المتاح في العقد');
                                      return;
                                    }
                                    const newAllocations = [...contractAllocations];
                                    newAllocations[index].allocatedQuantity = val;
                                    setContractAllocations(newAllocations);
                                  }}
                                />
                              )}
                            </td>
                            <td className="border border-gray-300 px-4 py-2">
                              {mode === "read" ? (
                                allocation.allocatedValue
                              ) : (
                                <input
                                  type="number"
                                  className="w-full p-2 border rounded"
                                  value={allocation.allocatedValue}
                                  onChange={(e) => {
                                    const val = parseFloat(e.target.value) || 0;
                                    const contractId = allocation.contract;
                                    const selected = (filteredContracts || contracts?.data)?.find(x => (x.value || x._id) === contractId);
                                    const remainingVal = selected?.data?.remainingValue ?? selected?.remainingValue;
                                    if (remainingVal !== undefined && val > remainingVal) {
                                      toast.error('القيمة المخصصة اكبر من الباقى المتاح في العقد');
                                      return;
                                    }
                                    const newAllocations = [...contractAllocations];
                                    newAllocations[index].allocatedValue = val;
                                    setContractAllocations(newAllocations);
                                  }}
                                />
                              )}
                            </td>
                            {mode !== "read" && (
                              <td className="border border-gray-300 px-4 py-2">
                                <button
                                  type="button"
                                  className="text-red-500 hover:text-red-700"
                                  onClick={() => {
                                    setContractAllocations(contractAllocations.filter((_, i) => i !== index));
                                  }}
                                >
                                  حذف
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="text-sm text-gray-600">⚠️ ملاحظة: القيمة والكمية المخصصة يجب ألا تتجاوز المتاح في كل عقد. يمكنك استخدام "عرض عقود الشركات المحددة" ثم "تسوية تلقائية" لتقسيم التناسب.</div>
                  {mode !== "read" && (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setContractAllocations([...contractAllocations, {
                          contract: '',
                          allocatedQuantity: 0,
                          allocatedValue: 0
                        }]);
                      }}
                    >
                      إضافة عقد
                    </Button>
                  )}
                </div>
              )}
            </div>

            <div className="col-span-full space-y-4 mt-4">
              <FileInput
                label="الملفات"
                multiple
                {...register("files")}
              />
              <Input
                label="الملاحظات"
                {...register("notes")}
              />
            </div>
          </div>

          {/* Submit - match companies create layout for create mode */}
          {mode !== "read" && (
            mode === "create" ? (
              <div>
                <Button type="submit">اضافة</Button>
              </div>
            ) : (
              <div className="flex justify-end gap-4">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => navigate("/materials")}
                  icon={<FaTimes />}
                >
                  إلغاء
                </Button>
                <Button
                  type="submit"
                  loading={createMutation.isPending || updateMutation.isPending}
                  icon={<FaSave />}
                >
                  {mode === "create" ? "إنشاء" : "تحديث"}
                </Button>
              </div>
            )
          )}
        </form>
      </section>
    </>
  );
}
