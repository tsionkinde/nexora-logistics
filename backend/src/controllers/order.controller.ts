
import type { Request, Response } from "express";

import {
  createOrder,
  getOrders,
  getOrderById,
  updateOrderStatus,
} from "../services/order.service.js";


// Create order
export const createOrderController = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      pickupAddress,
      destinationAddress,
      recipientName,
      recipientPhone,
      notes,
    } = req.body;

    if (
      !pickupAddress ||
      !destinationAddress ||
      !recipientName ||
      !recipientPhone
    ) {
      return res.status(400).json({
        success: false,
        message: "All required order fields must be provided",
      });
    }

    const customerId = req.user!.id;

    const order = await createOrder(customerId, {
      pickupAddress,
      destinationAddress,
      recipientName,
      recipientPhone,
      notes,
    });

    return res.status(201).json({
      success: true,
      message: "Order created successfully",
      data: order,
    });
  } catch (error) {
    console.error("Create order error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create order",
    });
  }
};

// Get orders
export const getOrdersController = async (
  req: Request,
  res: Response
) => {
  try {
    const user = req.user!;

    const orders =
      user.role === "CUSTOMER"
        ? await getOrders(user.id)
        : await getOrders();

    return res.status(200).json({
      success: true,
      message: "Orders retrieved successfully",
      data: orders,
    });
  } catch (error) {
    console.error("Get orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve orders",
    });
  }
};

// Get one order by ID
export const getOrderByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const user = req.user!;

    const orderIdParam = req.params.id;
    const orderId = Array.isArray(orderIdParam)
      ? orderIdParam[0]
      : orderIdParam;

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required",
      });
    }

    const order =
      user.role === "CUSTOMER"
        ? await getOrderById(orderId, user.id)
        : await getOrderById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order retrieved successfully",
      data: order,
    });
  } catch (error) {
    console.error("Get order by ID error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve order",
    });
  }
};

export const updateOrderStatusController = async (
  req: Request,
  res: Response
) => {
  try {
    const orderIdParam = req.params.id;
    const orderId = Array.isArray(orderIdParam)
      ? orderIdParam[0]
      : orderIdParam;

    const { status } = req.body;

    const validStatuses = [
      "PENDING",
      "CONFIRMED",
      "PROCESSING",
      "READY_FOR_DISPATCH",
      "COMPLETED",
      "CANCELLED",
    ];

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required",
      });
    }

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    const updatedOrder = await updateOrderStatus(
      orderId,
      status as
        | "PENDING"
        | "CONFIRMED"
        | "PROCESSING"
        | "READY_FOR_DISPATCH"
        | "COMPLETED"
        | "CANCELLED"
    );

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      data: updatedOrder,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "ORDER_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Order not found",
        });
      }

      if (error.message === "INVALID_STATUS_TRANSITION") {
        return res.status(400).json({
          success: false,
          message: "This order status transition is not allowed",
        });
      }

      if (error.message === "SHIPMENTS_NOT_DELIVERED") {
        return res.status(400).json({
          success: false,
          message: "All shipments must be delivered before completing the order",
        });
      }
    }

    console.error("Update order status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update order status",
    });
  }
};
