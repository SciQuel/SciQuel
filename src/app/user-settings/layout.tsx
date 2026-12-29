"use client";

import Sidebar from "@/components/UserSettings/Sidebar";
import { useSession } from "next-auth/react";

export default function Layout(props: { children: React.ReactNode }) {
  const { data: session } = useSession();
  if (!session) {
    return (
      <div className="min-h-screen bg-[#F8F8FF] px-8 dark:bg-gray-900 dark:text-white">
        <p>You need to sign in to view this page</p>
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-[#F8F8FF] px-8 dark:bg-gray-900 dark:text-white md:grid md:grid-cols-[14rem_minmax(0,1fr)] md:gap-8">
      <Sidebar />
      <div className="min-w-0">{props.children}</div>
    </div>
  );
}
