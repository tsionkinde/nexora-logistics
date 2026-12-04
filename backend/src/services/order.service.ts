
import { prisma } from "../config/database.js";

interface CreateOrderData {
  pickupAddress: string;
  destinationAddress: string;
  recipientName: string;
  recipientPhone: string;
  notes?: string;
}

// Create a new order
export const createOrder = async (
  customerId: string,
  data: CreateOrderData
) => {
  const order = await prisma.order.create({
    data: {
      orderNumber: `ORD-${Date.now()}`,
      customerId,
      pickupAddress: data.pickupAddress.trim(),
      destinationAddress: data.destinationAddress.trim(),
      recipientName: data.recipientName.trim(),
      recipientPhone: data.recipientPhone.trim(),
      notes: data.notes?.trim() || null,
    },
  });

  return order;
};

// Get all orders or orders belonging to a specific customer
export const getOrders = async (customerId?: string) => {
  const orders = await prisma.order.findMany({
    where: customerId ? { customerId } : {},
    orderBy: {
      createdAt: "desc",
    },
    include: {
      shipments: true,
    },
  });

  return orders;
};

// Get one order by ID
export const getOrderById = async (
  orderId: string,
  customerId?: string
) => {
  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      ...(customerId ? { customerId } : {}),
    },
    include: {
      shipments: true,
    },
  });

  return order;
};

type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "READY_FOR_DISPATCH"
  | "COMPLETED"
  | "CANCELLED";

const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["READY_FOR_DISPATCH", "CANCELLED"],
  READY_FOR_DISPATCH: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

export const updateOrderStatus = async (
  orderId: string,
  newStatus: OrderStatus
) => {
  return await prisma.$transaction(async (tx) => {
    // Find the existing order and its shipments
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: {
        shipments: true,
      },
    });

    if (!order) {
      throw new Error("ORDER_NOT_FOUND");
    }

    const currentStatus = order.status as OrderStatus;

    // Validate the status transition
    if (!allowedTransitions[currentStatus].includes(newStatus)) {
      throw new Error("INVALID_STATUS_TRANSITION");
    }

    // An order can only be completed after all shipments are delivered
    if (newStatus === "COMPLETED") {
      if (
        order.shipments.length === 0 ||
        !order.shipments.every(
          (shipment) => shipment.status === "DELIVERED"
        )
      ) {
        throw new Error("SHIPMENTS_NOT_DELIVERED");
      }
    }

    // Update the order status
    const updatedOrder = await tx.order.update({
      where: { id: orderId },
      data: {
        status: newStatus,
      },
      include: {
        shipments: true,
      },
    });

    return updatedOrder;
  });
};
