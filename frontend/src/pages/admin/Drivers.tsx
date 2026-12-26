import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  RefreshCw,
  Search,
  Plus,
  Eye,
  X,
  CheckCircle2,
  AlertCircle,
  Clock,
  Truck,
  Pencil,
  Phone,
  Mail,
  CreditCard,
} from "lucide-react";

import AdminLayout from "../../components/layout/AdminLayout";
import {
  getDrivers,
  getDriverById,
  createDriver,
  updateDriver,
  type Driver,
  type DriverStatus,
  type CreateDriverData,
  type UpdateDriverData,
} from "../../services/driverService";

const driverStatuses: DriverStatus[] = [
  "AVAILABLE",
  "ON_DELIVERY",
  "INACTIVE",
];

const statusStyles: Record<DriverStatus, string> = {
  AVAILABLE: "bg-green-100 text-green-700",
  ON_DELIVERY: "bg-blue-100 text-blue-700",
  INACTIVE: "bg-slate-100 text-slate-600",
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

const getDriverName = (driver: Driver) =>
  driver.user?.fullName ?? driver.fullName ?? "Unknown";

const getDriverEmail = (driver: Driver) =>
  driver.user?.email ?? driver.email ?? "Not available";

const getDriverPhone = (driver: Driver) =>
  driver.user?.phone ?? driver.phone ?? null;

const getDriverCreatedAt = (driver: Driver) =>
  driver.user?.createdAt;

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

const Drivers = () => {
  const [drivers, setDrivers] = useState<Driver[]>([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [selectedDriver, setSelectedDriver] =
    useState<Driver | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");

  const [editFullName, setEditFullName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editLicenseNumber, setEditLicenseNumber] = useState("");
  const [editStatus, setEditStatus] =
    useState<DriverStatus>("AVAILABLE");

  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");

      const data = await getDrivers();
      setDrivers(data);
    } catch (err) {
      console.error("Failed to load drivers:", err);
      setError(
        getErrorMessage(err, "Unable to load drivers. Please try again.")
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredDrivers = useMemo(() => {
    const term = search.trim().toLowerCase();

    return drivers.filter((driver) => {
      const matchesSearch =
        getDriverName(driver).toLowerCase().includes(term) ||
        getDriverEmail(driver).toLowerCase().includes(term) ||
        (getDriverPhone(driver) ?? "").toLowerCase().includes(term) ||
        driver.licenseNumber.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "ALL" ||
        driver.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [drivers, search, statusFilter]);

  const resetCreateForm = () => {
    setFullName("");
    setEmail("");
    setPassword("");
    setPhone("");
    setLicenseNumber("");
  };

  const handleCreateDriver = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    try {
      setIsCreating(true);
      setError("");
      setSuccess("");

      const driverData: CreateDriverData = {
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        licenseNumber: licenseNumber.trim(),
        phone: phone.trim() || undefined,
      };

      await createDriver(driverData);

      setSuccess("Driver registered successfully.");
      setShowCreateModal(false);
      resetCreateForm();

      await loadData();
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to register driver.")
      );
    } finally {
      setIsCreating(false);
    }
  };

  const openDetails = async (driver: Driver) => {
    try {
      setError("");
      setSuccess("");

      const details = await getDriverById(driver.id);
      setSelectedDriver(details);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to retrieve driver details.")
      );
    }
  };

  const openEditModal = (driver: Driver) => {
    setSelectedDriver(driver);

    setEditFullName(getDriverName(driver));
    setEditEmail(getDriverEmail(driver));

    setEditPhone(getDriverPhone(driver) ?? "");
    setEditLicenseNumber(driver.licenseNumber);
    setEditStatus(driver.status);

    setError("");
    setSuccess("");
    setShowEditModal(true);
  };

  const handleUpdateDriver = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!selectedDriver) return;

    try {
      setIsUpdating(true);
      setError("");
      setSuccess("");

      const updateData: UpdateDriverData = {
        fullName: editFullName.trim(),
        email: editEmail.trim(),
        phone: editPhone.trim(),
        licenseNumber: editLicenseNumber.trim(),
        status: editStatus,
      };

      await updateDriver(selectedDriver.id, updateData);

      setSuccess("Driver information updated successfully.");
      setShowEditModal(false);

      await loadData();

      const refreshedDriver = await getDriverById(selectedDriver.id);
      setSelectedDriver(refreshedDriver);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to update driver.")
      );
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Heading */}
        <section className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Drivers Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Register drivers, manage their profiles, and monitor availability.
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
              Register Driver
            </button>
          </div>
        </section>

        {/* Feedback */}
        {error && (
          <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={20} />
            <span>{error}</span>
            <button
              onClick={() => setError("")}
              className="ml-auto"
              aria-label="Dismiss error"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            <CheckCircle2 size={20} />
            <span>{success}</span>
            <button
              onClick={() => setSuccess("")}
              className="ml-auto"
              aria-label="Dismiss success"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* Statistics */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <Users className="mb-3 text-blue-600" size={24} />
            <p className="text-sm text-slate-500">Total drivers</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-800">
              {drivers.length}
            </h2>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <CheckCircle2 className="mb-3 text-green-600" size={24} />
            <p className="text-sm text-slate-500">Available</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-800">
              {drivers.filter((d) => d.status === "AVAILABLE").length}
            </h2>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <Truck className="mb-3 text-blue-600" size={24} />
            <p className="text-sm text-slate-500">On delivery</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-800">
              {drivers.filter((d) => d.status === "ON_DELIVERY").length}
            </h2>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <Clock className="mb-3 text-slate-500" size={24} />
            <p className="text-sm text-slate-500">Inactive</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-800">
              {drivers.filter((d) => d.status === "INACTIVE").length}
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
              placeholder="Search name, email, phone, or license number..."
              className="w-full rounded-lg border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="ALL">All statuses</option>
            {driverStatuses.map((status) => (
              <option key={status} value={status}>
                {formatStatus(status)}
              </option>
            ))}
          </select>
        </section>

        {/* Drivers table */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 p-5">
            <h2 className="font-bold text-slate-800">
              All Drivers
            </h2>
            <span className="text-sm text-slate-500">
              {filteredDrivers.length} results
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Driver</th>
                  <th className="px-5 py-4">Phone</th>
                  <th className="px-5 py-4">License number</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Registered</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {isLoading && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-12 text-center text-slate-400"
                    >
                      Loading drivers...
                    </td>
                  </tr>
                )}

                {!isLoading && filteredDrivers.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-12 text-center text-slate-400"
                    >
                      No matching drivers found.
                    </td>
                  </tr>
                )}

                {!isLoading && filteredDrivers.map((driver) => {
                  const createdAt = getDriverCreatedAt(driver);

                  return (
                    <tr key={driver.id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          {getDriverName(driver)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {getDriverEmail(driver)}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                        {getDriverPhone(driver) || "Not provided"}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-700">
                        {driver.licenseNumber}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[driver.status]}`}
                        >
                          {formatStatus(driver.status)}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                        {createdAt
                          ? new Date(createdAt).toLocaleDateString("en-GB")
                          : "—"}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => openDetails(driver)}
                            className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Eye size={14} />
                            View
                          </button>

                          <button
                            onClick={() => openEditModal(driver)}
                            className="flex items-center gap-1 rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                          >
                            <Pencil size={14} />
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Register driver modal */}
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 p-5">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Register New Driver
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Create a driver profile and account.
                  </p>
                </div>

                <button
                  onClick={() => {
                    setShowCreateModal(false);
                    resetCreateForm();
                  }}
                  aria-label="Close registration"
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleCreateDriver} className="space-y-4 p-5">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Full name *
                  </label>
                  <input
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    required
                    placeholder="Enter driver's full name"
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Email *
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                    placeholder="driver@example.com"
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Password *
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    minLength={8}
                    placeholder="At least 8 characters"
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                  <p className="mt-1 text-xs text-slate-400">
                    The driver account password must contain at least 8 characters.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="Enter phone number"
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    License number *
                  </label>
                  <input
                    value={licenseNumber}
                    onChange={(event) => setLicenseNumber(event.target.value)}
                    required
                    placeholder="Enter driver's license number"
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateModal(false);
                      resetCreateForm();
                    }}
                    className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isCreating}
                    className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {isCreating ? "Registering..." : "Register Driver"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Driver details modal */}
        {selectedDriver && !showEditModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 p-5">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Driver Details
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Driver profile and assignment history
                  </p>
                </div>

                <button
                  onClick={() => setSelectedDriver(null)}
                  aria-label="Close driver details"
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-6 p-5">
                <section>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-xl font-bold text-slate-800">
                        {getDriverName(selectedDriver)}
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        Driver profile
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[selectedDriver.status]}`}
                    >
                      {formatStatus(selectedDriver.status)}
                    </span>
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div className="flex items-start gap-3">
                      <Mail size={18} className="mt-1 text-slate-400" />
                      <div>
                        <p className="text-xs text-slate-500">Email</p>
                        <p className="mt-1 break-all text-sm font-medium text-slate-800">
                          {getDriverEmail(selectedDriver)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Phone size={18} className="mt-1 text-slate-400" />
                      <div>
                        <p className="text-xs text-slate-500">Phone</p>
                        <p className="mt-1 text-sm font-medium text-slate-800">
                          {getDriverPhone(selectedDriver) || "Not provided"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <CreditCard size={18} className="mt-1 text-slate-400" />
                      <div>
                        <p className="text-xs text-slate-500">License number</p>
                        <p className="mt-1 text-sm font-medium text-slate-800">
                          {selectedDriver.licenseNumber}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Users size={18} className="mt-1 text-slate-400" />
                      <div>
                        <p className="text-xs text-slate-500">User account ID</p>
                        <p className="mt-1 break-all text-sm font-medium text-slate-800">
                          {selectedDriver.userId}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Assignment history */}
                <section className="border-t border-slate-100 pt-5">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-slate-800">
                        Assignment History
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Deliveries and vehicles assigned to this driver.
                      </p>
                    </div>

                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                      {selectedDriver.assignments?.length ?? 0} assignments
                    </span>
                  </div>

                  {!selectedDriver.assignments ||
                  selectedDriver.assignments.length === 0 ? (
                    <p className="rounded-lg bg-slate-50 p-5 text-center text-sm text-slate-500">
                      No assignment history available.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {selectedDriver.assignments.map((assignment) => (
                        <div
                          key={assignment.id}
                          className="rounded-xl border border-slate-200 p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-semibold text-slate-800">
                              Delivery assignment
                            </p>

                            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                              {formatStatus(assignment.status)}
                            </span>
                          </div>

                          <div className="mt-3 grid gap-3 sm:grid-cols-2">
                            <div>
                              <p className="text-xs text-slate-500">
                                Delivery status
                              </p>
                              <p className="mt-1 text-sm font-medium text-slate-800">
                                {formatStatus(assignment.delivery.status)}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-slate-500">
                                Vehicle
                              </p>
                              <p className="mt-1 text-sm font-medium text-slate-800">
                                {assignment.vehicle.plateNumber}
                              </p>
                              <p className="text-xs text-slate-500">
                                {assignment.vehicle.model}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-slate-500">
                                Planned start
                              </p>
                              <p className="mt-1 text-sm text-slate-700">
                                {formatDate(assignment.delivery.scheduledStart)}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-slate-500">
                                Planned end
                              </p>
                              <p className="mt-1 text-sm text-slate-700">
                                {formatDate(assignment.delivery.scheduledEnd)}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-slate-500">
                                Assigned at
                              </p>
                              <p className="mt-1 text-sm text-slate-700">
                                {formatDate(assignment.assignedAt)}
                              </p>
                            </div>

                            {assignment.unassignedAt && (
                              <div>
                                <p className="text-xs text-slate-500">
                                  Unassigned at
                                </p>
                                <p className="mt-1 text-sm text-slate-700">
                                  {formatDate(assignment.unassignedAt)}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 p-5">
                <button
                  onClick={() => openEditModal(selectedDriver)}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  <Pencil size={16} />
                  Edit Driver
                </button>

                <button
                  onClick={() => setSelectedDriver(null)}
                  className="rounded-lg bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit driver modal */}
        {showEditModal && selectedDriver && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 p-5">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Edit Driver
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Update driver information and availability.
                  </p>
                </div>

                <button
                  onClick={() => setShowEditModal(false)}
                  aria-label="Close edit driver"
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleUpdateDriver} className="space-y-4 p-5">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Full name *
                  </label>
                  <input
                    value={editFullName}
                    onChange={(event) => setEditFullName(event.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Email *
                  </label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(event) => setEditEmail(event.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(event) => setEditPhone(event.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    License number *
                  </label>
                  <input
                    value={editLicenseNumber}
                    onChange={(event) =>
                      setEditLicenseNumber(event.target.value)
                    }
                    required
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Driver status *
                  </label>
                  <select
                    value={editStatus}
                    onChange={(event) =>
                      setEditStatus(event.target.value as DriverStatus)
                    }
                    className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  >
                    {driverStatuses.map((status) => (
                      <option key={status} value={status}>
                        {formatStatus(status)}
                      </option>
                    ))}
                  </select>
                </div>

                <p className="rounded-lg bg-blue-50 p-3 text-xs text-blue-700">
                  Driver availability can also be affected by active delivery assignments.
                  Avoid manually changing a driver's status while they are assigned to a delivery.
                </p>

                <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isUpdating}
                    className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {isUpdating ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default Drivers;