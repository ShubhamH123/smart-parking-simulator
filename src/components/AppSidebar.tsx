// App sidebar — navigation across the simulator surfaces
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Radio,
  Map,
  Calendar,
  ListChecks,
  ShieldCheck,
  BarChart3,
  Cpu,
  Zap,
  Users,
  User,
  LogOut,
  ParkingCircle,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/store/auth-store";
import { useParking } from "@/store/parking-store";

const main = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Live Status", url: "/live", icon: Radio },
  { title: "Parking Map", url: "/map", icon: Map },
  { title: "Book a Slot", url: "/book", icon: Calendar },
  { title: "My Bookings", url: "/bookings", icon: ListChecks },
];
const systems = [
  { title: "Analytics", url: "/analytics", icon: BarChart3 },
  { title: "IoT Sensors", url: "/iot", icon: Cpu },
  { title: "Energy & EV", url: "/eee", icon: Zap },
  { title: "Interdisciplinary", url: "/interdisciplinary", icon: Users },
];
const account = [
  { title: "Admin", url: "/admin", icon: ShieldCheck },
  { title: "Profile", url: "/profile", icon: User },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const resetParking = useParking((s) => s.reset);
  const isActive = (p: string) => pathname === p || pathname.startsWith(p + "/");

  const handleSignOut = () => {
    signOut();
    resetParking();
    navigate("/login");
  };

  const renderGroup = (label: string, items: typeof main) => (
    <SidebarGroup>
      {!collapsed && <SidebarGroupLabel>{label}</SidebarGroupLabel>}
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((it) => (
            <SidebarMenuItem key={it.url}>
              <SidebarMenuButton asChild isActive={isActive(it.url)}>
                <Link to={it.url} className="flex items-center gap-2">
                  <it.icon className="h-4 w-4" />
                  {!collapsed && <span>{it.title}</span>}
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link to="/" className="flex items-center gap-2 px-2 py-1.5">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground neon-glow">
            <ParkingCircle className="h-4 w-4" />
          </div>
          {!collapsed && (
            <div className="leading-tight">
              <div className="text-sm font-semibold neon-text">SmartPark</div>
              <div className="text-[10px] text-muted-foreground">Simulator v1.0</div>
            </div>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent>
        {renderGroup("Main", main)}
        {renderGroup("Systems", systems)}
        {renderGroup("Account", account)}
      </SidebarContent>

      <SidebarFooter>
        {user ? (
          <button
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-2 rounded-md px-2 py-2 text-xs text-muted-foreground hover:bg-sidebar-accent"
          >
            <LogOut className="h-4 w-4" />
            {!collapsed && <span>Sign out ({user.email})</span>}
          </button>
        ) : (
          <Link
            to="/login"
            className="flex items-center gap-2 rounded-md px-2 py-2 text-xs hover:bg-sidebar-accent"
          >
            <User className="h-4 w-4" />
            {!collapsed && <span>Sign in</span>}
          </Link>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
