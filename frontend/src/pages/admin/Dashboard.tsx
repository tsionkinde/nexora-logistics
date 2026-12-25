
import { useCallback, useEffect, useState } from "react";

import {
  ShoppingCart,
  Package,
  Clock,
  CheckCircle2,
  RefreshCw,
  AlertCircle,
  ArrowUpRight,
  Truck,
} from "lucide-react";

import AdminLayout from "../../components/layout/AdminLayout";
import { getOrders, type Order, type OrderStatus } from "../../services/orderService";

const orderStatuses: OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "READY_FOR_DISPATCH",
  "COMPLETED",
  "CANCELLED",
];

const statusStyles: Record<OrderStatus, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  CONFIRMED: "bg-indigo-100 text-indigo-700",
  PROCESSING: "bg-blue-100 text-blue-700",
  READY_FOR_DISPATCH: "bg-purple-100 text-purple-700",
  COMPLETED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
};

const formatStatus = (status: OrderStatus) => {
  return status.replaceAll("_", " ");
};

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const Dashboard = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const data = await getOrders();

      setOrders(data);
    } catch (err) {
      console.error("Failed to load dashboard orders:", err);

      setError(
        "Unable to load orders. Please check your backend connection and try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // Calculate statistics from actual database records.
  const totalOrders = orders.length;

  const countByStatus = (status: OrderStatus) => {
    return orders.filter((order) => order.status === status).length;
  };

  const pendingOrders = countByStatus("PENDING");
  const processingOrders =
    countByStatus("PROCESSING") +
    countByStatus("CONFIRMED") +
    countByStatus("READY_FOR_DISPATCH");

  const completedOrders = countByStatus("COMPLETED");

  const stats = [
    {
      title: "Total Orders",
      value: totalOrders,
      description: "All registered orders",
      icon: ShoppingCart,
      color: "bg-blue-100 text-blue-600",
    },
    {
      title: "Pending Orders",
      value: pendingOrders,
      description: "Awaiting confirmation",
      icon: Clock,
      color: "bg-yellow-100 text-yellow-600",
    },
    {
      title: "Active Orders",
      value: processingOrders,
      description: "Being processed or dispatched",
      icon: Package,
      color: "bg-purple-100 text-purple-600",
    },
    {
      title: "Completed Orders",
      value: completedOrders,
      description: "Successfully completed",
      icon: CheckCircle2,
      color: "bg-green-100 text-green-600",
    },
  ];

  const recentOrders = orders.slice(0, 5);

  return (
    <AdminLayout>
      <div className="space-y-8">

        {/* Page heading */}
        <section className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Dashboard
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Here's what's happening with your logistics operations.
            </p>
          </div>

          <button
            onClick={loadOrders}
            disabled={isLoading}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={isLoading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </section>

        {/* Error message */}
        {error && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="shrink-0 text-red-600" size={22} />

              <p className="text-sm text-red-700">
                {error}
              </p>
            </div>

            <button
              onClick={loadOrders}
              className="text-sm font-semibold text-red-700 hover:underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* Statistics */}
        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.title}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl ${stat.color}`}
                  >
                    <Icon size={23} />
                  </div>

                  <ArrowUpRight
                    className="text-slate-300"
                    size={21}
                  />
                </div>

                <p className="mt-5 text-sm font-medium text-slate-500">
                  {stat.title}
                </p>

                <h2 className="mt-1 text-3xl font-bold text-slate-800">
                  {isLoading ? "..." : stat.value}
                </h2>

                <p className="mt-3 text-xs text-slate-400">
                  {stat.description}
                </p>
              </div>
            );
          })}
        </section>

        {/* Orders and status overview */}
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">

          {/* Recent orders */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm xl:col-span-2">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="font-bold text-slate-800">
                  Recent Orders
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Latest orders retrieved from your database
                </p>
              </div>

              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                {isLoading ? "Loading" : `${orders.length} orders`}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold">
                      Order ID
                    </th>

                    <th className="px-5 py-4 font-semibold">
                      Recipient
                    </th>

                    <th className="px-5 py-4 font-semibold">
                      Destination
                    </th>

                    <th className="px-5 py-4 font-semibold">
                      Date
                    </th>

                    <th className="px-5 py-4 font-semibold">
                      Status
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">

                  {isLoading && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-12 text-center text-slate-400"
                      >
                        Loading orders from database...
                      </td>
                    </tr>
                  )}

                  {!isLoading && !error && recentOrders.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-12 text-center text-slate-400"
                      >
                        No orders found. Orders will appear here when customers create them.
                      </td>
                    </tr>
                  )}

                  {!isLoading && !error && recentOrders.map((order) => (
                    <tr
                      key={order.id}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-blue-600">
                        {order.orderNumber}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-slate-700">
                        {order.recipientName}
                      </td>

                      <td className="max-w-40 truncate px-5 py-4 text-slate-500">
                        {order.destinationAddress}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                        {formatDate(order.createdAt)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[order.status]}`}
                        >
                          {formatStatus(order.status)}
                        </span>
                      </td>
                    </tr>
                  ))}

                </tbody>
              </table>
            </div>
          </div>

          {/* Order status overview */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-slate-800">
                  Order Overview
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Actual order status distribution
                </p>
              </div>

              <Truck className="text-blue-500" size={22} />
            </div>

            <div className="my-7 flex h-3 overflow-hidden rounded-full bg-slate-100">
              {orderStatuses.map((status) => {
                const count = countByStatus(status);

                return (
                  <div
                    key={status}
                    className={
                      status === "PENDING"
                        ? "bg-yellow-400"
                        : status === "CONFIRMED"
                        ? "bg-indigo-500"
                        : status === "PROCESSING"
                        ? "bg-blue-500"
                        : status === "READY_FOR_DISPATCH"
                        ? "bg-purple-500"
                        : status === "COMPLETED"
                        ? "bg-green-500"
                        : "bg-red-500"
                    }
                    style={{
                      width: totalOrders
                        ? `${(count / totalOrders) * 100}%`
                        : "0%",
                    }}
                  />
                );
              })}
            </div>

            <div className="space-y-5">
              {orderStatuses.map((status) => {
                const count = countByStatus(status);

                return (
                  <div
                    key={status}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`h-3 w-3 rounded-full ${
                          status === "PENDING"
                            ? "bg-yellow-400"
                            : status === "CONFIRMED"
                            ? "bg-indigo-500"
                            : status === "PROCESSING"
                            ? "bg-blue-500"
                            : status === "READY_FOR_DISPATCH"
                            ? "bg-purple-500"
                            : status === "COMPLETED"
                            ? "bg-green-500"
                            : "bg-red-500"
                        }`}
                      />

                      <span className="text-sm text-slate-600">
                        {formatStatus(status)}
                      </span>
                    </div>

                    <span className="text-sm font-bold text-slate-800">
                      {isLoading ? "..." : count}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-7 rounded-lg bg-blue-50 p-4">
              <p className="text-sm font-semibold text-blue-800">
                {isLoading ? "Loading..." : `${totalOrders} Total Orders`}
              </p>

              <p className="mt-1 text-xs text-blue-600">
                Retrieved
              </p>
            </div>
          </div>
        </section>

      </div>
    </AdminLayout>
  );
};

export default Dashboard;
