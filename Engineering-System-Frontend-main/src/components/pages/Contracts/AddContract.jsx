import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import Input from "../../ui/Input/Input";
import FileInput from "../../ui/FileInput/FileInput";
import Button from "../../ui/Button/Button";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createContract } from "../../../api/contractAPI";
import { getCompanies } from "../../../api/companyAPI";
import { getProjects } from "../../../api/projectApi";
import { getUnitsTree } from "../../../api/organizationUnitsAPI";
import { getBillOfQuantitiesOptions } from "../../../api/billOfQuantitieAPI";
import toast from "react-hot-toast";
import PageTitle from "../../ui/PageTitle/PageTitle";
import AppSelect from "../../ui/AppSelect/AppSelect";
import { useAuth } from "../../../hooks/useAuth";
import useFormPersistence from "../../../hooks/useFormPersistence";
import {
  getFirstOrganizationalUnit,
  getLastOrganizationalUnit,
} from "../../../utils/organizationalUnitDisplay";

export default function AddContract() {
  const { user } = useAuth();
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    reset,
  } = useForm();

  // Persist form data
  const { clearStorage } = useFormPersistence("add_contract_form", watch, setValue, "create");

  const [selectedMainUnit, setSelectedMainUnit] = useState(null);
  const [selectedSubUnit, setSelectedSubUnit] = useState(null);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedBOQ, setSelectedBOQ] = useState(null);

  // Check if user can select organizational units (has main unit level permissions)
  // Auto-fill organizational units on page load from user privileges
  useEffect(() => {
    if (user?.organizationalUnit && user?.role !== "SUPER_ADMIN") {
      // Auto-fill main unit from user's organizational unit
      setSelectedMainUnit({
        value: user.organizationalUnit._id || user.organizationalUnit,
        label: user.organizationalUnit.name || user.organizationalUnit,
        data: user.organizationalUnit
      });
    }
  }, [user, setValue]);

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

  const { data: boqs } = useQuery({
    queryKey: ["boqs-dropdown", selectedProject?.value, selectedCompany?.value],
    queryFn: () => getBillOfQuantitiesOptions("", { 
      project: selectedProject?.value,
      company: selectedCompany?.value
    }),
    enabled: !!selectedProject || !!selectedCompany
  });

  useEffect(() => {
    if (selectedBOQ && selectedBOQ.data?.organizationalUnit) {
      const units = selectedBOQ.data.organizationalUnit;
      if (units && units.length > 0) {
        const mainUnit = getFirstOrganizationalUnit(units);
        const mainLabel = mainUnit.name || "الوحدة المحددة";
        setSelectedMainUnit({
          value: mainUnit._id || mainUnit,
          label: mainLabel,
          data: mainUnit
        });

        const subUnitRaw = getLastOrganizationalUnit(units) || mainUnit;
        const subLabel = subUnitRaw.name || mainLabel;
        setSelectedSubUnit({
          value: subUnitRaw._id || subUnitRaw,
          label: subLabel,
          data: subUnitRaw
        });

        setValue("subUnit", selectedBOQ.data?.subUnit || "");
      }
    } else if (user && user.role !== "SUPER_ADMIN" && user.organizationalUnit) {
        const userUnit = user.organizationalUnit;
        setSelectedMainUnit({
          value: userUnit._id || userUnit,
          label: userUnit.name || "الوحدة المحددة",
          data: userUnit
        });
        setSelectedSubUnit({
          value: userUnit._id || userUnit,
          label: userUnit.name || "الوحدة المحددة",
          data: userUnit
        });
    }
  }, [selectedBOQ, setValue, user]);

  const mutation = useMutation({
    mutationFn: createContract,
    onSuccess: () => {
      toast.success("تم إضافة العقد بنجاح!");
      reset();
      clearStorage();
      setSelectedMainUnit(null);
      setSelectedSubUnit(null);
      setSelectedCompany(null);
      setSelectedProject(null);
      setSelectedBOQ(null);
    },
    onError: (error) => {
      toast.error("حدث خطأ أثناء إضافة العقد");
    },
  });

  const onSubmit = (data) => {
    if (!selectedProject) {
      toast.error("يجب اختيار المشروع");
      return;
    }
    if (!selectedCompany) {
      toast.error("يجب اختيار الشركة");
      return;
    }
    const formData = new FormData();

    // Append fields
    formData.append("contractNumber", data.contractNumber || "");
    formData.append("contractName", data.contractName || "");
    formData.append("contractValue", data.contractValue || "");
    formData.append("securityApprovalCode", data.securityApprovalCode || "");
    formData.append("subUnit", data.subUnit || "");

    // Append selected IDs
    if (selectedProject) {
      formData.append("project", selectedProject.value);
      formData.append("projectName", selectedProject.data?.name || selectedProject.label);
      formData.append("projectCode", selectedProject.data?.code || "");
    }
    if (selectedCompany) {
      formData.append("company", selectedCompany.value);
      formData.append("companyName", selectedCompany.data?.companyName || selectedCompany.label);
    }
    if (selectedBOQ) {
      // الباك ينتظر billOfQuantities (وليس billOfQuantitie أو boq)
      formData.append("billOfQuantities", selectedBOQ.value);
    }

    // Remove wrong mainCompletion and subCompletion
    
    // Handle organizational units
    const orgUnits = [];
    if (selectedMainUnit) orgUnits.push(selectedMainUnit.value);
    if (selectedSubUnit) orgUnits.push(selectedSubUnit.value);
    formData.append("organizationalUnit", JSON.stringify(orgUnits));

    // Handle files
    const fileFields = ["consultantPdf"];
    fileFields.forEach((field) => {
      const value = data[field];
      if (value instanceof FileList && value.length > 0) {
        formData.append(field, value[0]);
      }
    });

    // Add default dates
    let today = "";
    try {
      const parsed = new Date();
      const isoDate = parsed.toISOString().split("T")[0];
      if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
        throw new Error("Invalid date");
      }
      today = isoDate;
    } catch {
      toast.error("تعذر إنشاء التاريخ الافتراضي للعقد");
      return;
    }
    formData.append("contractDate", today);
    formData.append("startDate", today);
    formData.append("endDate", data.endDate || today);
    formData.append("contractDuration", "365"); // Default 1 year

    mutation.mutate(formData);
  };

  const companyOptions = companies?.data?.map(company => ({
    value: company._id,
    label: company.companyName,
    data: company
  })) || [];

  const projectOptions = projects?.data?.map(project => ({
    value: project._id,
    label: project.name,
    data: project
  })) || [];

  const mainUnitOptions = organizationalUnits?.data?.map(unit => ({
    value: unit._id,
    label: unit.name,
    data: unit
  })) || [];

  const subUnitOptions = organizationalUnits?.data?.map(unit => ({
    value: unit._id,
    label: unit.name,
    data: unit
  })) || [];



  return (
    <>
      <section>
        <div className="mb-4">
          <PageTitle title="إضافة عقد جديد" />
        </div>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 border-b pb-2 mb-2">
            <div>
              <AppSelect
                label="الوحدة الرئيسية"
                options={mainUnitOptions}
                value={selectedMainUnit}
                onChange={user?.role === "SUPER_ADMIN" && !selectedBOQ ? setSelectedMainUnit : undefined}
                placeholder="اختر الوحدة الرئيسية"
                isDisabled={user?.role !== "SUPER_ADMIN" || !!selectedBOQ}
              />
            </div>
            <div>
              <AppSelect
                label="الوحدة الفرعية"
                options={subUnitOptions}
                value={selectedSubUnit}
                onChange={user?.role === "SUPER_ADMIN" && !selectedBOQ ? setSelectedSubUnit : undefined}
                placeholder="اختر الوحدة الفرعية"
                isDisabled={user?.role !== "SUPER_ADMIN" || !!selectedBOQ}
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
              <AppSelect
                label="المقايسة المرتبطة (اختياري)"
                options={boqs?.map(boq => ({ value: boq._id, label: boq.name, data: boq })) || []}
                value={selectedBOQ}
                onChange={setSelectedBOQ}
                placeholder="اختر المقايسة"
                isDisabled={!selectedProject && !selectedCompany}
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
                label="كود الموافقة الأمنية"
                {...register("securityApprovalCode", { required: "كود الموافقة الأمنية مطلوب" })}
                type="text"
                error={errors.securityApprovalCode}
              />
            </div>
            <div>
              <Input
                label="قيمة العقد"
                {...register("contractValue", {
                  required: "قيمة العقد مطلوبة",
                  min: { value: 0, message: "القيمة يجب أن تكون أكبر من صفر" }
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

          

          <div className="mt-4">
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "جاري الإضافة..." : "إضافة العقد"}
            </Button>
          </div>
        </form>
      </section>
    </>
  );
}
