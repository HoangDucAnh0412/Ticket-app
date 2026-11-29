import { Dimensions } from 'react-native';

const { width } = Dimensions.get('window');
const isTablet = width >= 768; // Define tablet threshold

export const TabletStyle = (tabletStyle: any, phoneStyle: any) => {
  return isTablet ? tabletStyle : phoneStyle;
};

export const isDeviceTablet = isTablet;