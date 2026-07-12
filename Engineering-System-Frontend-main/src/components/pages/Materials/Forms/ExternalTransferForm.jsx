import React, { useEffect, useState, useMemo } from "react";
import { useParams } from "react-router";
import { Controller, useForm } from "react-hook-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { translateError } from "../../../../utils/errorTranslator";

import PageTitle from "../../../ui/PageTitle/PageTitle";
import AppSelect from "../../../ui/AppSelect/AppSelect";
import Input from "../../../ui/Input/Input";
import Button from "../../../ui/Button/Button";
import Loading from "../../../common/Loading/Loading";
import { getUnitsTree } from "../../../../api/organizationUnitsAPI";
import { createMaterialTransaction } from "../../../../api/materialsAPI";
import { getProjects } from "../../../../api/projectApi";
import { getProcurements } from "../../../../api/procurementsAPI";
import { getOngoingAuthorizations } from "../../../../api/authorizationAPI";
import { IRON_DIAMETERS, CEMENT_TYPES, CEMENT_GRADES } from "../../../../constants/materialConstants";
import { useAuth } from "../../../../hooks/useAuth";
import { flattenOrgUnits, resolveUserOrgUnits } from "../../../../utils/resolveUserOrgUnits";

// Material tabs configuration
const MATERIAL_TABS = [
  { id: "حديد", label: "حديد" },
  { id: "اسمنت", label: "اسمنت" }
];

// Custom FileInput component with label inside (matches target component)
const CustomFileInput = React.forwardRef(({ label, error, required, onChange, ...props }, ref) => {
  const [fileName, setFileName] = useState("");

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setFileName(file?.name || "");
    if (onChange) onChange(e);
  };

  return (
    <div className="w-full">
      <div className="relative">
        <input
          type="file"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
          onChange={handleFileChange}
          ref={ref}
          {...props}
        />
        <div className={`w-full h-12 px-3 py-2 border rounded-lg bg-white flex items-center text-sm ${
          error ? 'border-red-500' : 'border-gray-300 hover:border-gray-400'
        }`}>
          <span className="text-gray-700 ml-2">{label}{required && <span className="text-red-500 mr-1">*</span>}:</span>
          <span className="text-gray-900 truncate flex-1">
            {fileName || "اختر ملف"}
          </span>
        </div>
      </div>
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
});
CustomFileInput.displayName = "CustomFileInput";

// Helper: get main unit options (first and second level only)
const getMainUnitOptions = (unitsTree) => {
  if (!unitsTree) return [];
  const options = [];
  const traverse = (nodes, depth) => {
    for (const node of nodes) {
      if (depth <= 2) {
        options.push({ value: node._id, label: node.name });
      }
      if (node.children && depth < 2) {
        traverse(node.children, depth + 1);
      }
    }
  };
  traverse(unitsTree, 1);
  return options;
};

// Helper: find direct children of a given unit in the tree
const findDirectChildren = (units, parentId) => {
  if (!units || !parentId) return [];
  for (const unit of units) {
    if (unit._id === parentId) {
      return unit.children || [];
    }
    if (unit.children) {
      const found = findDirectChildren(unit.children, parentId);
      if (found.length) return found;
    }
  }
  return [];
};

export default function ExternalTransferForm() {
  const { id } = useParams();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("حديد");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const userUnitId = typeof user?.organizationalUnit === "object"
    ? user?.organizationalUnit?._id
    : user?.organizationalUnit;
  const canEditSourceUnits = !userUnitId;

  // react-hook-form
  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      transactionType: 'تحويل خارجي',
      materialType: activeTab,
      sourceMainUnit: null,
      sourceSubUnit: null,
      sourceProject: null,
      destinationMainUnit: null,
      destinationSubUnit: null,
      destinationProject: null,
      transferQuantity: "",
      transferFile: null,
      procurementOrder: null,
      authorization: null,
      // Iron
      ironDiameter: null,
      // Cement
      cementType: null,
      cementGrade: null,
      isPacked: { value: "false", label: "سائب" },
    }
  });

  // Watched values
  const sourceMainUnit = watch("sourceMainUnit");
  const sourceProject = watch("sourceProject");
  const destinationMainUnit = watch("destinationMainUnit");
  const selectedAuthorization = watch("authorization");
  const selectedProcurement = watch("procurementOrder");

  // Raw IDs for dependencies
  const sourceMainUnitId = sourceMainUnit ? (typeof sourceMainUnit === 'object' ? sourceMainUnit.value : sourceMainUnit) : null;
  const sourceProjectId = sourceProject ? (typeof sourceProject === 'object' ? sourceProject.value : sourceProject) : null;
  const destinationMainUnitId = destinationMainUnit ? (typeof destinationMainUnit === 'object' ? destinationMainUnit.value : destinationMainUnit) : null;
  const authId = selectedAuthorization ? (typeof selectedAuthorization === 'object' ? selectedAuthorization.value : selectedAuthorization) : null;
  const procurementId = selectedProcurement ? (typeof selectedProcurement === 'object' ? selectedProcurement.value : selectedProcurement) : null;

  // Queries
  const { data: orgUnitsRes, isLoading: unitsLoading } = useQuery({
    queryKey: ["organizationalUnits"],
    queryFn: () => getUnitsTree(),
  });

  const { data: projectsRes, isLoading: projectsLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => getProjects({ page: 1, limit: 1000 }),
  });

  const { data: authorizationsRes, isLoading: authLoading } = useQuery({
    queryKey: ["authorizations", sourceProjectId, activeTab],
    queryFn: () => getOngoingAuthorizations({
      project: sourceProjectId,
      materialType: activeTab,
    }),
    enabled: !!sourceProjectId && activeTab === 'حديد',
  });

  const { data: procurementsRes, isLoading: procurementLoading } = useQuery({
    queryKey: ["procurements", sourceProjectId, activeTab],
    queryFn: () => getProcurements({
      project: sourceProjectId,
      materialType: activeTab,
      limit: 1000,
    }),
    enabled: !!sourceProjectId,
  });

  // Reset material-specific fields when tab changes
  useEffect(() => {
    setValue("materialType", activeTab);
    setValue("ironDiameter", null);
    setValue("authorization", null);
    setValue("cementType", null);
    setValue("cementGrade", null);
    setValue("isPacked", { value: "false", label: "سائب" });
    setValue("procurementOrder", null);
  }, [activeTab, setValue]);

  // Reset sub-units when main unit changes
  useEffect(() => {
    setValue("sourceSubUnit", null);
  }, [sourceMainUnit, setValue]);

  useEffect(() => {
    setValue("destinationSubUnit", null);
  }, [destinationMainUnit, setValue]);

  // Compute sub-unit options for source
  const flatUnits = useMemo(
    () => flattenOrgUnits(orgUnitsRes?.data || []),
    [orgUnitsRes]
  );

  const fixedSourceUnits = useMemo(() => {
    if (!userUnitId || !flatUnits.length) {
      return { mainUnit: null, subUnit: null };
    }
    return resolveUserOrgUnits(flatUnits, userUnitId);
  }, [flatUnits, userUnitId]);

  const subUnitsForSource = useMemo(() => {
    if (!sourceMainUnitId) return [];
    return flatUnits
      .filter((unit) => unit.parentId === sourceMainUnitId)
      .map((unit) => ({ value: unit.value, label: unit.label }));
  }, [flatUnits, sourceMainUnitId]);

  // Compute sub-unit options for destination
  const subUnitsForDestination = useMemo(() => {
    if (!destinationMainUnitId) return [];
    return flatUnits
      .filter((unit) => unit.parentId === destinationMainUnitId)
      .map((unit) => ({ value: unit.value, label: unit.label }));
  }, [flatUnits, destinationMainUnitId]);

  // Compute available quantity based on selected authorization or procurement
  const availableQuantity = useMemo(() => {
    if (activeTab === 'حديد' && authId && authorizationsRes?.data) {
      const auth = authorizationsRes.data.find(a => a._id === authId);
      return auth?.remainingQuantity || 0;
    }
    if (selectedProcurement && procurementsRes?.data) {
      const proc = procurementsRes.data.find(p => p._id === procurementId);
      return proc?.remainingQuantity ?? proc?.quantity ?? 0;
    }
    return 0;
  }, [activeTab, authId, authorizationsRes, selectedProcurement, procurementsRes, procurementId]);

  // Main unit options (top-level only)
  const mainUnitOptions = useMemo(
    () => flatUnits.filter((unit) => unit.type === "MAIN_UNIT").map(({ value, label }) => ({ value, label })),
    [flatUnits]
  );

  useEffect(() => {
    if (canEditSourceUnits) return;
    if (fixedSourceUnits.mainUnit) {
      setValue("sourceMainUnit", fixedSourceUnits.mainUnit, { shouldValidate: true });
    }
    if (fixedSourceUnits.subUnit) {
      setValue("sourceSubUnit", fixedSourceUnits.subUnit, { shouldValidate: true });
    }
  }, [canEditSourceUnits, fixedSourceUnits, setValue]);

  // Authorization options with remaining quantity
  const authorizationOptions = useMemo(() => {
    if (!authorizationsRes?.data) return [];
    return authorizationsRes.data.map(auth => ({
      value: auth._id,
      label: `${auth.authorizationNumber} (المتبقي: ${auth.remainingQuantity})`
    }));
  }, [authorizationsRes]);

  // Procurement options with quantity
  const procurementOptions = useMemo(() => {
    if (!procurementsRes?.data) return [];
    return procurementsRes.data.map(p => ({
      value: p._id,
      label: `${p.name || p.purchaseOrderNumber || p.procurementType} (المتبقي: ${(p.remainingQuantity ?? p.quantity ?? 0).toLocaleString()})`
    }));
  }, [procurementsRes]);

  // Mutation
  const createMutation = useMutation({
    mutationFn: createMaterialTransaction,
    onSuccess: () => {
      toast.success("تم إنشاء التحويل الخارجي بنجاح");
      setIsSubmitting(false);
      reset();
    },
    onError: (error) => {
      toast.error(translateError(error) || "حدث خطأ أثناء الإضافة");
      setIsSubmitting(false);
    }
  });

  const onSubmit = async (data) => {
    setIsSubmitting(true);

    // Validate quantity against available (only when auth or procurement is selected)
    const hasAuthOrProcurement = !!(data.authorization || data.procurementOrder);
    if (hasAuthOrProcurement && availableQuantity > 0 && parseFloat(data.transferQuantity) > availableQuantity) {
      toast.error(`كمية التحويل لا يمكن أن تزيد عن ${availableQuantity}`);
      setIsSubmitting(false);
      return;
    }

    try {
      const formData = new FormData();

      // File
      if (data.transferFile?.[0]) {
        formData.append("transferFile", data.transferFile[0]);
      }

      // Basic fields
      formData.append("transactionType", data.transactionType);
      formData.append("materialType", data.materialType);

      // Source
      formData.append("sourceMainUnit", getRawValue(data.sourceMainUnit));
      formData.append("sourceSubUnit", getRawValue(data.sourceSubUnit));
      formData.append("sourceProject", getRawValue(data.sourceProject));

      // Destination
      formData.append("destinationMainUnit", getRawValue(data.destinationMainUnit));
      formData.append("destinationSubUnit", getRawValue(data.destinationSubUnit));
      formData.append("destinationProject", getRawValue(data.destinationProject));

      // Quantity
      formData.append("transferQuantity", data.transferQuantity);

      // Authorization / Procurement
      if (data.authorization) {
        formData.append("authorization", getRawValue(data.authorization));
      }
      if (data.procurementOrder) {
        formData.append("procurementOrder", getRawValue(data.procurementOrder));
      }

      // Iron specific
      if (activeTab === 'حديد' && data.ironDiameter) {
        formData.append("diameter", getRawValue(data.ironDiameter));
      }

      // Cement specific
      if (activeTab === 'اسمنت') {
        if (data.cementType) formData.append("cementType", getRawValue(data.cementType));
        if (data.cementGrade) formData.append("cementGrade", getRawValue(data.cementGrade));
        if (data.isPacked) formData.append("isPacked", getRawValue(data.isPacked));
      }

      await createMutation.mutateAsync(formData);
    } catch (error) {
      toast.error("حدث خطأ أثناء الإرسال");
      setIsSubmitting(false);
    }
  };

  const getRawValue = (field) => {
    return field && typeof field === 'object' ? field.value : field;
  };

  // Render tabs
  const renderTabs = () => (
    <div className="flex border-b border-gray-200 mb-6">
      {MATERIAL_TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => setActiveTab(tab.id)}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === tab.id
              ? "border-blue-500 text-blue-600"
              : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );

  if (projectsLoading || unitsLoading) return <Loading />;

  return (
    <section className="p-4 md:p-6">
      {/* Header */}
      <div className="mb-6">
        <PageTitle title="تحويل خارجي" />
      </div>

      {/* Tabs */}
      {renderTabs()}

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Source Section */}
        <div className="space-y-4 border-b border-gray-200 pb-6 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Source Main Unit */}
            <Controller
              name="sourceMainUnit"
              control={control}
              rules={{ required: "الوحدة الرئيسية المصدر مطلوبة" }}
              render={({ field, fieldState }) => (
                <AppSelect
                  options={mainUnitOptions}
                  label="الوحدة الرئيسية (المصدر)"
                  value={field.value}
                  onChange={field.onChange}
                  isInvalid={!!fieldState.error}
                  error={fieldState.error?.message}
                  isRequired
                  isDisabled={!canEditSourceUnits}
                  placeholder="اختر الوحدة الرئيسية"
                />
              )}
            />

            {/* Source Sub Unit */}
            <Controller
              name="sourceSubUnit"
              control={control}
              rules={{ required: "الوحدة الفرعية المصدر مطلوبة" }}
              render={({ field, fieldState }) => (
                <AppSelect
                  options={subUnitsForSource}
                  label="الوحدة الفرعية (المصدر)"
                  value={field.value}
                  onChange={field.onChange}
                  isInvalid={!!fieldState.error}
                  error={fieldState.error?.message}
                  isRequired
                  isDisabled={!canEditSourceUnits || !sourceMainUnitId}
                  placeholder={!sourceMainUnitId ? "اختر الوحدة الرئيسية أولاً" : "اختر الوحدة الفرعية"}
                />
              )}
            />

            {/* Source Project */}
            <Controller
              name="sourceProject"
              control={control}
              rules={{ required: "المشروع المصدر مطلوب" }}
              render={({ field, fieldState }) => (
                <AppSelect
                  options={projectsRes?.data?.map(p => ({ value: p._id, label: p.name })) || []}
                  label="المشروع (المصدر)"
                  value={field.value}
                  onChange={field.onChange}
                  isInvalid={!!fieldState.error}
                  error={fieldState.error?.message}
                  isRequired
                  placeholder="اختر المشروع"
                />
              )}
            />
          </div>
        </div>

        {/* Destination Section */}
        <div className="space-y-4 border-b border-gray-200 pb-6 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Destination Main Unit */}
            <Controller
              name="destinationMainUnit"
              control={control}
              rules={{ required: "الوحدة الرئيسية الهدف مطلوبة" }}
              render={({ field, fieldState }) => (
                <AppSelect
                  options={mainUnitOptions}
                  label="الوحدة الرئيسية (الهدف)"
                  value={field.value}
                  onChange={field.onChange}
                  isInvalid={!!fieldState.error}
                  error={fieldState.error?.message}
                  isRequired
                  placeholder="اختر الوحدة الرئيسية"
                />
              )}
            />

            {/* Destination Sub Unit */}
            <Controller
              name="destinationSubUnit"
              control={control}
              rules={{ required: "الوحدة الفرعية الهدف مطلوبة" }}
              render={({ field, fieldState }) => (
                <AppSelect
                  options={subUnitsForDestination}
                  label="الوحدة الفرعية (الهدف)"
                  value={field.value}
                  onChange={field.onChange}
                  isInvalid={!!fieldState.error}
                  error={fieldState.error?.message}
                  isRequired
                  isDisabled={!destinationMainUnitId}
                  placeholder={!destinationMainUnitId ? "اختر الوحدة الرئيسية أولاً" : "اختر الوحدة الفرعية"}
                />
              )}
            />

            {/* Destination Project */}
            <Controller
              name="destinationProject"
              control={control}
              rules={{ required: "المشروع الهدف مطلوب" }}
              render={({ field, fieldState }) => (
                <AppSelect
                  options={projectsRes?.data?.map(p => ({ value: p._id, label: p.name })) || []}
                  label="المشروع (الهدف)"
                  value={field.value}
                  onChange={field.onChange}
                  isInvalid={!!fieldState.error}
                  error={fieldState.error?.message}
                  isRequired
                  placeholder="اختر المشروع"
                />
              )}
            />
          </div>
        </div>

        {/* Transfer Details Section */}
        <div className="space-y-4 border-b border-gray-200 pb-6 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Transfer Quantity */}
            <div>
              <Input
                type="number"
                step="0.01"
                label="اجمالي كمية التحويل"
                {...register("transferQuantity", {
                  required: "كمية التحويل مطلوبة",
                  min: { value: 0.01, message: "الكمية يجب أن تكون أكبر من 0" },
                  validate: value => {
                    const num = parseFloat(value);
                    if (isNaN(num)) return true;
                    return num <= availableQuantity || `الكمية لا يمكن أن تزيد عن ${availableQuantity}`;
                  }
                })}
                error={errors.transferQuantity}
                isRequired
              />
              {(selectedAuthorization || selectedProcurement) && (
                <p className="text-xs text-gray-500 mt-1">
                  الكمية المتوفرة: {availableQuantity}
                </p>
              )}
            </div>

            {/* Transfer File */}
            <div>
              <CustomFileInput
                label="جواب التحويل"
                required
                {...register("transferFile", { required: "جواب التحويل مطلوب" })}
                error={errors.transferFile?.message}
              />
            </div>
          </div>
        </div>

        {/* Source Quantity Section (Authorization / Procurement) */}
        <div className="space-y-4 border-b border-gray-200 pb-6 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Authorization (only for iron) */}
            {activeTab === 'حديد' && (
              <Controller
                name="authorization"
                control={control}
                rules={{ required: "التفويض مطلوب للحديد" }}
                render={({ field, fieldState }) => (
                  <AppSelect
                    options={authorizationOptions}
                    label="التفويض"
                    value={field.value}
                    onChange={field.onChange}
                    isInvalid={!!fieldState.error}
                    error={fieldState.error?.message}
                    isRequired
                    isDisabled={!sourceProjectId || authLoading}
                    placeholder={
                      !sourceProjectId
                        ? "اختر المشروع المصدر أولاً"
                        : authLoading
                        ? "جاري التحميل..."
                        : "اختر التفويض"
                    }
                  />
                )}
              />
            )}

            {/* Procurement Order (optional for all) */}
            <Controller
              name="procurementOrder"
              control={control}
              render={({ field }) => (
                <AppSelect
                  options={procurementOptions}
                  label="أمر التوريد (اختياري)"
                  value={field.value}
                  onChange={field.onChange}
                  isDisabled={!sourceProjectId || procurementLoading}
                  placeholder={
                    !sourceProjectId
                      ? "اختر المشروع المصدر أولاً"
                      : procurementLoading
                      ? "جاري التحميل..."
                      : "اختر أمر التوريد (اختياري)"
                  }
                />
              )}
            />
          </div>
        </div>

        {/* Material-Specific Fields */}
        {activeTab === 'حديد' && (
          <div className="space-y-4 border-b border-gray-200 pb-6 mb-4">
            <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
              <Controller
                name="ironDiameter"
                control={control}
                rules={{ required: "القطر مطلوب" }}
                render={({ field, fieldState }) => (
                  <AppSelect
                    options={IRON_DIAMETERS}
                    label="القطر"
                    value={field.value}
                    onChange={field.onChange}
                    isInvalid={!!fieldState.error}
                    error={fieldState.error?.message}
                    isRequired
                    placeholder="اختر القطر"
                  />
                )}
              />
            </div>
          </div>
        )}

        {activeTab === 'اسمنت' && (
          <div className="space-y-4 border-b border-gray-200 pb-6 mb-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Controller
                name="isPacked"
                control={control}
                render={({ field }) => (
                  <AppSelect
                    options={[
                      { value: "true", label: "معبا" },
                      { value: "false", label: "سائب" }
                    ]}
                    label="حالة الاسمنت"
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="اختر الحالة"
                  />
                )}
              />

              <Controller
                name="cementType"
                control={control}
                rules={{ required: "نوع الاسمنت مطلوب" }}
                render={({ field, fieldState }) => (
                  <AppSelect
                    options={CEMENT_TYPES}
                    label="نوع الاسمنت"
                    value={field.value}
                    onChange={field.onChange}
                    isInvalid={!!fieldState.error}
                    error={fieldState.error?.message}
                    isRequired
                    placeholder="اختر النوع"
                  />
                )}
              />

              <Controller
                name="cementGrade"
                control={control}
                rules={{ required: "رتبة الاسمنت مطلوبة" }}
                render={({ field, fieldState }) => (
                  <AppSelect
                    options={CEMENT_GRADES}
                    label="رتبة الاسمنت"
                    value={field.value}
                    onChange={field.onChange}
                    isInvalid={!!fieldState.error}
                    error={fieldState.error?.message}
                    isRequired
                    placeholder="اختر الرتبة"
                  />
                )}
              />
            </div>
          </div>
        )}

        {/* Submit Button */}
        <div className="flex justify-end mt-8">
          <Button
            type="submit"
            disabled={isSubmitting}
            className="min-w-[140px] h-10 text-base"
          >
            {isSubmitting ? "جاري الحفظ..." : "حفظ"}
          </Button>
        </div>
      </form>
    </section>
  );
}
