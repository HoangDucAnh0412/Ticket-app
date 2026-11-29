import React, { useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useNavigation, NavigationProp } from "@react-navigation/native";
import { OPENSANS_REGULAR } from "../../utils/const";
import { RootStackParamList } from "../../types/route";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Toast from "react-native-toast-message";

// Hàm giải mã phần payload của JWT
const decodeJwtPayload = (jwt: string) => {
  try {
    const payload = jwt.split(".")[1]; // Lấy phần payload (phần thứ 2 của JWT)
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/"); // Chuyển base64url thành base64
    const decoded = JSON.parse(atob(base64)); // Giải mã base64 và parse JSON
    return decoded;
  } catch (error) {
    console.error("Error decoding JWT:", error);
    return null;
  }
};

// Hàm kiểm tra JWT có hết hạn không
// Hết hạn trả về True, còn hạn trả về False
const isJwtExpired = (jwt: string) => {
  const payload = decodeJwtPayload(jwt);
  if (!payload || !payload.exp) {
    return true; // Nếu không giải mã được hoặc không có trường exp, coi như hết hạn
  }
  const currentTime = Math.floor(Date.now() / 1000); // Thời gian hiện tại (chuyển mili-giây thành giây) vì Exp lưu dưới dạng giây
  return payload.exp < currentTime; // Trả về true nếu JWT đã hết hạn
};

const OpenScreen = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();

  // Hàm kiểm tra JWT khi mở ứng dụng
  // Nêú có jwt chuyển sang HomeScreen
  // Không có hay Hết hạn jwt chuyển sang WelcomeScreen
  useEffect(() => {
    const checkJwt = async () => {
      try {
        const jwt = await AsyncStorage.getItem("jwt");
        if (jwt) {
          if (isJwtExpired(jwt)) {
            // Nếu JWT hết hạn, hiển thị toast và chuyển hướng đến WelcomeScreen
            Toast.show({
              type: "error",
              text1: "Hết hạn đăng nhập",
              text2: "Hết hạn đăng nhập, cần đăng nhập lại",
              visibilityTime: 3000,
              onHide: () => {
                navigation.reset({
                  // Tất cả các màn hình trước đó trong stack sẽ bị xóa
                  index: 0, // Không thể quay lại màn hình trước đó.
                  routes: [{ name: "WelcomeScreen" }],
                });
              },
            });
          } else {
            // Nếu JWT còn hạn, chuyển hướng đến HomeScreen
            setTimeout(() => {
              navigation.reset({
                index: 0,
                routes: [{ name: "HomeScreen" }],
              });
            }, 4000);
          }
        } else {
          // Nếu không có JWT, chuyển hướng đến WelcomeScreen
          setTimeout(() => {
            navigation.navigate("WelcomeScreen");
          }, 4000);
        }
      } catch (error) {
        console.error("Error checking JWT:", error);
        // Trong trường hợp lỗi, chuyển hướng đến WelcomeScreen
        setTimeout(() => {
          navigation.navigate("WelcomeScreen");
        }, 4000);
      }
    };

    checkJwt();
  }, [navigation]);

  return (
    <View style={styles.container}>
      <Text style={styles.text}>
        <Text style={styles.blackText}>Tick</Text>
        <Text style={styles.greenText}>vi</Text>
        <Text style={styles.blackText}>vo</Text>
      </Text>
      <Toast />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
    fontFamily: OPENSANS_REGULAR,
  },
  text: {
    fontSize: wp("12%"),
    fontWeight: "bold",
  },
  blackText: {
    color: "#000000",
  },
  greenText: {
    color: "#02BF3E",
  },
});

export default OpenScreen;
