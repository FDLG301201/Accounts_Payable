import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect("/login");

  return (
    <div className="flex h-screen bg-slate-50">
      <Sidebar userRole={session.user.role} userName={session.user.name ?? undefined} />
      <div className="flex-1 flex flex-col ml-64 min-h-screen overflow-auto">
        {children}
      </div>
    </div>
  );
}
