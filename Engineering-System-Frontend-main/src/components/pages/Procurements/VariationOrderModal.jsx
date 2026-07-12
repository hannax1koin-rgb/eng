import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createProcurementVariation } from "../../../api/procurementsAPI";
import Input from "../../ui/Input/Input";
import Button from "../../ui/Button/Button";
import Modal from "../../ui/Modal/Modal";
import toast from "react-hot-toast";

export default function VariationOrderModal({
  isOpen,
  onClose,
  procurement,
  onSuccess
}) {
  const { register, handleSubmit, watch, formState: { errors }, reset } = useForm();
  const queryClient = useQueryClient();

  const [currentValue, setCurrentValue] = useState(0);
  const [difference, setDifference] = useState(0);
  const [type, setType] = useState('');

  const newValue = watch("newValue");

  // Set current value when modal opens and procurement is available
  useEffect(() => {
    if (procurement) {
      const val = procurement?.value ?? 0;
      setCurrentValue(val);
      reset({ newValue: val });
    }
  }, [procurement, reset]);

  // Calculate difference when new value changes
  useEffect(() => {
    if (newValue !== undefined && newValue !== '' && currentValue !== undefined) {
      const parsed = parseFloat(newValue);
      if (!isNaN(parsed)) {
        const diff = parsed - currentValue;
        setDifference(diff);
        setType(diff < 0 ? 'decrease' : 'increase');
      } else {
        setDifference(0);
        setType('');
      }
    }
  }, [newValue, currentValue]);

  const mutation = useMutation({
    mutationFn: (data) => createProcurementVariation(procurement._id, data),
    onSuccess: () => {
      toast.success("تم إضافة مذكرة الخفض/الرفع بنجاح!");
      queryClient.invalidateQueries({ queryKey: ["procurements"] });
      if (onSuccess) onSuccess();
      onClose();
    },
    onError: (error) => {
      toast.error("حدث خطأ أثناء إضافة المذكرة");
    },
  });

  const onSubmit = (data) => {
    try {
      const newVal = parseFloat(data.newValue);
      const prevVal = currentValue;

      if (isNaN(newVal) || newVal <= 0) {
        toast.error("القيمة الجديدة يجب أن تكون أكبر من صفر");
        return;
      }

      // Prepare the required fields for the backend
      const variationData = {
        type: newVal >= prevVal ? 'increase' : 'decrease',
        previousValue: prevVal,
        newValue: newVal,
      };

      mutation.mutate(variationData);
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  if (!isOpen || !procurement) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`مذكرة خفض/رفع لطلب التوريد: ${procurement.name}`}
      size="lg"
    >
      <div className="space-y-6">
        <div className="bg-card p-4 rounded-lg border">
          <h3 className="text-lg font-semibold mb-2">معلومات طلب التوريد الحالي</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <span className="text-sm text-muted-foreground">الاسم:</span>
              <p className="font-medium">{procurement.name}</p>
            </div>
            <div>
              <span className="text-sm text-muted-foreground">القيمة الحالية:</span>
              <p className="font-medium text-green-600">{currentValue?.toLocaleString()} ج.م</p>
            </div>
            <div>
              <span className="text-sm text-muted-foreground">نوع التوريد:</span>
              <p className="font-medium">
                {procurement.procurementType === 'متنوع' ? procurement.name : procurement.procurementType}
              </p>
            </div>
            <div>
              <span className="text-sm text-muted-foreground">الشركة:</span>
              <p className="font-medium">{procurement.company?.companyName || "-"}</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Input
              label="القيمة الجديدة لطلب التوريد"
              {...register("newValue", {
                required: "القيمة الجديدة مطلوبة",
                min: { value: 0, message: "القيمة يجب أن تكون أكبر من صفر" }
              })}
              type="number"
              step="0.01"
              error={errors.newValue}
            />
          </div>

          {newValue && (
            <div className="bg-muted p-4 rounded-lg">
              <h4 className="font-medium mb-2">تفاصيل التغيير</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <span className="text-sm text-muted-foreground">النوع:</span>
                  <p className={`font-medium ${type === 'decrease' ? 'text-red-600' : 'text-green-600'}`}>
                    {type === 'decrease' ? 'خفض' : 'رفع'}
                  </p>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">الفرق:</span>
                  <p className={`font-medium ${type === 'decrease' ? 'text-red-600' : 'text-green-600'}`}>
                    {Math.abs(difference)?.toLocaleString()} ج.م
                  </p>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">القيمة الجديدة:</span>
                  <p className="font-medium">{parseFloat(newValue)?.toLocaleString()} ج.م</p>
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-4 justify-end">
            <Button 
              type="submit" 
              disabled={mutation.isPending}
              className="bg-primary hover:bg-primary/90 text-white"
            >
              {mutation.isPending ? "جاري الحفظ..." : "حفظ المذكرة"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
            >
              إلغاء
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}