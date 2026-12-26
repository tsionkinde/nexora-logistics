
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ClipboardList,
  Plus,
  Search,
  RefreshCw,
  Eye,
  CheckCircle,
  XCircle,
  AlertCircle,
  X,
  Truck,
  Car,
  User,
  Calendar,
} from "lucide-react";

import AdminLayout from "../../components/layout/AdminLayout";

import {
  getAssignments,
  getAssignmentById,
  createAssignment,
  updateAssignmentStatus,
  type Assignment,
} from "../../services/assignmentService";

import { getDeliveries } from "../../services/deliveryService";
import { getDrivers } from "../../services/driverService";
import { getVehicles } from "../../services/vehicleService";

// Minimal shapes used by the assignment form.
interface DeliveryOption {
  id: string;
  status: string;
  scheduledStart: string;
  scheduledEnd: string;
  shipment: {
    trackingNumber: string;
    weightKg?: number | string | null;
    order?: {
      orderNumber: string;
      recipientName: string;
      destinationAddress: string;
    };
  };
}

interface DriverOption {
  id: string;
  status: string;
  user: {
    fullName: string;
    phone: string | null;
    status?: string;
  };
}

interface VehicleOption {
  id: string;
  plateNumber: string;
  model: string;
  capacityKg: number | string;
  status: string;
}

const statusStyles: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-700",
  COMPLETED: "bg-blue-100 text-blue-700",
  CANCELLED: "bg-slate-100 text-slate-600",
};

const formatDate = (date?: string) => {
  if (!date) return "—";
  return new Date(date).toLocaleString();
};

const getErrorMessage = (error: unknown): string => {
  const apiError = error as {
    response?: {
      data?: {
        message?: string;
      };
    };
  };

  return (
    apiError.response?.data?.message ||
    "Something went wrong. Please try again."
  );
};

const Assignments = () => {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [deliveries, setDeliveries] = useState<DeliveryOption[]>([]);
  const [drivers, setDrivers] = useState<DriverOption[]>([]);
  const [vehicles, setVehicles] = useState<VehicleOption[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [deliveryId, setDeliveryId] = useState("");
  const [driverId, setDriverId] = useState("");
  const [vehicleId, setVehicleId] = useState("");

  const [selectedAssignment, setSelectedAssignment] =
    useState<Assignment | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [confirmAction, setConfirmAction] = useState<
    "COMPLETED" | "CANCELLED" | null
  >(null);

  const loadData = useCallback(async () => {
    try {
      setError("");

      const [
        assignmentData,
        deliveryData,
        driverData,
        vehicleData,
      ] = await Promise.all([
        getAssignments(),
        getDeliveries(),
        getDrivers(),
        getVehicles(),
      ]);

      setAssignments(assignmentData);

      // The backend returns nested shipment and order information.
      setDeliveries(deliveryData as unknown as DeliveryOption[]);
      setDrivers(driverData as unknown as DriverOption[]);
      setVehicles(vehicleData as unknown as VehicleOption[]);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const availableDeliveries = useMemo(
    () => deliveries.filter((delivery) => delivery.status === "SCHEDULED"),
    [deliveries]
  );

  const availableDrivers = useMemo(
    () =>
      drivers.filter(
        (driver) =>
          driver.status === "AVAILABLE" &&
          (!driver.user.status || driver.user.status === "ACTIVE")
      ),
    [drivers]
  );

  const availableVehicles = useMemo(
    () => vehicles.filter((vehicle) => vehicle.status === "AVAILABLE"),
    [vehicles]
  );

  const selectedDelivery = deliveries.find(
    (delivery) => delivery.id === deliveryId
  );

  const selectedVehicle = vehicles.find(
    (vehicle) => vehicle.id === vehicleId
  );

  const selectedDriver = drivers.find(
    (driver) => driver.id === driverId
  );

  const capacityWarning =
    selectedDelivery?.shipment.weightKg != null &&
    selectedVehicle &&
    Number(selectedDelivery.shipment.weightKg) >
      Number(selectedVehicle.capacityKg);

  const handleCreateAssignment = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!deliveryId || !driverId || !vehicleId) {
      setError("Please select a delivery, driver, and vehicle.");
      return;
    }

    if (capacityWarning) {
      setError("The selected vehicle does not have enough capacity.");
      return;
    }

    try {
      setCreating(true);
      setError("");
      setSuccess("");

      await createAssignment({
        deliveryId,
        driverId,
        vehicleId,
      });

      setShowCreateModal(false);
      setDeliveryId("");
      setDriverId("");
      setVehicleId("");

      setSuccess("Driver and vehicle assigned successfully.");
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const openDetails = async (assignment: Assignment) => {
    try {
      setDetailsLoading(true);
      setError("");
      setSelectedAssignment(assignment);

      const details = await getAssignmentById(assignment.id);
      setSelectedAssignment(details);
    } catch (err) {
      setError(getErrorMessage(err));
      setSelectedAssignment(null);
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleUpdateStatus = async (
    status: "COMPLETED" | "CANCELLED"
  ) => {
    if (!selectedAssignment) return;

    try {
      setUpdating(true);
      setError("");
      setSuccess("");

      const updated = await updateAssignmentStatus(
        selectedAssignment.id,
        status
      );

      setSelectedAssignment(updated);
      setConfirmAction(null);

      setSuccess(
        status === "COMPLETED"
          ? "Assignment completed successfully."
          : "Assignment cancelled successfully."
      );

      await loadData();

      // Refresh details so the modal displays the latest information.
      const details = await getAssignmentById(updated.id);
      setSelectedAssignment(details);
    } catch (err) {
      setError(getErrorMessage(err));
      setConfirmAction(null);
    } finally {
      setUpdating(false);
    }
  };

  const filteredAssignments = useMemo(() => {
    const searchText = search.toLowerCase();

    return assignments.filter((assignment) => {
      const matchesSearch = [
        assignment.driver?.user?.fullName,
        assignment.driver?.user?.email,
        assignment.vehicle?.plateNumber,
        assignment.vehicle?.model,
        assignment.delivery?.shipment?.trackingNumber,
        assignment.delivery?.shipment?.order?.orderNumber,
        assignment.delivery?.shipment?.order?.recipientName,
      ].some((value) => value?.toLowerCase().includes(searchText));

      const matchesStatus =
        statusFilter === "ALL" || assignment.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [assignments, search, statusFilter]);

  const stats = useMemo(
    () => ({
      total: assignments.length,
      active: assignments.filter((item) => item.status === "ACTIVE").length,
      completed: assignments.filter(
        (item) => item.status === "COMPLETED"
      ).length,
      cancelled: assignments.filter(
        (item) => item.status === "CANCELLED"
      ).length,
    }),
    [assignments]
  );

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Page header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Assignments Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Assign drivers and vehicles to scheduled deliveries.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              onClick={() => {
                setError("");
                setShowCreateModal(true);
              }}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Plus size={18} />
              Create Assignment
            </button>
          </div>
        </div>

        {/* Feedback */}
        {error && (
          <Feedback
            message={error}
            type="error"
            onClose={() => setError("")}
          />
        )}

        {success && (
          <Feedback
            message={success}
            type="success"
            onClose={() => setSuccess("")}
          />
        )}

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total Assignments" value={stats.total} />
          <StatCard title="Active" value={stats.active} />
          <StatCard title="Completed" value={stats.completed} />
          <StatCard title="Cancelled" value={stats.cancelled} />
        </div>

        {/* Search and filter */}
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search driver, vehicle, tracking number, or order..."
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>

        {/* Assignments table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold text-slate-800">
              Assignment Records
            </h2>
            <span className="text-sm text-slate-500">
              {filteredAssignments.length} records
            </span>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Loading assignments...
            </div>
          ) : filteredAssignments.length === 0 ? (
            <div className="p-10 text-center">
              <ClipboardList
                size={36}
                className="mx-auto mb-3 text-slate-300"
              />
              <p className="font-medium text-slate-600">
                No assignments found
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Create an assignment or change your search filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Delivery</th>
                    <th className="px-5 py-4">Driver</th>
                    <th className="px-5 py-4">Vehicle</th>
                    <th className="px-5 py-4">Schedule</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredAssignments.map((assignment) => (
                    <tr key={assignment.id} className="hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {assignment.delivery?.shipment?.trackingNumber ??
                            "—"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Order:{" "}
                          {assignment.delivery?.shipment?.order?.orderNumber ??
                            "—"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {assignment.driver?.user?.fullName ?? "—"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {assignment.driver?.user?.phone ?? "No phone"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {assignment.vehicle?.plateNumber ?? "—"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {assignment.vehicle?.model ?? ""}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        <p>{formatDate(assignment.plannedStart)}</p>
                        <p className="mt-1 text-xs text-slate-400">
                          to {formatDate(assignment.plannedEnd)}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={assignment.status} />
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => openDetails(assignment)}
                          title="View assignment"
                          className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Eye size={18} />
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

      {/* Create assignment modal */}
      {showCreateModal && (
        <Modal
          title="Create New Assignment"
          onClose={() => setShowCreateModal(false)}
        >
          <form onSubmit={handleCreateAssignment} className="space-y-4">
            <FormField label="Scheduled Delivery">
              <select
                required
                value={deliveryId}
                onChange={(event) => setDeliveryId(event.target.value)}
                className="form-input"
              >
                <option value="">Select a delivery</option>
                {availableDeliveries.map((delivery) => (
                  <option key={delivery.id} value={delivery.id}>
                    {delivery.shipment.trackingNumber} —{" "}
                    {delivery.shipment.order?.orderNumber ?? "Order"}
                  </option>
                ))}
              </select>
              {availableDeliveries.length === 0 && (
                <p className="mt-1 text-xs text-amber-600">
                  There are no scheduled deliveries available for assignment.
                </p>
              )}
            </FormField>

            {selectedDelivery && (
              <div className="rounded-lg bg-slate-50 p-3 text-sm">
                <p className="font-medium text-slate-700">
                  {selectedDelivery.shipment.order?.recipientName ??
                    "Recipient not available"}
                </p>
                <p className="mt-1 text-slate-500">
                  {selectedDelivery.shipment.order?.destinationAddress ??
                    "Destination not available"}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  Scheduled: {formatDate(selectedDelivery.scheduledStart)}
                </p>
              </div>
            )}

            <FormField label="Available Driver">
              <select
                required
                value={driverId}
                onChange={(event) => setDriverId(event.target.value)}
                className="form-input"
              >
                <option value="">Select a driver</option>
                {availableDrivers.map((driver) => (
                  <option key={driver.id} value={driver.id}>
                    {driver.user.fullName}
                    {driver.user.phone ? ` — ${driver.user.phone}` : ""}
                  </option>
                ))}
              </select>
              {availableDrivers.length === 0 && (
                <p className="mt-1 text-xs text-amber-600">
                  No available drivers. Register or release a driver first.
                </p>
              )}
            </FormField>

            <FormField label="Available Vehicle">
              <select
                required
                value={vehicleId}
                onChange={(event) => setVehicleId(event.target.value)}
                className="form-input"
              >
                <option value="">Select a vehicle</option>
                {availableVehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.plateNumber} — {vehicle.model} (
                    {Number(vehicle.capacityKg).toLocaleString()} kg)
                  </option>
                ))}
              </select>
              {availableVehicles.length === 0 && (
                <p className="mt-1 text-xs text-amber-600">
                  No available vehicles. Register or release a vehicle first.
                </p>
              )}
            </FormField>

            {selectedDriver && selectedVehicle && (
              <div className="rounded-lg border border-slate-200 p-3 text-sm">
                <p className="font-medium text-slate-700">
                  Assignment selection
                </p>
                <p className="mt-2 text-slate-600">
                  Driver: {selectedDriver.user.fullName}
                </p>
                <p className="text-slate-600">
                  Vehicle: {selectedVehicle.plateNumber}
                </p>
                <p className="text-slate-600">
                  Vehicle capacity:{" "}
                  {Number(selectedVehicle.capacityKg).toLocaleString()} kg
                </p>
                {selectedDelivery?.shipment.weightKg != null && (
                  <p className="text-slate-600">
                    Shipment weight:{" "}
                    {Number(
                      selectedDelivery.shipment.weightKg
                    ).toLocaleString()}{" "}
                    kg
                  </p>
                )}
              </div>
            )}

            {capacityWarning && (
              <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                The selected vehicle does not have enough capacity for this
                shipment.
              </div>
            )}

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={
                  creating ||
                  !availableDeliveries.length ||
                  !availableDrivers.length ||
                  !availableVehicles.length ||
                  Boolean(capacityWarning)
                }
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {creating ? "Assigning..." : "Create Assignment"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Assignment details modal */}
      {selectedAssignment && (
        <Modal
          title="Assignment Details"
          onClose={() => {
            setSelectedAssignment(null);
            setConfirmAction(null);
          }}
          wide
        >
          {detailsLoading ? (
            <div className="py-10 text-center text-slate-500">
              Loading assignment details...
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
                <div>
                  <p className="text-xs text-slate-500">Tracking Number</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {selectedAssignment.delivery?.shipment?.trackingNumber ??
                      "—"}
                  </p>
                </div>
                <StatusBadge status={selectedAssignment.status} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <DetailCard
                  icon={<User size={18} />}
                  title="Assigned Driver"
                  value={
                    selectedAssignment.driver?.user?.fullName ?? "—"
                  }
                  extra={
                    selectedAssignment.driver?.user?.phone ?? "No phone"
                  }
                />

                <DetailCard
                  icon={<Car size={18} />}
                  title="Assigned Vehicle"
                  value={
                    selectedAssignment.vehicle?.plateNumber ?? "—"
                  }
                  extra={selectedAssignment.vehicle?.model ?? ""}
                />

                <DetailCard
                  icon={<Truck size={18} />}
                  title="Delivery"
                  value={
                    selectedAssignment.delivery?.shipment?.order
                      ?.orderNumber ?? "—"
                  }
                  extra={
                    selectedAssignment.delivery?.shipment?.order
                      ?.recipientName ?? "Recipient unavailable"
                  }
                />

                <DetailCard
                  icon={<Calendar size={18} />}
                  title="Assignment Schedule"
                  value={formatDate(selectedAssignment.plannedStart)}
                  extra={`Until ${formatDate(selectedAssignment.plannedEnd)}`}
                />
              </div>

              <div className="grid gap-3 rounded-lg border border-slate-200 p-4 text-sm sm:grid-cols-2">
                <p className="text-slate-500">
                  Assigned at:{" "}
                  <span className="font-medium text-slate-800">
                    {formatDate(selectedAssignment.assignedAt)}
                  </span>
                </p>
                <p className="text-slate-500">
                  Unassigned at:{" "}
                  <span className="font-medium text-slate-800">
                    {formatDate(
                      selectedAssignment.unassignedAt ?? undefined
                    )}
                  </span>
                </p>
                <p className="text-slate-500">
                  Delivery status:{" "}
                  <span className="font-medium text-slate-800">
                    {selectedAssignment.delivery?.status ?? "—"}
                  </span>
                </p>
                <p className="text-slate-500">
                  Assignment ID:{" "}
                  <span className="font-medium text-slate-800">
                    {selectedAssignment.id}
                  </span>
                </p>
              </div>

              {selectedAssignment.status === "ACTIVE" && (
                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <p className="text-sm font-medium text-slate-700">
                    Manage Assignment
                  </p>

                  {confirmAction ? (
                    <div className="rounded-lg bg-amber-50 p-4">
                      <p className="text-sm text-amber-800">
                        Are you sure you want to{" "}
                        {confirmAction.toLowerCase()} this assignment?
                      </p>
                      <div className="mt-3 flex justify-end gap-2">
                        <button
                          onClick={() => setConfirmAction(null)}
                          disabled={updating}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                        >
                          Go Back
                        </button>
                        <button
                          onClick={() => handleUpdateStatus(confirmAction)}
                          disabled={updating}
                          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                        >
                          {updating ? "Processing..." : "Confirm"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-3">
                      <button
                        onClick={() => setConfirmAction("COMPLETED")}
                        className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700"
                      >
                        <CheckCircle size={17} />
                        Complete Assignment
                      </button>

                      <button
                        onClick={() => setConfirmAction("CANCELLED")}
                        className="flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
                      >
                        <XCircle size={17} />
                        Cancel Assignment
                      </button>
                    </div>
                  )}

                  <p className="text-xs text-slate-500">
                    Completing or cancelling releases the driver and vehicle
                    when they have no other active assignments. Cancelling
                    also returns an ASSIGNED delivery to SCHEDULED.
                  </p>
                </div>
              )}
            </div>
          )}
        </Modal>
      )}
    </AdminLayout>
  );
};

// Reusable components

const StatCard = ({
  title,
  value,
}: {
  title: string;
  value: number;
}) => (
  <div className="rounded-xl border border-slate-200 bg-white p-5">
    <p className="text-sm text-slate-500">{title}</p>
    <p className="mt-3 text-2xl font-bold text-slate-800">{value}</p>
  </div>
);

const StatusBadge = ({ status }: { status: string }) => (
  <span
    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
      statusStyles[status] ?? "bg-slate-100 text-slate-600"
    }`}
  >
    {status}
  </span>
);

const Feedback = ({
  message,
  type,
  onClose,
}: {
  message: string;
  type: "error" | "success";
  onClose: () => void;
}) => (
  <div
    className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
      type === "error"
        ? "border-red-200 bg-red-50 text-red-700"
        : "border-green-200 bg-green-50 text-green-700"
    }`}
  >
    {type === "error" ? (
      <AlertCircle size={18} className="mt-0.5 shrink-0" />
    ) : (
      <CheckCircle size={18} className="mt-0.5 shrink-0" />
    )}
    <span>{message}</span>
    <button onClick={onClose} className="ml-auto">
      <X size={17} />
    </button>
  </div>
);

const FormField = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <div>
    <label className="mb-1.5 block text-sm font-medium text-slate-700">
      {label}
    </label>
    {children}
  </div>
);

const DetailCard = ({
  icon,
  title,
  value,
  extra,
}: {
  icon: React.ReactNode;
  title: string;
  value: string;
  extra: string;
}) => (
  <div className="rounded-lg border border-slate-200 p-4">
    <div className="flex items-center gap-2 text-slate-500">
      {icon}
      <span className="text-xs font-medium">{title}</span>
    </div>
    <p className="mt-2 font-semibold text-slate-800">{value}</p>
    <p className="mt-1 text-xs text-slate-500">{extra}</p>
  </div>
);

const Modal = ({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
    <div
      className={`max-h-[90vh] w-full overflow-y-auto rounded-xl bg-white p-6 shadow-xl ${
        wide ? "max-w-3xl" : "max-w-lg"
      }`}
    >
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
        <button
          onClick={onClose}
          className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <X size={20} />
        </button>
      </div>
      {children}
    </div>
  </div>
);

export default Assignments;
