import React, {
  useEffect,
  useState,
  useImperativeHandle,
  forwardRef,
} from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import axios from "axios";
import { BASE_URL } from "../../utils/const";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import { TabletStyle } from "../../utils/TabletStyle";

// Gán API lấy danh sách danh mục sự kiện
const CATEGORIES_LIST_ENDPOINT = `${BASE_URL}/api/events/public/categories`;

// Kiểu dữ liệu cho Danh mục
// categoryId: Mã danh mục, name: Tên danh mục, description: Mô tả (không bắt buộc)
type Category = {
  categoryId: number;
  name: string;
  description?: string; // Không cần description
};

const CategorySection = forwardRef((_, ref) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const navigation = useNavigation<any>();

  // Hàm lấy danh sách danh mục (phương thức GET)
  const fetchCategories = async () => {
    setLoading(true);
    try {
      const response = await axios.get<Category[]>(CATEGORIES_LIST_ENDPOINT);

      // Thêm "Tất cả sự kiện" vào đầu danh sách danh mục
      const allEventsCategory: Category = {
        categoryId: 0,
        name: "Tất cả sự kiện",
      };
      setCategories([allEventsCategory, ...response.data]);
    } catch (error: any) {
      console.error(
        "Lỗi khi tải danh sách danh mục:",
        error.response || error.message
      );
    } finally {
      setLoading(false);
    }
  };

  // Cho phép HomeScreen gọi fetchCategories thông qua ref
  useImperativeHandle(ref, () => ({
    fetchCategories,
  }));

  // Sử dụng useEffect để gọi fetchCategories (chỉ chạy 1 lần)
  useEffect(() => {
    fetchCategories();
  }, []);

  // Hiển thị loading
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#008000" />
      </View>
    );
  }

  // Hiển thị danh sách danh mục
  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoriesContainer}
      >
        {/* Lặp qua từng danh mục */}
        {categories.map((category) => (
          <TouchableOpacity
            key={category.categoryId}
            style={styles.categoryItem}
            onPress={() =>
              navigation.navigate("CategoryDetails", {
                categoryId: category.categoryId,
                name: category.name,
              })
            }
          >
            <Text style={styles.categoryText}>{category.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#fff",
    paddingVertical: hp("2%"),
  },
  categoriesContainer: {
    paddingHorizontal: wp("5%"),
    paddingVertical: hp("1%"),
  },
  categoryItem: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: wp("5%"),
    paddingVertical: hp("1%"),
    paddingHorizontal: wp("4%"),
    marginRight: wp("2%"),
  },
  categoryText: {
    fontSize: TabletStyle(wp("3%"), wp("4%")),
    color: "#333",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});

export default CategorySection;
