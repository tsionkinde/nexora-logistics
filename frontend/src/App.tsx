
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import Login from "./pages/auth/Login";
import Vehicles from "./pages/admin/Vehicles";
import Assignments from "./pages/admin/Assignments";
import Dashboard from "./pages/admin/Dashboard";
import Orders from "./pages/admin/Orders";
import Shipments from "./pages/admin/Shipments";
import Deliveries from "./pages/admin/Deliveries";
import Drivers from "./pages/admin/Drivers";
import Settings from "./pages/admin/Settings";

import CustomerDashboard from "./pages/customer/CustomerDashboard";
import DriverDashboard from "./pages/driver/DriverDashboard";

import ProtectedRoute from "./components/common/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          {/* Admin and Staff routes */}
          <Route element={<ProtectedRoute allowedRoles={["ADMIN", "STAFF"]} />}>
            <Route path="/admin" element={<Dashboard />} />
            <Route path="/admin/settings" element={<Settings />} />
            <Route path="/admin/orders" element={<Orders />} />
            <Route path="/admin/shipments" element={<Shipments />} />
            <Route path="/admin/deliveries" element={<Deliveries />} />
            <Route path="/admin/vehicles" element={<Vehicles />} />
            <Route path="/admin/drivers" element={<Drivers />} />
            <Route path="/admin/assignments" element={<Assignments />} />
            
          </Route>

          {/* Customer routes */}
          <Route element={<ProtectedRoute allowedRoles={["CUSTOMER"]} />}>
            <Route path="/customer" element={<CustomerDashboard />} />
          </Route>

          {/* Driver routes */}
          <Route element={<ProtectedRoute allowedRoles={["DRIVER"]} />}>
            <Route path="/driver" element={<DriverDashboard />} />
          </Route>

          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
