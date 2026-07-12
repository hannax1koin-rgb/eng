import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import Modal from "../../ui/Modal/Modal";
import { updateAuthenticationRequestUnits } from "../../../api/authenticationRequestAPI";
import { translateError } from "../../../utils/errorTranslator";

const UnitModal = ({ isOpen, onClose, request, onUpdateUnits, isPending }) => {
  const queryClient = useQueryClient();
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

  useEffect(() => {
    if (request) {
      reset({
        mainUnit: request.mainUnit || "",
        subUnit: request.subUnit || "",
      });
    }
  }, [request, reset]);

  const mutation = useMutation({
    mutationFn: (data) => updateAuthenticationRequestUnits(request._id, data),
    onSuccess: () => {
      toast.success("تم تحديث التمام بنجاح");
      queryClient.invalidateQueries(["authenticationRequest", request._id]);
      onClose();
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const onSubmit = (data) => {
    try {
      mutation.mutate(data);
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="تعديل التمام" size="md">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="التمام الرئيسي"
          {...register("mainUnit")}
          error={errors.mainUnit?.message}
          placeholder="أدخل التمام الرئيسي"
        />
        <Input
          label="التمام الفرعي"
          {...register("subUnit")}
          error={errors.subUnit?.message}
          placeholder="أدخل التمام الفرعي"
        />

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="secondary" onClick={onClose} disabled={mutation.isPending}>
            إلغاء
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "جاري الحفظ..." : "حفظ"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default UnitModal;