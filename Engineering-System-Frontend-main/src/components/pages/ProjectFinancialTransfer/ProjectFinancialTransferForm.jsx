import React, { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createProjectFinancialTransfer } from "../../../api/projectFinancialTransferAPI";
import { getProjectsOptionsTest, getProject } from "../../../api/projectApi";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";
import FileInput from "../../ui/FileInput/FileInput";
import PageTitle from "../../ui/PageTitle/PageTitle";
import toast from "react-hot-toast";
import { useNavigate, useParams } from "react-router";
import { FaSave, FaTimes } from "react-icons/fa";
import { translateError } from "../../../utils/errorTranslator";

const transferTypes = [
  { value: 'من', label: 'تحويل من مشروع' },
  { value: 'الي', label: 'تحويل الى مشروع' },
];

export default function ProjectFinancialTransferForm({ projectId: propProjectId, onSuccess }) {
  const { id: urlProjectId } = useParams();
  const projectId = propProjectId || urlProjectId;
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
    trigger,
    clearErrors
  } = useForm({
    defaultValues: {
      transferType: null,
      from_project: null,
      to_project: null,
      amount_of_transaction: '',
      transfer_file: null
    },
    mode: 'onChange' // Add this to validate on change
  });

  const transferType = watch("transferType");
  const fromProject = watch("from_project");
  const [fromProjectDetails, setFromProjectDetails] = useState(null);
  const [validationError, setValidationError] = useState('');

  // Fetch projects for select dropdowns
  const { data: projectsData, isLoading: isLoadingProjects, error: projectsError } = useQuery({
    queryKey: ["projectsForSelect"],
    queryFn: async () => {
      try {
        const result = await getProjectsOptionsTest();
        const projectsArray = Array.isArray(result) ? result : [];
        
        if (projectId && !projectsArray.find(p => p?.value === projectId)) {
          try {
            const specificProject = await getProject(projectId);
            if (specificProject?.data) {
              projectsArray.unshift({
                value: projectId,
                label: specificProject.data.name
              });
            }
          } catch (specificErr) {
            // Silently handle error
          }
        }
        
        return projectsArray;
      } catch (err) {
        return [];
      }
    },
  });

  const projectOptions = projectsData || [];

  // Set initial values based on projectId and transferType
  useEffect(() => {
    if (projectId && transferType && projectOptions.length > 0) {
      if (transferType === 'من') {
        setValue("from_project", projectId);
        setValue("to_project", null);
      } else if (transferType === 'الي') {
        setValue("to_project", projectId);
        setValue("from_project", null);
      }
      // Trigger validation after setting values
      trigger(['amount_of_transaction']);
    }
  }, [projectId, transferType, projectOptions, setValue, trigger]);

  // Handle transfer type change
  useEffect(() => {
    if (projectId && transferType) {
      if (transferType === 'من') {
        setValue("to_project", null);
      } else if (transferType === 'الي') {
        setValue("from_project", null);
      }
      // Clear amount validation when transfer type changes
      clearErrors('amount_of_transaction');
      setValidationError('');
    }
  }, [transferType, projectId, setValue, clearErrors]);

  // Fetch project details for validation
  useEffect(() => {
    const fetchProjectDetails = async () => {
      if (fromProject) {
        try {
          const projectData = await getProject(fromProject);
          if (projectData?.data) {
            setFromProjectDetails(projectData.data);
            // Trigger amount validation after getting project details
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
      if (onSuccess) {
        onSuccess();
      } else {
        navigate(`/projects/${projectId}/financial-status`);
      }
    },
    onError: (error) => {
      if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
        error.response.data.errors.forEach(err => toast.error(err));
      } else {
        toast.error(translateError(error));
      }
    }
  });

  const validateAmount = (value) => {
    // Don't validate if no amount entered
    if (!value || value === '') return true;
    
    const amount = Number(value);
    
    // Check if it's a valid number
    if (isNaN(amount) || amount <= 0) {
      return "مبلغ التحويل يجب أن يكون أكبر من الصفر";
    }
    
    // Check against project balance only if transferring FROM a project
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
      // Double-check validation before submitting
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

  const handleCancel = () => {
    if (onSuccess) {
      onSuccess();
    } else {
      navigate(-1);
    }
  };

  if (isLoadingProjects) {
    return (
      <section>
        <div className="mb-4">
          <PageTitle title="إنشاء تحويل مالي بين المشاريع" />
        </div>
        <div className="p-8 bg-white rounded-lg shadow text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mb-4"></div>
          <p className="text-gray-600">جاري تحميل المشاريع...</p>
        </div>
      </section>
    );
  }

  if (projectsError) {
    return (
      <section>
        <div className="mb-4">
          <PageTitle title="إنشاء تحويل مالي بين المشاريع" />
        </div>
        <div className="p-8 bg-white rounded-lg shadow text-center">
          <p className="text-red-600 mb-4">حدث خطأ في تحميل المشاريع</p>
          <Button variant="primary" onClick={() => window.location.reload()}>
            إعادة المحاولة
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className="mb-4">
        <PageTitle title="إنشاء تحويل مالي بين المشاريع" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="p-4 bg-white rounded-lg shadow">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          {/* Transfer Type Field */}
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

          {/* From Project Field */}
          <Controller
            name="from_project"
            control={control}
            rules={{ 
              required: transferType === 'من' ? "المشروع المحول منه مطلوب" : false 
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
                    // Clear amount validation when project changes
                    clearErrors('amount_of_transaction');
                    setValidationError('');
                  }}
                  error={errors.from_project?.message}
                  isDisabled={transferType === 'من' && !!projectId}
                  placeholder={transferType === 'من' && projectId ? "تم تحديد المشروع تلقائياً" : "اختر المشروع"}
                  isRequired={transferType === 'من'}
                />
              );
            }}
          />

          {/* To Project Field */}
          <Controller
            name="to_project"
            control={control}
            rules={{ 
              required: transferType === 'الي' ? "المشروع المحول إليه مطلوب" : false 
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
                  isDisabled={transferType === 'الي' && !!projectId}
                  placeholder={transferType === 'الي' && projectId ? "تم تحديد المشروع تلقائياً" : "اختر المشروع"}
                  isRequired={transferType === 'الي'}
                />
              );
            }}
          />

          {/* Amount Field */}
          <div>
            <Input
              label="مبلغ التحويل"
              type="number"
              step="0.01"
              min="0.01"
              {...register("amount_of_transaction", { 
                required: "مبلغ التحويل مطلوب",
                validate: validateAmount,
                onChange: (e) => {
                  // Clear validation error when user types
                  if (validationError) {
                    setValidationError('');
                  }
                }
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

        {/* File Upload Field */}
        <div className="mb-4">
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

        {/* Form Actions */}
        <div className="flex justify-end gap-4 mt-6">
          <Button
            type="button"
            variant="secondary"
            onClick={handleCancel}
            icon={<FaTimes />}
          >
            إلغاء
          </Button>
          <Button
            type="submit"
            loading={createTransferMutation.isPending}
            icon={<FaSave />}
            disabled={createTransferMutation.isPending || !!validationError}
          >
            {createTransferMutation.isPending ? 'جاري الحفظ...' : 'تأكيد التحويل'}
          </Button>
        </div>
      </form>
    </section>
  );
}