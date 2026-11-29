import React, { useEffect, useState, useRef } from "react";
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Text,
  Dimensions,
  TouchableOpacity,
} from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE, Region } from "react-native-maps";
import axios from "axios";
import { BASE_URL } from "../../utils/const";
import { Ionicons } from "@expo/vector-icons";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import { useNavigation } from "@react-navigation/native";

// API endpoint cho danh sách sự kiện
const EVENTS_ENDPOINT = `${BASE_URL}/api/events/public`;

// Kiểu dữ liệu cho sự kiện
type Event = {
  eventId: number;
  name: string;
  location: string;
  date: string;
  time: string;
  imageUrl: string;
};

// Kiểu dữ liệu cho tọa độ
type Coordinates = {
  latitude: number;
  longitude: number;
};

const EventMapScreen = () => {
  const navigation = useNavigation();
  const [events, setEvents] = useState<Event[]>([]);
  const [eventCoordinates, setEventCoordinates] = useState<
    Map<number, Coordinates>
  >(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mapRef = useRef<MapView>(null);
  const [currentRegion, setCurrentRegion] = useState<Region>({
    latitude: 16.047079,
    longitude: 108.20623,
    latitudeDelta: 10,
    longitudeDelta: 10,
  });

  // Hàm lấy danh sách sự kiện
  const fetchEvents = async () => {
    try {
      const response = await axios.get(EVENTS_ENDPOINT);
      setEvents(response.data);
    } catch (error) {
      setError("Không thể tải danh sách sự kiện");
      console.error("Lỗi khi tải sự kiện:", error);
    }
  };

  // Hàm lấy tọa độ từ địa chỉ
  const getCoordinates = async (location: string, eventId: number) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          location + ", Vietnam"
        )}&format=json`,
        {
          headers: {
            "User-Agent": "event-ticketing-app/1.0",
            "Accept-Language": "vi",
          },
        }
      );
      const data = await response.json();

      if (data && data.length > 0) {
        setEventCoordinates((prev) =>
          new Map(prev).set(eventId, {
            latitude: parseFloat(data[0].lat),
            longitude: parseFloat(data[0].lon),
          })
        );
      }
    } catch (error) {
      console.error("Lỗi khi lấy tọa độ:", error);
    }
  };

  // Hàm zoom in với mức zoom sâu hơn
  const handleZoomIn = () => {
    const newRegion = {
      ...currentRegion,
      latitudeDelta: currentRegion.latitudeDelta / 2,
      longitudeDelta: currentRegion.longitudeDelta / 2,
    };
    if (newRegion.latitudeDelta >= 0.001) {
      setCurrentRegion(newRegion);
      mapRef.current?.animateToRegion(newRegion, 500);
    }
  };

  // Hàm zoom out
  const handleZoomOut = () => {
    const newRegion = {
      ...currentRegion,
      latitudeDelta: currentRegion.latitudeDelta * 2,
      longitudeDelta: currentRegion.longitudeDelta * 2,
    };
    if (newRegion.latitudeDelta <= 20) {
      setCurrentRegion(newRegion);
      mapRef.current?.animateToRegion(newRegion, 500);
    }
  };

  // Hàm reset về vị trí ban đầu
  const handleReset = () => {
    const initialRegion = {
      latitude: 16.047079,
      longitude: 108.20623,
      latitudeDelta: 10,
      longitudeDelta: 10,
    };
    setCurrentRegion(initialRegion);
    mapRef.current?.animateToRegion(initialRegion, 500);
  };

  // Hàm cập nhật region khi map di chuyển
  const onRegionChangeComplete = (region: Region) => {
    setCurrentRegion(region);
  };

  // Hàm xử lý khi click vào tên sự kiện
  const handleEventPress = (event: Event) => {
    navigation.navigate("EventDetails", {
      eventId: event.eventId,
    });
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await fetchEvents();
      setLoading(false);
    };
    loadData();
  }, []);

  useEffect(() => {
    events.forEach((event) => {
      getCoordinates(event.location, event.eventId);
    });
  }, [events]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#008000" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={currentRegion}
        onRegionChangeComplete={onRegionChangeComplete}
        maxZoomLevel={20}
        minZoomLevel={3}
      >
        {events.map((event) => {
          const coordinates = eventCoordinates.get(event.eventId);
          if (coordinates) {
            return (
              <Marker
                key={event.eventId}
                coordinate={coordinates}
                title={event.name}
                description={`${event.date} - ${event.time}`}
                onCalloutPress={() => handleEventPress(event)}
              >
                <View style={styles.markerContainer}>
                  <Ionicons name="location" size={24} color="#008000" />
                </View>
              </Marker>
            );
          }
          return null;
        })}
      </MapView>

      {/* Nút điều khiển zoom và reset */}
      <View style={styles.controlsContainer}>
        <TouchableOpacity style={styles.controlButton} onPress={handleZoomIn}>
          <Ionicons name="add" size={24} color="#000" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.controlButton} onPress={handleZoomOut}>
          <Ionicons name="remove" size={24} color="#000" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.controlButton} onPress={handleReset}>
          <Ionicons name="refresh" size={24} color="#000" />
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
  map: {
    width: Dimensions.get("window").width,
    height: Dimensions.get("window").height,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: wp(5),
  },
  errorText: {
    fontSize: wp(4),
    color: "red",
    textAlign: "center",
  },
  markerContainer: {
    backgroundColor: "white",
    padding: 5,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#008000",
  },
  controlsContainer: {
    position: "absolute",
    right: wp(4),
    bottom: hp(4),
    backgroundColor: "white",
    borderRadius: 8,
    padding: 8,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  controlButton: {
    backgroundColor: "white",
    padding: 8,
    borderRadius: 4,
    marginVertical: 4,
    alignItems: "center",
    justifyContent: "center",
    width: wp(10),
    height: wp(10),
  },
});

export default EventMapScreen;
