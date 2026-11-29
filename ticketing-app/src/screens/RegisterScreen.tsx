import React, { useState } from "react";
import {
  View,
  TextInput,
  StyleSheet,
  Text,
  TouchableOpacity,
} from "react-native";
import axios from "axios";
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
// console.log('Đăng ký thành công', response.data);
// console.error('Đăng ký thất bại', error.response);

// Gán Api Đăng ký (Tạo tài khoản)
const REGISTER_ENDPOINT = `${BASE_URL}/api/register`;

// Tạo State để lưu giá trị Tên đăng nhập, Mật khẩu, Email, Họ tên, Số điện thoại, Địa chỉ
// người dùng nhập vào
const RegisterScreen = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [fullName, setFullName] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [address, setAddress] = useState<string>("");

  // Gán mặc đinh role là "User"
  const role = "user";

  // Tạo hàm handleRegister, sử dụng thư viện axios với phương thức POST
  // (truyền vào 7 biến Tên đăng nhập, Mật khẩu, Email, Họ tên, Số điện thoại, Địa chỉ, Vai trò)
  const handleRegister = async () => {
    // Kiểm tra định dạng gồm: Để trống ô "Tên đăng nhập, Mật khẩu, Email, Họ tên, Số điện thoại, Địa chỉ"
    if (!username) {
      Toast.show({
        type: "error",
        text1: "Lỗi: Vui lòng nhập Tên đăng nhập.",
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
    if (!email) {
      Toast.show({
        type: "error",
        text1: "Lỗi: Vui lòng nhập Email.",
        position: "top",
        visibilityTime: 4000,
      });
      return;
    }
    if (!fullName) {
      Toast.show({
        type: "error",
        text1: "Lỗi: Vui lòng nhập Họ tên.",
        position: "top",
        visibilityTime: 4000,
      });
      return;
    }
    if (!phone) {
      Toast.show({
        type: "error",
        text1: "Lỗi: Vui lòng nhập Số điện thoại.",
        position: "top",
        visibilityTime: 4000,
      });
      return;
    }
    if (!address) {
      Toast.show({
        type: "error",
        text1: "Lỗi: Vui lòng nhập Địa chỉ.",
        position: "top",
        visibilityTime: 4000,
      });
      return;
    }

    // Kiểm tra định dạng email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Toast.show({
        type: "error",
        text1: "Lỗi: Email không đúng định dạng.",
        position: "top",
        visibilityTime: 4000,
      });
      return;
    }
    // Kiểm tra định dạng số điện thoại có bắt đầu bằng 0 và có đủ 10 chữ số
    const phoneRegex = /^0\d{9}$/;
    if (!phoneRegex.test(phone)) {
      Toast.show({
        type: "error",
        text1: "Lỗi: ",
        text2: "Số điện thoại phải bắt đầu bằng số 0 và có đủ 10 chữ số.",
        position: "top",
        visibilityTime: 4000,
      });
      return;
    }

    // Logic Đăng ký (Tạo tài khoản)
    try {
      const response = await axios.post(REGISTER_ENDPOINT, {
        username: username,
        password: password,
        email: email,
        role: role,
        fullName: fullName,
        phone: phone,
        address: address,
      });
      console.log("Đăng ký thành công", response.data);

      Toast.show({
        type: "success",
        text1: "Đăng ký thành công",
        position: "top",
        visibilityTime: 2000,
        onHide: () => navigation.navigate("LoginScreen"),
      });

      // Bắt lỗi Đăng ký gồm:
      // Lỗi 400: Tên đăng nhập đã tồn tại, Email đã tồn tại
      // Lỗi 403: Mật khẩu phải có ít nhất 6 ký tự
    } catch (error: any) {
      console.error("Đăng ký thất bại", error.response);
      if (error.response) {
        const { status, data } = error.response;
        if (status === 400) {
          if (data.error === "Tên đăng nhập đã tồn tại") {
            Toast.show({
              type: "error",
              text1: "Đăng ký thất bại",
              text2: "Tên đăng nhập đã tồn tại. Vui lòng chọn tên khác.",
              position: "top",
              visibilityTime: 3000,
            });
          } else if (data.error === "Email đã tồn tại") {
            Toast.show({
              type: "error",
              text1: "Đăng ký thất bại",
              text2: "Email đã tồn tại. Vui lòng chọn email khác.",
              position: "top",
              visibilityTime: 3000,
            });
          }
        } else if (status === 403) {
          Toast.show({
            type: "error",
            text1: "Đăng ký thất bại",
            text2: "Mật khẩu phải có ít nhất 6 ký tự",
            position: "top",
            visibilityTime: 3000,
          });
        }
      } else {
        Toast.show({
          type: "error",
          text1: "Đăng ký thất bại",
          text2: "Không thể kết nối đến máy chủ. Vui lòng thử lại.",
          position: "top",
          visibilityTime: 3000,
        });
      }
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.row}>
          {/* Ô Tên đăng nhập */}
          <View style={styles.inputWrapper}>
            {username !== "" && <Text style={styles.label}>Tên đăng nhập</Text>}
            <TextInput
              placeholder="Tên đăng nhập"
              value={username}
              onChangeText={setUsername}
              style={[styles.input, styles.halfInput]}
              autoCapitalize="none"
            />
          </View>

          {/* Ô Mật khẩu */}
          <View style={styles.inputWrapper}>
            {password !== "" && <Text style={styles.label}>Mật khẩu</Text>}
            <TextInput
              placeholder="Mật khẩu"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              style={[styles.input, styles.halfInput]}
            />
          </View>
        </View>

        {/* Ô email */}
        <View style={styles.inputContainer}>
          {email !== "" && <Text style={styles.label}>Email</Text>}
          <TextInput
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            style={styles.input}
            autoCapitalize="none"
          />
        </View>

        {/* Ô Họ tên */}
        <View style={styles.row}>
          <View style={styles.inputWrapper}>
            {fullName !== "" && <Text style={styles.label}>Họ tên</Text>}
            <TextInput
              placeholder="Họ tên"
              value={fullName}
              onChangeText={setFullName}
              style={[styles.input, styles.halfInput]}
            />
          </View>

          {/* Ô Số điện thoại */}
          <View style={styles.inputWrapper}>
            {phone !== "" && <Text style={styles.label}>Số điện thoại</Text>}
            <TextInput
              placeholder="Số điện thoại"
              value={phone}
              onChangeText={setPhone}
              style={[styles.input, styles.halfInput]}
              keyboardType="phone-pad"
            />
          </View>
        </View>

        {/* Ô Địa chỉ */}
        <View style={styles.inputContainer}>
          {address !== "" && <Text style={styles.label}>Địa chỉ</Text>}
          <TextInput
            placeholder="Địa chỉ"
            value={address}
            onChangeText={setAddress}
            style={styles.input}
          />
        </View>

        {/* Nút Đăng ký */}
        <TouchableOpacity
          style={styles.buttonRegister}
          onPress={handleRegister}
        >
          <Text style={styles.buttonRegisterText}>Đăng ký</Text>
        </TouchableOpacity>

        {/* Liên kết Đăng nhập */}
        <Text style={styles.termsText}>
          Đã có tài khoản Tickvivo?{" "}
          <Text
            style={styles.loginLink}
            onPress={() => navigation.navigate("LoginScreen")}
          >
            Đăng nhập
          </Text>
        </Text>

        {/* Liên kết thỏa thuận người dùng và chính sách bảo mật */}
        <Text style={styles.termsText}>
          Bằng việc tạo tài khoản, bạn đồng ý với{" "}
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
    paddingHorizontal: TabletStyle(wp("7%"), wp("5%")),
  },
  content: {
    marginTop: TabletStyle(hp("5%"), hp("4%")),
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  inputWrapper: {
    position: "relative",
    width: "48%",
    marginBottom: wp("1.5%"),
  },
  inputContainer: {
    position: "relative",
    marginBottom: wp("1.5%"),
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
  halfInput: {
    width: "100%",
  },
  buttonRegister: {
    backgroundColor: "#008000",
    paddingVertical: hp("1.8%"),
    borderRadius: wp("5%"),
    alignItems: "center",
  },
  buttonRegisterText: {
    color: "#fff",
    fontSize: TabletStyle(wp("3%"), wp("4%")),
    fontWeight: "bold",
  },
  loginText: {
    textAlign: "center",
    marginVertical: hp("1.5%"),
  },
  loginLink: {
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

export default RegisterScreen;
