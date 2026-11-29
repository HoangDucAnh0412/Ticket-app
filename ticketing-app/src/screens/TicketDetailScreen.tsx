import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import axios from "axios";
import { BASE_URL } from "../../utils/const";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";

// Định nghĩa interface cho thông tin vé
interface Ticket {
  ticketCode: string; // Mã vé
  status: string; // Trạng thái
  purchaseDate: string; // Ngày mua
  price: number; // Giá tiền
  transactionId: string; // Mã giao dịch
  eventName: string; // Tên sự kiện
  areaName: string; // Tên khu vực
  phaseStartTime: string; // Thời gian bắt đầu
  phaseEndTime: string; // Thời gian kết thúc
  eventDate: string; // Ngày sự kiện
  eventTime: string; // Giờ sự kiện
  eventLocation: string; // Địa điểm
  paymentMethod: string; // Phương thức thanh toán
}

// Định nghĩa props cho màn hình chi tiết vé
interface TicketDetailScreenProps {
  route: {
    params: {
      ticket: Ticket;
    };
  };
  navigation: any;
}

const TicketDetailScreen = ({ route, navigation }: TicketDetailScreenProps) => {
  const { ticket } = route.params;
  const [eventImage, setEventImage] = useState<string | null>(null);
  const [loadingImage, setLoadingImage] = useState(true);

  // Test thêm back handler để debug
  useEffect(() => {
    console.log("TicketDetailScreen mounted, navigation:", navigation);
    return () => {
      console.log("TicketDetailScreen unmounted");
    };
  }, []);

  // Lấy hình ảnh sự kiện từ API
  useEffect(() => {
    const fetchEventImage = async () => {
      try {
        setLoadingImage(true);
        const res = await axios.get(`${BASE_URL}/api/events/public`);
        const events = res.data;
        // Chuẩn hóa chuỗi để so sánh
        function normalize(str: string) {
          return str.trim().toLowerCase().replace(/\s+/g, " ");
        }
        // Lấy ngày từ chuỗi ngày giờ
        function getDateOnly(str: string) {
          return str ? str.split("T")[0] : str;
        }
        const ticketName = normalize(ticket.eventName);
        const ticketDate = getDateOnly(ticket.eventDate);
        const found = events.find(
          (e: any) =>
            normalize(e.name) === ticketName &&
            (!e.date || !ticketDate || e.date === ticketDate)
        );
        if (found && found.imageUrl) {
          setEventImage(found.imageUrl);
        } else {
          setEventImage(null);
        }
      } catch (err) {
        setEventImage(null);
      } finally {
        setLoadingImage(false);
      }
    };
    fetchEventImage();
  }, [ticket.eventName, ticket.eventDate]);

  // Định dạng ngày tháng
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("vi-VN", {
      weekday: "short",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  };

  // Định dạng ngày giờ
  const formatDateTime = (dateString: string) => {
    const d = new Date(dateString);
    const hours = d.getHours().toString().padStart(2, "0");
    const minutes = d.getMinutes().toString().padStart(2, "0");
    const day = d.getDate().toString().padStart(2, "0");
    const month = (d.getMonth() + 1).toString().padStart(2, "0");
    const year = d.getFullYear();
    return `${hours}:${minutes} - ${day}/${month}/${year}`;
  };

  // Định dạng giá tiền
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
      maximumFractionDigits: 0,
    }).format(price);
  };

  const handleBackPress = () => {
    // Force navigate back to MyTicketsScreen trong tab
    navigation.navigate("HomeScreen", { screen: "MyTicketsScreen" });
  };

  return (
    <ScrollView contentContainerStyle={styles.scrollContent}>
      <View style={styles.card}>
        <Text style={styles.eventName}>{ticket.eventName}</Text>
        <Text style={styles.areaName}>{ticket.areaName}</Text>
        <View style={styles.imageBox}>
          {loadingImage ? (
            <ActivityIndicator size="large" color="#000" />
          ) : eventImage ? (
            <Image
              source={{ uri: eventImage }}
              style={styles.eventImage}
              resizeMode="cover"
            />
          ) : (
            <Text style={styles.imageText}>Ảnh</Text>
          )}
        </View>
        <View style={styles.ticketInfoBlock}>
          <View style={styles.ticketInfoLeft}>
            <Text style={styles.label}>Mã đặt vé:</Text>
            <Text style={styles.ticketCode}>{ticket.transactionId}</Text>
            <Text style={styles.label}>Thời gian:</Text>
            <Text style={styles.timeText}>{ticket.eventTime}</Text>
            <Text style={styles.dateText}>{formatDate(ticket.eventDate)}</Text>
          </View>
          <View style={styles.qrBox}>
            <Image source={{ uri: ticket.ticketCode }} style={styles.qrCode} />
          </View>
        </View>
        {/* Dòng hướng dẫn nằm giữa ngày và mã QR */}
        <Text style={styles.instructionText}>
          Đưa vé này cho nhân viên để vào sự kiện
        </Text>
        <View style={styles.locationBlock}>
          <Text style={styles.label}>Địa điểm:</Text>
          <Text style={styles.locationText}>{ticket.eventLocation}</Text>
        </View>
        <View style={styles.bottomBlock}>
          <View style={styles.rowBetween}>
            <Text style={styles.label}>Tổng tiền:</Text>
            <Text style={styles.price}>{formatPrice(ticket.price)}</Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.label}>Mã giao dịch:</Text>
            <Text style={styles.valueLink} numberOfLines={2}>
              {ticket.transactionId}
            </Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.label}>Thời gian giao dịch:</Text>
            <Text style={styles.valueSmall}>
              {formatDateTime(ticket.purchaseDate)}
            </Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    backgroundColor: "#f6f6f6",
    paddingVertical: hp(3),
    paddingBottom: hp(10),
    paddingHorizontal: wp(2),
    alignItems: "center",
  },
  card: {
    width: "100%",
    maxWidth: wp(95),
    backgroundColor: "#fff",
    borderRadius: wp(4),
    padding: 0,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    overflow: "hidden",
  },
  eventName: {
    fontWeight: "bold",
    fontSize: wp(6),
    color: "#111",
    textAlign: "center",
    marginTop: hp(2),
    marginBottom: hp(0.5),
  },
  areaName: {
    fontWeight: "bold",
    fontSize: wp(4.2),
    color: "#666",
    textAlign: "center",
    marginBottom: hp(1.5),
  },
  imageBox: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 0,
  },
  eventImage: {
    width: wp(90),
    height: hp(28),
    borderRadius: wp(4),
    marginVertical: hp(1.5),
  },
  imageText: {
    color: "#111",
    fontSize: wp(5),
    fontWeight: "bold",
    marginVertical: hp(1.5),
  },
  ticketInfoBlock: {
    flexDirection: "row",
    alignItems: "center",
    padding: wp(4),
    paddingBottom: hp(1),
    backgroundColor: "#fff",
  },
  ticketInfoLeft: {
    flex: 1.3,
    minWidth: 0,
  },
  label: {
    fontSize: wp(3.5),
    color: "#111",
    marginTop: hp(0.2),
  },
  ticketCode: {
    fontSize: wp(4.2),
    color: "#111",
    fontWeight: "bold",
    marginBottom: hp(0.5),
  },
  timeText: {
    color: "#19d98b",
    fontWeight: "bold",
    fontSize: wp(4.2),
    marginBottom: hp(0.2),
  },
  dateText: {
    color: "#111",
    fontWeight: "bold",
    fontSize: wp(4),
    marginBottom: hp(0.2),
  },
  qrBox: {
    flex: 1,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  qrCode: {
    width: wp(28),
    height: wp(28),
    borderRadius: wp(3),
    backgroundColor: "#eee",
  },
  instructionText: {
    color: "#111",
    fontSize: wp(3.5),
    textAlign: "center",
    marginTop: hp(0.8),
    marginBottom: hp(1.5),
  },
  locationBlock: {
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.2),
  },
  locationText: {
    color: "#111",
    fontSize: wp(4),
    fontWeight: "bold",
  },
  bottomBlock: {
    backgroundColor: "#f6f6f6",
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: hp(0.7),
  },
  price: {
    color: "#111",
    fontWeight: "bold",
    fontSize: wp(3.5),
  },
  valueLink: {
    color: "#111",
    fontSize: wp(3.5),
    flexShrink: 1,
    flexWrap: "wrap",
    maxWidth: wp(60),
    textAlign: "right",
  },
  valueSmall: {
    color: "#111",
    fontSize: wp(3.5),
  },
});

export default TicketDetailScreen;
