import React from "react";
import { useForm } from "react-hook-form";
import FileInput from "../../ui/FileInput/FileInput";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import Button from "../../ui/Button/Button";
import Loading from "../../common/Loading/Loading";
import { updateSecurityApprovalFile } from "../../../api/projectApi";

export default function SecurityApprovalFileForm({ projectID, onClose }) {
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset } = useForm({
    defaultValues: {
      file: [],
    },
  });
  const handleClose = () => {
    reset();
    onClose();
  };
  /* mutation */
  const {
    mutate: updateSecurityApprovalFileMutate,
    isPending: updateSecurityApprovalFileIsPending,
  } = useMutation({
    mutationFn: updateSecurityApprovalFile,
    onSuccess: () => {
      toast.success("تم تحديث ملف تصديق الامانة بنجاح");
      queryClient.invalidateQueries(["project", projectID]);
      handleClose();
    },
    onError: (e) => {
      toast.error("حدث خطأ");
    },
  });
  const onSubmit = async (data) => {
    try {
      const formData = new FormData();
      if (data.file?.[0]) {
        formData.append("file", data.file[0]);
      }
      updateSecurityApprovalFileMutate({ id: projectID, formData });
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };
  const isLoading = updateSecurityApprovalFileIsPending;
  if (isLoading) {
    return <Loading />;
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="col-span-full">
          <FileInput label="ملف تصديق الامانة" id="file" {...register("file")} />
        </div>
        <Button type="submit">اضافة</Button>
      </div>
    </form>
  );
}