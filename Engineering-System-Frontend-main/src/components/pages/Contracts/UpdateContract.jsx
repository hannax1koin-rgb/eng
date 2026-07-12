import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useParams, useNavigate } from "react-router";
import Input from "../../ui/Input/Input";
import Button from "../../ui/Button/Button";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getContract, updateContract } from "../../../api/contractAPI";
import { getCompanies } from "../../../api/companyAPI";
import { getProjects } from "../../../api/projectApi";
import { getUnitsTree } from "../../../api/organizationUnitsAPI";
import toast from "react-hot-toast";
import PageTitle from "../../ui/PageTitle/PageTitle";
import AppSelect from "../../ui/AppSelect/AppSelect";
import Loading from "../../common/Loading/Loading";
import {
  getFirstOrganizationalUnit,
  getLastOrganizationalUnit,
} from "../../../utils/organizationalUnitDisplay";

// Define the logical order of stages
const CONTRACT_STAGES = [
  "draft",
  "approved",
  "active",
  "material_allocation_closed",
  "completed",
];

const NEXT_STAGE_MAP = {
  draft: "approved",
  approved: "active",
  active: "material_allocation_closed",
  "material_allocation_closed": "completed",
  completed: null, // no next stage
  suspended: null,
  terminated: null,
};

export default function UpdateContract() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm();

  const [selectedMainUnit, setSelectedMainUnit] = useState(null);
  const [selectedSubUnit, setSelectedSubUnit] = useState(null);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);

  // Fetch contract data
  const { data: contract, isLoading } = useQuery({
    queryKey: ["contract", id],
    queryFn: () => getContract(id),
    enabled: !!id,
  });

    // Fetch data for dropdowns
  const { data: companies } = useQuery({
    queryKey: ["companies-dropdown"],
    queryFn: () => getCompanies({ limit: 100 }),
  });

  const { data: projects } = useQuery({
    queryKey: ["projects-dropdown"],
    queryFn: () => getProjects({ limit: 100 }),
  });

  const { data: organizationalUnits } = useQuery({
    queryKey: ["organizational-units-dropdown"],
    queryFn: () => getUnitsTree(),
  });

  const currentStatus = contract?.data?.status || "draft";

  // Mutations
  const updateMutation = useMutation({
    mutationFn: (data) => updateContract(id, data),
    onSuccess: () => {
      toast.success("تم تحديث العقد بنجاح!");
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
      queryClient.invalidateQueries({ queryKey: ["contract", id] });
    },
    onError: (error) => {
      toast.error("حدث خطأ أثناء تحديث العقد");
    },
  });

  const advanceStageMutation = useMutation({
    mutationFn: () => {
      const nextStage = NEXT_STAGE_MAP[currentStatus];
      if (!nextStage) throw new Error("لا يوجد مرحلة تالية");
      return updateContract(id, { status: nextStage });
    },
    onSuccess: () => {
      toast.success(`تم نقل العقد إلى المرحلة: ${NEXT_STAGE_MAP[currentStatus]}`);
      queryClient.invalidateQueries({ queryKey: ["contract", id] });
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
    },
    onError: (error) => {
      toast.error(error.message || "فشل في الانتقال إلى المرحلة التالية");
    },
  });

  // Populate form when contract data is loaded
  useEffect(() => {
    if (contract?.data) {
      const data = contract.data;

      setValue("contractName", data.contractName);
      setValue("contractNumber", data.contractNumber);
      setValue("contractValue", data.contractValue);
      setValue("securityApprovalCode", data.securityApprovalCode);
      setValue("endDate", data.endDate ? data.endDate.split("T")[0] : "");
      setValue("subUnit", data.subUnit);

      if (data.project) {
        setSelectedProject({
          value: data.project._id || data.project,
          label: data.projectName || data.project.name,
          data: data.project,
        });
      }

      if (data.company) {
        setSelectedCompany({
          value: data.company._id || data.company,
          label: data.companyName || data.company.companyName,
          data: data.company,
        });
      }

      if (data.organizationalUnit && data.organizationalUnit.length > 0) {
        const firstUnit = getFirstOrganizationalUnit(data.organizationalUnit);
        const lastUnit = getLastOrganizationalUnit(data.organizationalUnit);
        setSelectedMainUnit({
          value: firstUnit._id || firstUnit,
          label: firstUnit.name || firstUnit,
        });

        if (lastUnit) {
          setSelectedSubUnit({
            value: lastUnit._id || lastUnit,
            label: lastUnit.name || lastUnit,
          });
        }
      }
    }
  }, [contract, setValue]);

  const onSubmit = (data) => {
    try {
      if (!selectedProject) {
      toast.error("يجب اختيار المشروع");
      return;
    }
    if (!selectedCompany) {
      toast.error("يجب اختيار الشركة");
      return;
    }
    const formData = new FormData();

    formData.append("contractNumber", data.contractNumber || "");
    formData.append("contractName", data.contractName || "");
    formData.append("contractValue", data.contractValue || "");
    formData.append("securityApprovalCode", data.securityApprovalCode || "");
    formData.append("endDate", data.endDate || "");
    formData.append("subUnit", data.subUnit || "");

    if (selectedProject) {
      formData.append("project", selectedProject.value);
      formData.append("projectName", selectedProject.data?.name || selectedProject.label);
      formData.append("projectCode", selectedProject.data?.code || "");
    }

    if (selectedCompany) {
      formData.append("company", selectedCompany.value);
      formData.append("companyName", selectedCompany.data?.companyName || selectedCompany.label);
    }

    const orgUnits = [];
    if (selectedMainUnit) orgUnits.push(selectedMainUnit.value);
    if (selectedSubUnit) orgUnits.push(selectedSubUnit.value);
    formData.append("organizationalUnit", JSON.stringify(orgUnits));

    updateMutation.mutate(formData);
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  const handleAdvanceStage = () => {
    const next = NEXT_STAGE_MAP[currentStatus];
    if (!next) {
      toast.error("لا يمكن الانتقال لمرحلة تالية");
      return;
    }

    if (
      window.confirm(
        `هل أنت متأكد من نقل العقد من "${currentStatus}" إلى "${next}"؟`
      )
    ) {
      advanceStageMutation.mutate();
    }
  };

  // UI labels for status (Arabic)
  const statusLabels = {
    draft: "مسودة",
    approved: "تمت الموافقة",
    active: "نشط",
    material_allocation_closed: "انتهت تسكين الخامات",
    completed: "مكتمل",
    suspended: "موقوف",
    terminated: "ملغى",
  };

  const companyOptions = companies?.data?.map((company) => ({
    value: company._id,
    label: company.companyName,
    data: company,
  })) || [];

  const projectOptions = projects?.data?.map((project) => ({
    value: project._id,
    label: project.name,
    data: project,
  })) || [];

  const mainUnitOptions = organizationalUnits?.data?.map((unit) => ({
    value: unit._id,
    label: unit.name,
    data: unit,
  })) || [];

  const subUnitOptions = organizationalUnits?.data?.map((unit) => ({
    value: unit._id,
    label: unit.name,
    data: unit,
  })) || [];

  if (isLoading) return <Loading />;

  return (
    <>
      <section>
        <div className="mb-4">
          <PageTitle title="تحديث العقد" />
        </div>

        {/* Current Status Display */}
        <div className="mb-6 p-4 bg-gray-50 border border-gray-200 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-sm text-gray-600">حالة العقد الحالية:</span>
              <span className="ml-2 font-bold text-lg">
                {statusLabels[currentStatus] || currentStatus}
              </span>
            </div>

            {NEXT_STAGE_MAP[currentStatus] && (
              <Button
                type="button"
                onClick={handleAdvanceStage}
                disabled={advanceStageMutation.isPending}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                {advanceStageMutation.isPending
                  ? "جاري الانتقال..."
                  : `الانتقال إلى ${statusLabels[NEXT_STAGE_MAP[currentStatus]]}`}
              </Button>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 border-b pb-2 mb-2">
            <div>
              <AppSelect
                label="الوحدة الرئيسية"
                options={mainUnitOptions}
                value={selectedMainUnit}
                onChange={setSelectedMainUnit}
                placeholder="اختر الوحدة الرئيسية"
              />
            </div>

            <div>
              <AppSelect
                label="الوحدة الفرعية"
                options={subUnitOptions}
                value={selectedSubUnit}
                onChange={setSelectedSubUnit}
                placeholder="اختر الوحدة الفرعية"
              />
            </div>

            <div>
              <AppSelect
                label="اسم الشركة"
                options={companyOptions}
                value={selectedCompany}
                onChange={setSelectedCompany}
                placeholder="اختر الشركة"
              />
            </div>

            <div>
              <AppSelect
                label="اسم المشروع"
                options={projectOptions}
                value={selectedProject}
                onChange={setSelectedProject}
                placeholder="اختر المشروع"
              />
            </div>

            <div>
              <Input
                label="اسم العقد"
                {...register("contractName", { required: "اسم العقد مطلوب" })}
                type="text"
                error={errors.contractName}
              />
            </div>

            <div>
              <Input
                label="رقم العقد"
                {...register("contractNumber", { required: "رقم العقد مطلوب" })}
                type="text"
                error={errors.contractNumber}
              />
            </div>

            <div>
              <Input
                label="رقم اللجنة"
                {...register("securityApprovalCode", {
                  required: "رقم اللجنة مطلوب",
                })}
                type="text"
                error={errors.securityApprovalCode}
              />
            </div>

            <div>
              <Input
                label="قيمة العقد"
                {...register("contractValue", {
                  required: "قيمة العقد مطلوبة",
                  min: { value: 0, message: "القيمة يجب أن تكون أكبر من صفر" },
                })}
                type="number"
                error={errors.contractValue}
              />
            </div>

            <div>
              <Input
                label="تاريخ انتهاء العقد"
                {...register("endDate")}
                type="date"
                error={errors.endDate}
              />
            </div>
            <div>
              <Input
                label="التمام الفرعي"
                {...register("subUnit")}
                type="text"
                error={errors.subUnit}
              />
            </div>
          </div>

          <div className="mt-6 flex gap-4">
            <Button type="submit" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? "جاري التحديث..." : "تحديث العقد"}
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
      </section>
    </>
  );
}
