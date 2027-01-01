import "../../global.css";
import { ThemeProvider } from "expo-router/react-navigation";
import { PortalHost } from "@rn-primitives/portal";
import { Stack } from "expo-router";
import { useColorScheme } from "nativewind";
import { ActivityIndicator, View } from "react-native";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { DogsProvider } from "../context/DogsContext";
import { NAV_THEME, THEME } from "../lib/theme";

function AppStack() {
  const { status } = useAuth();
  const { colorScheme } = useColorScheme();
  const theme = THEME[colorScheme === "dark" ? "dark" : "light"];
  return (
    <DogsProvider>
      <>
        {status === "loading" ? (
          <View className="flex-1 items-center justify-center bg-background">
            <ActivityIndicator color={theme.link} />
          </View>
        ) : (
          <Stack>
            <Stack.Protected
              guard={status === "signedOut"}
              redirectTo="(tabs)"
            >
              <Stack.Screen name="sign-in" options={{ headerShown: false }} />
            </Stack.Protected>
            <Stack.Protected guard={status === "signedIn"} redirectTo="sign-in">
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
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
