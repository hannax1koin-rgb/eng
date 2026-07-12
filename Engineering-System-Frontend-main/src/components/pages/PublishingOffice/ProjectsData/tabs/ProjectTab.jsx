import React, { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateContract } from "../../../../../api/contractAPI";
import Button from "../../../../ui/Button/Button";
import Input from "../../../../ui/Input/Input";
import toast from "react-hot-toast";
import { formatDate, resolveValue } from "../projectsDataMappers";
import { translateError } from "../../../../../utils/errorTranslator";

export default function ProjectTab({ contract }) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    contractCode: "",
    contractName: "",
    contractDate: "",
    contractValue: "",
    totalDisbursed: "",
    remainingValue: "",
    company: "",
    status: "",
    mainUnit: "",
    subUnit: "",
    committeeNumber: "",
    approval_status: "",
    approval_date: "",
    projectCode: "",
    projectName: "",
  });

  // Update form data when contract changes
  useEffect(() => {
    if (contract) {
      const newFormData = {
        contractCode: resolveValue(contract?.contractCode) || "",
        contractName: resolveValue(contract?.contractName) || "",
        contractDate: formatDate(contract?.contractDate) || "",
        contractValue: resolveValue(contract?.contractValue) || "",
        totalDisbursed: resolveValue(contract?.totalDisbursed) || "",
        remainingValue: resolveValue(contract?.remainingValue) || "",
        company: resolveValue(contract?.company) || "",
        status: resolveValue(contract?.status) || "",
        mainUnit: resolveValue(contract?.mainUnit) || "",
        subUnit: resolveValue(contract?.subUnit) || "",
        committeeNumber: resolveValue(contract?.committeeNumber) || "",
        approval_status: resolveValue(contract?.approval_status) || "",
        approval_date: formatDate(contract?.approval_date) || "",
        projectCode: resolveValue(contract?.projectCode) || "",
        projectName: resolveValue(contract?.projectName) || "",
      };
      setFormData(newFormData);
    }
  }, [contract]);

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateContract(id, data),
    onSuccess: () => {
      toast.success("تم تحديث بيانات العقد بنجاح");
      queryClient.invalidateQueries(["projectDataPage"]);
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = () => {
    const contractId = contract?._id || contract?.id;
    if (!contractId) {
      toast.error("لا يمكن العثور على معرف العقد");
      return;
    }
    updateMutation.mutate({ id: contractId, data: formData });
  };

  return (
    <div>
      {/* Section Header */}
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold">بيانات العقد</h3>
        <div className="flex gap-2">
          <Button
            onClick={handleSave}
            disabled={updateMutation.isLoading}
            loading={updateMutation.isLoading}
          >
            {updateMutation.isLoading ? "جاري الحفظ..." : "حفظ التغييرات"}
          </Button>
        </div>
      </div>

      {/* Form */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Input
          label="كود العقد"
          name="contractCode"
          value={formData.contractCode}
          onChange={handleChange}
          disabled={true}
        />
        <Input
          label="اسم العقد"
          name="contractName"
          value={formData.contractName}
          onChange={handleChange}
        />
        <Input
          label="تاريخ العقد"
          name="contractDate"
          type="date"
          value={formData.contractDate}
          onChange={handleChange}
        />

        <div className="md:col-span-3">
          <Input
            label="اسم المشروع"
            name="projectName"
            value={formData.projectName}
            onChange={handleChange}
          />
        </div>

        <Input
          label="تاريخ ورود الكارت"
          name="issueDate"
          type="date"
          value={formData.issueDate}
          onChange={handleChange}
        />
        <Input
          label="تاريخ الاصدار"
          name="siteExitDate"
          type="date"
          value={formData.siteExitDate}
          onChange={handleChange}
        />
        <Input
          label="اسلوب النشر والتعاقد"
          name="contractingMethod"
          value={formData.contractingMethod}
          onChange={handleChange}
        />
        <Input
          label="تاريخ البداية الفعلي"
          name="actualStartDate"
          type="date"
          value={formData.actualStartDate}
          onChange={handleChange}
        />
        <Input
          label="تاريخ النهاية الفعلي"
          name="actualEndDate"
          type="date"
          value={formData.actualEndDate}
          onChange={handleChange}
        />
        <Button variant="secondary" size="sm">
          تسجيل جهة جديدة
        </Button>
        <div className="md:col-span-3">
          <Input
            label="الجهة الطالبة"
            name="ownerEntity"
            value={formData.ownerEntity}
            onChange={handleChange}
          />
        </div>

        <Input
          label="التكلفة التقديرية"
          name="estimatedCost"
          type="number"
          value={formData.estimatedCost}
          onChange={handleChange}
        />
        <Input
          label="نسبة العلاوة"
          name="costPercentage"
          type="number"
          value={formData.costPercentage}
          onChange={handleChange}
        />
        <Input
          label="رقم مذكرة الفرع المالي"
          name="treasuryCode"
          value={formData.treasuryCode}
          onChange={handleChange}
        />
        <Input
          label="الفرع المسؤل"
          name="responsibleBranch"
          value={formData.responsibleBranch}
          onChange={handleChange}
        />

        <div className="md:col-span-2">
          <Input
            label="الشركة"
            name="company"
            value={formData.company}
            onChange={handleChange}
          />
        </div>

        <Input
          label="تاريخ النشر"
          name="publicationDate"
          type="date"
          value={formData.publicationDate}
          onChange={handleChange}
        />
        <Input
          label="تاريخ الفتح الفعلي"
          name="openingDate"
          type="date"
          value={formData.openingDate}
          onChange={handleChange}
        />
        <Input
          label="الموظف المسؤل"
          name="responsibleEmployee"
          value={formData.responsibleEmployee}
          onChange={handleChange}
        />

        <div className="md:col-span-2">
          <Input
            label="المشروع الرئيسي"
            name="mainProject"
            value={formData.mainProject}
            onChange={handleChange}
          />
        </div>
        <Button variant="secondary" size="sm">
          طباعة تقرير اللجان
        </Button>
      </div>
    </div>
  );
}