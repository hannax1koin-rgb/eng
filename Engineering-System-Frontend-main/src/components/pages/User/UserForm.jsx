import React, { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import Select from "react-select";
import { FaBuilding, FaLock, FaSave, FaUserShield } from "react-icons/fa";
import { fetchPermissionGroups } from "../../../api/permissionGroupsAPI";
import {
  BATTALION_JOBS,
  BRIGADE_JOBS,
  OFFICE_JOBS,
  USER_OFFICE_OPTIONS,
  USER_ROLE_MAP,
  USER_ROLE_OPTIONS,
} from "../../../constants/enumMappings";
import Button from "../../ui/Button/Button";
import FormField from "../../ui/FormField/FormField";
import Input from "../../ui/Input/Input";
import OrganizationalTreeModal from "../../common/OrganizationalTreeModal/OrganizationalTreeModal";

const ADMINISTRATION_UNIT_TYPES = ["MAIN_UNIT"];
const BATTALION_UNIT_TYPES = ["MAIN_UNIT", "SUB_UNIT", "DEPARTMENT"];
const BRIGADE_UNIT_TYPES = ["MAIN_UNIT", "SUB_UNIT"];

const emptyValues = {
  fullNameArabic: "",
  phone: "",
  username: "",
  password: "",
  role: "",
  organizationalUnit: null,
  office: "",
  permissionGroups: [],
};

const selectClass =
  "block w-full rounded-lg border border-gray-300 bg-white px-3 py-3 text-sm text-heading focus:border-primary-500 focus:outline-none focus:ring-0 disabled:bg-gray-100";

const mapPermissionGroups = (groups = []) =>
  groups.map((group) => ({
    label: group?.name || String(group?._id || group),
    value: group?._id || group,
  }));

const getUnitId = (unit) => unit?._id || unit || null;

export default function UserForm({
  mode = "create",
  initialUser = null,
  onSubmit,
  submitting = false,
  submitLabel,
}) {
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const isEditMode = mode === "edit";

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm({ defaultValues: emptyValues });

  const { data: permissionGroupsData, isLoading: permissionGroupsLoading } = useQuery({
    queryKey: ["permissionGroups-all"],
    queryFn: () => fetchPermissionGroups({ limit: 1000 }),
    staleTime: 5 * 60 * 1000,
  });

  const permissionGroupsOptions = useMemo(
    () => mapPermissionGroups(permissionGroupsData?.data || []),
    [permissionGroupsData?.data]
  );

  const selectedRole = watch("role");
  const selectedUnit = watch("organizationalUnit");

  const isBattalionJob = BATTALION_JOBS.has(selectedRole);
  const isBrigadeJob = BRIGADE_JOBS.has(selectedRole);
  const isOfficeJob = OFFICE_JOBS.has(selectedRole);
  const isDirector = selectedRole === "DIRECTOR";
  const isDeputyDirector = selectedRole === "DEPUTY_DIRECTOR";
  const needsUnitSelection = isBattalionJob || isBrigadeJob || isDirector || isDeputyDirector;
  const needsOfficeSelection = isOfficeJob;
  const canAssignPermissionGroups = selectedRole !== "SUPER_ADMIN";

  const isAdminRole = isDirector || isDeputyDirector;

  const unitPickerConfig = isBattalionJob
    ? {
        label: "الوحدة التابعة",
        placeholder: "اختر كتيبة",
        allowedTypes: BATTALION_UNIT_TYPES,
      }
    : isAdminRole
    ? {
        label: "الإدارة",
        placeholder: "اختر الإدارة",
        allowedTypes: ADMINISTRATION_UNIT_TYPES,
      }
    : {
        label: "اللواء التابع له",
        placeholder: "اختر لواء",
        allowedTypes: BRIGADE_UNIT_TYPES,
      };

  useEffect(() => {
    register("organizationalUnit", {
      validate: (value) => {
        if (!needsUnitSelection) return true;
        return getUnitId(value) ? true : (isAdminRole ? "الإدارة مطلوبة" : "الوحدة التابعة مطلوبة");
      },
    });
  }, [needsUnitSelection, isAdminRole, register]);

  useEffect(() => {
    if (!initialUser) {
      reset(emptyValues);
      return;
    }

    reset({
      fullNameArabic: initialUser.fullNameArabic || initialUser.fullNameEnglish || "",
      phone: Array.isArray(initialUser.phones) ? initialUser.phones[0] || "" : initialUser.phones || "",
      username: initialUser.username || "",
      password: "",
      role: initialUser.role || "",
      organizationalUnit: initialUser.organizationalUnit || null,
      office: initialUser.office || "",
      permissionGroups: mapPermissionGroups(initialUser.permissionGroups || []),
    });
  }, [initialUser, reset]);

  useEffect(() => {
    if (!needsUnitSelection) {
      setValue("organizationalUnit", null, { shouldValidate: true });
    }
    if (!needsOfficeSelection) {
      setValue("office", "", { shouldValidate: true });
    }
    if (!canAssignPermissionGroups) {
      setValue("permissionGroups", []);
    }
  }, [canAssignPermissionGroups, needsOfficeSelection, needsUnitSelection, setValue]);

  const handleSelectUnit = (units) => {
    const unit = Array.isArray(units) ? units[0] : units;
    if (!unit) return;
    setValue("organizationalUnit", unit, { shouldValidate: true, shouldDirty: true });
    setIsUnitModalOpen(false);
  };

  const handleFormSubmit = (data) => {
    const fullNameArabic = data.fullNameArabic.trim();
    const password = data.password?.trim();
    const phone = data.phone?.trim();

    const payload = {
      fullNameArabic,
      fullNameEnglish: fullNameArabic,
      specialization: "MILITARY",
      username: data.username.trim(),
      role: data.role,
      phones: phone ? [phone] : [],
      permissionGroups: canAssignPermissionGroups
        ? (data.permissionGroups || []).map((group) => group.value)
        : [],
    };

    if (!isEditMode || password) {
      payload.password = password;
    }

    if (needsUnitSelection) {
      payload.organizationalUnit = getUnitId(data.organizationalUnit);
    } else {
      payload.organizationalUnit = null;
    }

    if (needsOfficeSelection) {
      payload.office = data.office;
    } else {
      payload.office = null;
    }

    onSubmit(payload);
  };

  return (
    <>
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5" autoComplete="off">
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <div className="mb-4 flex items-center gap-2 text-slate-800">
            <FaUserShield className="text-primary-500" />
            <h3 className="text-base font-bold">بيانات المستخدم</h3>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField label="اسم المستخدم" required error={errors.fullNameArabic?.message}>
              <Input
                {...register("fullNameArabic", { required: "اسم المستخدم مطلوب" })}
                type="text"
                error={errors.fullNameArabic}
              />
            </FormField>

            <FormField label="رقم الهاتف" error={errors.phone?.message}>
              <Input {...register("phone")} type="tel" error={errors.phone} />
            </FormField>

            <FormField label="اسم المستخدم في تسجيل الدخول" required error={errors.username?.message}>
              <Input
                {...register("username", { required: "اسم المستخدم في تسجيل الدخول مطلوب" })}
                type="text"
                error={errors.username}
                autoComplete="off"
              />
            </FormField>

            <FormField
              label="كلمة المرور"
              required={!isEditMode}
              error={errors.password?.message}
              hint={isEditMode ? "اتركها فارغة إذا كنت لا تريد تغيير كلمة المرور" : null}
            >
              <Input
                {...register("password", {
                  required: isEditMode ? false : "كلمة المرور مطلوبة",
                  minLength: {
                    value: 6,
                    message: "كلمة المرور يجب ألا تقل عن 6 أحرف",
                  },
                })}
                type="password"
                error={errors.password}
                autoComplete="new-password"
              />
            </FormField>
          </div>
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <div className="mb-4 flex items-center gap-2 text-slate-800">
            <FaBuilding className="text-primary-500" />
            <h3 className="text-base font-bold">الوظيفة والنطاق</h3>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField label="الوظيفة الأساسية" required error={errors.role?.message}>
              <select
                className={selectClass}
                {...register("role", { required: "الوظيفة الأساسية مطلوبة" })}
              >
                <option value="">اختر الوظيفة الأساسية</option>
                {USER_ROLE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FormField>

            {needsUnitSelection && (
              <FormField label={unitPickerConfig.label} required error={errors.organizationalUnit?.message}>
                <button
                  type="button"
                  onClick={() => setIsUnitModalOpen(true)}
                  className="block w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-3 text-right text-sm text-heading transition hover:bg-gray-100"
                >
                  {selectedUnit?.name || unitPickerConfig.placeholder}
                </button>
              </FormField>
            )}

            {needsOfficeSelection && (
              <FormField label="المكتب" required error={errors.office?.message}>
                <select
                  className={selectClass}
                  {...register("office", {
                    required: needsOfficeSelection ? "المكتب مطلوب" : false,
                  })}
                >
                  <option value="">اختر المكتب</option>
                  {USER_OFFICE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </FormField>
            )}
          </div>

          {selectedRole && (
            <div className="mt-4 rounded-lg bg-gray-50 px-3 py-2 text-sm text-slate-600">
              الوظيفة المختارة: <span className="font-bold">{USER_ROLE_MAP[selectedRole] || selectedRole}</span>
            </div>
          )}
        </div>

        {canAssignPermissionGroups && (
          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <div className="mb-4 flex items-center gap-2 text-slate-800">
              <FaLock className="text-primary-500" />
              <h3 className="text-base font-bold">مجموعات الصلاحيات</h3>
            </div>
            <Controller
              control={control}
              name="permissionGroups"
              render={({ field }) => (
                <Select
                  {...field}
                  isMulti
                  isLoading={permissionGroupsLoading}
                  options={permissionGroupsOptions}
                  placeholder="اختر مجموعة صلاحيات أو أكثر"
                  className="react-select-container"
                  classNamePrefix="react-select"
                  styles={{
                    control: (base) => ({
                      ...base,
                      direction: "rtl",
                      minHeight: 46,
                    }),
                    menu: (base) => ({ ...base, direction: "rtl" }),
                  }}
                />
              )}
            />
          </div>
        )}

        <div className="flex justify-end border-t border-gray-200 pt-4">
          <Button type="submit" variant="primary" loading={submitting} disabled={submitting} icon={<FaSave />}>
            {submitLabel || (isEditMode ? "حفظ التعديل" : "إضافة المستخدم")}
          </Button>
        </div>
      </form>

      <OrganizationalTreeModal
        isOpen={isUnitModalOpen}
        onClose={() => setIsUnitModalOpen(false)}
        onSelect={handleSelectUnit}
        multiple={false}
        allowedTypes={unitPickerConfig.allowedTypes}
      />
    </>
  );
}
