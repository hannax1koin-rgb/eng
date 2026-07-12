import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import api from "../../../api/axiosInstance";
import { logoutUser } from "../../../api/activityLogAPI";

export default function ActivityTracker({ user }) {
  const location = useLocation();
  const prevPathRef = useRef("");

  useEffect(() => {
    if (!user) return;
    if (prevPathRef.current === location.pathname) return;
    prevPathRef.current = location.pathname;

    const page = location.pathname;
    api.post("/activity-logs/page-view", { page }).catch((err) => console.warn("Activity tracking failed:", err));
  }, [location.pathname, user]);

  useEffect(() => {
    if (!user) return;
    const handleBeforeUnload = () => {
      navigator.sendBeacon?.(
        `${import.meta.env.VITE_API_URL || ""}/api/auth/logout`,
        ""
      );
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [user]);

  return null;
}
