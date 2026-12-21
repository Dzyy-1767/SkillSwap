/**
 * Root layout - wraps the entire app with AppProvider and sets up routes.
 * Features a mobile phone shell when viewed on desktop web (>=600px)
 * to match the prototype's beautiful mobile preview container.
 */
import { useEffect } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { AppProvider, useAppContext } from '@/context/AppContext';
import { ChatOverlayHost, ChatOverlayProvider } from '@/components/swap/ChatOverlayContext';
import { NetworkStatusBanner } from '@/components/NetworkStatusBanner';
import { Colors, Shadow, Typography } from '@/constants/theme';
import { Icon } from '@/components/Icon';
import '../global.css';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { width } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && width >= 600;

  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <AppProvider>
      <AppRoutes isDesktop={isDesktop} />
    </AppProvider>
  );
}

function AppRoutes({ isDesktop }: { isDesktop: boolean }) {
  const { isAuthenticated, isLoading, isOffline, requests } = useAppContext();
  return (
      <View style={[styles.stage, isDesktop && styles.desktopStage]}>
        <NetworkStatusBanner isOffline={isOffline} />
        {isDesktop && (
          <View style={styles.desktopBrand}>
            <View style={styles.desktopBrandIcon}>
              <Icon name="swap" size={20} color={Colors.lavender} />
            </View>
            <Text style={styles.desktopBrandText}>SkillSwap</Text>
          </View>
        )}

        <ChatOverlayProvider>
          <View style={[styles.shell, isDesktop && styles.desktopShell]}>
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: Colors.paper },
              }}
            >
              <Stack.Screen name="index" />
              <Stack.Protected guard={!isLoading && !isAuthenticated}>
                <Stack.Screen name="login" />
                <Stack.Screen name="register" />
                <Stack.Screen name="auth" />
              </Stack.Protected>
              <Stack.Protected guard={!isLoading && isAuthenticated}>
                <Stack.Screen name="(tabs)" />
              </Stack.Protected>
            </Stack>
            <ChatOverlayHost isAuthenticated={isAuthenticated} requests={requests} />
          </View>
        </ChatOverlayProvider>
      </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    flex: 1,
    backgroundColor: Colors.paper,
  },
  desktopStage: {
    backgroundColor: '#eeedf2',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 28,
  },
  desktopBrand: {
    position: 'absolute',
    top: 32,
    left: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    zIndex: 10,
  },
  desktopBrandIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  desktopBrandText: {
    fontFamily: Typography.fontFamily,
    fontSize: 17,
    fontWeight: '800',
    color: Colors.ink,
    letterSpacing: -0.35,
  },
  shell: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    backgroundColor: Colors.paper,
  },
  desktopShell: {
    maxHeight: 900,
    height: '92%',
    borderRadius: 30,
    borderWidth: 7,
    borderColor: '#ffffff',
    overflow: 'hidden',
    ...Shadow.shell,
  },
});
