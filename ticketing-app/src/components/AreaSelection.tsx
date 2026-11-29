import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  LayoutChangeEvent,
  GestureResponderEvent,
  Modal,
  TouchableOpacity,
  ScrollView,
  Linking,
  Pressable,
  TouchableNativeFeedback,
} from "react-native";
import Svg, { Rect, Text as SvgText, Polygon } from "react-native-svg";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import axios from "axios";
import { BASE_URL } from "../../utils/const";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRoute, useNavigation } from "@react-navigation/native";
import Ionicons from "react-native-vector-icons/Ionicons";
import { TicketService } from "../services/TicketService";

// Kiểu dữ liệu cho Khu vực (Area)
type Vertex = { x: number; y: number };
type Area = {
  areaId: number;
  templateAreaId: number;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  totalTickets: number;
  availableTickets: number;
  price: number;
  vertices: Vertex[];
  zone: string;
  fillColor: string;
  stage: boolean;
};

// Kiểu dữ liệu cho Dữ liệu bản đồ (MapData)
type MapData = {
  mapWidth: number;
  mapHeight: number;
  areas: Area[];
};

// Kiểu dữ liệu cho Vé đã chọn (SelectedTicket)
type SelectedTicket = {
  area: Area;
  quantity: number;
  phaseId: number;
};

// Kiểu dữ liệu cho props của AreaSelection
// eventId: Mã sự kiện, eventName: Tên sự kiện, eventDate: Ngày, eventTime: Giờ
type AreaSelectionProps = {
  eventId: number;
  eventName: string;
  eventDate: string;
  eventTime: string;
};

const AreaSelection = ({
  eventId,
  eventName,
  eventDate,
  eventTime,
}: AreaSelectionProps) => {
  const route = useRoute<any>();
  const navigation = useNavigation();
  const [selectedArea, setSelectedArea] = useState<Area | null>(null);
  const [quantity, setQuantity] = useState<string>("1");
  const [mapData, setMapData] = useState<MapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewSize, setViewSize] = useState({ width: 0, height: 0 });
  const [showModal, setShowModal] = useState(false);
  const [selectedTickets, setSelectedTickets] = useState<SelectedTicket[]>([]);
  const [scale, setScale] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const lastPanPosition = useRef({ x: 0, y: 0 });
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successInfo, setSuccessInfo] = useState<{
    transactionId: string;
    eventName: string;
    areaName: string;
    message: string;
    paymentUrl?: string;
  } | null>(null);
  const [eventData, setEventData] = useState<any>(null);
  const [ttl, setTtl] = useState<number | null>(null);
  const [ttlStartTime, setTtlStartTime] = useState<number | null>(null);
  const [hasActiveTransaction, setHasActiveTransaction] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  // Lấy danh sách areaId thuộc phiên bán vé hiện tại
  const activeAreaIds =
    eventData?.sellingPhases
      ?.filter((p: any) => p.status === "active")
      .map((p: any) => p.areaId) || [];

  // Thiết lập WebSocket để subscribe vào topic TTL
  useEffect(() => {
    const connectWebSocket = async () => {
      const token = await AsyncStorage.getItem("jwt");
      if (!token) return;

      const tokenPayload = JSON.parse(atob(token.split(".")[1]));
      const userId = tokenPayload.user_id;
      const wsUrl = `ws://${
        BASE_URL.split("//")[1].split(":")[0]
      }:8084/ws-native`;

      const createConnection = () => {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          console.log("WebSocket connected for TTL");
          const connectFrame = `CONNECT\naccept-version:1.0,1.1,2.0\nheart-beat:10000,10000\nauthorization:Bearer ${token}\n\n\0`;
          ws.send(connectFrame);
        };

        ws.onmessage = (event) => {
          const message = event.data;
          console.log("WebSocket message received:", message);

          if (message.startsWith("CONNECTED")) {
            const subscribeFrame = `SUBSCRIBE\nid:sub-ttl-${Date.now()}\ndestination:/topic/ttl/${userId}\n\n\0`;
            ws.send(subscribeFrame);
            console.log("Subscribed to TTL topic for user:", userId);
          } else if (message.startsWith("MESSAGE")) {
            const lines = message.split("\n");
            const bodyStartIndex = lines.findIndex((line) => line === "") + 1;
            if (bodyStartIndex > 0) {
              const body = lines
                .slice(bodyStartIndex)
                .join("\n")
                .replace(/\0$/, "");
              try {
                const data = JSON.parse(body);
                console.log("Parsed TTL data:", data);
                if (data.type === "TTL_UPDATE") {
                  // Chỉ set TTL và start time nếu chưa có active transaction
                  if (!hasActiveTransaction) {
                    setTtl(data.ttl);
                    setTtlStartTime(Date.now());
                    setHasActiveTransaction(true);
                    console.log("New TTL started:", data.ttl);
                  } else {
                    console.log(
                      "TTL update ignored - transaction already active"
                    );
                  }
                }
              } catch (error) {
                console.error("Error parsing TTL message:", error);
              }
            }
          }
        };

        ws.onerror = (error) => {
          console.error("WebSocket error:", error);
        };

        ws.onclose = (event) => {
          console.log("WebSocket closed:", event.code, event.reason);
          // Auto-reconnect after 3 seconds if not manually closed
          if (event.code !== 1000) {
            setTimeout(() => {
              console.log("Attempting to reconnect WebSocket...");
              createConnection();
            }, 3000);
          }
        };
      };

      createConnection();
    };

    connectWebSocket();

    return () => {
      if (wsRef.current) {
        wsRef.current.close(1000, "Component unmounting");
      }
      // Reset transaction state khi component unmount
      setHasActiveTransaction(false);
      setTtl(null);
      setTtlStartTime(null);
    };
  }, []);

  // Lấy dữ liệu sự kiện và bản đồ khi component mount
  useEffect(() => {
    fetchEventData();
    fetchMapData();
  }, [eventId]);

  // Hàm lấy dữ liệu sự kiện
  const fetchEventData = async () => {
    try {
      const token = await AsyncStorage.getItem("jwt");
      if (!token) return;
      const resp = await axios.get(`${BASE_URL}/api/events/public/${eventId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setEventData(resp.data);
    } catch (err) {
      // bỏ qua lỗi
    }
  };

  // Hàm lấy dữ liệu bản đồ
  const fetchMapData = async () => {
    try {
      const token = await AsyncStorage.getItem("jwt");
      if (!token) {
        setError("Vui lòng đăng nhập để xem bản đồ");
        return;
      }
      const resp = await axios.get(`${BASE_URL}/api/events/${eventId}/map`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMapData(resp.data);
    } catch (err: any) {
      setError(err.response?.data?.message || "Không thể tải bản đồ");
    } finally {
      setLoading(false);
    }
  };

  const handleAreaClick = (area: Area) => {
    if (!activeAreaIds.includes(area.areaId)) {
      setErrorMessage("Không trong phiên bán vé");
      setShowErrorModal(true);
      return;
    }
    setSelectedArea(area);
    setQuantity("1");
    setShowModal(true);
  };

  const handleQuantityChange = (text: string) => {
    const val = text.replace(/[^0-9]/g, "");
    // Lấy số vé có sẵn từ phiên bán vé thay vì từ khu vực
    const sellingPhase = eventData?.sellingPhases?.find(
      (phase: any) =>
        phase.areaId === selectedArea?.areaId && phase.status === "active"
    );
    const max = sellingPhase?.ticketsAvailable || 0;
    if (val === "" || parseInt(val) <= max) setQuantity(val);
  };

  const handleConfirmQuantity = () => {
    if (selectedArea && quantity) {
      const newQuantity = parseInt(quantity);
      const phase = eventData?.sellingPhases?.find(
        (p: any) => p.areaId === selectedArea.areaId && p.status === "active"
      );
      if (!phase) {
        setErrorMessage("Không tìm thấy phiên bán vé cho khu vực này");
        setShowErrorModal(true);
        return;
      }
      setSelectedTickets([
        { area: selectedArea, quantity: newQuantity, phaseId: phase.phaseId },
      ]);
    }
    setShowModal(false);
  };

  const handleChooseOtherArea = () => {
    setShowModal(false);
    setSelectedTickets([]);
    setSelectedArea(null);
    setQuantity("1");
  };

  const handleTicketClick = (ticket: SelectedTicket) => {
    setSelectedArea(ticket.area);
    setQuantity(ticket.quantity.toString());
    setShowModal(true);
  };

  const calculateTotal = () => {
    return selectedTickets.reduce(
      (total, ticket) => total + ticket.area.price * ticket.quantity,
      0
    );
  };

  // Hàm định dạng giá tiền
  const formatPrice = (p: number) =>
    new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(p);

  // Hàm định dạng ngày (yyyy-mm-dd => dd.mm.yyyy)
  const formatDate = (dateString: string) => {
    const [year, month, day] = dateString.split("-");
    return `${day}.${month}.${year}`;
  };

  const onContainerLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setViewSize({ width, height });
  };

  const onMapStart = (e: GestureResponderEvent) => {
    const { locationX, locationY } = e.nativeEvent;
    lastPanPosition.current = { x: locationX, y: locationY };
    setIsPanning(false);
  };

  const onMapMove = (e: GestureResponderEvent) => {
    if (!mapData) return;
    const { locationX, locationY } = e.nativeEvent;
    const dx = locationX - lastPanPosition.current.x;
    const dy = locationY - lastPanPosition.current.y;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      setIsPanning(true);
    }
    setPanOffset((prev) => {
      const newX = prev.x + dx * 0.5;
      const newY = prev.y + dy * 0.5;
      const maxOffsetX = (viewSize.width * (scale - 1)) / 2;
      const maxOffsetY = (viewSize.height * (scale - 1)) / 2;
      return {
        x: Math.max(Math.min(newX, maxOffsetX), -maxOffsetX),
        y: Math.max(Math.min(newY, maxOffsetY), -maxOffsetY),
      };
    });
    lastPanPosition.current = { x: locationX, y: locationY };
  };

  const onMapRelease = (e: GestureResponderEvent) => {
    if (!mapData) return;
    const { locationX, locationY } = e.nativeEvent;
    const svgX = (locationX / viewSize.width) * mapData.mapWidth;
    const svgY = (locationY / viewSize.height) * mapData.mapHeight;
    if (isPanning) {
      setIsPanning(false);
      return;
    }
    const hit = mapData.areas.find((area) => {
      if (area.stage === true) return false;
      if (!activeAreaIds.includes(area.areaId)) return false;
      if (area.vertices && area.vertices.length > 0) {
        return isPointInPolygon(svgX, svgY, area.vertices);
      }
      return (
        svgX >= area.x &&
        svgX <= area.x + area.width &&
        svgY >= area.y &&
        svgY <= area.y + area.height
      );
    });
    if (hit) {
      console.log("Hit area:", hit.name);
      handleAreaClick(hit);
    }
    setIsPanning(false);
  };

  const isPointInPolygon = (x: number, y: number, vertices: Vertex[]) => {
    let inside = false;
    for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
      const xi = vertices[i].x,
        yi = vertices[i].y;
      const xj = vertices[j].x,
        yj = vertices[j].y;
      const intersect =
        yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  };

  const handleZoomIn = () => setScale((prev) => Math.min(prev + 0.2, 3));
  const handleZoomOut = () => setScale((prev) => Math.max(prev - 0.2, 1));
  const handleReset = () => {
    setScale(1);
    setPanOffset({ x: 0, y: 0 });
  };

  const renderMap = () => (
    <View style={styles.mapWrapper}>
      <View
        style={styles.mapContainer}
        onLayout={onContainerLayout}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={onMapStart}
        onResponderMove={onMapMove}
        onResponderRelease={onMapRelease}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${mapData?.mapWidth || 0} ${mapData?.mapHeight || 0}`}
          preserveAspectRatio="xMidYMid meet"
          style={{
            transform: [
              { translateX: panOffset.x },
              { translateY: panOffset.y },
              { scale },
            ],
          }}
        >
          {mapData?.areas.map((area) => {
            const isSelected = selectedArea?.areaId === area.areaId;
            const isActive = activeAreaIds.includes(area.areaId);
            const fillColor =
              !isActive && area.stage !== true
                ? "#eee"
                : isSelected
                ? "#e0f2e0"
                : area.fillColor === "transparent"
                ? "#ffffff"
                : area.fillColor || "#f0f0f0";
            const centerX =
              area.vertices && area.vertices.length > 0
                ? area.vertices.reduce((sum, v) => sum + v.x, 0) /
                  area.vertices.length
                : area.x + area.width / 2;
            const centerY =
              area.vertices && area.vertices.length > 0
                ? area.vertices.reduce((sum, v) => sum + v.y, 0) /
                  area.vertices.length
                : area.y + area.height / 2;

            return (
              <React.Fragment key={area.areaId}>
                {area.vertices && area.vertices.length > 0 ? (
                  <Polygon
                    points={area.vertices.map((v) => `${v.x},${v.y}`).join(" ")}
                    fill={
                      area.fillColor === "transparent" ? "#4B8037" : fillColor
                    }
                    stroke={
                      area.fillColor === "transparent" ? "#fff" : "#4B8037"
                    }
                    strokeWidth="2"
                  />
                ) : (
                  <Rect
                    x={area.x}
                    y={area.y}
                    width={area.width}
                    height={area.height}
                    fill={
                      area.fillColor === "transparent" ? "#4B8037" : fillColor
                    }
                    stroke={
                      area.fillColor === "transparent" ? "#fff" : "#4B8037"
                    }
                    strokeWidth="2"
                  />
                )}
                {area.stage !== true &&
                  area.name.split(" ").map((part, index) => (
                    <SvgText
                      key={index}
                      x={centerX}
                      y={centerY - 10 + index * 20}
                      fontSize={14}
                      fill="#fff"
                      fontWeight="bold"
                      textAnchor="middle"
                    >
                      {part}
                    </SvgText>
                  ))}
              </React.Fragment>
            );
          })}
        </Svg>
      </View>
      <View style={styles.mapControlsContainer}>
        <TouchableNativeFeedback
          onPress={handleZoomIn}
          background={TouchableNativeFeedback.Ripple(
            "rgba(255, 255, 255, 0.3)",
            false
          )}
        >
          <View style={styles.controlButton}>
            <Text style={styles.controlButtonText}>+</Text>
          </View>
        </TouchableNativeFeedback>
        <TouchableNativeFeedback
          onPress={handleZoomOut}
          background={TouchableNativeFeedback.Ripple(
            "rgba(255, 255, 255, 0.3)",
            false
          )}
        >
          <View style={styles.controlButton}>
            <Text style={styles.controlButtonText}>-</Text>
          </View>
        </TouchableNativeFeedback>
        <TouchableNativeFeedback
          onPress={handleReset}
          background={TouchableNativeFeedback.Ripple(
            "rgba(255, 255, 255, 0.3)",
            false
          )}
        >
          <View style={styles.controlButton}>
            <Text style={styles.controlButtonText}>↺</Text>
          </View>
        </TouchableNativeFeedback>
      </View>
    </View>
  );

  const renderAreaList = () => (
    <View style={styles.areaListSectionContainer}>
      <Text style={styles.areaListSectionTitle}>Chọn khu vực</Text>
      <ScrollView style={styles.areaList}>
        {mapData?.areas
          .filter((area) => area.stage !== true)
          .map((area) => {
            const isActive = activeAreaIds.includes(area.areaId);
            // Tìm phiên bán vé tương ứng với khu vực này
            const sellingPhase = eventData?.sellingPhases?.find(
              (phase: any) =>
                phase.areaId === area.areaId && phase.status === "active"
            );
            const phaseTicketsAvailable = sellingPhase?.ticketsAvailable || 0;

            return (
              <TouchableOpacity
                key={area.areaId}
                style={[
                  styles.areaItem,
                  !isActive && { backgroundColor: "#eee" },
                ]}
                onPress={() =>
                  isActive
                    ? handleAreaClick(area)
                    : setErrorMessage("Không trong phiên bán vé")
                }
                disabled={!isActive}
              >
                <Text style={[styles.areaName, !isActive && { color: "#aaa" }]}>
                  {area.name}
                </Text>
                <Text
                  style={[styles.areaPrice, !isActive && { color: "#aaa" }]}
                >
                  {formatPrice(area.price)}
                </Text>
                <Text
                  style={[styles.areaSeats, !isActive && { color: "#aaa" }]}
                >
                  {isActive ? `${phaseTicketsAvailable} vé` : "Không bán"}
                </Text>
              </TouchableOpacity>
            );
          })}
      </ScrollView>
    </View>
  );

  const renderSelectedTickets = () => (
    <View style={styles.selectedTickets}>
      <Text style={styles.selectedTicketsTitle}>Vé đã chọn:</Text>
      <ScrollView
        style={styles.selectedTicketsScroll}
        contentContainerStyle={{ paddingBottom: 4 }}
      >
        {selectedTickets.map((ticket) => (
          <TouchableOpacity
            key={ticket.area.areaId}
            style={styles.ticketItem}
            onPress={() => handleTicketClick(ticket)}
          >
            <Text style={styles.ticketName}>{ticket.area.name}</Text>
            <Text style={styles.ticketQuantity}>x{ticket.quantity}</Text>
            <Text style={styles.ticketPrice}>
              {formatPrice(ticket.area.price * ticket.quantity)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderQuantityModal = () => {
    const price = selectedArea ? selectedArea.price : 0;
    const qty = parseInt(quantity) || 0;
    const total = price * qty;

    // Lấy số vé có sẵn từ phiên bán vé
    const sellingPhase = eventData?.sellingPhases?.find(
      (phase: any) =>
        phase.areaId === selectedArea?.areaId && phase.status === "active"
    );
    const maxTickets = sellingPhase?.ticketsAvailable || 0;

    return (
      <Modal
        visible={showModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{selectedArea?.name}</Text>
            <Text
              style={{
                color: "#ff8800",
                textAlign: "center",
                marginBottom: 8,
                fontWeight: "bold",
              }}
            >
              Lưu ý: Bạn chỉ có thể chọn vé trong 1 khu vực
            </Text>
            <Text
              style={[
                styles.modalPrice,
                { color: "#00a651", fontWeight: "bold", marginBottom: 8 },
              ]}
            >
              {selectedArea?.name} - Còn {maxTickets} vé
            </Text>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 12,
              }}
            >
              <TouchableOpacity
                style={{
                  borderWidth: 1,
                  borderColor: qty === 0 ? "#ccc" : "#00a651",
                  backgroundColor: qty === 0 ? "#f5f5f5" : "#fff",
                  borderRadius: 6,
                  width: 48,
                  height: 48,
                  alignItems: "center",
                  justifyContent: "center",
                  marginRight: 8,
                }}
                onPress={() => {
                  if (qty > 0) setQuantity((qty - 1).toString());
                }}
                disabled={qty === 0}
              >
                <Text
                  style={{
                    color: qty === 0 ? "#ccc" : "#00a651",
                    fontSize: 20,
                  }}
                >
                  -
                </Text>
              </TouchableOpacity>
              <TextInput
                style={{
                  borderWidth: 1,
                  borderColor: "#ddd",
                  borderRadius: 6,
                  width: 48,
                  height: 48,
                  textAlign: "center",
                  fontSize: 18,
                  marginHorizontal: 4,
                  backgroundColor: "#fff",
                }}
                value={quantity}
                onChangeText={handleQuantityChange}
                keyboardType="numeric"
                maxLength={3}
                placeholder="0"
              />
              <TouchableOpacity
                style={{
                  borderWidth: 1,
                  borderColor: "#00a651",
                  backgroundColor: "#fff",
                  borderRadius: 6,
                  width: 48,
                  height: 48,
                  alignItems: "center",
                  justifyContent: "center",
                  marginLeft: 8,
                }}
                onPress={() => {
                  if (qty < maxTickets) setQuantity((qty + 1).toString());
                }}
                disabled={qty >= maxTickets}
              >
                <Text style={{ color: "#00a651", fontSize: 20 }}>+</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={{ alignSelf: "center", marginBottom: 16 }}
              onPress={handleChooseOtherArea}
            >
              <Text
                style={{ color: "#00a651", fontWeight: "bold", fontSize: 16 }}
              >
                Chọn khu vực khác
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={{
                backgroundColor: qty > 0 ? "#00a651" : "#e0e0e0",
                borderRadius: 8,
                paddingVertical: 14,
                alignItems: "center",
                marginTop: 4,
                marginBottom: 0,
              }}
              disabled={qty === 0}
              onPress={() => {
                if (qty > 0) handleConfirmQuantity();
              }}
            >
              <Text
                style={{
                  color: qty > 0 ? "#fff" : "#888",
                  fontWeight: "bold",
                  fontSize: 16,
                }}
              >
                {qty > 0 ? "Xác nhận số lượng vé" : "Vui lòng chọn vé"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  };

  const handleTicketSelection = async () => {
    if (selectedTickets.length === 0) {
      setErrorMessage("Vui lòng chọn ít nhất một vé");
      setShowErrorModal(true);
      return;
    }
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const ticket = selectedTickets[0];
      const resp = await TicketService.selectTickets(
        eventId,
        ticket.area.areaId,
        ticket.phaseId,
        ticket.quantity
      );
      const transactionId = resp.transactionId;

      // Tính toán TTL thực tế
      let currentTtl = resp.ttl; // TTL từ backend (remaining time)

      // Nếu không có TTL từ backend, tính từ WebSocket TTL và thời gian đã trôi qua
      if (!currentTtl && ttl && ttlStartTime) {
        const elapsedSeconds = Math.floor((Date.now() - ttlStartTime) / 1000);
        currentTtl = Math.max(0, ttl - elapsedSeconds);
      }

      // Set transaction active nếu chưa có
      if (!hasActiveTransaction && currentTtl) {
        setHasActiveTransaction(true);
        setTtlStartTime(Date.now());
        setTtl(currentTtl);
      }

      navigation.navigate("PaymentScreen", {
        eventId,
        selectedTickets,
        total: calculateTotal(),
        transactionId,
        ttl: currentTtl,
        ttlStartTime: ttlStartTime || Date.now(), // Truyền start time để PaymentScreen tính toán chính xác
      });
    } catch (err: any) {
      setErrorMessage(err.message || "Có lỗi khi tạo giao dịch");
      setShowErrorModal(true);
    } finally {
      setIsProcessing(false);
    }
  };

  const renderErrorModal = () => (
    <Modal
      visible={showErrorModal}
      transparent
      animationType="fade"
      onRequestClose={() => setShowErrorModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={[styles.modalTitle, { color: "#ff0000" }]}>Lỗi</Text>
          <Text style={styles.modalText}>{errorMessage}</Text>
          <TouchableOpacity
            style={[styles.modalButton, styles.confirmButton]}
            onPress={() => setShowErrorModal(false)}
          >
            <Text style={styles.buttonText}>Đóng</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  const renderSuccessModal = () => (
    <Modal
      visible={showSuccessModal}
      transparent
      animationType="fade"
      onRequestClose={() => setShowSuccessModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Thông báo</Text>
          {successInfo && (
            <>
              <Text style={styles.modalText}>
                Sự kiện: {successInfo.eventName}
              </Text>
              <Text style={styles.modalText}>
                Khu vực: {successInfo.areaName}
              </Text>
              <Text style={styles.modalText}>{successInfo.message}</Text>
              {successInfo.paymentUrl && (
                <>
                  <Text style={[styles.modalText, styles.paymentUrlTitle]}>
                    Link thanh toán:
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      Linking.openURL(successInfo.paymentUrl!);
                      setShowSuccessModal(false);
                    }}
                  >
                    <Text style={[styles.modalText, styles.paymentUrl]}>
                      Nhấn vào đây để thanh toán
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </>
          )}
          <TouchableOpacity
            style={[styles.modalButton, styles.confirmButton]}
            onPress={() => setShowSuccessModal(false)}
          >
            <Text style={styles.buttonText}>Đóng</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  if (loading)
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#008000" />
      </View>
    );
  if (error)
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );

  return (
    <View style={styles.container}>
      <View style={styles.headerContainer}>
        <View style={styles.titleRow}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#008000" />
          </TouchableOpacity>
          <View style={styles.titleContainer}>
            <Text style={styles.eventName}>{eventName}</Text>
            <Text style={styles.dateTimeText}>
              {formatDate(eventDate)} _ {eventTime}
            </Text>
          </View>
        </View>
      </View>
      {renderMap()}
      {renderAreaList()}
      {renderSelectedTickets()}
      <TouchableOpacity
        style={[styles.totalButton, isProcessing && styles.disabledButton]}
        onPress={handleTicketSelection}
        disabled={isProcessing}
      >
        <Text style={styles.totalButtonText}>
          {isProcessing
            ? "Đang xử lý..."
            : `Tổng tiền: ${formatPrice(calculateTotal())}`}
        </Text>
      </TouchableOpacity>
      {renderQuantityModal()}
      {renderSuccessModal()}
      {renderErrorModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    padding: wp(4),
  },
  headerContainer: {
    marginBottom: hp(2),
    marginTop: hp(3),
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  backButton: {
    marginRight: wp(2),
    padding: wp(1),
  },
  titleContainer: {
    flex: 1,
  },
  eventName: {
    fontSize: wp(4),
    fontWeight: "500",
    color: "#008000",
    marginBottom: hp(0.5),
  },
  dateTimeText: {
    fontSize: wp(3.5),
    color: "#555",
  },
  mapWrapper: {
    width: "100%",
    aspectRatio: 4 / 3,
    position: "relative",
    marginBottom: hp(2),
  },
  mapContainer: {
    width: "100%",
    height: "100%",
    backgroundColor: "#f0f0f0",
    borderRadius: wp(2),
    overflow: "hidden",
  },
  mapControlsContainer: {
    position: "absolute",
    right: wp(2),
    top: wp(2),
    zIndex: 9999,
    backgroundColor: "transparent",
    borderRadius: wp(2),
    padding: wp(1),
  },
  controlButton: {
    width: wp(10),
    height: wp(10),
    backgroundColor: "#008000",
    borderRadius: wp(2),
    justifyContent: "center",
    alignItems: "center",
    marginBottom: wp(1),
    elevation: 3,
  },
  controlButtonText: {
    color: "#fff",
    fontSize: wp(5),
    fontWeight: "bold",
  },
  areaList: {
    maxHeight: hp(20),
    marginBottom: hp(2),
  },
  areaItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: wp(3),
    backgroundColor: "#f8f8f8",
    borderRadius: wp(2),
    marginBottom: hp(1),
  },
  areaName: {
    fontSize: wp(4),
    fontWeight: "500",
    color: "#333",
    flex: 1,
  },
  areaPrice: {
    fontSize: wp(4),
    color: "#008000",
    marginHorizontal: wp(2),
  },
  areaSeats: {
    fontSize: wp(3.5),
    color: "#666",
  },
  selectedTickets: {
    marginBottom: hp(2),
  },
  selectedTicketsTitle: {
    fontSize: wp(4),
    fontWeight: "bold",
    color: "#333",
    marginBottom: hp(1),
  },
  selectedTicketsScroll: {
    maxHeight: 2 * 56,
  },
  ticketItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: wp(3),
    backgroundColor: "#e0f2e0",
    borderRadius: wp(2),
    marginBottom: hp(1),
  },
  ticketName: {
    fontSize: wp(4),
    color: "#333",
    flex: 1,
  },
  ticketQuantity: {
    fontSize: wp(4),
    color: "#666",
    marginHorizontal: wp(2),
  },
  ticketPrice: {
    fontSize: wp(4),
    color: "#008000",
    fontWeight: "500",
  },
  totalButton: {
    backgroundColor: "#008000",
    padding: wp(3),
    borderRadius: wp(2),
    alignItems: "center",
    marginBottom: hp(2),
  },
  totalButtonText: {
    color: "#fff",
    fontSize: wp(4.5),
    fontWeight: "bold",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: wp(2),
    padding: wp(4),
    width: wp(80),
  },
  modalTitle: {
    fontSize: wp(5),
    fontWeight: "bold",
    color: "#333",
    marginBottom: hp(1),
    textAlign: "center",
  },
  modalPrice: {
    fontSize: wp(4.5),
    color: "#008000",
    textAlign: "center",
    marginBottom: hp(1),
  },
  modalText: {
    fontSize: wp(4),
    color: "#333",
    marginBottom: hp(1),
    textAlign: "center",
  },
  paymentUrlTitle: {
    fontWeight: "bold",
    marginTop: hp(2),
  },
  paymentUrl: {
    color: "#008000",
    textDecorationLine: "underline",
  },
  modalButton: {
    flex: 1,
    padding: wp(3),
    borderRadius: wp(2),
    alignItems: "center",
    marginHorizontal: wp(2),
  },
  confirmButton: {
    backgroundColor: "#008000",
  },
  buttonText: {
    fontSize: wp(4),
    fontWeight: "500",
    color: "#fff",
  },
  errorText: {
    fontSize: wp(4),
    color: "red",
    textAlign: "center",
  },
  areaListSectionTitle: {
    fontSize: wp(4.2),
    fontWeight: "bold",
    color: "#333",
    marginBottom: hp(1),
    marginLeft: 2,
  },
  areaListSectionContainer: {
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
    paddingTop: hp(2),
    marginTop: hp(1),
  },
  disabledButton: {
    backgroundColor: "#cccccc",
  },
});

export default AreaSelection;
