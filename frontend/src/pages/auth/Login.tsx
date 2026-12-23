
import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import axios from "axios";

import {
  Truck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Package,
  ShieldCheck,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

const Login = () => {
  const navigate = useNavigate();
  const { login, isAuthenticated, user } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isAuthenticated && user) {
    if (user.role === "CUSTOMER") {
      return <Navigate to="/customer" replace />;
    }

    if (user.role === "DRIVER") {
      return <Navigate to="/driver" replace />;
    }

    return <Navigate to="/admin" replace />;
  }

  const handleLogin = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const loggedInUser = await login(
        { email, password },
        rememberMe
      );

      if (
        loggedInUser.role === "ADMIN" ||
        loggedInUser.role === "STAFF"
      ) {
        navigate("/admin", { replace: true });
      } else if (loggedInUser.role === "CUSTOMER") {
        navigate("/customer", { replace: true });
      } else {
        navigate("/driver", { replace: true });
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
          "Unable to connect to the server."
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-white">

      {/* Branding section */}
      <section className="hidden lg:flex flex-col justify-between bg-slate-950 text-white p-12 xl:p-16">

        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-3 rounded-xl">
            <Truck size={28} />
          </div>

          <div>
            <h1 className="text-2xl font-bold">Nexora</h1>
            <p className="text-xs tracking-widest text-blue-300">
              LOGISTICS
            </p>
          </div>
        </div>

        <div className="max-w-lg">
          <div className="inline-flex items-center gap-2 bg-slate-800 px-4 py-2 rounded-full text-sm text-blue-300 mb-8">
            <Package size={16} />
            Smart logistics management
          </div>

          <h2 className="text-5xl xl:text-6xl font-bold leading-tight">
            Moving your
            <span className="text-blue-500"> business </span>
            forward.
          </h2>

          <p className="text-slate-400 text-lg mt-6 leading-relaxed">
            Manage orders, shipments, deliveries, and your
            fleet from one centralized platform.
          </p>

          <div className="grid grid-cols-2 gap-4 mt-12">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <Truck className="text-blue-400 mb-3" size={24} />
              <h3 className="font-semibold">Fleet management</h3>
              <p className="text-sm text-slate-400 mt-1">
                Manage drivers and vehicles.
              </p>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <ShieldCheck className="text-blue-400 mb-3" size={24} />
              <h3 className="font-semibold">Reliable tracking</h3>
              <p className="text-sm text-slate-400 mt-1">
                Monitor shipment progress.
              </p>
            </div>
          </div>
        </div>

        <p className="text-sm text-slate-500">
          © 2026 Nexora Logistics. All rights reserved.
        </p>
      </section>

      {/* Login form */}
      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">

          <div className="lg:hidden flex items-center gap-3 mb-12">
            <div className="bg-blue-600 text-white p-3 rounded-xl">
              <Truck size={26} />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              Nexora Logistics
            </h1>
          </div>

          <div className="mb-10">
            <p className="text-blue-600 font-semibold text-sm mb-3">
              WELCOME BACK
            </p>

            <h2 className="text-3xl font-bold text-slate-900">
              Sign in to your account
            </h2>

            <p className="text-slate-500 mt-3">
              Enter your credentials to access your dashboard.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">

            <div>
              <label className="block text-sm font-semibold mb-2 text-slate-700">
                Email address
              </label>

              <div className="relative">
                <Mail
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter your email"
                  className="w-full border border-slate-200 rounded-xl py-3.5 pl-12 pr-4 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2 text-slate-700">
                Password
              </label>

              <div className="relative">
                <Lock
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="w-full border border-slate-200 rounded-xl py-3.5 pl-12 pr-12 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm"
              >
                {error}
              </div>
            )}

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="remember"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
                className="w-4 h-4 accent-blue-600"
              />

              <label htmlFor="remember" className="text-sm text-slate-600">
                Remember me
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold rounded-xl py-4 flex items-center justify-center gap-3 transition"
            >
              {loading ? "Signing in..." : "Sign in"}
              {!loading && <ArrowRight size={19} />}
            </button>

          </form>

          <p className="text-center text-sm text-slate-400 mt-10">
            Secure access to Nexora Logistics
          </p>
        </div>
      </section>
    </div>
  );
};

export default Login;
