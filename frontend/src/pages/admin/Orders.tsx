import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Search,
  RefreshCw,
  Eye,
  X,
  Package,
  MapPin,
  Phone,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Clock,
} from "lucide-react";

import AdminLayout from "../../components/layout/AdminLayout";
import {
  getOrders,
  updateOrderStatus,
  type Order,
  type OrderStatus,
} from "../../services/orderService";

const statuses: OrderStatus[] = [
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

const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["READY_FOR_DISPATCH", "CANCELLED"],
  READY_FOR_DISPATCH: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

const formatStatus = (status: OrderStatus) =>
  status.replaceAll("_", " ");

const formatDate = (date: string) =>
  new Date(date).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const Orders = () => {
 const [orders, setOrders] = useState<Order[]>([]);
const [searchParams, setSearchParams] = useSearchParams();

const search = searchParams.get("search") || "";

const setSearch = (value: string) => {
  if (value.trim()) {
    setSearchParams({ search: value });
  } else {
    setSearchParams({});
  }
};
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadOrders = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");

      const data = await getOrders();
      setOrders(data);
    } catch (err) {
      console.error("Failed to load orders:", err);
      setError("Unable to load orders. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const searchTerm = search.toLowerCase();

      const matchesSearch =
        order.orderNumber.toLowerCase().includes(searchTerm) ||
        order.recipientName.toLowerCase().includes(searchTerm) ||
        order.recipientPhone.toLowerCase().includes(searchTerm);

      const matchesStatus =
        statusFilter === "ALL" || order.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  const handleStatusUpdate = async (
    order: Order,
    newStatus: OrderStatus
  ) => {
    try {
      setUpdatingId(order.id);
      setError("");
      setSuccess("");

      const updatedOrder = await updateOrderStatus(
        order.id,
        newStatus
      );

      setOrders((previousOrders) =>
        previousOrders.map((item) =>
          item.id === order.id ? updatedOrder : item
        )
      );

      setSelectedOrder((previous) =>
        previous?.id === order.id ? updatedOrder : previous
      );

      setSuccess(
        `Order ${order.orderNumber} updated to ${formatStatus(newStatus)}.`
      );
    } catch (err: any) {
      console.error("Failed to update order:", err);

      setError(
        err.response?.data?.message ||
        "Unable to update order status. Please try again."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">

        {/* Page heading */}
        <section className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Orders Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              View, search, and manage customer orders.
            </p>
          </div>

          <button
            onClick={loadOrders}
            disabled={isLoading}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={isLoading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </section>

        {/* Feedback messages */}
        {error && (
          <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={20} />
            {error}
          </div>
        )}

        {success && (
          <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            <CheckCircle2 size={20} />
            {success}
          </div>
        )}

        {/* Summary */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <Package className="mb-3 text-blue-600" size={24} />
            <p className="text-sm text-slate-500">Total orders</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-800">
              {orders.length}
            </h2>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <Clock className="mb-3 text-yellow-600" size={24} />
            <p className="text-sm text-slate-500">Pending orders</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-800">
              {orders.filter((order) => order.status === "PENDING").length}
            </h2>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <CheckCircle2 className="mb-3 text-green-600" size={24} />
            <p className="text-sm text-slate-500">Completed orders</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-800">
              {orders.filter((order) => order.status === "COMPLETED").length}
            </h2>
          </div>
        </section>

        {/* Search and filter */}
        <section className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={19}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search order number, recipient, or phone..."
              className="w-full rounded-lg border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="ALL">All statuses</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {formatStatus(status)}
              </option>
            ))}
          </select>
        </section>

        {/* Orders table */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 p-5">
            <h2 className="font-bold text-slate-800">
              All Orders
            </h2>
            <span className="text-sm text-slate-500">
              {filteredOrders.length} results
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Order number</th>
                  <th className="px-5 py-4">Recipient</th>
                  <th className="px-5 py-4">Destination</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {isLoading && (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                      Loading orders...
                    </td>
                  </tr>
                )}

                {!isLoading && filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                      No matching orders found.
                    </td>
                  </tr>
                )}

                {!isLoading && filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-blue-600">
                      {order.orderNumber}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-slate-700">
                      {order.recipientName}
                    </td>

                    <td className="max-w-48 truncate px-5 py-4 text-slate-500">
                      {order.destinationAddress}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                      {new Date(order.createdAt).toLocaleDateString("en-GB")}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[order.status]}`}>
                        {formatStatus(order.status)}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Eye size={15} />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Order details modal */}
        {selectedOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
            <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-xl">

              <div className="flex items-center justify-between border-b border-slate-100 p-5">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Order Details
                  </h2>
                  <p className="mt-1 text-sm text-blue-600">
                    {selectedOrder.orderNumber}
                  </p>
                </div>

                <button
                  onClick={() => setSelectedOrder(null)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                  aria-label="Close order details"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-5 p-5">

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase text-slate-400">
                    Recipient information
                  </p>
                  <p className="font-semibold text-slate-800">
                    {selectedOrder.recipientName}
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-sm text-slate-500">
                    <Phone size={15} />
                    {selectedOrder.recipientPhone}
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase text-slate-400">
                    Delivery addresses
                  </p>
                  <p className="flex items-start gap-2 text-sm text-slate-700">
                    <MapPin size={17} className="shrink-0 text-blue-500" />
                    <span>
                      <strong>Pickup:</strong> {selectedOrder.pickupAddress}
                    </span>
                  </p>
                  <p className="mt-3 flex items-start gap-2 text-sm text-slate-700">
                    <MapPin size={17} className="shrink-0 text-green-500" />
                    <span>
                      <strong>Destination:</strong> {selectedOrder.destinationAddress}
                    </span>
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase text-slate-400">
                    Order information
                  </p>
                  <p className="flex items-center gap-2 text-sm text-slate-600">
                    <Calendar size={16} />
                    Created: {formatDate(selectedOrder.createdAt)}
                  </p>
                  <p className="mt-2 text-sm text-slate-600">
                    Shipments: {selectedOrder.shipments?.length ?? 0}
                  </p>
                  {selectedOrder.notes && (
                    <p className="mt-2 text-sm text-slate-600">
                      Notes: {selectedOrder.notes}
                    </p>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-5">
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Update order status
                  </label>

                  <select
                    value={selectedOrder.status}
                    disabled={updatingId === selectedOrder.id}
                    onChange={(event) =>
                      handleStatusUpdate(
                        selectedOrder,
                        event.target.value as OrderStatus
                      )
                    }
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:opacity-60"
                  >
                    <option value={selectedOrder.status}>
                      {formatStatus(selectedOrder.status)} (Current)
                    </option>

                    {allowedTransitions[selectedOrder.status].map((status) => (
                      <option key={status} value={status}>
                        {formatStatus(status)}
                      </option>
                    ))}
                  </select>

                  {updatingId === selectedOrder.id && (
                    <p className="mt-2 text-sm text-blue-600">
                      Updating order...
                    </p>
                  )}

                  {selectedOrder.status === "READY_FOR_DISPATCH" && (
                    <p className="mt-2 text-xs text-slate-500">
                      Completion requires at least one shipment and all shipments to be delivered.
                    </p>
                  )}

                  <p className="mt-3 text-xs text-slate-400">
                    Only valid status transitions are available.
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-100 p-5">
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="w-full rounded-lg bg-slate-100 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-200"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default Orders;
