import api from "./api";

export type DriverStatus =
  | "AVAILABLE"
  | "ON_DELIVERY"
  | "INACTIVE";

export interface DriverUser {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: string;
  createdAt?: string;
}

export interface DriverVehicle {
  id: string;
  plateNumber: string;
  model: string;
}

export interface DriverDelivery {
  id: string;
  status: string;
  scheduledStart: string;
  scheduledEnd: string;
}

export interface DriverAssignment {
  id: string;
  status: string;
  assignedAt: string;
  unassignedAt: string | null;
  delivery: DriverDelivery;
  vehicle: DriverVehicle;
}

export interface Driver {
  id: string;
  userId: string;
  fullName?: string;
  email?: string;
  phone?: string | null;
  licenseNumber: string;
  status: DriverStatus;
  user?: DriverUser;
  assignments?: DriverAssignment[];
}

export interface CreateDriverData {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  licenseNumber: string;
}

export interface UpdateDriverData {
  fullName?: string;
  email?: string;
  phone?: string;
  licenseNumber?: string;
  status?: DriverStatus;
}

interface DriversResponse {
  success: boolean;
  count: number;
  data: Driver[];
}

interface DriverResponse {
  success: boolean;
  message?: string;
  data: Driver;
}

export const getDrivers = async (): Promise<Driver[]> => {
  const response = await api.get<DriversResponse>("/drivers");
  return response.data.data;
};

export const getDriverById = async (
  driverId: string
): Promise<Driver> => {
  const response = await api.get<DriverResponse>(
    `/drivers/${driverId}`
  );

  return response.data.data;
};

export const createDriver = async (
  driverData: CreateDriverData
): Promise<Driver> => {
  const response = await api.post<DriverResponse>(
    "/drivers",
    driverData
  );

  return response.data.data;
};

export const updateDriver = async (
  driverId: string,
  driverData: UpdateDriverData
): Promise<Driver> => {
  const response = await api.patch<DriverResponse>(
    `/drivers/${driverId}`,
    driverData
  );

  return response.data.data;
};