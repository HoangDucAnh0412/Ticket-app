import React, { useRef } from "react";
import { View, Alert } from "react-native";
import { WebView } from "react-native-webview";
import { useRoute, useNavigation } from "@react-navigation/native";

const WebviewScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation();
  const { url, transactionId, ticket } = route.params;
  const webviewRef = useRef(null);

  // Inject JS để kiểm tra nội dung trang
  const injectedJS = `
    setTimeout(function() {
      if (document.body && document.body.innerText.includes("Thanh toán thành công")) {
        window.ReactNativeWebView.postMessage("PAYMENT_SUCCESS");
      }
    }, 500);
    true;
  `;

  const handleMessage = (event: any) => {
    if (event.nativeEvent.data === "PAYMENT_SUCCESS") {
      Alert.alert("Thanh toán thành công", "Bạn đã thanh toán thành công!", [
        {
          text: "Xem vé",
          onPress: () => {
            navigation.reset({
              index: 0,
              routes: [
                {
                  name: "HomeScreen",
                  state: {
                    index: 1, // tab thứ 2
                    routes: [{ name: "HomeTab" }, { name: "MyTicketsScreen" }],
                  },
                },
              ],
            });
          },
        },
      ]);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <WebView
        ref={webviewRef}
        source={{ uri: url }}
        injectedJavaScript={injectedJS}
        onMessage={handleMessage}
      />
    </View>
  );
};

export default WebviewScreen;
