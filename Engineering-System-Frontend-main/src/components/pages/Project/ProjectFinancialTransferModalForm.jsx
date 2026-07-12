import React, { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createProjectFinancialTransfer } from "../../../api/projectFinancialTransferAPI";
import { getProjectsOptionsTest, getProject } from "../../../api/projectApi";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";
import FileInput from "../../ui/FileInput/FileInput";
import toast from "react-hot-toast";
import Loading from "../../common/Loading/Loading";
import { translateError } from "../../../utils/errorTranslator";

const transferTypes = [
  { value: 'من', label: 'تحويل من مشروع' },
  { value: 'الي', label: 'تحويل الى مشروع' },
];

export default function ProjectFinancialTransferModalForm({
  projectID,
  mode = "create",
  initialData = null,
  onClose,
}) {
  const isUpdateMode = mode === "update";

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
    trigger,
    clearErrors,
    reset,
  } = useForm({
    defaultValues: isUpdateMode
      ? {
          transferType: initialData?.transferType || null,
          from_project: initialData?.from_project?._id || null,
          to_project: initialData?.to_project?._id || null,
          amount_of_transaction: initialData?.amount_of_transaction || '',
          transfer_file: null,
        }
      : {
          transferType: null,
          from_project: null,
          to_project: null,
          amount_of_transaction: '',
          transfer_file: null,
        },
    mode: 'onChange',
  });

  const transferType = watch("transferType");
  const fromProject = watch("from_project");
  const [fromProjectDetails, setFromProjectDetails] = useState(null);
  const [validationError, setValidationError] = useState('');

  // Fetch projects for select dropdowns
  const { data: projectsData, isLoading: isLoadingProjects } = useQuery({
    queryKey: ["projectsForSelect"],
    queryFn: async () => {
      try {
        const result = await getProjectsOptionsTest();
        const projectsArray = Array.isArray(result) ? result : [];

        // If a specific projectID is provided (e.g., from parent context), ensure it's in the list
        if (projectID && !projectsArray.find(p => p?.value === projectID)) {
          try {
            const specificProject = await getProject(projectID);
            if (specificProject?.data) {
              projectsArray.unshift({
                value: projectID,
                label: specificProject.data.name,
              });
            }
          } catch (err) {
            // silently ignore
          }
        }
        return projectsArray;
      } catch (err) {
        return [];
      }
    },
  });

  const projectOptions = projectsData || [];

  // Auto‑set source/destination project based on projectID and transfer type
  useEffect(() => {
    if (projectID && transferType && projectOptions.length > 0) {
      if (transferType === 'من') {
        setValue("from_project", projectID);
        setValue("to_project", null);
      } else if (transferType === 'الي') {
        setValue("to_project", projectID);
        setValue("from_project", null);
      }
      trigger(['amount_of_transaction']);
    }
  }, [projectID, transferType, projectOptions, setValue, trigger]);

  // Clear the opposite field when transfer type changes
  useEffect(() => {
    if (projectID && transferType) {
      if (transferType === 'من') {
        setValue("to_project", null);
      } else if (transferType === 'الي') {
        setValue("from_project", null);
      }
      clearErrors('amount_of_transaction');
      setValidationError('');
    }
  }, [transferType, projectID, setValue, clearErrors]);

  // Fetch details of the source project for balance validation
  useEffect(() => {
    const fetchProjectDetails = async () => {
      if (fromProject) {
        try {
          const projectData = await getProject(fromProject);
          if (projectData?.data) {
            setFromProjectDetails(projectData.data);
            trigger(['amount_of_transaction']);
          }
        } catch (error) {
          setFromProjectDetails(null);
        }
      } else {
        setFromProjectDetails(null);
      }
    };
    fetchProjectDetails();
  }, [fromProject, trigger]);

  const createTransferMutation = useMutation({
    mutationFn: createProjectFinancialTransfer,
    onSuccess: () => {
      toast.success("تم إنشاء التحويل المالي بنجاح");
      onClose(); // close modal after success
    },
    onError: (error) => {
      if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
        error.response.data.errors.forEach(err => toast.error(err));
      } else {
        toast.error(translateError(error));
      }
    },
  });

  const validateAmount = (value) => {
    if (!value || value === '') return true;
    const amount = Number(value);
    if (isNaN(amount) || amount <= 0) {
      return "مبلغ التحويل يجب أن يكون أكبر من الصفر";
    }
    if (transferType === 'من' && fromProjectDetails && fromProjectDetails.currentValue) {
      const availableBalance = Number(fromProjectDetails.currentValue);
      if (amount > availableBalance) {
        setValidationError(`المبلغ المطلوب (${amount}) يتجاوز الرصيد المتوفر (${availableBalance})`);
        return `المبلغ المطلوب (${amount}) يتجاوز الرصيد المتوفر (${availableBalance})`;
      }
    }
    setValidationError('');
    return true;
  };

  const onSubmit = (data) => {
    try {
      // Final safety check before submitting
      if (transferType === 'من' && fromProjectDetails) {
        const amount = Number(data.amount_of_transaction);
        const availableBalance = Number(fromProjectDetails.currentValue);
        if (amount > availableBalance) {
          toast.error(`المبلغ المطلوب (${amount}) يتجاوز الرصيد المتوفر (${availableBalance})`);
          return;
        }
      }

      const payload = {
        from_project: data.from_project,
        to_project: data.to_project,
        amount_of_transaction: Number(data.amount_of_transaction),
        transfer_file: data.transfer_file,
      };

      createTransferMutation.mutate(payload);
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  const isLoading = isLoadingProjects || createTransferMutation.isPending;

  if (isLoading) {
    return <Loading />;
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Transfer Type */}
        <Controller
          name="transferType"
          control={control}
          rules={{ required: "نوع التحويل مطلوب" }}
          render={({ field }) => (
            <AppSelect
              label="نوع التحويل"
              options={transferTypes}
              value={transferTypes.find(opt => opt.value === field.value) || null}
              onChange={(selected) => field.onChange(selected?.value)}
              error={errors.transferType?.message}
              isRequired
              placeholder="اختر نوع التحويل"
            />
          )}
        />

        {/* From Project */}
        <Controller
          name="from_project"
          control={control}
          rules={{
            required: transferType === 'من' ? "المشروع المحول منه مطلوب" : false,
          }}
          render={({ field }) => {
            const selectedOption = projectOptions.find(opt => opt?.value === field.value);
            return (
              <AppSelect
                label="تحويل من مشروع"
                options={projectOptions}
                value={selectedOption || null}
                onChange={(selected) => {
                  field.onChange(selected?.value);
                  clearErrors('amount_of_transaction');
                  setValidationError('');
                }}
                error={errors.from_project?.message}
                isDisabled={transferType === 'من' && !!projectID}
                placeholder={
                  transferType === 'من' && projectID
                    ? "تم تحديد المشروع تلقائياً"
                    : "اختر المشروع"
                }
                isRequired={transferType === 'من'}
              />
            );
          }}
        />

        {/* To Project */}
        <Controller
          name="to_project"
          control={control}
          rules={{
            required: transferType === 'الي' ? "المشروع المحول إليه مطلوب" : false,
          }}
          render={({ field }) => {
            const selectedOption = projectOptions.find(opt => opt?.value === field.value);
            return (
              <AppSelect
                label="تحويل إلى مشروع"
                options={projectOptions}
                value={selectedOption || null}
                onChange={(selected) => field.onChange(selected?.value)}
                error={errors.to_project?.message}
                isDisabled={transferType === 'الي' && !!projectID}
                placeholder={
                  transferType === 'الي' && projectID
                    ? "تم تحديد المشروع تلقائياً"
                    : "اختر المشروع"
                }
                isRequired={transferType === 'الي'}
              />
            );
          }}
        />

        {/* Amount */}
        <div>
          <Input
            label="مبلغ التحويل"
            type="number"
            step="0.01"
            min="0.01"
            {...register("amount_of_transaction", {
              required: "مبلغ التحويل مطلوب",
              validate: validateAmount,
              onChange: () => {
                if (validationError) setValidationError('');
              },
            })}
            error={errors.amount_of_transaction?.message || validationError}
            isRequired
          />
          {transferType === 'من' && fromProjectDetails && (
            <p className="text-sm text-gray-500 mt-1">
              الرصيد المتوفر: {fromProjectDetails.currentValue || 0}
            </p>
          )}
        </div>
      </div>

      {/* File Upload */}
      <div className="mt-4">
        <Controller
          name="transfer_file"
          control={control}
          render={({ field }) => (
            <FileInput
              label="ملف التحويل"
              id="transferFileInput"
              onChange={(e) => {
                field.onChange(e.target.files?.[0] || null);
              }}
              multiple={false}
            />
          )}
        />
      </div>

      {/* Submit Button */}
      <div className="flex justify-end mt-6">
        <Button
          type="submit"
          loading={createTransferMutation.isPending}
          disabled={createTransferMutation.isPending || !!validationError}
        >
          {createTransferMutation.isPending ? "جاري الحفظ..." : "تأكيد التحويل"}
        </Button>
      </div>
    </form>
  );
}