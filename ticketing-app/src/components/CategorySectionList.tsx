import React, {
  useEffect,
  useState,
  useImperativeHandle,
  forwardRef,
} from "react";
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  Image,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import axios from "axios";
import { BASE_URL } from "../../utils/const";
import { useNavigation } from "@react-navigation/native";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import { Ionicons } from "@expo/vector-icons";
import FavouriteButton from "./FavouriteButton";

// Kiểu dữ liệu cho Danh mục
// categoryId: Mã danh mục, name: Tên danh mục
type Category = {
  categoryId: number;
  name: string;
};

// Kiểu dữ liệu cho Sự kiện
// eventId: Mã sự kiện, name: Tên sự kiện, date: Ngày diễn ra, location: Địa điểm, imageUrl: Đường dẫn hình ảnh
type Event = {
  eventId: number;
  name: string;
  date: string;
  location: string;
  imageUrl: string;
};

// Định dạng ngày (yyyy-mm-dd => dd.mm.yyyy)
const formatDate = (dateString: string) => {
  const [year, month, day] = dateString.split("-");
  return `${day}.${month}.${year}`;
};

const CategorySectionList = forwardRef((_, ref) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [eventsByCategory, setEventsByCategory] = useState<{
    [key: number]: Event[];
  }>({});
  const [loading, setLoading] = useState(true);
  const navigation = useNavigation<any>();

  // Gán API lấy danh sách danh mục và sự kiện theo danh mục
  const CATEGORY_API = `${BASE_URL}/api/events/public/categories`;
  const EVENTS_BY_CATEGORY_API = (id: number) =>
    `${BASE_URL}/api/events/public/category/${id}`;

  // Hàm lấy dữ liệu danh mục và sự kiện (phương thức GET)
  const fetchCategoryData = async () => {
    setLoading(true);
    try {
      const catRes = await axios.get<Category[]>(CATEGORY_API);
      setCategories(catRes.data);
      // Khai báo object eventsData với key là categoryId
      const eventsData: { [key: number]: Event[] } = {};
      // Lặp qua từng danh mục để lấy sự kiện
      for (const category of catRes.data) {
        const eventRes = await axios.get(
          EVENTS_BY_CATEGORY_API(category.categoryId)
        );
        eventsData[category.categoryId] = eventRes.data;
      }

      setEventsByCategory(eventsData);
    } catch (err) {
      console.error("Lỗi khi tải dữ liệu:", err);
    } finally {
      setLoading(false);
    }
  };

  // Cho phép HomeScreen gọi fetchCategoryData thông qua ref
  useImperativeHandle(ref, () => ({
    fetchCategoryData,
  }));

  // Sử dụng useEffect để gọi fetchCategoryData (chỉ chạy 1 lần)
  useEffect(() => {
    fetchCategoryData();
  }, []);

  // Hiển thị loading
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#008000" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Lặp qua từng danh mục */}
      {categories.map((category) => {
        const events = eventsByCategory[category.categoryId]?.slice(0, 5) || []; // Hiển thị tối đa 5 sự kiện

        return (
          <View key={category.categoryId} style={styles.sectionContainer}>
            <View style={styles.categoryHeader}>
              <Text style={styles.categoryTitle}>{category.name}</Text>
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate("CategoryDetails", {
                    categoryId: category.categoryId,
                    name: category.name,
                  })
                }
              >
                <Text style={styles.seeAllText}>Xem tất cả</Text>
              </TouchableOpacity>
            </View>

            {events.length === 0 ? (
              <Text style={styles.noDataText}>
                Không có sự kiện nào trong danh mục này
              </Text>
            ) : (
              <FlatList
                data={events}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item) => item.eventId.toString()}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.eventItem}
                    onPress={() =>
                      navigation.navigate("EventDetails", {
                        eventId: item.eventId,
                      })
                    }
                  >
                    <View style={styles.imageContainer}>
                      <Image
                        source={{ uri: item.imageUrl }}
                        style={styles.image}
                      />
                      <FavouriteButton
                        eventId={item.eventId}
                        size={20}
                        style={styles.favouriteButton}
                      />
                    </View>
                    <View style={styles.eventInfo}>
                      <Text style={styles.eventName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <View style={styles.eventDateContainer}>
                        <Ionicons
                          name="calendar-outline"
                          size={14}
                          color="#868686"
                          style={styles.icon}
                        />
                        <Text style={styles.eventDate}>
                          {formatDate(item.date)}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                )}
                contentContainerStyle={styles.flatListContent}
              />
            )}
          </View>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginTop: hp("1%"),
    marginBottom: hp("10%"),
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  sectionContainer: {
    marginBottom: hp("2.5%"),
  },
  categoryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: hp("1%"),
  },
  categoryTitle: {
    fontSize: wp("5%"),
    fontWeight: "bold",
    color: "#0F0E0D",
    marginLeft: wp("4%"),
  },
  seeAllText: {
    fontSize: wp("4%"),
    color: "#008000",
    marginRight: wp("4%"),
  },
  noDataText: {
    fontSize: wp("4%"),
    color: "gray",
    marginLeft: wp("4%"),
  },
  flatListContent: {},
  eventItem: {
    width: wp("60%"),
    borderRadius: wp("3%"),
    padding: wp("3%"),
  },
  imageContainer: {
    position: "relative",
  },
  image: {
    width: "100%",
    height: hp("15%"),
    borderRadius: wp("2%"),
    marginBottom: hp("1%"),
  },
  eventInfo: {
    flex: 1,
  },
  eventName: {
    fontSize: wp("3.5%"),
    fontWeight: "bold",
    color: "#0F0E0D",
    marginBottom: hp("0.5%"),
  },
  eventDateContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  icon: {
    marginRight: wp("1%"),
  },
  eventDate: {
    fontSize: wp("3%"),
    color: "#868686",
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

export default CategorySectionList;
