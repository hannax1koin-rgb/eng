import React, { Suspense } from "react";
import { Outlet } from "react-router";
import Loading from "../../common/Loading/Loading";

export default function GuestLayout() {
  return (
    <>
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </div>
    </>
  );
}
