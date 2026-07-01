import "../../global.css";
import { useEffect } from "react";
import { Platform, View } from "react-native";
import { ClerkProvider, useAuth } from "@clerk/clerk-expo";
import * as SecureStore from "expo-secure-store";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, router, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { useAppAuth } from "@/hooks/useAuth";
import { fonts, colors } from "@/constants/theme";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 2, staleTime: 30_000 } },
});

const tokenCache =
  Platform.OS === "web"
    ? undefined
    : {
        getToken: (key: string) => SecureStore.getItemAsync(key),
        saveToken: (key: string, value: string) =>
          SecureStore.setItemAsync(key, value),
        clearToken: (key: string) => SecureStore.deleteItemAsync(key),
      };

function AuthGuard() {
  useAppAuth();
  const { isSignedIn, isLoaded } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (!isLoaded) return;

    const inAuthGroup  = segments[0] === "(auth)";
    const onWelcome    = (segments as string[]).length === 0 || segments[0] === undefined;

    // Utilisateur déjà connecté sur la page d'accueil → dashboard directement
    if (isSignedIn && onWelcome) {
      router.replace("/(tabs)/dashboard");
      return;
    }

    // Page d'accueil non connecté → laisser l'utilisateur la lire librement
    if (onWelcome) return;

    // Hors page d'accueil : règles normales
    if (!isSignedIn && !inAuthGroup) {
      router.replace("/(auth)/login");
    } else if (isSignedIn && inAuthGroup) {
      router.replace("/(tabs)/dashboard");
    }
  }, [isSignedIn, isLoaded, segments]);

  return null;
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts(fonts);

  // Splash — attend le chargement des fonts
  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.brand[950] }} />
    );
  }

  return (
    <ClerkProvider
      publishableKey={process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? ""}
      tokenCache={tokenCache}
    >
      <QueryClientProvider client={queryClient}>
        <AuthGuard />
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false }} />
      </QueryClientProvider>
    </ClerkProvider>
  );
}
