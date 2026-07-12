// src/components/pages/Contracts/VariationOrderModal.jsx
import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import Modal from "../../ui/Modal/Modal"; // adjust path if needed
import Input from "../../ui/Input/Input";
import Button from "../../ui/Button/Button";
import toast from "react-hot-toast";

export default function VariationOrderModal({
  isOpen,
  onClose,
  contract,
  onAddVariationOrder,
  isPending,
}) {
  const [currentValue, setCurrentValue] = useState(0);
  const [difference, setDifference] = useState(0);
  const [type, setType] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm();

  const newValue = watch("newValue");

  // Set current value when contract changes
  useEffect(() => {
    if (contract) {
      const val = contract?.contractValue ?? 0;
      setCurrentValue(val);
    }
  }, [contract]);

  // Calculate difference and type when new value changes
  useEffect(() => {
    if (newValue !== undefined && newValue !== '' && currentValue !== undefined) {
      const parsed = parseFloat(newValue);
      if (!isNaN(parsed)) {
        const diff = parsed - currentValue;
        setDifference(diff);
        setType(diff < 0 ? "decrease" : "increase");
      } else {
        setDifference(0);
        setType("");
      }
    }
  }, [newValue, currentValue]);

  // Reset form when modal opens with new contract
  useEffect(() => {
    if (isOpen) {
      reset({ newValue: "" });
    }
  }, [isOpen, reset]);

  const onSubmit = (data) => {
    const newVal = parseFloat(data.newValue);
    if (isNaN(newVal) || newVal <= 0) {
      toast.error("القيمة الجديدة يجب أن تكون أكبر من صفر");
      return;
    }
    onAddVariationOrder({
      newValue: newVal,
    });
  };

  if (!contract) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="مذكرة خفض/رفع">
      <div className="p-6">
        {/* Contract info summary */}
        <div className="bg-muted p-4 rounded-lg mb-6">
          <h3 className="text-sm font-medium text-muted-foreground mb-2">
            معلومات العقد الحالية
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-xs text-muted-foreground">رقم العقد</span>
              <p className="font-medium">{contract.contractNumber}</p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">القيمة الحالية</span>
              <p className="font-medium text-green-600">
                {currentValue?.toLocaleString()} ج.م
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-4">
            <Input
              label="القيمة الجديدة للعقد"
              {...register("newValue", {
                required: "القيمة الجديدة مطلوبة",
                min: { value: 0, message: "القيمة يجب أن تكون أكبر من صفر" },
              })}
              type="number"
              step="0.01"
              error={errors.newValue}
            />

            {newValue && (
              <div className="bg-primary-50 p-4 rounded-lg border border-primary-100">
                <h4 className="font-medium mb-3 text-primary-700">
                  تفاصيل التغيير
                </h4>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <span className="text-xs text-muted-foreground">النوع</span>
                    <p
                      className={`font-medium ${
                        type === "decrease" ? "text-red-600" : "text-green-600"
                      }`}
                    >
                      {type === "decrease" ? "خفض" : "رفع"}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground">الفرق</span>
                    <p
                      className={`font-medium ${
                        type === "decrease" ? "text-red-600" : "text-green-600"
                      }`}
                    >
                      {Math.abs(difference)?.toLocaleString()} ج.م
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground">
                      القيمة الجديدة
                    </span>
                    <p className="font-medium">
                      {parseFloat(newValue)?.toLocaleString()} ج.م
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-4 mt-6">
            <Button type="submit" disabled={isPending}>
              {isPending ? "جاري الحفظ..." : "حفظ المذكرة"}
            </Button>
            <Button type="button" variant="secondary" onClick={onClose}>
              إلغاء
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}