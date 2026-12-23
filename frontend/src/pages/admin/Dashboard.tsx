
import { useAuth } from "../../context/AuthContext";

const Dashboard = () => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Admin Dashboard
          </h1>

          <p className="text-slate-500 mt-2">
            Welcome, {user?.fullName}
          </p>
        </div>

        <button
          onClick={logout}
          className="bg-red-600 text-white px-5 py-2 rounded-lg"
        >
          Logout
        </button>
      </div>

      <div className="mt-10 bg-white p-8 rounded-xl shadow-sm">
        <h2 className="text-xl font-semibold">
          Nexora Logistics Management
        </h2>

        <p className="text-slate-500 mt-2">
          Your administrative dashboard will be built here.
        </p>

        <p className="mt-4">
          Role: <strong>{user?.role}</strong>
        </p>
      </div>
    </div>
  );
};

export default Dashboard;
