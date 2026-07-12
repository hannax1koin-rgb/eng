import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router";
import { getProject, getProjectDashboard } from "../../../api/projectApi";
import Loading from "../../common/Loading/Loading";
import formatDate from "../../../utils/formatDate";
import formatCurrency from "../../../utils/formatCurrency";
import NotFound from "../NotFound/NotFound";
import { IoMdSwap } from "react-icons/io";

const DataTable = ({ columns, data, title, icon: Icon }) => {
  if (!data || data.length === 0) return null;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
      {title && (
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            {Icon && <Icon className="text-blue-600" />}
            {title}
          </h3>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-800">
            <tr>
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider"
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {data.map((row, rowIdx) => (
              <tr key={rowIdx} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                {columns.map((col, colIdx) => (
                  <td key={colIdx} className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default function SpecificProject() {
  const { id } = useParams();

  // Fetch project data (still needed for any context, but not used directly)
  const { data: projectData, isLoading: projectLoading, isError } = useQuery({
    queryKey: ["project", id],
    queryFn: () => getProject(id),
    select: (res) => res.data,
  });

  // Fetch dashboard data (contains transfers)
  const { data: dashboardData, isLoading: dashboardLoading } = useQuery({
    queryKey: ["projectDashboard", id],
    queryFn: () => getProjectDashboard(id),
    select: (res) => res.data,
    enabled: !!id,
  });

  if (projectLoading || dashboardLoading) return <Loading />;
  if (isError || !projectData) return <NotFound />;

  // Transfers data (adjust path if needed)
  const transfers = dashboardData?.transfers?.transfers || [];

  return (
    <div className="space-y-8 p-6">
      <section>
        <h3 className="text-lg font-bold flex items-center gap-2 mb-4">
          <IoMdSwap className="text-blue-600" />
          التحويلات المالية
        </h3>
        <DataTable
          title=""
          icon={IoMdSwap}
          columns={[
            { header: "النوع", key: "type" },
            {
              header: "المشروع المرتبط",
              render: (row) => row.relatedProject?.name || "---",
            },
            { header: "القيمة", render: (row) => formatCurrency(row.value) },
            {
              header: "التاريخ",
              render: (row) => (row.date ? formatDate(row.date) : "---"),
            },
          ]}
          data={transfers}
        />
      </section>
    </div>
  );
}