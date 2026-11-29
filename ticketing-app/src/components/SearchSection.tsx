import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { widthPercentageToDP as wp, heightPercentageToDP as hp } from "react-native-responsive-screen";

const SearchSection = () => {
  const navigation = useNavigation<any>();

  return (
    <View style={styles.container}>
      
      {/* Thanh tìm kiếm */}
      <TouchableOpacity
        onPress={() => navigation.navigate("SearchResultsScreen")} // Khi bấm vào thanh tìm kiếm sẽ chuyển sang màn hình tìm kiếm Search Results Screen
        style={styles.searchInputContainer}
      >
        <Ionicons name="search" size={hp(2.5)} color="#999" style={styles.icon} />
        <Text style={styles.placeholderText}>Tìm kiếm tên, địa điểm sự kiện</Text>      
        </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: wp(4),
    marginTop: hp(2),
  },
  searchInputContainer: {
    flexDirection: "row",
    backgroundColor: "#F8F8F8",
    borderRadius: wp(4),
    paddingHorizontal: wp(3),
    alignItems: "center",
    height: hp(6),
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  placeholderText: {
    flex: 1,
    fontSize: hp(2),
    color: "#999",
  },
  icon: {
    marginRight: wp(2),
  },

});

export default SearchSection;