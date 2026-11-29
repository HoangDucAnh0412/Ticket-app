import axios from "axios";
import { BASE_URL } from "../../utils/const";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface FavouriteEventDto {
    eventId: number;
    name: string;
    description: string;
    date: string;
    time: string;
    location: string;
    status: string;
    imageUrl: string;
    bannerUrl: string;
}

export interface ApiResponse<T> {
    status: string;
    message: string;
    data: T;
}

export const FavouriteService = {
    // Thêm sự kiện vào danh sách yêu thích
    addFavourite: async (eventId: number): Promise<ApiResponse<string>> => {
        try {
            const token = await AsyncStorage.getItem("jwt");
            if (!token) {
                throw new Error("Vui lòng đăng nhập để thêm vào yêu thích");
            }

            const response = await axios.post(
                `${BASE_URL}/api/events/${eventId}/favourite`,
                {},
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                }
            );

            return response.data;
        } catch (error: any) {
            throw new Error(
                error.response?.data?.message || "Có lỗi xảy ra khi thêm vào yêu thích"
            );
        }
    },

    // Xóa sự kiện khỏi danh sách yêu thích
    removeFavourite: async (eventId: number): Promise<ApiResponse<string>> => {
        try {
            const token = await AsyncStorage.getItem("jwt");
            if (!token) {
                throw new Error("Vui lòng đăng nhập để xóa khỏi yêu thích");
            }

            const response = await axios.delete(
                `${BASE_URL}/api/events/${eventId}/favourite`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                }
            );

            return response.data;
        } catch (error: any) {
            throw new Error(
                error.response?.data?.message || "Có lỗi xảy ra khi xóa khỏi yêu thích"
            );
        }
    },

    // Lấy danh sách sự kiện yêu thích
    getFavourites: async (
        page: number = 0,
        size: number = 10
    ): Promise<ApiResponse<FavouriteEventDto[]>> => {
        try {
            const token = await AsyncStorage.getItem("jwt");
            if (!token) {
                throw new Error("Vui lòng đăng nhập để xem danh sách yêu thích");
            }

            const response = await axios.get(
                `${BASE_URL}/api/events/favourites?page=${page}&size=${size}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                }
            );

            return response.data;
        } catch (error: any) {
            throw new Error(
                error.response?.data?.message ||
                "Có lỗi xảy ra khi lấy danh sách yêu thích"
            );
        }
    },

    // Kiểm tra trạng thái yêu thích của sự kiện
    getFavouriteStatus: async (eventId: number): Promise<ApiResponse<boolean>> => {
        try {
            const token = await AsyncStorage.getItem("jwt");
            if (!token) {
                return {
                    status: "success",
                    message: "Not logged in",
                    data: false,
                };
            }

            const response = await axios.get(
                `${BASE_URL}/api/events/${eventId}/favourite/status`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                }
            );

            return response.data;
        } catch (error: any) {
            // Nếu có lỗi, coi như chưa yêu thích
            return {
                status: "success",
                message: "Status checked",
                data: false,
            };
        }
    },
}; 