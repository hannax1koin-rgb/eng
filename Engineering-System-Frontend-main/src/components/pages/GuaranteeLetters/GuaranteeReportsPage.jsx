import React, { useState, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import toast from "react-hot-toast";
import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import Input from "../../ui/Input/Input";
import AppSelect from "../../ui/AppSelect/AppSelect";

import { useQuery } from "@tanstack/react-query";
import { getCompanies } from "../../../api/companyAPI";
import { getUsers } from "../../../api/userAPI";
import useEntitySearch from "../PublishingOffice/useEntitySearch";

const toArray = (res, keys = []) => {
  if (Array.isArray(res)) return res;
  if (!res || typeof res !== "object") return [];
  for (const key of keys) {
    if (Array.isArray(res[key])) return res[key];
    if (Array.isArray(res?.data?.[key])) return res.data[key];
  }
  if (Array.isArray(res.data)) return res.data;
  return [];
};

const reportGroups = [
  {
    title: "تقارير عامة",
    description: "",
    actions: ["طباعة التقرير ككل", "طباعة التقرير المتأخر", "طباعة التقرير التي تم خروجها"],
  },
  {
    title: "تقارير المشروع",
    description: "",
    actions: ["طباعة التقرير ككل بمشروع", "طباعة التقرير ككل متأخر", "طباعة التقرير مشروع - تم خروجهم"],
  },
  {
    title: "تقارير الشركات والمستخلصات",
    description: "",
    actions: ["طباعة تقرير بالشركات", "طباعة المتأخرات من المستخلصات", "طباعة المستخلصات التي تم خروجها"],
  },
];

const reportButtons = reportGroups.flatMap((group) => group.actions);

export default function ReportsPage() {
  const { mainProjectOptions, isLoading: projectsLoading, options } = useEntitySearch();
  
  const { control, getValues, register, setValue, reset } = useForm({
    defaultValues: {
      projectCode: "",
      companyCode: "",
      employee: "",
      projectName: "",
      companyName: "",
      fromDate: "",
      toDate: "",
      reportDate: new Date().toISOString().split('T')[0],
    },
  });

  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  // Companies Query
  const { data: companiesRes, isLoading: companiesLoading } = useQuery({ 
    queryKey: ["reports-companies"], 
    queryFn: () => getCompanies({ page: 1, limit: 1000 }) 
  });
  
  const allCompanyOptions = useMemo(
    () => toArray(companiesRes, ["companies"]).map((c) => ({
      value: c._id || c.id,
      label: `${c.companyName || c.name || ""} - السجل: ${c.commercialRegister || c.recordNumber || "-"}`,
      raw: c,
    })), [companiesRes]
  );

  // Employees Query
  const { data: usersRes, isLoading: usersLoading } = useQuery({ 
    queryKey: ["reports-users"], 
    queryFn: () => getUsers({ page: 1, limit: 1000 }) 
  });
  
  const employeeOptions = useMemo(
    () => toArray(usersRes, ["users", "results"])
      .filter(u => u.office === "accounts" || u.department === "accounts")
      .map((u) => ({
        value: u._id || u.id,
        label: u.fullNameArabic || u.name || u.username || "-",
        raw: u,
      })), [usersRes]
  );

  // --- Cascading Logic ---

  // Map project ID to a Set of company IDs found in the project itself or related documents
  const projectToCompaniesMap = useMemo(() => {
    const map = {};

    const addCompanyToProject = (projId, compId) => {
      if (!projId || !compId) return;
      const id = typeof compId === 'object' ? (compId._id || compId.id) : compId;
      if (!id || typeof id !== 'string') return;
      if (!map[projId]) map[projId] = new Set();
      map[projId].add(id);
    };

    // 1. Process Main Projects
    mainProjectOptions.forEach(pOpt => {
      const pId = pOpt.value;
      addCompanyToProject(pId, pOpt.entity?.company);
    });

    // 2. Process all related documents
    if (options) {
      options.forEach(cat => {
        if (cat.options) {
          cat.options.forEach(opt => {
            const e = opt.entity;
            const pId = e?.project?._id || e?.project?.id || e?.project || e?.mainProject;
            if (pId) {
              // Direct company
              addCompanyToProject(pId, e?.company);
              addCompanyToProject(pId, e?.companyId);

              // Arrays that might contain companies
              const arrs = [
                'nominatedCompanies', 'technicalAwardOffers', 'technicalOfferDetails', 
                'awardDecisionsForCompanies', 'financialOpeningOffers', 'financialOpeningProcedures', 
                'financialAwardProcedures', 'purchaseOrders', 'technicalProcedures', 'financialProcedures',
                'bookletCommitteeMembers'
              ];
              
              arrs.forEach(arrKey => {
                if (e[arrKey] && Array.isArray(e[arrKey])) {
                  e[arrKey].forEach(item => {
                    addCompanyToProject(pId, item?.company);
                    if (item?.companyOffers && Array.isArray(item.companyOffers)) {
                      item.companyOffers.forEach(sub => addCompanyToProject(pId, sub?.company));
                    }
                    if (item?.technicalOfferSubmissions && Array.isArray(item.technicalOfferSubmissions)) {
                      item.technicalOfferSubmissions.forEach(sub => addCompanyToProject(pId, sub?.company));
                    }
                    if (item?.technicalAwardDecisions && Array.isArray(item.technicalAwardDecisions)) {
                      item.technicalAwardDecisions.forEach(sub => addCompanyToProject(pId, sub?.company));
                    }
                    if (item?.financialOfferDetails && Array.isArray(item.financialOfferDetails)) {
                      item.financialOfferDetails.forEach(sub => addCompanyToProject(pId, sub?.company));
                    }
                    if (item?.financialReview && Array.isArray(item.financialReview)) {
                      item.financialReview.forEach(sub => addCompanyToProject(pId, sub?.company));
                    }
                  });
                }
              });
            }
          });
        }
      });
    }

    return map;
  }, [mainProjectOptions, options]);

  // Filtered Projects based on selected Company
  const filteredProjectOptions = useMemo(() => {
    if (!selectedCompany) return mainProjectOptions;
    const cId = selectedCompany.value;
    return mainProjectOptions.filter(opt => {
      const pId = opt.value;
      const companies = projectToCompaniesMap[pId];
      return companies && companies.has(cId);
    });
  }, [mainProjectOptions, selectedCompany, projectToCompaniesMap]);

  // Filtered Companies based on selected Project
  const filteredCompanyOptions = useMemo(() => {
    if (!selectedProject) return allCompanyOptions;
    const pId = selectedProject.value;
    const companies = projectToCompaniesMap[pId];
    if (!companies) return [];
    return allCompanyOptions.filter(c => companies.has(c.value));
  }, [allCompanyOptions, selectedProject, projectToCompaniesMap]);

  const handleProjectSelect = async (option) => {
    setSelectedProject(option);
    if (option) {
      const p = option.entity;
      setValue("projectCode", p?.projectCode || p?.code || "");
      setValue("projectName", p?.projectName || p?.name || "");

      const pId = option.value;
      const relatedCompanyIds = projectToCompaniesMap[pId];
      
      let isCompanyValid = selectedCompany && relatedCompanyIds && relatedCompanyIds.has(selectedCompany.value);

      if (!isCompanyValid) {
        setSelectedCompany(null);
        setValue("companyName", "");
        setValue("companyCode", "");

        // Auto-select company if project has one directly
        const companyData = p?.company;
        if (companyData) {
          const cId = companyData._id || companyData.id || companyData;
          const matchingCompany = allCompanyOptions.find(c => c.value === cId);
          
          if (matchingCompany) {
            setSelectedCompany(matchingCompany);
            setValue("companyName", matchingCompany.raw?.companyName || matchingCompany.raw?.name || "-");
            setValue("companyCode", matchingCompany.raw?.commercialRegister || matchingCompany.raw?.recordNumber || "-");
          } else if (typeof companyData === 'object') {
              const name = companyData.companyName || companyData.name || "-";
              const code = companyData.commercialRegister || companyData.recordNumber || "-";
              setSelectedCompany({
                  value: cId,
                  label: `${name} - السجل: ${code}`,
                  raw: companyData
              });
              setValue("companyName", name);
              setValue("companyCode", code);
          }
        }
      }
    } else {
      setValue("projectCode", "");
      setValue("projectName", "");
    }
  };

  const handleCompanySelect = (option) => {
    setSelectedCompany(option);
    if (option) {
      const company = option.raw;
      setValue("companyCode", company.commercialRegister || company.recordNumber || company.code || "-");
      setValue("companyName", company.companyName || company.name || "-");
      
      // If selected project is not associated with this company, clear it
      if (selectedProject) {
        const pId = selectedProject.value;
        const relatedCompanyIds = projectToCompaniesMap[pId];
        if (!relatedCompanyIds || !relatedCompanyIds.has(option.value)) {
            setSelectedProject(null);
            setValue("projectCode", "");
            setValue("projectName", "");
        }
      }
    } else {
      setValue("companyCode", "");
      setValue("companyName", "");
    }
  };

  const handleEmployeeSelect = (option) => {
    setSelectedEmployee(option);
    setValue("employee", option ? option.label : "");
  };

  const handlePrint = (buttonLabel) => {
    const formData = getValues();
    toast.info(`جارٍ طباعة "${buttonLabel}" بناءً على الفلاتر المحددة`);
  };

  const handleReset = () => {
    reset();
    setSelectedProject(null);
    setSelectedCompany(null);
    setSelectedEmployee(null);
  };

  const formValues = useWatch({ control }) || {};
  const activeFiltersCount = [
    selectedProject,
    selectedCompany,
    selectedEmployee,
    formValues.fromDate,
    formValues.toDate,
  ].filter(Boolean).length;

  const statCards = [
    { label: "قوالب التقارير", value: reportButtons.length },
    { label: "مشروعات متاحة", value: mainProjectOptions.length },
    { label: "شركات مرتبطة", value: filteredCompanyOptions.length },
    { label: "عوامل نشطة", value: activeFiltersCount },
  ];

  const panelClass = "border-slate-200 bg-white/95 p-0 shadow-[0_18px_60px_rgba(15,23,42,0.08)]";
  const sectionHeaderClass = "flex flex-col gap-2 border-b border-slate-100 px-5 py-5 sm:px-7";
  const actionButtonClass = "min-h-14 justify-start rounded-2xl border border-slate-200 bg-white px-5 text-right text-sm font-bold text-slate-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700 hover:shadow-md active:translate-y-0";
  const softButtonClass = "rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-200 hover:text-primary-700 hover:shadow-md active:translate-y-0";

  return (
    <div dir="rtl" className="min-h-screen bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.10),transparent_32rem),linear-gradient(180deg,#f8fafc_0%,#eef2f7_100%)] px-3 py-4 text-slate-900 sm:px-5 lg:px-8">
      <div className="mx-auto max-w-10xl space-y-6">
        <Card className={`${panelClass} overflow-hidden`}>
          <div className="border-b border-slate-100 bg-white px-5 py-6 sm:px-7 lg:px-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-3">
                <span className="inline-flex w-fit rounded-full border border-primary-100 bg-primary-50 px-3 py-1 text-xs font-bold tracking-wide text-primary-700">
                  خطابات الضمان
                </span>
                <div>
                  <h1 className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">التقارير</h1>
                  <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-500">
                    
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[34rem]">
                {statCards.map((stat) => (
                  <div key={stat.label} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-xs font-semibold text-slate-500">{stat.label}</p>
                    <p className="mt-1 text-2xl font-black text-slate-900">{stat.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-5 bg-slate-50/70 px-5 py-5 sm:px-7 lg:grid-cols-[1fr_auto] lg:px-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">السياق الحالي</p>
              <p className="mt-2 text-sm font-bold text-slate-800">
                {selectedProject?.label || selectedCompany?.label || "لم يتم تحديد مشروع أو شركة بعد"}
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row lg:items-center">
              <button type="button" className={softButtonClass} onClick={handleReset}>
                تفريغ الحقول
              </button>
              <button type="button" className={softButtonClass}>
                إدارة المتابعة
              </button>
            </div>
          </div>
        </Card>

        <Card className={`${panelClass} overflow-hidden`}>
          <div className={sectionHeaderClass}>
            <h2 className="text-xl font-black text-slate-950">عوامل تصفية التقرير</h2>
            <p className="text-sm text-slate-500"></p>
          </div>
          <div className="grid grid-cols-1 gap-4 p-5 sm:p-7 md:grid-cols-2 lg:grid-cols-3">
            <AppSelect
              options={filteredProjectOptions}
              label="كود المشروع الرئيسي"
              placeholder="-- اختر مشروع --"
              value={selectedProject}
              onChange={handleProjectSelect}
              isLoading={projectsLoading}
              isClearable
            />
            <Input label="اسم المشروع" {...register("projectName")} readOnly />

            <AppSelect
              options={filteredCompanyOptions}
              label="كود الشركة"
              placeholder="-- اختر شركة --"
              value={selectedCompany}
              onChange={handleCompanySelect}
              isLoading={companiesLoading}
              isClearable
            />
            <Input label="اسم الشركة" {...register("companyName")} readOnly />

            <AppSelect
              options={employeeOptions}
              label="الموظف"
              placeholder="-- اختر موظف --"
              value={selectedEmployee}
              onChange={handleEmployeeSelect}
              isLoading={usersLoading}
              isClearable
            />
            <Input type="date" label="تاريخ التقرير" {...register("reportDate")} />
            <Input type="date" label="التاريخ من" {...register("fromDate")} />
            <Input type="date" label="التاريخ إلى" {...register("toDate")} />
          </div>
        </Card>

        <Card className={`${panelClass} overflow-hidden`}>
          <div className={sectionHeaderClass}>
            <h2 className="text-xl font-black text-slate-950">مخرجات التقارير</h2>
            <p className="text-sm text-slate-500"></p>
          </div>
          <div className="grid grid-cols-1 gap-4 p-5 sm:p-7 lg:grid-cols-3">
            {reportGroups.map((group) => (
              <section key={group.title} className="flex min-h-full flex-col rounded-3xl border border-slate-200 bg-slate-50/80 p-4 shadow-sm transition duration-200 hover:border-primary-100 hover:bg-white hover:shadow-md">
                <div className="mb-4">
                  <h3 className="text-base font-black text-slate-950">{group.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{group.description}</p>
                </div>
                <div className="mt-auto grid gap-3">
                  {group.actions.map((title) => (
                    <Button
                      key={title}
                      variant="secondary"
                      onClick={() => handlePrint(title)}
                      className={actionButtonClass}
                    >
                      {title}
                    </Button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
