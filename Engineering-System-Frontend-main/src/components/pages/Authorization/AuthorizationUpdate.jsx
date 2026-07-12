import React, { useEffect, useMemo } from "react";
import { useForm, Controller } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { FaSave, FaTimes } from "react-icons/fa";

import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";
import Loading from "../../common/Loading/Loading";
import TagInput from "../../ui/TagInput/TagInput";

import { getAuthorization, updateAuthorization } from "../../../api/authorizationAPI";
import { translateError } from "../../../utils/errorTranslator";
import { getProjects } from "../../../api/projectApi";
import { getUnitsTree } from "../../../api/organizationUnitsAPI";
import { getUsers } from "../../../api/userAPI";
import { getProcurements } from "../../../api/procurementsAPI";
import { useAuth } from "../../../hooks/useAuth";

const STATUS_OPTIONS = [
  { value: "جارية", label: "جارية" },
  { value: "منتهية", label: "منتهية" },
  { value: "ملغاة", label: "ملغاة" },
];

// Material type is fixed to "حديد" – no dropdown
const MATERIAL_TYPE_OPTIONS = [{ value: "حديد", label: "حديد" }];

export default function AuthorizationUpdate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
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
    reset,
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

  // Fetch existing authorization
  const { data: existingRes, isLoading: authLoading, isError: authError } = useQuery({
    queryKey: ["authorization", id],
    queryFn: () => getAuthorization(id),
    enabled: !!id,
  });

  // Fetch projects
  const { data: projectsRes, isLoading: projectsLoading, isError: projectsError } = useQuery({
    queryKey: ["projects"],
    queryFn: () => getProjects({ page: 1, limit: 1000 }),
  });

  // Fetch organizational units (tree)
  const { data: orgUnitsRes, isLoading: unitsLoading, isError: unitsError } = useQuery({
    queryKey: ["organizationalUnits"],
    queryFn: () => getUnitsTree(),
  });

  // Fetch users (optional)
  const { data: usersRes, isError: usersError } = useQuery({
    queryKey: ["users"],
    queryFn: () => getUsers({ page: 1, limit: 1000 }),
  });

  // Fetch procurements (filtered to "حديد" only)
  const { data: procurementsRes, isLoading: procurementsLoading, isError: procurementsError } = useQuery({
    queryKey: ["procurements"],
    queryFn: () => getProcurements({ page: 1, limit: 1000 }),
  });

  // Flatten organizational units with parentId
  const flatUnits = useMemo(() => {
    const units = orgUnitsRes?.data || [];
    const result = [];
    const flatten = (items, parentId = null) => {
      items.forEach((item) => {
        result.push({
          value: item._id,
          label: item.name,
          parentId,
        });
        if (item.children?.length) {
          flatten(item.children, item._id);
        }
      });
    };
    if (Array.isArray(units)) flatten(units);
    return result;
  }, [orgUnitsRes]);

  // Set of unit IDs that have at least one child
  const parentIdsSet = useMemo(() => {
    return new Set(flatUnits.map((u) => u.parentId).filter(Boolean));
  }, [flatUnits]);

  // Main unit options: only units that have children
  const mainUnitOptions = useMemo(() => {
    return flatUnits
      .filter((unit) => parentIdsSet.has(unit.value))
      .map(({ value, label }) => ({ value, label }));
  }, [flatUnits, parentIdsSet]);

  // Selected main unit (watch for changes)
  const selectedMainUnit = watch("mainUnit");
  const selectedSubUnit = watch("subUnit");
  const selectedProject = watch("project");

  // Sub‑unit options: only direct children of the selected main unit
  const subUnitOptions = useMemo(() => {
    if (!selectedMainUnit?.value) return [];
    return flatUnits
      .filter((unit) => unit.parentId === selectedMainUnit.value)
      .map(({ value, label }) => ({ value, label }));
  }, [selectedMainUnit, flatUnits]);

  const fixedUnitSelection = useMemo(() => {
    if (canEditUnits || !user?.organizationalUnit || flatUnits.length === 0) {
      return { mainUnit: null, subUnit: null };
    }

    const userUnitId = typeof user.organizationalUnit === "object"
      ? user.organizationalUnit._id
      : user.organizationalUnit;
    const userUnit = flatUnits.find((unit) => unit.value === userUnitId);
    if (!userUnit) return { mainUnit: null, subUnit: null };

    if (userUnit.parentId) {
      const parent = flatUnits.find((unit) => unit.value === userUnit.parentId);
      return {
        mainUnit: parent ? { value: parent.value, label: parent.label } : null,
        subUnit: { value: userUnit.value, label: userUnit.label },
      };
    }

    const child = flatUnits.find((unit) => unit.parentId === userUnit.value);
    return {
      mainUnit: { value: userUnit.value, label: userUnit.label },
      subUnit: child ? { value: child.value, label: child.label } : null,
    };
  }, [canEditUnits, flatUnits, user?.organizationalUnit]);

  useEffect(() => {
    if (canEditUnits) return;
    if (fixedUnitSelection.mainUnit) {
      setValue("mainUnit", fixedUnitSelection.mainUnit, { shouldValidate: true });
    }
    if (fixedUnitSelection.subUnit) {
      setValue("subUnit", fixedUnitSelection.subUnit, { shouldValidate: true });
    }
  }, [canEditUnits, fixedUnitSelection, setValue]);

  // Reset sub‑unit if it becomes invalid when main unit changes
  useEffect(() => {
    const currentSub = watch("subUnit");
    if (currentSub?.value && selectedMainUnit?.value) {
      const isValid = subUnitOptions.some((opt) => opt.value === currentSub.value);
      if (!isValid) {
        setValue("subUnit", null);
      }
    }
  }, [selectedMainUnit, subUnitOptions, setValue, watch]);

  // Projects filtered by user's sub-unit
  const filteredProjects = useMemo(() => {
    const projects = projectsRes?.data || [];
    const subUnitId = selectedSubUnit?.value || fixedUnitSelection.subUnit?.value;
    if (canEditUnits || !subUnitId) return projects;
    return projects.filter((project) => {
      const units = project.organizationalUnit || [];
      return units.some((unit) => {
        const unitId = typeof unit === "object" ? unit._id : unit;
        return String(unitId) === String(subUnitId);
      });
    });
  }, [canEditUnits, fixedUnitSelection.subUnit?.value, projectsRes?.data, selectedSubUnit?.value]);

  // Filter procurements to iron + selected project + sub-unit
  const filteredProcurements = useMemo(() => {
    if (!procurementsRes?.data) return [];
    const projectId = selectedProject?.value;
    const subUnitId = selectedSubUnit?.value || fixedUnitSelection.subUnit?.value;
    return procurementsRes.data.filter((p) => {
      const isIron = p.procurementType === "حديد";
      if (!isIron) return false;
      if (!canEditUnits && subUnitId) {
        const unitMatch = (p.organizationalUnit || []).some((unit) => {
          const unitId = typeof unit === "object" ? unit._id : unit;
          return String(unitId) === String(subUnitId);
        });
        if (!unitMatch) return false;
      }
      if (projectId) {
        const procurementProjectId = typeof p.project === "object" ? p.project?._id : p.project;
        if (String(procurementProjectId) !== String(projectId)) return false;
      }
      return true;
    });
  }, [canEditUnits, fixedUnitSelection.subUnit?.value, procurementsRes, selectedProject?.value, selectedSubUnit?.value]);

  // Pre‑fill form when data is loaded
  useEffect(() => {
    const auth = existingRes?.data;
    if (!auth || flatUnits.length === 0) return;

    const findUnit = (unitId) => {
      const found = flatUnits.find((u) => u.value === unitId);
      return found ? { value: found.value, label: found.label } : null;
    };

    const findProject = (projId) => {
      const project = (projectsRes?.data || []).find((p) => p._id === projId);
      return project ? { value: project._id, label: project.name } : null;
    };

    const findStatus = (statusValue) => {
      return STATUS_OPTIONS.find((opt) => opt.value === statusValue) || STATUS_OPTIONS[0];
    };

    const findSupplyOrder = (supplyObj) => {
      if (!supplyObj || !procurementsRes?.data) return null;
      const procurementId = typeof supplyObj === 'object' ? supplyObj._id : supplyObj;
      const found = procurementsRes.data.find((p) => p._id === procurementId);
      if (found) {
        return { value: found._id, label: `${found.procurementType} - ${found.name}` };
      }
      return null;
    };

    reset({
      mainUnit: canEditUnits
        ? findUnit(auth.mainUnit?._id || auth.mainUnit)
        : fixedUnitSelection.mainUnit,
      subUnit: canEditUnits
        ? findUnit(auth.subUnit?._id || auth.subUnit)
        : fixedUnitSelection.subUnit,
      project: findProject(auth.project?._id || auth.project),
      supplyOrderNumber: findSupplyOrder(auth.supplyOrderNumber),
      authorizationNumber: auth.authorizationNumber || "",
      authorizedQuantity: auth.authorizedQuantity || "",
      factoryName: auth.factoryName || "",
      status: findStatus(auth.status),
      transportCompany: auth.transportCompany || "",
      responsibleOfficer: Array.isArray(auth.responsibleOfficer) ? auth.responsibleOfficer : [],
    });
  }, [canEditUnits, existingRes, fixedUnitSelection, flatUnits, projectsRes, procurementsRes, reset]);

  const mutation = useMutation({
    mutationFn: updateAuthorization,
    onSuccess: () => {
      toast.success("تم تحديث التفويض بنجاح");
      queryClient.invalidateQueries({ queryKey: ["authorization", id] });
      queryClient.invalidateQueries({ queryKey: ["authorizations"] });
      navigate("/authorizations");
    },
    onError: (err) => {
      const serverMsg = err?.response?.data?.message;
      const errorMap = {
        "duplicate key": "رقم التفويض موجود بالفعل",
        "E11000": "رقم التفويض مكرر",
        "validation failed": "بيانات غير صالحة، تأكد من الحقول المطلوبة",
        "Cast to ObjectId": "معرف غير صالح",
        "not found": "التفويض غير موجود",
      };
      const matched = Object.entries(errorMap).find(([k]) => serverMsg?.includes(k));
      toast.error(matched?.[1] || translateError(err) || "حدث خطأ أثناء تحديث التفويض، تأكد من البيانات المدخلة");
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
        materialType: "حديد", // fixed value
      };

      mutation.mutate({ id, data: payload });
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  if (authLoading || projectsLoading || unitsLoading || procurementsLoading) return <Loading />;

  if (authError || projectsError || unitsError || procurementsError) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
        <p className="text-red-700">حدث خطأ أثناء تحميل البيانات. يرجى المحاولة لاحقاً.</p>
      </div>
    );
  }

  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <PageTitle title="تعديل التفويض" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Row 1: Organizational Units */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* الوحدة الرئيسية */}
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

          {/* الوحدة الفرعية */}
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
          {/* رقم أمر التوريد – uses procurement _id as value */}
          <Controller
            name="supplyOrderNumber"
            control={control}
            render={({ field, fieldState }) => (
              <AppSelect
                label="رقم أمر التوريد (اختياري)"
                options={
                  filteredProcurements.map((p) => ({
                    value: p._id,
                    label: `${p.procurementType} - ${p.name}`,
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
            isrequired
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
            isrequired
          />
        </div>

        {/* Row 3: Factory, Transport, Status */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* اسم المصنع */}
          <Input
            label="اسم المصنع *"
            {...register("factoryName", {
              required: "اسم المصنع مطلوب",
            })}
            error={errors.factoryName?.message}
            isrequired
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
            type="submit"
            disabled={mutation.isPending}
            icon={<FaSave />}
          >
            {mutation.isPending ? "جاري الحفظ..." : "حفظ التعديلات"}
          </Button>
        </div>
      </form>
    </>
  );
}
