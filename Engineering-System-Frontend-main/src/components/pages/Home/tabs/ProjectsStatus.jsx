import React from "react";
import { useQuery } from "@tanstack/react-query";
import { getProjects } from "../../../../api/projectApi";
import { useNavigate } from "react-router-dom";

export default function ProjectsStatus() {
  const navigate = useNavigate();
  
  const { data: res, isLoading } = useQuery({
    queryKey: ["projectsStatusHome"],
    queryFn: () => getProjects({ 
      page: 1,
      limit: 1000,
      populate: "protocols,protocols.cashFlows,protocols.planningBudget,financialAllocations,ownerEntity"
    })
  });

  const projects = res?.data || [];

  // Helper to safely get numeric values
  const getNumericValue = (value, defaultValue = 0) => {
    if (value === null || value === undefined) return defaultValue;
    const num = Number(value);
    return isNaN(num) ? defaultValue : num;
  };

  // Enhanced project value extraction with nested field support
  const getProjectValue = (project) => {
    // Check for estimatedCost structure first (this is where your budget project stores the value)
    if (project.estimatedCost && project.estimatedCost.value != null) {
      return getNumericValue(project.estimatedCost.value);
    }
    
    // Check for estimatedCosts array (might be plural)
    if (Array.isArray(project.estimatedCosts) && project.estimatedCosts.length > 0) {
      const sum = project.estimatedCosts.reduce((sum, cost) => {
        return sum + getNumericValue(cost.value) + getNumericValue(cost.amount);
      }, 0);
      if (sum > 0) return sum;
    }

    // Try different field names that might contain the project value
    if (project.totalValue != null && project.totalValue !== 0) {
      return getNumericValue(project.totalValue);
    }
    if (project.value != null && project.value !== 0) {
      return getNumericValue(project.value);
    }
    if (project.amount != null && project.amount !== 0) {
      return getNumericValue(project.amount);
    }
    if (project.budget != null && project.budget !== 0) {
      return getNumericValue(project.budget);
    }
    if (project.contractValue != null && project.contractValue !== 0) {
      return getNumericValue(project.contractValue);
    }
    if (project.currentValue != null && project.currentValue !== 0) {
      return getNumericValue(project.currentValue);
    }
    
    // If project has financialAllocations, sum them
    if (Array.isArray(project.financialAllocations) && project.financialAllocations.length > 0) {
      const sum = project.financialAllocations.reduce((sum, fa) => {
        return sum + getNumericValue(fa.value) + getNumericValue(fa.amount);
      }, 0);
      if (sum > 0) return sum;
    }
    
    return 0;
  };

  // Get paid amount from various sources
  const getPaidAmount = (project) => {
    let paid = 0;
    
    // Check if project has direct payments
    if (Array.isArray(project.payments)) {
      project.payments.forEach(payment => {
        paid += getNumericValue(payment.amount) || getNumericValue(payment.value);
      });
    }
    
    // Check if project has disbursements
    if (Array.isArray(project.disbursements)) {
      project.disbursements.forEach(disbursement => {
        paid += getNumericValue(disbursement.amount) || getNumericValue(disbursement.value);
      });
    }
    
    // If project has financialAllocations with paid amounts
    if (Array.isArray(project.financialAllocations)) {
      project.financialAllocations.forEach(fa => {
        if (fa.paidAmount) paid += getNumericValue(fa.paidAmount);
        if (fa.disbursed) paid += getNumericValue(fa.disbursed);
      });
    }
    
    return paid;
  };

  const hasStrictSubCompletion = (value) => value === true;

  // Helper to get unique owner entities count
  const getUniqueEntitiesCount = (projectsList) => {
    const entityIds = new Set();
    projectsList.forEach(project => {
      if (project.ownerEntity) {
        const id = project.ownerEntity._id || project.ownerEntity;
        if (id) entityIds.add(id.toString());
      }
    });
    return entityIds.size || projectsList.length; // fallback to project count if no entities
  };

  // Helper to count projects by status
  const countByStatus = (projectsList, status) => {
    return projectsList.filter(p => p.status === status).length;
  };

  // CIVILIAN Statistics (updated to new spec)
  const getCivilianStats = () => {
    const civilianProjects = projects.filter(p => p.contractingParty === "CIVILIAN");
    
    let totalProtocolsValue = 0;
    let protocolDue = 0; // المستحق طبقا للبروتوكول (based on current execution percentage)
    let paid = 0;

    civilianProjects.forEach(project => {
      const protocols = Array.isArray(project.protocols) ? project.protocols : [];
      
      if (protocols.length === 0) {
        // No protocols: treat project value as protocol value, and use completionPercentage for due
        const projectValue = getProjectValue(project);
        totalProtocolsValue += projectValue;
        
        if (project.completionPercentage != null) {
          protocolDue += (projectValue * getNumericValue(project.completionPercentage)) / 100;
        } else {
          protocolDue += projectValue;
        }
        
        if (hasStrictSubCompletion(project.subCompletion)) {
          paid += getPaidAmount(project);
        }
      } else {
        protocols.forEach(protocol => {
          const protocolValue = getNumericValue(protocol.value);
          totalProtocolsValue += protocolValue;

          let percent = getNumericValue(protocol.currentPercentage);
          if (percent === 0 && Array.isArray(protocol.executionHistory) && protocol.executionHistory.length > 0) {
            const latestHistory = [...protocol.executionHistory].sort((a, b) => 
              new Date(b.date) - new Date(a.date)
            )[0];
            percent = getNumericValue(latestHistory.percentage);
          }
          
          protocolDue += (protocolValue * percent) / 100;

          if (hasStrictSubCompletion(protocol.subCompletion) && Array.isArray(protocol.cashFlows)) {
            protocol.cashFlows.forEach(cf => {
              if (cf.amount != null) {
                paid += getNumericValue(cf.amount);
              } else if (cf.withdrawalPercentage != null) {
                paid += (protocolValue * getNumericValue(cf.withdrawalPercentage)) / 100;
              }
            });
          }
        });
      }
    });

    return {
      entitiesCount: getUniqueEntitiesCount(civilianProjects),
      projectsCount: civilianProjects.length,
      totalProtocolsValue,
      protocolDue,
      paid,
      remaining: protocolDue - paid
    };
  };

  // BUDGET Statistics (updated to include financial allocation and status counts)
  const getBudgetStats = () => {
    const budgetProjects = projects.filter(p => p.contractingParty === "BUDGET");
    
    let totalValue = 0;
    let financialAllocation = 0;
    let protocolDue = 0; // still needed for some calculations? but we won't display
    let paid = 0;

    budgetProjects.forEach(project => {
      // Sum financial allocations
      if (Array.isArray(project.financialAllocations)) {
        project.financialAllocations.forEach(fa => {
          financialAllocation += getNumericValue(fa.value) || getNumericValue(fa.amount);
        });
      }

      const protocols = Array.isArray(project.protocols) ? project.protocols : [];
      
      if (protocols.length === 0) {
        let projectValue = getProjectValue(project);
        totalValue += projectValue;
        
        // We don't need protocolDue for budget display, but keep for consistency
        if (project.completionPercentage != null) {
          protocolDue += (projectValue * getNumericValue(project.completionPercentage)) / 100;
        } else {
          protocolDue += projectValue;
        }
        
        if (hasStrictSubCompletion(project.subCompletion)) {
          paid += getPaidAmount(project);
        }
      } else {
        protocols.forEach(protocol => {
          const protocolValue = getNumericValue(protocol.value);
          totalValue += protocolValue;

          let percent = getNumericValue(protocol.currentPercentage);
          if (percent === 0 && Array.isArray(protocol.executionHistory) && protocol.executionHistory.length > 0) {
            const latestHistory = [...protocol.executionHistory].sort((a, b) => 
              new Date(b.date) - new Date(a.date)
            )[0];
            percent = getNumericValue(latestHistory.percentage);
          }
          
          protocolDue += (protocolValue * percent) / 100;

          if (hasStrictSubCompletion(protocol.subCompletion) && Array.isArray(protocol.cashFlows)) {
            protocol.cashFlows.forEach(cf => {
              if (cf.amount != null) {
                paid += getNumericValue(cf.amount);
              } else if (cf.withdrawalPercentage != null) {
                paid += (protocolValue * getNumericValue(cf.withdrawalPercentage)) / 100;
              }
            });
          }
        });
      }
    });

    return {
      projectsCount: budgetProjects.length,
      totalValue,
      financialAllocation,
      protocolDue,
      paid,
      studyCount: countByStatus(budgetProjects, "STUDY"),
      ongoingCount: countByStatus(budgetProjects, "ONGOING"),
      completedCount: countByStatus(budgetProjects, "COMPLETED")
    };
  };

  // MILITARY Statistics (updated to include status counts)
  const getMilitaryStats = () => {
    const militaryProjects = projects.filter(p => p.contractingParty === "MILITARY");
    let totalValue = 0;
    let financialAllocation = 0;
    let protocolDue = 0;
    let paid = 0;

    militaryProjects.forEach(project => {
      if (Array.isArray(project.financialAllocations)) {
        project.financialAllocations.forEach(fa => {
          financialAllocation += getNumericValue(fa.value) || getNumericValue(fa.amount);
        });
      }

      const protocols = Array.isArray(project.protocols) ? project.protocols : [];
      
      if (protocols.length === 0) {
        const projectValue = getProjectValue(project);
        totalValue += projectValue;
        protocolDue += projectValue;
        if (hasStrictSubCompletion(project.subCompletion)) {
          paid += getPaidAmount(project);
        }
      } else {
        protocols.forEach(protocol => {
          const protocolValue = getNumericValue(protocol.value);
          totalValue += protocolValue;

          let percent = getNumericValue(protocol.currentPercentage);
          if (percent === 0 && Array.isArray(protocol.executionHistory) && protocol.executionHistory.length > 0) {
            const latestHistory = [...protocol.executionHistory].sort((a, b) => 
              new Date(b.date) - new Date(a.date)
            )[0];
            percent = getNumericValue(latestHistory.percentage);
          }
          
          protocolDue += (protocolValue * percent) / 100;

          if (hasStrictSubCompletion(protocol.subCompletion) && Array.isArray(protocol.cashFlows)) {
            protocol.cashFlows.forEach(cf => {
              if (cf.amount != null) {
                paid += getNumericValue(cf.amount);
              } else if (cf.withdrawalPercentage != null) {
                paid += (protocolValue * getNumericValue(cf.withdrawalPercentage)) / 100;
              }
            });
          }
        });
      }
    });

    return {
      projectsCount: militaryProjects.length,
      totalValue,
      financialAllocation,
      protocolDue,
      paid,
      studyCount: countByStatus(militaryProjects, "STUDY"),
      ongoingCount: countByStatus(militaryProjects, "ONGOING"),
      completedCount: countByStatus(militaryProjects, "COMPLETED")
    };
  };

  const civilianStats = getCivilianStats();
  const militaryStats = getMilitaryStats();
  const budgetStats = getBudgetStats();

  const handleCardClick = (contractingParty) => {
    const routes = {
      CIVILIAN: "/projects/civilian",
      MILITARY: "/projects/military",
      BUDGET: "/projects/budget"
    };
    navigate(routes[contractingParty]);
  };

  const formatNumber = (num) => {
    if (num === undefined || num === null) return '0';
    return num.toLocaleString(undefined, { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: 2 
    });
  };

  // Render functions updated to new layouts
  const renderCivilianCard = (stats) => (
    <div 
      className="group bg-base shadow rounded-md overflow-hidden cursor-pointer transform transition-all duration-200 hover:scale-105 hover:shadow-lg"
      onClick={() => handleCardClick("CIVILIAN")}
    >
      <div className="bg-gray-200 dark:text-black rounded-bl-full group-hover:bg-primary-600 group-hover:text-primary-content-600">
        <h2 className="text-xl font-bold p-2 text-center">مشروعات جهات مدنية</h2>
      </div>
      <div className="p-4">
        <ul className="space-y-3 text-sm">
          <li className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="font-bold">عدد الجهات</span>
            <span className="font-bold">{stats.entitiesCount}</span>
          </li>
          <li className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="font-bold">عدد المشروعات</span>
            <span className="font-bold">{stats.projectsCount}</span>
          </li>
          <li className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="font-bold">اجمالي البروتوكولات</span>
            <span className="font-bold text-primary-600">{formatNumber(stats.totalProtocolsValue)}</span>
          </li>
          <li className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="font-bold">اجمالي المستحق طبقا للبروتوكول</span>
            <span className="font-bold text-blue-600">{formatNumber(stats.protocolDue)}</span>
          </li>
          <li className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="font-bold">اجمالي الوارد</span>
            <span className="font-bold text-green-600">{formatNumber(stats.paid)}</span>
          </li>
          <li className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="font-bold">المتبقي طبقا للبروتوكول</span>
            <span className="font-bold text-purple-600">{formatNumber(stats.remaining)}</span>
          </li>
        </ul>
      </div>
    </div>
  );

  const renderMilitaryCard = (stats) => (
    <div 
      className="group bg-base shadow rounded-md overflow-hidden cursor-pointer transform transition-all duration-200 hover:scale-105 hover:shadow-lg"
      onClick={() => handleCardClick("MILITARY")}
    >
      <div className="bg-gray-200 dark:text-black rounded-bl-full group-hover:bg-primary-600 group-hover:text-primary-content-600">
        <h2 className="text-xl font-bold p-2 text-center">مشروعات عسكرية</h2>
      </div>
      <div className="p-4">
        <ul className="space-y-3 text-sm">
          <li className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="font-bold">عدد المشروعات</span>
            <span className="font-bold">{stats.projectsCount}</span>
          </li>
          <li className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="font-bold">القيمة الاجمالية للمشروعات</span>
            <span className="font-bold text-primary-600">{formatNumber(stats.totalValue)}</span>
          </li>
          <li className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="font-bold">اجمالي المخصص المالي</span>
            <span className="font-bold text-blue-600">{formatNumber(stats.financialAllocation)}</span>
          </li>
          <li className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="font-bold">مشروعات دراسة</span>
            <span className="font-bold">{stats.studyCount}</span>
          </li>
          <li className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="font-bold">مشروعات جارية</span>
            <span className="font-bold">{stats.ongoingCount}</span>
          </li>
          <li className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="font-bold">مشروعات منتهية</span>
            <span className="font-bold">{stats.completedCount}</span>
          </li>
        </ul>
      </div>
    </div>
  );

  const renderBudgetCard = (stats) => (
    <div 
      className="group bg-base shadow rounded-md overflow-hidden cursor-pointer transform transition-all duration-200 hover:scale-105 hover:shadow-lg"
      onClick={() => handleCardClick("BUDGET")}
    >
      <div className="bg-gray-200 dark:text-black rounded-bl-full group-hover:bg-primary-600 group-hover:text-primary-content-600">
        <h2 className="text-xl font-bold p-2 text-center">مشروعات موازنة</h2>
      </div>
      <div className="p-4">
        <ul className="space-y-3 text-sm">
          <li className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="font-bold">عدد المشروعات</span>
            <span className="font-bold">{stats.projectsCount}</span>
          </li>
          <li className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="font-bold">القيمة الاجمالية للمشروعات</span>
            <span className="font-bold text-primary-600">{formatNumber(stats.totalValue)}</span>
          </li>
          <li className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="font-bold">اجمالي المخصص المالي</span>
            <span className="font-bold text-blue-600">{formatNumber(stats.financialAllocation)}</span>
          </li>
          <li className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="font-bold">مشروعات دراسة</span>
            <span className="font-bold">{stats.studyCount}</span>
          </li>
          <li className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="font-bold">مشروعات جارية</span>
            <span className="font-bold">{stats.ongoingCount}</span>
          </li>
          <li className="flex justify-between items-center border-b border-gray-100 pb-2">
            <span className="font-bold">مشروعات منتهية</span>
            <span className="font-bold">{stats.completedCount}</span>
          </li>
        </ul>
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <div className="p-8 text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-primary-500 border-t-transparent"></div>
        <p className="mt-2 text-gray-600">جاري التحميل...</p>
      </div>
    );
  }

  return (
    <section className="p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-primary-500 dark:text-gray-100">
          موقف المشاريع
        </h1>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {renderCivilianCard(civilianStats)}
        {renderMilitaryCard(militaryStats)}
        {renderBudgetCard(budgetStats)}
      </div>
    </section>
  );
}
