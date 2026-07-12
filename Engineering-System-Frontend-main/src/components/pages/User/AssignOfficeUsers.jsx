import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getUsers, updateUser } from "../../../api/userAPI";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import Loading from "../../common/Loading/Loading";
import toast from "react-hot-toast";
import { translateError } from "../../../utils/errorTranslator";
import { BiArrowBack, BiSave } from "react-icons/bi";
import { useNavigate } from "react-router";
import AppSelect from "../../ui/AppSelect/AppSelect";

const OFFICE_OPTIONS = [
  { value: "follow_up", label: "مكتب المتابعة" },
  { value: "boq_branch", label: "فرع المقايسات" },
  { value: "publishing", label: "مكتب النشر" },
  { value: "contracts", label: "مكتب العقود" },
  { value: "supplies", label: "مكتب التوريدات" },
  { value: "purchasing", label: "مكتب المشتريات" },
  { value: "maintenance", label: "مكتب الصيانة" },
  { value: "budget", label: "مكتب الميزانية" },
  { value: "accounts", label: "مكتب الحسابات" },
];

const ROLE_OPTIONS = [
  { value: "Employee", label: "موظف" },
  { value: "Manager", label: "مدير" },
];

export default function AssignOfficeUsers() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [editingUsers, setEditingUsers] = useState({});

  const { data: res, isLoading } = useQuery({
    queryKey: ["users-assign-office", page, search],
    queryFn: () => getUsers({
      page,
      limit: 100, 
      search,
      filters: JSON.stringify({
        role: { mode: "in", value: ["Employee", "Manager"] }
      })
    })
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateUser({ id, data }),
    onSuccess: () => {
      toast.success("تم تحديث المستخدم بنجاح");
      queryClient.invalidateQueries(["users-assign-office"]);
    },
    onError: (err) => {
      toast.error(translateError(err) || "فشل التحديث");
    }
  });

  const handleEditChange = (id, field, value) => {
    setEditingUsers(prev => ({
      ...prev,
      [id]: {
        ...prev[id],
        [field]: value
      }
    }));
  };

  const handleSave = (user) => {
    const edits = editingUsers[user._id];
    if (!edits) return;
    
    const role = edits.role || user.role;
    const office = edits.office || user.office;

    if (!office && role === "Employee") {
      toast.error("يجب اختيار المكتب للموظف");
      return;
    }

    updateMutation.mutate({
      id: user._id,
      data: { role, office }
    });
    
    setEditingUsers(prev => {
      const newState = { ...prev };
      delete newState[user._id];
      return newState;
    });
  };

  if (isLoading) return <Loading />;

  const users = res?.data || [];

  return (
    <div className="p-4 space-y-6">
      <div className="flex items-center gap-4 border-b pb-4">
        <button 
          onClick={() => navigate("/users")}
          className="p-2 hover:bg-gray-100 rounded-full transition-colors"
        >
          <BiArrowBack className="w-6 h-6 text-gray-600 rotate-180" />
        </button>
        <PageTitle title="تعيين المكاتب للموظفين" subTitle="تعيين دور (مدير/موظف) واختيار المكتب المناسب" />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <div className="mb-4">
          <input 
            type="text" 
            placeholder="بحث بالاسم..." 
            className="w-full md:w-1/3 p-2 border rounded-md"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="p-3 font-bold text-gray-700">الاسم</th>
                <th className="p-3 font-bold text-gray-700">الوحدة التابع لها</th>
                <th className="p-3 font-bold text-gray-700">الدور الحالي</th>
                <th className="p-3 font-bold text-gray-700 w-1/4">تعديل الدور</th>
                <th className="p-3 font-bold text-gray-700 w-1/4">تعديل المكتب</th>
                <th className="p-3 font-bold text-gray-700 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {users.length > 0 ? users.map((user) => {
                const edits = editingUsers[user._id] || {};
                const currentRole = edits.role || user.role;
                const currentOffice = edits.office || user.office;
                const isModified = !!editingUsers[user._id];

                return (
                  <tr key={user._id} className="border-b border-gray-100 hover:bg-gray-50/50">
                    <td className="p-3">{user.fullNameArabic}</td>
                    <td className="p-3">{user.organizationalUnit?.name || "-"}</td>
                    <td className="p-3">
                      <span className={`px-2 py-1 rounded text-xs ${user.role === 'Manager' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'}`}>
                        {user.role === 'Manager' ? 'مدير' : 'موظف'}
                      </span>
                    </td>
                    <td className="p-3">
                      <AppSelect
                        options={ROLE_OPTIONS}
                        value={ROLE_OPTIONS.find(o => o.value === currentRole)}
                        onChange={(selected) => handleEditChange(user._id, "role", selected?.value)}
                        placeholder="اختر الدور"
                        isSearchable={false}
                      />
                    </td>
                    <td className="p-3">
                      <AppSelect
                        options={OFFICE_OPTIONS}
                        value={OFFICE_OPTIONS.find(o => o.value === currentOffice)}
                        onChange={(selected) => handleEditChange(user._id, "office", selected?.value)}
                        placeholder="اختر المكتب"
                        isSearchable={false}
                        isDisabled={currentRole !== "Employee" && currentRole !== "Manager"}
                      />
                    </td>
                    <td className="p-3 text-center">
                      <Button 
                        size="sm" 
                        variant={isModified ? "primary" : "secondary"}
                        disabled={!isModified || updateMutation.isPending}
                        onClick={() => handleSave(user)}
                        icon={<BiSave />}
                      >
                        حفظ
                      </Button>
                    </td>
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-gray-500">لا يوجد مستخدمين (مدير/موظف) مطابقين للبحث</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
