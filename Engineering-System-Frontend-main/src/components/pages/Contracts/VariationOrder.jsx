import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router";
import { getContract, createVariationOrder } from "../../../api/contractAPI";
import Input from "../../ui/Input/Input";
import Button from "../../ui/Button/Button";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Loading from "../../common/Loading/Loading";
import toast from "react-hot-toast";

export default function VariationOrder() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [currentValue, setCurrentValue] = useState(0);
  const [difference, setDifference] = useState(0);
  const [type, setType] = useState('');

  const { register, handleSubmit, watch, formState: { errors }, reset } = useForm();

  const newValue = watch("newValue");

  // Fetch contract data
  const { data: contract, isLoading } = useQuery({
    queryKey: ["contract", id],
    queryFn: () => getContract(id),
    enabled: !!id,
  });

  // Set current value when contract data is loaded
  useEffect(() => {
    if (contract?.data?.contractValue) {
      setCurrentValue(contract.data.contractValue);
    }
  }, [contract]);

  // Calculate difference when new value changes
  useEffect(() => {
    if (newValue && currentValue) {
      const diff = parseFloat(newValue) - currentValue;
      setDifference(diff);
      setType(diff < 0 ? 'decrease' : 'increase');
    }
  }, [newValue, currentValue]);

  const mutation = useMutation({
    mutationFn: (data) => createVariationOrder(id, data),
    onSuccess: () => {
      toast.success("تم إضافة مذكرة الخفض/الرفع بنجاح!");
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
      queryClient.invalidateQueries({ queryKey: ["contract", id] });
      navigate("/contracts");
    },
    onError: (error) => {
      toast.error("حدث خطأ أثناء إضافة المذكرة");
    },
  });

  const onSubmit = (data) => {
    const newVal = parseFloat(data.newValue);
    if (isNaN(newVal) || newVal <= 0) {
      toast.error("القيمة الجديدة يجب أن تكون أكبر من صفر");
      return;
    }
    const variationData = {
      newValue: newVal,
      // Removed memoNumber and notes as per requirements
    };

    mutation.mutate(variationData);
  };

  if (isLoading) return <Loading />;

  const data = contract?.data;

  if (!data) {
    return (
      <div className="flex items-center justify-center h-40">
        <span className="text-muted-foreground">العقد غير موجود</span>
      </div>
    );
  }

  return (
    <>
      <div className="mb-4">
        <PageTitle title={`مذكرة خفض/رفع للعقد: ${data.contractName}`} />
      </div>

      <div className="max-w-2xl mx-auto">
        <div className="bg-card p-6 rounded-lg border mb-6">
          <h3 className="text-lg font-semibold mb-4">معلومات العقد الحالية</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <span className="text-sm text-muted-foreground">رقم العقد:</span>
              <p className="font-medium">{data.contractNumber}</p>
            </div>
            <div>
              <span className="text-sm text-muted-foreground">القيمة الحالية:</span>
              <p className="font-medium text-green-600">{currentValue?.toLocaleString()} ج.م</p>
            </div>
          </div>
        </div>

        <div className="bg-card p-6 rounded-lg border">
          <h3 className="text-lg font-semibold mb-4">إدخال القيمة الجديدة</h3>

          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="space-y-4">
              <div>
                <Input
                  label="القيمة الجديدة للعقد"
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

              {/* Removed memoNumber and notes fields as per requirements */}
            </div>

            <div className="mt-6 flex gap-4">
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? "جاري الحفظ..." : "حفظ المذكرة"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate("/contracts")}
              >
                إلغاء
              </Button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}