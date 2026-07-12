import React from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FaPlus, FaX } from "react-icons/fa6";
import toast from "react-hot-toast";
import Button from "../../ui/Button/Button";
import FileInput from "../../ui/FileInput/FileInput";
import { updateStepAuthenticationRequest } from "../../../api/authenticationRequestAPI";
import { translateError } from "../../../utils/errorTranslator";

export default function StepAuthenticationRequestForm({
  requestId,
  step,
  currentStatus,
  onClose,
}) {
  const queryClient = useQueryClient();
  const isNextStep = step === "next";

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      notes: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "notes",
  });

  const mutation = useMutation({
    mutationFn: (formData) => updateStepAuthenticationRequest(requestId, step, formData),
    onSuccess: () => {
      toast.success("تم تحديث حالة الطلب بنجاح");
      queryClient.invalidateQueries(["authenticationRequest", requestId]);
      onClose();
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const onSubmit = (data) => {
    try {
      const formData = new FormData();
      if (data.attachment && data.attachment[0]) {
        formData.append("requestAttachment", data.attachment[0]);
      }
      data.notes.forEach((note, idx) => {
        if (note.note) formData.append("notes", note.note);
      });
      mutation.mutate(formData);
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <FileInput
          label="مرفق (اختياري)"
          id="attachment"
          {...register("attachment")}
          accept=".pdf,.jpg,.jpeg,.png"
        />
      </div>

      {fields.map((field, index) => (
        <div key={field.id} className="mb-4">
          <label className="block mb-2 text-sm font-medium">ملاحظة {index + 1}</label>
          <div className="flex gap-2">
            <textarea
              {...register(`notes.${index}.note`, { required: "الملاحظة مطلوبة" })}
              rows={2}
              className="w-full p-2 border border-gray-300 rounded resize-none"
              placeholder="اكتب الملاحظة هنا..."
            />
            {fields.length > 1 && (
              <button
                type="button"
                onClick={() => remove(index)}
                className="px-3 py-2 bg-red-500 text-white rounded hover:bg-red-600"
              >
                <FaX />
              </button>
            )}
          </div>
          {errors.notes?.[index]?.note && (
            <p className="text-red-500 text-sm mt-1">{errors.notes[index].note.message}</p>
          )}
        </div>
      ))}

      <div className="flex justify-between items-center">
        <Button type="button" variant="secondary" icon={<FaPlus />} onClick={() => append({ note: "" })}>
          إضافة ملاحظة
        </Button>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "جاري..." : isNextStep ? "رفع للمرحلة التالية" : "إعادة للاستيفاء"}
          </Button>
        </div>
      </div>
    </form>
  );
}