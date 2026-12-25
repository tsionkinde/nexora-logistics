
import { useCallback, useEffect, useState } from "react";
import {
  Package,
  Clock,
  Truck,
  CheckCircle2,
  RefreshCw,
  LogOut,
  MapPin,
  AlertCircle,
  Plus,
  X,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import {
  getOrders,
  createOrder,
  type Order,
  type CreateOrderData,
} from "../../services/orderService";

const CustomerDashboard = () => {
  const { user, logout } = useAuth();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState<CreateOrderData>({
    pickupAddress: "",
    destinationAddress: "",
    recipientName: "",
    recipientPhone: "",
    notes: "",
  });

  const loadOrders = useCallback(async () => {
    setError("");

    try {
      const data = await getOrders();
      setOrders(data);
    } catch (err) {
      console.error("Failed to load orders:", err);
      setError("Unable to load your orders. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadOrders();
  };

  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleCreateOrder = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setSuccess("");
    setSubmitting(true);

    try {
      const newOrder = await createOrder(formData);

      setOrders((previous) => [newOrder, ...previous]);

      setFormData({
        pickupAddress: "",
        destinationAddress: "",
        recipientName: "",
        recipientPhone: "",
        notes: "",
      });

      setShowForm(false);
      setSuccess(`Order ${newOrder.orderNumber} created successfully!`);
    } catch (err) {
      console.error("Order creation failed:", err);

      if (
        typeof err === "object" &&
        err !== null &&
        "response" in err
      ) {
        const axiosError = err as {
          response?: { data?: { message?: string } };
        };

        setError(
          axiosError.response?.data?.message ||
          "Unable to create your order."
        );
      } else {
        setError("Unable to create your order. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const pendingOrders = orders.filter(
    (order) => order.status === "PENDING"
  ).length;

  const activeOrders = orders.filter((order) =>
    ["CONFIRMED", "PROCESSING", "READY_FOR_DISPATCH"].includes(
      order.status
    )
  ).length;

  const completedOrders = orders.filter(
    (order) => order.status === "COMPLETED"
  ).length;

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return "bg-green-100 text-green-700";
      case "CANCELLED":
        return "bg-red-100 text-red-700";
      case "CONFIRMED":
      case "PROCESSING":
      case "READY_FOR_DISPATCH":
        return "bg-blue-100 text-blue-700";
      default:
        return "bg-amber-100 text-amber-700";
    }
  };

  const statistics = [
    {
      label: "Total Orders",
      value: orders.length,
      icon: Package,
      color: "bg-blue-100 text-blue-600",
    },
    {
      label: "Pending Orders",
      value: pendingOrders,
      icon: Clock,
      color: "bg-amber-100 text-amber-600",
    },
    {
      label: "Active Orders",
      value: activeOrders,
      icon: Truck,
      color: "bg-indigo-100 text-indigo-600",
    },
    {
      label: "Completed Orders",
      value: completedOrders,
      icon: CheckCircle2,
      color: "bg-green-100 text-green-600",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50">

      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 text-white p-3 rounded-xl">
              <Truck size={24} />
            </div>

            <div>
              <h1 className="text-xl font-bold text-slate-900">
                Nexora Logistics
              </h1>
              <p className="text-xs text-slate-500">
                CUSTOMER PORTAL
              </p>
            </div>
          </div>

          <button
            onClick={logout}
            className="flex items-center gap-2 text-sm font-semibold text-red-600 hover:bg-red-50 px-4 py-2 rounded-lg"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">

        {/* Welcome */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <p className="text-blue-600 text-sm font-semibold mb-2">
              CUSTOMER OVERVIEW
            </p>

            <h2 className="text-3xl font-bold text-slate-900">
              Welcome, {user?.fullName}
            </h2>

            <p className="text-slate-500 mt-2">
              Manage your delivery orders and track your shipments.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleRefresh}
              disabled={loading || refreshing}
              className="flex items-center gap-2 bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-50 px-4 py-3 rounded-xl font-semibold text-slate-700"
            >
              <RefreshCw
                size={18}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              onClick={() => {
                setShowForm(true);
                setError("");
                setSuccess("");
              }}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-xl font-semibold"
            >
              <Plus size={19} />
              New Order
            </button>
          </div>
        </div>

        {/* Messages */}
        {success && (
          <div className="mb-6 bg-green-50 border border-green-200 text-green-700 p-4 rounded-xl">
            {success}
          </div>
        )}

        {error && !showForm && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl">
            {error}
          </div>
        )}

        {/* Create Order Form */}
        {showForm && (
          <section className="bg-white border border-slate-200 rounded-2xl shadow-sm mb-8">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  Create Delivery Order
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  Enter the pickup and delivery information.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="p-2 rounded-lg hover:bg-slate-100"
                aria-label="Close form"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="p-6 space-y-5">

              <div className="grid md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-semibold mb-2 text-slate-700">
                    Pickup Address *
                  </label>
                  <input
                    name="pickupAddress"
                    value={formData.pickupAddress}
                    onChange={handleInputChange}
                    required
                    maxLength={500}
                    placeholder="Enter pickup address"
                    className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2 text-slate-700">
                    Destination Address *
                  </label>
                  <input
                    name="destinationAddress"
                    value={formData.destinationAddress}
                    onChange={handleInputChange}
                    required
                    maxLength={500}
                    placeholder="Enter destination address"
                    className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2 text-slate-700">
                    Recipient Name *
                  </label>
                  <input
                    name="recipientName"
                    value={formData.recipientName}
                    onChange={handleInputChange}
                    required
                    maxLength={150}
                    placeholder="Enter recipient name"
                    className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2 text-slate-700">
                    Recipient Phone *
                  </label>
                  <input
                    type="tel"
                    name="recipientPhone"
                    value={formData.recipientPhone}
                    onChange={handleInputChange}
                    required
                    maxLength={30}
                    placeholder="Enter recipient phone"
                    className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2 text-slate-700">
                  Additional Notes (Optional)
                </label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  rows={3}
                  maxLength={1000}
                  placeholder="Package details or delivery instructions"
                  className="w-full border border-slate-200 rounded-xl p-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 resize-none"
                />
              </div>

              {showForm && error && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setError("");
                  }}
                  disabled={submitting}
                  className="px-5 py-3 rounded-xl border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold"
                >
                  {submitting ? "Creating..." : "Create Order"}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Statistics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-10">
          {statistics.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm"
              >
                <div className={`p-3 rounded-xl w-fit ${stat.color}`}>
                  <Icon size={24} />
                </div>

                <p className="text-slate-500 text-sm mt-5">
                  {stat.label}
                </p>

                <h3 className="text-3xl font-bold text-slate-900 mt-1">
                  {loading ? "..." : stat.value}
                </h3>
              </div>
            );
          })}
        </div>

        {/* Orders Table */}
        <section className="bg-white border border-slate-200 rounded-2xl shadow-sm">
          <div className="p-6 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-slate-900">
                My Orders
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                View your order history and current status.
              </p>
            </div>

            <Package className="text-blue-600" size={25} />
          </div>

          {loading && (
            <div className="p-12 text-center text-slate-500">
              Loading your orders...
            </div>
          )}

          {!loading && !error && orders.length === 0 && (
            <div className="p-12 text-center">
              <Package className="mx-auto text-blue-500 mb-4" size={40} />

              <h4 className="text-lg font-bold text-slate-900">
                No orders yet
              </h4>

              <p className="text-slate-500 mt-2">
                Create your first delivery order to get started.
              </p>

              <button
                onClick={() => setShowForm(true)}
                className="mt-5 bg-blue-600 text-white px-5 py-3 rounded-xl font-semibold"
              >
                Create your first order
              </button>
            </div>
          )}

          {!loading && !error && orders.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                  <tr>
                    <th className="px-6 py-4">Order number</th>
                    <th className="px-6 py-4">Recipient</th>
                    <th className="px-6 py-4">Destination</th>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 font-semibold text-slate-900">
                        {order.orderNumber}
                      </td>

                      <td className="px-6 py-4 text-slate-700">
                        {order.recipientName}
                      </td>

                      <td className="px-6 py-4 text-slate-600">
                        <div className="flex items-center gap-2">
                          <MapPin size={15} className="text-slate-400 shrink-0" />
                          {order.destinationAddress}
                        </div>
                      </td>

                      <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </td>

                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusStyle(order.status)}`}>
                          {order.status.replace(/_/g, " ")}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Shipment information */}
        {!loading && !error && orders.length > 0 && (
          <section className="mt-8 bg-blue-50 border border-blue-100 rounded-2xl p-6">
            <div className="flex items-start gap-3">
              <Truck className="text-blue-600" size={25} />

              <div>
                <h3 className="font-bold text-slate-900">
                  Shipment tracking
                </h3>

                <p className="text-sm text-slate-600 mt-1">
                  Your tracking numbers will become available when shipments
                  are created for your orders.
                </p>

                <p className="text-xs text-slate-500 mt-2">
                  {orders.reduce(
                    (total, order) => total + order.shipments.length,
                    0
                  )} shipment(s) associated with your orders.
                </p>
              </div>
            </div>
          </section>
        )}

      </main>
    </div>
  );
};

export default CustomerDashboard;
