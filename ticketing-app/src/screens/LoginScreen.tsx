import React, { useState } from "react";
import {
  View,
  TextInput,
  StyleSheet,
  Text,
  TouchableOpacity,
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

//Biến này sẽ hiển thị thông báo
// console.error("Đăng nhập thất bại", error.response);

// Gán Api Login (Đăng nhập)
const LOGIN_ENDPOINT = `${BASE_URL}/api/auth/login`;

// Tạo hàm để lưu JWT và Tên người Login
const saveLoginData = async (jwt: string, login: string) => {
  try {
    await AsyncStorage.setItem("jwt", jwt);
    await AsyncStorage.setItem("login", login);
  } catch (error) {
    console.error("Không thể lưu dữ liệu đăng nhập vào AsyncStorage:", error);
    throw error;
  }
};

// Tạo State để lưu giá trị Login và Password người dùng nhập vào
const LoginScreen = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const [login, setLogin] = useState<string>("");
  const [password, setPassword] = useState<string>("");

  // Tạo hàm handleLogin, sử dụng thư viện axios với phương thức POST (truyền vào 2 biến "login","password")
  const handleLogin = async () => {
    // Kiểm tra định dạng gồm: Để trống ô "email", "password"
    if (!login) {
      Toast.show({
        type: "error",
        text1: "Lỗi: Vui lòng nhập Email.",
        position: "top",
        visibilityTime: 4000,
      });
      return;
    }
    if (!password) {
      Toast.show({
        type: "error",
        text1: "Lỗi: Vui lòng nhập Mật khẩu.",
        position: "top",
        visibilityTime: 4000,
      });
      return;
    }

    // Logic Đăng nhập
    try {
      const response = await axios.post(LOGIN_ENDPOINT, {
        login: login,
        password: password,
      });
      const jwt = response.data.jwt;
      await saveLoginData(jwt, login);

      Toast.show({
        type: "success",
        text1: `Đăng nhập thành công: Chào mừng, ${login}`,
        position: "top",
        visibilityTime: 2000,
        onHide: () => navigation.navigate("HomeScreen"),
      });
    } catch (error: any) {
      console.error("Đăng nhập thất bại", error.response);
      Toast.show({
        type: "error",
        text1:
          "Đăng nhập thất bại: Vui lòng kiểm tra lại Tên đăng nhập và Mật khẩu.",
        position: "top",
        visibilityTime: 4000,
      });
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {/* Ô email */}
        <View style={styles.inputContainer}>
          {login !== "" && <Text style={styles.label}>Email</Text>}
          <TextInput
            style={styles.input}
            placeholder={"Email"}
            value={login}
            onChangeText={setLogin}
            autoCapitalize="none"
            keyboardType="email-address"
          />
        </View>

        {/* Ô mật khẩu */}
        <View style={styles.inputContainer}>
          {password !== "" && <Text style={styles.label}>Mật khẩu</Text>}
          <TextInput
            style={styles.input}
            placeholder={"Mật khẩu"}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
        </View>

        {/* Liên kết Quên mật khẩu */}
        <TouchableOpacity>
          <Text
            style={styles.forgotText}
            onPress={() => navigation.navigate("ForgotPassScreen")}
          >
            Quên mật khẩu?
          </Text>
        </TouchableOpacity>

        {/* Nút Đăng nhập */}
        <TouchableOpacity style={styles.buttonSignIn} onPress={handleLogin}>
          <Text style={styles.buttonSignInText}>Đăng nhập</Text>
        </TouchableOpacity>

        {/* Nút Tạo tài khoản */}
        <Text style={styles.termsText}>
          Chưa có tài khoản?{" "}
          <Text
            style={styles.registerLink}
            onPress={() => navigation.navigate("RegisterScreen")}
          >
            Tạo tài khoản
          </Text>
        </Text>

        {/* Liên kết thỏa thuận người dùng và chính sách bảo mật */}
        <Text style={styles.termsText}>
          Bằng việc mua hàng hoặc đăng nhập, bạn đồng ý với{" "}
          <Text style={styles.link}>thỏa thuận người dùng</Text> và thừa nhận{" "}
          <Text style={styles.link}>chính sách bảo mật</Text> của chúng tôi.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  content: {
    marginTop: hp("6%"),
    paddingHorizontal: wp("8%"),
  },
  inputContainer: {
    position: "relative",
    marginBottom: hp("1.5%"),
  },
  label: {
    position: "absolute",
    top: TabletStyle(-hp("1.3%"), -hp("0.8%")),
    left: wp("3%"),
    backgroundColor: "#fff",
    paddingHorizontal: wp("0.8%"),
    fontSize: wp("2.5%"),
    color: "#333",
    zIndex: 1,
  },
  input: {
    height: hp("5.5%"),
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: wp("5%"),
    paddingHorizontal: wp("3%"),
    marginBottom: hp("1.5%"),
    fontSize: TabletStyle(wp("2.5%"), wp("3%")),
  },
  forgotText: {
    color: "#007BFF",
    textAlign: "right",
    marginBottom: hp("2.5%"),
    fontSize: TabletStyle(wp("2.5%"), wp("3%")),
  },
  buttonSignIn: {
    backgroundColor: "#008000",
    paddingVertical: hp("1.5%"),
    borderRadius: wp("6%"),
    alignItems: "center",
  },
  buttonSignInText: {
    color: "#fff",
    fontSize: TabletStyle(wp("3%"), wp("4%")),
    fontWeight: "bold",
  },
  registerText: {
    textAlign: "center",
    marginVertical: hp("1.5%"),
  },
  registerLink: {
    color: "#007BFF",
    fontWeight: "bold",
  },
  termsText: {
    textAlign: "center",
    fontSize: TabletStyle(wp("2.5%"), wp("3%")),
    color: "#666",
    paddingHorizontal: wp("1.5%"),
    paddingTop: hp("2%"),
  },
  link: {
    color: "#007BFF",
  },
});

export default LoginScreen;
