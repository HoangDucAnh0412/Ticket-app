import React, { useEffect, useState, useMemo } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import axios from "axios";
import { BASE_URL } from "../../utils/const";
import Ionicons from "react-native-vector-icons/Ionicons";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import MapView, { Marker } from "react-native-maps";

// Gán API cho Sự kiện
const EVENT_DETAILS_ENDPOINT = (eventId: number) =>
  `${BASE_URL}/api/events/public/${eventId}`;

// Định dạng ngày
const formatDate = (dateString: string) => {
  const [year, month, day] = dateString.split("-");
  return `${day}.${month}.${year}`;
};

// Kiểu dữ liệu cho Danh mục
type Category = {
  categoryId: number;
  name: string;
  description: string;
  message: string | null;
};

// Kiểu dữ liệu cho Giai đoạn bán vé
type SellingPhase = {
  phaseId: number;
  eventId: number;
  startTime: string;
  endTime: string;
  ticketsAvailable: number;
  status: string;
  message: string | null;
  price: number;
};

// Kiểu dữ liệu cho Sự kiện
type Event = {
  eventId: number;
  name: string;
  description: string;
  date: string;
  time: string;
  location: string;
  imageUrl: string;
  bannerUrl: string;
  category: Category;
  sellingPhases: SellingPhase[];
  organizer?: {
    email: string;
    phoneNumber: string;
  };
};

const EventDetails = () => {
  const route = useRoute<any>();
  const navigation = useNavigation();
  const { eventId } = route.params;
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [showFullDescription, setShowFullDescription] = useState(false);
  const [expandedPhase, setExpandedPhase] = useState<number | null>(null);
  const [mapAreas, setMapAreas] = useState<any[]>([]);
  const [geoLocation, setGeoLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);

  // Hàm lấy chi tiết sự kiện với phương thức Get
  const fetchEventDetails = async () => {
    setLoading(true);
    try {
      const response = await axios.get(EVENT_DETAILS_ENDPOINT(eventId));
      setEvent(response.data);
    } catch (error: any) {
      console.error(
        "Không thể tải chi tiết sự kiện:",
        error.response || error.message
      );
    } finally {
      setLoading(false);
    }
  };

  // Hàm xử lý làm mới với phương thức Pull-to-refresh
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchEventDetails();
    } catch (error) {
      console.error("Lỗi khi làm mới dữ liệu:", error);
    } finally {
      setRefreshing(false);
    }
  };

  // Sử dụng useEffect để gọi fetchEventDetails (chỉ chạy 1 lần)
  useEffect(() => {
    fetchEventDetails();
  }, [eventId]);

  useEffect(() => {
    const fetchMapAreas = async () => {
      try {
        const resp = await axios.get(`${BASE_URL}/api/events/${eventId}/map`);
        setMapAreas(resp.data.areas || []);
      } catch (err) {
        setMapAreas([]);
      }
    };
    fetchMapAreas();
  }, [eventId]);

  // Lấy tọa độ từ địa chỉ bằng Nominatim (OpenStreetMap)
  useEffect(() => {
    if (!event?.location) return;
    setGeoLocation(null);
    setGeoError(null);
    fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
        event.location
      )}&format=json`,
      {
        headers: {
          "User-Agent": "event-ticketing-app/1.0 (your_email@example.com)",
          "Accept-Language": "vi",
        },
      }
    )
      .then((response) => response.json())
      .then((data) => {
        if (data && data.length > 0) {
          setGeoLocation({
            latitude: parseFloat(data[0].lat),
            longitude: parseFloat(data[0].lon),
          });
        } else {
          setGeoError("Không tìm thấy vị trí trên bản đồ.");
        }
      })
      .catch((error) => {
        setGeoError("Lỗi khi lấy vị trí bản đồ.");
      });
  }, [event?.location]);

  // Hàm xử lý khi click vào nút Mua vé (chuyển đến QueueScreen)
  const handleGetSeat = () => {
    if (!event) return;

    // Lấy giai đoạn hiện tại
    const currentPhase = event.sellingPhases.find(
      (phase) => phase.status === "active"
    );

    if (!currentPhase) {
      console.error("Không tìm thấy giai đoạn đang hoạt động");
      return;
    }

    // Chuyển đến QueueScreen với các thông tin sự kiện và phaseId
    navigation.navigate("QueueScreen", {
      eventId,
      eventName: event.name,
      eventDate: event.date,
      eventTime: event.time,
      phaseId: currentPhase.phaseId,
    });
  };

  // Hàm lấy màu trạng thái cho nút mua vé
  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "active":
        return { backgroundColor: "#19d98b", borderColor: "#19d98b" };
      case "upcoming":
        return { backgroundColor: "#ffe066", borderColor: "#ffc966" };
      case "ended":
        return { backgroundColor: "#ff7b8a", borderColor: "#ff7b8a" };
      default:
        return { backgroundColor: "#eee", borderColor: "#ccc" };
    }
  };

  // Hàm xử lý khi click vào nút mua vé từng giai đoạn
  const handleBuyTicket = (phase) => {
    if (!event) return;
    navigation.navigate("QueueScreen", {
      eventId,
      eventName: event.name,
      eventDate: event.date,
      eventTime: event.time,
      phaseId: phase.phaseId,
    });
  };

  // Hàm lấy style cho nút theo trạng thái
  const getButtonStyle = (status: string) => {
    switch (status) {
      case "active":
        return styles.activeButton;
      case "upcoming":
        return styles.upcomingButton;
      case "ended":
        return styles.endedButton;
      default:
        return styles.activeButton;
    }
  };

  // Hàm lấy text cho nút theo trạng thái
  const getButtonText = (status: string) => {
    switch (status) {
      case "active":
        return "Mua vé ngay!";
      case "upcoming":
        return "Sắp mở bán";
      case "ended":
        return "Đã kết thúc";
      default:
        return "Mua vé ngay!";
    }
  };

  // Gom nhóm các giai đoạn bán vé theo ngày/giờ
  const groupedPhases = useMemo(() => {
    if (!event) return [];
    // Nhóm theo startTime + endTime (cùng ngày/giờ là 1 nhóm)
    const groups: { key: string; phases: any[] }[] = [];
    const map = new Map();
    event.sellingPhases.forEach((phase) => {
      const key = `${phase.startTime}_${phase.endTime}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(phase);
    });
    for (const [key, phases] of map.entries()) {
      groups.push({ key, phases });
    }
    return groups;
  }, [event]);

  // Tìm giá vé thấp nhất
  const minPrice = useMemo(() => {
    if (!event?.sellingPhases?.length) return 0;
    return Math.min(...event.sellingPhases.map((phase) => phase.price));
  }, [event]);

  // Hiển thị loading
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#008000" />
      </View>
    );
  }

  // Hiển thị không có dữ liệu
  if (!event) {
    return (
      <View style={styles.noDataContainer}>
        <Text style={styles.noDataText}>Không tìm thấy sự kiện</Text>
      </View>
    );
  }

  // Lấy giai đoạn hiện tại
  const currentPhase =
    event.sellingPhases.find((phase) => phase.status === "active") ||
    event.sellingPhases.find((phase) => phase.status === "upcoming") ||
    event.sellingPhases[0];

  return (
    <View style={{ flex: 1, backgroundColor: "#fff" }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Hình ảnh sự kiện */}
        <View style={styles.contentContainer}>
          <Image source={{ uri: event.imageUrl }} style={styles.eventImage} />
        </View>
        {/* Thông tin sự kiện */}
        <View style={styles.contentContainer}>
          <Text style={styles.eventLocation}>{event.location}</Text>
          <Text style={styles.eventName}>{event.name}</Text>

          <View style={styles.dateTimeContainer}>
            <Ionicons name="calendar-outline" size={16} color="#555" />
            <Text style={styles.dateTimeText}>
              {event.time} _ {formatDate(event.date)}
            </Text>
          </View>

          {/* Về sự kiện này */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Về sự kiện này</Text>
            <Text
              style={styles.eventDescription}
              numberOfLines={showFullDescription ? undefined : 3}
            >
              {event.description}
            </Text>
            <TouchableOpacity
              style={styles.expandButton}
              onPress={() => setShowFullDescription((prev) => !prev)}
            >
              <Ionicons
                name={
                  showFullDescription
                    ? "chevron-up-outline"
                    : "chevron-down-outline"
                }
                size={22}
                color="#008000"
              />
            </TouchableOpacity>
          </View>

          {/* Địa điểm */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Địa điểm sự kiện</Text>
            <Text style={styles.mapLocation}>{event.location}</Text>
            {geoLocation && (
              <View
                style={{
                  height: 200,
                  marginTop: 10,
                  borderRadius: 10,
                  overflow: "hidden",
                }}
              >
                <MapView
                  style={{ flex: 1 }}
                  initialRegion={{
                    latitude: geoLocation.latitude,
                    longitude: geoLocation.longitude,
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01,
                  }}
                  pointerEvents="none"
                >
                  <Marker coordinate={geoLocation} title={event.location} />
                </MapView>
              </View>
            )}
          </View>

          {/* Thông tin người tổ chức */}
          {event.organizer && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Thông tin ban tổ chức</Text>
              <Text style={styles.organizerInfo}>
                Email: {event.organizer.email}
              </Text>
              <Text style={styles.organizerInfo}>
                Điện thoại: {event.organizer.phoneNumber}
              </Text>
            </View>
          )}

          {/* Đợt mở bán vé */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Đợt mở bán vé</Text>
            {groupedPhases.map((group, idx) => {
              const firstPhase = group.phases[0];
              const allSoldOut = group.phases.every(
                (p) => p.ticketsAvailable === 0
              );
              // Lấy giờ, ngày, ngày bắt đầu/kết thúc
              const start = new Date(firstPhase.startTime);
              const end = new Date(firstPhase.endTime);
              const timeStr = `${start
                .getHours()
                .toString()
                .padStart(2, "0")}:${start
                .getMinutes()
                .toString()
                .padStart(2, "0")} - ${end
                .getHours()
                .toString()
                .padStart(2, "0")}:${end
                .getMinutes()
                .toString()
                .padStart(2, "0")}`;
              const dateStr = `${formatDate(
                firstPhase.startTime.split("T")[0]
              )}`;
              const dateRangeStr = `${formatDate(
                firstPhase.startTime.split("T")[0]
              )} - ${formatDate(firstPhase.endTime.split("T")[0])}`;
              return (
                <View key={group.key} style={styles.ticketGroupContainer}>
                  {/* Cấp 1: Header */}
                  <TouchableOpacity
                    style={styles.ticketGroupHeader}
                    onPress={() =>
                      setExpandedPhase(expandedPhase === idx ? null : idx)
                    }
                    activeOpacity={0.8}
                  >
                    {/* Mũi tên accordion */}
                    <Ionicons
                      name={
                        expandedPhase === idx
                          ? "chevron-down-outline"
                          : "chevron-forward-outline"
                      }
                      size={18}
                      color="#fff"
                      style={{ marginRight: 8 }}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.ticketGroupTime}>
                        {timeStr}, {dateStr}
                      </Text>
                      <Text style={styles.ticketGroupDateRange}>
                        {dateRangeStr}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={[
                        styles.buyButton,
                        firstPhase.status === "ended" || allSoldOut
                          ? {
                              backgroundColor: "#ff7b8a",
                              borderColor: "#ff7b8a",
                            }
                          : getStatusColor(firstPhase.status),
                        { borderWidth: 1 },
                      ]}
                      disabled={firstPhase.status !== "active" || allSoldOut}
                      onPress={() => {
                        if (firstPhase.status === "active" && !allSoldOut)
                          handleBuyTicket(firstPhase);
                      }}
                    >
                      <Text
                        style={{
                          color:
                            firstPhase.status === "ended" || allSoldOut
                              ? "#fff"
                              : "#222",
                          fontWeight: "bold",
                          fontSize: wp(4),
                        }}
                      >
                        {firstPhase.status === "active"
                          ? allSoldOut
                            ? "Hết vé"
                            : "Mua vé ngay"
                          : firstPhase.status === "ended"
                          ? "Kết thúc"
                          : "Sắp mở bán"}
                      </Text>
                    </TouchableOpacity>
                  </TouchableOpacity>
                  {/* Cấp 2: Danh sách khu vực */}
                  {expandedPhase === idx && (
                    <View style={styles.ticketAreaList}>
                      {group.phases.map((phase) => {
                        return (
                          <View
                            key={phase.phaseId}
                            style={styles.ticketAreaRow}
                          >
                            <Text style={styles.ticketAreaName}>
                              {phase.areaName || "Khu vực"}
                            </Text>
                            <Text
                              style={[
                                styles.ticketAreaStatus,
                                { color: "#fff" },
                              ]}
                            >
                              {phase.ticketsAvailable === 0 ? (
                                <View
                                  style={{
                                    backgroundColor: "#ffdde1",
                                    borderRadius: 12,
                                    paddingHorizontal: 12,
                                    paddingVertical: 2,
                                  }}
                                >
                                  <Text
                                    style={{
                                      color: "#ff4d6d",
                                      fontWeight: "bold",
                                      fontSize: wp(4),
                                    }}
                                  >
                                    Hết vé
                                  </Text>
                                </View>
                              ) : (
                                `${
                                  phase.ticketsAvailable
                                } vé - ${phase.price.toLocaleString("vi-VN")}đ`
                              )}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Thanh điều hướng dưới cùng */}
      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.priceStart}>Giá chỉ từ</Text>
          <Text style={styles.priceValue}>
            {minPrice.toLocaleString("vi-VN")}đ
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.button, getButtonStyle(currentPhase?.status || "")]}
          onPress={
            currentPhase?.status === "active" ? handleGetSeat : undefined
          }
          disabled={currentPhase?.status !== "active"}
        >
          <Text style={styles.buttonText}>
            {getButtonText(currentPhase?.status || "")}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  noDataContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  noDataText: {
    fontSize: wp(4.5),
    color: "gray",
  },
  eventImage: {
    width: "100%",
    height: hp(30),
    resizeMode: "cover",
    borderRadius: wp(4),
  },
  contentContainer: {
    padding: wp(4),
  },
  eventLocation: {
    color: "#555",
    fontSize: wp(3.5),
  },
  eventName: {
    fontSize: wp(5.5),
    fontWeight: "bold",
    marginVertical: hp(1),
  },
  dateTimeContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: hp(2),
  },
  dateTimeText: {
    marginLeft: wp(1.5),
    fontSize: wp(3.5),
    color: "#555",
  },
  section: {
    marginBottom: hp(2.5),
    borderTopWidth: 1,
    borderColor: "#000000",
  },
  sectionTitle: {
    fontSize: wp(4.5),
    fontWeight: "bold",
    marginBottom: hp(1),
    marginTop: hp(1),
  },
  eventDescription: {
    fontSize: wp(3.8),
    color: "#555",
  },
  mapLocation: {
    fontSize: wp(3.5),
    color: "#555",
  },
  bottomBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: wp(4),
    borderTopWidth: 1,
    borderColor: "#eee",
    backgroundColor: "#fff",
  },
  priceStart: {
    fontSize: wp(3),
    color: "#888",
  },
  priceValue: {
    fontSize: wp(4.5),
    fontWeight: "bold",
  },
  button: {
    paddingVertical: hp(1.5),
    paddingHorizontal: wp(6),
    borderRadius: wp(2.5),
  },
  activeButton: {
    backgroundColor: "#008000",
  },
  upcomingButton: {
    backgroundColor: "#cccccc",
  },
  endedButton: {
    backgroundColor: "#ff4444",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: wp(4),
  },
  ticketGroupContainer: {
    backgroundColor: "#222",
    borderRadius: 8,
    marginBottom: 12,
    overflow: "hidden",
  },
  ticketGroupHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    backgroundColor: "#222",
  },
  ticketGroupTime: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: wp(3.5),
  },
  ticketGroupDateRange: {
    color: "#aaa",
    fontSize: wp(3),
    marginTop: hp(1),
  },
  buyButton: {
    backgroundColor: "#19d98b",
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 18,
    marginLeft: 8,
  },
  buyText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: wp(4),
  },
  soldOutButton: {
    backgroundColor: "#fff",
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 18,
    marginLeft: 8,
    borderWidth: 1,
    borderColor: "#aaa",
  },
  soldOutText: {
    color: "#ff7b8a",
    fontWeight: "bold",
    fontSize: wp(4),
  },
  ticketAreaList: {
    backgroundColor: "#292929",
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  ticketAreaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#333",
  },
  ticketAreaName: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: wp(4),
    flex: 1,
  },
  ticketAreaPrice: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: wp(4),
    marginHorizontal: 12,
  },
  ticketAreaStatus: {
    color: "#ff7b8a",
    fontWeight: "bold",
    fontSize: wp(3.8),
  },
  expandButton: {
    alignItems: "center",
    marginTop: hp(2),
    marginBottom: hp(2),
  },
  organizerInfo: {
    fontSize: wp(3.5),
    color: "#555",
    marginBottom: 2,
  },
});

export default EventDetails;
