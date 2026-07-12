import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { FaTimes } from "react-icons/fa";
import toast from "react-hot-toast";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";

const UnitModal = ({ isOpen, onClose, procurement, onUpdateUnits, isPending }) => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      mainUnit: "",
      subUnit: "",
    },
  });

  // Update form when procurement changes
  useEffect(() => {
    if (procurement) {
      reset({
        mainUnit: procurement.mainUnit || "",
        subUnit: procurement.subUnit || "",
      });
    }
  }, [procurement, reset]);

  if (!isOpen || !procurement) return null;

  const onSubmit = (data) => {
    try {
      onUpdateUnits(data);
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">تعديل التمام</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <FaTimes className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Main Unit */}
          <Input
            label="التمام الرئيسي"
            {...register("mainUnit")}
            error={errors.mainUnit?.message}
          />

          {/* Sub Unit */}
          <Input
            label="التمام الفرعي"
            {...register("subUnit")}
            error={errors.subUnit?.message}
          />

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="secondary" onClick={onClose}>
              إلغاء
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "جاري الحفظ..." : "حفظ"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UnitModal;