import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
} from "react-native";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Toast from "react-native-toast-message";
import { useNavigation, NavigationProp } from "@react-navigation/native";
import { RootStackParamList } from "../../types/route";
import { BASE_URL } from "../../utils/const";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import { TabletStyle } from "../../utils/TabletStyle";

// Định nghĩa kiểu dữ liệu cho Hồ sơ
type ProfileData = {
  fullName: string; // Họ và tên
  phone: string; // Số điện thoại
  address: string; // Địa chỉ
  email: string; // Email
};

// Gắn Api cho Hồ sơ
const PROFILE_ENDPOINT = `${BASE_URL}/api/users/profile`;

const EditProfileScreen = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();

  // Tạo State để lưu giá trị Hồ sơ với 4 biến (email, fullName, phone, address)
  // Với 2 kiểu dữ liệu: ProfileData, chuỗi Rỗng (String)

  // setUpdating(true) - thông tin hồ sơ ĐANG trong quá trình thay đổi
  // setUpdating(false) - thông tin hồ sơ KHÔNG thay đổi
  const [profile, setProfile] = useState<ProfileData>({
    fullName: "",
    phone: "",
    address: "",
    email: "",
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [updating, setUpdating] = useState<boolean>(false);

  // Hàm lấy JWT từ AsyncStorage
  const checkJwt = async () => {
    try {
      const jwt = await AsyncStorage.getItem("jwt");
      return jwt;
    } catch (error) {
      console.error("Không thể lấy JWT từ AsyncStorage:", error);
      return null;
    }
  };

  // Hàm handleUpdateProfile Cập nhật thông tin hồ sơ ĐÃ THAY ĐỔI
  const handleUpdateProfile = async () => {
    setUpdating(true);
    const jwt = await checkJwt();
    if (!jwt) {
      Toast.show({
        type: "error",
        text1: "Lỗi",
        text2: "Bạn cần đăng nhập để cập nhật hồ sơ.",
        position: "top",
        visibilityTime: 4000,
      });
      setUpdating(false);
      return;
    }

    // Logic hàm handleUpdateProfile để cập nhật thông tin Hồ sơ, sử dụng thư viện axios với phương thức PUT
    // (truyền vào 4 biến "fullName","phone","address","email")
    // Với Header (Authorization: Bearer <jwt>), "Content-Type": "application/json"
    try {
      await axios.put(
        PROFILE_ENDPOINT,
        {
          fullName: profile.fullName,
          phone: profile.phone,
          address: profile.address,
          email: profile.email,
        },
        {
          headers: {
            Authorization: `Bearer ${jwt}`,
            "Content-Type": "application/json",
          },
        }
      );
      Toast.show({
        type: "success",
        text1: "Thành công",
        text2: "Cập nhật hồ sơ thành công!",
        position: "top",
        visibilityTime: 2000,
      });

      // Sau khi cập nhật thành công, Quay lại ProfileScreen
      // Mục đích, để hàm useFocusEffect (bên Profile) bắt được sự kiện "BACK" và chạy Callback
      // (Chỉnh sửa Hồ sơ - Quay lại trang Hồ sơ)
      navigation.goBack();
    } catch (error: any) {
      console.error(
        "Không thể cập nhật hồ sơ",
        error.response || error.message
      );
      Toast.show({
        type: "error",
        text1: "Thất bại",
        text2: "Không thể cập nhật hồ sơ.",
        position: "top",
        visibilityTime: 4000,
      });
    } finally {
      setUpdating(false);
    }
  };

  // Lấy thông tin hồ sơ khi click vào Chỉnh sửa Hồ sơ
  useEffect(() => {
    const initialize = async () => {
      const jwt = await checkJwt();
      if (jwt) {
        await fetchProfile(jwt);
      } else {
        setLoading(false);
        Toast.show({
          type: "error",
          text1: "Lỗi",
          text2: "Vui lòng đăng nhập để chỉnh sửa hồ sơ.",
          position: "top",
          visibilityTime: 4000,
        });
      }
    };

    initialize();
  }, []);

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
    } finally {
      setLoading(false);
    }
  };

  // Hiển thị loading khi đang lấy dữ liệu
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#008000" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Chỉnh sửa hồ sơ</Text>

      <View style={styles.form}>
        <Text style={styles.label}>Họ và tên</Text>
        <TextInput
          style={styles.input}
          value={profile.fullName}
          onChangeText={(text) => setProfile({ ...profile, fullName: text })}
          placeholder="Nhập họ và tên của bạn"
        />

        <Text style={styles.label}>Số điện thoại</Text>
        <TextInput
          style={styles.input}
          value={profile.phone}
          onChangeText={(text) => setProfile({ ...profile, phone: text })}
          placeholder="Nhập số điện thoại của bạn"
          keyboardType="phone-pad"
        />

        <Text style={styles.label}>Địa chỉ</Text>
        <TextInput
          style={styles.input}
          value={profile.address}
          onChangeText={(text) => setProfile({ ...profile, address: text })}
          placeholder="Nhập địa chỉ của bạn"
        />

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          value={profile.email}
          onChangeText={(text) => setProfile({ ...profile, email: text })}
          placeholder="Nhập email của bạn"
          keyboardType="email-address"
        />

        <TouchableOpacity
          style={[styles.updateButton, updating && styles.disabledButton]}
          onPress={handleUpdateProfile}
          disabled={updating}
        >
          {updating ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.updateButtonText}>Cập nhật</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    paddingHorizontal: wp("5%"),
    paddingVertical: hp("2%"),
  },
  title: {
    fontSize: TabletStyle(wp("5%"), wp("7%")),
    fontWeight: "bold",
    color: "#000",
    textAlign: "center",
    marginBottom: hp("3%"),
    marginTop: hp("5%"),
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  form: {
    marginTop: hp("2%"),
  },
  label: {
    fontSize: TabletStyle(wp("3%"), wp("4%")),
    color: "#333",
    marginBottom: hp("1%"),
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: wp("2%"),
    paddingHorizontal: wp("3%"),
    fontSize: TabletStyle(wp("3%"), wp("4%")),
    marginBottom: hp("2%"),
    backgroundColor: "#f9f9f9",
  },
  updateButton: {
    backgroundColor: "#008000",
    paddingVertical: hp("1.8%"),
    borderRadius: wp("5%"),
    alignItems: "center",
    marginTop: hp("3%"),
  },
  disabledButton: {
    backgroundColor: "#cccccc",
  },
  updateButtonText: {
    color: "#fff",
    fontSize: TabletStyle(wp("3%"), wp("4%")),
    fontWeight: "bold",
  },
});

export default EditProfileScreen;
