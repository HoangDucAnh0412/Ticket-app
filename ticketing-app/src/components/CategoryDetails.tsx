import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  Image,
  TouchableOpacity,
  RefreshControl,
  ImageBackground,
  ScrollView,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import axios from "axios";
import { BASE_URL } from "../../utils/const";
import { Ionicons } from "@expo/vector-icons";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import LocationFilterModal from "./LocationFilterModal";
import DateFilterModal from "./DateFilterModal";
import FavouriteButton from "./FavouriteButton";

// Gán API cho Danh mục (Tất cả sự kiện) và Sự kiện theo IdDanhMuc, Filter
const ALL_EVENT_LIST_ENDPOINT = `${BASE_URL}/api/events/public`;
const EVENTS_CATEGORIES_LIST_ENDPOINT = (categoryId: number) =>
  `${BASE_URL}/api/events/public/category/${categoryId}`;
const FILTER_API_ENDPOINT = `${BASE_URL}/api/events/public/filter`;

// Định dạng ngày (yyyy-mm-dd => dd.mm.yyyy)
const formatDate = (dateString: string) => {
  const [year, month, day] = dateString.split("-");
  return `${day}.${month}.${year}`;
};

// Kiểu dữ liệu cho Sự kiện
// eventId: Mã sự kiện, name: Tên sự kiện, date: Ngày diễn ra, time: Giờ, location: Địa điểm, imageUrl: Đường dẫn hình ảnh
type Event = {
  eventId: number;
  name: string;
  date: string;
  time: string;
  location: string;
  imageUrl: string;
};

const CategoryDetails = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { categoryId, name: categoryName } = route.params;
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [showLocationModal, setShowLocationModal] = useState<boolean>(false);
  const [showDateModal, setShowDateModal] = useState<boolean>(false);
  const [isFiltered, setIsFiltered] = useState<boolean>(false);
  const [filters, setFilters] = useState<{
    location: string;
    dateFrom: string | null;
    dateTo: string | null;
  }>({ location: "", dateFrom: null, dateTo: null });

  // Hàm lấy danh sách sự kiện (có thể filter)
  const fetchEvents = async (appliedFilters?: any) => {
    setLoading(true);
    try {
      let response;
      // Kiểm tra xem có filter không, nếu có thì gọi API Filter
      if (
        appliedFilters &&
        (appliedFilters.location ||
          appliedFilters.dateFrom ||
          appliedFilters.dateTo)
      ) {
        const params: any = {};
        if (categoryId !== 0) params.categoryId = categoryId;
        const { location, dateFrom, dateTo } = appliedFilters;
        if (location) params.location = location;
        if (dateFrom) params.dateFrom = dateFrom;
        if (dateTo) params.dateTo = dateTo;
        response = await axios.get(FILTER_API_ENDPOINT, { params });
        // Nếu không có filter thì gọi API Sự kiện theo IdDanhMuc
      } else {
        if (categoryId === 0) {
          response = await axios.get(ALL_EVENT_LIST_ENDPOINT);
        } else {
          response = await axios.get(
            EVENTS_CATEGORIES_LIST_ENDPOINT(categoryId)
          );
        }
      }
      setEvents(response.data);
      setIsFiltered(
        !!appliedFilters &&
          (appliedFilters.location ||
            appliedFilters.dateFrom ||
            appliedFilters.dateTo)
      );
    } catch (error: any) {
      console.error(
        "Lỗi khi tải danh sách sự kiện:",
        error.response || error.message
      );
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  // Hàm làm mới dữ liệu (kéo để làm mới)
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      setFilters({ location: "", dateFrom: null, dateTo: null });
      await fetchEvents();
    } catch (error) {
      console.error("Lỗi khi làm mới dữ liệu:", error);
    } finally {
      setRefreshing(false);
    }
  };

  // Hàm áp dụng filter địa điểm
  const handleApplyLocation = (location: string) => {
    const newFilters = { ...filters, location };
    setFilters(newFilters);
    fetchEvents(newFilters);
    setShowLocationModal(false);
  };

  // Hàm áp dụng filter ngày
  const handleApplyDate = (dateFrom: string | null, dateTo: string | null) => {
    const newFilters = { ...filters, dateFrom, dateTo };
    setFilters(newFilters);
    fetchEvents(newFilters);
    setShowDateModal(false);
  };

  // Hàm xóa filter địa điểm
  const handleResetLocation = () => {
    const newFilters = { ...filters, location: "" };
    setFilters(newFilters);
    fetchEvents(newFilters);
  };

  // Hàm xóa filter ngày
  const handleResetDate = () => {
    const newFilters = { ...filters, dateFrom: null, dateTo: null };
    setFilters(newFilters);
    fetchEvents(newFilters);
  };

  // Hàm xóa tất cả filter (nút Đặt lại bộ lọc)
  const handleClearAllFilters = () => {
    const newFilters = { location: "", dateFrom: null, dateTo: null };
    setFilters(newFilters);
    fetchEvents(newFilters);
  };

  // Hàm formatDateRange cho hiển thị trên button
  const formatDateRange = () => {
    if (!filters.dateFrom && !filters.dateTo) return "Ngày";
    const from = filters.dateFrom ? formatDate(filters.dateFrom) : "";
    const to = filters.dateTo ? formatDate(filters.dateTo) : "";
    if (from && to) return `${from} - ${to}`;
    return from || to;
  };

  // Sử dụng useEffect để gọi fetchEvents (chỉ chạy 1 lần)
  useEffect(() => {
    fetchEvents();
  }, [categoryId]);

  // Hiển thị loading
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#008000" />
      </View>
    );
  }

  // Hiển thị thông báo nếu không có sự kiện
  if (events.length === 0) {
    return (
      <View style={styles.noDataContainer}>
        <Text style={styles.noDataText}>
          {isFiltered
            ? "Không có sự kiện nào phù hợp với bộ lọc"
            : "Không có sự kiện nào"}
        </Text>
        {isFiltered && (
          <TouchableOpacity
            style={styles.resetFilterButton}
            onPress={handleClearAllFilters}
          >
            <Text style={styles.resetFilterButtonText}>Đặt lại bộ lọc</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Danh sách sự kiện với Header */}
      <FlatList
        data={events}
        key={2}
        numColumns={2}
        keyExtractor={(item) => item.eventId.toString()}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.eventItem}
            onPress={() =>
              navigation.navigate("EventDetails", { eventId: item.eventId })
            }
          >
            <View style={styles.imageContainer}>
              <Image
                source={{ uri: item.imageUrl }}
                style={styles.eventImage}
              />
              <FavouriteButton
                eventId={item.eventId}
                size={20}
                style={styles.favouriteButton}
              />
            </View>
            <View style={styles.eventInfo}>
              <Text style={styles.eventName} numberOfLines={2}>
                {item.name}
              </Text>
              <View style={styles.eventDateLocation}>
                <Ionicons
                  name="calendar-outline"
                  size={14}
                  color="#868686"
                  style={styles.icon}
                />
                <Text style={styles.eventDateText}>
                  {formatDate(item.date)}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        )}
        columnWrapperStyle={{
          justifyContent: "space-between",
          paddingHorizontal: 16,
        }}
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListHeaderComponent={
          <View>
            {/* Ảnh nền tiêu đề danh mục */}
            <ImageBackground
              source={require("../../assets/BackgroundCategory.jpg")}
              style={styles.categoryTitleBackground}
            >
              {/* Lớp phủ đen */}
              <View style={styles.overlay} />
              {/* Tên danh mục */}
              <Text style={styles.categoryTitle}>{categoryName}</Text>
            </ImageBackground>

            {/* Bộ lọc */}
            <View style={styles.headerContainer}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterButtons}
              >
                {/* Bắt đầu các nút bộ lọc */}
                <View style={styles.filterButtonContainer}>
                  <TouchableOpacity
                    style={[
                      styles.filterButton,
                      filters.location && styles.activeFilterButton,
                    ]}
                    onPress={() => setShowLocationModal(true)}
                  >
                    <View style={styles.buttonContent}>
                      <Ionicons
                        name="location-outline"
                        size={16}
                        color={filters.location ? "#FFFFFF" : "#333"}
                        style={styles.icon}
                      />
                      <Text
                        style={[
                          styles.filterButtonText,
                          filters.location && styles.activeFilterText,
                        ]}
                      >
                        {filters.location || "Địa điểm"}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  {filters.location && (
                    <TouchableOpacity
                      style={styles.clearFilterButton}
                      onPress={handleResetLocation}
                    >
                      <Ionicons name="close" size={14} color="#FFFFFF" />
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.filterButtonContainer}>
                  <TouchableOpacity
                    style={[
                      styles.filterButton,
                      (filters.dateFrom || filters.dateTo) &&
                        styles.activeFilterButton,
                    ]}
                    onPress={() => setShowDateModal(true)}
                  >
                    <View style={styles.buttonContent}>
                      <Ionicons
                        name="calendar-outline"
                        size={16}
                        color={
                          filters.dateFrom || filters.dateTo
                            ? "#FFFFFF"
                            : "#333"
                        }
                        style={styles.icon}
                      />
                      <Text
                        style={[
                          styles.filterButtonText,
                          (filters.dateFrom || filters.dateTo) &&
                            styles.activeFilterText,
                        ]}
                      >
                        {formatDateRange()}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  {(filters.dateFrom || filters.dateTo) && (
                    <TouchableOpacity
                      style={styles.clearFilterButton}
                      onPress={handleResetDate}
                    >
                      <Ionicons name="close" size={14} color="#FFFFFF" />
                    </TouchableOpacity>
                  )}
                </View>
                {/* Kết thúc các nút bộ lọc */}
              </ScrollView>
              <Text style={styles.eventCountText}>
                {events.length} sự kiện
                <Text style={{ fontWeight: "400" }}> trong danh mục này</Text>
              </Text>
            </View>
          </View>
        }
      />

      {/* Modal lọc địa điểm */}
      <LocationFilterModal
        visible={showLocationModal}
        onApply={handleApplyLocation}
        onReset={handleResetLocation}
        onClose={() => setShowLocationModal(false)}
        initialLocation={filters.location}
      />

      {/* Modal lọc ngày */}
      <DateFilterModal
        visible={showDateModal}
        onApply={handleApplyDate}
        onReset={handleResetDate}
        onClose={() => setShowDateModal(false)}
        initialDateFrom={filters.dateFrom}
        initialDateTo={filters.dateTo}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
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
    fontSize: wp("4.5%"),
    color: "gray",
  },
  categoryTitleBackground: {
    width: "100%",
    height: 250,
    justifyContent: "center",
    alignItems: "flex-start",
    marginBottom: hp(2),
  },
  overlay: {
    ...StyleSheet.absoluteFillObject, // Phủ toàn bộ ImageBackground
    backgroundColor: "rgba(0, 0, 0, 0.5)", // Lớp phủ đen mờ
  },
  categoryTitle: {
    fontSize: 26,
    padding: 20,
    fontWeight: "bold",
    color: "#FFFFFF", // Đảm bảo chữ nổi bật
    textAlign: "center",
    zIndex: 1, // Đảm bảo chữ nằm trên overlay
  },
  eventCountText: {
    fontSize: wp("4%"),
    fontWeight: "bold",
    color: "#333",
    paddingHorizontal: wp("1%"), // Thêm padding hai bên
    marginTop: hp("2%"),
    marginBottom: hp("1%"),
  },
  headerContainer: {
    backgroundColor: "#FFFFFF", // Nền cho bộ lọc
    paddingHorizontal: wp(4),
    paddingVertical: hp(2),
  },
  filterButtons: {
    flexDirection: "row",
  },
  filterButtonContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: wp("2%"),
  },
  filterButton: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: wp("5%"),
    paddingVertical: hp("1%"),
    paddingHorizontal: wp("3%"),
    marginBottom: hp("1%"),
  },
  activeFilterButton: {
    backgroundColor: "#16A34A",
    borderColor: "#16A34A",
  },
  clearFilterButton: {
    backgroundColor: "#16A34A",
    borderRadius: wp("5%"),
    padding: wp(1),
    marginLeft: wp(1),
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  icon: {
    marginRight: wp(1),
  },
  filterButtonText: {
    fontSize: wp(3.5),
    color: "#333",
  },
  activeFilterText: {
    color: "#FFFFFF",
  },
  eventItem: {
    marginBottom: hp("2%"),
    width: wp("45%"),
  },
  imageContainer: {
    position: "relative",
  },
  eventImage: {
    width: "100%",
    height: hp("15%"),
    resizeMode: "cover",
    borderRadius: wp("5%"),
  },
  eventInfo: {
    padding: wp("2%"),
    borderBottomLeftRadius: wp("3%"),
    borderBottomRightRadius: wp("3%"),
  },
  eventName: {
    fontSize: wp("3.5%"),
    fontWeight: "bold",
    color: "#0F0E0D",
    marginBottom: hp("0.5%"),
  },
  eventDateLocation: {
    flexDirection: "row",
    alignItems: "center",
  },
  eventDateText: {
    fontSize: wp("3%"),
    color: "#868686",
  },
  resetFilterButton: {
    backgroundColor: "#008000",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: hp(2),
  },
  resetFilterButtonText: {
    fontSize: wp(4),
    fontWeight: "bold",
    color: "#FFFFFF",
    textAlign: "center",
  },
  favouriteButton: {
    position: "absolute",
    top: hp(1),
    right: wp(2),
    zIndex: 10,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    borderRadius: 20,
    padding: 4,
  },
});

export default CategoryDetails;
