import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Alert,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import axios from "axios";
import { BASE_URL } from "../../utils/const";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import { Ionicons } from "@expo/vector-icons";
import FavouriteButton from "./FavouriteButton";

const ALL_EVENT_LIST_ENDPOINT = `${BASE_URL}/api/events/public`;

const formatDate = (dateString) => {
  const [year, month, day] = dateString.split("-");
  return `${day}.${month}.${year}`;
};

// Định nghĩa kiểu dữ liệu cho Sự kiện
interface EventItem {
  eventId: number; // Mã sự kiện
  name: string; // Tên sự kiện
  date: string; // Ngày diễn ra
  location: string; // Địa điểm
  imageUrl: string; // Đường dẫn hình ảnh
}

const getWeekendRange = () => {
  const now = new Date();
  const day = now.getDay();
  // 0: Chủ nhật, 1: Thứ 2, ..., 5: Thứ 6, 6: Thứ 7
  const friday = new Date(now);
  friday.setDate(now.getDate() + ((5 - day + 7) % 7));
  const sunday = new Date(friday);
  sunday.setDate(friday.getDate() + 2);
  return { friday, sunday };
};

const getMonthRange = () => {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { first, last };
};

const UpcomingEventsSection = React.forwardRef((props, ref) => {
  const navigation = useNavigation();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"weekend" | "month">("weekend");

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const res = await axios.get(ALL_EVENT_LIST_ENDPOINT);
      const now = new Date();
      const upcoming = (res.data as EventItem[]).filter((event) => {
        if (!event.date) return false;
        const eventDate = new Date(event.date);
        return (
          eventDate >=
          new Date(now.getFullYear(), now.getMonth(), now.getDate())
        );
      });
      setEvents(upcoming);
    } catch (err) {
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  // Expose fetchEvents function to parent component
  React.useImperativeHandle(ref, () => ({
    fetchEvents,
  }));

  useEffect(() => {
    fetchEvents();
  }, []);

  // Lọc sự kiện cho từng tab
  let filteredEvents: EventItem[] = [];
  if (tab === "weekend") {
    const { friday, sunday } = getWeekendRange();
    filteredEvents = events.filter((event) => {
      const d = new Date(event.date);
      return d >= friday && d <= sunday;
    });
    // Nếu không có sự kiện cuối tuần này, tự động chuyển tab sang tháng này
    if (filteredEvents.length === 0) {
      setTab("month");
      const { first, last } = getMonthRange();
      filteredEvents = events.filter((event) => {
        const d = new Date(event.date);
        return d >= first && d <= last;
      });
      // Sắp xếp tăng dần theo ngày và lấy 5 sự kiện sớm nhất
      filteredEvents.sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
      );
      filteredEvents = filteredEvents.slice(0, 5);
    }
  } else {
    const { first, last } = getMonthRange();
    filteredEvents = events.filter((event) => {
      const d = new Date(event.date);
      return d >= first && d <= last;
    });
    // Sắp xếp tăng dần theo ngày và lấy 5 sự kiện sớm nhất
    filteredEvents.sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    filteredEvents = filteredEvents.slice(0, 5);
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color="#008000" />
      </View>
    );
  }

  if (!events.length) return null;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.tabRow}>
          <TouchableOpacity
            onPress={() => setTab("weekend")}
            style={{ marginRight: wp("5%") }}
          >
            <View style={{ alignItems: "center" }}>
              <Text
                style={[styles.tabText, tab === "weekend" && styles.tabActive]}
              >
                Cuối tuần này
              </Text>
              {tab === "weekend" && <View style={styles.tabUnderline} />}
            </View>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setTab("month")}>
            <View style={{ alignItems: "center" }}>
              <Text
                style={[styles.tabText, tab === "month" && styles.tabActive]}
              >
                Tháng này
              </Text>
              {tab === "month" && <View style={styles.tabUnderline} />}
            </View>
          </TouchableOpacity>
        </View>
      </View>
      <FlatList
        data={filteredEvents}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.eventId.toString()}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.eventItem}
            onPress={() =>
              navigation.navigate("EventDetails", { eventId: item.eventId })
            }
          >
            <View style={styles.imageContainer}>
              <Image source={{ uri: item.imageUrl }} style={styles.image} />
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
                <Text style={styles.eventDate}>{formatDate(item.date)}</Text>
              </View>
            </View>
          </TouchableOpacity>
        )}
        contentContainerStyle={{ paddingHorizontal: wp(5) }}
        style={{ marginTop: hp(1) }}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginTop: hp("1%"),
    marginBottom: hp("4%"),
    backgroundColor: "#fff",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    paddingHorizontal: wp("5%"),
    marginBottom: hp(1),
  },
  tabRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  tabText: {
    fontSize: wp("4.5%"),
    color: "#ccc",
    fontWeight: "bold",
  },
  tabActive: {
    color: "#16A34A",
  },
  tabUnderline: {
    height: 3,
    backgroundColor: "#16A34A",
    borderRadius: 2,
    marginTop: 2,
    marginBottom: -5,
    alignSelf: "center",
    width: "100%",
  },
  loadingContainer: {
    height: hp(12),
    justifyContent: "center",
    alignItems: "center",
  },
  eventItem: {
    width: wp("60%"),
    borderRadius: wp("3%"),
    marginRight: wp("4%"),
    backgroundColor: "#fff",
    overflow: "hidden",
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
  location: {
    fontSize: wp("3%"),
    color: "#555",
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

export default UpcomingEventsSection;
