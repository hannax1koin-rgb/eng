import React, { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import Card from "../../ui/Card/Card";
import AppSelect from "../../ui/AppSelect/AppSelect";
import Button from "../../ui/Button/Button";
import Input from "../../ui/Input/Input";
import Loading from "../../common/Loading/Loading";
import { getCompanies } from "../../../api/companyAPI";
import { getProjects } from "../../../api/projectApi";
import { getContractsOptions, getContract } from "../../../api/contractAPI";
import { getBillOfQuantitiesOptions, getBillOfQuantitie } from "../../../api/billOfQuantitieAPI";
import { getOwnerEntity, createOwnerEntity } from "../../../api/ownerEntityApi";
import { getProcurements, getProcurement } from "../../../api/procurementsAPI";
import { getExtractAdvances, getExtractAdvance } from "../../../api/extractAdvancesApi";
import { getProjectDataBySource, updateProjectDataBySource } from "../../../api/projectDataAPI";

const entityLabel = (row) => row?.name || row?.projectName || row?.title || row?.contractNumber || row?.code || row?._id || "-";

export default function SharedSourcePanel({ title, mode = "table" }) {
  const [selectedMainProject, setSelectedMainProject] = useState(null);
  const [selectedContract, setSelectedContract] = useState(null);
  const [selectedBoq, setSelectedBoq] = useState(null);
  const [selectedProcurement, setSelectedProcurement] = useState(null);
  const [selectedExtractAdvance, setSelectedExtractAdvance] = useState(null);
  const [selectedOwnerEntity, setSelectedOwnerEntity] = useState(null);
  const [notes, setNotes] = useState("");

  const { data: projectsData, isLoading: projectsLoading } = useQuery({
    queryKey: ["publishing-main-projects"],
    queryFn: () => getProjects({ page: 1, limit: 50 }),
  });

  const { data: companiesData } = useQuery({
    queryKey: ["publishing-companies"],
    queryFn: () => getCompanies({ page: 1, limit: 20 }),
  });

  const { data: contractsData } = useQuery({
    queryKey: ["publishing-contracts", selectedMainProject?.value],
    queryFn: () => getContractsOptions("", selectedMainProject?.value ? { project: selectedMainProject.value } : {}),
  });

  const { data: boqsData } = useQuery({
    queryKey: ["publishing-boq", selectedMainProject?.value],
    queryFn: () => getBillOfQuantitiesOptions("", selectedMainProject?.value ? { project: selectedMainProject.value } : {}),
  });

  const { data: procurementsData } = useQuery({
    queryKey: ["publishing-procurements", selectedMainProject?.value],
    queryFn: () => getProcurements({ page: 1, limit: 20, project: selectedMainProject?.value || undefined }),
  });

  const { data: extractAdvancesData } = useQuery({
    queryKey: ["publishing-extract-advances", selectedMainProject?.value],
    queryFn: () => getExtractAdvances({ page: 1, limit: 20, project: selectedMainProject?.value || undefined }),
  });

  const { data: ownerEntityData } = useQuery({
    queryKey: ["publishing-owner-entity"],
    queryFn: () => getOwnerEntity({ search: "", page: 1 }),
  });

  const { data: contractDetails } = useQuery({
    queryKey: ["publishing-contract-detail", selectedContract?.value],
    queryFn: () => getContract(selectedContract.value),
    enabled: Boolean(selectedContract?.value),
  });

  const { data: boqDetails } = useQuery({
    queryKey: ["publishing-boq-detail", selectedBoq?.value],
    queryFn: () => getBillOfQuantitie(selectedBoq.value),
    enabled: Boolean(selectedBoq?.value),
  });

  const { data: procurementDetails } = useQuery({
    queryKey: ["publishing-procurement-detail", selectedProcurement?.value],
    queryFn: () => getProcurement(selectedProcurement.value),
    enabled: Boolean(selectedProcurement?.value),
  });

  const { data: extractAdvanceDetails } = useQuery({
    queryKey: ["publishing-extract-advance-detail", selectedExtractAdvance?.value],
    queryFn: () => getExtractAdvance(selectedExtractAdvance.value),
    enabled: Boolean(selectedExtractAdvance?.value),
  });

  const { data: sourceDetails } = useQuery({
    queryKey: ["publishing-source-data", selectedContract?.value, selectedBoq?.value, selectedProcurement?.value, selectedExtractAdvance?.value],
    queryFn: () =>
      getProjectDataBySource({
        contract: selectedContract?.value,
        billOfQuantities: selectedBoq?.value,
        procurement: selectedProcurement?.value,
        extractAdvance: selectedExtractAdvance?.value,
      }),
    enabled: Boolean(selectedContract?.value || selectedBoq?.value || selectedProcurement?.value || selectedExtractAdvance?.value),
  });

  const createOwnerEntityMutation = useMutation({
    mutationFn: (name) => createOwnerEntity({ name }),
    onSuccess: (created) => setSelectedOwnerEntity(created ? { value: created.value, label: created.label } : null),
  });

  const updateBySourceMutation = useMutation({
    mutationFn: (payload) => updateProjectDataBySource(payload),
  });

  const mainProjectOptions = useMemo(
    () => (projectsData?.results || projectsData?.data?.results || []).map((item) => ({ value: item._id || item.id, label: `${item.code || "-"} - ${item.name || item.projectName || "-"}` })),
    [projectsData]
  );

  const contractOptions = useMemo(
    () => (contractsData || []).map((item) => ({ value: item.value || item._id || item.id, label: item.label || item.contractNumber || item.name || item._id })),
    [contractsData]
  );

  const boqOptions = useMemo(
    () => (boqsData || []).map((item) => ({ value: item.value || item._id || item.id, label: item.label || item.code || item.name || item._id })),
    [boqsData]
  );

  const procurementOptions = useMemo(
    () => (procurementsData?.data || procurementsData?.results || []).map((item) => ({ value: item._id || item.id, label: item.procurementNumber || item.name || item.title || item._id })),
    [procurementsData]
  );

  const extractAdvanceOptions = useMemo(
    () => (extractAdvancesData?.data || extractAdvancesData?.results || []).map((item) => ({ value: item._id || item.id, label: item.number || item.extractNumber || item.code || item._id })),
    [extractAdvancesData]
  );

  const ownerEntityOptions = useMemo(
    () => (ownerEntityData?.options || []).map((item) => ({ value: item.value || item._id, label: item.label || item.name })),
    [ownerEntityData]
  );

  const companiesCount = (companiesData?.results || companiesData?.data?.results || []).length;

  const handleSaveBySource = () => {
    const sourceType = selectedContract?.value
      ? "contract"
      : selectedBoq?.value
      ? "bill-of-quantitie"
      : selectedProcurement?.value
      ? "procurement"
      : "extract-advance";

    const sourceId = selectedContract?.value || selectedBoq?.value || selectedProcurement?.value || selectedExtractAdvance?.value;
    if (!sourceId) return;

    updateBySourceMutation.mutate({
      sourceType,
      sourceId,
      data: {
        notes,
        ownerEntity: selectedOwnerEntity?.value,
        mainProject: selectedMainProject?.value,
      },
    });
  };

  if (projectsLoading) return <Loading />;

  const rows = [
    { label: "العقد", value: entityLabel(contractDetails?.data || contractDetails) },
    { label: "المقايسة", value: entityLabel(boqDetails?.data || boqDetails) },
    { label: "المشتريات", value: entityLabel(procurementDetails?.data || procurementDetails) },
    { label: "المستخلصات والسلف", value: entityLabel(extractAdvanceDetails?.data || extractAdvanceDetails) },
    { label: "بيانات المصدر", value: entityLabel(sourceDetails?.data || sourceDetails) },
  ];

  return (
    <div dir="rtl" className="space-y-4">
      <Card className="p-4">
        <h1 className="text-xl font-bold bg-primary-500 text-white px-8 py-2 rounded inline-block">{title}</h1>
        <p className="text-sm text-gray-600 mt-3">اختيار البيانات يكون من العقد / المقايسة / المشتريات / المستخلصات والسلف. الربط بالمشروع يسمح فقط عبر حقل "مشروع رئيسي".</p>
      </Card>

      <Card className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <AppSelect options={mainProjectOptions} value={selectedMainProject} onChange={setSelectedMainProject} label="مشروع رئيسي" placeholder="اختر مشروع رئيسي" isClearable />
        <AppSelect options={contractOptions} value={selectedContract} onChange={setSelectedContract} label="العقد" placeholder="اختر العقد" isClearable />
        <AppSelect options={boqOptions} value={selectedBoq} onChange={setSelectedBoq} label="المقايسة" placeholder="اختر المقايسة" isClearable />
        <AppSelect options={procurementOptions} value={selectedProcurement} onChange={setSelectedProcurement} label="المشتريات" placeholder="اختر المشتريات" isClearable />
        <AppSelect options={extractAdvanceOptions} value={selectedExtractAdvance} onChange={setSelectedExtractAdvance} label="المستخلصات والسلف" placeholder="اختر المستخلص/السلفة" isClearable />
        <AppSelect options={ownerEntityOptions} value={selectedOwnerEntity} onChange={setSelectedOwnerEntity} label="جهة الإسناد" placeholder="اختر جهة الإسناد" isClearable />
      </Card>

      <Card className="p-4 space-y-3">
        <div className="text-sm text-gray-600">عدد الشركات المتاحة: {companiesCount}</div>
        <div className="flex gap-2 items-end flex-wrap">
          <div className="min-w-[260px] flex-1">
            <Input label="ملاحظات" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="أدخل ملاحظات مرتبطة بمصدر البيانات" />
          </div>
          <Button type="button" onClick={handleSaveBySource} disabled={updateBySourceMutation.isPending}>حفظ بيانات المصدر</Button>
          <Button type="button" variant="secondary" onClick={() => createOwnerEntityMutation.mutate(`جهة إسناد ${new Date().toLocaleTimeString("ar-EG")}`)} disabled={createOwnerEntityMutation.isPending}>إضافة جهة إسناد</Button>
        </div>
      </Card>

      {mode === "table" && (
        <Card className="p-4">
          <div className="overflow-x-auto">
            <table className="w-full border border-gray-300 text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="border px-3 py-2">البيان</th>
                  <th className="border px-3 py-2">القيمة</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label}>
                    <td className="border px-3 py-2 font-semibold">{row.label}</td>
                    <td className="border px-3 py-2">{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
