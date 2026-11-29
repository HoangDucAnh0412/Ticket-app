import axios from "axios";
import { BASE_URL } from "../../utils/const";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const TicketService = {
  selectTickets: async (
    eventId: number,
    areaId: number,
    phaseId: number,
    quantity: number
  ) => {
    try {
      const token = await AsyncStorage.getItem("jwt");
      if (!token) {
        throw new Error("Vui lòng đăng nhập để chọn vé");
      }

      const response = await axios.post(
        `${BASE_URL}/api/tickets/select`,
        {
          eventId,
          areaId,
          phaseId,
          quantity,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || "Có lỗi xảy ra khi chọn vé");
    }
  },

  purchaseTickets: async (transactionId: string) => {
    try {
      const token = await AsyncStorage.getItem("jwt");
      if (!token) {
        throw new Error("Vui lòng đăng nhập để mua vé");
      }

      const response = await axios.post(
        `${BASE_URL}/api/tickets/purchase`,
        {
          transactionId,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || "Có lỗi xảy ra khi mua vé");
    }
  },
}; 