import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import axiosInstance from "../../../api/axiosInstance";
import { translateError } from "../../../utils/errorTranslator";

const statusOptions = [
  { value: 'pending', label: 'قيد الانتظار' },
  { value: 'requested', label: 'مطلوب تشكيلها' },
  { value: 'formed', label: 'تم تشكيلها' },
  { value: 'completed', label: 'اكتملت الاجتماعات' },
];

export default function InitialReceiptCommittee({ extractAdvanceId, onSuccess, currentData }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const {
    handleSubmit,
    formState: { errors },
    register,
    watch,
  } = useForm({
    defaultValues: {
      status: currentData?.status || 'pending',
      date: currentData?.date ? new Date(currentData.date).toISOString().split('T')[0] : '',
      members: currentData?.members?.join(', ') || '',
      notes: currentData?.notes || '',
    },
  });

  const mutation = useMutation({
    mutationFn: async (data) => {
      const payload = {
        status: data.status,
        date: data.date || null,
        members: data.members ? data.members.split(',').map(m => m.trim()) : [],
        notes: data.notes,
      };
      const response = await axiosInstance.put(
        `/extract-advances/${extractAdvanceId}/initial-receipt-committee`,
        payload
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("تم تحديث لجنة الاستلام الابتدائي بنجاح");
      if (onSuccess) onSuccess();
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const onSubmit = async (data) => {
    try {
      setIsSubmitting(true);
      mutation.mutate(data);
      setIsSubmitting(false);
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
      setIsSubmitting(false);
    }
  };

  const statusValue = watch('status');
  const currentStatus = statusOptions.find(o => o.value === statusValue);

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-bold text-gray-800 mb-6">لجنة الاستلام الابتدائي</h3>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          {/* Status */}
          <div>
            <label className="block text-sm font-medium text-gray-800 mb-2">
              حالة اللجنة <span className="text-red-500">*</span>
            </label>
            <select
              {...register('status', { required: 'حالة اللجنة مطلوبة' })}
              className="w-full border rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-primary-600"
            >
              {statusOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {errors.status && <p className="text-red-500 text-sm mt-1">{errors.status.message}</p>}
          </div>

          {/* Date */}
          <div>
            <label className="block text-sm font-medium text-gray-800 mb-2">
              تاريخ الاجتماع
            </label>
            <input
              type="date"
              {...register('date')}
              className="w-full border rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-primary-600"
            />
          </div>
        </div>

        {/* Members */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-800 mb-2">
            أعضاء اللجنة (اسم العضو، ...)
          </label>
          <textarea
            {...register('members')}
            placeholder="أدخل أسماء أعضاء اللجنة مفصولة بفواصل"
            className="w-full border rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-600"
            rows="3"
          />
        </div>

        {/* Notes */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-800 mb-2">
            ملاحظات
          </label>
          <textarea
            {...register('notes')}
            placeholder="أضف ملاحظاتك حول اللجنة..."
            className="w-full border rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-600"
            rows="3"
          />
        </div>

        {/* Status Indicator */}
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-sm text-green-900 font-semibold">
            الحالة الحالية: <span className="ml-2">{currentStatus?.label || 'غير محدد'}</span>
          </p>
        </div>

        {/* Buttons */}
        <div className="flex gap-3 justify-end">
          <Button
            type="submit"
            disabled={mutation.isPending}
            variant="primary"
          >
            {mutation.isPending ? "جاري الحفظ..." : "حفظ اللجنة"}
          </Button>
        </div>
      </form>
    </div>
  );
}
