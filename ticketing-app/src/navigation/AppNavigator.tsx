import React from "react";
import { TouchableOpacity } from "react-native";
import { createStackNavigator } from "@react-navigation/stack";
import { Ionicons } from "@expo/vector-icons";
import OpenScreen from "../screens/OpenScreen";
import WelcomeScreen from "../screens/WelcomeScreen";
import RegisterScreen from "../screens/RegisterScreen";
import LoginScreen from "../screens/LoginScreen";
import ForgotPassScreen from "../screens/ForgotPassScreen";
import HomeTabNavigator from "./HomeTabNavigator";
import { RootStackParamList } from "../../types/route";
import EditProfileScreen from "screens/EditProfileScreen";
import CategoryDetails from "../components/CategoryDetails";
import EventDetails from "../components/EventDetails";
import SearchResultsScreen from "components/SearchResultsScreen";
import QueueScreen from "components/QueueScreen";
import PaymentScreen from "screens/PaymentScreen";
import WebviewScreen from "screens/WebviewScreen";
import TicketDetailScreen from "screens/TicketDetailScreen";
import EventMapScreen from "screens/EventMapScreen";
import NotificationScreen from "screens/NotificationScreen";
const Stack = createStackNavigator<RootStackParamList>();
// Tạo nút Back Navigation giữa các màn hình băng thư viện @react-navigation/stack

const AppNavigator = () => {
  return (
    // Mặc định trang đầu mở lên là trang OpenScreen
    <Stack.Navigator initialRouteName="OpenScreen">
      <Stack.Screen
        name="OpenScreen"
        component={OpenScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="WelcomeScreen"
        component={WelcomeScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="RegisterScreen"
        component={RegisterScreen}
        options={{ headerTitle: "Tạo tài khoản" }}
      />
      <Stack.Screen
        name="LoginScreen"
        component={LoginScreen}
        options={{ headerTitle: "Đăng nhập" }}
      />
      <Stack.Screen
        name="ForgotPassScreen"
        component={ForgotPassScreen}
        options={{ headerTitle: "Quên mật khẩu" }}
      />
      <Stack.Screen
        name="HomeScreen"
        component={HomeTabNavigator}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="EditProfileScreen"
        component={EditProfileScreen}
        options={{ headerTitle: "Chỉnh sửa hồ sơ" }}
      />
      <Stack.Screen
        name="CategoryDetails"
        component={CategoryDetails}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="EventDetails"
        component={EventDetails}
        options={{ title: "Chi tiết sự kiện" }}
      />
      <Stack.Screen
        name="QueueScreen"
        component={QueueScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="PaymentScreen"
        component={PaymentScreen}
        options={{ title: "Thông tin thanh toán" }}
      />
      <Stack.Screen name="WebviewScreen" component={WebviewScreen} />
      <Stack.Screen
        name="EventMap"
        component={EventMapScreen}
        options={{ title: "Bản đồ các sự kiện" }}
      />
      <Stack.Screen
        name="TicketDetailScreen"
        component={TicketDetailScreen}
        options={({ navigation }) => ({
          title: "Chi tiết vé",
          headerLeft: () => (
            <TouchableOpacity
              onPress={() =>
                navigation.navigate("HomeScreen", { screen: "MyTicketsScreen" })
              }
              style={{ marginLeft: 16,marginRight: 16  }}
            >
              <Ionicons name="arrow-back" size={24} color="#000" />
            </TouchableOpacity>
          ),
        })}
      />
      <Stack.Screen
        name="NotificationScreen"
        component={NotificationScreen}
        options={{ title: "Thông báo" }}
      />
      <Stack.Screen
        name="SearchResultsScreen"
        component={SearchResultsScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
};

export default AppNavigator;
