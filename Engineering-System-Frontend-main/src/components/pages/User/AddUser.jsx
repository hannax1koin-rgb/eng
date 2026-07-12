import { useMutation, useQueryClient } from "@tanstack/react-query";
import React from "react";
import { useNavigate } from "react-router";
import toast from "react-hot-toast";
import { createUser } from "../../../api/userAPI";
import PageTitle from "../../ui/PageTitle/PageTitle";
import UserForm from "./UserForm";

export default function AddUser() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const mutation = useMutation({
    mutationFn: createUser,
    onSuccess: () => {
      toast.success("تم إضافة المستخدم بنجاح");
      queryClient.invalidateQueries({ queryKey: ["users"] });
      navigate("/users");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "حدث خطأ أثناء إضافة المستخدم");
    },
  });

  return (
    <section>
      <div className="mb-4 w-fit">
        <PageTitle title="إضافة مستخدم جديد" />
      </div>
      <UserForm
        mode="create"
        onSubmit={(payload) => mutation.mutate(payload)}
        submitting={mutation.isPending}
        submitLabel="إضافة المستخدم"
      />
    </section>
  );
}
