import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { BASE_URL } from "../../utils/const";
import {
  useNavigation,
  useRoute,
  useFocusEffect,
} from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";

interface Ticket {
  ticketCode: string; // Mã vé
  status: string; // Trạng thái
  purchaseDate: string; // Ngày mua
  price: number; // Giá tiền
  transactionId: string; // Mã giao dịch
  eventName: string; // Tên sự kiện
  areaName: string; // Tên khu vực
  phaseStartTime: string; // Thời gian bắt đầu
  phaseEndTime: string; // Thời gian kết thúc
  eventDate: string; // Ngày sự kiện
  eventTime: string; // Giờ sự kiện
  eventLocation: string; // Địa điểm
  paymentMethod: string; // Phương thức thanh toán
}

type RootStackParamList = {
  TicketDetailScreen: {
    ticket: Ticket;
  };
};

type NavigationProp = StackNavigationProp<
  RootStackParamList,
  "TicketDetailScreen"
>;

type TabType = "all" | "used" | "unused";

type ProfileData = {
  username: string;
  email: string;
  fullName: string;
  phone: string;
  address: string;
};

const MyTicketsScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<any>();
  const { transactionId } = route.params || {};
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [size] = useState(10);
  const [hasMore, setHasMore] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>("all");
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // Kiểm tra trạng thái đăng nhập
  const checkLoginStatus = async () => {
    const token = await AsyncStorage.getItem("jwt");
    const isUserLoggedIn = !!token;
    setIsLoggedIn(isUserLoggedIn);

    if (!isUserLoggedIn) {
      setTickets([]);
      setError("Bạn cần đăng nhập để xem thông tin vé");
      setLoading(false);
      return false;
    }
    return true;
  };

  // Fetch dữ liệu khi screen được focus
  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        const isLoggedIn = await checkLoginStatus();
        if (isLoggedIn) {
          setPage(0);
          setTickets([]);
          setError(null);
          setLoading(true);
          await fetchTickets();
          await fetchProfile((await AsyncStorage.getItem("jwt")) || "");
        }
      };
      loadData();
    }, [activeTab]) // Thêm activeTab vào dependency để refresh khi tab thay đổi
  );

  useEffect(() => {
    if (transactionId && tickets.length > 0) {
      const found = tickets.find((t) => t.transactionId === transactionId);
      if (found) {
        openDetail(found);
      }
    }
  }, [transactionId, tickets]);

  const fetchTickets = async (tabToFetch?: TabType) => {
    const currentTab = tabToFetch || activeTab;
    console.log(`fetchTickets called for tab: ${currentTab}`);
    try {
      const token = await AsyncStorage.getItem("jwt");
      if (!token) {
        setError("Bạn cần đăng nhập để xem thông tin vé");
        setLoading(false);
        return;
      }

      let allTickets: Ticket[] = [];

      if (currentTab === "all") {
        // Lấy cả vé đã bán và đã sử dụng
        const [soldResponse, usedResponse] = await Promise.all([
          axios.get(
            `${BASE_URL}/api/tickets?${new URLSearchParams({
              page: page.toString(),
              size: size.toString(),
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
              page: page.toString(),
              size: size.toString(),
              status: "used",
            }).toString()}`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          ),
        ]);

        if (
          soldResponse.data.status === "success" &&
          usedResponse.data.status === "success"
        ) {
          const soldTickets = soldResponse.data.data.filter(
            (ticket) => ticket.status === "sold"
          );
          const usedTickets = usedResponse.data.data.filter(
            (ticket) => ticket.status === "used"
          );
          allTickets = [...soldTickets, ...usedTickets];
        }
      } else {
        // Lấy vé theo trạng thái cụ thể
        const response = await axios.get(
          `${BASE_URL}/api/tickets?${new URLSearchParams({
            page: page.toString(),
            size: size.toString(),
            status: currentTab === "used" ? "used" : "sold",
          }).toString()}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (response.data.status === "success") {
          allTickets = response.data.data.filter((ticket) =>
            currentTab === "used"
              ? ticket.status === "used"
              : ticket.status === "sold"
          );
        }
      }

      if (page === 0) {
        setTickets(allTickets);
      } else {
        setTickets((prevTickets) => [...prevTickets, ...allTickets]);
      }
      setHasMore(allTickets.length === size);
    } catch (err: any) {
      console.error("Chi tiết lỗi:", {
        message: err.message,
        response: err.response?.data,
        status: err.response?.status,
      });

      if (err.response) {
        setError(
          `Lỗi ${err.response.status}: ${
            err.response.data?.message || "Lỗi không xác định"
          }`
        );
      } else if (err.request) {
        setError(
          "Không có phản hồi từ máy chủ. Vui lòng kiểm tra kết nối của bạn."
        );
      } else {
        setError(`Lỗi: ${err.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  // Removed individual useEffect, will use useFocusEffect only

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("vi-VN");
  };

  const openDetail = (ticket: Ticket) => {
    // Sử dụng push thay vì navigate để đảm bảo tạo một navigation entry mới
    (navigation as any).push("TicketDetailScreen", { ticket });
  };

  const handleTabPress = async (tab: TabType) => {
    if (tab === activeTab) return; // Prevent re-fetching if clicking the same tab

    console.log(`Switching from ${activeTab} to ${tab}`);
    setActiveTab(tab);
    setPage(0);
    setTickets([]);
    setHasMore(true);
    setError(null);
    setLoading(true);

    // Force fetch ngay với tab mới
    await fetchTickets(tab);
  };

  const renderTicket = ({ item }: { item: Ticket }) => {
    return (
      <TouchableOpacity onPress={() => openDetail(item)} activeOpacity={0.85}>
        <View style={styles.ticketShape}>
          <View style={styles.notchAbsoluteLeft} />
          <View style={styles.notchAbsoluteRight} />

          <View style={styles.ticketHeaderRow}>
            <View>
              <Text style={styles.eventName}>{item.eventName}</Text>
              <View style={styles.areaStatusRow}>
                <Text style={styles.areaName}>{item.areaName}</Text>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor:
                        item.status === "used" ? "#ff7b8a" : "#19d98b",
                    },
                  ]}
                >
                  <Text style={styles.statusText}>
                    {item.status === "used" ? "Đã sử dụng" : "Chưa sử dụng"}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.dashedLineRow}>
            <View style={styles.dashedLine} />
          </View>

          <View style={styles.ticketBottomRow}>
            <View style={styles.ticketLeftCol}>
              <Text style={styles.label}>Mã đặt vé:</Text>
              <Text style={styles.value}>{item.transactionId}</Text>
              <Text style={styles.label}>Thời gian:</Text>
              <Text style={styles.value}>
                {item.eventTime} - {formatDate(item.eventDate)}
              </Text>
            </View>
            <View style={styles.ticketRightCol}>
              <Image source={{ uri: item.ticketCode }} style={styles.qrCode} />
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderFooter = () => {
    if (!loading) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color="#0000ff" />
      </View>
    );
  };

  const renderTabBar = () => (
    <View style={styles.tabBar}>
      <TouchableOpacity
        style={[styles.tab, activeTab === "all" && styles.activeTab]}
        onPress={() => handleTabPress("all")}
      >
        <Text
          style={[styles.tabText, activeTab === "all" && styles.activeTabText]}
        >
          Tất cả vé
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.tab, activeTab === "used" && styles.activeTab]}
        onPress={() => handleTabPress("used")}
      >
        <Text
          style={[styles.tabText, activeTab === "used" && styles.activeTabText]}
        >
          Vé đã sử dụng
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.tab, activeTab === "unused" && styles.activeTab]}
        onPress={() => handleTabPress("unused")}
      >
        <Text
          style={[
            styles.tabText,
            activeTab === "unused" && styles.activeTabText,
          ]}
        >
          Vé chưa sử dụng
        </Text>
      </TouchableOpacity>
    </View>
  );

  // Add profile fetching
  const fetchProfile = async (token: string) => {
    try {
      const response = await axios.get<ProfileData>(
        `${BASE_URL}/api/users/profile`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      setProfile(response.data);
    } catch (error) {
      console.error("Error fetching profile:", error);
    }
  };

  if (!isLoggedIn) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>
          Bạn cần đăng nhập để xem thông tin vé
        </Text>
      </View>
    );
  }

  if (loading && page === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  console.log("Current tickets state:", tickets);

  // Force refresh function
  const forceRefresh = async () => {
    setLoading(true);
    setTickets([]);
    setError(null);
    setPage(0);
    await fetchTickets();
  };

  return (
    <View style={styles.container}>
      {renderTabBar()}
      {tickets.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.noTicketsText}>Bạn chưa có vé nào</Text>
        </View>
      ) : (
        <FlatList
          data={tickets}
          renderItem={renderTicket}
          keyExtractor={(item) => item.ticketCode}
          contentContainerStyle={styles.listContainer}
          onEndReached={() => hasMore && setPage((p) => p + 1)}
          onEndReachedThreshold={0.5}
          ListFooterComponent={renderFooter}
        />
      )}
    </View>
  );
};
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    fontSize: wp(6),
    fontWeight: "bold",
    padding: wp(4),
    marginTop: hp(2.5),
    marginBottom: hp(1.2),
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  listContainer: {
    padding: wp(4),
    flexGrow: 1,
    paddingBottom: hp(12.5),
  },
  ticketShape: {
    backgroundColor: "#fff",
    borderRadius: wp(7),
    marginBottom: hp(2.5),
    paddingHorizontal: wp(4.5),
    paddingTop: hp(2),
    paddingBottom: hp(2.2),
    shadowColor: "#000",
    shadowOffset: { width: 0, height: hp(1) },
    shadowOpacity: 0.18,
    shadowRadius: wp(4),
    elevation: 10,
    minHeight: hp(17.5),
    position: "relative",
    overflow: "visible",
    justifyContent: "center",
  },
  notchAbsoluteLeft: {
    position: "absolute",
    left: 0,
    top: "50%",
    width: wp(4.5),
    height: hp(3.5),
    backgroundColor: "#eaeaea",
    borderTopRightRadius: wp(3.5),
    borderBottomRightRadius: wp(3.5),
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
    transform: [{ translateY: -hp(1.75) }],
    zIndex: 10,
  },
  notchAbsoluteRight: {
    position: "absolute",
    right: 0,
    top: "50%",
    width: wp(4.5),
    height: hp(3.5),
    backgroundColor: "#eaeaea",
    borderTopLeftRadius: wp(3.5),
    borderBottomLeftRadius: wp(3.5),
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
    transform: [{ translateY: -hp(1.75) }],
    zIndex: 10,
  },
  ticketHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: hp(0.75),
  },
  eventName: {
    fontSize: wp(4.2),
    fontWeight: "bold",
    color: "#222",
    marginBottom: hp(0.25),
  },
  areaName: {
    fontSize: wp(3.8),
    color: "#666",
    marginBottom: hp(0.25),
  },
  areaStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: hp(0.25),
  },
  statusBadge: {
    paddingHorizontal: wp(2),
    paddingVertical: hp(0.25),
    borderRadius: wp(3),
    marginLeft: wp(2),
  },
  statusText: {
    color: "#fff",
    fontSize: wp(3),
    fontWeight: "500",
  },
  dashedLineRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: hp(2.2),
    marginVertical: hp(0.25),
    position: "relative",
  },
  dashedLine: {
    flex: 1,
    height: hp(3.5),
    borderBottomWidth: 1,
    borderStyle: "dashed",
    borderColor: "#bbb",
    alignSelf: "center",
    zIndex: 1,
  },
  ticketBottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: hp(1.2),
    backgroundColor: "#fff",
  },
  ticketLeftCol: {
    flex: 1.2,
    justifyContent: "center",
    paddingRight: wp(2),
  },
  ticketRightCol: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: wp(3.2),
    color: "#888",
    marginTop: hp(0.25),
  },
  value: {
    fontSize: wp(3.8),
    color: "#222",
    fontWeight: "bold",
    marginBottom: hp(0.5),
  },
  qrCode: {
    width: wp(22.5),
    height: wp(22.5),
    marginLeft: wp(2),
    borderRadius: wp(2),
    backgroundColor: "#eee",
  },
  footerLoader: {
    paddingVertical: hp(2.5),
    alignItems: "center",
  },
  errorText: {
    color: "red",
    fontSize: wp(4),
  },
  noTicketsText: {
    fontSize: wp(4),
    color: "#666",
    textAlign: "center",
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#fff",
    paddingHorizontal: wp(4),
    paddingVertical: hp(1),
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
    marginTop: hp(0.4),
  },
  tab: {
    flex: 1,
    paddingVertical: hp(1),
    alignItems: "center",
    marginHorizontal: wp(1),
    borderRadius: wp(2),
  },
  activeTab: {
    backgroundColor: "#008000",
  },
  tabText: {
    fontSize: wp(3.5),
    color: "#666",
    fontWeight: "500",
  },
  activeTabText: {
    color: "#fff",
  },
  messageContainer: {
    marginBottom: hp(2.5),
    backgroundColor: "#fff",
  },
  messageText: {
    fontSize: wp(3),
    color: "#666",
    textAlign: "center",
  },
});

export default MyTicketsScreen;
