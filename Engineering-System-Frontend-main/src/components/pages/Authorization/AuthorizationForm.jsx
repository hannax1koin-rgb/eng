import React from "react";
import { useForm, Controller } from "react-hook-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { FaSave, FaTimes } from "react-icons/fa";

import { createAuthorization } from "../../../api/authorizationAPI";
import { translateError } from "../../../utils/errorTranslator";
import { getProjects } from "../../../api/projectApi";
import { getUnitsTree } from "../../../api/organizationUnitsAPI";
import { getUsers } from "../../../api/userAPI";
import { getProcurements } from "../../../api/procurementsAPI";
import { useAuth } from "../../../hooks/useAuth";
import { flattenOrgUnits, resolveUserOrgUnits } from "../../../utils/resolveUserOrgUnits";

import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Loading from "../../common/Loading/Loading";
import TagInput from "../../ui/TagInput/TagInput";

const STATUS_OPTIONS = [
  { value: "جارية", label: "جارية" },
  { value: "منتهية", label: "منتهية" },
  { value: "ملغاة", label: "ملغاة" },
];

// Material type is fixed to "حديد", so we no longer render the dropdown.
// The constant is kept for reference only.
const MATERIAL_TYPE_OPTIONS = [{ value: "حديد", label: "حديد" }];

export default function AuthorizationForm() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const userUnitId = typeof user?.organizationalUnit === "object"
    ? user.organizationalUnit?._id
    : user?.organizationalUnit;
  const canEditUnits = !userUnitId || user?.role === "SUPER_ADMIN";
  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      mainUnit: null,
      subUnit: null,
      project: null,
      supplyOrderNumber: null,
      authorizationNumber: "",
      authorizedQuantity: "",
      factoryName: "",
      status: STATUS_OPTIONS[0],
      transportCompany: "",
      responsibleOfficer: [],
      // materialType is not in form state – will be set manually in onSubmit
    },
  });

  // Fetch projects
  const { data: projectsRes, isLoading: projectsLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => getProjects({ page: 1, limit: 1000 }),
  });

  // Fetch organizational units (tree structure)
  const { data: orgUnitsRes, isLoading: unitsLoading } = useQuery({
    queryKey: ["organizationalUnits"],
    queryFn: () => getUnitsTree(),
  });

  // Fetch users (optional – could be used for TagInput suggestions)
  const { data: usersRes } = useQuery({
    queryKey: ["users"],
    queryFn: () => getUsers({ page: 1, limit: 1000 }),
  });

  // Fetch procurements (filtered to "حديد" only)
  const { data: procurementsRes, isLoading: procurementsLoading } = useQuery({
    queryKey: ["procurements"],
    queryFn: () => getProcurements({ page: 1, limit: 1000 }),
  });

  const flatUnits = React.useMemo(() => {
    const units = orgUnitsRes?.data || [];
    return flattenOrgUnits(Array.isArray(units) ? units : []);
  }, [orgUnitsRes]);

  // Set of unit IDs that have at least one child
  const parentIdsSet = React.useMemo(() => {
    return new Set(flatUnits.map((u) => u.parentId).filter(Boolean));
  }, [flatUnits]);

  // Main unit options: only units that have children
  const mainUnitOptions = React.useMemo(() => {
    return flatUnits
      .filter((unit) => parentIdsSet.has(unit.value))
      .map(({ value, label }) => ({ value, label }));
  }, [flatUnits, parentIdsSet]);

  // Selected main unit (watch for changes)
  const selectedMainUnit = watch("mainUnit");

  // Sub‑unit options: only direct children of the selected main unit
  const subUnitOptions = React.useMemo(() => {
    if (!selectedMainUnit?.value) return [];
    return flatUnits
      .filter((unit) => unit.parentId === selectedMainUnit.value)
      .map(({ value, label }) => ({ value, label }));
  }, [selectedMainUnit, flatUnits]);

  const fixedUnitSelection = React.useMemo(() => {
    if (canEditUnits || !userUnitId || flatUnits.length === 0) {
      return { mainUnit: null, subUnit: null };
    }
    const resolved = resolveUserOrgUnits(flatUnits, userUnitId);
    return {
      mainUnit: resolved.mainUnit,
      subUnit: resolved.subUnit,
    };
  }, [canEditUnits, flatUnits, userUnitId]);

  const selectedSubUnit = watch("subUnit");
  const selectedProject = watch("project");

  const filteredProjects = React.useMemo(() => {
    const projects = projectsRes?.data || [];
    const subUnitId = selectedSubUnit?.value || fixedUnitSelection.subUnit?.value;
    if (!subUnitId) return projects;

    const filtered = projects.filter((project) => {
      const units = project.organizationalUnit || [];
      return units.some((unit) => {
        const unitId = typeof unit === "object" ? unit._id : unit;
        return String(unitId) === String(subUnitId);
      });
    });

    return filtered.length > 0 ? filtered : projects;
  }, [fixedUnitSelection.subUnit?.value, projectsRes?.data, selectedSubUnit?.value]);

  React.useEffect(() => {
    if (canEditUnits) return;
    if (fixedUnitSelection.mainUnit) {
      setValue("mainUnit", fixedUnitSelection.mainUnit, { shouldValidate: true });
    }
    if (fixedUnitSelection.subUnit) {
      setValue("subUnit", fixedUnitSelection.subUnit, { shouldValidate: true });
    }
  }, [canEditUnits, fixedUnitSelection, setValue]);

  // Reset sub‑unit if it becomes invalid when main unit changes
  React.useEffect(() => {
    const currentSub = watch("subUnit");
    if (currentSub?.value && selectedMainUnit?.value) {
      const isValid = subUnitOptions.some((opt) => opt.value === currentSub.value);
      if (!isValid) {
        setValue("subUnit", null);
      }
    }
  }, [selectedMainUnit, subUnitOptions, setValue, watch]);

  // Filter procurements to iron + selected project + selected sub-unit
  const filteredProcurements = React.useMemo(() => {
    if (!procurementsRes?.data) return [];
    const projectId = selectedProject?.value;
    const subUnitId = selectedSubUnit?.value || fixedUnitSelection.subUnit?.value;
    return procurementsRes.data.filter((p) => {
      const isIron = p.procurementType === "حديد";
      if (!isIron) return false;
      if (!projectId) return false;
      const procurementProjectId = typeof p.project === "object" ? p.project?._id : p.project;
      if (String(procurementProjectId) !== String(projectId)) return false;
      if (subUnitId) {
        const units = p.organizationalUnit || [];
        const matchesSubUnit = units.some((unit) => {
          const unitId = typeof unit === "object" ? unit._id : unit;
          return String(unitId) === String(subUnitId);
        });
        if (!matchesSubUnit) return false;
      }
      return true;
    });
  }, [fixedUnitSelection.subUnit?.value, procurementsRes, selectedProject?.value, selectedSubUnit?.value]);

  const mutation = useMutation({
    mutationFn: createAuthorization,
    onSuccess: () => {
      toast.success("تم إضافة التفويض بنجاح");
      navigate("/authorizations");
    },
    onError: (err) => {
      const serverMsg = err?.response?.data?.message;
      const errorMap = {
        "duplicate key": "رقم التفويض موجود بالفعل",
        "E11000": "رقم التفويض مكرر",
        "validation failed": "بيانات غير صالحة، تأكد من الحقول المطلوبة",
        "Cast to ObjectId": "معرف غير صالح",
      };
      const matched = Object.entries(errorMap).find(([k]) => serverMsg?.includes(k));
      toast.error(matched?.[1] || translateError(err) || "حدث خطأ أثناء إضافة التفويض، تأكد من البيانات المدخلة");
    },
  });

  const onSubmit = (data) => {
    try {
      const payload = {
        mainUnit:
          typeof data.mainUnit === "object" ? data.mainUnit.value : data.mainUnit,
        subUnit:
          typeof data.subUnit === "object" ? data.subUnit.value : data.subUnit,
        project:
          typeof data.project === "object" ? data.project.value : data.project,
        supplyOrderNumber:
          typeof data.supplyOrderNumber === "object"
            ? data.supplyOrderNumber?.value || null
            : data.supplyOrderNumber || null,
        authorizationNumber: data.authorizationNumber,
        authorizedQuantity: parseFloat(data.authorizedQuantity),
        factoryName: data.factoryName,
        status:
          typeof data.status === "object" ? data.status.value : data.status || "جارية",
        transportCompany: data.transportCompany || null,
        responsibleOfficer: Array.isArray(data.responsibleOfficer)
          ? data.responsibleOfficer
          : [],
        materialType: "حديد",
      };

      mutation.mutate(payload);
    } catch (error) {
      toast.error("حدث خطأ أثناء حفظ التفويض");
    }
  };

  if (projectsLoading || unitsLoading || procurementsLoading) return <Loading />;

  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <PageTitle title="إضافة تفويض جديد" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Row 1: Organizational Units */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* الوحدة الرئيسية – only units that have children */}
          <Controller
            name="mainUnit"
            control={control}
            rules={{ required: "الوحدة الرئيسية مطلوبة" }}
            render={({ field, fieldState }) => (
              <AppSelect
                label="الوحدة الرئيسية *"
                options={mainUnitOptions}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
                isInvalid={!!fieldState.error}
                error={fieldState.error?.message}
                isDisabled={!canEditUnits}
              />
            )}
          />

          {/* الوحدة الفرعية – children of selected main unit */}
          <Controller
            name="subUnit"
            control={control}
            rules={{ required: "الوحدة الفرعية مطلوبة" }}
            render={({ field, fieldState }) => (
              <AppSelect
                label="الوحدة الفرعية *"
                options={subUnitOptions}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
                isInvalid={!!fieldState.error}
                error={fieldState.error?.message}
                isDisabled={!canEditUnits || !selectedMainUnit}
              />
            )}
          />

          {/* المشروع */}
          <Controller
            name="project"
            control={control}
            rules={{ required: "المشروع مطلوب" }}
            render={({ field, fieldState }) => (
              <AppSelect
                label="المشروع *"
                options={
                  filteredProjects.map((p) => ({
                    value: p._id,
                    label: p.name,
                  })) || []
                }
                value={field.value}
                onChange={(val) => {
                  field.onChange(val);
                  setValue("supplyOrderNumber", null);
                }}
                onBlur={field.onBlur}
                ref={field.ref}
                isInvalid={!!fieldState.error}
                error={fieldState.error?.message}
              />
            )}
          />
        </div>

        {/* Row 2: Authorization Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* رقم أمر التوريد (حديد only) – now uses procurement _id as value */}
          <Controller
            name="supplyOrderNumber"
            control={control}
            render={({ field, fieldState }) => (
              <AppSelect
                label="رقم أمر التوريد (اختياري)"
                options={
                  filteredProcurements.map((p) => ({
                    value: p._id, // send the ID, not the name
                    label: `${p.procurementType} - ${p.name || p.procurementType}`,
                  })) || []
                }
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
                isClearable
                isInvalid={!!fieldState.error}
                error={fieldState.error?.message}
                isDisabled={!selectedProject}
                placeholder={selectedProject ? "اختر أمر التوريد" : "اختر المشروع أولاً"}
              />
            )}
          />

          {/* رقم التفويض */}
          <Input
            label="رقم التفويض *"
            {...register("authorizationNumber", {
              required: "رقم التفويض مطلوب",
            })}
            error={errors.authorizationNumber?.message}
            
          />

          {/* كمية التفويض */}
          <Input
            label="كمية التفويض *"
            type="number"
            step="0.01"
            min="0"
            {...register("authorizedQuantity", {
              required: "كمية التفويض مطلوبة",
              min: {
                value: 0,
                message: "الكمية لا يمكن أن تكون سالبة",
              },
            })}
            error={errors.authorizedQuantity?.message}
            
          />
        </div>

        {/* Row 3: Factory and Transport */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* اسم المصنع */}
          <Input
            label="اسم المصنع *"
            {...register("factoryName", {
              required: "اسم المصنع مطلوب",
            })}
            error={errors.factoryName?.message}
            
          />

          {/* شركة النقل */}
          <Input
            label="شركة النقل (اختياري)"
            {...register("transportCompany")}
            error={errors.transportCompany?.message}
            placeholder="اختياري"
          />

          {/* موقف التفويض */}
          <Controller
            name="status"
            control={control}
            rules={{ required: "الموقف مطلوب" }}
            render={({ field, fieldState }) => (
              <AppSelect
                label="موقف التفويض *"
                options={STATUS_OPTIONS}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
                isInvalid={!!fieldState.error}
                error={fieldState.error?.message}
              />
            )}
          />
        </div>

        {/* Row 4: Officer Names */}
        <div className="grid grid-cols-1 gap-4">
          <Controller
            name="responsibleOfficer"
            control={control}
            render={({ field, fieldState }) => (
              <TagInput
                label="اسم الضابط (اختياري)"
                value={field.value}
                onChange={field.onChange}
                isInvalid={!!fieldState.error}
                error={fieldState.error?.message}
                placeholder="اكتب اسم الضابط واضغط Enter"
              />
            )}
          />
        </div>

        {/* Submit Buttons */}
        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate("/authorizations")}
            icon={<FaTimes />}
          >
            إلغاء
          </Button>
          <Button
            type="submit"
            disabled={mutation.isPending}
            icon={<FaSave />}
          >
            {mutation.isPending ? "جاري الحفظ..." : "حفظ التفويض"}
          </Button>
        </div>
      </form>
    </>
  );
}
