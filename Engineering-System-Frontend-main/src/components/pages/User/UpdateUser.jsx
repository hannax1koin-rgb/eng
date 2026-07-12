import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React from "react";
import { useNavigate, useParams } from "react-router";
import toast from "react-hot-toast";
import { getUser, updateUser } from "../../../api/userAPI";
import Loading from "../../common/Loading/Loading";
import PageTitle from "../../ui/PageTitle/PageTitle";
import UserForm from "./UserForm";

export default function UpdateUser() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: user, isLoading } = useQuery({
    queryKey: ["user", id],
    queryFn: () => getUser({ id }),
    select: (res) => res.data,
    enabled: !!id,
  });

  const mutation = useMutation({
    mutationKey: ["updateUser", id],
    mutationFn: (payload) => updateUser({ id, data: payload }),
    onSuccess: () => {
      toast.success("تم تعديل المستخدم بنجاح");
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["user", id] });
      navigate("/users");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "حدث خطأ أثناء تعديل المستخدم");
    },
  });

  if (isLoading) return <Loading />;

  return (
    <section>
      <div className="mb-4 w-fit">
        <PageTitle title="تعديل المستخدم" subTitle={user?.fullNameArabic || user?.username} />
      </div>
      <UserForm
        mode="edit"
        initialUser={user}
        onSubmit={(payload) => mutation.mutate(payload)}
        submitting={mutation.isPending}
        submitLabel="حفظ التعديل"
      />
    </section>
  );
}
