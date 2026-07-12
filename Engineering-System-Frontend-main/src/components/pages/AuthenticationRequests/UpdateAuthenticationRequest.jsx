import React, { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

// API
import {
  getAuthenticationRequest,
  updateAuthenticationRequest,
  registerRequest,
  sendToBrigade,
  acceptRequest,
} from "../../../api/authenticationRequestAPI";
import { getProjectsOptions } from "../../../api/authenticationRequestAPI"; // or separate

// Components
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";
import FileInput from "../../ui/FileInput/FileInput";
import Loading from "../../common/Loading/Loading";
import OrganizationalTreeModal from "../../common/OrganizationalTreeModal/OrganizationalTreeModal";
import Can from "../../common/Can/Can";

// Hooks
import { useAuth } from "../../../hooks/useAuth";
import { translateError } from "../../../utils/errorTranslator";

const STATUS_LABELS = {
  REVIEW: "مراجعة",
  TECHNICAL: "القائد الفني",
  GENERAL: "مكتب فني اللواء",
  SENT: "مرسل لإدارة الأشغال",
};

export default function UpdateAuthenticationRequest() {
  const { user } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Modal state for unit selection
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [isStageActionLoading, setIsStageActionLoading] = useState(false);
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
  });

  // Watch selected unit
  const selectedUnit = watch("organizationalUnit");

  // Fetch current request data
  const { data: currentRequest, isLoading, error } = useQuery({
    queryKey: ["authentication-request", id],
    queryFn: () => getAuthenticationRequest(id),
  });

  // Fetch projects for select dropdown
  const { data: projectsOptions, isLoading: projectsLoading } = useQuery({
    queryKey: ["projects-options"],
    queryFn: () => getProjectsOptions({ page: 1, limit: 100 }),
  });

  // Permission-based unit handling (similar to the main form)
  const canSelectUnit = user?.role === "SUPER_ADMIN";
  const fixedUnit = canSelectUnit ? null : user?.organizationalUnit;

  // Set fixed unit if user cannot select
  useEffect(() => {
    if (!canSelectUnit && fixedUnit) {
      setValue("organizationalUnit", [fixedUnit], { shouldValidate: true });
    }
  }, [canSelectUnit, fixedUnit, setValue]);

  // Populate form when data is loaded
  useEffect(() => {
    if (currentRequest?.data) {
      const data = currentRequest.data;

      // Project
      if (data.projectName) {
        const projectId =
          typeof data.projectName === "object" ? data.projectName._id : data.projectName;
        // We need the full option object { value, label }
        // Since projectsOptions might not be loaded yet, we set just the ID for now,
        // but AppSelect expects { value, label }. We'll use a separate effect to map.
        setValue("projectName", projectId);
      }

      // Simple fields
      setValue("itemName", data.itemName || "");
      setValue("approvedQuantity", data.approvedQuantity || 0);
      setValue("disbursedQuantity", data.disbursedQuantity || 0);
      setValue("ironQuantity", data.ironQuantity || 0);
      setValue("mainUnit", data.mainUnit || "");
      setValue("subUnit", data.subUnit || "");

      // Organizational unit (array of objects with _id, name, etc.)
      if (data.organizationalUnit && data.organizationalUnit.length > 0) {
        setValue("organizationalUnit", data.organizationalUnit);
      }
    }
  }, [currentRequest, setValue]);

  // After projectsOptions are loaded, map the project ID to a full option object
  useEffect(() => {
    if (projectsOptions && currentRequest?.data?.projectName) {
      const projectId =
        typeof currentRequest.data.projectName === "object"
          ? currentRequest.data.projectName._id
          : currentRequest.data.projectName;
      const found = projectsOptions.find((opt) => opt.value === projectId);
      if (found) {
        setValue("projectName", found);
      }
    }
  }, [projectsOptions, currentRequest, setValue]);

  // Update mutation
  const mutation = useMutation({
    mutationFn: (formData) => updateAuthenticationRequest({ id, formData }),
    onSuccess: () => {
      toast.success("تم تحديث طلب التصديق بنجاح!");
      queryClient.invalidateQueries({ queryKey: ["authentication-requests"] });
      queryClient.invalidateQueries({ queryKey: ["authentication-request", id] });
      navigate("/authentication-requests");
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  // Stage progression mutations
  const registerMutation = useMutation({
    mutationFn: () => registerRequest(id),
    onSuccess: () => {
      toast.success("تم تسجيل الطلب (→ القائد الفني)");
      queryClient.invalidateQueries({ queryKey: ["authentication-request", id] });
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
    onSettled: () => setIsStageActionLoading(false),
  });

  const sendToBrigadeMutation = useMutation({
    mutationFn: () => sendToBrigade(id),
    onSuccess: () => {
      toast.success("تم إرسال الطلب إلى مكتب فني اللواء");
      queryClient.invalidateQueries({ queryKey: ["authentication-request", id] });
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
    onSettled: () => setIsStageActionLoading(false),
  });

  const acceptMutation = useMutation({
    mutationFn: () => acceptRequest(id),
    onSuccess: () => {
      toast.success("تم قبول الطلب وإرساله إلى إدارة الأشغال");
      queryClient.invalidateQueries({ queryKey: ["authentication-request", id] });
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
    onSettled: () => setIsStageActionLoading(false),
  });

  // Handlers for stage actions with confirmation
  const handleRegister = () => {
    if (!window.confirm("هل أنت متأكد من تسجيل هذا الطلب؟")) return;
    setIsStageActionLoading(true);
    registerMutation.mutate();
  };

  const handleSendToBrigade = () => {
    if (!window.confirm("هل أنت متأكد من إرسال هذا الطلب إلى مكتب فني اللواء؟")) return;
    setIsStageActionLoading(true);
    sendToBrigadeMutation.mutate();
  };

  const handleAccept = () => {
    if (!window.confirm("هل أنت متأكد من قبول هذا الطلب؟")) return;
    setIsStageActionLoading(true);
    acceptMutation.mutate();
  };

  // Form submission handler
  const onSubmit = (data) => {
    try {
      // Validate unit if user can select and none selected
      if ((!selectedUnit || selectedUnit.length === 0) && canSelectUnit) {
        toast.error("الوحدة التابعة لها مطلوبة");
        return;
      }

      const formData = new FormData();

      // Append simple fields
      Object.keys(data).forEach((key) => {
        if (
          key !== "requestImage" &&
          key !== "requestDocuments" &&
          key !== "organizationalUnit" &&
          key !== "projectName" &&
          data[key] !== undefined &&
          data[key] !== null
        ) {
          formData.append(key, data[key]);
        }
      });

      // Project – send ID
      if (data.projectName?.value) {
        formData.append("projectName", data.projectName.value);
      } else if (typeof data.projectName === "string") {
        formData.append("projectName", data.projectName);
      }

      // Organizational unit – send array of IDs as JSON string
      if (data.organizationalUnit && data.organizationalUnit.length > 0) {
        const unitIds = data.organizationalUnit.map((u) => u._id || u.value || u);
        formData.append("organizationalUnit", JSON.stringify(unitIds));
      }

      // Files
      if (data.requestImage && data.requestImage.length > 0) {
        Array.from(data.requestImage).forEach((file) => {
          formData.append("requestImage", file);
        });
      }
      if (data.requestDocuments && data.requestDocuments.length > 0) {
        Array.from(data.requestDocuments).forEach((file) => {
          formData.append("requestDocuments", file);
        });
      }

      mutation.mutate(formData);
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  if (isLoading) return <Loading />;
  if (error) return <div className="text-red-500">خطأ في تحميل البيانات</div>;

  const request = currentRequest?.data;
  const currentStatus = request?.status; // REVIEW, TECHNICAL, GENERAL, SENT

  return (
    <section>
      <div className="mb-4">
        <PageTitle title="تحديث طلب تصديق" />
      </div>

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

      {/* Form Section */}
      <form onSubmit={handleSubmit(onSubmit)}>
        {activeTab === "basic" && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 border-b pb-6 mb-4">
              {/* Project */}
              <Controller
                name="projectName"
                control={control}
                rules={{ required: "المشروع مطلوب" }}
                render={({ field, fieldState }) => (
                  <AppSelect
                    label="المشروع"
                    options={projectsOptions || []}
                    isLoading={projectsLoading}
                    value={field.value}
                    onChange={field.onChange}
                    error={fieldState.error?.message}
                    isRequired
                    placeholder="اختر المشروع"
                  />
                )}
              />

              {/* Item Name */}
              <Input
                label="اسم العنصر"
                {...register("itemName", { required: "اسم العنصر مطلوب" })}
                error={errors.itemName?.message}
                required
              />

              {/* Approved Quantity */}
              <Input
                label="الكمية المصدق عليها"
                type="number"
                step="any"
                {...register("approvedQuantity", {
                  required: "الكمية المصدق عليها مطلوبة",
                  min: { value: 0, message: "يجب أن تكون الكمية أكبر من أو تساوي 0" },
                })}
                error={errors.approvedQuantity?.message}
                required
              />

              {/* Disbursed Quantity */}
              <Input
                label="الكمية المنصرفة"
                type="number"
                step="any"
                {...register("disbursedQuantity", {
                  min: { value: 0, message: "يجب أن تكون الكمية أكبر من أو تساوي 0" },
                })}
                error={errors.disbursedQuantity?.message}
              />

              {/* Iron Quantity */}
              <Input
                label="كمية الحديد"
                type="number"
                step="any"
                {...register("ironQuantity", {
                  min: { value: 0, message: "يجب أن تكون الكمية أكبر من أو تساوي 0" },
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
                  <p className="text-red-500 text-xs mt-1">{errors.organizationalUnit.message}</p>
                )}
              </div>
            )}
          </>
        )}

        {activeTab === "files" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-b pb-6 mb-4">
            <div>
              <FileInput
                label="صورة الطلب"
                id="requestImage"
                existingFiles={request?.requestImage ? [request.requestImage] : []}
                {...register("requestImage")}
                accept="image/*"
              />
            </div>
            <div>
              <FileInput
                label="مستندات الطلب"
                id="requestDocuments"
                multiple
                existingFiles={request?.requestDocuments || []}
                {...register("requestDocuments")}
                accept=".pdf,.doc,.docx,.xlsx,.jpg,.jpeg,.png"
              />
            </div>
          </div>
        )}

        {/* Form Actions */}
        <div className="flex gap-2">
          <Button type="submit" disabled={mutation.isPending || isSubmitting}>
            {mutation.isPending ? "جاري التحديث..." : "تحديث"}
          </Button>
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
