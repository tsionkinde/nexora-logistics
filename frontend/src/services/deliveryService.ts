
import api from "./api";

export type DeliveryStatus =
  | "SCHEDULED"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "DELIVERED"
  | "FAILED"
  | "RESCHEDULED"
  | "CANCELLED";

export interface DeliveryOrder {
  id: string;
  orderNumber: string;
  customerId: string;
  pickupAddress: string;
  destinationAddress: string;
  recipientName: string;
  recipientPhone: string;
}

export interface DeliveryShipment {
  id: string;
  trackingNumber: string;
  status: string;
  order: DeliveryOrder;
}

export interface DeliveryAssignment {
  id: string;
  status: string;
  assignedAt: string;
  unassignedAt: string | null;
  driver: {
    id: string;
    licenseNumber: string;
    status: string;
    user: {
      fullName: string;
      phone: string | null;
    };
  };
  vehicle: {
    id: string;
    plateNumber: string;
    model: string;
  };
}

export interface Delivery {
  id: string;
  shipmentId: string;
  attemptNumber: number;
  status: DeliveryStatus;
  scheduledStart: string;
  scheduledEnd: string;
  actualStart: string | null;
  actualEnd: string | null;
  failureReason: string | null;
  createdAt: string;
  updatedAt: string;
  shipment: DeliveryShipment;
  assignments?: DeliveryAssignment[];
}

export interface CreateDeliveryData {
  shipmentId: string;
  scheduledStart: string;
  scheduledEnd: string;
}

export interface UpdateDeliveryStatusData {
  newStatus: DeliveryStatus;
  failureReason?: string;
}

interface DeliveriesResponse {
  success: boolean;
  message: string;
  count: number;
  data: Delivery[];
}

interface DeliveryResponse {
  success: boolean;
  message: string;
  data: Delivery;
}

export const getDeliveries = async (): Promise<Delivery[]> => {
  const response = await api.get<DeliveriesResponse>("/deliveries");
  return response.data.data;
};

export const getDeliveryById = async (
  deliveryId: string
): Promise<Delivery> => {
  const response = await api.get<DeliveryResponse>(
    `/deliveries/${deliveryId}`
  );
  return response.data.data;
};

export const createDelivery = async (
  deliveryData: CreateDeliveryData
): Promise<Delivery> => {
  const response = await api.post<DeliveryResponse>(
    "/deliveries",
    deliveryData
  );
  return response.data.data;
};

export const updateDeliveryStatus = async (
  deliveryId: string,
  statusData: UpdateDeliveryStatusData
): Promise<Delivery> => {
  const response = await api.patch<DeliveryResponse>(
    `/deliveries/${deliveryId}/status`,
    statusData
  );
  return response.data.data;
};
