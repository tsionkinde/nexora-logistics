
import api from "./api";

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "READY_FOR_DISPATCH"
  | "COMPLETED"
  | "CANCELLED";

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  status: OrderStatus;
  pickupAddress: string;
  destinationAddress: string;
  recipientName: string;
  recipientPhone: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  shipments: {
    id: string;
    trackingNumber: string;
    status: string;
  }[];
}

interface OrdersResponse {
  success: boolean;
  message: string;
  data: Order[];
}

interface OrderResponse {
  success: boolean;
  message: string;
  data: Order;
}

// Retrieve all orders available to the logged-in user.
export const getOrders = async (): Promise<Order[]> => {
  const response = await api.get<OrdersResponse>("/orders");

  return response.data.data;
};

// Update an order's status.
export const updateOrderStatus = async (
  orderId: string,
  status: OrderStatus
): Promise<Order> => {
  const response = await api.patch<OrderResponse>(
    `/orders/${orderId}/status`,
    { status }
  );

  return response.data.data;
};

export interface CreateOrderData {
  pickupAddress: string;
  destinationAddress: string;
  recipientName: string;
  recipientPhone: string;
  notes?: string;
}

export const createOrder = async (
  orderData: CreateOrderData
): Promise<Order> => {
  const response = await api.post<{
    success: boolean;
    message: string;
    data: Order;
  }>("/orders", orderData);

  return response.data.data;
};

