import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Alert,
  RefreshControl,
} from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import {
  FavouriteService,
  FavouriteEventDto,
} from "../services/FavouriteService";
import FavouriteButton from "../components/FavouriteButton";
import AsyncStorage from "@react-native-async-storage/async-storage";

const formatDate = (dateString: string) => {
  const [year, month, day] = dateString.split("-");
  return `${day}.${month}.${year}`;
};

const formatTime = (timeString: string) => {
  const [hours, minutes] = timeString.split(":");
  return `${hours}:${minutes}`;
};

const FavoritesScreen = () => {
  const navigation = useNavigation();
  const [favourites, setFavourites] = useState<FavouriteEventDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Kiểm tra trạng thái đăng nhập
  const checkLoginStatus = async () => {
    const token = await AsyncStorage.getItem("jwt");
    setIsLoggedIn(!!token);
    if (!token) {
      setLoading(false);
    }
  };

  // Fetch dữ liệu khi screen được focus
  useFocusEffect(
    useCallback(() => {
      checkLoginStatus();
      if (isLoggedIn) {
        fetchFavourites(true);
      }
    }, [isLoggedIn])
  );

  const fetchFavourites = async (isRefresh = false) => {
    try {
      const token = await AsyncStorage.getItem("jwt");
      if (!token) {
        setError("Bạn cần đăng nhập để xem danh sách sự kiện yêu thích");
        setLoading(false);
        return;
      }

      if (isRefresh) {
        setLoading(true);
        setPage(0);
        setHasMore(true);
      }

      const currentPage = isRefresh ? 0 : page;
      const response = await FavouriteService.getFavourites(currentPage, 10);

      if (response.status === "success") {
        const newFavourites = response.data || [];

        if (isRefresh) {
          setFavourites(newFavourites);
        } else {
          setFavourites((prev) => [...prev, ...newFavourites]);
        }

        setHasMore(newFavourites.length >= 10);
        setPage(currentPage + 1);
      } else {
        setFavourites([]);
        setHasMore(false);
      }
    } catch (error: any) {
      Alert.alert("Lỗi", error.message);
      setFavourites([]);
      setHasMore(false);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchFavourites(true);
  };

  const loadMore = () => {
    if (!loadingMore && hasMore) {
      setLoadingMore(true);
      fetchFavourites(false);
    }
  };

  const handleFavouriteRemoved = (eventId: number) => {
    // Xóa khỏi danh sách khi bị remove
    setFavourites((prev) => prev.filter((item) => item.eventId !== eventId));
  };

  const renderEventItem = ({ item }: { item: FavouriteEventDto }) => (
    <TouchableOpacity
      style={styles.eventItem}
      onPress={() =>
        navigation.navigate("EventDetails", { eventId: item.eventId })
      }
    >
      <Image source={{ uri: item.imageUrl }} style={styles.eventImage} />
      <View style={styles.eventInfo}>
        <View style={styles.eventHeader}>
          <Text style={styles.eventName} numberOfLines={2}>
            {item.name}
          </Text>
          <FavouriteButton
            eventId={item.eventId}
            size={20}
            style={styles.favouriteButton}
            onStatusChange={(isFavourite) => {
              if (!isFavourite) {
                handleFavouriteRemoved(item.eventId);
              }
            }}
          />
        </View>
        <View style={styles.eventDetails}>
          <View style={styles.detailRow}>
            <Ionicons name="calendar-outline" size={14} color="#868686" />
            <Text style={styles.detailText}>
              {formatDate(item.date)} - {formatTime(item.time)}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="location-outline" size={14} color="#868686" />
            <Text style={styles.detailText} numberOfLines={1}>
              {item.location}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.loadingMore}>
        <ActivityIndicator size="small" color="#008000" />
      </View>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="heart-outline" size={80} color="#CCCCCC" />
      <Text style={styles.emptyTitle}>Chưa có sự kiện yêu thích</Text>
      <Text style={styles.emptySubtitle}>
        Thêm sự kiện vào danh sách yêu thích để xem lại dễ dàng
      </Text>
      <TouchableOpacity
        style={styles.exploreButton}
        onPress={() => navigation.navigate("HomeTab")}
      >
        <Text style={styles.exploreButtonText}>Khám phá sự kiện</Text>
      </TouchableOpacity>
    </View>
  );

  if (!isLoggedIn) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.notLoggedInText}>
          Bạn cần đăng nhập để xem sự kiện yêu thích
        </Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#008000" />
        <Text style={styles.loadingText}>Đang tải danh sách yêu thích...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          Sự kiện yêu thích ({favourites.length})
        </Text>
      </View>

      <FlatList
        data={favourites}
        renderItem={renderEventItem}
        keyExtractor={(item) => item.eventId.toString()}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={
          favourites.length === 0
            ? styles.emptyContentContainer
            : styles.listContent
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#008000"]}
            tintColor="#008000"
          />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={renderEmpty}
      />
    </View>
  );
};

// Helper functions
const getStatusStyle = (status: string) => {
  switch (status) {
    case "ACTIVE":
      return { backgroundColor: "#E8F5E8" };
    case "SOLD_OUT":
      return { backgroundColor: "#FFE8E8" };
    case "CANCELLED":
      return { backgroundColor: "#F0F0F0" };
    default:
      return { backgroundColor: "#F0F0F0" };
  }
};

const getStatusTextStyle = (status: string) => {
  switch (status) {
    case "ACTIVE":
      return { color: "#008000" };
    case "SOLD_OUT":
      return { color: "#FF4757" };
    case "CANCELLED":
      return { color: "#868686" };
    default:
      return { color: "#868686" };
  }
};

const getStatusLabel = (status: string) => {
  switch (status) {
    case "ACTIVE":
      return "Đang bán";
    case "SOLD_OUT":
      return "Hết vé";
    case "CANCELLED":
      return "Đã hủy";
    default:
      return status;
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    marginBottom: hp(12),
  },
  header: {
    backgroundColor: "#fff",
    paddingHorizontal: wp(5),
    paddingTop: hp(2),
    paddingBottom: hp(1.5),
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  headerTitle: {
    fontSize: wp(5),
    fontWeight: "bold",
    color: "#2C3E50",
    marginBottom: hp(0.5),
  },
  headerSubtitle: {
    fontSize: wp(3.5),
    color: "#868686",
  },
  listContent: {
    paddingHorizontal: wp(5),
    paddingTop: hp(2),
  },
  eventItem: {
    backgroundColor: "#fff",
    borderRadius: 12,
    marginBottom: hp(2),
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
    overflow: "hidden",
  },
  eventImage: {
    width: "100%",
    height: hp(20),
    resizeMode: "cover",
  },
  eventInfo: {
    padding: wp(4),
  },
  eventHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: hp(1),
  },
  eventName: {
    flex: 1,
    fontSize: wp(4.5),
    fontWeight: "bold",
    color: "#2C3E50",
    marginRight: wp(2),
  },
  favouriteButton: {
    padding: 4,
    backgroundColor: "transparent",
    shadowOpacity: 0,
    elevation: 0,
  },
  eventDetails: {
    marginBottom: hp(1),
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: hp(0.5),
  },
  detailText: {
    fontSize: wp(3.5),
    color: "#868686",
    marginLeft: wp(2),
    flex: 1,
  },
  statusBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.5),
    borderRadius: 16,
  },
  statusText: {
    fontSize: wp(3),
    fontWeight: "600",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F8F9FA",
  },
  loadingText: {
    marginTop: hp(1),
    fontSize: wp(4),
    color: "#868686",
  },
  loadingMore: {
    paddingVertical: hp(2),
    alignItems: "center",
  },
  emptyContentContainer: {
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: wp(10),
  },
  emptyTitle: {
    fontSize: wp(4.8),
    fontWeight: "bold",
    color: "#2C3E50",
    marginTop: hp(2),
    marginBottom: hp(1),
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: wp(3.8),
    color: "#868686",
    textAlign: "center",
    lineHeight: wp(5.5),
    marginBottom: hp(3),
  },
  exploreButton: {
    backgroundColor: "#008000",
    paddingHorizontal: wp(8),
    paddingVertical: hp(1.5),
    borderRadius: 25,
  },
  exploreButtonText: {
    color: "#fff",
    fontSize: wp(4),
    fontWeight: "600",
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: wp(10),
  },
  notLoggedInText: {
    color: "red",
    fontSize: wp(4),
    textAlign: "center",
  },
});

export default FavoritesScreen;
