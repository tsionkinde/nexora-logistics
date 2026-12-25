
import { useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Phone,
  ShieldCheck,
  Settings as SettingsIcon,
  LogOut,
  LockKeyhole,
} from "lucide-react";

import AdminLayout from "../../components/layout/AdminLayout";
import { useAuth } from "../../context/AuthContext";

const Settings = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Page heading */}
        <section>
          <h1 className="text-2xl font-bold text-slate-800">
            Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your account information and security.
          </p>
        </section>

        {/* Profile header */}
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-2xl font-bold text-blue-700">
              {user?.fullName?.charAt(0).toUpperCase() || "A"}
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-800">
                {user?.fullName || "Administrator"}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {user?.email}
              </p>
              <span className="mt-2 inline-flex rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                {user?.role || "ADMIN"}
              </span>
            </div>
          </div>
        </section>

        {/* Account information */}
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center gap-3 border-b border-slate-100 p-5">
            <User className="text-blue-600" size={21} />
            <div>
              <h2 className="font-bold text-slate-800">
                Account Information
              </h2>
              <p className="text-xs text-slate-500">
                Your registered account details.
              </p>
            </div>
          </div>

          <div className="grid gap-5 p-5 sm:grid-cols-2">
            <div>
              <p className="mb-2 flex items-center gap-2 text-sm text-slate-500">
                <User size={16} />
                Full Name
              </p>
              <p className="font-semibold text-slate-800">
                {user?.fullName || "Not available"}
              </p>
            </div>

            <div>
              <p className="mb-2 flex items-center gap-2 text-sm text-slate-500">
                <Mail size={16} />
                Email Address
              </p>
              <p className="font-semibold text-slate-800">
                {user?.email || "Not available"}
              </p>
            </div>

            <div>
              <p className="mb-2 flex items-center gap-2 text-sm text-slate-500">
                <Phone size={16} />
                Phone Number
              </p>
              <p className="font-semibold text-slate-800">
                {user?.phone || "Not provided"}
              </p>
            </div>

            <div>
              <p className="mb-2 flex items-center gap-2 text-sm text-slate-500">
                <ShieldCheck size={16} />
                Account Role
              </p>
              <p className="font-semibold text-slate-800">
                {user?.role || "Not available"}
              </p>
            </div>
          </div>
        </section>

        {/* Security */}
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center gap-3 border-b border-slate-100 p-5">
            <LockKeyhole className="text-blue-600" size={21} />
            <div>
              <h2 className="font-bold text-slate-800">
                Security
              </h2>
              <p className="text-xs text-slate-500">
                Account security information.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold text-slate-800">
                Password
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Password changes are not available yet.
              </p>
            </div>

            <span className="w-fit rounded-full bg-yellow-100 px-3 py-1 text-xs font-semibold text-yellow-700">
              Not implemented
            </span>
          </div>
        </section>

        {/* Session */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <SettingsIcon className="text-blue-600" size={21} />
            <div>
              <h2 className="font-bold text-slate-800">
                Session Management
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Sign out of your Nexora Logistics account.
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="mt-5 flex items-center gap-2 rounded-lg bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700"
          >
            <LogOut size={18} />
            Logout
          </button>
        </section>
      </div>
    </AdminLayout>
  );
};

export default Settings;
