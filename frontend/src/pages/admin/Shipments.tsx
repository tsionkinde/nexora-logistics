
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Package,
  RefreshCw,
  Search,
  Plus,
  Eye,
  X,
  MapPin,
  Calendar,
  Truck,
  CheckCircle2,
  AlertCircle,
  Clock,
  Weight,
} from "lucide-react";

import AdminLayout from "../../components/layout/AdminLayout";
import { getOrders, type Order } from "../../services/orderService";
import {
  getShipments,
  createShipment,
  updateShipmentStatus,
  type Shipment,
  type ShipmentStatus,
} from "../../services/shipmentService";

const shipmentStatuses: ShipmentStatus[] = [
  "CREATED",
  "PICKED_UP",
  "IN_TRANSIT",
  "ARRIVED_AT_DESTINATION",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "DELIVERY_FAILED",
  "RETURNED",
  "CANCELLED",
];

const statusStyles: Record<ShipmentStatus, string> = {
  CREATED: "bg-slate-100 text-slate-700",
  PICKED_UP: "bg-indigo-100 text-indigo-700",
  IN_TRANSIT: "bg-blue-100 text-blue-700",
  ARRIVED_AT_DESTINATION: "bg-purple-100 text-purple-700",
  OUT_FOR_DELIVERY: "bg-orange-100 text-orange-700",
  DELIVERED: "bg-green-100 text-green-700",
  DELIVERY_FAILED: "bg-red-100 text-red-700",
  RETURNED: "bg-pink-100 text-pink-700",
  CANCELLED: "bg-gray-200 text-gray-700",
};

const allowedTransitions: Record<ShipmentStatus, ShipmentStatus[]> = {
  CREATED: ["PICKED_UP", "CANCELLED"],
  PICKED_UP: ["IN_TRANSIT", "CANCELLED"],
  IN_TRANSIT: ["ARRIVED_AT_DESTINATION"],
  ARRIVED_AT_DESTINATION: ["OUT_FOR_DELIVERY"],
  OUT_FOR_DELIVERY: ["DELIVERED", "DELIVERY_FAILED"],
  DELIVERED: [],
  DELIVERY_FAILED: ["OUT_FOR_DELIVERY", "RETURNED"],
  RETURNED: [],
  CANCELLED: [],
};

const formatStatus = (status: string) =>
  status.replaceAll("_", " ");

const formatDate = (date: string) =>
  new Date(date).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const getErrorMessage = (error: unknown, fallback: string) => {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const response = error.response as {
      data?: { message?: string };
    };

    return response.data?.message || fallback;
  }

  return fallback;
};

const Shipments = () => {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [selectedShipment, setSelectedShipment] =
    useState<Shipment | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);

  const [orderId, setOrderId] = useState("");
  const [packageDescription, setPackageDescription] = useState("");
  const [weightKg, setWeightKg] = useState("");

  const [updateDescription, setUpdateDescription] = useState("");
  const [updateLocation, setUpdateLocation] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");

      const [shipmentData, orderData] = await Promise.all([
        getShipments(),
        getOrders(),
      ]);

      setShipments(shipmentData);
      setOrders(orderData);
    } catch (err) {
      console.error("Failed to load shipment data:", err);
      setError("Unable to load shipments. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const eligibleOrders = useMemo(() => {
    return orders.filter(
      (order) =>
        order.status !== "PENDING" &&
        order.status !== "CANCELLED" &&
        order.status !== "COMPLETED"
    );
  }, [orders]);

  const filteredShipments = useMemo(() => {
    const term = search.trim().toLowerCase();

    return shipments.filter((shipment) => {
      const matchesSearch =
        shipment.trackingNumber.toLowerCase().includes(term) ||
        shipment.order.orderNumber.toLowerCase().includes(term) ||
        shipment.order.recipientName.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "ALL" ||
        shipment.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [shipments, search, statusFilter]);

  const handleCreateShipment = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!orderId) {
      setError("Please select an order.");
      return;
    }

    const parsedWeight = weightKg.trim()
      ? Number(weightKg)
      : undefined;

    if (
      parsedWeight !== undefined &&
      (!Number.isFinite(parsedWeight) || parsedWeight <= 0)
    ) {
      setError("Weight must be a positive number.");
      return;
    }

    try {
      setIsCreating(true);
      setError("");
      setSuccess("");

      await createShipment({
        orderId,
        packageDescription: packageDescription.trim() || undefined,
        weightKg: parsedWeight,
      });

      setSuccess("Shipment created successfully.");
      setShowCreateModal(false);

      setOrderId("");
      setPackageDescription("");
      setWeightKg("");

      await loadData();
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to create shipment.")
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleStatusUpdate = async (
    shipment: Shipment,
    newStatus: ShipmentStatus
  ) => {
    try {
      setUpdatingId(shipment.id);
      setError("");
      setSuccess("");

      await updateShipmentStatus(shipment.id, {
        newStatus,
        description: updateDescription.trim() || undefined,
        location: updateLocation.trim() || undefined,
      });

      setSuccess(
        `Shipment ${shipment.trackingNumber} updated to ${formatStatus(newStatus)}.`
      );

      setUpdateDescription("");
      setUpdateLocation("");

      await loadData();

      const refreshedShipment = await import(
        "../../services/shipmentService"
      ).then((module) =>
        module.getShipmentById(shipment.id)
      );

      setSelectedShipment(refreshedShipment);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to update shipment status.")
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Heading */}
        <section className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Shipments Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Create, track, and manage customer shipments.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={loadData}
              disabled={isLoading}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw
                size={17}
                className={isLoading ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              onClick={() => {
                setError("");
                setSuccess("");
                setShowCreateModal(true);
              }}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Plus size={17} />
              Create Shipment
            </button>
          </div>
        </section>

        {/* Feedback */}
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

        {/* Statistics */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <Package className="mb-3 text-blue-600" size={24} />
            <p className="text-sm text-slate-500">Total shipments</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-800">
              {shipments.length}
            </h2>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <Truck className="mb-3 text-indigo-600" size={24} />
            <p className="text-sm text-slate-500">In transit</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-800">
              {shipments.filter((s) => s.status === "IN_TRANSIT").length}
            </h2>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <Clock className="mb-3 text-orange-600" size={24} />
            <p className="text-sm text-slate-500">Out for delivery</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-800">
              {shipments.filter((s) => s.status === "OUT_FOR_DELIVERY").length}
            </h2>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <CheckCircle2 className="mb-3 text-green-600" size={24} />
            <p className="text-sm text-slate-500">Delivered</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-800">
              {shipments.filter((s) => s.status === "DELIVERED").length}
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
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search tracking number, order, or recipient..."
              className="w-full rounded-lg border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="ALL">All statuses</option>
            {shipmentStatuses.map((status) => (
              <option key={status} value={status}>
                {formatStatus(status)}
              </option>
            ))}
          </select>
        </section>

        {/* Shipment table */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 p-5">
            <h2 className="font-bold text-slate-800">
              All Shipments
            </h2>
            <span className="text-sm text-slate-500">
              {filteredShipments.length} results
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Tracking number</th>
                  <th className="px-5 py-4">Order</th>
                  <th className="px-5 py-4">Recipient</th>
                  <th className="px-5 py-4">Destination</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Created</th>
                  <th className="px-5 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {isLoading && (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                      Loading shipments...
                    </td>
                  </tr>
                )}

                {!isLoading && filteredShipments.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                      No matching shipments found.
                    </td>
                  </tr>
                )}

                {!isLoading && filteredShipments.map((shipment) => (
                  <tr key={shipment.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-blue-600">
                      {shipment.trackingNumber}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-slate-700">
                      {shipment.order.orderNumber}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-slate-700">
                      {shipment.order.recipientName}
                    </td>

                    <td className="max-w-48 truncate px-5 py-4 text-slate-500">
                      {shipment.order.destinationAddress}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[shipment.status]}`}>
                        {formatStatus(shipment.status)}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                      {new Date(shipment.createdAt).toLocaleDateString("en-GB")}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <button
                        onClick={() => {
                          setSelectedShipment(shipment);
                          setUpdateDescription("");
                          setUpdateLocation("");
                        }}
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

        {/* Create shipment modal */}
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 p-5">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Create Shipment
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Select an eligible order to create a shipment.
                  </p>
                </div>

                <button
                  onClick={() => setShowCreateModal(false)}
                  aria-label="Close create shipment"
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleCreateShipment} className="space-y-5 p-5">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Select Order *
                  </label>

                  <select
                    value={orderId}
                    onChange={(event) => setOrderId(event.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="">Choose an order</option>

                    {eligibleOrders.map((order) => (
                      <option key={order.id} value={order.id}>
                        {order.orderNumber} - {order.recipientName} ({formatStatus(order.status)})
                      </option>
                    ))}
                  </select>

                  {eligibleOrders.length === 0 && (
                    <p className="mt-2 text-xs text-orange-600">
                      No eligible orders are currently available. Orders must be confirmed or processing, or ready for dispatch.
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Package Description
                  </label>
                  <textarea
                    value={packageDescription}
                    onChange={(event) => setPackageDescription(event.target.value)}
                    rows={3}
                    placeholder="Describe the package..."
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <Weight size={16} />
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={weightKg}
                    onChange={(event) => setWeightKg(event.target.value)}
                    placeholder="e.g. 2.5"
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isCreating || eligibleOrders.length === 0}
                    className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {isCreating ? "Creating..." : "Create Shipment"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Shipment details modal */}
        {selectedShipment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 p-5">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Shipment Details
                  </h2>
                  <p className="mt-1 text-sm font-semibold text-blue-600">
                    {selectedShipment.trackingNumber}
                  </p>
                </div>

                <button
                  onClick={() => setSelectedShipment(null)}
                  aria-label="Close shipment details"
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-6 p-5">
                {/* Shipment information */}
                <section>
                  <p className="mb-3 text-xs font-semibold uppercase text-slate-400">
                    Shipment information
                  </p>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-sm text-slate-500">Order number</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {selectedShipment.order.orderNumber}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-slate-500">Recipient</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {selectedShipment.order.recipientName}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-slate-500">Weight</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {selectedShipment.weightKg ?? "Not specified"}
                        {selectedShipment.weightKg !== null ? " kg" : ""}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-slate-500">Created</p>
                      <p className="mt-1 flex items-center gap-2 font-semibold text-slate-800">
                        <Calendar size={15} />
                        {formatDate(selectedShipment.createdAt)}
                      </p>
                    </div>
                  </div>

                  {selectedShipment.packageDescription && (
                    <div className="mt-4">
                      <p className="text-sm text-slate-500">
                        Package description
                      </p>
                      <p className="mt-1 text-sm text-slate-800">
                        {selectedShipment.packageDescription}
                      </p>
                    </div>
                  )}
                </section>

                {/* Addresses */}
                <section className="border-t border-slate-100 pt-5">
                  <p className="mb-3 text-xs font-semibold uppercase text-slate-400">
                    Delivery route
                  </p>

                  <p className="flex items-start gap-2 text-sm text-slate-700">
                    <MapPin size={17} className="shrink-0 text-blue-500" />
                    <span>
                      <strong>Pickup:</strong>{" "}
                      {selectedShipment.order.pickupAddress}
                    </span>
                  </p>

                  <p className="mt-3 flex items-start gap-2 text-sm text-slate-700">
                    <MapPin size={17} className="shrink-0 text-green-500" />
                    <span>
                      <strong>Destination:</strong>{" "}
                      {selectedShipment.order.destinationAddress}
                    </span>
                  </p>
                </section>

                {/* Status update */}
                <section className="border-t border-slate-100 pt-5">
                  <p className="mb-3 text-xs font-semibold uppercase text-slate-400">
                    Update shipment status
                  </p>

                  <div className="space-y-3">
                    <select
                      value={selectedShipment.status}
                      disabled={updatingId === selectedShipment.id}
                      onChange={(event) =>
                        handleStatusUpdate(
                          selectedShipment,
                          event.target.value as ShipmentStatus
                        )
                      }
                      className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:opacity-60"
                    >
                      <option value={selectedShipment.status}>
                        {formatStatus(selectedShipment.status)} (Current)
                      </option>

                      {allowedTransitions[selectedShipment.status].map(
                        (status) => (
                          <option key={status} value={status}>
                            {formatStatus(status)}
                          </option>
                        )
                      )}
                    </select>

                    <input
                      value={updateLocation}
                      onChange={(event) => setUpdateLocation(event.target.value)}
                      placeholder="Current location (optional)"
                      className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                    />

                    <textarea
                      value={updateDescription}
                      onChange={(event) => setUpdateDescription(event.target.value)}
                      rows={2}
                      placeholder="Tracking event description (optional)"
                      className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                    />

                    {updatingId === selectedShipment.id && (
                      <p className="text-sm text-blue-600">
                        Updating shipment...
                      </p>
                    )}

                    {selectedShipment.status === "DELIVERY_FAILED" && (
                      <p className="text-xs text-orange-600">
                        A new active delivery attempt is required before this shipment can return to OUT FOR DELIVERY.
                      </p>
                    )}

                    <p className="text-xs text-slate-400">
                      Only transitions permitted by the backend are available.
                    </p>
                  </div>
                </section>

                {/* Tracking history */}
                <section className="border-t border-slate-100 pt-5">
                  <p className="mb-4 text-xs font-semibold uppercase text-slate-400">
                    Tracking history
                  </p>

                  {selectedShipment.trackingEvents.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No tracking events available.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {selectedShipment.trackingEvents.map((event) => (
                        <div key={event.id} className="flex gap-3">
                          <div className="mt-1 h-3 w-3 shrink-0 rounded-full bg-blue-500" />

                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-slate-800">
                              {formatStatus(event.status)}
                            </p>

                            <p className="mt-1 text-sm text-slate-600">
                              {event.description}
                            </p>

                            {event.location && (
                              <p className="mt-1 text-xs text-slate-500">
                                <MapPin size={12} className="mr-1 inline" />
                                {event.location}
                              </p>
                            )}

                            <p className="mt-1 text-xs text-slate-400">
                              {formatDate(event.createdAt)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              <div className="border-t border-slate-100 p-5">
                <button
                  onClick={() => setSelectedShipment(null)}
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

export default Shipments;
