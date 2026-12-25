
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, LogOut, Search, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const Topbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const query = searchTerm.trim();

    if (!query) return;

    navigate(`/admin/orders?search=${encodeURIComponent(query)}`);
    setSearchOpen(false);
  };

  return (
    <header className="relative flex min-h-20 items-center justify-between border-b border-slate-200 bg-white px-5 md:px-8">
      <div>
        <h2 className="text-xl font-bold text-slate-800">
          Dashboard Overview
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Welcome back, {user?.fullName || "Administrator"}
        </p>
      </div>

      <div className="flex items-center gap-3 md:gap-5">
        {searchOpen && (
          <form onSubmit={handleSearch} className="flex items-center gap-2">
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search orders..."
              autoFocus
              className="w-36 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 sm:w-52"
            />

            <button
              type="submit"
              aria-label="Submit search"
              className="rounded-lg bg-blue-600 p-2 text-white hover:bg-blue-700"
            >
              <Search size={18} />
            </button>

            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                setSearchTerm("");
              }}
              aria-label="Close search"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <X size={18} />
            </button>
          </form>
        )}

        {!searchOpen && (
          <button
            onClick={() => setSearchOpen(true)}
            aria-label="Open search"
            title="Search orders"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
          >
            <Search size={20} />
          </button>
        )}

        <button
          aria-label="Notifications"
          title="Notifications"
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
