import React from "react";
import ThemeButton from "../ThemeButton/ThemeButton";
import { BsLayoutSidebarReverse, BsBell, BsBellFill } from "react-icons/bs";
import { useDispatch, useSelector } from "react-redux";
import { toggleSidebar } from "../../../features/sidebar/sidebarSlice";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { getNotificationCount } from "../../../api/directorDashboardAPI";

export default function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  const isDirector = user?.role === "Manager" || user?.role === "Admin" || user?.role === "SUPER_ADMIN";
  const isBattalionUser = user?.office === "battalion";
  const notificationType = isDirector ? "director" : "battalion";
  const showNotifications = isDirector || isBattalionUser;

  const { data: notifData } = useQuery({
    queryKey: ["notification-count", notificationType],
    queryFn: () => getNotificationCount(notificationType),
    refetchInterval: 30000,
    enabled: !!user,
  });

  const count = notifData?.count || 0;

  return (
    <>
      <div className="w-full flex justify-between items-center px-5 py-4 bg-base">
        <BsLayoutSidebarReverse
          className="cursor-pointer"
          size={20}
          onClick={() => {
            dispatch(toggleSidebar());
          }}
        />
        <h1 className="text-2xl font-bold">ادارة النظام</h1>
        <div className="flex items-center gap-4">
          {showNotifications && (
            <button
              onClick={() => navigate("/notifications")}
              className="relative p-2 rounded-full hover:bg-base-200 transition-colors"
              title="الإشعارات"
            >
              {count > 0 ? (
                <BsBellFill className="text-amber-500" size={22} />
              ) : (
                <BsBell className="text-gray-500" size={22} />
              )}
              {count > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 shadow">
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </button>
          )}
          <ThemeButton />
        </div>
      </div>
    </>
  );
}