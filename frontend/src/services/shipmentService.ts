
import api from "./api";

export type ShipmentStatus =
  | "CREATED"
  | "PICKED_UP"
  | "IN_TRANSIT"
  | "ARRIVED_AT_DESTINATION"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "DELIVERY_FAILED"
  | "RETURNED"
  | "CANCELLED";

export interface ShipmentOrder {
  id: string;
  orderNumber: string;
  customerId: string;
  status: string;
  pickupAddress: string;
  destinationAddress: string;
  recipientName: string;
  recipientPhone: string;
}

export interface TrackingEvent {
  id: string;
  status: ShipmentStatus;
  description: string;
  location: string | null;
  createdAt: string;
}

export interface Shipment {
  id: string;
  trackingNumber: string;
  orderId: string;
  status: ShipmentStatus;
  packageDescription: string | null;
  weightKg: number | string | null;
  createdAt: string;
  updatedAt: string;
  order: ShipmentOrder;
  trackingEvents: TrackingEvent[];
}

export interface CreateShipmentData {
  orderId: string;
  packageDescription?: string;
  weightKg?: number;
}

export interface UpdateShipmentStatusData {
  newStatus: ShipmentStatus;
  description?: string;
  location?: string;
}

interface ShipmentsResponse {
  success: boolean;
  message: string;
  count: number;
  data: Shipment[];
}

interface ShipmentResponse {
  success: boolean;
  message: string;
  data: Shipment;
}

export const getShipments = async (): Promise<Shipment[]> => {
  const response = await api.get<ShipmentsResponse>("/shipments");
  return response.data.data;
};

export const getShipmentById = async (
  shipmentId: string
): Promise<Shipment> => {
  const response = await api.get<ShipmentResponse>(
    `/shipments/${shipmentId}`
  );
  return response.data.data;
};

export const createShipment = async (
  shipmentData: CreateShipmentData
): Promise<Shipment> => {
  const response = await api.post<ShipmentResponse>(
    "/shipments",
    shipmentData
  );
  return response.data.data;
};

export const updateShipmentStatus = async (
  shipmentId: string,
  statusData: UpdateShipmentStatusData
): Promise<Shipment> => {
  const response = await api.patch<ShipmentResponse>(
    `/shipments/${shipmentId}/status`,
    statusData
  );
  return response.data.data;
};
