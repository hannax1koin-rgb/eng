import React, { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { useParams, useNavigate } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getMaterialTransaction, updateMaterialTransaction, getMaterials } from "../../../api/materialsAPI";
import { getCompanies } from "../../../api/companyAPI";
import { getProjects } from "../../../api/projectApi";
import { getAllContracts, getContractsByCompanies, getProportionalAllocations } from "../../../api/contractAPI";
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

// Allowed transaction types per material (updated): حديد and اسمنت allow all transaction types; others allow all except 'تحويل خارجي'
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

export default function MaterialTransactionUpdate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    setValue,
    control,
    watch,
    formState: { errors },
  } = useForm();

  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [selectedFromCompany, setSelectedFromCompany] = useState(null);
  const [selectedToCompany, setSelectedToCompany] = useState(null);
  const [contractAllocations, setContractAllocations] = useState([]);
  const [filteredContracts, setFilteredContracts] = useState(null);

  const transactionType = watch("transactionType");
  const materialType = watch("materialType");

  // Fetch transaction data
  const { data: transaction, isLoading } = useQuery({
    queryKey: ["materialTransaction", id],
    queryFn: () => getMaterialTransaction(id),
    enabled: !!id,
  });

  // Fetch dropdown data
  const { data: companies } = useQuery({
    queryKey: ["companies-dropdown"],
    queryFn: () => getCompanies({ limit: 100 }),
  });

  const { data: projects } = useQuery({
    queryKey: ["projects-dropdown"],
    queryFn: () => getProjects({ limit: 100 }),
  });

  const { data: contracts } = useQuery({
    queryKey: ["contracts-dropdown"],
    queryFn: () => getAllContracts({ limit: 100 }),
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

  // Populate form when transaction data is loaded
  useEffect(() => {
    if (transaction?.data) {
      const data = transaction.data;

      // Basic info
      setValue("transactionType", data.transactionType);
      setValue("materialType", data.materialType);
      setValue("quantity", data.quantity);
      setValue("unit", data.unit);
      setValue("value", data.value);
      setValue("authorizedQuantity", data.authorizedQuantity);
      setValue("authorizedValue", data.authorizedValue);
      setValue("notes", data.notes);

      // Conditional fields
      if (data.diameter) setValue("diameter", data.diameter);
      if (data.grade) setValue("grade", data.grade);
      if (data.brickType) setValue("brickType", data.brickType);
      if (data.ceramicType) setValue("ceramicType", data.ceramicType);
      if (data.concreteGrade) setValue("concreteGrade", data.concreteGrade);
      if (data.woodType) setValue("woodType", data.woodType);
      if (data.sanitaryType) setValue("sanitaryType", data.sanitaryType);
      if (data.miscellaneousType) setValue("miscellaneousType", data.miscellaneousType);
      if (data.transferReason) setValue("transferReason", data.transferReason);

      // Contract allocations
      if (data.contractAllocations && data.contractAllocations.length > 0) {
        setContractAllocations(data.contractAllocations.map(alloc => ({
          contract: typeof alloc.contract === 'object' ? alloc.contract._id : alloc.contract,
          allocatedQuantity: alloc.allocatedQuantity,
          allocatedValue: alloc.allocatedValue
        })));
      }

      // Set relationships
      if (data.project) {
        setSelectedProject({
          value: data.project._id || data.project,
          label: data.project.name || data.projectName,
          data: data.project
        });
      }

      if (data.company) {
        setSelectedCompany({
          value: data.company._id || data.company,
          label: data.company.companyName || data.companyName,
          data: data.company
        });
      }

      if (data.fromCompany) {
        setSelectedFromCompany({
          value: data.fromCompany._id || data.fromCompany,
          label: data.fromCompany.companyName || data.fromCompany,
          data: data.fromCompany
        });
      }

      if (data.toCompany) {
        setSelectedToCompany({
          value: data.toCompany._id || data.toCompany,
          label: data.toCompany.companyName || data.toCompany,
          data: data.toCompany
        });
      }
    }
  }, [transaction, setValue]);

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

      if (selectedProject) {
        formData.append("project", selectedProject.value);
      }
      if (selectedCompany) {
        formData.append("company", selectedCompany.value);
      }
      if (selectedFromCompany) {
        formData.append("fromCompany", selectedFromCompany.value);
      }
      if (selectedToCompany) {
        formData.append("toCompany", selectedToCompany.value);
      }

      updateMutation.mutate(formData);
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
            />
          </div>
        );
      case 'اسمنت':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="الدرجة"
              {...register("grade", { required: "الدرجة مطلوبة" })}
              error={errors.grade?.message}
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
            />
          </div>
        );
      default:
        return null;
    }
  };

  const companyOptions = companies?.data?.map(company => ({
    value: company._id,
    label: company.companyName,
    data: company
  })) || [];

  const projectOptions = projects?.data?.map(project => ({
    value: project._id,
    label: project.name,
    data: project
  })) || [];

  const contractOptions = contracts?.data?.map(contract => ({
    value: contract._id,
    label: contract.contractName,
    data: contract
  })) || [];

  if (isLoading) return <Loading />;

  return (
    <div dir="rtl">
      <div className="mb-6">
        <PageTitle
          title={`تعديل معاملة مواد: ${transaction?.data?.materialType} - ${transaction?.data?.transactionType}`}
        />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* معلومات أساسية */}
        <Card className="p-6">
          <h3 className="text-lg font-bold mb-4 border-b pb-2">معلومات أساسية</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Controller
              name="transactionType"
              control={control}
              rules={{ required: "نوع المعاملة مطلوب" }}
              render={({ field }) => {
                const allowed = (watch('materialType') && allowedTransactionsByMaterial[watch('materialType')]) || transactionTypes.map(t => t.value);
                const options = transactionTypes.filter(t => allowed.includes(t.value));
                return (
                  <AppSelect
                    label="نوع المعاملة"
                    options={options}
                    value={options.find(opt => opt.value === field.value) || field.value}
                    onChange={(selected) => field.onChange(selected?.value || selected)}
                    error={errors.transactionType?.message}
                    placeholder="اختر نوع المعاملة"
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
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.materialType?.message}
                  placeholder="اختر نوع الخامة"
                />
              )}
            />

            <AppSelect
              label="اسم المشروع"
              options={projectOptions}
              value={selectedProject}
              onChange={setSelectedProject}
              placeholder="اختر المشروع"
            />
          </div>
        </Card>

        {/* المادة والمخزن */}
        <Card className="p-6">
          <h3 className="text-lg font-bold mb-4 border-b pb-2">المادة والمخزن</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Input
              label="الوحدة"
              {...register("unit", { required: "الوحدة مطلوبة" })}
              error={errors.unit}
            />

            {renderConditionalFields()}

            {/* Company selection for certain transaction types */}
            {['تسكين علي الشركات', 'تحويل داخلي', 'تحويل خارجي'].includes(transactionType) && (
              <AppSelect
                label="اسم الشركة"
                options={companyOptions}
                value={selectedCompany}
                onChange={setSelectedCompany}
                placeholder="اختر الشركة"
              />
            )}
          </div>
        </Card>

        {/* الكميات والأسعار */}
        <Card className="p-6">
          <h3 className="text-lg font-bold mb-4 border-b pb-2">الكميات والأسعار</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Input
              label="الكمية"
              type="number"
              {...register("quantity", {
                required: "الكمية مطلوبة",
                min: { value: 0, message: "الكمية يجب أن تكون أكبر من صفر" }
              })}
              error={errors.quantity}
            />

            <div className="relative">
              <Input
                label="القيمة"
                type="number"
                {...register("value", {
                  required: "القيمة مطلوبة",
                  min: { value: 0, message: "القيمة يجب أن تكون أكبر من صفر" }
                })}
                error={errors.value}
              />
              <span className="absolute left-3 top-9 text-gray-500">ج.م</span>
            </div>

            <Input
              label="الكمية المعتمدة"
              type="number"
              {...register("authorizedQuantity", {
                min: { value: 0, message: "الكمية المعتمدة يجب أن تكون أكبر من صفر" }
              })}
              error={errors.authorizedQuantity}
            />

            <div className="relative">
              <Input
                label="القيمة المعتمدة"
                type="number"
                {...register("authorizedValue", {
                  min: { value: 0, message: "القيمة المعتمدة يجب أن تكون أكبر من صفر" }
                })}
                error={errors.authorizedValue}
              />
              <span className="absolute left-3 top-9 text-gray-500">ج.م</span>
            </div>
          </div>
        </Card>

        {['تحويل داخلي', 'تحويل خارجي'].includes(transactionType) && (
          <Card className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <AppSelect
                label="من الشركة"
                options={companyOptions}
                value={selectedFromCompany}
                onChange={setSelectedFromCompany}
                placeholder="اختر الشركة المحول منها"
              />

              <AppSelect
                label="إلى الشركة"
                options={companyOptions}
                value={selectedToCompany}
                onChange={setSelectedToCompany}
                placeholder="اختر الشركة المحول إليها"
              />

              <Input
                label="سبب التحويل"
                {...register("transferReason", { required: "سبب التحويل مطلوب" })}
                error={errors.transferReason}
              />
            </div>
          </Card>
        )}

        {/* توزيع العقود */}
        {transactionType === 'تسكين علي العقود' && (
          <Card className="p-6">
            <h3 className="text-lg font-bold mb-4 border-b pb-2">توزيع العقود</h3>
            <div className="flex items-center justify-between mb-3">
              <div className="w-full md:w-1/2">
                <Controller
                  name="contractCompanies"
                  control={control}
                  render={({ field }) => (
                    <AppSelect
                      label="اختر شركات (يمكن اختيار أكثر من شركة)"
                      options={companyOptions}
                      value={field.value}
                      onChange={(val) => field.onChange(val)}
                      isMulti
                    />
                  )}
                />
              </div>
              <div className="flex gap-2">
                <button type="button" className="btn-secondary px-3 py-1" onClick={async () => {
                  const selectedCompanies = watch('contractCompanies') || [];
                  const sels = selectedCompanies.map(s => s.value).filter(Boolean);
                  if (sels.length === 0) {
                    // No companies chosen — load all contracts
                    toast('لم يتم اختيار شركة — سيتم عرض جميع العقود', { icon: 'ℹ️' });
                    const allResp = await getAllContracts({ page: 1, limit: 1000 });
                    const options = (allResp?.data || []).map(c => ({ value: c._id, label: `${c.contractNumber || '-'} - ${c.contractName || 'بدون اسم'}`, data: c }));
                    setFilteredContracts(options);
                    return;
                  }
                  const res = await getContractsByCompanies(Array.from(new Set(sels)));
                  if (res?.data) setFilteredContracts(res.data);
                }}>عرض عقود الشركة</button>
                <button type="button" className="btn-primary px-3 py-1" onClick={async () => {
                  const contractIds = (filteredContracts?.map(c => c.value) || contracts?.data?.map(c => c._id) || []).filter(Boolean);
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
              <div className="text-sm text-gray-500">عرض عقود الشركة المحددة ثم استخدم "تسوية تلقائية" للتقسيم التناسبي</div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="border border-gray-300 px-4 py-2">العقد</th>
                    <th className="border border-gray-300 px-4 py-2">الكمية المخصصة</th>
                    <th className="border border-gray-300 px-4 py-2">القيمة المخصصة</th>
                    <th className="border border-gray-300 px-4 py-2">الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {contractAllocations.map((allocation, index) => (
                    <tr key={index}>
                      <td className="border border-gray-300 px-4 py-2">
                        <select
                          className="w-full p-2 border rounded"
                          value={allocation.contract}
                          onChange={(e) => {
                            const newAllocations = [...contractAllocations];
                            newAllocations[index].contract = e.target.value;
                            setContractAllocations(newAllocations);
                          }}
                        >
                          <option value="">اختر العقد</option>
                          {(filteredContracts || contractOptions).map(option => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="border border-gray-300 px-4 py-2">
                        <input
                          type="number"
                          className="w-full p-2 border rounded"
                          value={allocation.allocatedQuantity}
                          onChange={(e) => {
                            const newAllocations = [...contractAllocations];
                            newAllocations[index].allocatedQuantity = parseFloat(e.target.value) || 0;
                            setContractAllocations(newAllocations);
                          }}
                        />
                      </td>
                      <td className="border border-gray-300 px-4 py-2">
                        <input
                          type="number"
                          className="w-full p-2 border rounded"
                          value={allocation.allocatedValue}
                          onChange={(e) => {
                            const newAllocations = [...contractAllocations];
                            newAllocations[index].allocatedValue = parseFloat(e.target.value) || 0;
                            setContractAllocations(newAllocations);
                          }}
                        />
                      </td>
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="text-sm text-gray-600 mb-2">⚠️ ملاحظة: القيمة والكمية المخصصة يجب ألا تتجاوز المتاح في كل عقد. يمكنك استخدام "عرض عقود الشركة" ثم "تسوية تلقائية" لتقسيم التناسب.</div>
            <Button
              type="button"
              variant="secondary"
              className="mt-4"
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
          </Card>
        )}

        {/* ملاحظات وحالة */}
        <Card className="p-6">
          <h3 className="text-lg font-bold mb-4 border-b pb-2">ملاحظات وحالة</h3>
          <div className="grid grid-cols-1 gap-4">
            <Input
              label="الملاحظات"
              {...register("notes")}
              error={errors.notes}
            />
          </div>
        </Card>

        {/* Buttons */}
        <div className="flex justify-end gap-4 mt-8">
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate("/materials")}
          >
            إلغاء
          </Button>
          <Button
            type="submit"
            disabled={updateMutation.isPending}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {updateMutation.isPending ? "جاري التحديث..." : "حفظ التعديلات"}
          </Button>
        </div>
      </form>
    </div>
  );
}