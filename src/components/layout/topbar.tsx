"use client";
import { Bell } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface TopbarProps {
  title: string;
  userName?: string;
  userRole?: string;
}

export function Topbar({ title, userName, userRole }: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-white/95 backdrop-blur px-6 shadow-sm">
      <h1 className="text-lg font-semibold text-slate-800">{title}</h1>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="flex flex-col items-end">
            <span className="text-sm font-medium text-slate-700">{userName}</span>
            <Badge variant={userRole === "ADMINISTRADOR" ? "default" : "secondary"} className="text-[10px] h-4">
              {userRole === "ADMINISTRADOR" ? "Administrador" : "Operador"}
            </Badge>
          </div>
          <div className="h-8 w-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-sm font-bold">
            {userName?.charAt(0).toUpperCase() ?? "U"}
          </div>
        </div>
      </div>
    </header>
  );
}
