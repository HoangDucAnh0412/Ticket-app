import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Toast from "react-native-toast-message";
import {
  useNavigation,
  NavigationProp,
  useFocusEffect,
} from "@react-navigation/native";
import { RootStackParamList } from "../../types/route";
import { BASE_URL } from "../../utils/const";
import { Ionicons } from "@expo/vector-icons";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import { TabletStyle } from "../../utils/TabletStyle";

// Gắn Api cho Hồ sơ, Đăng xuất
const PROFILE_ENDPOINT = `${BASE_URL}/api/users/profile`;
const LOGOUT_ENDPOINT = `${BASE_URL}/api/auth/logout`;

// Định nghĩa kiểu dữ liệu cho Hồ sơ
type ProfileData = {
  username: string; // Tên đăng nhập
  email: string; // Email
  fullName: string; // Họ tên
  phone: string; // Số điện thoại
  address: string; // Địa chỉ
};

// Tạo State để lưu giá trị Hồ sơ với 5 biến (username, email, fullName, phone, address),
// Với 2 kiểu dữ liệu: ProfileData, Null
// Trong đó, Có dữ liệu từ API hiển thị ProfileData với 5 biến, Không có hoặc chưa Đăng nhập thì trả về Null

// Nếu isLoggedIn là false, hiển thị giao diện yêu cầu đăng nhập
// Nếu isLoggedIn là true, hiển thị giao diện hồ sơ với thông tin người dùng

// isLoggedIn: false (mặc định chưa đăng nhập)
const ProfileScreen = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);

  // Hàm kiểm tra và lấy JWT từ AsyncStorage
  const checkJwt = async () => {
    try {
      const jwt = await AsyncStorage.getItem("jwt");
      return jwt;
    } catch (error) {
      console.error("Không thể lấy JWT từ AsyncStorage:", error);
      return null;
    }
  };

  // Hàm handleSignOut xử lý logic Đăng Xuất, sử dụng thư viện axios với phương thức POST
  // truyền vào biến Rỗng với Header (Authorization: Bearer <jwt>)
  const handleSignOut = async () => {
    try {
      const jwt = await checkJwt();
      if (!jwt) {
        throw new Error("Không tìm thấy JWT");
      }

      await axios.post(
        LOGOUT_ENDPOINT,
        {},
        {
          headers: {
            Authorization: `Bearer ${jwt}`,
          },
        }
      );

      // Sau khi gửi xong, Xóa các key "jwt" và "login" trong AsyncStorage.
      await AsyncStorage.removeItem("jwt");
      await AsyncStorage.removeItem("login");

      // Rồi cập nhật trạng thái:
      // + Đặt trạng thái đăng nhập về false.
      // + Xóa thông tin hồ sơ.
      setIsLoggedIn(false);
      setProfile(null);

      Toast.show({
        type: "success",
        text1: "Thành công: Đã đăng xuất",
        position: "top",
        visibilityTime: 2000,
      });
    } catch (error: any) {
      console.error("Đăng xuất thất bại:", error.response || error.message);
      Toast.show({
        type: "error",
        text1: "Đăng xuất thất bại",
        position: "top",
        visibilityTime: 4000,
      });
    }
  };

  // Bước 1: Khi click vào Hồ sơ sẽ hiển thị loading (kiểu true)
  // Bước 2: Kiểm tra có JWT không, Có thì trả về True, ngược lại
  // Bước 3: Cho initialize là rỗng -> Chỉ chạy 1 lần
  useEffect(() => {
    const initialize = async () => {
      const jwt = await checkJwt();
      if (jwt) {
        setIsLoggedIn(true);
        await fetchProfile(jwt);
      } else {
        setIsLoggedIn(false);
      }
      setLoading(false);
    };

    initialize();
  }, []);

  // Làm mới dữ liệu hồ sơ mỗi khi màn hình được chuyển từ Chỉnh sửa Hồ sơ -> Hồ sơ
  // Mục đích, khi chỉnh sửa Hồ sơ thay đổi, sẽ cập nhật lại Hồ sơ theo
  useFocusEffect(
    React.useCallback(() => {
      const refreshProfile = async () => {
        const jwt = await checkJwt();
        if (jwt && isLoggedIn) {
          setLoading(true);
          await fetchProfile(jwt);
          setLoading(false);
        }
      };

      refreshProfile();
    }, [isLoggedIn])
  );

  // Tạo hàm fetchProfile để lấy thông tin Hồ sơ, sử dụng thư viện axios với phương thức GET
  // (truyền vào 1 biến "JWT") với Header (Authorization: Bearer <jwt>)
  const fetchProfile = async (jwt: string) => {
    try {
      const response = await axios.get<ProfileData>(PROFILE_ENDPOINT, {
        headers: {
          Authorization: `Bearer ${jwt}`,
        },
      });
      setProfile(response.data);
    } catch (error: any) {
      console.error(
        "Không thể lấy thông tin hồ sơ",
        error.response || error.message
      );
      Toast.show({
        type: "error",
        text1: "Thất bại",
        text2: "Không thể tải dữ liệu hồ sơ.",
        position: "top",
        visibilityTime: 4000,
      });
    }
  };

  // Hàm renderInitials, lấy chữ cái đầu tiên của họ tên để hiển thị trong avatar
  // Nếu không có họ tên thì trả về chữ U
  const renderInitials = () => {
    if (!profile?.fullName) return "Khách";
    return profile.fullName.charAt(0).toUpperCase();
  };

  // Hiển thị loading
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#008000" />
      </View>
    );
  }

  // Nếu chưa đăng nhập, hiển thị nút Đăng nhập
  if (!isLoggedIn) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Hồ sơ của tôi</Text>
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{renderInitials()}</Text>
          </View>
        </View>
        <Text style={styles.errorText}>
          Vui lòng đăng nhập để xem hồ sơ của bạn.
        </Text>
        <TouchableOpacity
          style={styles.signInButton}
          onPress={() => navigation.navigate("LoginScreen")}
        >
          <Text style={styles.signInText}>Đăng nhập</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Nếu đã đăng nhập, hiển thị thông tin hồ sơ, nút Chỉnh sửa Hồ sơ và nút Đăng xuất
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Hồ sơ của tôi</Text>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{renderInitials()}</Text>
        </View>
        <Text style={styles.name}>{profile?.fullName}</Text>
        <Text style={styles.role}>{profile?.email}</Text>
      </View>

      <View style={styles.menu}>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => navigation.navigate("EditProfileScreen")}
        >
          <View style={styles.menuLeft}>
            <Ionicons name="person-outline" size={20} color="#333" />
            <Text style={styles.menuText}>Chỉnh sửa hồ sơ</Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => navigation.navigate("MyTicketsScreen")}
        >
          <View style={styles.menuLeft}>
            <Ionicons name="ticket-outline" size={20} color="#333" />
            <Text style={styles.menuText}>Vé của tôi</Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => navigation.navigate("UserAgreementScreen")}
        >
          <View style={styles.menuLeft}>
            <Ionicons name="document-text-outline" size={20} color="#333" />
            <Text style={styles.menuText}>Thỏa thuận người dùng</Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => navigation.navigate("PrivacyNoticeScreen")}
        >
          <View style={styles.menuLeft}>
            <Ionicons name="shield-checkmark-outline" size={20} color="#333" />
            <Text style={styles.menuText}>Chính sách bảo mật</Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={handleSignOut}>
          <View style={styles.menuLeft}>
            <Ionicons name="log-out-outline" size={20} color="#000000" />
            <Text style={[styles.menuText]}>Đăng xuất</Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    padding: wp("5%"),
  },
  title: {
    fontSize: TabletStyle(wp("5%"), wp("7%")),
    fontWeight: "bold",
    color: "#000",
    textAlign: "center",
    marginBottom: hp("2.5%"),
    marginTop: hp("6%"),
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    fontSize: TabletStyle(wp("4%"), wp("4%")),
    color: "red",
    textAlign: "center",
    marginTop: hp("2%"),
  },
  signInButton: {
    borderWidth: 2,
    borderColor: "#008000",
    paddingVertical: hp("1.8%"),
    borderRadius: wp("5%"),
    alignItems: "center",
    marginTop: hp("3%"),
  },
  signInText: {
    color: "#008000",
    fontSize: TabletStyle(wp("3%"), wp("4%")),
    fontWeight: "bold",
  },

  header: {
    alignItems: "center",
    marginBottom: hp("3%"),
  },
  avatar: {
    backgroundColor: "#008000",
    width: wp("27%"),
    height: wp("27%"),
    borderRadius: wp("13.5%"),
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: wp("9%"),
    color: "#fff",
    fontWeight: "bold",
  },
  name: {
    marginTop: hp("1.5%"),
    fontSize: TabletStyle(wp("3%"), wp("4%")),
    fontWeight: "bold",
    color: "#333",
  },
  role: {
    fontSize: TabletStyle(wp("3%"), wp("3.5%")),
    color: "#8E8E8E",
  },
  menu: {
    paddingHorizontal: wp("5%"),
  },
  menuLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: wp("4%"),
  },
  menuItem: {
    backgroundColor: "#fff",
    borderRadius: wp("3%"),
    paddingVertical: hp("2%"),
    paddingHorizontal: wp("5%"),
    marginBottom: hp("1.5%"),
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    elevation: 2,
  },
  menuText: {
    fontSize: TabletStyle(wp("3%"), wp("4%")),
    color: "#333",
  },
  arrow: {
    fontSize: TabletStyle(wp("3%"), wp("5%")),
    color: "#888",
  },
});

export default ProfileScreen;
