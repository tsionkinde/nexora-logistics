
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

const menuItems = [
  { label: "Dashboard", icon: LayoutDashboard, active: true },
  { label: "Orders", icon: ShoppingCart },
  { label: "Shipments", icon: Package },
  { label: "Deliveries", icon: Truck },
  { label: "Drivers", icon: Users },
  { label: "Vehicles", icon: Car },
  { label: "Assignments", icon: ClipboardList },
  { label: "Reports", icon: BarChart3 },
];

const Sidebar = () => {
  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col bg-[#101b35] text-white">
      <div className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500">
          <Box size={23} />
        </div>

        <div>
          <h1 className="text-xl font-bold tracking-wide">NEXORA</h1>
          <p className="text-xs text-slate-400">LOGISTICS</p>
        </div>
      </div>

      <div className="px-5 pt-7">
        <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Main Menu
        </p>

        <nav className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium ${
                  item.active
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-900/30"
                    : "text-slate-400"
                }`}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </div>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto border-t border-white/10 p-5">
        <div className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-400">
          <Settings size={19} />
          <span>Settings</span>
        </div>

        <p className="mt-5 text-center text-xs text-slate-500">
          Nexora Logistics © 2026
        </p>
      </div>
    </aside>
  );
};

export default Sidebar;
