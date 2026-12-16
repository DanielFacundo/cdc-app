import "../../global.css";
import { ThemeProvider } from "@react-navigation/native";
import { PortalHost } from "@rn-primitives/portal";
import { Stack } from "expo-router";
import { useColorScheme } from "nativewind";
import { DogsProvider } from "../context/DogsContext";
import { NAV_THEME } from "../lib/theme";

export default function RootLayout() {
  const { colorScheme } = useColorScheme();

  return (
    <ThemeProvider
      value={colorScheme === "dark" ? NAV_THEME.dark : NAV_THEME.light}
    >
      <DogsProvider>
        <>
          <Stack>
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="dog/new" options={{ headerShown: false }} />
            <Stack.Screen name="dog/[id]" options={{ headerShown: false }} />
          </Stack>
          <PortalHost />
        </>
      </DogsProvider>
    </ThemeProvider>
  );
}
