import React, { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router";
import { FaSave, FaTimes } from "react-icons/fa";
import toast from "react-hot-toast";

// API
import {
  createAuthenticationRequest,
  updateAuthenticationRequest,
  getAuthenticationRequest,
} from "../../../api/authenticationRequestAPI";
import { getProjects } from "../../../api/projectApi";

// Components
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";
import FileInput from "../../ui/FileInput/FileInput";
import Loading from "../../common/Loading/Loading";
import OrganizationalTreeModal from "../../common/OrganizationalTreeModal/OrganizationalTreeModal";

// Hooks
import useFormPersistence from "../../../hooks/useFormPersistence";
import { useAuth } from "../../../hooks/useAuth";
import { translateError } from "../../../utils/errorTranslator";

const VALIDATION_MESSAGES = {
  projectRequired: "المشروع مطلوب",
  itemNameRequired: "اسم العنصر مطلوب",
  approvedQuantityRequired: "الكمية المصدق عليها مطلوبة",
  positiveNumber: "القيمة يجب أن تكون موجبة",
  unitRequired: "الوحدة التابعة لها مطلوبة",
  fileTooLarge: "حجم الملف كبير جداً (الحد الأقصى 5 ميجابايت)",
};

export default function AuthenticationRequestForm({ mode = "create" }) {
  const { user } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isUpdate = mode === "update";

  // Modal state
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [serverErrors, setServerErrors] = useState([]);
  const [activeTab, setActiveTab] = useState("basic");

  // Form initialization
  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors, isSubmitting },
    reset,
    clearErrors,
  } = useForm({
    defaultValues: {
      projectName: null,
      itemName: "",
      approvedQuantity: "",
      disbursedQuantity: "",
      ironQuantity: "",
      organizationalUnit: [],
      mainUnit: "",
      subUnit: "",
      requestImage: null,
      requestDocuments: null,
    },
    mode: "onBlur",
  });

  // Persist form data (only for create)
  const { clearStorage } = useFormPersistence(
    "authentication-request-form",
    watch,
    setValue,
    mode
  );

  const selectedUnit = watch("organizationalUnit");

  // Fetch projects
  const { data: projects, isLoading: projectsLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => getProjects({ page: 1, limit: 100 }),
  });

  // Fetch existing data for update
  const { data: existingRequest, isLoading: requestLoading } = useQuery({
    queryKey: ["authenticationRequest", id],
    queryFn: () => getAuthenticationRequest(id),
    enabled: isUpdate && !!id,
  });

  // Permission-based unit handling
  const canSelectUnit = user?.role === "SUPER_ADMIN";
  const fixedUnit = canSelectUnit ? null : user?.organizationalUnit;

  useEffect(() => {
    if (!canSelectUnit && fixedUnit) {
      setValue("organizationalUnit", [fixedUnit], { shouldValidate: true });
    }
  }, [canSelectUnit, fixedUnit, setValue]);

  // Populate form for update
  useEffect(() => {
    if (existingRequest?.data && isUpdate) {
      const data = existingRequest.data;

      // Project
      if (data.projectName) {
        const projectId = typeof data.projectName === "object" ? data.projectName._id : data.projectName;
        const projectOption = projects?.data?.find((p) => p._id === projectId);
        if (projectOption) {
          setValue("projectName", { value: projectOption._id, label: projectOption.name });
        }
      }

      setValue("itemName", data.itemName || "");
      setValue("approvedQuantity", data.approvedQuantity || "");
      setValue("disbursedQuantity", data.disbursedQuantity || "");
      setValue("ironQuantity", data.ironQuantity || "");
      setValue("mainUnit", data.mainUnit || "");
      setValue("subUnit", data.subUnit || "");
      if (data.organizationalUnit?.length) {
        setValue("organizationalUnit", data.organizationalUnit);
      }
    }
  }, [existingRequest, projects, isUpdate, setValue]);

  // Mutations
  const createMutation = useMutation({
    mutationFn: createAuthenticationRequest,
    onSuccess: () => {
      toast.success("تم إنشاء طلب التصديق بنجاح");
      clearStorage();
      navigate("/authentication-requests");
    },
    onError: (error) => {
      toast.error(translateError(error));
      setServerErrors(error.response?.data?.errors || []);
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data) => updateAuthenticationRequest({ id, formData: data }),
    onSuccess: () => {
      toast.success("تم تحديث طلب التصديق بنجاح");
      navigate("/authentication-requests");
    },
    onError: (error) => {
      toast.error(translateError(error));
      setServerErrors(error.response?.data?.errors || []);
    },
  });

    const onSubmit = async (data) => {
    setServerErrors([]);

    if ((!selectedUnit || selectedUnit.length === 0) && canSelectUnit) {
        toast.error("الوحدة التابعة لها مطلوبة");
        return;
    }

    const formData = new FormData();

    // Append non-file fields
    Object.keys(data).forEach((key) => {
        if (
        key !== "requestImage" &&
        key !== "requestDocuments" &&
        data[key] !== undefined &&
        data[key] !== null
        ) {
        if (key === "organizationalUnit") {
            // Send as JSON string
            const unitIds = data[key].map((u) => u._id);
            formData.append(key, JSON.stringify(unitIds));
        } else if (key === "projectName" && data[key]?.value) {
            formData.append(key, data[key].value);
        } else if (typeof data[key] === "object") {
            // For other objects, send value if present
            formData.append(key, data[key].value);
        } else {
            formData.append(key, data[key]);
        }
        }
    });

    // Append files
    if (data.requestImage && data.requestImage.length > 0) {
        Array.from(data.requestImage).forEach((file) => formData.append("requestImage", file));
    }
    if (data.requestDocuments && data.requestDocuments.length > 0) {
        Array.from(data.requestDocuments).forEach((file) => formData.append("requestDocuments", file));
    }

    try {
        if (mode === "create") {
        await createMutation.mutateAsync(formData);
        } else {
        await updateMutation.mutateAsync(formData);
        }
    } catch (error) {
        console.error("Submission error:", error);
    }
    };

  const handleReset = () => {
    reset();
    clearStorage();
    setActiveTab("basic");
    toast.success("تم إعادة تعيين النموذج");
  };

  if (isUpdate && requestLoading) return <Loading />;

  return (
    <section>
      <div className="mb-4">
        <PageTitle title={mode === "create" ? "إضافة طلب تصديق جديد" : "تعديل طلب التصديق"} />
      </div>

      {(createMutation.isPending || updateMutation.isPending) && (
        <div className="mb-4 p-3 bg-blue-50 text-blue-700 rounded-lg flex items-center gap-2">
          <svg className="animate-spin h-5 w-5 text-blue-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          جاري {mode === "create" ? "إنشاء" : "تحديث"} طلب التصديق...
        </div>
      )}

      {serverErrors.length > 0 && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg border border-red-200">
          <p className="font-semibold mb-1">حدثت الأخطاء التالية:</p>
          <ul className="list-disc pr-5">
            {serverErrors.map((err, idx) => (
              <li key={idx}>{err.message || err}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex border-b border-gray-200 mb-6">
        <button
          type="button"
          onClick={() => setActiveTab("basic")}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === "basic"
              ? "border-blue-500 text-blue-600"
              : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          البيانات الاساسية
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("files")}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === "files"
              ? "border-blue-500 text-blue-600"
              : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          الملفات
        </button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        {activeTab === "basic" && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 border-b pb-6 mb-4">
              {/* Project */}
              <Controller
                name="projectName"
                control={control}
                rules={{ required: VALIDATION_MESSAGES.projectRequired }}
                render={({ field }) => (
                  <AppSelect
                    label="المشروع"
                    options={projects?.data?.map((p) => ({ value: p._id, label: p.name })) || []}
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.projectName?.message}
                    isDisabled={projectsLoading}
                    isRequired
                    placeholder="اختر المشروع"
                  />
                )}
              />

              <Input
                label="اسم العنصر"
                {...register("itemName", { required: VALIDATION_MESSAGES.itemNameRequired })}
                error={errors.itemName?.message}
                required
              />

              <Input
                label="الكمية المصدق عليها"
                type="number"
                step="any"
                {...register("approvedQuantity", {
                  required: VALIDATION_MESSAGES.approvedQuantityRequired,
                  min: { value: 0, message: VALIDATION_MESSAGES.positiveNumber },
                })}
                error={errors.approvedQuantity?.message}
                required
              />

              <Input
                label="الكمية المنصرفة"
                type="number"
                step="any"
                {...register("disbursedQuantity", {
                  min: { value: 0, message: VALIDATION_MESSAGES.positiveNumber },
                })}
                error={errors.disbursedQuantity?.message}
              />

              <Input
                label="كمية الحديد"
                type="number"
                step="any"
                {...register("ironQuantity", {
                  min: { value: 0, message: VALIDATION_MESSAGES.positiveNumber },
                })}
                error={errors.ironQuantity?.message}
              />
            </div>

            {/* Organizational Unit */}
            {(canSelectUnit || fixedUnit || selectedUnit?.length > 0) && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  الوحدة التابعة لها <span className="text-red-500">*</span>
                </label>
                <div
                  onClick={() => canSelectUnit && setIsUnitModalOpen(true)}
                  className={`w-full p-2 border rounded-lg ${
                    canSelectUnit ? "cursor-pointer hover:border-gray-400" : "bg-gray-100 cursor-default"
                  } ${
                    selectedUnit && selectedUnit.length > 0
                      ? "border-green-300 bg-green-50"
                      : "border-gray-300"
                  } ${errors.organizationalUnit ? "border-red-500 bg-red-50" : ""}`}
                >
                  {selectedUnit && selectedUnit.length > 0
                    ? selectedUnit.map((u) => u.name).join("، ")
                    : "اختر الوحدة التابعة لها"}
                </div>
                {errors.organizationalUnit && (
                  <p className="text-red-500 text-xs mt-1 flex items-center">
                    <span className="ml-1">⚠️</span>
                    {errors.organizationalUnit.message}
                  </p>
                )}
              </div>
            )}
          </>
        )}

        {activeTab === "files" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-b pb-6 mb-4">
            <FileInput
              label="صورة الطلب"
              id="requestImage"
              required={mode === "create"}
              existingFiles={isUpdate && existingRequest?.data?.requestImage ? [existingRequest.data.requestImage] : []}
              {...register("requestImage", {
                validate: {
                  fileSize: (files) =>
                    !files?.[0] || files[0].size <= 5 * 1024 * 1024 || VALIDATION_MESSAGES.fileTooLarge,
                },
              })}
              accept="image/*"
            />
            {errors.requestImage && <p className="text-red-500 text-xs mt-1">{errors.requestImage.message}</p>}

            <FileInput
              label="مستندات الطلب"
              id="requestDocuments"
              multiple
              required={mode === "create"}
              existingFiles={isUpdate && existingRequest?.data?.requestDocuments ? existingRequest.data.requestDocuments : []}
              {...register("requestDocuments", {
                validate: {
                  fileSize: (files) => {
                    if (files) {
                      for (let file of files) {
                        if (file.size > 5 * 1024 * 1024) return VALIDATION_MESSAGES.fileTooLarge;
                      }
                    }
                    return true;
                  },
                },
              })}
              accept=".pdf,.doc,.docx,.xlsx,.jpg,.jpeg,.png"
            />
            {errors.requestDocuments && <p className="text-red-500 text-xs mt-1">{errors.requestDocuments.message}</p>}
          </div>
        )}

        {/* Form actions */}
        <div className="mt-4 flex gap-2">
          <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending || isSubmitting} icon={<FaSave />}>
            {mode === "create" ? "إنشاء طلب تصديق" : "تحديث طلب التصديق"}
          </Button>
          {mode === "create" && (
            <Button type="button" variant="secondary" onClick={handleReset}>
              إعادة تعيين
            </Button>
          )}
        </div>
      </form>

      {/* Unit Selection Modal */}
      <OrganizationalTreeModal
        isOpen={isUnitModalOpen}
        onClose={() => setIsUnitModalOpen(false)}
        onSelect={(units) => {
          setValue("organizationalUnit", units, { shouldValidate: true });
          clearErrors("organizationalUnit");
        }}
        multiple={true}
      />
    </section>
  );
}
