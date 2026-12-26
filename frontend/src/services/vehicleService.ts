
import api from "./api";

export type VehicleStatus =
  | "AVAILABLE"
  | "IN_USE"
  | "MAINTENANCE"
  | "INACTIVE";

export interface VehicleDelivery {
  id: string;
  status: string;
  scheduledStart?: string;
  scheduledEnd?: string;
}

export interface VehicleDriver {
  id: string;
  userId?: string;
  user?: {
    fullName: string;
    phone: string | null;
  };
}

export interface VehicleAssignment {
  id: string;
  status: string;
  plannedStart?: string;
  plannedEnd?: string;
  assignedAt?: string;
  unassignedAt?: string | null;
  delivery: VehicleDelivery;
  driver?: VehicleDriver;
}

export interface Vehicle {
  id: string;
  plateNumber: string;
  model: string;
  capacityKg: number | string;
  status: VehicleStatus;
  assignments?: VehicleAssignment[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateVehicleData {
  plateNumber: string;
  model: string;
  capacityKg: number;
}

export interface UpdateVehicleData {
  plateNumber?: string;
  model?: string;
  capacityKg?: number;
  status?: VehicleStatus;
}

interface VehiclesResponse {
  success: boolean;
  count: number;
  data: Vehicle[];
}

interface VehicleResponse {
  success: boolean;
  message?: string;
  data: Vehicle;
}

export const getVehicles = async (): Promise<Vehicle[]> => {
  const response = await api.get<VehiclesResponse>("/vehicles");
  return response.data.data;
};

export const getVehicleById = async (
  vehicleId: string
): Promise<Vehicle> => {
  const response = await api.get<VehicleResponse>(
    `/vehicles/${vehicleId}`
  );

  return response.data.data;
};

export const createVehicle = async (
  vehicleData: CreateVehicleData
): Promise<Vehicle> => {
  const response = await api.post<VehicleResponse>(
    "/vehicles",
    vehicleData
  );

  return response.data.data;
};

export const updateVehicle = async (
  vehicleId: string,
  vehicleData: UpdateVehicleData
): Promise<Vehicle> => {
  const response = await api.patch<VehicleResponse>(
    `/vehicles/${vehicleId}`,
    vehicleData
  );

  return response.data.data;
};
