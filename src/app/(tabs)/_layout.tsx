import { SymbolView } from "expo-symbols";
import { Tabs } from "expo-router";
import { useColorScheme } from "nativewind";
import { THEME } from "@/lib/theme";

export default function TabLayout() {
  const { colorScheme } = useColorScheme();
  const theme = THEME[colorScheme === "dark" ? "dark" : "light"];

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.mutedForeground,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: theme.card,
          borderTopColor: theme.border,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Dogs",
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              name={{
                ios: "pawprint.fill",
                android: "pets",
                web: "pets",
              }}
              tintColor={color}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="collection"
        options={{
          title: "Breeds",
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              name={{
                ios: "books.vertical.fill",
                android: "menu_book",
                web: "menu_book",
              }}
              tintColor={color}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="recent"
        options={{
          title: "Community",
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              name={{
                ios: "person.3.fill",
                android: "groups",
                web: "groups",
              }}
              tintColor={color}
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}
