import React from "react";
import { useForm } from "react-hook-form";
import Input from "../../ui/Input/Input";
import FileInput from "../../ui/FileInput/FileInput";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createContractPermission,
  updateContractPermission,
} from "../../../api/contractPermissionsAPI";
import toast from "react-hot-toast";
import Button from "../../ui/Button/Button";
import Loading from "../../common/Loading/Loading";

export default function ContractPermissionsForm({
  projectID,
  mode = "create",
  initialData = null,
  onClose,
}) {
  const queryClient = useQueryClient();
  const isUpdateMode = mode === "update";
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    defaultValues: isUpdateMode
      ? {
          value: initialData?.value || "",
          date: new Date(initialData?.date).toISOString().split("T")[0] || "",
          file: [],
        }
      : {
          value: "",
          date: "",
          file: [],
        },
  });
  const handleClose = () => {
    reset();
    onClose();
  };
  /* mutation */
  const {
    mutate: createContractPermissionMutate,
    isPending: createContractPermissionIsPending,
  } = useMutation({
    mutationFn: createContractPerrmission,
    onSuccess: () => {
      toast.success("تم انشاء سماح بالتعاقد بنجاح");
      queryClient.invalidateQueries(["project", projectID]);
      handleClose();
    },
    onError: () => {
      toast.error("حدث خطأ");
    },
  });

  const {
    mutate: updateContractPermissionMutate,
    isPending: updateContractPermissionIsPending,
  } = useMutation({
    mutationFn: updateContractPerrmission,
    onSuccess: () => {
      toast.success("تم تحديث سماح بالتعاقد بنجاح");
      queryClient.invalidateQueries(["project", projectID]);
      handleClose();
    },
    onError: () => {
      toast.error("حدث خطأ");
    },
  });
  const onSubmit = async (data) => {
    try {
      const formData = new FormData();
      formData.append("value", data.value);
      formData.append("date", data.date);
      if (data.file?.[0]) {
        formData.append("file", data.file[0]);
      }
      if (isUpdateMode) {
        updateContractPermissionMutate({
          projectID: projectID,
          contractID: initialData._id,
          formData,
        });
      } else {
        createContractPermissionMutate({ id: projectID, formData });
      }
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };
  const isLoading =
    createContractPermissionIsPending || updateContractPermissionIsPending;
  if (isLoading) {
    return <Loading />;
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          type="number"
          rules={{ required: "هذا الحقل مطلوب" }}
          label="قيمة التسميح بالتعاقد"
          {...register("value", {
            required: "هذا الحقل مطلوب",
            min: {
              value: 0,
              message: "لا يمكن ان يكون قيمة التسميح بالتعاقد اقل من صفر",
            },
            valueAsNumber: true,
            validate: (v) =>
              v === undefined || v === null || !isNaN(v) || "يجب إدخال رقم صحيح",
          })}
          error={errors.value}
        />
        <Input
          type="date"
          rules={{ required: "هذا الحقل مطلوب" }}
          label="تاريخ التسميح بالتعاقد"
          {...register("date", {
            required: "هذا الحقل مطلوب",
          })}
          error={errors.date}
        />
        <div className="col-span-full">
          <FileInput label="ملف التسميح بالتعاقد" id="file" {...register("file")} />
        </div>
        <Button type="submit">{isUpdateMode ? "تعديل" : "اضافة"}</Button>
      </div>
    </form>
  );
}
