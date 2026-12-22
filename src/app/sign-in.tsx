import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { useAuth } from "@/context/AuthContext";
import { THEME } from "@/lib/theme";
import { useColorScheme } from "nativewind";
import { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SignInScreen() {
  const { signIn, error } = useAuth();
  const { colorScheme } = useColorScheme();
  const [signingIn, setSigningIn] = useState(false);
  const theme = THEME[colorScheme === "dark" ? "dark" : "light"];

  const handleSignIn = async () => {
    if (signingIn) {
      return;
    }

    setSigningIn(true);
    try {
      await signIn();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 justify-center gap-8 px-6">
        <View className="items-center gap-3">
          <View className="h-16 w-16 items-center justify-center rounded-full bg-accent">
            <Text className="text-3xl">🐾</Text>
          </View>
          <Text variant="h1" className="text-3xl">
            Cute Dog Counter
          </Text>
          <Text variant="muted" className="text-center">
            Keep the dogs you meet close at paw.
          </Text>
        </View>

        <Card className="gap-4 rounded-3xl border-border bg-card p-6 shadow-none">
          <Text variant="h4" className="text-center">
            Sign in to your dog journal
          </Text>
          <Button
            size="lg"
            className="rounded-full"
            disabled={signingIn}
            accessibilityLabel="Sign in with Google"
            onPress={() => void handleSignIn()}
          >
            {signingIn ? (
              <ActivityIndicator size="small" color={theme.primaryForeground} />
            ) : null}
            <Text>{signingIn ? "Signing in..." : "Sign in with Google"}</Text>
          </Button>
          {error ? (
            <Text className="text-center text-destructive">{error}</Text>
          ) : null}
        </Card>
      </View>
    </SafeAreaView>
  );
}
