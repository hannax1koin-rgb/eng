import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FaChevronDown, FaDownload, FaEdit, FaPlus, FaSave, FaTrash } from "react-icons/fa";
import toast from "react-hot-toast";

import Loading from "../../common/Loading/Loading";
import Button from "../../ui/Button/Button";
import FileInput from "../../ui/FileInput/FileInput";
import Input from "../../ui/Input/Input";
import Modal from "../../ui/Modal/Modal";
import getFileUrl from "../../../utils/getDownladLink";
import { useAuth } from "../../../hooks/useAuth";
import { translateError } from "../../../utils/errorTranslator";
import {
  deleteProjectSoilReport,
  deleteSoilReportFile,
  getProjectSoilReport,
  saveProjectSoilReport,
  uploadSoilReportFile,
} from "../../../api/soilReportAPI";

const MAX_FILE_SIZE_MB = 10;

export default function ProjectSoilReportForm({ projectId, organizationalUnits = [] }) {
  const queryClient = useQueryClient();
  const { hasPermission } = useAuth();
  const canEdit = hasPermission("projects:update:project", organizationalUnits);

  const [type, setType] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [files, setFiles] = React.useState([]);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [isExpanded, setIsExpanded] = React.useState(true);

  const { data, isLoading } = useQuery({
    queryKey: ["soilReport", projectId],
    queryFn: () => getProjectSoilReport(projectId),
    select: (res) => res?.data || null,
  });

  React.useEffect(() => {
    if (!data) {
      setType("");
      setNotes("");
      setFiles([]);
      setIsExpanded(false);
      return;
    }

    setType(data.type || "");
    setNotes(data.notes || "");
    setFiles(Array.isArray(data.files) ? data.files : []);
    setIsExpanded(true);
  }, [data]);

  const uploadMutation = useMutation({
    mutationFn: uploadSoilReportFile,
    onSuccess: (response) => {
      setFiles((prev) => [...prev, response.data]);
      toast.success("تم رفع الملف بنجاح");
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const saveMutation = useMutation({
    mutationFn: saveProjectSoilReport,
    onSuccess: () => {
      toast.success("تم حفظ تقرير التربة بنجاح");
      setIsModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ["soilReport", projectId] });
      queryClient.invalidateQueries({ queryKey: ["project", projectId] });
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const removeFileMutation = useMutation({
    mutationFn: deleteSoilReportFile,
    onSuccess: (response) => {
      setFiles(response?.data?.files || []);
      toast.success("تم حذف الملف");
      queryClient.invalidateQueries({ queryKey: ["soilReport", projectId] });
      queryClient.invalidateQueries({ queryKey: ["project", projectId] });
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const removeReportMutation = useMutation({
    mutationFn: deleteProjectSoilReport,
    onSuccess: () => {
      setType("");
      setNotes("");
      setFiles([]);
      setIsExpanded(false);
      setIsModalOpen(false);
      toast.success("تم حذف تقرير التربة");
      queryClient.invalidateQueries({ queryKey: ["soilReport", projectId] });
      queryClient.invalidateQueries({ queryKey: ["project", projectId] });
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  if (isLoading) return <Loading />;

  const handleFilesChange = async (event) => {
    const selected = Array.from(event.target.files || []);
    if (!selected.length) return;

    for (const file of selected) {
      const extension = (file.name.split(".").pop() || "").toLowerCase();
      if (file.type !== "application/pdf" || extension !== "pdf") {
        toast.error("يسمح فقط برفع ملفات PDF");
        continue;
      }

      if (!file.size || file.size <= 0) {
        toast.error("لا يمكن رفع ملف فارغ");
        continue;
      }

      if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
        toast.error(`الحد الأقصى لحجم الملف ${MAX_FILE_SIZE_MB} MB`);
        continue;
      }

      try {
        await uploadMutation.mutateAsync({ projectId, file });
      } catch (_) {
        // The mutation onError handler shows the user-facing upload message.
      }
    }

    event.target.value = "";
  };

  const handleSave = (event) => {
    event.preventDefault();

    if (!type.trim()) {
      toast.error("حقل النوع مطلوب");
      return;
    }

    saveMutation.mutate({
      projectId,
      payload: {
        type,
        notes,
        files,
      },
    });
  };

  const totalSizeMb = (files.reduce((sum, item) => sum + (Number(item?.size) || 0), 0) / (1024 * 1024)).toFixed(2);

  const openCreateModal = () => {
    setType("");
    setNotes("");
    setFiles([]);
    setIsModalOpen(true);
  };

  const openEditModal = () => {
    setType(data?.type || "");
    setNotes(data?.notes || "");
    setFiles(Array.isArray(data?.files) ? data.files : []);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex justify-end mb-4">
        {canEdit && (
          <Button type="button" icon={<FaPlus />} onClick={data ? openEditModal : openCreateModal}>
            {data ? "تعديل تقرير التربة" : "إضافة تقرير التربة"}
          </Button>
        )}
      </div>

      {!data ? (
        <div title="لا يوجد تقرير تربة" />
      ) : (
        <div className="my-3 rounded-lg border border-primary-500 bg-primary-50 text-primary-content-50 dark:bg-primary-900 dark:text-primary-content-900">
          <div
            className="flex items-center justify-between p-4 cursor-pointer select-none"
            onClick={() => setIsExpanded((prev) => !prev)}
          >
            <div className="flex gap-4 items-center">
              <div className="pe-2 border-e border-primary-500">
                <h6 className="text-lg font-semibold">
                  نوع التقرير:<span className="ms-2 font-normal">{type || "-"}</span>
                </h6>
                <p className="text-sm opacity-80">
                  عدد الملفات:<span className="ms-2">{files.length}</span>
                </p>
              </div>
              <span className="bg-primary-200/40 dark:bg-primary-700/40 px-4 py-1 border border-primary-500 rounded-full text-xs">
                <span className="me-2">إجمالي الحجم</span>
                {totalSizeMb} MB
              </span>
            </div>
            <div className="flex items-center gap-4">
              {canEdit && (
                <Button
                  type="button"
                  size="sm"
                  icon={<FaEdit />}
                  onClick={(event) => {
                    event.stopPropagation();
                    openEditModal();
                  }}
                >
                  تعديل
                </Button>
              )}
              <FaChevronDown className={`transition-transform duration-300 ${isExpanded ? "rotate-180" : ""}`} />
            </div>
          </div>

          <div className={`overflow-hidden transition-all duration-300 ${isExpanded ? "max-h-[2000px] p-4 pt-0" : "max-h-0"}`}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-md border border-primary-600 p-3 h-fit col-span-full">
                <h6 className="mb-3 font-semibold border-b border-primary-600 pb-1">الملاحظات</h6>
                <p className="text-sm whitespace-pre-wrap">{notes || "لا توجد ملاحظات"}</p>
              </div>

              <div className="rounded-md border border-primary-600 p-3 h-fit col-span-full">
                <h6 className="mb-3 font-semibold border-b border-primary-600 pb-1">ملفات تقرير التربة</h6>
                {files.length === 0 ? (
                  <p className="text-sm opacity-70">لا توجد ملفات مرفوعة.</p>
                ) : (
                  <div className="space-y-3">
                    {files.map((fileItem) => (
                      <div key={fileItem._id || fileItem.file} className="p-3 rounded-md shadow flex justify-between items-center">
                        <div className="flex flex-col items-end">
                          <span className="text-sm font-light">{fileItem.originalName || fileItem.file?.split("/").pop()}</span>
                          <span className="text-xs opacity-70">{((Number(fileItem?.size) || 0) / (1024 * 1024)).toFixed(2)} MB</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            icon={<FaDownload />}
                            onClick={() => window.open(getFileUrl(fileItem.file), "_blank")}
                          />
                          {canEdit && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              icon={<FaTrash />}
                              onClick={() => {
                                if (!window.confirm("هل أنت متأكد من حذف هذا الملف؟")) return;
                                removeFileMutation.mutate({ projectId, fileId: fileItem._id });
                              }}
                            />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {canEdit && (
                <div className="col-span-full flex justify-end">
                  <Button
                    type="button"
                    variant="danger"
                    onClick={() => {
                      if (!window.confirm("هل تريد حذف تقرير التربة بالكامل؟")) return;
                      removeReportMutation.mutate(projectId);
                    }}
                    disabled={removeReportMutation.isPending}
                  >
                    حذف التقرير
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setType(data?.type || "");
          setNotes(data?.notes || "");
          setFiles(Array.isArray(data?.files) ? data.files : []);
        }}
        title={data ? "تعديل تقرير التربة" : "إضافة تقرير التربة"}
        size="xl"
        closeOnOverlayClick={false}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 space-y-4">
            <Input
              label="النوع"
              value={type}
              onChange={(e) => setType(e.target.value)}
              disabled={!canEdit || saveMutation.isPending}
              required
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">الملاحظات</label>
              <textarea
                rows={5}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring focus:ring-blue-200 outline-none"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={!canEdit || saveMutation.isPending}
                placeholder="اكتب أي ملاحظات تخص التربة"
              />
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <label className="block text-sm font-medium text-gray-700">الملفات (PDF)</label>
              <span className="text-xs text-gray-500">
                {files.length} ملف - {totalSizeMb} MB
              </span>
            </div>

            {canEdit && (
              <div className="rounded-lg border border-dashed border-gray-300 p-4 bg-gray-50">
                <FileInput
                  label="ملف تقرير التربة"
                  id="soil-report-files"
                  accept="application/pdf,.pdf"
                  multiple
                  onChange={handleFilesChange}
                  disabled={uploadMutation.isPending || saveMutation.isPending}
                />
                <p className="text-xs text-gray-500 mt-2">يمكنك رفع أكثر من ملف PDF ثم حفظ التقرير.</p>
              </div>
            )}

            {uploadMutation.isPending && <p className="text-sm text-blue-600">جاري رفع الملفات...</p>}

            <div className="overflow-x-auto border border-gray-200 rounded-lg">
              {files.length === 0 && <p className="text-sm text-gray-500 p-3">لا توجد ملفات مرفوعة حالياً.</p>}
              {files.length > 0 && (
                <table className="min-w-full text-sm">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="text-right px-4 py-3 font-semibold text-gray-700">اسم الملف</th>
                      <th className="text-right px-4 py-3 font-semibold text-gray-700">الحجم</th>
                      <th className="text-right px-4 py-3 font-semibold text-gray-700">تاريخ الرفع</th>
                      <th className="text-right px-4 py-3 font-semibold text-gray-700">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {files.map((fileItem) => (
                      <tr key={fileItem._id || fileItem.file} className="border-t">
                        <td className="px-4 py-3 text-gray-700 max-w-[320px] truncate">
                          {fileItem.originalName || fileItem.file?.split("/").pop()}
                        </td>
                        <td className="px-4 py-3 text-gray-700">{((Number(fileItem?.size) || 0) / (1024 * 1024)).toFixed(2)} MB</td>
                        <td className="px-4 py-3 text-gray-700">
                          {fileItem.uploadedAt ? new Date(fileItem.uploadedAt).toLocaleDateString("ar-EG") : "-"}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              icon={<FaDownload />}
                              onClick={() => window.open(getFileUrl(fileItem.file), "_blank")}
                            />
                            {canEdit && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                icon={<FaTrash />}
                                onClick={() => {
                                  if (!window.confirm("هل أنت متأكد من حذف هذا الملف؟")) return;
                                  removeFileMutation.mutate({ projectId, fileId: fileItem._id });
                                }}
                              />
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 justify-end">
            <Button type="submit" disabled={saveMutation.isPending || uploadMutation.isPending}>
              {saveMutation.isPending ? (
                "جاري الحفظ..."
              ) : (
                <>
                  <FaSave />
                  <span className="mr-2">حفظ</span>
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setIsModalOpen(false);
                setType(data?.type || "");
                setNotes(data?.notes || "");
                setFiles(Array.isArray(data?.files) ? data.files : []);
              }}
            >
              <span className="mr-2">إلغاء</span>
            </Button>
          </div>
        </form>
      </Modal>

      {!canEdit && <span className="text-sm text-gray-500">عرض فقط - لا تمتلك صلاحية التعديل.</span>}
    </div>
  );
}
