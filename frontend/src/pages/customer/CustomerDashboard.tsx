
import { useAuth } from "../../context/AuthContext";

const CustomerDashboard = () => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <h1 className="text-3xl font-bold">
        Customer Dashboard
      </h1>

      <p className="text-slate-500 mt-2">
        Welcome, {user?.fullName}
      </p>

      <button
        onClick={logout}
        className="mt-6 bg-red-600 text-white px-5 py-2 rounded-lg"
      >
        Logout
      </button>
    </div>
  );
};

export default CustomerDashboard;
