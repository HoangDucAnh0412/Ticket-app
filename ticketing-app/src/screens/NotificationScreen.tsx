import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import axios from "axios";
import { Ionicons } from "@expo/vector-icons";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import { BASE_URL } from "../../utils/const";
import AsyncStorage from "@react-native-async-storage/async-storage";

// API endpoint cho thông báo
const NOTIFICATIONS_ENDPOINT = (userId: number) =>
  `${BASE_URL}/api/notifications/user/${userId}`;

// Kiểu dữ liệu cho thông báo
type Notification = {
  notificationId: number;
  userId: number;
  message: string;
  sentDate: string;
  status: string;
};

// Định dạng ngày và giờ
const formatDateTime = (dateString: string) => {
  const date = new Date(dateString);
  const day = date.getDate().toString().padStart(2, "0");
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const year = date.getFullYear();
  const hours = date.getHours().toString().padStart(2, "0");
  const minutes = date.getMinutes().toString().padStart(2, "0");
  return `${day}/${month}/${year} ${hours}:${minutes}`;
};

const NotificationScreen = () => {
  const navigation = useNavigation();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<number | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [processingNotificationId, setProcessingNotificationId] = useState<
    number | null
  >(null);

  // Hàm lấy thông tin profile để có userId
  const fetchUserProfile = async () => {
    try {
      const token = await AsyncStorage.getItem("jwt");
      console.log("Token tồn tại:", !!token);
      if (!token) {
        setIsAuthenticated(false);
        setLoading(false);
        return null;
      }

      console.log("Đang gọi API profile...");
      const response = await axios.get(`${BASE_URL}/api/users/profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      console.log("Profile response:", response.data);
      if (response.data && response.data.userId) {
        setUserId(response.data.userId);
        setIsAuthenticated(true);
        console.log("Đã set userId:", response.data.userId);
        return response.data.userId;
      } else {
        setError("Không thể lấy thông tin người dùng");
        setIsAuthenticated(false);
        setLoading(false);
        return null;
      }
    } catch (error: any) {
      console.error("Lỗi khi lấy profile:", error);
      if (error.response?.status === 401) {
        setIsAuthenticated(false);
        // Xóa token không hợp lệ
        await AsyncStorage.removeItem("jwt");
      } else {
        setError("Không thể kết nối đến server");
        setIsAuthenticated(false);
      }
      setLoading(false);
      return null;
    }
  };

  // Hàm lấy danh sách thông báo
  const fetchNotifications = async (userIdParam?: number) => {
    try {
      setError(null);
      const currentUserId = userIdParam || userId;
      if (!currentUserId) {
        setError("Không có thông tin người dùng");
        setLoading(false);
        return;
      }

      const token = await AsyncStorage.getItem("jwt");
      if (!token) {
        setIsAuthenticated(false);
        setLoading(false);
        return;
      }

      console.log("Đang tải thông báo cho user:", currentUserId);
      const response = await axios.get(NOTIFICATIONS_ENDPOINT(currentUserId), {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      console.log("Response từ API thông báo:", response.data);
      if (response.data.status === "success") {
        setNotifications(response.data.data || []);
        console.log("Đã load được", response.data.data?.length || 0, "thông báo");
      } else {
        setError("Không thể tải thông báo");
        console.log("API trả về lỗi:", response.data);
      }
    } catch (error: any) {
      console.error("Lỗi khi tải thông báo:", error);
      if (error.response?.status === 401) {
        setIsAuthenticated(false);
        // Xóa token không hợp lệ
        await AsyncStorage.removeItem("jwt");
      } else {
        setError("Không thể kết nối đến server");
      }
    } finally {
      setLoading(false);
    }
  };

  // Hàm xử lý làm mới
  const handleRefresh = async () => {
    if (!isAuthenticated) {
      return;
    }

    setRefreshing(true);
    try {
      if (userId) {
        await fetchNotifications(userId);
      } else {
        const userIdFromProfile = await fetchUserProfile();
        if (userIdFromProfile) {
          await fetchNotifications(userIdFromProfile);
        }
      }
    } catch (error) {
      console.error("Lỗi khi làm mới dữ liệu:", error);
    } finally {
      setRefreshing(false);
    }
  };

  // Hàm xử lý retry
  const handleRetry = async () => {
    setLoading(true);
    setError(null);
    try {
      const userIdFromProfile = await fetchUserProfile();
      if (userIdFromProfile) {
        await fetchNotifications(userIdFromProfile);
      }
    } catch (error) {
      console.error("Lỗi khi thử lại:", error);
    }
  };

  // Hàm navigate đến màn hình đăng nhập
  const navigateToLogin = () => {
    navigation.navigate("LoginScreen");
  };

  // Hàm đánh dấu thông báo đã đọc
  const markNotificationAsRead = async (notificationId: number) => {
    try {
      const token = await AsyncStorage.getItem("jwt");
      if (!token) {
        console.error("Không có token để đánh dấu thông báo");
        return;
      }

      const response = await axios.put(
        `${BASE_URL}/api/notifications/${notificationId}/read`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.data.status === "success") {
        // Cập nhật trạng thái thông báo trong state local
        setNotifications((prevNotifications) =>
          prevNotifications.map((notification) =>
            notification.notificationId === notificationId
              ? { ...notification, status: "read" }
              : notification
          )
        );
      }
    } catch (error: any) {
      console.error("Lỗi khi đánh dấu thông báo đã đọc:", error);
      // Không hiển thị lỗi cho người dùng vì đây là tính năng phụ
    }
  };

  // Hàm lấy chi tiết vé từ transaction ID
  const fetchTicketByTransactionId = async (transactionId: string) => {
    try {
      const token = await AsyncStorage.getItem("jwt");
      if (!token) {
        console.error("Không có token để lấy thông tin vé");
        return null;
      }

      // Lấy danh sách vé của user và tìm vé theo transaction ID
      const [soldResponse, usedResponse] = await Promise.all([
        axios.get(
          `${BASE_URL}/api/tickets?${new URLSearchParams({
            page: "0",
            size: "100",
            status: "sold",
          }).toString()}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        ),
        axios.get(
          `${BASE_URL}/api/tickets?${new URLSearchParams({
            page: "0",
            size: "100",
            status: "used",
          }).toString()}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        ),
      ]);

      let allTickets: any[] = [];
      if (soldResponse.data.status === "success") {
        allTickets = [...allTickets, ...soldResponse.data.data];
      }
      if (usedResponse.data.status === "success") {
        allTickets = [...allTickets, ...usedResponse.data.data];
      }

      // Tìm vé theo transaction ID
      const ticket = allTickets.find(
        (t: any) => t.transactionId === transactionId
      );
      return ticket || null;
    } catch (error) {
      console.error("Lỗi khi lấy thông tin vé:", error);
      return null;
    }
  };

  // Hàm xử lý khi click vào thông báo
  const handleNotificationPress = async (item: Notification) => {
    // Đánh dấu đã đọc nếu chưa đọc
    if (item.status === "sent") {
      markNotificationAsRead(item.notificationId);
    }

    // Phân tích message để lấy transaction ID và chuyển đến trang chi tiết vé
    const message = item.message;

    // Kiểm tra nếu là thông báo thanh toán thành công
    if (message.includes("Thanh toán thành công cho giao dịch")) {
      // Extract transaction ID từ message
      const transactionIdMatch = message.match(/giao dịch: ([a-f0-9-]+)/i);
      if (transactionIdMatch && transactionIdMatch[1]) {
        const transactionId = transactionIdMatch[1];

        // Set loading state cho notification này
        setProcessingNotificationId(item.notificationId);

        try {
          // Lấy thông tin vé từ API
          const ticket = await fetchTicketByTransactionId(transactionId);

          if (ticket) {
            // Navigate trực tiếp đến TicketDetailScreen
            (navigation as any).push("TicketDetailScreen", { ticket });
          } else {
            // Nếu không tìm thấy vé, chuyển đến MyTicketsScreen
            navigation.navigate("HomeScreen", {
              screen: "MyTicketsScreen",
            });
          }
        } catch (error) {
          console.error("Lỗi khi xử lý thông báo:", error);
          // Fallback to MyTicketsScreen
          navigation.navigate("HomeScreen", {
            screen: "MyTicketsScreen",
          });
        } finally {
          setProcessingNotificationId(null);
        }
      } else {
        // Nếu không extract được transaction ID, chuyển đến MyTicketsScreen
        navigation.navigate("HomeScreen", {
          screen: "MyTicketsScreen",
        });
      }
    } else {
      // Với các loại thông báo khác, có thể thêm logic xử lý khác ở đây
      console.log("Thông báo khác:", message);
    }
  };

  // Lấy dữ liệu khi component mount
  useEffect(() => {
    const initializeData = async () => {
      try {
        console.log("Bắt đầu khởi tạo dữ liệu...");
        const userIdFromProfile = await fetchUserProfile();
        console.log("UserID từ profile:", userIdFromProfile);
        if (userIdFromProfile) {
          console.log("Sẽ fetch notifications...");
          await fetchNotifications(userIdFromProfile);
        } else {
          console.log("Không có userID, set loading = false");
          setLoading(false);
        }
      } catch (error) {
        console.error("Lỗi khi khởi tạo dữ liệu:", error);
        setLoading(false);
      }
    };
    initializeData();
  }, []);

  // Render một item thông báo
  const renderNotificationItem = ({ item }: { item: Notification }) => (
    <TouchableOpacity
      style={[
        styles.notificationItem,
        item.status === "read"
          ? styles.readNotification
          : styles.unreadNotification,
      ]}
      onPress={() => handleNotificationPress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.notificationHeader}>
        <View
          style={[
            styles.iconContainer,
            item.status === "read"
              ? styles.readIconContainer
              : styles.unreadIconContainer,
          ]}
        >
          <Ionicons
            name={item.status === "read" ? "notifications" : "notifications"}
            size={24}
            color={item.status === "read" ? "#999" : "#02BF3E"}
          />
        </View>
        <View style={styles.notificationContent}>
          <Text
            style={[
              styles.notificationMessage,
              item.status === "read"
                ? styles.readMessage
                : styles.unreadMessage,
            ]}
          >
            {item.message}
          </Text>
          <Text style={styles.notificationDate}>
            {formatDateTime(item.sentDate)}
          </Text>
          {/* Hiển thị hint cho thông báo có thể click */}
          {item.message.includes("Thanh toán thành công") && (
            <Text style={styles.clickHint}>👆 Nhấn để xem chi tiết vé</Text>
          )}
        </View>
        <View style={[styles.statusBadge, getStatusStyle(item.status)]}>
          <Text
            style={[
              styles.statusText,
              { color: item.status === "read" ? "#999" : "#02BF3E" },
            ]}
          >
            {getStatusText(item.status)}
          </Text>
        </View>
        {item.status === "sent" && <View style={styles.unreadIndicator} />}
        {/* Loading indicator hoặc arrow icon */}
        {processingNotificationId === item.notificationId ? (
          <View style={styles.processingContainer}>
            <ActivityIndicator size="small" color="#02BF3E" />
          </View>
        ) : (
          item.message.includes("Thanh toán thành công") && (
            <View style={styles.arrowContainer}>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={item.status === "read" ? "#999" : "#02BF3E"}
              />
            </View>
          )
        )}
      </View>
    </TouchableOpacity>
  );

  // Lấy style cho trạng thái
  const getStatusStyle = (status: string) => {
    switch (status.toLowerCase()) {
      case "sent":
        return { backgroundColor: "#e8f5e8" };
      case "read":
        return { backgroundColor: "#f0f0f0" };
      default:
        return { backgroundColor: "#f0f0f0" };
    }
  };

  // Lấy text cho trạng thái
  const getStatusText = (status: string) => {
    switch (status.toLowerCase()) {
      case "sent":
        return "Đã gửi";
      case "read":
        return "Đã đọc";
      default:
        return status;
    }
  };

  // Render empty state cho user chưa đăng nhập
  const renderUnauthenticatedState = () => (
    <View style={styles.unauthenticatedContainer}>
      <Ionicons name="person-outline" size={80} color="#ccc" />
      <Text style={styles.unauthenticatedTitle}>Chưa đăng nhập</Text>
      <Text style={styles.unauthenticatedMessage}>
        Vui lòng đăng nhập để xem thông báo của bạn
      </Text>
      <TouchableOpacity style={styles.loginButton} onPress={navigateToLogin}>
        <Text style={styles.loginButtonText}>Đăng nhập ngay</Text>
      </TouchableOpacity>
    </View>
  );

  // Render empty state cho user đã đăng nhập nhưng không có thông báo
  const renderEmptyComponent = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="notifications-off-outline" size={64} color="#ccc" />
      <Text style={styles.emptyText}>Không có thông báo nào</Text>
      <Text style={styles.emptySubText}>
        Các thông báo mới sẽ hiển thị tại đây
      </Text>
    </View>
  );

  // Hiển thị loading chỉ khi đang kiểm tra authentication hoặc đang tải dữ liệu cho user đã đăng nhập
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#02BF3E" />
        <Text style={styles.loadingText}>Đang tải thông báo...</Text>
      </View>
    );
  }

  // Nếu chưa đăng nhập, hiển thị giao diện phù hợp
  if (isAuthenticated === false) {
    return (
      <View style={styles.container}>
        {renderUnauthenticatedState()}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Error message chỉ hiển thị cho user đã đăng nhập */}
      {error && isAuthenticated && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={handleRetry}>
            <Text style={styles.retryText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Danh sách thông báo */}
      <FlatList
        data={notifications}
        renderItem={renderNotificationItem}
        keyExtractor={(item) => item.notificationId.toString()}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={["#02BF3E"]}
          />
        }
        ListEmptyComponent={!error && isAuthenticated ? renderEmptyComponent : null}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: wp(4),
    paddingVertical: hp(2),
    paddingTop: hp(6),
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    backgroundColor: "#fff",
  },
  backButton: {
    padding: wp(2),
  },
  headerTitle: {
    fontSize: wp(5),
    fontWeight: "bold",
    color: "#000",
  },
  placeholder: {
    width: wp(10),
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: hp(2),
    fontSize: wp(4),
    color: "#666",
  },
  errorContainer: {
    backgroundColor: "#ffe6e6",
    padding: wp(4),
    margin: wp(4),
    borderRadius: 8,
    alignItems: "center",
  },
  errorText: {
    color: "#d32f2f",
    fontSize: wp(4),
    textAlign: "center",
    marginBottom: hp(1),
  },
  retryButton: {
    backgroundColor: "#02BF3E",
    paddingHorizontal: wp(4),
    paddingVertical: hp(1),
    borderRadius: 6,
  },
  retryText: {
    color: "#fff",
    fontWeight: "bold",
  },
  listContainer: {
    paddingHorizontal: wp(4),
    paddingTop: hp(1),
  },
  notificationItem: {
    backgroundColor: "#fff",
    marginVertical: hp(0.5),
    borderRadius: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  notificationHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: wp(4),
  },
  iconContainer: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    backgroundColor: "#f0f9f0",
    justifyContent: "center",
    alignItems: "center",
    marginRight: wp(3),
  },
  notificationContent: {
    flex: 1,
    marginRight: wp(2),
  },
  notificationMessage: {
    fontSize: wp(4),
    color: "#333",
    lineHeight: wp(5.5),
    marginBottom: hp(0.5),
  },
  notificationDate: {
    fontSize: wp(3.2),
    color: "#888",
  },
  statusBadge: {
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.5),
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  statusText: {
    fontSize: wp(3),
    fontWeight: "500",
    color: "#02BF3E",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: hp(10),
  },
  emptyText: {
    fontSize: wp(4.5),
    color: "#888",
    marginTop: hp(2),
    fontWeight: "600",
  },
  emptySubText: {
    fontSize: wp(3.5),
    color: "#aaa",
    marginTop: hp(1),
    textAlign: "center",
    paddingHorizontal: wp(8),
  },
  // Styles cho trạng thái đọc/chưa đọc
  readNotification: {
    backgroundColor: "#f8f9fa",
    opacity: 0.8,
  },
  unreadNotification: {
    backgroundColor: "#fff",
  },
  readIconContainer: {
    backgroundColor: "#f0f0f0",
  },
  unreadIconContainer: {
    backgroundColor: "#f0f9f0",
  },
  readMessage: {
    color: "#666",
    fontWeight: "normal",
  },
  unreadMessage: {
    color: "#333",
    fontWeight: "500",
  },
  unreadIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#02BF3E",
    marginLeft: wp(1),
  },
  clickHint: {
    fontSize: wp(3),
    color: "#02BF3E",
    fontStyle: "italic",
    marginTop: hp(0.5),
  },
  arrowContainer: {
    position: "absolute",
    right: wp(3),
    top: "50%",
    transform: [{ translateY: -8 }],
  },
  processingContainer: {
    position: "absolute",
    right: wp(3),
    top: "50%",
    transform: [{ translateY: -10 }],
  },
  // Styles cho trạng thái chưa đăng nhập
  unauthenticatedContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: wp(8),
  },
  unauthenticatedTitle: {
    fontSize: wp(6),
    fontWeight: "bold",
    color: "#333",
    marginTop: hp(3),
    marginBottom: hp(2),
  },
  unauthenticatedMessage: {
    fontSize: wp(4),
    color: "#666",
    textAlign: "center",
    lineHeight: wp(6),
    marginBottom: hp(4),
  },
  loginButton: {
    backgroundColor: "#02BF3E",
    paddingHorizontal: wp(8),
    paddingVertical: hp(1.8),
    borderRadius: 25,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  loginButtonText: {
    color: "#fff",
    fontSize: wp(4.5),
    fontWeight: "bold",
    textAlign: "center",
  },
});

export default NotificationScreen;
