import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { updateContract } from "../../../api/contractAPI";
import toast from "react-hot-toast";
import Input from "../../ui/Input/Input";
import FileInput from "../../ui/FileInput/FileInput";
import Button from "../../ui/Button/Button";
import { translateError } from "../../../utils/errorTranslator";

export default function ConsultantValueModal({ isOpen, onClose, contract, onSuccess }) {
  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      consultantValue: contract?.consultantValue || "",
    },
  });

  const [selectedFile, setSelectedFile] = useState(null);

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateContract(id, data),
    onSuccess: () => {
      toast.success("تم تحديث قيمة الاستشاري بنجاح!");
      onSuccess();
      onClose();
      reset();
      setSelectedFile(null);
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const onSubmit = (data) => {
    try {
      const formData = new FormData();

    // Only append consultantValue if it's not empty
    if (data.consultantValue && data.consultantValue.trim() !== "") {
      formData.append("consultantValue", data.consultantValue);
    } else {
      formData.append("consultantValue", "0");
    }

    if (selectedFile) {
      formData.append("consultantPdf", selectedFile);
    }

    updateMutation.mutate({ id: contract._id?.toString() || contract.id, data: formData });
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  const handleRemoveConsultantValue = () => {
    const formData = new FormData();
    formData.append("consultantValue", "0");
    formData.append("removeConsultantPdf", "true");

    updateMutation.mutate({ id: contract._id?.toString() || contract.id, data: formData });
  };

  if (!isOpen || !contract) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4 shadow-xl border">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">إدارة قيمة الاستشاري</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-4">
            <div>
              <Input
                label="قيمة الاستشاري"
                {...register("consultantValue", {
                  min: { value: 0, message: "القيمة يجب أن تكون أكبر من أو تساوي صفر" }
                })}
                type="number"
                error={errors.consultantValue}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                ملف الاستشاري
              </label>
              <FileInput
                id="consultantPdf"
                onChange={(e) => setSelectedFile(e.target.files[0])}
                accept=".pdf,.doc,.docx"
              />
              {contract.attachments?.consultantPdf && (
                <p className="text-sm text-gray-600 mt-1">
                  ملف موجود: {contract.attachments.consultantPdf.split('/').pop()}
                </p>
              )}
            </div>
          </div>

          <div className="flex gap-2 mt-6">
            <Button
              type="submit"
              disabled={updateMutation.isPending}
              className="flex-1"
            >
              {updateMutation.isPending ? "جاري التحديث..." : "حفظ"}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleRemoveConsultantValue}
              disabled={updateMutation.isPending}
            >
              إزالة القيمة
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}