import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  StatusBar,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import axios from "axios";
import { debounce } from "lodash";
import { BASE_URL } from "../../utils/const";
import { Ionicons } from "@expo/vector-icons";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";

// Gắn API Search với encodeURIComponent nhằm mã hóa khoảng trắng và các ký tự đặc biệt
const SEARCH_EVENTS_ENDPOINT = (keyword: string) =>
  `${BASE_URL}/api/events/public/search?keyword=${encodeURIComponent(keyword)}`;

// Kiểu dữ liệu cho Sự kiện
type Event = {
  eventId: number; // Mã sự kiện
  name: string; // Tên sự kiện
  date: string; // Ngày diễn ra
  time: string; // Thời gian
  location: string; // Địa điểm
  imageUrl: string; // Đường dẫn hình ảnh
};

// Định dạng ngày
const formatDate = (dateString: string) => {
  const [year, month, day] = dateString.split("-");
  return `${day}.${month}.${year}`;
};

// Định dạng địa điểm - chỉ lấy phần cuối của địa chỉ
const formatLocation = (location: string) => {
  if (!location) return "";
  const parts = location.split(",");
  // Lấy 2 phần tử cuối cùng của địa chỉ
  const lastTwoParts = parts.slice(-2).join(", ");
  return lastTwoParts.trim();
};

// Hàm làm nổi bật từ khóa
// text: là dữ liệu cần làm nổi bật
// keyword: là từ khóa tìm kiếm người dùng nhập vào
const highlightText = (text: string, keyword: string) => {
  if (!keyword) return <Text>{text}</Text>; // Nếu từ khóa rỗng hoặc không tồn tại, trả về toàn bộ text không có highlight

  const regex = new RegExp(`(${keyword})`, "gi"); // g: tìm kiếm toàn cục (tất cả các lần xuất hiện), i: không phân biệt chữ hoa/thường
  const parts = text.split(regex);

  return (
    <Text>
      {parts.map(
        (
          part,
          index // Sử dụng map để duyệt qua từng phần
        ) =>
          regex.test(part) ? (
            <Text key={index} style={{ color: "#008000", fontWeight: "bold" }}>
              {part}
            </Text>
          ) : (
            <Text key={index}>{part}</Text>
          )
      )}
    </Text>
  );
};

const SearchResultsScreen = () => {
  const navigation = useNavigation<any>();
  const [keyword, setKeyword] = useState<string>("");
  const [searchResults, setSearchResults] = useState<Event[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  // Gọi API SEARCH_EVENTS_ENDPOINT với phương thức Get
  const handleSearch = async (text: string) => {
    if (text.trim() === "") {
      setSearchResults([]);
      return;
    }

    setLoading(true);
    try {
      const response = await axios.get(SEARCH_EVENTS_ENDPOINT(text));
      setSearchResults(response.data);
    } catch (error: any) {
      console.error(
        "Không thể tìm kiếm sự kiện:",
        error.response || error.message
      );
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  // Hàm debounce trì hoãn 0.3s sau khi người dùng nhập xong từ khóa
  const debouncedSearch = useCallback(
    debounce((text: string) => {
      handleSearch(text);
    }, 300),
    []
  );

  // Hàm onChangeText được gọi khi người dùng nhập từ khóa
  const onChangeText = (text: string) => {
    setKeyword(text);
    debouncedSearch(text);
  };

  // Hàm clearSearch dùng để xóa từ tìm kiếm, kết quả tìm kiếm
  const clearSearch = () => {
    setKeyword("");
    setSearchResults([]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.container}>
        {/* Nút quay lại */}
        <View style={styles.headerContainer}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={hp(2.5)} color="#000" />
          </TouchableOpacity>
          {/* Thanh tìm kiếm */}
          <View style={styles.searchInputContainer}>
            <Ionicons
              name="search"
              size={hp(2.5)}
              color="#999"
              style={styles.icon}
            />
            <TextInput
              style={styles.input}
              placeholder="Tìm kiếm tên, địa điểm sự kiện"
              placeholderTextColor="#999"
              value={keyword}
              onChangeText={onChangeText}
              autoFocus={true}
              returnKeyType="search"
            />
            {keyword.length > 0 && (
              <TouchableOpacity onPress={clearSearch}>
                <Ionicons name="close" size={hp(2.5)} color="#000" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Đang tải */}
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#008000" />
          </View>
        )}

        {/* Không có kết quả */}
        {!loading && keyword.trim() !== "" && searchResults.length === 0 && (
          <View style={styles.noResultsContainer}>
            <Text style={styles.noResultsText}>Không tìm thấy sự kiện nào</Text>
          </View>
        )}

        {/* Danh sách kết quả */}
        {!loading && searchResults.length > 0 && (
          <FlatList
            data={searchResults}
            keyExtractor={(item) => item.eventId.toString()}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.eventItem}
                onPress={() =>
                  navigation.navigate("EventDetails", { eventId: item.eventId })
                }
              >
                <Image
                  source={{ uri: item.imageUrl }}
                  style={styles.eventImage}
                />
                <View style={styles.eventInfo}>
                  <Text style={styles.eventName} numberOfLines={2}>
                    {highlightText(item.name, keyword)}
                  </Text>
                  <View style={styles.eventDetailsContainer}>
                    <View style={styles.eventDetailRow}>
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
                    <View style={styles.eventDetailRow}>
                      <Ionicons
                        name="location-outline"
                        size={14}
                        color="#868686"
                        style={styles.icon}
                      />
                      <Text style={styles.eventDateText}>
                        {highlightText(formatLocation(item.location), keyword)}
                      </Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            )}
            contentContainerStyle={styles.resultsListContent}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  container: {
    flex: 1,
    marginHorizontal: wp(4),
    marginTop: hp(6),
  },
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: hp(2),
  },
  backButton: {
    marginRight: wp(2),
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#F8F8F8",
    borderRadius: wp(4),
    paddingHorizontal: wp(3),
    alignItems: "center",
    height: hp(6),
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  icon: {
    marginRight: wp(2),
  },
  input: {
    flex: 1,
    fontSize: hp(2),
    color: "#0F0E0D",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  noResultsContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  noResultsText: {
    fontSize: wp("4.5%"),
    color: "gray",
  },
  resultsListContent: {
    paddingBottom: hp("5%"),
  },
  eventItem: {
    flexDirection: "row",
    marginBottom: hp("2%"),
    borderRadius: wp("3%"),
    padding: wp("3%"),
  },
  eventImage: {
    width: wp("30%"),
    height: wp("20%"),
    borderRadius: wp("2%"),
    marginRight: wp("3%"),
  },
  eventInfo: {
    flex: 1,
  },
  eventName: {
    fontSize: wp("4%"),
    fontWeight: "bold",
    color: "#0F0E0D",
    marginBottom: hp("0.5%"),
  },
  eventDetailsContainer: {
    marginTop: hp("0.5%"),
  },
  eventDetailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: hp("0.4%"),
  },
  eventDateText: {
    fontSize: wp("3%"),
    color: "#868686",
  },
});

export default SearchResultsScreen;
