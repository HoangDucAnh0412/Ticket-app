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
  StyleSheet,
  TouchableOpacity,
  Image,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import axios from "axios";
import { BASE_URL } from "../../utils/const";
import { Ionicons } from "@expo/vector-icons";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import Svg, { Path } from "react-native-svg";
import FavouriteButton from "./FavouriteButton";

// Gán API endpoint Sự kiện nổi bật
const HOT_EVENTS_ENDPOINT = `${BASE_URL}/api/events/public/featured`;

// Hàm định dạng ngày
const formatDate = (dateString: string) => {
  const [year, month, day] = dateString.split("-");
  return `${day}.${month}.${year}`;
};

// Kiểu dữ liệu cho Sự kiện
type Event = {
  eventId: number;
  name: string;
  date: string;
  time: string;
  location: string;
  imageUrl: string;
};

// SVG cho từng số thứ tự
const RankSVG = ({ rank }: { rank: number }) => {
  const svgStyle = {
    position: "absolute" as const,
    left: 0,
    bottom: 0,
    zIndex: 1,
  };
  switch (rank) {
    case 1:
      return (
        <Svg width={27} height={75} viewBox="0 0 27 75" style={svgStyle}>
          <Path
            d="M0 6.675l11.297-.976V75h6.636V0L0 1.275v5.4zM21.961 0h-1.658v75h6.635V4.8L21.961 0z"
            fill="#2DC275"
          />
          <Path d="M0 14.25l9.006-.675V7.95L0 8.55v5.7z" fill="#2DC275" />
        </Svg>
      );
    case 2:
      return (
        <Svg width={53} height={75} viewBox="0 0 53 75" style={svgStyle}>
          <Path
            d="M5.852 22.108c.157-5.327 1.561-9.303 3.824-12.303 2.42-3.001 5.307-4.952 8.974-6.153a32.794 32.794 0 0111.237-1.5c3.746.15 7.413.825 10.535 1.876A28.677 28.677 0 0031.448.65c-3.511-.675-7.1-.825-10.77-.45-3.589.45-7.022 1.5-10.143 3.152-3.122 1.65-5.541 3.976-7.57 7.127C1.014 13.63 0 17.607 0 22.408v2.175h5.852v-2.476.001z"
            fill="#2DC275"
          />
          <Path
            d="M42.14 40.189c2.575-2.702 4.448-5.627 5.696-9.003 1.17-3.152 1.56-6.302 1.404-9.602-.234-3.152-1.093-6.002-2.81-8.778-1.56-2.477-3.98-4.651-6.867-6.302-3.122-1.651-6.789-2.475-11.237-2.475-3.667 0-6.711.45-9.365 1.5-2.419.975-4.291 2.25-5.852 3.75-1.405 1.726-2.575 3.151-3.278 5.028-.702 1.651-1.17 3.3-1.404 4.952-.157 1.5-.312 2.85-.312 3.826v1.5h5.697v-1.65c-.156-1.201 0-2.476.312-4.2.234-1.427.858-3.152 1.951-4.577 1.015-1.725 2.42-3 4.448-4.202 2.107-.976 4.683-1.65 8.116-1.65 2.81 0 5.384.674 7.413 2.024 2.263 1.126 3.824 2.776 5.073 4.651 1.326 1.95 1.873 3.976 1.873 5.928 0 3.676-.547 6.827-1.717 9.828-1.093 2.776-2.965 5.476-5.54 7.802-2.42 2.176-5.385 5.102-9.286 8.778-3.824 3.827-7.804 7.652-11.784 11.478-3.98 3.976-7.413 7.278-10.144 10.128C1.717 71.55.312 73.05.312 73.05V75h48.382l1.718-5.477h-38.47s1.17-.976 3.434-3.301c2.262-2.176 4.993-4.951 8.427-8.103 3.277-3.151 6.554-6.452 10.066-9.827 3.277-3.152 6.01-5.928 8.272-8.103h-.001z"
            fill="#2DC275"
          />
          <Path
            d="M22.944 62.245l-5.696 5.627h33.71l1.873-5.627H22.944zM40.422 21.582c0-2.85-.545-5.102-1.95-6.827-1.171-1.651-2.732-2.776-4.604-3.451-1.951-.675-3.824-.976-5.93-.826-2.03 0-3.903.3-5.463.976-1.795.675-2.966 1.5-3.668 2.475 4.994-1.65 8.818-1.5 11.394.526 2.575 2.025 3.823 4.65 3.98 7.953.156 3.3-1.015 6.301-3.278 9.003-3.278 3.3-7.804 7.952-13.266 13.579C11.941 50.767 7.26 55.418 3.435 59.095 1.563 61.27.314 62.395.157 62.62v7.127l32.618-31.885s.39-.376 1.25-.976c.701-.825 1.717-2.025 2.574-3.377 1.015-1.5 1.873-3.15 2.73-5.101.703-2.176 1.093-4.351 1.093-6.827z"
            fill="#2DC275"
          />
        </Svg>
      );
    case 3:
      return (
        <Svg width={57} height={75} viewBox="0 0 57 75" style={svgStyle}>
          <Path
            d="M36.342 5.63L13.624 30.247l2.929 5.555L48.929.002H4.601L5.945 5.63h30.397z"
            fill="#2DC275"
          />
          <Path
            d="M6.262 7.656l1.266 5.255h19.078l4.432-5.255H6.262zM29.375 37.903h1.267c.713.15 1.821.15 2.93.525 1.266.376 2.375.9 3.64 1.726 1.109.676 2.217 1.952 2.93 3.302.95 1.576 1.345 3.453 1.345 5.929 0 2.777-.79 5.178-2.058 7.43-1.424 2.103-3.482 3.53-6.411 4.354-2.77.9-6.016.75-10.29-.3.396 1.05 1.662 1.877 4.274 2.401 2.375.676 5.146.9 8.233.376 3.087-.376 6.015-1.726 8.39-4.204 2.612-2.25 4.037-5.928 4.591-10.732 0-3.302-.712-6.08-1.82-8.181-1.266-1.952-2.77-3.453-4.354-4.504-1.662-1.05-3.484-1.95-5.145-2.25-1.821-.527-3.326-.752-4.434-.752h-1.82L53.913 7.355 51.698 0 17.659 37.902h11.715l.001.001z"
            fill="#2DC275"
          />
          <Path
            d="M39.27 26.646l-3.64 4.653s.474.15 1.582.376c.95 0 2.217.526 3.722 1.05a16.199 16.199 0 014.59 2.928c1.425 1.427 2.692 3.152 3.8 5.555.95 2.477 1.504 5.403 1.504 9.006 0 2.627-.791 5.103-2.058 6.98-1.267 1.951-2.93 3.452-4.907 4.877-2.058 1.202-4.038 2.252-6.254 2.778-2.217.675-4.038 1.05-5.858 1.05-2.93 0-5.542-.525-7.52-1.576-1.98-1.05-3.642-2.402-4.75-3.828-1.267-1.576-2.217-3.152-2.77-4.653-.712-1.576-1.109-2.777-1.266-3.828-.159-1.051-.396-1.576-.396-1.576h-6.57s0 .525.158 1.726a48.58 48.58 0 001.109 4.504c.712 1.726 1.662 3.677 2.929 5.404 1.267 1.876 3.166 3.601 5.303 5.178 2.375 1.427 5.304 2.478 8.787 3.153 1.662.15 3.878.15 6.649.15 2.929-.15 5.858-.675 8.946-1.726 3.166-.826 6.095-2.626 8.628-4.879 2.533-2.25 4.196-5.554 5.146-9.682.87-4.728 1.108-8.706.158-11.858-.87-3.303-2.216-5.854-3.878-7.956a23.05 23.05 0 00-5.858-4.878c-1.82-1.05-3.642-1.876-5.066-2.252-1.505-.525-2.217-.675-2.217-.675l-.002-.001z"
            fill="#2DC275"
          />
          <Path
            d="M6.104 50.437H.009c-.16 6.905 1.899 12.309 5.936 16.137 3.8 3.828 8.787 6.23 14.408 7.505 5.7 1.202 11.24 1.202 16.544.15 5.146-1.05 8.945-2.927 11.32-5.93-4.908 2.478-9.658 3.829-14.645 3.98-4.908.375-9.34-.3-13.537-2.027-4.194-1.726-7.52-4.352-10.131-7.656-2.533-3.452-3.799-7.505-3.799-12.158l-.001-.001z"
            fill="#2DC275"
          />
        </Svg>
      );
    case 4:
      return (
        <Svg width={51} height={75} viewBox="0 0 51 75" style={svgStyle}>
          <Path
            d="M16.125 0L0 51.45l4.159 6.15L22.326 0h-6.2zM24.879 0L6.566 58.05h38.668V75h5.764V52.5H14.52L31.081 0h-6.202z"
            fill="#2DC275"
          />
          <Path
            d="M17.948 50.25h33.05V23.775l-5.982 4.35V44.7H19.554l-1.606 5.55z"
            fill="#2DC275"
          />
          <Path
            d="M43.266 30.15l-6.421 4.35v8.175h6.42V30.15zM43.264 60.075h-6.42V75h6.42V60.075z"
            fill="#2DC275"
          />
        </Svg>
      );
    default:
      return (
        <Svg width={53} height={75} viewBox="0 0 53 75" style={svgStyle}>
          <Path
            d="M45.843 37.2c-3.253-3-6.876-4.95-10.648-5.624-4.066-.826-7.69-.6-11.313.45-3.623 1.275-6.432 3-8.725 5.624l-7.912-2.624 4.88-29.775H48.8L50.28.225C46.656.225 42.59 0 37.71 0H7.69L1.7 38.476s.666 0 1.7.45c1.11.224 2.589.674 4.068.9 1.478.45 3.18.825 4.658 1.274 1.479.45 2.81.675 3.623.9 1.33-2.175 3.253-3.675 5.546-4.8 2.366-1.05 5.102-1.725 7.911-1.725 2.81 0 5.546.45 8.06 1.5 2.588 1.125 4.732 2.625 6.433 4.8 1.479 2.175 2.366 4.725 2.366 7.95 0 1.35 0 3.3-.222 5.4-.444 2.4-1.109 4.8-2.144 7.35-1.11 2.625-2.81 5.25-5.102 7.35-2.588 2.175-5.99 3.9-10.278 5.175 5.102-.15 9.39-1.275 12.348-3.225 3.255-1.725 5.546-4.05 7.098-6.675 1.701-2.85 2.515-5.175 3.18-7.575.443-2.4.592-3.9.592-4.725 0-3.9-.37-7.125-1.701-9.75-1.035-2.4-2.514-4.35-3.993-5.85z"
            fill="#2DC275"
          />
          <Path
            d="M44.143 52.35c0-3.45-.666-6.075-1.701-8.025a14.098 14.098 0 00-4.067-4.5c-1.478-.9-3.031-1.5-4.51-1.95-1.479-.225-2.514-.45-3.18-.225 3.402 1.5 5.768 3.675 6.803 6.3.887 2.775 1.33 5.4 1.11 7.95-.223 2.4-.666 4.125-.888 5.175-1.257 3.9-2.958 6.75-5.102 8.475-2.144 1.725-4.288 2.775-6.21 3-2.072.45-3.402.675-4.216.45-2.81 0-5.102-.45-7.024-1.5-1.923-1.125-3.402-2.4-4.732-3.9-1.257-1.5-2.144-3.225-2.958-4.8-.665-1.5-1.109-2.775-1.257-3.9-.444-1.05-.444-1.5-.444-1.5H0s.222.675.222 1.95c.222 1.5.813 3.225 1.479 5.175.887 2.175 2.144 4.125 3.845 6.3C7.024 68.775 9.39 70.5 12.126 72c2.81 1.275 6.433 1.95 10.648 1.95 2.588 0 4.954-.45 7.468-1.5 2.588-.9 4.955-2.4 6.803-4.35 2.144-1.95 3.845-4.275 5.175-6.9 1.257-2.625 1.923-5.625 1.923-8.85z"
            fill="#2DC275"
          />
          <Path
            d="M34.308 59.7c-2.588 1.05-4.658 1.95-6.359 2.4-3.031.375-5.546.15-7.468-.9-1.922-1.05-3.253-2.4-4.288-3.9-1.036-1.5-1.701-2.775-1.701-3.9v-.225h-6.36c.15 3.075 1.258 5.625 3.18 8.025 1.923 2.175 4.215 3.9 6.803 4.95 2.736 1.125 5.546 1.125 8.503.225 2.81-.825 5.324-3 7.69-6.675zM46.065 12.826L48.136 7.2H14.049L9.982 33.975s.222 0 .888.225c.665.225 1.257.225 1.922.45.813.15 1.479.376 2.144.6.592-1.05 2.293-2.174 5.102-3.674 2.736-1.276 5.99-2.175 9.76-2.326 4.067-.45 7.912.376 11.979 2.326 4.066 1.95 7.468 5.85 10.647 11.7-1.7-6.076-4.288-10.2-7.69-12.75-3.623-2.625-7.467-4.125-11.46-4.35-4.067-.45-7.69 0-10.87.9-3.253.825-5.324 1.95-6.432 3 .221-1.276.443-2.776.887-4.726.221-1.95.591-3.675.813-5.624.222-1.95.665-3.675.887-5.025.222-1.275.222-1.875.222-1.875h27.284z"
            fill="#2DC275"
          />
        </Svg>
      );
  }
};

const HotSectionList = forwardRef((_, ref) => {
  const navigation = useNavigation<any>();
  const [hotEvents, setHotEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Hàm lấy danh sách sự kiện nổi bật với phương thức Get
  const fetchHotEvents = async () => {
    setLoading(true);
    try {
      const response = await axios.get(HOT_EVENTS_ENDPOINT);
      setHotEvents(response.data);
    } catch (error: any) {
      console.error(
        "Không thể tải danh sách sự kiện nổi bật:",
        error.response || error.message
      );
    } finally {
      setLoading(false);
    }
  };

  // Cho phép HomeScreen gọi fetchHotEvents thông qua ref
  useImperativeHandle(ref, () => ({
    fetchHotEvents,
  }));

  // Sử dụng useEffect để gọi fetchHotEvents (chỉ chạy 1 lần)
  useEffect(() => {
    fetchHotEvents();
  }, []);

  // Hiển thị loading
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color="#008000" />
      </View>
    );
  }

  // Hiển thị thông báo nếu không có sự kiện
  if (hotEvents.length === 0) {
    return (
      <View style={styles.noDataContainer}>
        <Text style={styles.noDataText}>Không có sự kiện nổi bật nào</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Tiêu đề */}
      <Text style={styles.title}>Sự kiện nổi bật</Text>

      {/* Danh sách ngang */}
      <FlatList
        data={hotEvents}
        horizontal={true}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.eventId.toString()}
        renderItem={({ item, index }) => (
          <View style={styles.cardRow}>
            <View style={styles.rankSvgWrapper}>
              <RankSVG rank={index + 1} />
            </View>
            <TouchableOpacity
              style={styles.eventItem}
              onPress={() =>
                navigation.navigate("EventDetails", { eventId: item.eventId })
              }
            >
              <View style={styles.imageWrapper}>
                <Image
                  source={{ uri: item.imageUrl }}
                  style={styles.eventImage}
                  resizeMode="cover"
                />
                <FavouriteButton
                  eventId={item.eventId}
                  size={20}
                  style={styles.favouriteButton}
                />
              </View>
            </TouchableOpacity>
          </View>
        )}
        contentContainerStyle={styles.flatListContent}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginVertical: hp("2%"),
    minHeight: hp("25%"),
  },
  title: {
    fontSize: wp("5%"),
    fontWeight: "bold",
    color: "#0F0E0D",
    marginLeft: wp("4%"),
    marginBottom: hp("1%"),
  },
  loadingContainer: {
    height: hp("25%"),
    justifyContent: "center",
    alignItems: "center",
  },
  noDataContainer: {
    height: hp("25%"),
    justifyContent: "center",
    alignItems: "center",
  },
  noDataText: {
    fontSize: wp("4%"),
    color: "gray",
  },
  flatListContent: {},
  cardRow: {
    flexDirection: "row",
    alignItems: "flex-end",
  },
  rankSvgWrapper: {
    alignSelf: "center",
    marginTop: hp("10%"),
    marginLeft: wp("5%"),
  },
  eventItem: {
    marginLeft: wp("3%"),
    width: wp("60%"),
    borderRadius: wp("3%"),
    padding: wp("3%"),
    backgroundColor: "#fff",
  },
  imageWrapper: {
    position: "relative",
    width: "100%",
    height: hp("15%"),
    borderRadius: wp("2%"),
    overflow: "hidden",
    marginBottom: hp("1%"),
  },
  eventImage: {
    width: "100%",
    height: "100%",
    borderRadius: wp("2%"),
  },
  eventInfo: {
    marginTop: 0,
    paddingLeft: 0,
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
  eventDateText: {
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

export default HotSectionList;
