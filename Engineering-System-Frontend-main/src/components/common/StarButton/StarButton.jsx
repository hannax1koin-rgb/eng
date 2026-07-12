import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FaStar } from "react-icons/fa";
import { togglePriority } from "../../../api/directorDashboardAPI";
import { PRIORITY_COLORS, getVisiblePriorityLevels, getUserPriorityLevel, canUserAddPriority } from "../../../constants/priorityConstants";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";

export default function StarButton({ docId, priorities = [], size = "sm", showTooltip = true }) {
  const queryClient = useQueryClient();
  const { user } = useSelector((state) => state.auth);
  const visibleLevels = getVisiblePriorityLevels(user);

  const userLevel = getUserPriorityLevel(user);
  const userCanAddPriority = canUserAddPriority(user);
  const userHasPriority = priorities.some((p) => p.level === userLevel);

  // Get the color for the user's level if they have priority
  const userColor = userHasPriority ? (PRIORITY_COLORS[userLevel]?.star || "text-gray-300") : "text-gray-300";

  // Get all visible levels that have prioritized this item
  const activeLevels = visibleLevels.filter((lvl) => priorities.some((p) => p.level === lvl));

  const toggleMutation = useMutation({
    mutationFn: () => togglePriority(docId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["priorities"] });
      queryClient.invalidateQueries({ queryKey: ["proposed-priorities"] });
      queryClient.invalidateQueries({ queryKey: ["battalion-priorities"] });
      queryClient.invalidateQueries({ queryKey: ["home-tasks"] });
      queryClient.invalidateQueries({ queryKey: ["notification-count"] });
      queryClient.invalidateQueries({ queryKey: ["expense-forms"] });
      queryClient.invalidateQueries({ queryKey: ["payment-statement-home"] });
      queryClient.invalidateQueries({ queryKey: ["disbursement-table"] });
    },
    onError: () => toast.error("حدث خطأ"),
  });

  const sizeMap = { sm: "size-4", md: "size-5", lg: "size-6" };
  const starSize = sizeMap[size] || "size-4";

  return (
    <div className="flex items-center gap-0.5" title={showTooltip ? activeLevels.map(l => PRIORITY_COLORS[l]?.label).join(", ") : undefined}>
      {/* Show stars for visible levels that are active */}
      {activeLevels.map((lvl) => (
        <FaStar key={lvl} className={`${starSize} ${PRIORITY_COLORS[lvl]?.star || "text-gray-300"}`} />
      ))}
      {/* Clickable star for the user to toggle their own priority */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          if (userCanAddPriority) toggleMutation.mutate();
        }}
        disabled={!userCanAddPriority || toggleMutation.isPending}
        className={`${starSize} transition ${
          userCanAddPriority
            ? `cursor-pointer ${userHasPriority ? userColor : "text-gray-300 hover:text-amber-400"} hover:scale-110`
            : "cursor-not-allowed text-gray-200"
        }`}
        title={userCanAddPriority ? (userHasPriority ? "إزالة الأولوية" : "إضافة أولوية") : "ليست لديك صلاحية إضافة أولوية"}
      >
        <FaStar className="size-full" />
      </button>
    </div>
  );
}
