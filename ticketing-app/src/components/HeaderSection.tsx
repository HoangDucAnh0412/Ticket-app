import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import axios from "axios";
import { BASE_URL } from "../../utils/const";
import AsyncStorage from "@react-native-async-storage/async-storage";

const HeaderSection = () => {
  const navigation = useNavigation();
  const [unreadCount, setUnreadCount] = useState<number>(0);

  // Hàm lấy số lượng thông báo chưa đọc
  const fetchUnreadNotifications = async () => {
    try {
      const token = await AsyncStorage.getItem("jwt");
      if (!token) {
        setUnreadCount(0);
        return;
      }

      // Lấy profile để có userId
      const profileResponse = await axios.get(`${BASE_URL}/api/users/profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (profileResponse.data && profileResponse.data.userId) {
        const userId = profileResponse.data.userId;

        // Lấy danh sách thông báo
        const notificationsResponse = await axios.get(
          `${BASE_URL}/api/notifications/user/${userId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        if (notificationsResponse.data.status === "success") {
          const notifications = notificationsResponse.data.data || [];
          const unreadNotifications = notifications.filter(
            (notification: any) => notification.status === "sent"
          );
          setUnreadCount(unreadNotifications.length);
        }
      }
    } catch (error: any) {
      console.error("Lỗi khi lấy thông báo chưa đọc:", error);
      setUnreadCount(0);
    }
  };

  // Lấy dữ liệu khi component mount
  useEffect(() => {
    fetchUnreadNotifications();
  }, []);

  // Làm mới dữ liệu khi màn hình được focus (quay lại từ NotificationScreen)
  useFocusEffect(
    React.useCallback(() => {
      fetchUnreadNotifications();
    }, [])
  );

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>
        <Text style={styles.blackText}>Tick</Text>
        <Text style={styles.greenText}>vi</Text>
        <Text style={styles.blackText}>vo</Text>
      </Text>

      <View style={styles.rightContainer}>
        <TouchableOpacity
          style={styles.mapButton}
          onPress={() => navigation.navigate("EventMap")}
        >
          <Ionicons name="map-outline" size={hp(3)} color="#000" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.bellContainer}
          onPress={() => navigation.navigate("NotificationScreen")}
        >
          <Ionicons name="notifications-outline" size={hp(3)} color="#000" />
          {unreadCount > 0 && (
            <View style={styles.notificationBadge}>
              <Text style={styles.badgeText}>
                {unreadCount > 99 ? "99+" : unreadCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: hp("4%"),
    marginHorizontal: wp("5%"),
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  logo: {
    fontSize: hp("3%"),
    fontWeight: "bold",
  },
  blackText: {
    color: "#000000",
  },
  greenText: {
    color: "#02BF3E",
  },
  rightContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: wp("4%"),
  },
  mapButton: {
    padding: wp("2%"),
  },
  bellContainer: {
    position: "relative",
  },
  redDot: {
    position: "absolute",
    top: -2,
    right: -2,
    width: wp("2.5%"),
    height: wp("2.5%"),
    borderRadius: wp("1.25%"),
    backgroundColor: "red",
  },
  notificationBadge: {
    position: "absolute",
    top: -8,
    right: -8,
    backgroundColor: "#ff4444",
    borderRadius: wp("2.5%"),
    minWidth: wp("5%"),
    height: wp("5%"),
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  badgeText: {
    color: "#fff",
    fontSize: wp("2.8%"),
    fontWeight: "bold",
    textAlign: "center",
  },
});

export default HeaderSection;
