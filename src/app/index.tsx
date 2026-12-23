import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { THEME } from "@/lib/theme";
import { Link } from "expo-router";
import { useMemo } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  View,
} from "react-native";
import { useColorScheme } from "nativewind";
import { SafeAreaView } from "react-native-safe-area-context";
import { useDogs } from "../context/DogsContext";
import { useAuth } from "../context/AuthContext";
import type { Dog, Encounter } from "../types/dog";

function getMostRecentEncounterDate(dog: Dog) {
  const mostRecentEncounter = dog.encounters.reduce<Encounter | undefined>(
    (mostRecent, encounter) =>
      !mostRecent || Date.parse(encounter.date) > Date.parse(mostRecent.date)
        ? encounter
        : mostRecent,
    undefined,
  );

  return mostRecentEncounter
    ? new Date(mostRecentEncounter.date).toLocaleDateString()
    : "No encounters yet";
}

export default function Index() {
  const { dogs, loading, error } = useDogs();
  const { signOut } = useAuth();
  const { colorScheme } = useColorScheme();
  const sortedDogs = useMemo(
    () =>
      [...dogs].sort(
        (first, second) =>
          Date.parse(second.lastSeenAt) - Date.parse(first.lastSeenAt),
      ),
    [dogs],
  );
  const theme = THEME[colorScheme === "dark" ? "dark" : "light"];

  return (
    <SafeAreaView className="flex-1 bg-background">
      <FlatList
        className="flex-1"
        data={sortedDogs}
        keyExtractor={(dog) => dog._id}
        contentContainerClassName="grow bg-background px-5 pb-10 pt-6"
        ListHeaderComponent={
          <View className="gap-8 pb-8">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 gap-1">
                <Text
                  variant="muted"
                  className="text-xs font-semibold uppercase tracking-widest"
                >
                  A little joy, every day
                </Text>
                <Text variant="h3" className="text-3xl">
                  Hi, friend!
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onPress={() => void signOut()}
                >
                  <Text>Sign out</Text>
                </Button>
                <View
                  className="h-14 w-14 items-center justify-center rounded-full border border-border bg-accent"
                  accessibilityElementsHidden
                >
                  <Text className="text-2xl">🐾</Text>
                </View>
              </View>
            </View>

            {loading ? (
              <View className="flex-row items-center gap-3">
                <ActivityIndicator size="small" color={theme.primary} />
                <Text variant="muted">Finding your furry friends...</Text>
              </View>
            ) : null}

            {error ? (
              <Card className="rounded-2xl border-0 bg-destructive/10 p-4 shadow-none">
                <Text className="text-destructive">{error}</Text>
              </Card>
            ) : null}

            <View className="gap-3">
              <View className="gap-1">
                <Text variant="h4">Your dogs</Text>
                <Text variant="muted">
                  Your favorite faces, all in one place
                </Text>
              </View>
              <View className="flex-row flex-wrap items-center gap-2">
                <Link href="/recent" asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full px-3"
                  >
                    <Text>Community</Text>
                  </Button>
                </Link>
                <Link href="/dog/new" asChild>
                  <Button size="sm" className="rounded-full px-4">
                    <Text>Add dog</Text>
                  </Button>
                </Link>
              </View>
            </View>
          </View>
        }
        ListEmptyComponent={
          loading || error ? undefined : (
            <Card className="items-center gap-3 rounded-3xl border-border bg-card p-8 shadow-none">
              <View className="h-12 w-12 items-center justify-center rounded-full bg-accent">
                <Text className="text-xl text-accent-foreground">🐾</Text>
              </View>
              <Text variant="h4">No dogs yet.</Text>
              <Text variant="muted" className="text-center">
                Your next best friend will show up here.
              </Text>
            </Card>
          )
        }
        ItemSeparatorComponent={() => <View className="h-4" />}
        renderItem={({ item }) => (
          <Link
            href={{ pathname: "/dog/[id]", params: { id: item._id } }}
            asChild
          >
            <Pressable className="active:opacity-80" accessibilityRole="button">
              <Card className="flex-row items-center gap-4 rounded-3xl border-border bg-card p-5 shadow-none">
                <View className="flex-1">
                  <CardTitle className="text-lg">{item.name}</CardTitle>
                  <CardDescription className="mt-1">
                    {item.breed ?? "Breed not specified"}
                  </CardDescription>
                  <Text variant="muted" className="mt-3 text-xs">
                    Last encounter: {getMostRecentEncounterDate(item)}
                  </Text>
                </View>
                <View className="h-10 w-10 items-center justify-center rounded-full bg-accent">
                  <Text
                    className="text-xl text-accent-foreground"
                    accessibilityElementsHidden
                  >
                    {">"}
                  </Text>
                </View>
              </Card>
            </Pressable>
          </Link>
        )}
      />
    </SafeAreaView>
  );
}
