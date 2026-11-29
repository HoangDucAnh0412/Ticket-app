import React, {
  useEffect,
  useState,
  useImperativeHandle,
  forwardRef,
  useCallback,
} from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Image,
} from "react-native";
import axios from "axios";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import Carousel from "react-native-reanimated-carousel";
import { useVideoPlayer, VideoView } from "expo-video";
import { BASE_URL } from "../../utils/const";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import { Ionicons } from "@expo/vector-icons";
import FavouriteButton from "./FavouriteButton";

// Gán API lấy danh sách banner sự kiện
const BANNER_ENDPOINT = `${BASE_URL}/api/events/public/banners`;

// Định dạng ngày (yyyy-mm-dd => dd.mm.yyyy)
const formatDate = (dateString: string) => {
  const [year, month, day] = dateString.split("-");
  return `${day}.${month}.${year}`;
};

// Kiểu dữ liệu cho Danh mục
// categoryId: Mã danh mục, name: Tên danh mục, description: Mô tả, message: Thông báo (có thể null)
type Category = {
  categoryId: number;
  name: string;
  description: string;
  message: string | null;
};

// Kiểu dữ liệu cho BannerEvent
// eventId: Mã sự kiện, name: Tên sự kiện, description: Mô tả, date: Ngày, time: Giờ, location: Địa điểm, imageUrl: Ảnh, bannerUrl: Video, category: Danh mục
type BannerEvent = {
  eventId: number;
  name: string;
  description: string;
  date: string;
  time: string;
  location: string;
  imageUrl: string;
  bannerUrl: string;
  category: Category;
};

const BannerSection = forwardRef((_, ref) => {
  const navigation = useNavigation<any>();
  const [banners, setBanners] = useState<BannerEvent[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [showVideoIndex, setShowVideoIndex] = useState<number | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);

  // Hàm lấy danh sách banner (phương thức GET)
  const fetchBanners = async () => {
    setLoading(true);
    try {
      const response = await axios.get(BANNER_ENDPOINT);
      setBanners(response.data);
    } catch (error) {
      console.error("Lỗi khi tải danh sách banner:", error);
    } finally {
      setLoading(false);
    }
  };

  // Cho phép HomeScreen gọi fetchBanners thông qua ref
  useImperativeHandle(ref, () => ({
    fetchBanners,
  }));

  // Sử dụng useEffect để gọi fetchBanners (chỉ chạy 1 lần)
  useEffect(() => {
    fetchBanners();
  }, []);

  // Sử dụng useFocusEffect để reset showVideoIndex khi chuyển tab
  useFocusEffect(
    useCallback(() => {
      setShowVideoIndex(null); // Đặt showVideoIndex về null, khi null không hiển thị video nào
      const timer = setTimeout(() => {
        setShowVideoIndex(currentIndex); // Hiển thị video, hiển thị vị trí tại currentIndex
      }, 3000); // Sau 3 giây sẽ chuyển từ hình ảnh qua hiển thị video

      return () => clearTimeout(timer);
    }, [currentIndex])
  );

  useFocusEffect(
    useCallback(() => {
      // Khi vào màn hình BannerSection
      return () => {
        // Khi rời khỏi màn hình BannerSection
        setShowVideoIndex(null); // Ẩn video
        setIsMuted(true); // Tắt tiếng
      };
    }, [])
  );

  // Hàm VideoItem sử dụng hook useVideoPlayer để hiển thị video
  function VideoItem({ uri, muted }: { uri: string; muted: boolean }) {
    const player = useVideoPlayer(uri, (player) => {
      player.loop = true;
      player.play();
      player.muted = muted;
    });
    useEffect(() => {
      player.muted = muted;
    }, [muted]);
    return (
      <VideoView
        style={styles.video}
        player={player}
        allowsFullscreen={false}
        allowsPictureInPicture={false}
      />
    );
  }

  // Hiển thị loading
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#008000" />
      </View>
    );
  }

  // Hiển thị khi không có banner
  if (banners.length === 0) {
    return (
      <View style={styles.noDataContainer}>
        <Text style={styles.noDataText}>Không có banner nào</Text>
      </View>
    );
  }

  // Hiển thị carousel
  return (
    <View style={styles.container}>
      <Carousel
        loop
        width={wp(92)}
        height={hp(27)}
        data={banners}
        scrollAnimationDuration={1000}
        onSnapToItem={(index) => setCurrentIndex(index)}
        renderItem={({ item, index }) => (
          <TouchableOpacity
            activeOpacity={1}
            style={styles.bannerItem}
            onPress={() =>
              navigation.navigate("EventDetails", { eventId: item.eventId })
            }
          >
            <View
              pointerEvents="none"
              style={{ flex: 1, width: "100%", height: "100%" }}
            >
              {showVideoIndex === index ? (
                <VideoItem uri={item.bannerUrl} muted={isMuted} />
              ) : (
                <Image
                  source={{ uri: item.imageUrl }}
                  style={styles.video}
                  resizeMode="cover"
                />
              )}
            </View>
            <FavouriteButton
              eventId={item.eventId}
              size={20}
              style={styles.favouriteButton}
            />
            {showVideoIndex === index && (
              <TouchableOpacity
                style={styles.soundButton}
                onPress={() => setIsMuted((prev) => !prev)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={isMuted ? "volume-mute" : "volume-high"}
                  size={28}
                  color="#fff"
                />
              </TouchableOpacity>
            )}
            <View style={styles.bannerInfo}>
              <Text style={styles.bannerName} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.bannerDetails} numberOfLines={1}>
                {formatDate(item.date)} _ {item.location}
              </Text>
            </View>
          </TouchableOpacity>
        )}
      />

      <View style={styles.pagination}>
        {banners.map((_, idx) => (
          <View
            key={idx}
            style={[
              styles.dot,
              idx === currentIndex ? styles.activeDot : styles.inactiveDot,
            ]}
          />
        ))}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
  },
  loadingContainer: {
    height: hp(27),
    justifyContent: "center",
    alignItems: "center",
  },
  noDataContainer: {
    height: hp(27),
    justifyContent: "center",
    alignItems: "center",
  },
  noDataText: {
    fontSize: hp(2),
    color: "gray",
  },
  bannerItem: {
    width: wp(92),
    height: hp(27),
    justifyContent: "center",
    alignItems: "center",
    borderRadius: wp(4),
    overflow: "hidden",
  },
  video: {
    width: "100%",
    height: "100%",
    backgroundColor: "#000",
  },
  bannerInfo: {
    position: "absolute",
    bottom: hp(1),
    left: wp(2),
    right: wp(2),
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    padding: wp(2),
    borderRadius: wp(2),
  },
  bannerName: {
    fontSize: hp(2),
    fontWeight: "bold",
    color: "#fff",
    marginBottom: hp(0.5),
  },
  bannerDetails: {
    fontSize: hp(1.5),
    color: "#fff",
  },
  pagination: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: hp(1),
  },
  dot: {
    width: wp(2),
    height: wp(2),
    borderRadius: wp(1),
    marginHorizontal: wp(1),
    marginTop: hp(2),
    marginBottom: hp(1),
  },
  activeDot: {
    backgroundColor: "#008000",
  },
  inactiveDot: {
    backgroundColor: "#ccc",
  },
  soundButton: {
    position: "absolute",
    bottom: hp(1.5),
    right: wp(2),
    backgroundColor: "rgba(0,0,0,0.5)",
    borderRadius: 20,
    padding: 6,
    zIndex: 10,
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

export default BannerSection;
