
import { Bell, LogOut, Search } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const Topbar = () => {
  const { user, logout } = useAuth();

  return (
    <header className="flex min-h-20 items-center justify-between border-b border-slate-200 bg-white px-5 md:px-8">
      <div>
        <h2 className="text-xl font-bold text-slate-800">
          Dashboard Overview
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Welcome back, {user?.fullName || "Administrator"}
        </p>
      </div>

      <div className="flex items-center gap-3 md:gap-5">
        <button
          aria-label="Search"
          className="hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100 sm:block"
        >
          <Search size={20} />
        </button>

        <button
          aria-label="Notifications"
          className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100"
        >
          <Bell size={20} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
        </button>

        <div className="hidden h-9 border-l border-slate-200 md:block" />

        <div className="hidden text-right sm:block">
          <p className="text-sm font-semibold text-slate-800">
            {user?.fullName}
          </p>
          <p className="text-xs text-slate-500">{user?.role}</p>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
          {user?.fullName?.charAt(0).toUpperCase() || "A"}
        </div>

        <button
          onClick={logout}
          title="Logout"
          aria-label="Logout"
          className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
        >
          <LogOut size={20} />
        </button>
      </div>
    </header>
  );
};

export default Topbar;
