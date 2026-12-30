import React from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { HardwareProvider } from './src/hardware/HardwareContext';
import { SessionProvider, useSession } from './src/context/SessionContext';
import { KioskFrame } from './src/components/KioskFrame';
import { IdleManager } from './src/components/IdleManager';
import { ReceiptPreviewModal } from './src/components/ReceiptPreviewModal';
import { ScreenTransition } from './src/components/Motion';
import { HomeScreen } from './src/screens/HomeScreen';
import { BiometricSelectScreen } from './src/screens/BiometricSelectScreen';
import { EktpVerifyScreen } from './src/screens/EktpVerifyScreen';
import { FaceVerifyScreen } from './src/screens/FaceVerifyScreen';
import { IdentityConfirmScreen } from './src/screens/IdentityConfirmScreen';
import { VehicleListScreen } from './src/screens/VehicleListScreen';
import { TaxDetailScreen } from './src/screens/TaxDetailScreen';
import { PaymentScreen } from './src/screens/PaymentScreen';
import { SuccessScreen } from './src/screens/SuccessScreen';
import { InfoServiceScreen } from './src/screens/InfoServiceScreen';
import { ComplaintSurveyScreen } from './src/screens/ComplaintSurveyScreen';
import { AdminKioskScreen } from './src/screens/AdminKioskScreen';

function KioskRouter() {
  const { route } = useSession();

  const renderScreen = () => {
    switch (route) {
      case 'biometric_select':
        return <BiometricSelectScreen />;
      case 'ektp_verify':
        return <EktpVerifyScreen />;
      case 'face_verify':
        return <FaceVerifyScreen />;
      case 'identity_confirm':
        return <IdentityConfirmScreen />;
      case 'vehicle_list':
        return <VehicleListScreen />;
      case 'tax_detail':
        return <TaxDetailScreen />;
      case 'payment':
        return <PaymentScreen />;
      case 'success':
        return <SuccessScreen />;
      case 'info_service':
        return <InfoServiceScreen />;
      case 'complaint_survey':
        return <ComplaintSurveyScreen />;
      case 'admin_kiosk':
        return <AdminKioskScreen />;
      case 'home':
      default:
        return <HomeScreen />;
    }
  };

  return <ScreenTransition routeKey={route}>{renderScreen()}</ScreenTransition>;
}

export default function App() {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <HardwareProvider>
        <SessionProvider>
          <KioskFrame>
            <KioskRouter />
          </KioskFrame>
          <IdleManager />
          <ReceiptPreviewModal />
        </SessionProvider>
      </HardwareProvider>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#00AA13' },
});
