import React, { useState, useEffect } from "react";
import { TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { FavouriteService } from "../services/FavouriteService";
import Toast from "react-native-toast-message";
import AsyncStorage from "@react-native-async-storage/async-storage";

interface FavouriteButtonProps {
  eventId: number;
  size?: number;
  style?: any;
  onStatusChange?: (isFavourite: boolean) => void;
}

const FavouriteButton: React.FC<FavouriteButtonProps> = ({
  eventId,
  size = 24,
  style,
  onStatusChange,
}) => {
  const [isFavourite, setIsFavourite] = useState(false);
  const [loading, setLoading] = useState(false);

  // Kiểm tra trạng thái yêu thích khi component mount
  useEffect(() => {
    checkFavouriteStatus();
  }, [eventId]);

  const checkFavouriteStatus = async () => {
    try {
      const token = await AsyncStorage.getItem("jwt");
      if (!token) {
        setIsFavourite(false);
        return;
      }
      const response = await FavouriteService.getFavouriteStatus(eventId);
      setIsFavourite(response.data);
    } catch (error) {
      // Không hiển thị lỗi cho việc check status, chỉ để false
      setIsFavourite(false);
    }
  };

  const handleToggleFavourite = async () => {
    if (loading) return;

    const token = await AsyncStorage.getItem("jwt");
    if (!token) {
      Toast.show({
        type: "error",
        text1: "Thông báo",
        text2: "Bạn cần đăng nhập để thêm sự kiện yêu thích",
        position: "top",
        visibilityTime: 2000,
      });
      return;
    }

    setLoading(true);
    try {
      if (isFavourite) {
        // Xóa khỏi yêu thích
        await FavouriteService.removeFavourite(eventId);
        setIsFavourite(false);
        onStatusChange?.(false);
        Toast.show({
          type: "success",
          text1: "Thành công",
          text2: "Đã xóa sự kiện khỏi danh sách yêu thích",
          position: "top",
          visibilityTime: 2000,
        });
      } else {
        // Thêm vào yêu thích
        await FavouriteService.addFavourite(eventId);
        setIsFavourite(true);
        onStatusChange?.(true);
        Toast.show({
          type: "success",
          text1: "Thành công",
          text2: "Đã thêm sự kiện vào danh sách yêu thích",
          position: "top",
          visibilityTime: 2000,
        });
      }
    } catch (error: any) {
      Toast.show({
        type: "error",
        text1: "Lỗi",
        text2: error.message,
        position: "top",
        visibilityTime: 2000,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableOpacity
      style={[styles.button, style]}
      onPress={handleToggleFavourite}
      disabled={loading}
    >
      <Ionicons
        name={isFavourite ? "heart" : "heart-outline"}
        size={size}
        color={isFavourite ? "#FF4757" : "#868686"}
      />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
});

export default FavouriteButton;
