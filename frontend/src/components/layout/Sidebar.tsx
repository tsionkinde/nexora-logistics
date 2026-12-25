
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Truck,
  Users,
  Car,
  ClipboardList,
  BarChart3,
  Settings,
  Box,
} from "lucide-react";

import { NavLink } from "react-router-dom";

const menuItems = [
  {
    label: "Dashboard",
    path: "/admin",
    icon: LayoutDashboard,
    end: true,
  },
  {
    label: "Orders",
    path: "/admin/orders",
    icon: ShoppingCart,
  },
  {
    label: "Shipments",
    path: "/admin/shipments",
    icon: Package,
  },
  {
    label: "Deliveries",
    path: "/admin/deliveries",
    icon: Truck,
  },
  {
    label: "Drivers",
    path: "/admin/drivers",
    icon: Users,
  },
  {
    label: "Vehicles",
    path: "/admin/vehicles",
    icon: Car,
  },
  {
    label: "Assignments",
    path: "/admin/assignments",
    icon: ClipboardList,
  },
  {
    label: "Reports",
    path: "/admin/reports",
    icon: BarChart3,
  },
];

const Sidebar = () => {
  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col bg-[#101b35] text-white">
      {/* Branding */}
      <div className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500">
          <Box size={23} />
        </div>

        <div>
          <h1 className="text-xl font-bold tracking-wide">NEXORA</h1>
          <p className="text-xs text-slate-400">LOGISTICS</p>
        </div>
      </div>

      {/* Navigation */}
      <div className="px-5 pt-7">
        <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Main Menu
        </p>

        <nav className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.label}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition ${
                    isActive
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-900/30"
                      : "text-slate-400 hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Footer */}
      <div className="mt-auto border-t border-white/10 p-5">
        <NavLink
          to="/admin/settings"
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${
              isActive
                ? "bg-blue-600 text-white"
                : "text-slate-400 hover:bg-white/10 hover:text-white"
            }`
          }
        >
          <Settings size={19} />
          <span>Settings</span>
        </NavLink>

        <p className="mt-5 text-center text-xs text-slate-500">
          Nexora Logistics © 2026
        </p>
      </div>
    </aside>
  );
};

export default Sidebar;
