import React, { useState } from "react";
import PropTypes from "prop-types";
import { useQuery } from "@tanstack/react-query";
import { IoMdSwap, IoIosArrowUp, IoIosArrowDown } from "react-icons/io";
import { FaDownload, FaFilePdf, FaFileArchive } from "react-icons/fa";
import { getAllPanels } from "../../../api/panelsAPI";
import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import CardHeader from "../../ui/Card/CardHeader";
import CardBody from "../../ui/Card/CardBody";
import Loading from "../../common/Loading/Loading";
import formatDate from "../../../utils/formatDate";
import getFileUrl from "../../../utils/getDownladLink";

// ----------------------------------------------------------------------
// Helper: extract relative URL from file object
// ----------------------------------------------------------------------
const extractFileUrl = (file) => {
  if (!file) return null;
  if (typeof file === "string") return file;
  if (file?.fileUrl && typeof file.fileUrl === "string") return file.fileUrl;
  return null;
};

// ----------------------------------------------------------------------
// FileDisplay Subcomponent
// ----------------------------------------------------------------------
const FileDisplay = ({ label, file, icon }) => {
  const relativeUrl = extractFileUrl(file);
  const fullUrl = relativeUrl ? getFileUrl(relativeUrl) : "";

  return (
    <div className="flex items-center justify-between p-2 bg-white dark:bg-gray-800 rounded border">
      <div className="flex items-center gap-2 min-w-0">
        {icon}
        <span className="text-sm truncate" title={label}>
          {label}
        </span>
      </div>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="xs"
          onClick={() => fullUrl && window.open(fullUrl, "_blank")}
          icon={<FaDownload />}
          disabled={!fullUrl}
        />
      </div>
    </div>
  );
};

FileDisplay.propTypes = {
  label: PropTypes.string.isRequired,
  file: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
  icon: PropTypes.node.isRequired,
};

// ----------------------------------------------------------------------
// PanelItem Subcomponent (replaces renderItem)
// ----------------------------------------------------------------------
const PanelItem = ({ item, itemIdx }) => {
  return (
    <div className="border rounded-lg p-4 bg-gray-50 dark:bg-gray-700/50">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <FaFilePdf className="text-red-500 text-xl" />
          <span className="font-medium">
            العنصر {itemIdx + 1}: {item.title}
          </span>
        </div>
        <span className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded-full">
          {item.count} لوحة
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {item.files?.map((fileGroup, fileIdx) => (
          <React.Fragment key={fileIdx}>
            {fileGroup.scan && (
              <FileDisplay
                label={`ملف المسح - اللوحة ${fileIdx + 1}`}
                file={fileGroup.scan}
                icon={<FaFilePdf className="text-red-500" />}
              />
            )}
            {fileGroup.zip && (
              <FileDisplay
                label={`الملف المضغوط - اللوحة ${fileIdx + 1}`}
                file={fileGroup.zip}
                icon={<FaFileArchive className="text-orange-500" />}
              />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

PanelItem.propTypes = {
  item: PropTypes.shape({
    title: PropTypes.string,
    count: PropTypes.number,
    files: PropTypes.array,
  }).isRequired,
  itemIdx: PropTypes.number.isRequired,
};

// ----------------------------------------------------------------------
// PanelCard Subcomponent
// ----------------------------------------------------------------------
const PanelCard = ({ panel, onAddV2 }) => {
  const [showAll, setShowAll] = useState(false);

  const totalItems = (panel.v1?.length || 0) + (panel.v2?.length || 0);
  const displayV1 = showAll ? panel.v1 : panel.v1?.slice(0, 2);
  const displayV2 = showAll ? panel.v2 : panel.v2?.slice(0, 2);

  const handleAddV2Click = () => {
    if (typeof onAddV2 === "function") {
      onAddV2(panel);
    }
  };

  return (
    <Card className="bg-white dark:bg-gray-800">
      <CardHeader>
        <div className="flex items-center justify-between w-full">
          <h4 className="text-lg font-bold flex items-center gap-2">
            <FaFilePdf className="text-blue-600" />
            لوحة #{panel._id.slice(-6)}
          </h4>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500">
              {formatDate(panel.createdAt)} | {panel.itemsCount} عنصر
            </span>
            {panel.v2?.length ? (
              <span className="text-sm text-green-600 dark:text-green-400 font-medium">
                تمت إضافة النسخة الثانية
              </span>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={handleAddV2Click}
                icon={<IoMdSwap />}
              >
                إضافة نسخة ثانية
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardBody>
        <div className="space-y-6 grid grid-cols-2 md:grid-cols-2 lg:grid-cols-2 gap-4">
          {/* v1 Section */}
          {displayV1?.length > 0 && (
            <div className="mt-4">
              <h5 className="text-md font-semibold text-blue-700 mb-3">النسخة الأولى (v1)</h5>
              <div>
                {displayV1.map((item, itemIdx) => (
                  <PanelItem key={itemIdx} item={item} itemIdx={itemIdx} />
                ))}
              </div>
            </div>
          )}

          {/* v2 Section */}
          {displayV2?.length > 0 && (
            <div className="mt-4">
              <h5 className="text-md font-semibold text-green-700 mb-3">النسخة الثانية (v2)</h5>
              <div>
                {displayV2.map((item, itemIdx) => (
                  <PanelItem key={itemIdx} item={item} itemIdx={itemIdx} />
                ))}
              </div>
            </div>
          )}
        </div>

        {totalItems > 4 && (
          <div className="mt-4 text-center">
            <button
              onClick={() => setShowAll(!showAll)}
              className="text-blue-600 hover:underline text-sm"
            >
              {showAll ? "عرض أقل" : `عرض الكل (${totalItems})`}
            </button>
          </div>
        )}
      </CardBody>
    </Card>
  );
};

PanelCard.propTypes = {
  panel: PropTypes.shape({
    _id: PropTypes.string.isRequired,
    createdAt: PropTypes.string,
    itemsCount: PropTypes.number,
    v1: PropTypes.array,
    v2: PropTypes.array,
  }).isRequired,
  onAddV2: PropTypes.func,
};

PanelCard.defaultProps = {
  onAddV2: () => {},
};

// ----------------------------------------------------------------------
// Main Component: ProjectPanelList
// ----------------------------------------------------------------------
export default function ProjectPanelList({ projectId, onAddV2 }) {
  const [isOpen, setIsOpen] = useState(true);

  const { data, isLoading, error } = useQuery({
    queryKey: ["projectPanels", projectId],
    queryFn: async () => {
      const filter = { project: projectId };
      const response = await getAllPanels({
        limit: 1000,
        filters: JSON.stringify(filter),
      });
      return response?.data || [];
    },
    enabled: !!projectId,
  });

  const panels = (data || []).filter((panel) => {
    const panelProjectId = typeof panel?.project === "string" ? panel.project : panel?.project?._id;
    return panelProjectId === projectId;
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loading size="small" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center text-red-500 py-4">
        حدث خطأ أثناء تحميل اللوحات
      </div>
    );
  }

  return (
    <section className="mt-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold flex items-center gap-2">
          <IoMdSwap className="text-blue-600" />
          اللوحات
        </h3>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
        >
          {isOpen ? <IoIosArrowUp size={20} /> : <IoIosArrowDown size={20} />}
        </button>
      </div>

      {isOpen && (
        <div className="space-y-6">
          {panels.length === 0 ? (
            <p className="text-center text-gray-500 py-4">لا توجد لوحات لهذا المشروع</p>
          ) : (
            panels.map((panel) => (
              <PanelCard key={panel._id} panel={panel} onAddV2={onAddV2} />
            ))
          )}
        </div>
      )}
    </section>
  );
}

ProjectPanelList.propTypes = {
  projectId: PropTypes.string.isRequired,
  onAddV2: PropTypes.func,
};

ProjectPanelList.defaultProps = {
  onAddV2: () => {},
};
