import "../../global.css";
import { ThemeProvider } from "expo-router/react-navigation";
import { PortalHost } from "@rn-primitives/portal";
import { Stack } from "expo-router";
import { useColorScheme } from "nativewind";
import { ActivityIndicator, View } from "react-native";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { DogsProvider } from "../context/DogsContext";
import { NAV_THEME } from "../lib/theme";

function AppStack() {
  const { status } = useAuth();
  return (
    <DogsProvider>
      <>
        {status === "loading" ? (
          <View className="flex-1 items-center justify-center bg-background">
            <ActivityIndicator />
          </View>
        ) : (
          <Stack>
            <Stack.Protected guard={status === "signedOut"} redirectTo="index">
              <Stack.Screen name="sign-in" options={{ headerShown: false }} />
            </Stack.Protected>
            <Stack.Protected guard={status === "signedIn"} redirectTo="sign-in">
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="recent" options={{ headerShown: false }} />
              <Stack.Screen name="collection" options={{ headerShown: false }} />
              <Stack.Screen name="dog/new" options={{ headerShown: false }} />
              <Stack.Screen name="dog/[id]" options={{ headerShown: false }} />
            </Stack.Protected>
          </Stack>
        )}
        <PortalHost />
      </>
    </DogsProvider>
  );
}

export default function RootLayout() {
  const { colorScheme } = useColorScheme();

  return (
    <AuthProvider>
      <ThemeProvider
        value={colorScheme === "dark" ? NAV_THEME.dark : NAV_THEME.light}
      >
        <AppStack />
      </ThemeProvider>
    </AuthProvider>
  );
}
