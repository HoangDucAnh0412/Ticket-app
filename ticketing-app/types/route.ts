export type RootStackParamList = {
  OpenScreen: undefined;
  WelcomeScreen: undefined;
  RegisterScreen: undefined;
  LoginScreen: undefined;
  HomeScreen: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassScreen: undefined;
  ProfileScreen: undefined;
  MyTicketsScreen: undefined;
  FavoritesScreen: undefined;
  EditProfileScreen: undefined;
  CategoryDetails: undefined;
  EventDetails: undefined;
  QueueScreen: undefined;
  PaymentScreen: undefined;
  WebviewScreen: undefined;
  SearchResultsScreen: undefined;
  EventMap: undefined;
  NotificationScreen: undefined;
  TicketDetailScreen: {
    ticket: {
      ticketCode: string;
      status: string;
      purchaseDate: string;
      price: number;
      transactionId: string;
      eventName: string;
      areaName: string;
      phaseStartTime: string;
      phaseEndTime: string;
      eventDate: string;
      eventTime: string;
      eventLocation: string;
      paymentMethod: string;
    };
  };
  HomeTab: undefined;

  error: any;
};
