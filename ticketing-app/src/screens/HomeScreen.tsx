import React, { useState, useRef } from "react";
import {
  View,
  ScrollView,
  SafeAreaView,
  StatusBar,
  RefreshControl,
  StyleSheet,
} from "react-native";
import BannerSection from "../components/BannerSection";
import HeaderSection from "../components/HeaderSection";
import SearchSection from "../components/SearchSection";
import CategorySection from "../components/CategorySection";
import HotSectionList from "../components/HotSectionList";
import CategorySectionList from "../components/CategorySectionList";
import UpcomingEventsSection from "../components/UpcomingEventsSection";

const HomeScreen = () => {
  const [refreshing, setRefreshing] = useState(false);
  const bannerSectionRef = useRef<any>(null); // Tham chiếu đến phần Banner
  const categorySectionRef = useRef<any>(null); // Tham chiếu đến phần Danh mục
  const hotSectionListRef = useRef<any>(null); // Tham chiếu đến phần Sự kiện nổi bật
  const categorySectionListRef = useRef<any>(null); // Tham chiếu đến phần Danh sách danh mục
  const upcomingEventsSectionRef = useRef<any>(null); // Tham chiếu đến phần Sự kiện sắp tới

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      // Làm mới dữ liệu cho tất cả các phần
      if (bannerSectionRef.current) {
        await bannerSectionRef.current.fetchBanners();
      }
      if (categorySectionRef.current) {
        await categorySectionRef.current.fetchCategories();
      }
      if (hotSectionListRef.current) {
        await hotSectionListRef.current.fetchHotEvents();
      }
      if (categorySectionListRef.current) {
        await categorySectionListRef.current.fetchCategoryData();
      }
      if (upcomingEventsSectionRef.current) {
        await upcomingEventsSectionRef.current.fetchEvents();
      }
    } catch (error) {
      console.error("Lỗi khi làm mới dữ liệu:", error);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 20 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        <HeaderSection />
        <SearchSection />
        <CategorySection ref={categorySectionRef} />
        <BannerSection ref={bannerSectionRef} />

        <HotSectionList ref={hotSectionListRef} />
        <UpcomingEventsSection ref={upcomingEventsSectionRef} />
        <CategorySectionList ref={categorySectionListRef} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
});

export default HomeScreen;
