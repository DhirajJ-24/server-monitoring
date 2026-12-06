import { Activity, Bell, LayoutDashboard, LogOut, UserRound } from "lucide-react";
import { NavLink, useLocation } from "react-router";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/button";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarHeader, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem,
} from "@/components/ui/sidebar";
import { isOnline } from "@/lib/status";
import { cn } from "@/lib/utils";
import type { ServerSnapshot } from "@/types/api";

export function AppSidebar({ snapshots, openAlertCount }: { snapshots: ServerSnapshot[]; openAlertCount: number }) {
  const { pathname } = useLocation();
  const { session, logout } = useAuth();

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
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={pathname === "/alerts"}>
                  <NavLink to="/alerts">
                    <Bell />
                    <span>Alerts</span>
                  </NavLink>
                </SidebarMenuButton>
                {openAlertCount > 0 && (
                  <SidebarMenuBadge className="bg-red-500/20 text-red-300 peer-data-active/menu-button:text-red-300">
                    {openAlertCount}
                  </SidebarMenuBadge>
                )}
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
      <SidebarFooter>
        <div className="flex items-center gap-2 px-2 py-1.5">
          <div className="flex size-7 items-center justify-center rounded-full bg-sidebar-accent">
            <UserRound className="size-3.5" />
          </div>
          <span className="flex-1 truncate text-sm">{session?.username}</span>
          <Button variant="ghost" size="icon" className="size-7" onClick={logout} title="Sign out">
            <LogOut className="size-4" />
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
