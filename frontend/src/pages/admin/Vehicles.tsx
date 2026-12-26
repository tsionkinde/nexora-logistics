
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Car,
  Plus,
  Search,
  RefreshCw,
  Eye,
  Edit,
  X,
  CheckCircle,
  AlertCircle,
  Wrench,
  Truck,
  Calendar,
} from "lucide-react";

import AdminLayout from "../../components/layout/AdminLayout";

import {
  createVehicle,
  getVehicles,
  getVehicleById,
  updateVehicle,
  type Vehicle,
  type VehicleStatus,
} from "../../services/vehicleService";

const statusStyles: Record<VehicleStatus, string> = {
  AVAILABLE: "bg-green-100 text-green-700",
  IN_USE: "bg-blue-100 text-blue-700",
  MAINTENANCE: "bg-amber-100 text-amber-700",
  INACTIVE: "bg-slate-100 text-slate-600",
};

const statusLabels: Record<VehicleStatus, string> = {
  AVAILABLE: "Available",
  IN_USE: "In Use",
  MAINTENANCE: "Maintenance",
  INACTIVE: "Inactive",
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

const formatDate = (date?: string) => {
  if (!date) return "—";

  return new Date(date).toLocaleString();
};

const Vehicles = () => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Registration modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);

  const [plateNumber, setPlateNumber] = useState("");
  const [model, setModel] = useState("");
  const [capacityKg, setCapacityKg] = useState("");

  // Details modal
  const [selectedVehicle, setSelectedVehicle] =
    useState<Vehicle | null>(null);

  const [detailsLoading, setDetailsLoading] = useState(false);

  // Edit modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [editing, setEditing] = useState(false);

  const [editPlateNumber, setEditPlateNumber] = useState("");
  const [editModel, setEditModel] = useState("");
  const [editCapacityKg, setEditCapacityKg] = useState("");
  const [editStatus, setEditStatus] =
    useState<VehicleStatus>("AVAILABLE");

  const loadVehicles = useCallback(async () => {
    try {
      setError("");

      const data = await getVehicles();
      setVehicles(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadVehicles();
  };

  const resetCreateForm = () => {
    setPlateNumber("");
    setModel("");
    setCapacityKg("");
  };

  const handleCreateVehicle = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const capacity = Number(capacityKg);

    if (!plateNumber.trim() || !model.trim()) {
      setError("Plate number and model are required.");
      return;
    }

    if (!Number.isFinite(capacity) || capacity <= 0) {
      setError("Capacity must be a positive number.");
      return;
    }

    try {
      setCreating(true);
      setError("");
      setSuccess("");

      await createVehicle({
        plateNumber: plateNumber.trim(),
        model: model.trim(),
        capacityKg: capacity,
      });

      setShowCreateModal(false);
      resetCreateForm();

      setSuccess("Vehicle registered successfully.");
      await loadVehicles();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const openDetails = async (vehicle: Vehicle) => {
    try {
      setDetailsLoading(true);
      setError("");
      setSelectedVehicle(vehicle);

      const details = await getVehicleById(vehicle.id);
      setSelectedVehicle(details);
    } catch (err) {
      setError(getErrorMessage(err));
      setSelectedVehicle(null);
    } finally {
      setDetailsLoading(false);
    }
  };

  const openEditModal = (vehicle: Vehicle) => {
    setEditPlateNumber(vehicle.plateNumber);
    setEditModel(vehicle.model);
    setEditCapacityKg(String(vehicle.capacityKg));
    setEditStatus(vehicle.status);

    setShowEditModal(true);
  };

  const handleUpdateVehicle = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!selectedVehicle) return;

    const capacity = Number(editCapacityKg);

    if (!editPlateNumber.trim() || !editModel.trim()) {
      setError("Plate number and model are required.");
      return;
    }

    if (!Number.isFinite(capacity) || capacity <= 0) {
      setError("Capacity must be a positive number.");
      return;
    }

    try {
      setEditing(true);
      setError("");
      setSuccess("");

      await updateVehicle(selectedVehicle.id, {
        plateNumber: editPlateNumber.trim(),
        model: editModel.trim(),
        capacityKg: capacity,
        status: editStatus,
      });

      setShowEditModal(false);

      setSuccess("Vehicle updated successfully.");

      await loadVehicles();

      const updatedVehicle = await getVehicleById(
        selectedVehicle.id
      );

      setSelectedVehicle(updatedVehicle);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setEditing(false);
    }
  };

  const filteredVehicles = useMemo(() => {
    return vehicles.filter((vehicle) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        vehicle.plateNumber.toLowerCase().includes(searchText) ||
        vehicle.model.toLowerCase().includes(searchText);

      const matchesStatus =
        statusFilter === "ALL" ||
        vehicle.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [vehicles, search, statusFilter]);

  const stats = useMemo(() => {
    return {
      total: vehicles.length,
      available: vehicles.filter(
        (vehicle) => vehicle.status === "AVAILABLE"
      ).length,
      inUse: vehicles.filter(
        (vehicle) => vehicle.status === "IN_USE"
      ).length,
      maintenance: vehicles.filter(
        (vehicle) => vehicle.status === "MAINTENANCE"
      ).length,
      inactive: vehicles.filter(
        (vehicle) => vehicle.status === "INACTIVE"
      ).length,
    };
  }, [vehicles]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Vehicles Management
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Register, monitor, and manage your logistics fleet.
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
              Register Vehicle
            </button>
          </div>
        </div>

        {/* Feedback */}
        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
            <button
              onClick={() => setError("")}
              className="ml-auto"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            <CheckCircle size={18} />
            <span>{success}</span>
            <button
              onClick={() => setSuccess("")}
              className="ml-auto"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard
            title="Total Vehicles"
            value={stats.total}
            icon={<Car size={22} />}
            color="blue"
          />

          <StatCard
            title="Available"
            value={stats.available}
            icon={<CheckCircle size={22} />}
            color="green"
          />

          <StatCard
            title="In Use"
            value={stats.inUse}
            icon={<Truck size={22} />}
            color="blue"
          />

          <StatCard
            title="Maintenance"
            value={stats.maintenance}
            icon={<Wrench size={22} />}
            color="amber"
          />

          <StatCard
            title="Inactive"
            value={stats.inactive}
            icon={<AlertCircle size={22} />}
            color="slate"
          />
        </div>

        {/* Search and filters */}
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              placeholder="Search by plate number or model..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="IN_USE">In Use</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        {/* Vehicles table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold text-slate-800">
              Vehicle Records
            </h2>

            <span className="text-sm text-slate-500">
              {filteredVehicles.length} vehicles
            </span>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Loading vehicles...
            </div>
          ) : filteredVehicles.length === 0 ? (
            <div className="p-10 text-center">
              <Car
                size={36}
                className="mx-auto mb-3 text-slate-300"
              />
              <p className="font-medium text-slate-600">
                No vehicles found
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Register a vehicle or change your search filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Vehicle</th>
                    <th className="px-5 py-4">Plate Number</th>
                    <th className="px-5 py-4">Capacity</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Active Assignments</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredVehicles.map((vehicle) => (
                    <tr
                      key={vehicle.id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                            <Car size={20} />
                          </div>

                          <span className="font-medium text-slate-800">
                            {vehicle.model}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4 font-medium text-slate-700">
                        {vehicle.plateNumber}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {Number(vehicle.capacityKg).toLocaleString()} kg
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={vehicle.status} />
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {vehicle.assignments?.length ?? 0}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openDetails(vehicle)}
                            title="View details"
                            className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Eye size={18} />
                          </button>

                          <button
                            onClick={() => {
                              setSelectedVehicle(vehicle);
                              openEditModal(vehicle);
                            }}
                            title="Edit vehicle"
                            className="rounded-lg p-2 text-slate-500 hover:bg-amber-50 hover:text-amber-600"
                          >
                            <Edit size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Register Vehicle Modal */}
      {showCreateModal && (
        <Modal
          title="Register New Vehicle"
          onClose={() => setShowCreateModal(false)}
        >
          <form onSubmit={handleCreateVehicle} className="space-y-4">
            <FormField label="Plate Number">
              <input
                required
                value={plateNumber}
                onChange={(event) =>
                  setPlateNumber(event.target.value)
                }
                placeholder="e.g. AA-12345"
                className="form-input"
              />
            </FormField>

            <FormField label="Vehicle Model">
              <input
                required
                value={model}
                onChange={(event) => setModel(event.target.value)}
                placeholder="e.g. Toyota Hilux"
                className="form-input"
              />
            </FormField>

            <FormField label="Capacity (kg)">
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={capacityKg}
                onChange={(event) =>
                  setCapacityKg(event.target.value)
                }
                placeholder="e.g. 1500"
                className="form-input"
              />
            </FormField>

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
                disabled={creating}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {creating ? "Registering..." : "Register Vehicle"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Vehicle Details Modal */}
      {selectedVehicle && !showEditModal && (
        <Modal
          title="Vehicle Details"
          onClose={() => setSelectedVehicle(null)}
          wide
        >
          {detailsLoading ? (
            <div className="py-10 text-center text-slate-500">
              Loading vehicle details...
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col justify-between gap-4 rounded-xl bg-slate-50 p-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                    <Car size={25} />
                  </div>

                  <div>
                    <h3 className="font-semibold text-slate-800">
                      {selectedVehicle.model}
                    </h3>
                    <p className="text-sm text-slate-500">
                      {selectedVehicle.plateNumber}
                    </p>
                  </div>
                </div>

                <StatusBadge status={selectedVehicle.status} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <DetailItem
                  label="Plate Number"
                  value={selectedVehicle.plateNumber}
                />
                <DetailItem
                  label="Model"
                  value={selectedVehicle.model}
                />
                <DetailItem
                  label="Capacity"
                  value={`${Number(selectedVehicle.capacityKg).toLocaleString()} kg`}
                />
                <DetailItem
                  label="Status"
                  value={statusLabels[selectedVehicle.status]}
                />
              </div>

              <div>
                <h3 className="mb-3 flex items-center gap-2 font-semibold text-slate-800">
                  <Calendar size={18} />
                  Assignment History
                </h3>

                {!selectedVehicle.assignments ||
                selectedVehicle.assignments.length === 0 ? (
                  <div className="rounded-lg bg-slate-50 p-6 text-center text-sm text-slate-500">
                    No assignment history available.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedVehicle.assignments.map((assignment) => (
                      <div
                        key={assignment.id}
                        className="rounded-lg border border-slate-200 p-4"
                      >
                        <div className="flex flex-col justify-between gap-2 sm:flex-row">
                          <div>
                            <p className="font-medium text-slate-800">
                              Delivery #{assignment.delivery.id.slice(-8)}
                            </p>

                            <p className="mt-1 text-sm text-slate-500">
                              Driver:{" "}
                              {assignment.driver?.user?.fullName ??
                                "Not available"}
                            </p>

                            <p className="text-sm text-slate-500">
                              Phone:{" "}
                              {assignment.driver?.user?.phone ??
                                "Not available"}
                            </p>
                          </div>

                          <span
                            className={`h-fit rounded-full px-3 py-1 text-xs font-medium ${
                              assignment.status === "ACTIVE"
                                ? "bg-green-100 text-green-700"
                                : assignment.status === "COMPLETED"
                                  ? "bg-blue-100 text-blue-700"
                                  : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {assignment.status}
                          </span>
                        </div>

                        <div className="mt-3 grid gap-2 border-t border-slate-100 pt-3 text-sm sm:grid-cols-2">
                          <p className="text-slate-500">
                            Delivery status:{" "}
                            <span className="font-medium text-slate-700">
                              {assignment.delivery.status}
                            </span>
                          </p>

                          <p className="text-slate-500">
                            Assigned:{" "}
                            <span className="font-medium text-slate-700">
                              {formatDate(assignment.assignedAt)}
                            </span>
                          </p>

                          {assignment.delivery.scheduledStart && (
                            <p className="text-slate-500">
                              Scheduled start:{" "}
                              <span className="font-medium text-slate-700">
                                {formatDate(
                                  assignment.delivery.scheduledStart
                                )}
                              </span>
                            </p>
                          )}

                          {assignment.delivery.scheduledEnd && (
                            <p className="text-slate-500">
                              Scheduled end:{" "}
                              <span className="font-medium text-slate-700">
                                {formatDate(
                                  assignment.delivery.scheduledEnd
                                )}
                              </span>
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end border-t border-slate-100 pt-4">
                <button
                  onClick={() => openEditModal(selectedVehicle)}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                >
                  <Edit size={17} />
                  Edit Vehicle
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}

      {/* Edit Vehicle Modal */}
      {showEditModal && selectedVehicle && (
        <Modal
          title="Edit Vehicle"
          onClose={() => setShowEditModal(false)}
        >
          <form onSubmit={handleUpdateVehicle} className="space-y-4">
            <FormField label="Plate Number">
              <input
                required
                value={editPlateNumber}
                onChange={(event) =>
                  setEditPlateNumber(event.target.value)
                }
                className="form-input"
              />
            </FormField>

            <FormField label="Vehicle Model">
              <input
                required
                value={editModel}
                onChange={(event) => setEditModel(event.target.value)}
                className="form-input"
              />
            </FormField>

            <FormField label="Capacity (kg)">
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={editCapacityKg}
                onChange={(event) =>
                  setEditCapacityKg(event.target.value)
                }
                className="form-input"
              />
            </FormField>

            <FormField label="Vehicle Status">
              <select
                value={editStatus}
                onChange={(event) =>
                  setEditStatus(event.target.value as VehicleStatus)
                }
                className="form-input"
              >
                <option value="AVAILABLE">Available</option>
                <option value="IN_USE">In Use</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </FormField>

            <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-700">
              A vehicle with an active assignment cannot be changed to
              Available. The backend will reject that update.
            </p>

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={editing}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {editing ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </AdminLayout>
  );
};

// Reusable statistics card
const StatCard = ({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: "blue" | "green" | "amber" | "slate";
}) => {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    amber: "bg-amber-50 text-amber-600",
    slate: "bg-slate-100 text-slate-600",
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{title}</p>
        <div className={`rounded-lg p-2 ${colors[color]}`}>
          {icon}
        </div>
      </div>

      <p className="mt-3 text-2xl font-bold text-slate-800">
        {value}
      </p>
    </div>
  );
};

// Reusable status badge
const StatusBadge = ({ status }: { status: VehicleStatus }) => (
  <span
    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[status]}`}
  >
    {statusLabels[status]}
  </span>
);

// Reusable form field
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

// Reusable detail item
const DetailItem = ({
  label,
  value,
}: {
  label: string;
  value: string;
}) => (
  <div className="rounded-lg border border-slate-100 p-3">
    <p className="text-xs text-slate-500">{label}</p>
    <p className="mt-1 font-medium text-slate-800">{value}</p>
  </div>
);

// Reusable modal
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
        wide ? "max-w-2xl" : "max-w-lg"
      }`}
    >
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-800">
          {title}
        </h2>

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

export default Vehicles;
