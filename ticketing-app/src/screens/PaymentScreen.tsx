import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Linking,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import axios from "axios";
import { BASE_URL } from "../../utils/const";
import Ionicons from "react-native-vector-icons/Ionicons";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { TicketService } from "../services/TicketService";
import Toast from "react-native-toast-message";

const EVENT_DETAILS_ENDPOINT = (eventId: number) =>
  `${BASE_URL}/api/events/public/${eventId}`;
const PROFILE_ENDPOINT = `${BASE_URL}/api/users/profile`;

const PaymentScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation();
  const { eventId, selectedTickets, total, transactionId, ttl, ttlStartTime } =
    route.params;
  const [event, setEvent] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<string>("");
  const [editProfile, setEditProfile] = useState({
    fullName: "",
    phone: "",
    email: "",
  });
  const [updating, setUpdating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [eventRes, profileRes] = await Promise.all([
          axios.get(EVENT_DETAILS_ENDPOINT(eventId)),
          (async () => {
            const token = await AsyncStorage.getItem("jwt");
            return axios.get(PROFILE_ENDPOINT, {
              headers: { Authorization: `Bearer ${token}` },
            });
          })(),
        ]);
        setEvent(eventRes.data);
        setProfile(profileRes.data);
        setEditProfile({
          fullName: profileRes.data.fullName || "",
          phone: profileRes.data.phone || "",
          email: profileRes.data.email || "",
        });
      } catch (err: any) {
        setError("Không thể tải dữ liệu. Vui lòng thử lại.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [eventId]);

  // Khởi tạo và tính toán thời gian còn lại dựa trên thời gian thực
  useEffect(() => {
    if (ttl && ttlStartTime) {
      const calculateRemainingTime = () => {
        const elapsedSeconds = Math.floor((Date.now() - ttlStartTime) / 1000);
        const remaining = Math.max(0, ttl - elapsedSeconds);
        setTimeLeft(remaining);
        return remaining;
      };

      // Tính toán ban đầu
      const initialTime = calculateRemainingTime();
      console.log(
        `Thời gian khởi tạo: ${ttl}s, đã trôi qua: ${Math.floor(
          (Date.now() - ttlStartTime) / 1000
        )}s, còn lại: ${initialTime}s`
      );

      // Nếu còn thời gian, bắt đầu đếm ngược
      if (initialTime > 0) {
        const interval = setInterval(() => {
          const remaining = calculateRemainingTime();
          if (remaining <= 0) {
            clearInterval(interval);
          }
        }, 1000);

        return () => clearInterval(interval);
      }
    } else if (ttl) {
      // Dự phòng nếu không có ttlStartTime
      setTimeLeft(ttl);
      const interval = setInterval(() => {
        setTimeLeft((prev) => (prev && prev > 0 ? prev - 1 : 0));
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [ttl, ttlStartTime]);

  const handleUpdateProfile = async () => {
    setUpdating(true);
    const jwt = await AsyncStorage.getItem("jwt");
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
    try {
      await axios.put(
        PROFILE_ENDPOINT,
        {
          fullName: editProfile.fullName,
          phone: editProfile.phone,
          email: editProfile.email,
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
      setProfile((prev: any) => ({ ...prev, ...editProfile }));
      setIsEditing(false);
    } catch (error: any) {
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

  const handlePayment = async () => {
    try {
      const resp = await TicketService.purchaseTickets(transactionId);
      if (resp && resp.paymentUrl) {
        navigation.navigate("WebviewScreen", { url: resp.paymentUrl });
      } else {
        alert("Không nhận được link thanh toán từ hệ thống!");
      }
    } catch (err: any) {
      alert(
        "Có lỗi khi thanh toán: " + (err.response?.data?.message || err.message)
      );
    }
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds < 10 ? "0" : ""}${remainingSeconds}`;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#008000" />
      </View>
    );
  }
  if (error || !event || !profile) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={{ color: "red" }}>{error || "Lỗi dữ liệu!"}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.eventInfoBox}>
        <Image source={{ uri: event.imageUrl }} style={styles.eventImage} />
        <Text style={styles.eventLocation}>{event.location}</Text>
        <Text style={styles.eventName}>{event.name}</Text>
        <View style={styles.dateTimeRow}>
          <Ionicons
            name="calendar-outline"
            size={16}
            color="#555"
            style={{ marginRight: 6 }}
          />
          <Text style={styles.eventDateTime}>
            {event.time}, {event.date}
          </Text>
        </View>
      </View>
      {timeLeft !== null && timeLeft > 0 && (
        <View style={styles.countdownContainer}>
          <Text style={styles.countdownLabel}>⏰ Thời gian giữ vé</Text>
          <Text style={styles.countdownText}>{formatTime(timeLeft)}</Text>
          {timeLeft <= 60 && (
            <Text style={styles.warningText}>
              Vé sẽ được giải phóng sau {formatTime(timeLeft)}!
            </Text>
          )}
        </View>
      )}
      {timeLeft !== null && timeLeft <= 0 && (
        <View style={styles.expiredContainer}>
          <Text style={styles.expiredText}>⚠️ Phiên giữ vé đã hết hạn</Text>
          <Text style={styles.expiredSubText}>
            Vui lòng quay lại và chọn vé mới
          </Text>
        </View>
      )}
      <View style={styles.sectionBorder} />
      <Text style={styles.sectionTitle}>Vé đã chọn</Text>
      {selectedTickets?.map((ticket: any, idx: number) => (
        <Text key={idx} style={styles.ticketText}>
          {ticket.area.name} - {ticket.quantity} vé
        </Text>
      ))}
      <View style={styles.sectionBorder} />
      <Text style={styles.sectionTitle}>Thông tin của bạn</Text>
      {isEditing ? (
        <>
          <TextInput
            style={styles.inputFull}
            value={editProfile.fullName}
            onChangeText={(text) =>
              setEditProfile({ ...editProfile, fullName: text })
            }
            placeholder="Họ và tên"
          />
          <TextInput
            style={styles.inputFull}
            value={editProfile.phone}
            onChangeText={(text) =>
              setEditProfile({ ...editProfile, phone: text })
            }
            placeholder="Số điện thoại"
            keyboardType="phone-pad"
          />
          <TextInput
            style={styles.inputFull}
            value={editProfile.email}
            onChangeText={(text) =>
              setEditProfile({ ...editProfile, email: text })
            }
            placeholder="Email"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <View style={styles.buttonRowEditBottom}>
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleUpdateProfile}
              disabled={updating}
            >
              {updating ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.saveBtnText}>Lưu</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setIsEditing(false)}
            >
              <Text style={styles.cancelBtnText}>Hủy</Text>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <>
          <View style={styles.infoRowHorizontal}>
            <Text style={styles.infoText}>{profile.fullName}</Text>
            <Text style={styles.infoText}>{profile.phone}</Text>
          </View>
          <Text style={styles.infoText}>{profile.email}</Text>
          <TouchableOpacity
            style={styles.updateButton}
            onPress={() => setIsEditing(true)}
          >
            <Text style={styles.updateButtonText}>Cập nhật</Text>
          </TouchableOpacity>
        </>
      )}
      <View style={styles.sectionBorder} />
      <Text style={styles.sectionTitle}>Chọn phương thức thanh toán</Text>

      <TouchableOpacity
        style={[
          styles.paymentMethodCard,
          paymentMethod === "VNPAY" && styles.paymentMethodCardSelected,
        ]}
        onPress={() => setPaymentMethod("VNPAY")}
      >
        <View style={styles.paymentMethodContent}>
          <View style={styles.paymentMethodIcon}>
            <View style={styles.vnpayIcon}>
              <Text style={styles.vnpayIconText}>VN</Text>
              <Text style={styles.vnpayIconSubText}>PAY</Text>
            </View>
          </View>
          <View style={styles.paymentMethodInfo}>
            <Text style={styles.paymentMethodTitle}>VNPay</Text>
            <Text style={styles.paymentMethodDescription}>
              Thanh toán qua ví điện tử VNPay
            </Text>
          </View>
          <View style={styles.paymentMethodCheck}>
            <Ionicons
              name={
                paymentMethod === "VNPAY"
                  ? "checkmark-circle"
                  : "ellipse-outline"
              }
              size={24}
              color={paymentMethod === "VNPAY" ? "#00BCD4" : "#ccc"}
            />
          </View>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.paymentMethodCard,
          paymentMethod === "MOMO" && styles.paymentMethodCardSelected,
        ]}
        onPress={() => setPaymentMethod("MOMO")}
        disabled={true}
      >
        <View style={styles.paymentMethodContent}>
          <View style={styles.paymentMethodIcon}>
            <View style={styles.momoIcon}>
              <Text style={styles.momoIconText}>MoMo</Text>
            </View>
          </View>
          <View style={styles.paymentMethodInfo}>
            <Text style={[styles.paymentMethodTitle, { color: "#ccc" }]}>
              MoMo
            </Text>
            <Text style={[styles.paymentMethodDescription, { color: "#ccc" }]}>
              Sắp ra mắt
            </Text>
          </View>
          <View style={styles.paymentMethodCheck}>
            <Ionicons name="ellipse-outline" size={24} color="#ccc" />
          </View>
        </View>
      </TouchableOpacity>
      <View style={styles.sectionBorder} />
      <Text style={styles.sectionTitle}>Thông tin thanh toán</Text>
      <Text style={styles.infoText}>
        Giá dự kiến: {total.toLocaleString()}₫
      </Text>
      <View style={styles.sectionBorder} />
      <Text style={styles.totalText}>Tổng cộng: {total.toLocaleString()}₫</Text>
      <TouchableOpacity
        style={[
          styles.paymentBtn,
          timeLeft !== null && timeLeft <= 0 && styles.disabledPaymentBtn,
        ]}
        onPress={handlePayment}
        disabled={timeLeft !== null && timeLeft <= 0}
      >
        <Text
          style={[
            styles.paymentBtnText,
            timeLeft !== null && timeLeft <= 0 && styles.disabledPaymentBtnText,
          ]}
        >
          {timeLeft !== null && timeLeft <= 0
            ? "Phiên đã hết hạn"
            : "Thanh toán"}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    padding: wp("4%"),
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  eventInfoBox: {
    alignItems: "flex-start",
  },
  eventImage: {
    width: "100%",
    height: hp(30),
    resizeMode: "cover",
    borderRadius: wp(4),
    marginBottom: hp(2),
  },
  eventLocation: {
    color: "#888",
    fontSize: wp("3.5%"),
    marginBottom: 2,
    textAlign: "left",
    marginLeft: 0,
  },
  eventName: {
    fontSize: wp("4.5%"),
    fontWeight: "bold",
    marginBottom: 2,
    textAlign: "left",
    marginLeft: 0,
  },
  eventDateTime: {
    color: "#888",
    fontSize: wp("3.5%"),
    textAlign: "left",
    marginLeft: 0,
  },
  dateTimeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 2,
  },
  countdownContainer: {
    alignItems: "center",
    marginTop: hp(2),
    backgroundColor: "#fff3cd",
    borderWidth: 1,
    borderColor: "#ffeaa7",
    borderRadius: wp(3),
    padding: wp(3),
    marginBottom: hp(1),
  },
  countdownLabel: {
    fontSize: wp("3.5%"),
    fontWeight: "500",
    color: "#856404",
    marginBottom: hp(0.5),
  },
  countdownText: {
    fontSize: wp("5%"),
    fontWeight: "bold",
    color: "#d63031",
    textAlign: "center",
  },
  warningText: {
    fontSize: wp("3.5%"),
    fontWeight: "600",
    color: "#e17055",
    marginTop: hp(0.5),
    textAlign: "center",
  },
  expiredContainer: {
    alignItems: "center",
    marginTop: hp(2),
    backgroundColor: "#f8d7da",
    borderWidth: 1,
    borderColor: "#f5c6cb",
    borderRadius: wp(3),
    padding: wp(3),
    marginBottom: hp(1),
  },
  expiredText: {
    fontSize: wp("4.5%"),
    fontWeight: "bold",
    color: "#721c24",
    textAlign: "center",
  },
  expiredSubText: {
    fontSize: wp("3.5%"),
    color: "#721c24",
    textAlign: "center",
    marginTop: hp(0.5),
  },
  sectionBorder: {
    borderTopWidth: 1,
    borderColor: "#000000",
    marginTop: hp(2),
    marginBottom: hp(2),
  },
  sectionTitle: {
    fontWeight: "bold",
    fontSize: wp("4%"),
    marginBottom: 6,
  },
  ticketText: {
    fontSize: wp("3.5%"),
    color: "#222",
    marginBottom: 2,
  },
  infoText: {
    fontSize: wp("3.5%"),
    color: "#222",
    marginBottom: 2,
  },

  updateButton: {
    backgroundColor: "#008000",
    paddingVertical: 12,
    borderRadius: 16,
    alignItems: "center",
    marginTop: 8,
    marginBottom: 8,
  },
  updateButtonText: {
    color: "#fff",
    fontSize: wp("3.5%"),
    fontWeight: "bold",
  },
  totalText: {
    fontWeight: "bold",
    fontSize: wp("4%"),
    color: "#222",
    marginTop: 4,
  },
  paymentBtn: {
    backgroundColor: "#2DC275",
    borderRadius: 24,
    alignItems: "center",
    paddingVertical: 14,
    marginTop: hp("2%"),
    marginBottom: hp("10%"),
  },
  disabledPaymentBtn: {
    backgroundColor: "#cccccc",
  },
  paymentBtnText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: wp("4.5%"),
  },
  disabledPaymentBtnText: {
    color: "#666666",
  },
  inputFull: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: wp("3.5%"),
    marginBottom: 10,
    backgroundColor: "#f9f9f9",
    width: "100%",
  },
  buttonRowEditBottom: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    marginTop: 8,
    marginBottom: 8,
    gap: 8,
  },
  saveBtn: {
    backgroundColor: "#1abc1a",
    borderRadius: 20,
    width: 70,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: wp("4%"),
  },
  cancelBtn: {
    backgroundColor: "#ff6b6b",
    borderRadius: 20,
    width: 70,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: wp("4%"),
  },
  infoRowHorizontal: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 6,
  },
  // Payment method styles
  paymentMethodCard: {
    backgroundColor: "#f9f9f9",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: wp(3),
    padding: wp(4),
    marginBottom: hp(1.5),
  },
  paymentMethodCardSelected: {
    backgroundColor: "#e8f7ff",
    borderColor: "#00BCD4",
    borderWidth: 2,
  },
  paymentMethodContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  paymentMethodIcon: {
    width: wp(12),
    height: wp(12),
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: wp(2),
    marginRight: wp(3),
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  vnpayIcon: {
    width: wp(10),
    height: wp(6),
    backgroundColor: "#00BCD4",
    borderRadius: wp(1),
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
  },
  vnpayIconText: {
    color: "#fff",
    fontSize: wp(2.5),
    fontWeight: "bold",
  },
  vnpayIconSubText: {
    color: "#fff",
    fontSize: wp(2),
    fontWeight: "normal",
  },
  momoIcon: {
    width: wp(10),
    height: wp(6),
    backgroundColor: "#D82D8B",
    borderRadius: wp(1),
    justifyContent: "center",
    alignItems: "center",
  },
  momoIconText: {
    color: "#fff",
    fontSize: wp(2.5),
    fontWeight: "bold",
  },
  paymentMethodInfo: {
    flex: 1,
  },
  paymentMethodTitle: {
    fontSize: wp("4%"),
    fontWeight: "bold",
    color: "#333",
    marginBottom: hp(0.5),
  },
  paymentMethodDescription: {
    fontSize: wp("3.2%"),
    color: "#666",
  },
  paymentMethodCheck: {
    justifyContent: "center",
    alignItems: "center",
  },
});

export default PaymentScreen;
