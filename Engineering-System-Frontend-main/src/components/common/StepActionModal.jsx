import React from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { FaPlus } from "react-icons/fa";
import { FaX } from "react-icons/fa6";
import Button from "../ui/Button/Button";
import FileInput from "../ui/FileInput/FileInput";
import Modal from "../ui/Modal/Modal";

export default function StepActionModal({
  isOpen,
  onClose,
  title,
  submitLabel,
  fileLabel = "مرفق",
  requireFile = false,
  isSubmitting = false,
  onSubmit,
}) {
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      notes: [{ note: "" }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "notes",
  });

  const handleClose = () => {
    reset();
    onClose?.();
  };

  const submit = (data) => {
    const payload = {
      attachment: data.attachment?.[0] || null,
      notes: (data.notes || []).map((n) => n.note).filter(Boolean),
    };

    onSubmit?.(payload, handleClose);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={title}
      size="xl"
      closeOnOverlayClick={false}
    >
      <form onSubmit={handleSubmit(submit)} className="space-y-4">
        <div>
          <FileInput
            label={fileLabel}
            id="attachment"
            {...register("attachment", {
              required: requireFile ? "هذا الحقل مطلوب" : false,
            })}
            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xlsx"
          />
          {errors?.attachment && (
            <p className="text-red-500 text-sm mt-2">{errors.attachment.message}</p>
          )}
        </div>

        {fields.map((field, index) => (
          <div key={field.id}>
            <label htmlFor={`notes.${index}.note`} className="block mb-2 text-sm font-medium">
              ملاحظة {index + 1}
            </label>
            <div className="flex gap-2">
              <textarea
                id={`notes.${index}.note`}
                {...register(`notes.${index}.note`)}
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
          </div>
        ))}

        <div className="flex justify-between items-center">
          <Button
            type="button"
            variant="secondary"
            icon={<FaPlus />}
            onClick={() => append({ note: "" })}
          >
            إضافة ملاحظة
          </Button>

          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={handleClose}>
              إلغاء
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "جاري..." : submitLabel}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
