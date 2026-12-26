
import api from "./api";

export interface ProofOfDelivery {
  id: string;
  deliveryId: string;
  recipientName: string;
  confirmation: boolean;
  photoUrl: string | null;
  signatureUrl: string | null;
  notes: string | null;
  deliveredAt: string;
  delivery?: {
    id: string;
    status: string;
    shipment: {
      id: string;
      trackingNumber: string;
      status: string;
    };
  };
}

export interface CreateProofOfDeliveryData {
  deliveryId: string;
  recipientName: string;
  confirmation: boolean;
  photoUrl?: string;
  signatureUrl?: string;
  notes?: string;
}

interface ProofResponse {
  success: boolean;
  message?: string;
  data: ProofOfDelivery;
}

export const createProofOfDelivery = async (
  data: CreateProofOfDeliveryData
): Promise<ProofOfDelivery> => {
  const response = await api.post<ProofResponse>(
    "/proof-of-delivery",
    data
  );

  return response.data.data;
};

export const getProofOfDelivery = async (
  deliveryId: string
): Promise<ProofOfDelivery> => {
  const response = await api.get<ProofResponse>(
    `/proof-of-delivery/${deliveryId}`
  );

  return response.data.data;
};
