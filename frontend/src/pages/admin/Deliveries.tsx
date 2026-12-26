
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarClock,
  CheckCircle,
  Clock,
  Eye,
  FileCheck,
  Image,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  Search,
  Truck,
  X,
} from "lucide-react";

import AdminLayout from "../../components/layout/AdminLayout";

import {
  createDelivery,
  getDeliveries,
  getDeliveryById,
  updateDeliveryStatus,
  type Delivery,
  type DeliveryStatus,
} from "../../services/deliveryService";

import { getShipments } from "../../services/shipmentService";
import type { Shipment } from "../../services/shipmentService";

import {
  createProofOfDelivery,
  getProofOfDelivery,
  type ProofOfDelivery,
} from "../../services/proofOfDeliveryService";

const statusStyles: Record<DeliveryStatus, string> = {
  SCHEDULED: "bg-blue-100 text-blue-700",
  ASSIGNED: "bg-purple-100 text-purple-700",
  IN_PROGRESS: "bg-amber-100 text-amber-700",
  DELIVERED: "bg-green-100 text-green-700",
  FAILED: "bg-red-100 text-red-700",
  RESCHEDULED: "bg-orange-100 text-orange-700",
  CANCELLED: "bg-gray-100 text-gray-700",
};

const allowedTransitions: Record<DeliveryStatus, DeliveryStatus[]> = {
  SCHEDULED: ["ASSIGNED", "CANCELLED"],
  ASSIGNED: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["DELIVERED", "FAILED"],
  DELIVERED: [],
  FAILED: [],
  RESCHEDULED: [],
  CANCELLED: [],
};

const formatDate = (date: string | null | undefined) => {
  if (!date) return "—";

  return new Date(date).toLocaleString();
};

function Deliveries() {
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedDelivery, setSelectedDelivery] =
    useState<Delivery | null>(null);

  // Schedule delivery state
  const [shipmentId, setShipmentId] = useState("");
  const [scheduledStart, setScheduledStart] = useState("");
  const [scheduledEnd, setScheduledEnd] = useState("");
  const [creating, setCreating] = useState(false);

  // Delivery status state
  const [newStatus, setNewStatus] = useState<DeliveryStatus | "">("");
  const [failureReason, setFailureReason] = useState("");
  const [updating, setUpdating] = useState(false);

  // Proof of Delivery state
  const [showProofForm, setShowProofForm] = useState(false);
  const [proof, setProof] = useState<ProofOfDelivery | null>(null);
  const [proofLoading, setProofLoading] = useState(false);
  const [proofSaving, setProofSaving] = useState(false);

  const [recipientName, setRecipientName] = useState("");
  const [confirmation, setConfirmation] = useState(false);
  const [photoUrl, setPhotoUrl] = useState("");
  const [signatureUrl, setSignatureUrl] = useState("");
  const [proofNotes, setProofNotes] = useState("");

  // Load deliveries and shipments
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [deliveryData, shipmentData] = await Promise.all([
        getDeliveries(),
        getShipments(),
      ]);

      setDeliveries(deliveryData);
      setShipments(shipmentData);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Failed to load delivery information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Eligible shipments for scheduling
  const eligibleShipments = useMemo(() => {
    return shipments.filter(
      (shipment) =>
        shipment.status === "ARRIVED_AT_DESTINATION" ||
        shipment.status === "DELIVERY_FAILED"
    );
  }, [shipments]);

  // Search and filter deliveries
  const filteredDeliveries = useMemo(() => {
    const searchValue = search.toLowerCase().trim();

    return deliveries.filter((delivery) => {
      const matchesSearch =
        delivery.shipment.trackingNumber
          .toLowerCase()
          .includes(searchValue) ||
        delivery.shipment.order.orderNumber
          .toLowerCase()
          .includes(searchValue) ||
        delivery.shipment.order.recipientName
          .toLowerCase()
          .includes(searchValue);

      const matchesStatus =
        statusFilter === "ALL" || delivery.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [deliveries, search, statusFilter]);

  // Delivery statistics
  const stats = useMemo(
    () => ({
      total: deliveries.length,
      scheduled: deliveries.filter((d) => d.status === "SCHEDULED").length,
      inProgress: deliveries.filter((d) => d.status === "IN_PROGRESS").length,
      delivered: deliveries.filter((d) => d.status === "DELIVERED").length,
      failed: deliveries.filter((d) => d.status === "FAILED").length,
    }),
    [deliveries]
  );

  // Reset schedule form
  const resetCreateForm = () => {
    setShipmentId("");
    setScheduledStart("");
    setScheduledEnd("");
  };

  // Reset proof form
  const resetProofForm = () => {
    setRecipientName("");
    setConfirmation(false);
    setPhotoUrl("");
    setSignatureUrl("");
    setProofNotes("");
  };

  // Create delivery
  const handleCreateDelivery = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!shipmentId || !scheduledStart || !scheduledEnd) {
      setError("Please complete all required fields.");
      return;
    }

    const start = new Date(scheduledStart);
    const end = new Date(scheduledEnd);

    if (
      !Number.isFinite(start.getTime()) ||
      !Number.isFinite(end.getTime())
    ) {
      setError("Please enter valid schedule dates.");
      return;
    }

    if (end <= start) {
      setError("Scheduled end must be later than scheduled start.");
      return;
    }

    try {
      setCreating(true);
      setError("");
      setSuccess("");

      await createDelivery({
        shipmentId,
        scheduledStart: start.toISOString(),
        scheduledEnd: end.toISOString(),
      });

      setSuccess("Delivery scheduled successfully.");
      setShowCreateModal(false);
      resetCreateForm();

      await loadData();
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Failed to schedule delivery."
      );
    } finally {
      setCreating(false);
    }
  };

  // Record Proof of Delivery
  const handleCreateProof = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!selectedDelivery) return;

    if (!recipientName.trim()) {
      setError("Recipient name is required.");
      return;
    }

    if (!confirmation) {
      setError("Recipient confirmation is required.");
      return;
    }

    try {
      setProofSaving(true);
      setError("");
      setSuccess("");

      await createProofOfDelivery({
        deliveryId: selectedDelivery.id,
        recipientName: recipientName.trim(),
        confirmation: true,
        photoUrl: photoUrl.trim() || undefined,
        signatureUrl: signatureUrl.trim() || undefined,
        notes: proofNotes.trim() || undefined,
      });

      const refreshedProof = await getProofOfDelivery(
        selectedDelivery.id
      );

      const refreshedDelivery = await getDeliveryById(
        selectedDelivery.id
      );

      setProof(refreshedProof);
      setSelectedDelivery(refreshedDelivery);
      setShowProofForm(false);
      resetProofForm();

      setSuccess("Proof of delivery recorded successfully.");
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Failed to record proof of delivery."
      );
    } finally {
      setProofSaving(false);
    }
  };

  // View existing Proof of Delivery
  const handleViewProof = async () => {
    if (!selectedDelivery) return;

    try {
      setProofLoading(true);
      setError("");

      const proofData = await getProofOfDelivery(selectedDelivery.id);

      setProof(proofData);
    } catch (err: any) {
      setProof(null);

      setError(
        err.response?.status === 404
          ? "No proof of delivery has been recorded yet."
          : err.response?.data?.message ||
              "Unable to retrieve proof of delivery."
      );
    } finally {
      setProofLoading(false);
    }
  };

  // Open delivery details
  const openDetails = async (delivery: Delivery) => {
    try {
      setError("");

      const fullDelivery = await getDeliveryById(delivery.id);

      setSelectedDelivery(fullDelivery);
      setNewStatus("");
      setFailureReason("");
      setProof(null);
      setShowProofForm(false);
      resetProofForm();

      // Automatically retrieve proof for completed deliveries
      if (fullDelivery.status === "DELIVERED") {
        try {
          const existingProof = await getProofOfDelivery(
            fullDelivery.id
          );

          setProof(existingProof);
        } catch {
          setProof(null);
        }
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Failed to load delivery details."
      );
    }
  };

  // Update delivery status
  const handleUpdateStatus = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!selectedDelivery || !newStatus) return;

    if (newStatus === "FAILED" && !failureReason.trim()) {
      setError("Please provide a reason for the failed delivery.");
      return;
    }

    try {
      setUpdating(true);
      setError("");
      setSuccess("");

      await updateDeliveryStatus(selectedDelivery.id, {
        newStatus,
        ...(newStatus === "FAILED"
          ? { failureReason: failureReason.trim() }
          : {}),
      });

      const refreshedDelivery = await getDeliveryById(
        selectedDelivery.id
      );

      setSelectedDelivery(refreshedDelivery);

      await loadData();

      setNewStatus("");
      setFailureReason("");

      setSuccess("Delivery status updated successfully.");
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Failed to update delivery status."
      );
    } finally {
      setUpdating(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6 p-4 md:p-6">
        {/* Page heading */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Deliveries Management
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Schedule and monitor delivery attempts.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              <RefreshCw size={16} />
              Refresh
            </button>

            <button
              onClick={() => {
                setError("");
                setSuccess("");
                setShowCreateModal(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Plus size={16} />
              Schedule Delivery
            </button>
          </div>
        </div>

        {/* Feedback messages */}
        {error && (
          <div className="flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <span>{error}</span>

            <button
              onClick={() => setError("")}
              aria-label="Close error"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {success && (
          <div className="flex items-start justify-between gap-3 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            <span>{success}</span>

            <button
              onClick={() => setSuccess("")}
              aria-label="Close message"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: "Total Attempts", value: stats.total, icon: Package },
            { label: "Scheduled", value: stats.scheduled, icon: CalendarClock },
            { label: "In Progress", value: stats.inProgress, icon: Truck },
            { label: "Delivered", value: stats.delivered, icon: CheckCircle },
            { label: "Failed", value: stats.failed, icon: Clock },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-500">{item.label}</p>
                  <Icon size={20} className="text-gray-400" />
                </div>

                <p className="mt-2 text-2xl font-bold text-gray-900">
                  {item.value}
                </p>
              </div>
            );
          })}
        </div>

        {/* Search and filter */}
        <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search tracking number, order or recipient..."
              className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="ALL">All statuses</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="DELIVERED">Delivered</option>
            <option value="FAILED">Failed</option>
            <option value="RESCHEDULED">Rescheduled</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>

        {/* Deliveries table */}
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-5 py-4">
            <h2 className="font-semibold text-gray-900">
              Delivery Attempts
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {filteredDeliveries.length} delivery attempt(s) found
            </p>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-gray-500">
              Loading deliveries...
            </div>
          ) : filteredDeliveries.length === 0 ? (
            <div className="p-10 text-center">
              <Package
                className="mx-auto mb-3 text-gray-400"
                size={36}
              />

              <p className="font-medium text-gray-700">
                No deliveries found
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Schedule a delivery when a shipment reaches its destination.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-3">Tracking Number</th>
                    <th className="px-5 py-3">Order</th>
                    <th className="px-5 py-3">Recipient</th>
                    <th className="px-5 py-3">Attempt</th>
                    <th className="px-5 py-3">Scheduled Start</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filteredDeliveries.map((delivery) => (
                    <tr
                      key={delivery.id}
                      className="hover:bg-gray-50"
                    >
                      <td className="px-5 py-4 font-medium text-gray-900">
                        {delivery.shipment.trackingNumber}
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {delivery.shipment.order.orderNumber}
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {delivery.shipment.order.recipientName}
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        #{delivery.attemptNumber}
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {formatDate(delivery.scheduledStart)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyles[delivery.status]}`}
                        >
                          {delivery.status.replaceAll("_", " ")}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <button
                          onClick={() => openDetails(delivery)}
                          className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-800"
                        >
                          <Eye size={16} />
                          Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Schedule delivery modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 w-full max-w-lg rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Schedule Delivery
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Create a delivery attempt for an eligible shipment.
                </p>
              </div>

              <button
                onClick={() => setShowCreateModal(false)}
                className="text-gray-500 hover:text-gray-800"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleCreateDelivery}
              className="space-y-4 p-5"
            >
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Shipment *
                </label>

                <select
                  value={shipmentId}
                  onChange={(event) => setShipmentId(event.target.value)}
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                >
                  <option value="">Select an eligible shipment</option>

                  {eligibleShipments.map((shipment) => (
                    <option key={shipment.id} value={shipment.id}>
                      {shipment.trackingNumber} — {shipment.status}
                    </option>
                  ))}
                </select>

                <p className="mt-1 text-xs text-gray-500">
                  Only shipments at destination or with a failed delivery can
                  be scheduled.
                </p>

                {eligibleShipments.length === 0 && (
                  <p className="mt-2 text-sm text-amber-700">
                    No eligible shipments are currently available.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Scheduled Start *
                </label>

                <input
                  type="datetime-local"
                  value={scheduledStart}
                  onChange={(event) =>
                    setScheduledStart(event.target.value)
                  }
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Scheduled End *
                </label>

                <input
                  type="datetime-local"
                  value={scheduledEnd}
                  onChange={(event) =>
                    setScheduledEnd(event.target.value)
                  }
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    resetCreateForm();
                  }}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={creating || eligibleShipments.length === 0}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {creating ? "Scheduling..." : "Schedule Delivery"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delivery details modal */}
      {selectedDelivery && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 w-full max-w-2xl rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Delivery Details
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Attempt #{selectedDelivery.attemptNumber}
                </p>
              </div>

              <button
                onClick={() => {
                  setSelectedDelivery(null);
                  setProof(null);
                  setShowProofForm(false);
                }}
                className="text-gray-500 hover:text-gray-800"
                aria-label="Close details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-5">
              {/* Delivery summary */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-gray-500">Tracking Number</p>

                  <p className="font-semibold text-gray-900">
                    {selectedDelivery.shipment.trackingNumber}
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyles[selectedDelivery.status]}`}
                >
                  {selectedDelivery.status.replaceAll("_", " ")}
                </span>
              </div>

              {/* Order information */}
              <div className="grid gap-4 rounded-lg bg-gray-50 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-gray-500">Order Number</p>

                  <p className="mt-1 text-sm font-medium text-gray-900">
                    {selectedDelivery.shipment.order.orderNumber}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Recipient</p>

                  <p className="mt-1 text-sm font-medium text-gray-900">
                    {selectedDelivery.shipment.order.recipientName}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Phone</p>

                  <p className="mt-1 text-sm text-gray-900">
                    {selectedDelivery.shipment.order.recipientPhone}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Attempt Number</p>

                  <p className="mt-1 text-sm text-gray-900">
                    #{selectedDelivery.attemptNumber}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Scheduled Start</p>

                  <p className="mt-1 text-sm text-gray-900">
                    {formatDate(selectedDelivery.scheduledStart)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Scheduled End</p>

                  <p className="mt-1 text-sm text-gray-900">
                    {formatDate(selectedDelivery.scheduledEnd)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Actual Start</p>

                  <p className="mt-1 text-sm text-gray-900">
                    {formatDate(selectedDelivery.actualStart)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Actual End</p>

                  <p className="mt-1 text-sm text-gray-900">
                    {formatDate(selectedDelivery.actualEnd)}
                  </p>
                </div>
              </div>

              {/* Delivery addresses */}
              <div className="space-y-3">
                <h3 className="font-semibold text-gray-900">
                  Delivery Addresses
                </h3>

                <div className="flex gap-3">
                  <MapPin
                    className="mt-1 shrink-0 text-gray-400"
                    size={18}
                  />

                  <div>
                    <p className="text-xs text-gray-500">
                      Pickup Address
                    </p>

                    <p className="text-sm text-gray-800">
                      {selectedDelivery.shipment.order.pickupAddress}
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <MapPin
                    className="mt-1 shrink-0 text-blue-500"
                    size={18}
                  />

                  <div>
                    <p className="text-xs text-gray-500">
                      Destination Address
                    </p>

                    <p className="text-sm text-gray-800">
                      {selectedDelivery.shipment.order.destinationAddress}
                    </p>
                  </div>
                </div>
              </div>

              {/* Failure reason */}
              {selectedDelivery.failureReason && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3">
                  <p className="text-sm font-semibold text-red-800">
                    Failure Reason
                  </p>

                  <p className="mt-1 text-sm text-red-700">
                    {selectedDelivery.failureReason}
                  </p>
                </div>
              )}

              {/* Driver and vehicle assignments */}
              <div>
                <h3 className="mb-3 font-semibold text-gray-900">
                  Driver and Vehicle Assignments
                </h3>

                {!selectedDelivery.assignments ||
                selectedDelivery.assignments.length === 0 ? (
                  <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-500">
                    No assignment information is available.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedDelivery.assignments.map((assignment) => (
                      <div
                        key={assignment.id}
                        className="rounded-lg border border-gray-200 p-3"
                      >
                        <div className="flex flex-wrap justify-between gap-2">
                          <p className="font-medium text-gray-900">
                            {assignment.driver.user.fullName}
                          </p>

                          <span className="text-xs text-gray-500">
                            {assignment.status}
                          </span>
                        </div>

                        <p className="mt-1 text-sm text-gray-600">
                          {assignment.vehicle.plateNumber} —{" "}
                          {assignment.vehicle.model}
                        </p>

                        <p className="text-xs text-gray-500">
                          Driver phone:{" "}
                          {assignment.driver.user.phone || "—"}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Proof of Delivery */}
              <div className="space-y-3 rounded-lg border border-gray-200 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-gray-900">
                    Proof of Delivery
                  </h3>

                  <FileCheck size={20} className="text-blue-600" />
                </div>

                {selectedDelivery.status === "IN_PROGRESS" && !proof && (
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setShowProofForm(!showProofForm);
                    }}
                    className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    {showProofForm
                      ? "Close Proof Form"
                      : "Record Proof of Delivery"}
                  </button>
                )}

                {selectedDelivery.status === "DELIVERED" && (
                  <button
                    type="button"
                    onClick={handleViewProof}
                    disabled={proofLoading}
                    className="w-full rounded-lg border border-blue-200 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                  >
                    {proofLoading
                      ? "Loading proof..."
                      : "View Proof of Delivery"}
                  </button>
                )}

                {/* Proof creation form */}
                {showProofForm &&
                  selectedDelivery.status === "IN_PROGRESS" && (
                    <form
                      onSubmit={handleCreateProof}
                      className="space-y-3"
                    >
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          Recipient Name *
                        </label>

                        <input
                          value={recipientName}
                          onChange={(event) =>
                            setRecipientName(event.target.value)
                          }
                          required
                          placeholder="Enter recipient's full name"
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                        />
                      </div>

                      <div className="flex items-start gap-2">
                        <input
                          id="recipient-confirmation"
                          type="checkbox"
                          checked={confirmation}
                          onChange={(event) =>
                            setConfirmation(event.target.checked)
                          }
                          className="mt-1"
                        />

                        <label
                          htmlFor="recipient-confirmation"
                          className="text-sm text-gray-700"
                        >
                          I confirm that the recipient has received the
                          package. *
                        </label>
                      </div>

                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          Photo URL (optional)
                        </label>

                        <input
                          type="url"
                          value={photoUrl}
                          onChange={(event) =>
                            setPhotoUrl(event.target.value)
                          }
                          placeholder="https://example.com/photo.jpg"
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          Signature URL (optional)
                        </label>

                        <input
                          type="url"
                          value={signatureUrl}
                          onChange={(event) =>
                            setSignatureUrl(event.target.value)
                          }
                          placeholder="https://example.com/signature.png"
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          Notes (optional)
                        </label>

                        <textarea
                          value={proofNotes}
                          onChange={(event) =>
                            setProofNotes(event.target.value)
                          }
                          rows={3}
                          placeholder="Additional delivery information..."
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={
                          proofSaving ||
                          !confirmation ||
                          !recipientName.trim()
                        }
                        className="w-full rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {proofSaving
                          ? "Saving proof..."
                          : "Save Proof of Delivery"}
                      </button>
                    </form>
                  )}

                {/* Display saved proof */}
                {proof && (
                  <div className="space-y-2 rounded-lg bg-green-50 p-4">
                    <p className="flex items-center gap-2 font-semibold text-green-800">
                      <CheckCircle size={18} />
                      Proof successfully recorded
                    </p>

                    <p className="text-sm text-gray-700">
                      <strong>Recipient:</strong> {proof.recipientName}
                    </p>

                    <p className="text-sm text-gray-700">
                      <strong>Confirmation:</strong>{" "}
                      {proof.confirmation ? "Confirmed" : "Not confirmed"}
                    </p>

                    {proof.photoUrl && (
                      <p className="break-all text-sm text-gray-700">
                        <Image
                          size={15}
                          className="mr-1 inline"
                        />

                        <a
                          href={proof.photoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 underline"
                        >
                          View delivery photo
                        </a>
                      </p>
                    )}

                    {proof.signatureUrl && (
                      <p className="break-all text-sm text-gray-700">
                        <a
                          href={proof.signatureUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 underline"
                        >
                          View recipient signature
                        </a>
                      </p>
                    )}

                    {proof.notes && (
                      <p className="text-sm text-gray-700">
                        <strong>Notes:</strong> {proof.notes}
                      </p>
                    )}

                    <p className="text-xs text-gray-500">
                      Recorded: {formatDate(proof.deliveredAt)}
                    </p>
                  </div>
                )}
              </div>

              {/* Status update */}
              {allowedTransitions[selectedDelivery.status].length > 0 && (
                <form
                  onSubmit={handleUpdateStatus}
                  className="space-y-3 rounded-lg border border-gray-200 p-4"
                >
                  <h3 className="font-semibold text-gray-900">
                    Update Delivery Status
                  </h3>

                  <select
                    value={newStatus}
                    onChange={(event) =>
                      setNewStatus(
                        event.target.value as DeliveryStatus | ""
                      )
                    }
                    required
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="">Select next status</option>

                    {allowedTransitions[selectedDelivery.status].map(
                      (status) => (
                        <option key={status} value={status}>
                          {status.replaceAll("_", " ")}
                        </option>
                      )
                    )}
                  </select>

                  {newStatus === "FAILED" && (
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Failure Reason *
                      </label>

                      <textarea
                        value={failureReason}
                        onChange={(event) =>
                          setFailureReason(event.target.value)
                        }
                        required
                        rows={3}
                        placeholder="Explain why the delivery failed..."
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                      />
                    </div>
                  )}

                  {newStatus === "ASSIGNED" && (
                    <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                      An active driver and vehicle assignment must exist
                      before this status can be applied.
                    </p>
                  )}

                  {newStatus === "DELIVERED" && (
                    <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                      Proof of delivery with confirmation must be recorded
                      before completing this delivery.
                    </p>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={updating || !newStatus}
                      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {updating ? "Updating..." : "Update Status"}
                    </button>
                  </div>
                </form>
              )}

              {/* Close details */}
              <div className="flex justify-end border-t pt-4">
                <button
                  onClick={() => {
                    setSelectedDelivery(null);
                    setProof(null);
                    setShowProofForm(false);
                  }}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

export default Deliveries;
