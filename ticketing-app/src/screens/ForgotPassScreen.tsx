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

// Gán Api Quên mật khẩu, Xác thực mã, Đặt lại mật khẩu
const FORGOT_PASSWORD_ENDPOINT = `${BASE_URL}/api/auth/forgot-password`;
const VERIFY_CODE_ENDPOINT = `${BASE_URL}/api/auth/verify-code`;
const RESET_PASSWORD_ENDPOINT = `${BASE_URL}/api/auth/reset-password`;

// Tạo State để lưu giá trị Email, Mã xác thực, Mật khẩu mới người dùng nhập vào
// Trong đó, Step để chuyển qua phần tiếp theo
const ForgotPassScreen = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const [email, setEmail] = useState<string>("");
  const [token, setToken] = useState<string>("");
  const [newPassword, setNewPassword] = useState<string>("");
  const [step, setStep] = useState<number>(1);

  // Tạo hàm handleSendEmail, sử dụng thư viện axios với phương thức POST
  const handleSendEmail = async () => {
    // Kiểm tra ô trống gồm Email
    if (!email) {
      Toast.show({
        type: "error",
        text1: "Lỗi: Vui lòng nhập Email.",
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

    // Logic handleSendEmail (truyền vào 1 biến Email)
    // Hàm Post lấy Email người dùng nhập, rồi gửi tới API Quên mật khẩu
    // Bước thành công (Step 2)
    try {
      const response = await axios.post(FORGOT_PASSWORD_ENDPOINT, {
        email: email,
      });
      console.log("Phản hồi quên mật khẩu:", response.data);
      Toast.show({
        type: "success",
        text1: "Thành công: Mã xác thực đã được gửi qua email",
        position: "top",
        visibilityTime: 4000,
      });
      // Đặt step 2 ở đây, Chỉ khi Email gửi thành công, thì mới chuyển sang Step 2
      setStep(2);

      // Bắt lỗi 403 vì Email sai hoặc không tồn tại
    } catch (error: any) {
      console.error("Quên mật khẩu thất bại", error.response);
      if (error.response && error.response.status === 403) {
        Toast.show({
          type: "error",
          text1: "Thất bại: Email không hợp lệ hoặc không tồn tại",
          position: "top",
          visibilityTime: 4000,
        });
      } else {
        Toast.show({
          type: "error",
          text1: "Thất bại",
          text2: "Không thể gửi mã xác thực. Vui lòng thử lại.",
          position: "top",
          visibilityTime: 4000,
        });
      }
    }
  };

  // Tạo hàm với Logic handleResendEmail (truyền vào 1 biến Email)
  // Hàm Post lấy Email người dùng nhập, rồi gửi tới API Quên mật khẩu
  // Mục đích gửi lại Mã xác thực mà không cần nhập email
  const handleResendEmail = async () => {
    try {
      const response = await axios.post(FORGOT_PASSWORD_ENDPOINT, {
        email: email,
      });
      console.log("Phản hồi gửi lại email:", response.data);
      Toast.show({
        type: "success",
        text1: "Mã xác thực mới đã được gửi qua email",
        position: "top",
        visibilityTime: 4000,
      });
    } catch (error: any) {
      console.error("Gửi lại email thất bại", error.response);
      Toast.show({
        type: "error",
        text1: "Thất bại",
        text2: "Không thể gửi lại mã xác thực. Vui lòng thử lại.",
        position: "top",
        visibilityTime: 4000,
      });
    }
  };

  // Tạo hàm handleVerifyToken
  const handleVerifyToken = async () => {
    // Kiểm tra lỗi để trống mã xác thực
    if (!token) {
      Toast.show({
        type: "error",
        text1: "Lỗi: Vui lòng nhập mã xác thực.",
        position: "top",
        visibilityTime: 4000,
      });
      return;
    }
    // Logic hàm handleVerifyToken sử dụng POST (truyền vào 2 biến Email, Mã xác thực)
    // Bước thành công (Step 3)
    try {
      const response = await axios.post(VERIFY_CODE_ENDPOINT, {
        email: email,
        token: token,
      });
      console.log("Phản hồi xác thực mã:", response.data);
      Toast.show({
        type: "success",
        text1: "Xác thực mã thành công",
        position: "top",
        visibilityTime: 2000,
      });

      // Đặt step 3 ở đây, Chỉ khi Mã xác thực gửi thành công, thì mới chuyển sang Step 3
      setStep(3);
    } catch (error: any) {
      console.error("Xác thực mã thất bại", error.response);
      Toast.show({
        type: "error",
        text1: "Mã xác thực không hợp lệ. Vui lòng kiểm tra lại",
        position: "top",
        visibilityTime: 4000,
      });
    }
  };

  // Tạo hàm handleResetPassword
  const handleResetPassword = async () => {
    // Kiểm tra lỗi để trống ô nhập lại mật khẩu
    if (!newPassword) {
      Toast.show({
        type: "error",
        text1: "Vui lòng nhập mật khẩu mới.",
        position: "top",
        visibilityTime: 4000,
      });
      return;
    }
    // Kiểm tra lỗi để trống ô nhập lại mật khẩu
    if (newPassword.length < 6) {
      Toast.show({
        type: "error",
        text1: "Mật khẩu phải có ít nhất 6 ký tự.",
        position: "top",
        visibilityTime: 4000,
      });
      return;
    }
    // Logic hàm handleResetPassword sử dụng POST (truyền vào 2 biến Email, Mã xác thực)
    // Bước thành công (Step 3)
    try {
      const response = await axios.post(RESET_PASSWORD_ENDPOINT, {
        token: token,
        password: newPassword,
      });
      console.log("Phản hồi đặt lại mật khẩu:", response.data);
      Toast.show({
        type: "success",
        text1: "Đặt lại mật khẩu thành công",
        position: "top",
        visibilityTime: 2000,
        onHide: () => navigation.navigate("LoginScreen"),
      });
    } catch (error: any) {
      console.error("Đặt lại mật khẩu thất bại", error.response);
      Toast.show({
        type: "error",
        text1: "Không thể đặt lại mật khẩu. Vui lòng thử lại.",
        position: "top",
        visibilityTime: 4000,
      });
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {/* Bước 1: Nhập email */}
        <View style={styles.inputContainer}>
          {step === 1 && (
            <>
              {email !== "" && <Text style={styles.label}>Email</Text>}
              <TextInput
                style={styles.input}
                placeholder="Nhập email của bạn"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
              <TouchableOpacity style={styles.button} onPress={handleSendEmail}>
                <Text style={styles.buttonText}>Gửi</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Bước 2: Nhập mã xác thực */}
        <View style={styles.inputContainer}>
          {step === 2 && (
            <>
              {token !== "" && <Text style={styles.label}>Mã xác thực</Text>}
              <TextInput
                style={styles.input}
                placeholder="Nhập mã xác thực từ email"
                value={token}
                onChangeText={setToken}
                keyboardType="numeric"
              />
              <TouchableOpacity
                style={styles.button}
                onPress={handleVerifyToken}
              >
                <Text style={styles.buttonText}>Kiểm tra</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.resendButton}
                onPress={handleResendEmail}
              >
                <Text style={styles.resendText}>Gửi lại</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Bước 3: Nhập mật khẩu mới */}
        <View style={styles.inputContainer}>
          {step === 3 && (
            <>
              {newPassword !== "" && (
                <Text style={styles.label}>Mật khẩu mới</Text>
              )}
              <TextInput
                style={styles.input}
                placeholder="Nhập mật khẩu mới"
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry
              />
              <TouchableOpacity
                style={styles.button}
                onPress={handleResetPassword}
              >
                <Text style={styles.buttonText}>Đặt lại</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Nút quay lại màn đăng nhập */}
        <TouchableOpacity onPress={() => navigation.navigate("LoginScreen")}>
          <Text style={styles.backText}>Quay lại đăng nhập</Text>
        </TouchableOpacity>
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
    marginTop: TabletStyle(hp("5%"), hp("4%")),
    paddingHorizontal: wp("7.5%"),
  },
  inputContainer: {
    position: "relative",
    marginBottom: hp("0.5%"),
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
  button: {
    backgroundColor: "#008000",
    paddingVertical: hp("1.5%"),
    borderRadius: wp("5%"),
    alignItems: "center",
    marginTop: hp("1.5%"),
  },
  buttonText: {
    color: "#fff",
    fontSize: TabletStyle(wp("3%"), wp("4%")),
    fontWeight: "bold",
  },
  resendButton: {
    borderWidth: 2,
    borderColor: "#008000",
    paddingVertical: hp("1.5%"),
    borderRadius: wp("5%"),
    alignItems: "center",
    marginTop: hp("1.5%"),
  },
  resendText: {
    color: "#008000",
    fontSize: TabletStyle(wp("3%"), wp("4%")),
    fontWeight: "bold",
  },
  backText: {
    color: "#008000",
    fontSize: TabletStyle(wp("3%"), wp("4%")),
    fontWeight: "bold",
    textAlign: "center",
    marginTop: hp("1%"),
  },
});

export default ForgotPassScreen;
