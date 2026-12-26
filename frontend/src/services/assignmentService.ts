
import api from "./api";

export type AssignmentStatus =
  | "ACTIVE"
  | "COMPLETED"
  | "CANCELLED";

export interface AssignmentUser {
  fullName: string;
  email?: string;
  phone: string | null;
}

export interface AssignmentDriver {
  id: string;
  licenseNumber: string;
  status: string;
  user: AssignmentUser;
}

export interface AssignmentVehicle {
  id: string;
  plateNumber: string;
  model: string;
  capacityKg: number | string;
  status: string;
}

export interface AssignmentOrder {
  orderNumber: string;
  recipientName: string;
  destinationAddress: string;
}

export interface AssignmentShipment {
  trackingNumber: string;
  status: string;
  order?: AssignmentOrder;
}

export interface AssignmentDelivery {
  id: string;
  status: string;
  scheduledStart?: string;
  scheduledEnd?: string;
  shipment: AssignmentShipment;
}

export interface Assignment {
  id: string;
  deliveryId: string;
  driverId: string;
  vehicleId: string;
  assignedById?: string | null;
  status: AssignmentStatus;
  plannedStart: string;
  plannedEnd: string;
  assignedAt: string;
  unassignedAt: string | null;
  driver: AssignmentDriver;
  vehicle: AssignmentVehicle;
  delivery: AssignmentDelivery;
}

export interface CreateAssignmentData {
  deliveryId: string;
  driverId: string;
  vehicleId: string;
}

interface AssignmentsResponse {
  success: boolean;
  count: number;
  data: Assignment[];
}

interface AssignmentResponse {
  success: boolean;
  message?: string;
  data: Assignment;
}

export const getAssignments = async (): Promise<Assignment[]> => {
  const response = await api.get<AssignmentsResponse>(
    "/assignments"
  );

  return response.data.data;
};

export const getAssignmentById = async (
  assignmentId: string
): Promise<Assignment> => {
  const response = await api.get<AssignmentResponse>(
    `/assignments/${assignmentId}`
  );

  return response.data.data;
};

export const createAssignment = async (
  assignmentData: CreateAssignmentData
): Promise<Assignment> => {
  const response = await api.post<AssignmentResponse>(
    "/assignments",
    assignmentData
  );

  return response.data.data;
};

export const updateAssignmentStatus = async (
  assignmentId: string,
  status: "COMPLETED" | "CANCELLED"
): Promise<Assignment> => {
  const response = await api.patch<AssignmentResponse>(
    `/assignments/${assignmentId}/status`,
    { status }
  );

  return response.data.data;
};
