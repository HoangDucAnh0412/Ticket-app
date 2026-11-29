import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  FlatList,
  ActivityIndicator,
  TextInput,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import axios from "axios";
import { BASE_URL } from "../../utils/const";

// Kiểu dữ liệu cho Modal lọc địa điểm
type LocationFilterModalProps = {
  visible: boolean;
  onApply: (location: string) => void;
  onReset: () => void;
  onClose: () => void;
  initialLocation: string;
};

// Gán API cho Sự kiện
const EVENTS_API = `${BASE_URL}/api/events/public`;

const LocationFilterModal: React.FC<LocationFilterModalProps> = ({
  visible,
  onApply,
  onReset,
  onClose,
  initialLocation,
}) => {
  const [locations, setLocations] = useState<string[]>([]);
  const [filteredLocations, setFilteredLocations] = useState<string[]>([]);
  const [selectedLocation, setSelectedLocation] =
    useState<string>(initialLocation);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Hàm fetchLocations với phương thức Get
  useEffect(() => {
    const fetchLocations = async () => {
      setLoading(true);
      try {
        const response = await axios.get(EVENTS_API);
        const events: { location: string }[] = response.data;

        // Tạo một Map để lưu trữ địa chỉ đã được xử lý
        const locationMap = new Map<string, string>();

        events.forEach((event) => {
          const parts = event.location.split(",");
          const lastTwoParts = parts
            .slice(-2)
            .join(",")
            .replace(/\s+/g, " ")
            .trim();
          // Chuẩn hóa key để loại trùng chính xác (không phân biệt hoa/thường, loại khoảng trắng thừa)
          const normalizedKey = lastTwoParts.toLowerCase();
          locationMap.set(normalizedKey, lastTwoParts);
        });

        // Chuyển Map thành mảng các địa chỉ đã xử lý
        const uniqueLocations = Array.from(locationMap.values());

        setLocations(uniqueLocations);
        setFilteredLocations(uniqueLocations);
      } catch (error) {
        console.error("Không thể tải danh sách địa điểm:", error);
        setLocations([]);
        setFilteredLocations([]);
      } finally {
        setLoading(false);
      }
    };

    if (visible) {
      fetchLocations();
    }
  }, [visible]);

  // Hàm xử lý tìm kiếm trực tiếp
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    const filtered = locations.filter((location) =>
      location.toLowerCase().includes(query.toLowerCase())
    );
    setFilteredLocations(filtered);
  };

  // Hàm clearSearch
  const clearSearch = () => {
    setSearchQuery("");
    setFilteredLocations(locations);
  };

  // Hàm handleApply chọn địa điểm và gọi API Filter
  const handleApply = () => {
    if (!selectedLocation) {
      Alert.alert(
        "Không tìm thấy",
        "Chưa chọn địa điểm hoặc không có địa điểm nào."
      );
    } else {
      onApply(selectedLocation);
    }
  };

  // Hàm handleReset xóa địa điểm và gọi API Filter
  const handleReset = () => {
    setSelectedLocation("");
    setSearchQuery("");
    setFilteredLocations(locations); // Đặt lại danh sách địa điểm đã lọc
    onReset();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Chọn địa điểm</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={hp(2.5)} color="#000" />
            </TouchableOpacity>
          </View>

          {/* Thanh tìm kiếm với Icon và nút xóa */}
          <View style={styles.searchBarContainer}>
            <Ionicons
              name="search"
              size={hp(2.5)}
              color="#999"
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchBar}
              placeholder="Chọn địa điểm"
              value={searchQuery}
              onChangeText={handleSearch}
            />
            <TouchableOpacity onPress={clearSearch}>
              <Ionicons name="close" size={hp(2.5)} color="#999" />
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color="#16A34A" />
          ) : (
            <FlatList
              data={filteredLocations}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.modalItem,
                    selectedLocation === item && styles.selectedItem,
                  ]}
                  onPress={() => setSelectedLocation(item)}
                >
                  <Text style={styles.modalItemText}>{item}</Text>
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <Text style={styles.noDataText}>
                  Không tìm thấy địa điểm nào.
                </Text>
              }
              style={{ maxHeight: hp(20) }}
            />
          )}

          {/* Các nút thao tác */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.resetButton} onPress={handleReset}>
              <Text style={styles.buttonTextClear}>Xóa</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.applyButton} onPress={handleApply}>
              <Text style={styles.buttonTextApply}>Áp dụng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: wp(4),
    borderTopRightRadius: wp(4),
    padding: wp(4),
    maxHeight: hp(70),
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: hp(2),
  },
  modalTitle: {
    fontSize: wp(4),
    fontWeight: "bold",
    color: "#1E293B",
  },
  searchBarContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: wp(2),
    paddingHorizontal: wp(3),
    marginBottom: hp(2),
    backgroundColor: "#F9FAFB",
  },
  searchIcon: {
    marginRight: wp(2),
  },
  searchBar: {
    flex: 1,
    fontSize: wp(4),
    color: "#0F0E0D",
  },
  modalItem: {
    paddingVertical: hp(1),
  },
  selectedItem: {
    backgroundColor: "#E0F2FE",
  },
  modalItemText: {
    fontSize: wp(4),
    color: "#0F0E0D",
    fontWeight: "500",
  },
  noDataText: {
    textAlign: "center",
    color: "#868686",
    fontSize: wp(4),
    marginTop: hp(2),
  },
  buttonContainer: {
    marginTop: hp(2),
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  applyButton: {
    backgroundColor: "#008000",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    flex: 1,
    marginRight: 5,
  },
  resetButton: {
    borderWidth: 1,
    borderColor: "#008000",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    flex: 1,
    marginLeft: 5,
  },
  buttonTextClear: {
    color: "#008000",
    fontSize: wp(4),
    fontWeight: "600",
  },
  buttonTextApply: {
    color: "#FFFFFF",
    fontSize: wp(4),
    fontWeight: "600",
  },
});

export default LocationFilterModal;
