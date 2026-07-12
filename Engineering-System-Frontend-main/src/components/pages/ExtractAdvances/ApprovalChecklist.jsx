import React, { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import axiosInstance from "../../../api/axiosInstance";
import { translateError } from "../../../utils/errorTranslator";

export default function ApprovalChecklist({ extractAdvanceId, onSuccess, currentChecklist }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { handleSubmit, watch, formState: { errors }, register, control } = useForm({
    defaultValues: {
      documentsComplete: currentChecklist?.documentsComplete || false,
      extractAmountCorrect: currentChecklist?.extractAmountCorrect || false,
      materialsDeductionValid: currentChecklist?.materialsDeductionValid || false,
      committeeFulfilled: currentChecklist?.committeeFulfilled || false,
      certificatesValid: currentChecklist?.certificatesValid || false,
      checklistNotes: currentChecklist?.checklistNotes || "",
    },
  });

  const mutation = useMutation({
    mutationFn: async (data) => {
      const response = await axiosInstance.put(
        `/extract-advances/${extractAdvanceId}/approval-checklist`,
        data
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("تم إرسال قائمة التحقق بنجاح");
      if (onSuccess) onSuccess();
    },
    onError: (error) => { 
      toast.error(translateError(error));
    },
  });

  const onSubmit = async (data) => {
    try {
      const allChecked =
        data.documentsComplete &&
        data.extractAmountCorrect &&
        data.materialsDeductionValid &&
        data.committeeFulfilled &&
        data.certificatesValid;

      if (!allChecked) {
        toast.error("جميع عناصر قائمة التحقق يجب أن تكون موافق عليها");
        return;
      }

      setIsSubmitting(true);
      mutation.mutate(data);
      setIsSubmitting(false);
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
      setIsSubmitting(false);
    }
  };

  const allChecked =
    watch("documentsComplete") &&
    watch("extractAmountCorrect") &&
    watch("materialsDeductionValid") &&
    watch("committeeFulfilled") &&
    watch("certificatesValid");

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-bold text-gray-800 mb-6">قائمة التحقق من الموافقة</h3>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="space-y-4 mb-6">
          {/* Document Completeness Check */}
          <div className="flex items-start gap-3 p-4 border rounded-lg hover:bg-gray-50">
            <input
              type="checkbox"
              id="documentsComplete"
              {...register("documentsComplete")}
              className="w-5 h-5 mt-1 accent-primary-600 cursor-pointer"
            />
            <div className="flex-1">
              <label htmlFor="documentsComplete" className="font-semibold text-gray-800 cursor-pointer">
                ✓ استكمال المستندات
              </label>
              <p className="text-sm text-gray-600">
                التأكد من اكتمال جميع المستندات المطلوبة (المستخلص، شهادة الخامات، طلب اللجنة)
              </p>
            </div>
          </div>

          {/* Extract Amount Check */}
          <div className="flex items-start gap-3 p-4 border rounded-lg hover:bg-gray-50">
            <input
              type="checkbox"
              id="extractAmountCorrect"
              {...register("extractAmountCorrect")}
              className="w-5 h-5 mt-1 accent-primary-600 cursor-pointer"
            />
            <div className="flex-1">
              <label htmlFor="extractAmountCorrect" className="font-semibold text-gray-800 cursor-pointer">
                ✓ صحة قيمة المستخلص
              </label>
              <p className="text-sm text-gray-600">
                التأكد من أن قيمة المستخلص صحيحة ولا تتجاوز الحد المسموح
              </p>
            </div>
          </div>

          {/* Materials Deduction Check */}
          <div className="flex items-start gap-3 p-4 border rounded-lg hover:bg-gray-50">
            <input
              type="checkbox"
              id="materialsDeductionValid"
              {...register("materialsDeductionValid")}
              className="w-5 h-5 mt-1 accent-primary-600 cursor-pointer"
            />
            <div className="flex-1">
              <label htmlFor="materialsDeductionValid" className="font-semibold text-gray-800 cursor-pointer">
                ✓ صحة خصم الخامات
              </label>
              <p className="text-sm text-gray-600">
                التأكد من أن خصم الخامات صحيح وموثق بشكل صحيح
              </p>
            </div>
          </div>

          {/* Committee Fulfillment Check */}
          <div className="flex items-start gap-3 p-4 border rounded-lg hover:bg-gray-50">
            <input
              type="checkbox"
              id="committeeFulfilled"
              {...register("committeeFulfilled")}
              className="w-5 h-5 mt-1 accent-primary-600 cursor-pointer"
            />
            <div className="flex-1">
              <label htmlFor="committeeFulfilled" className="font-semibold text-gray-800 cursor-pointer">
                ✓ اكتمال متطلبات اللجنة
              </label>
              <p className="text-sm text-gray-600">
                التأكد من أن جميع متطلبات لجنة الاستلام الابتدائي مكتملة
              </p>
            </div>
          </div>

          {/* Certificates Validity Check */}
          <div className="flex items-start gap-3 p-4 border rounded-lg hover:bg-gray-50">
            <input
              type="checkbox"
              id="certificatesValid"
              {...register("certificatesValid")}
              className="w-5 h-5 mt-1 accent-primary-600 cursor-pointer"
            />
            <div className="flex-1">
              <label htmlFor="certificatesValid" className="font-semibold text-gray-800 cursor-pointer">
                ✓ صحة الشهادات والمرفقات
              </label>
              <p className="text-sm text-gray-600">
                التأكد من أن جميع الشهادات والمرفقات صحيحة وموثقة بشكل صحيح
              </p>
            </div>
          </div>
        </div>

        {/* Checklist Notes */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-800 mb-2">
            ملاحظات قائمة التحقق
          </label>
          <textarea
            {...register("checklistNotes")}
            placeholder="أضف أي ملاحظات أو تعليقات حول قائمة التحقق..."
            className="w-full border rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-600"
            rows="4"
          />
        </div>

        {/* Progress Indicator */}
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-900 font-semibold">
            حالة الإكمال: {[
              watch("documentsComplete"),
              watch("extractAmountCorrect"),
              watch("materialsDeductionValid"),
              watch("committeeFulfilled"),
              watch("certificatesValid"),
            ].filter(Boolean).length}/5
          </p>
          <div className="w-full bg-blue-200 rounded-full h-2 mt-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{
                width: `${
                  ([
                    watch("documentsComplete"),
                    watch("extractAmountCorrect"),
                    watch("materialsDeductionValid"),
                    watch("committeeFulfilled"),
                    watch("certificatesValid"),
                  ].filter(Boolean).length / 5) *
                  100
                }%`,
              }}
            ></div>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-3 justify-end">
          <Button
            type="submit"
            disabled={!allChecked || mutation.isPending}
            variant={allChecked ? "primary" : "disabled"}
          >
            {mutation.isPending ? "جاري الإرسال..." : "إرسال قائمة التحقق"}
          </Button>
        </div>
      </form>
    </div>
  );
}
