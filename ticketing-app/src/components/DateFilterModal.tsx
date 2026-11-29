import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Platform,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";

// Định nghĩa kiểu dữ liệu cho props của Modal lọc ngày
// Các props: visible (hiển thị), onApply (áp dụng), onReset (đặt lại), onClose (đóng), initialDateFrom (ngày bắt đầu), initialDateTo (ngày kết thúc)
type DateFilterModalProps = {
  visible: boolean;
  onApply: (dateFrom: string | null, dateTo: string | null) => void;
  onReset: () => void;
  onClose: () => void;
  initialDateFrom: string | null;
  initialDateTo: string | null;
};

const DateFilterModal: React.FC<DateFilterModalProps> = ({
  visible,
  onApply,
  onReset,
  onClose,
  initialDateFrom,
  initialDateTo,
}) => {
  // State lưu ngày bắt đầu và ngày kết thúc
  const [dateFrom, setDateFrom] = useState<Date | null>(
    initialDateFrom ? new Date(initialDateFrom) : null
  );
  const [dateTo, setDateTo] = useState<Date | null>(
    initialDateTo ? new Date(initialDateTo) : null
  );
  // State hiển thị DateTimePicker
  const [showDatePicker, setShowDatePicker] = useState<{
    type: "from" | "to";
    visible: boolean;
  }>({ type: "from", visible: false });

  // Hàm xử lý khi chọn ngày bắt đầu
  const onChangeDateFrom = (event: any, selectedDate?: Date) => {
    setShowDatePicker({ ...showDatePicker, visible: Platform.OS === "ios" });
    if (selectedDate) {
      setDateFrom(selectedDate);
      if (!dateTo || selectedDate > dateTo) {
        setDateTo(selectedDate);
      }
    }
  };
  // Hàm xử lý khi chọn ngày kết thúc
  const onChangeDateTo = (event: any, selectedDate?: Date) => {
    setShowDatePicker({ ...showDatePicker, visible: Platform.OS === "ios" });
    if (selectedDate) {
      setDateTo(selectedDate);
      if (!dateFrom || selectedDate < dateFrom) {
        setDateFrom(selectedDate);
      }
    }
  };

  // Hàm áp dụng bộ lọc ngày, chuyển định dạng Date sang chuỗi yyyy-mm-dd
  const handleApply = () => {
    onApply(
      dateFrom ? dateFrom.toISOString().split("T")[0] : null,
      dateTo ? dateTo.toISOString().split("T")[0] : null
    );
  };

  // Hàm đặt lại bộ lọc ngày, xóa ngày bắt đầu và kết thúc
  const handleReset = () => {
    setDateFrom(null);
    setDateTo(null);
    onReset();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Chọn khoảng ngày</Text>
            <TouchableOpacity onPress={onClose} accessibilityLabel="Đóng modal">
              <Ionicons name="close" size={hp(2.5)} color="#000" />
            </TouchableOpacity>
          </View>

          <View style={styles.datePickerContainer}>
            <TouchableOpacity
              style={styles.datePickerButton}
              onPress={() => setShowDatePicker({ type: "from", visible: true })}
            >
              <Text style={styles.datePickerText}>
                {dateFrom ? dateFrom.toISOString().split("T")[0] : "Từ ngày"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.datePickerButton}
              onPress={() => setShowDatePicker({ type: "to", visible: true })}
            >
              <Text style={styles.datePickerText}>
                {dateTo ? dateTo.toISOString().split("T")[0] : "Đến ngày"}
              </Text>
            </TouchableOpacity>

            {showDatePicker.visible && (
              <DateTimePicker
                value={
                  showDatePicker.type === "from"
                    ? dateFrom || new Date()
                    : dateTo || new Date()
                }
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={
                  showDatePicker.type === "from"
                    ? onChangeDateFrom
                    : onChangeDateTo
                }
                minimumDate={
                  showDatePicker.type === "to"
                    ? dateFrom || undefined
                    : new Date()
                }
              />
            )}
          </View>

          {/* Nút hành động */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={styles.resetButton}
              onPress={handleReset}
              accessibilityLabel="Xóa ngày"
            >
              <Text style={styles.buttonTextClear}>Xóa</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.applyButton}
              onPress={handleApply}
              accessibilityLabel="Áp dụng bộ lọc"
            >
              <Text style={styles.buttonTextApply}>Áp dụng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: wp(4),
    borderTopRightRadius: wp(4),
    padding: wp(4),
    maxHeight: hp(50),
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: hp(2),
  },
  modalTitle: {
    fontSize: wp(4),
    fontWeight: "bold",
    color: "#1E293B",
  },
  datePickerContainer: {
    marginBottom: hp(2),
  },
  datePickerButton: {
    backgroundColor: "#F1F5F9",
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: "center",
    borderColor: "#94A3B8",
    borderWidth: 1,
  },
  datePickerText: {
    fontSize: wp(3.5),
    color: "#0F0E0D",
  },
  buttonContainer: {
    marginTop: hp(2),
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  applyButton: {
    backgroundColor: "#008000",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    flex: 1,
    marginRight: 5,
  },
  resetButton: {
    borderWidth: 1,
    borderColor: "#008000",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    flex: 1,
    marginLeft: 5,
  },
  buttonTextClear: {
    color: "#008000",
    fontSize: wp(4),
    fontWeight: "600",
  },
  buttonTextApply: {
    color: "#FFFFFF",
    fontSize: wp(4),
    fontWeight: "600",
  },
});

export default DateFilterModal;
