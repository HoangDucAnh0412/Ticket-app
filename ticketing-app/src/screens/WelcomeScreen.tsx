import React, { useEffect } from 'react';
import { Image, View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { RootStackParamList } from '../../types/route';
import { OPENSANS_REGULAR } from "../../utils/const";
import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';
import { TabletStyle } from '../../utils/TabletStyle';

const WelcomeScreen = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>()


  // Hàm xóa JWT khi click vào Continue as Guest và điều hướng đến HomeScreen
  const handleContinueAsGuest = async () => {
    try {
      await AsyncStorage.removeItem('jwt'); // Xóa JWT nếu tồn tại
      navigation.navigate('HomeScreen'); 
    } catch (error) {
      console.error('Error removing JWT:', error);
    }
  };

  return (
    <View style={styles.container}>
      {/* Ảnh nền */}
      <View style={styles.imageContainer}>
        <Image
          style={styles.welcomePic}
          source={require('../../assets/WelcomePic.jpg')} 
        />
        <Text style={styles.h1}>Trọn Khoảnh - Trọn Vẹn</Text>
      </View>
      <Text style={styles.h2}>Một ứng dụng – Mọi trải nghiệm</Text>

      {/* Create Account */}
      <TouchableOpacity
        style={styles.buttonCreate}
        onPress={() => navigation.navigate('RegisterScreen')}
      >
        <Text style={styles.buttonCreateText}>Tạo tài khoản</Text>
      </TouchableOpacity>

      {/* Sign In */}
      <TouchableOpacity
        style={styles.buttonSign}
        onPress={() => navigation.navigate('LoginScreen')}
      >
        <Text style={styles.buttonSignText}>Đăng nhập</Text>
      </TouchableOpacity>

      {/* Continue as Guest */}
      <TouchableOpacity onPress={handleContinueAsGuest}>
        <Text style={styles.guestText}>Tiếp tục với tư cách khách</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    paddingBottom: hp('3%'),
    fontFamily: OPENSANS_REGULAR,
  },
  imageContainer: {
    width: '100%',
    height: hp('66.67%'), 
    position: 'relative',
  },
  welcomePic: {
    width: '100%',
    height: '100%',
  },
  h1: {
    position: 'absolute',
    bottom: TabletStyle(hp('-2%'), hp('-1%')),
    width: wp('100%'),
    textAlign: 'center',
    fontSize: TabletStyle(wp('5%'), wp('6%')), 
    fontWeight: 'bold',
    color: '#000',
  },
  h2: {
    fontSize: TabletStyle(wp('3.5%'), wp('4%')),
    color: '#666',
    textAlign: 'center',
    marginVertical: hp('1%'),
    marginTop: TabletStyle(hp('3%'), hp('2%')),
  },
  buttonCreate: {
    backgroundColor: '#008000',
    paddingVertical: hp('1.8%'),
    width: TabletStyle('75%', '85%'),
    borderRadius: wp('6%'),
    alignItems: 'center',
    marginTop: TabletStyle(hp('3%'), hp('3%')),
  },
  buttonCreateText: {
    color: '#fff',
    fontSize: TabletStyle(wp('3.5%'), wp('4%')),
    fontWeight: 'bold',
  },
  buttonSign: {
    borderWidth: wp('0.5%'),
    borderColor: '#008000',
    paddingVertical: hp('1.8%'),
    width: TabletStyle('75%', '85%'),
    borderRadius: wp('6%'),
    alignItems: 'center',
    marginTop: TabletStyle(hp('2%'), hp('2%')),
  },
  buttonSignText: {
    color: '#008000',
    fontSize: TabletStyle(wp('3.5%'), wp('4%')),
    fontWeight: 'bold',
  },
  guestText: {
    color: '#008000',
    fontSize: TabletStyle(wp('3.5%'), wp('4%')),
    fontWeight: 'bold',
    marginTop: hp('2%'),
  },
});

export default WelcomeScreen;