import { useQuery } from "@tanstack/react-query";
import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getPanelById } from "../../../api/panelsAPI";
import Loading from "../../common/Loading/Loading";
import toast from "react-hot-toast";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import getFileUrl from "../../../utils/getDownladLink";
import { BsDownload } from "react-icons/bs";

export default function PanelsDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: panel, isLoading } = useQuery({
    queryKey: ["panel", id],
    queryFn: () => getPanelById(id),
    onError: (error) => {
      toast.error("حدث خطاء اثناء جلب اللوحة");
      navigate("/panels");
    },
    select: (res) => res.data,
  });

  if (isLoading) {
    return <Loading />;
  }

  return (
    <>
      {panel && (
        <section>
          <div className="w-fit">
            <PageTitle title="تفاصيل اللوحة" subTitle={panel?.project?.name} />
          </div>
          <div className="grid grid-cols-1 gap-3 my-4">
            <div className="p-3 shadow rounded-lg bg-white">
              <h3 className="my-2 py-2 text-2xl font-extrabold">
                بيانات اللوحة العامة
              </h3>
              <ul className="list-disc list-inside space-y-4 mb-8">
                <li>
                  <span className="lg:w-1/4 inline-block font-bold text-nowrap pe-2">
                    المشروع
                  </span>
                  <span className="inline-block">
                    {panel?.project?.name || "----"}
                  </span>
                </li>
                <li>
                  <span className="lg:w-1/4 inline-block font-bold text-nowrap pe-2">
                    عدد العناصر
                  </span>
                  <span className="inline-block">
                    {panel?.itemsCount || "----"}
                  </span>
                </li>
                <li>
                  <span className="lg:w-1/4 inline-block font-bold text-nowrap pe-2">
                    تاريخ الإنشاء
                  </span>
                  <span className="inline-block">
                    {panel?.createdAt
                      ? new Date(panel.createdAt).toLocaleDateString("ar-EG", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        })
                      : "----"}
                  </span>
                </li>
              </ul>

              {/* Version 1 Section */}
              <div className="mt-8 border-t pt-6">
                <h3 className="text-xl font-bold mb-4 text-blue-700">
                  النسخة الأولى (v1)
                </h3>
                <VersionDetails items={panel.v1} />
              </div>

              {/* Version 2 Section */}
              {panel.v2 && panel.v2.length > 0 && (
                <div className="mt-12 border-t pt-6">
                  <h3 className="text-xl font-bold mb-4 text-green-700">
                    النسخة الثانية (v2)
                  </h3>
                  <VersionDetails items={panel.v2} />
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

const VersionDetails = ({ items }) => {
  if (!items || items.length === 0) {
    return <p className="text-gray-500 italic">لا توجد بيانات لهذه النسخة</p>;
  }

  return (
    <div className="space-y-6">
      {items.map((item, itemIndex) => (
        <div key={itemIndex} className="border rounded-lg p-4 bg-gray-50">
          <h4 className="font-bold text-lg mb-2">
            العنصر {itemIndex + 1}: {item.title}
          </h4>
          <p className="text-sm text-gray-600 mb-3">عدد اللوحات: {item.count}</p>

          {item.files && item.files.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {item.files.map((fileGroup, fileIndex) => (
                <div key={fileIndex} className="border rounded p-3 bg-white">
                  <h5 className="font-semibold mb-2 text-sm">
                    اللوحة {fileIndex + 1}
                  </h5>
                  <div className="space-y-2">
                    {fileGroup.scan && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs truncate">
                          Scan: {fileGroup.scan.fileName || "ملف"}
                        </span>
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() =>
                            window.open(
                              getFileUrl(fileGroup.scan.fileUrl || fileGroup.scan),
                              "_blank"
                            )
                          }
                          icon={<BsDownload />}
                        >
                          تحميل
                        </Button>
                      </div>
                    )}
                    {fileGroup.zip && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs truncate">
                          ZIP: {fileGroup.zip.fileName || "ملف"}
                        </span>
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() =>
                            window.open(
                              getFileUrl(fileGroup.zip.fileUrl || fileGroup.zip),
                              "_blank"
                            )
                          }
                          icon={<BsDownload />}
                        >
                          تحميل
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
