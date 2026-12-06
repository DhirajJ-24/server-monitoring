import { Activity, LayoutDashboard } from "lucide-react";
import { NavLink, useLocation } from "react-router";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
} from "@/components/ui/sidebar";
import { isOnline } from "@/lib/status";
import { cn } from "@/lib/utils";
import type { ServerSnapshot } from "@/types/api";

export function AppSidebar({ snapshots }: { snapshots: ServerSnapshot[] }) {
  const { pathname } = useLocation();

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-1.5">
          <div className="flex size-8 items-center justify-center rounded-md bg-emerald-500/15 text-emerald-400">
            <Activity className="size-4" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold">Server Monitor</div>
            <div className="text-xs text-muted-foreground">AWS · ap-south-1</div>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={pathname === "/"}>
                  <NavLink to="/">
                    <LayoutDashboard />
                    <span>Overview</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Servers</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {snapshots.map(({ server }) => {
                const to = `/servers/${encodeURIComponent(server.id)}`;
                return (
                  <SidebarMenuItem key={server.id}>
                    <SidebarMenuButton asChild isActive={pathname === to}>
                      <NavLink to={to}>
                        <span
                          className={cn("size-2 rounded-full", isOnline(server) ? "bg-emerald-400" : "bg-red-400")}
                        />
                        <span>{server.id}</span>
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
