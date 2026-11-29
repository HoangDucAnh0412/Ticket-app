import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import HomeScreen from "../screens/HomeScreen";
import ProfileScreen from "../screens/ProfileScreen";
import MyTicketsScreen from "../screens/MyTicketsScreen";
import FavoritesScreen from "../screens/FavoritesScreen";
import { RootStackParamList } from "../../types/route";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import { TabletStyle } from "../../utils/TabletStyle";
import { useNavigation } from "@react-navigation/native";

const Tab = createBottomTabNavigator<RootStackParamList>();

// Tạo thanh điều hướng dưới cùng bằng thư viện react-navigation/bottom-tabs
const HomeTabNavigator = () => {
  const insets = useSafeAreaInsets(); // Lấy giá trị safe area từ thiết bị
  const navigation = useNavigation();

  const paddingTop = hp("1%"); // Khoảng cách từ viền trên tới icon là 1% chiều cao
  const paddingBottom = Math.max(insets.bottom, hp("0.5%")); // Khoảng cách từ viền dưới tới icon là 0.5% chiều cao. Nếu có thanh điều hướng sẽ tăng thêm 10% chiều cao của insets.bottom
  const baseTabBarHeight = hp("7%"); // Tổng chiều cao tối thiểu để chứa nội dung (icon và chữ)
  const tabBarHeight = baseTabBarHeight + paddingTop + paddingBottom; // Tổng chiều cao của Navbar đảm bảo. Thanh navbar không bị che bởi thanh điều hướng (nếu có)

  // Khai báo loại Icons cho từng trang
  const icons = {
    HomeTab: "home-outline",
    MyTicketsScreen: "ticket-outline",
    FavoritesScreen: "heart-outline",
    ProfileScreen: "person-outline",
  } as const;

  return (
    // Khai báo screenOptions với { route } là một object
    // Mục đích: Router đại diện cho tab hiện tại (Trang chủ, Hồ sơ,...)
    <Tab.Navigator
      screenOptions={({ route, navigation }) => ({
        headerShown: true,
        tabBarActiveTintColor: "#000000",
        tabBarInactiveTintColor: "#8E8E8E",
        tabBarLabelPosition: "below-icon",
        tabBarLabelStyle: {
          fontSize: TabletStyle(wp("2%"), wp("2.5%")),
          marginTop: hp("0.2%"),
        },
        tabBarIconStyle: {
          marginBottom: 0,
          alignSelf: "center",
        },
        tabBarStyle: {
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: tabBarHeight,
          backgroundColor: "#F8F8F8",
          borderTopWidth: wp("0.3%"),
          borderTopColor: "#F8F8F8",
          paddingTop: paddingTop,
          paddingBottom: Math.max(insets.bottom, hp("1.5%")),
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -hp("0.25%") },
          shadowOpacity: 0.1,
          shadowRadius: wp("1%"),
          elevation: 5,
        },
        tabBarIcon: ({ color }) => (
          <Ionicons
            name={icons[route.name as keyof typeof icons]}
            size={TabletStyle(hp("2.5%"), hp("3.5%"))}
            color={color}
          />
        ),
        headerLeft: () => {
          if (route.name !== "HomeTab") {
            return (
              <Ionicons
                name="arrow-back"
                size={24}
                color="#000"
                style={{ marginLeft: 16, marginRight: 16 }}
                onPress={() => navigation.navigate("HomeTab")}
              />
            );
          }
          return null;
        },
      })}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{
          title: "Trang chủ",
          headerShown: false,
        }}
      />
      <Tab.Screen
        name="MyTicketsScreen"
        component={MyTicketsScreen}
        options={{
          title: "Vé của tôi",
        }}
      />
      <Tab.Screen
        name="FavoritesScreen"
        component={FavoritesScreen}
        options={{
          title: "Yêu thích",
        }}
      />
      <Tab.Screen
        name="ProfileScreen"
        component={ProfileScreen}
        options={{
          title: "Hồ sơ",
          headerShown: false,
        }}
      />
    </Tab.Navigator>
  );
};

export default HomeTabNavigator;
