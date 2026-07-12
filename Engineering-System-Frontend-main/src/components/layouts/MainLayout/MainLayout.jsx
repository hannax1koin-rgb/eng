import React, { Suspense, useEffect } from "react";
import { Outlet } from "react-router";
import Navbar from "../../ui/Navbar/Navbar";
import Sidebar from "../../ui/Sidebar/Sidebar";
import { useDispatch, useSelector } from "react-redux";
import { fetchUserProfile } from "../../../features/auth/authSlice";
import Loading from "../../common/Loading/Loading";

export default function MainLayout() {
  const dispatch = useDispatch();
  const { token, user, initialized } = useSelector((state) => state.auth);

  useEffect(() => {
    if (token && !user && !initialized) {
      dispatch(fetchUserProfile());
    }
  }, [token, user, initialized, dispatch]);
  return (
    <>
      <div className="h-screen flex overflow-hidden">
        <Sidebar />

        <div className="flex-1 flex flex-col overflow-hidden">
          <Navbar />

          <section className="flex-1 overflow-y-auto p-4">
            <Suspense fallback={<Loading />}>
              <Outlet />
            </Suspense>
          </section>
        </div>
      </div>
    </>
  );
}
