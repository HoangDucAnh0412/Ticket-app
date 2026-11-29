import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  Animated,
  Easing,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import axios from "axios";
import { BASE_URL } from "../../utils/const";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import AsyncStorage from "@react-native-async-storage/async-storage";
import AreaSelection from "./AreaSelection";

// Kiểu dữ liệu cho trạng thái hàng đợi
type QueueStatus = "waiting" | "active" | "full" | "error";

// Kiểu dữ liệu cho thông tin thời gian dự kiến
interface WaitTimeInfo {
  inQueue: boolean;
  position: number;
  estimatedWaitTimeSeconds: number;
  estimatedWaitTimeMinutes: number;
  estimatedWaitTimeFormatted: string;
}

const QueueScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation();
  const { eventId, eventName, eventDate, eventTime } = route.params;
  const [position, setPosition] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [queueStatus, setQueueStatus] = useState<QueueStatus>("waiting");
  const [userId, setUserId] = useState<number | null>(null);
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const [wsSubscribed, setWsSubscribed] = useState<boolean>(false);
  const [debugMessages, setDebugMessages] = useState<string[]>([]);

  // State cho thời gian dự kiến
  const [waitTimeInfo, setWaitTimeInfo] = useState<WaitTimeInfo | null>(null);
  const [countdown, setCountdown] = useState<number>(0);
  const [countdownFormatted, setCountdownFormatted] = useState<string>("");

  const wsRef = useRef<WebSocket | null>(null);
  const subscriptionIdRef = useRef<string>("");
  const reconnectAttempts = useRef<number>(0);
  const maxReconnectAttempts = 5;
  const connectionTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const waitTimeUpdateIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Trạng thái thanh tải
  const loadingAnim = useRef(new Animated.Value(0)).current;

  // Hàm format thời gian countdown
  const formatCountdown = (seconds: number): string => {
    if (seconds <= 0) return "0 giây";

    if (seconds < 60) {
      return `${seconds} giây`;
    } else if (seconds < 3600) {
      const minutes = Math.floor(seconds / 60);
      const remainingSeconds = seconds % 60;
      if (remainingSeconds === 0) {
        return `${minutes} phút`;
      } else {
        return `${minutes} phút ${remainingSeconds} giây`;
      }
    } else {
      const hours = Math.floor(seconds / 3600);
      const remainingMinutes = Math.floor((seconds % 3600) / 60);
      if (remainingMinutes === 0) {
        return `${hours} giờ`;
      } else {
        return `${hours} giờ ${remainingMinutes} phút`;
      }
    }
  };

  // Hàm bắt đầu countdown
  const startCountdown = (initialSeconds: number) => {
    setCountdown(initialSeconds);
    setCountdownFormatted(formatCountdown(initialSeconds));

    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
    }

    countdownIntervalRef.current = setInterval(() => {
      setCountdown((prev) => {
        const newCount = Math.max(0, prev - 1);
        setCountdownFormatted(formatCountdown(newCount));

        if (newCount <= 0) {
          if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current);
            countdownIntervalRef.current = null;
          }
          // Khi countdown hết, fetch lại thời gian dự kiến mới
          fetchWaitTimeInfo();
        }

        return newCount;
      });
    }, 1000);
  };

  // Hàm lấy thông tin thời gian dự kiến từ API
  const fetchWaitTimeInfo = async () => {
    try {
      const token = await AsyncStorage.getItem("jwt");
      if (!token) return;

      const response = await axios.get(
        `${BASE_URL}/api/queue/estimated-wait-time/${eventId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const waitInfo: WaitTimeInfo = response.data;
      addDebugMessage(`Thời gian dự kiến: ${waitInfo.estimatedWaitTimeFormatted || 'N/A'}`);

      setWaitTimeInfo(waitInfo);

      if (waitInfo.inQueue && waitInfo.estimatedWaitTimeSeconds > 0) {
        startCountdown(waitInfo.estimatedWaitTimeSeconds);
        if (waitInfo.position) {
          setPosition(waitInfo.position);
        }
      }
    } catch (error) {
      console.error("Lỗi lấy thông tin thời gian dự kiến:", error);
      addDebugMessage("Lỗi lấy thời gian dự kiến");
    }
  };

  // Hàm thêm tin nhắn debug
  const addDebugMessage = (message: string) => {
    // Xóa tin nhắn debug trong môi trường production
    if (__DEV__) {
      const timestamp = new Date().toLocaleTimeString();
      setDebugMessages((prev) => [
        ...prev.slice(-4),
        `${timestamp}: ${message}`,
      ]);
    }
  };

  // Hàm kiểm tra trạng thái hàng đợi qua API
  const checkQueueStatusViaAPI = async () => {
    try {
      const token = await AsyncStorage.getItem("jwt");
      if (!token) return;

      const response = await axios.get(
        `${BASE_URL}/api/queue/status/${eventId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const status = response.data;
      addDebugMessage(`Kiểm tra trạng thái: ${status}`);

      if (status.includes("danh sách hoạt động")) {
        addDebugMessage("Xác nhận trạng thái hoạt động");
        setQueueStatus("active");
      } else if (status.includes("hàng đợi")) {
        const positionMatch = status.match(/vị trí thứ (\d+)/);
        if (positionMatch) {
          const position = parseInt(positionMatch[1]);
          addDebugMessage(`Vị trí trong hàng đợi: ${position}`);
          setPosition(position);
          setQueueStatus("waiting");
        }
      }
    } catch (error) {
      console.error("Lỗi kiểm tra trạng thái:", error);
      addDebugMessage("Kiểm tra trạng thái thất bại");
    }
  };

  // Hàm kết nối WebSocket
  const connectWebSocket = async () => {
    try {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        return;
      }

      const token = await AsyncStorage.getItem("jwt");
      if (!token) {
        return;
      }

      // Phân tích token để lấy userId
      const tokenPayload = JSON.parse(atob(token.split(".")[1]));
      const currentUserId = tokenPayload.user_id;
      setUserId(currentUserId);

      addDebugMessage(`ID người dùng: ${currentUserId}`);

      // Kết nối trực tiếp đến ticket-service thay vì qua gateway
      const wsUrl = `ws://${BASE_URL.split("//")[1].split(":")[0]
        }:8084/ws-native`;

      addDebugMessage("Đang kết nối WebSocket...");

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      // Đặt thời gian chờ kết nối
      connectionTimeoutRef.current = setTimeout(() => {
        if (ws.readyState !== WebSocket.OPEN) {
          addDebugMessage("Hết thời gian chờ kết nối");
          ws.close();
          setWsConnected(false);
        }
      }, 15000); // Tăng thời gian chờ lên 15 giây

      ws.onopen = () => {
        addDebugMessage("WebSocket đã kết nối");
        setWsConnected(true);
        reconnectAttempts.current = 0;

        if (connectionTimeoutRef.current) {
          clearTimeout(connectionTimeoutRef.current);
          connectionTimeoutRef.current = null;
        }

        // Gửi frame CONNECT với headers cần thiết
        const connectFrame = `CONNECT
accept-version:1.0,1.1,2.0
heart-beat:10000,10000
authorization:Bearer ${token}

\0`;
        addDebugMessage("Đang gửi frame CONNECT");
        ws.send(connectFrame);

        // Đặt thời gian chờ cho phản hồi CONNECTED
        setTimeout(() => {
          if (!wsSubscribed) {
            addDebugMessage("Hết thời gian chờ CONNECTED, thử lại...");
            ws.close();
          }
        }, 5000);
      };

      ws.onmessage = (event) => {
        console.log("Nhận tin nhắn WebSocket:", event.data);
        addDebugMessage(`Nhận tin nhắn: ${event.data.substring(0, 50)}...`);

        const message = event.data;

        // Xử lý frame CONNECTED
        if (message.startsWith("CONNECTED")) {
          addDebugMessage("STOMP CONNECTED thành công");

          // Đăng ký topic hàng đợi
          const subscriptionId = `sub-queue-${Date.now()}`;
          subscriptionIdRef.current = subscriptionId;

          const subscribeFrame = `SUBSCRIBE
id:${subscriptionId}
destination:/topic/queue/${eventId}

\0`;

          addDebugMessage(`Đang đăng ký /topic/queue/${eventId}`);
          ws.send(subscribeFrame);
          setWsSubscribed(true);

          addDebugMessage("Đăng ký hoàn tất");
          return;
        }

        // Xử lý frame MESSAGE
        if (message.startsWith("MESSAGE")) {
          try {
            addDebugMessage("Đang xử lý frame MESSAGE");
            const lines = message.split("\n");
            let bodyStartIndex = -1;

            // Tìm dòng trống để xác định vị trí bắt đầu của body
            for (let i = 0; i < lines.length; i++) {
              if (lines[i] === "") {
                bodyStartIndex = i + 1;
                break;
              }
            }

            if (bodyStartIndex !== -1 && bodyStartIndex < lines.length) {
              const bodyLines = lines.slice(bodyStartIndex);
              const body = bodyLines.join("\n").replace(/\0$/, ""); // Loại bỏ null terminator

              addDebugMessage(`Nội dung tin nhắn: ${body}`);

              if (body.trim()) {
                const data = JSON.parse(body);
                addDebugMessage(
                  `Phân tích tin nhắn cho người dùng ${data.userId}, người dùng hiện tại: ${currentUserId}`
                );

                // Kiểm tra nếu tin nhắn dành cho người dùng hiện tại
                if (data.userId === currentUserId) {
                  addDebugMessage("Tin nhắn dành cho người dùng hiện tại");

                  // Xử lý cập nhật thời gian dự kiến
                  if (data.type === "waitTimeUpdate") {
                    addDebugMessage("Cập nhật thời gian dự kiến qua WebSocket");
                    const updatedWaitInfo: WaitTimeInfo = {
                      inQueue: true,
                      position: data.position,
                      estimatedWaitTimeSeconds: data.estimatedWaitTimeSeconds,
                      estimatedWaitTimeMinutes: Math.floor(data.estimatedWaitTimeSeconds / 60),
                      estimatedWaitTimeFormatted: data.estimatedWaitTimeFormatted
                    };

                    setWaitTimeInfo(updatedWaitInfo);
                    setPosition(data.position);

                    if (data.estimatedWaitTimeSeconds > 0) {
                      startCountdown(data.estimatedWaitTimeSeconds);
                    }
                  } else if (
                    data.message.includes("có thể truy cập ngay") ||
                    data.message.includes("chuyển sang danh sách hoạt động") ||
                    data.message.includes(
                      "được chuyển sang danh sách hoạt động"
                    )
                  ) {
                    addDebugMessage(
                      "Người dùng được kích hoạt - chuyển đến chọn khu vực"
                    );
                    Alert.alert(
                      "Thông báo",
                      "Bạn đã được chuyển vào khu vực chọn vé!",
                      [{ text: "OK" }]
                    );
                    setQueueStatus("active");
                  } else if (data.message.includes("vị trí")) {
                    // Cập nhật vị trí nếu có
                    const positionMatch =
                      data.message.match(/vị trí thứ (\d+)/);
                    if (positionMatch) {
                      const newPosition = parseInt(positionMatch[1]);
                      addDebugMessage(`Cập nhật vị trí: ${newPosition}`);
                      setPosition(newPosition);
                    }
                  }
                } else {
                  addDebugMessage(
                    "Tin nhắn không dành cho người dùng hiện tại"
                  );
                }
              }
            } else {
              addDebugMessage("Không tìm thấy nội dung tin nhắn");
            }
          } catch (error) {
            console.error("Lỗi phân tích tin nhắn WebSocket:", error);
            addDebugMessage(`Lỗi phân tích tin nhắn: ${error}`);
          }
        }

        // Xử lý frame RECEIPT
        if (message.startsWith("RECEIPT")) {
          addDebugMessage("Nhận frame RECEIPT");
        }

        // Xử lý frame ERROR
        if (message.startsWith("ERROR")) {
          console.error("Nhận frame ERROR:", message);
          addDebugMessage(`Frame ERROR: ${message}`);
        }
      };

      ws.onerror = (error) => {
        console.error("Lỗi WebSocket:", error);
        setWsConnected(false);
        setWsSubscribed(false);

        if (connectionTimeoutRef.current) {
          clearTimeout(connectionTimeoutRef.current);
          connectionTimeoutRef.current = null;
        }
      };

      ws.onclose = (event) => {
        setWsConnected(false);
        setWsSubscribed(false);

        if (connectionTimeoutRef.current) {
          clearTimeout(connectionTimeoutRef.current);
          connectionTimeoutRef.current = null;
        }

        // Thử kết nối lại nếu đóng không mong muốn và vẫn đang trong trạng thái chờ
        if (
          event.code !== 1000 &&
          queueStatus === "waiting" &&
          reconnectAttempts.current < maxReconnectAttempts
        ) {
          reconnectAttempts.current += 1;
          const delay = Math.min(
            1000 * Math.pow(2, reconnectAttempts.current),
            30000
          ); // Tăng thời gian chờ theo cấp số nhân

          setTimeout(() => {
            connectWebSocket();
          }, delay);
        } else if (reconnectAttempts.current >= maxReconnectAttempts) {
          Alert.alert(
            "Lỗi kết nối",
            "Không thể kết nối đến máy chủ. Vui lòng thử lại sau.",
            [
              { text: "Thử lại", onPress: () => connectWebSocket() },
              { text: "Quay lại", onPress: () => navigation.goBack() },
            ]
          );
        }
      };
    } catch (error) {
      console.error("Lỗi kết nối WebSocket:", error);
      setWsConnected(false);
      setWsSubscribed(false);
    }
  };

  // Hàm ngắt kết nối WebSocket
  const disconnectWebSocket = () => {
    if (wsRef.current) {
      try {
        // Gửi frame DISCONNECT nếu kết nối vẫn mở
        if (wsRef.current.readyState === WebSocket.OPEN) {
          const disconnectFrame = `DISCONNECT

\0`;
          wsRef.current.send(disconnectFrame);
        }
      } catch (error) {
        console.error("Lỗi gửi frame ngắt kết nối:", error);
      }

      // Đóng kết nối
      wsRef.current.close(1000, "Đóng bình thường");
      wsRef.current = null;
      setWsConnected(false);
      setWsSubscribed(false);
    }

    // Xóa thời gian chờ kết nối nếu có
    if (connectionTimeoutRef.current) {
      clearTimeout(connectionTimeoutRef.current);
      connectionTimeoutRef.current = null;
    }
  };

  // Hàm tham gia hàng đợi với phương thức Post
  const joinQueue = async () => {
    try {
      const token = await AsyncStorage.getItem("jwt");
      if (!token) {
        setError("Vui lòng đăng nhập để tham gia hàng đợi");
        setQueueStatus("error");
        return;
      }

      // Kết nối WebSocket trước khi tham gia hàng đợi để đảm bảo nhận được tin nhắn
      console.log("Thiết lập kết nối WebSocket trước khi tham gia hàng đợi...");
      addDebugMessage("Đang thiết lập kết nối WebSocket...");
      await connectWebSocket();

      // Chờ WebSocket kết nối và đăng ký (tăng thời gian chờ)
      console.log("Đang chờ WebSocket sẵn sàng...");
      addDebugMessage("Đang chờ WebSocket sẵn sàng...");
      await new Promise((resolve) => setTimeout(resolve, 5000)); // Tăng từ 3s lên 5s

      const response = await axios.post(
        `${BASE_URL}/api/queue/join/${eventId}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const message = response.data;
      addDebugMessage(`Phản hồi tham gia hàng đợi: ${message}`);

      // Kiểm tra các trường hợp khác nhau từ phản hồi backend
      if (
        message.includes("Bạn đã ở trong danh sách hoạt động") ||
        message.includes("Bạn có thể truy cập ngay lập tức") ||
        message.includes("có thể truy cập ngay")
      ) {
        addDebugMessage("Người dùng đang hoạt động - chuyển đến chọn khu vực");
        setQueueStatus("active");
      } else if (message.includes("Hàng đợi đã đầy")) {
        setQueueStatus("full");
        setError("Hàng đợi đã đầy, vui lòng chờ thông báo");
      } else if (
        message.includes("vị trí thứ") &&
        message.includes("hàng đợi")
      ) {
        // Chỉ xử lý nếu tin nhắn chứa "hàng đợi" để tránh nhầm lẫn với "danh sách hoạt động"
        const positionMatch = message.match(/vị trí thứ (\d+)/);
        if (positionMatch) {
          const position = parseInt(positionMatch[1]);
          addDebugMessage(`Vị trí trong hàng đợi: ${position}`);
          setPosition(position);
          setQueueStatus("waiting");

          // Đảm bảo WebSocket đã kết nối, nếu chưa thì kết nối lại
          if (!wsConnected || !wsSubscribed) {
            addDebugMessage("WebSocket chưa sẵn sàng, đang kết nối lại...");
            setTimeout(() => {
              connectWebSocket();
            }, 1000);
          }
        }
      } else {
        // Nếu không tìm thấy mẫu nào, kiểm tra lại có phải đang hoạt động không
        addDebugMessage(`Phản hồi không xác định: ${message}`);

        // Fallback: nếu phản hồi không chứa "hàng đợi" thì có thể đang hoạt động
        if (!message.includes("hàng đợi") && !message.includes("đầy")) {
          addDebugMessage("Giả định trạng thái hoạt động");
          setQueueStatus("active");
        } else {
          setQueueStatus("waiting");
        }
      }

      // Thêm kiểm tra trạng thái sau 2 giây để đảm bảo có kết quả chính xác
      setTimeout(() => {
        checkQueueStatusViaAPI();
        // Lấy thông tin thời gian dự kiến
        fetchWaitTimeInfo();
      }, 2000);
    } catch (error: any) {
      console.error("Lỗi tham gia hàng đợi:", error);
      addDebugMessage(`Lỗi: ${error.message}`);
      setError(error.response?.data?.message || "Không thể tham gia hàng đợi");
      setQueueStatus("error");
    } finally {
      setLoading(false);
    }
  };

  // Sử dụng useEffect để gọi joinQueue (chỉ chạy 1 lần)
  useEffect(() => {
    joinQueue();

    // Hàm dọn dẹp để ngắt kết nối WebSocket khi component unmount
    return () => {
      disconnectWebSocket();

      // Dọn dẹp các interval
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
      }
      if (waitTimeUpdateIntervalRef.current) {
        clearInterval(waitTimeUpdateIntervalRef.current);
      }
    };
  }, [eventId]);

  // Kiểm tra trạng thái định kỳ cho người dùng đang chờ
  useEffect(() => {
    let statusCheckInterval: NodeJS.Timeout;

    if (queueStatus === "waiting") {
      addDebugMessage("Bắt đầu kiểm tra trạng thái định kỳ");

      statusCheckInterval = setInterval(() => {
        checkQueueStatusViaAPI();
      }, 10000); // Kiểm tra mỗi 10 giây

      // Thiết lập interval để cập nhật thời gian dự kiến mỗi 30 giây
      waitTimeUpdateIntervalRef.current = setInterval(() => {
        fetchWaitTimeInfo();
      }, 30000);
    }

    return () => {
      if (statusCheckInterval) {
        clearInterval(statusCheckInterval);
      }
      if (waitTimeUpdateIntervalRef.current) {
        clearInterval(waitTimeUpdateIntervalRef.current);
        waitTimeUpdateIntervalRef.current = null;
      }
    };
  }, [queueStatus]);

  useEffect(() => {
    // Hoạt ảnh lặp lại cho thanh tải
    Animated.loop(
      Animated.timing(loadingAnim, {
        toValue: 1,
        duration: 1200,
        easing: Easing.linear,
        useNativeDriver: false,
      })
    ).start();
  }, [loadingAnim]);

  // Hiển thị đang tải
  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#008000" />
        <Text style={styles.loadingText}>Đang tham gia hàng đợi...</Text>
      </View>
    );
  }

  // Nếu queueStatus là active thì truyền vào AreaSelection
  if (queueStatus === "active") {
    return (
      <AreaSelection
        eventId={eventId}
        eventName={eventName}
        eventDate={eventDate}
        eventTime={eventTime}
      />
    );
  }

  // Nếu queueStatus là full thì trả về lỗi
  if (queueStatus === "full") {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.buttonText}>Quay lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Nếu có lỗi thì trả về lỗi
  if (error) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.buttonText}>Quay lại</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Nếu không có lỗi thì trả về queueCard
  return (
    <View style={styles.container}>
      <View style={styles.queueCard}>
        <View style={styles.headerSection}>
          <Text style={styles.title}>Bạn đang trong hàng đợi</Text>
          <Text style={styles.subtitle}>
            Vui lòng kiên nhẫn, chúng tôi đang xử lý yêu cầu của bạn
          </Text>
        </View>

        <View style={styles.positionSection}>
          <View style={styles.positionContainer}>
            <Text style={styles.positionLabel}>Vị trí của bạn</Text>
            <View style={styles.positionBadge}>
              <Text style={styles.positionNumber}>{position}</Text>
            </View>
            <Text style={styles.positionDescription}>trong hàng đợi</Text>
          </View>
        </View>

        {/* Hiển thị thời gian dự kiến */}
        {waitTimeInfo && waitTimeInfo.inQueue && (
          <View style={styles.estimateSection}>
            <View style={styles.estimateCard}>
              <Text style={styles.estimateTitle}>Thời gian dự kiến</Text>
              <Text style={styles.estimateTime}>{countdownFormatted || waitTimeInfo.estimatedWaitTimeFormatted}</Text>
              <Text style={styles.estimateSubtext}>
                {countdown > 0 ? "Đang đếm ngược..." : "Đang cập nhật..."}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.infoSection}>
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>Hệ thống tự động</Text>
            <Text style={styles.infoText}>
              Bạn sẽ được tự động chuyển sang trang mua vé khi đến lượt. Không
              cần thao tác lại.
            </Text>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>Lưu ý quan trọng</Text>
            <Text style={styles.infoText}>
              Vui lòng không đóng ứng dụng hoặc rời khỏi màn hình này để đảm bảo
              quyền mua vé của bạn.
            </Text>
          </View>
        </View>

        <View style={styles.statusSection}>
          <View style={styles.loadingBarBg}>
            <Animated.View
              style={[
                styles.loadingBarFill,
                {
                  left: loadingAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 180], // 180 = chiều rộng nền - chiều rộng thanh tải
                  }),
                },
              ]}
            />
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: wp(4),
  },
  queueCard: {
    backgroundColor: "#f8f8f8",
    borderRadius: wp(4),
    padding: wp(6),
    width: "100%",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  headerSection: {
    alignItems: "center",
    marginBottom: hp(3),
  },
  title: {
    fontSize: wp(5),
    fontWeight: "bold",
    marginBottom: hp(1),
    color: "#333",
  },
  subtitle: {
    fontSize: wp(3.5),
    color: "#666",
    textAlign: "center",
    lineHeight: hp(2.5),
  },
  positionSection: {
    alignItems: "center",
    marginBottom: hp(3),
  },
  positionContainer: {
    alignItems: "center",
  },
  positionLabel: {
    fontSize: wp(4),
    color: "#666",
    marginBottom: hp(1),
  },
  positionBadge: {
    backgroundColor: "#008000",
    borderRadius: wp(2),
    padding: wp(2),
  },
  positionNumber: {
    fontSize: wp(12),
    fontWeight: "bold",
    color: "#fff",
  },
  positionDescription: {
    fontSize: wp(3.5),
    color: "#666",
  },
  estimateSection: {
    alignItems: "center",
    marginBottom: hp(3),
    width: "100%",
  },
  estimateCard: {
    backgroundColor: "#e8f5e8",
    borderRadius: wp(3),
    padding: wp(4),
    alignItems: "center",
    width: "90%",
    borderLeftWidth: 4,
    borderLeftColor: "#008000",
  },
  estimateTitle: {
    fontSize: wp(4),
    fontWeight: "bold",
    color: "#008000",
    marginBottom: hp(1),
  },
  estimateTime: {
    fontSize: wp(6),
    fontWeight: "bold",
    color: "#008000",
    marginBottom: hp(0.5),
  },
  estimateSubtext: {
    fontSize: wp(3),
    color: "#666",
    fontStyle: "italic",
  },
  infoSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: hp(3),
  },
  infoCard: {
    backgroundColor: "#fff",
    borderRadius: wp(2),
    padding: wp(4),
    width: "50%",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  infoTitle: {
    fontSize: wp(4),
    fontWeight: "bold",
    marginBottom: hp(1),
    color: "#333",
  },
  infoText: {
    fontSize: wp(3.5),
    color: "#666",
    textAlign: "center",
    lineHeight: hp(2.5),
  },
  statusSection: {
    alignItems: "center",
  },
  loadingBarBg: {
    width: 200,
    height: 10,
    backgroundColor: "#e0e0e0",
    borderRadius: 5,
    overflow: "hidden",
    marginBottom: 12,
    alignSelf: "center",
  },
  loadingBarFill: {
    position: "absolute",
    width: 60,
    height: 10,
    backgroundColor: "#4CAF50",
    borderRadius: 5,
  },
  estimateText: {
    fontSize: wp(3.5),
    color: "#666",
  },
  errorText: {
    fontSize: wp(4),
    color: "red",
    marginBottom: hp(2),
    textAlign: "center",
  },
  button: {
    backgroundColor: "#008000",
    paddingVertical: hp(1.5),
    paddingHorizontal: wp(6),
    borderRadius: wp(2.5),
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: wp(4),
  },
  loadingText: {
    marginTop: hp(2),
    fontSize: wp(4),
    color: "#666",
  },
});

export default QueueScreen;
