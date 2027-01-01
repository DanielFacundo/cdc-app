import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { THEME } from "@/lib/theme";
import { Link } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useMemo } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  View,
} from "react-native";
import { useColorScheme } from "nativewind";
import { SafeAreaView } from "react-native-safe-area-context";
import { useDogs } from "../../context/DogsContext";
import { useAuth } from "../../context/AuthContext";
import type { Dog, Encounter } from "../../types/dog";
import { formatBreeds } from "../../utils/breeds";

function formatCount(count: number, singular: string, plural: string) {
  return `${count} ${count === 1 ? singular : plural}`;
}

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
  const {
    dogs,
    loading,
    error,
    stats,
    statsLoading,
    statsError,
    refreshStats,
  } = useDogs();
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
  const milestoneProgress = stats
    ? Math.max(
        0,
        Math.min(
          1,
          stats.encounters / Math.max(1, stats.nextMilestone.target),
        ),
      )
    : 0;

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      className="flex-1 bg-background"
    >
      <FlatList
        className="flex-1"
        data={sortedDogs}
        keyExtractor={(dog) => dog._id}
        contentContainerClassName="grow bg-background px-5 pb-10 pt-6"
        ListHeaderComponent={
          <View className="gap-8 pb-8">
            <View className="flex-row items-center justify-between">
              <Text variant="h4">Cute Dog Counter</Text>
              <View className="flex-row items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onPress={() => void signOut()}
                >
                  <Text>Sign out</Text>
                </Button>
              </View>
            </View>

            <Card className="relative gap-4 overflow-hidden rounded-3xl border-0 bg-primary p-5 shadow-none">
              <SymbolView
                name={{
                  ios: "pawprint.fill",
                  android: "pets",
                  web: "pets",
                }}
                tintColor={theme.primaryForeground}
                size={136}
                pointerEvents="none"
                accessibilityElementsHidden
                importantForAccessibility="no"
                style={{
                  position: "absolute",
                  right: -24,
                  top: -28,
                  opacity: 0.12,
                }}
              />
              <View className="flex-row items-end justify-between">
                <View className="min-w-0 flex-1 gap-1">
                  <Text
                    className="text-7xl font-bold text-primary-foreground"
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {stats ? stats.encounters.toLocaleString() : "—"}
                  </Text>
                  <Text
                    variant="muted"
                    className="text-sm font-semibold uppercase tracking-widest text-primary-foreground/80"
                  >
                    {stats?.encounters === 1
                      ? "dog encounter"
                      : "dog encounters"}
                  </Text>
                </View>
                {statsLoading ? (
                  <ActivityIndicator
                    size="small"
                    color={theme.primaryForeground}
                  />
                ) : null}
              </View>

              {stats ? (
                <>
                  <View className="flex-row items-center gap-1">
                    <Text className="font-medium text-primary-foreground/80">
                      {formatCount(stats.dogs, "dog", "dogs")} ·
                    </Text>
                    <Link href="/collection" asChild>
                      <Pressable
                        accessibilityRole="link"
                        accessibilityLabel={`${formatCount(stats.breeds, "breed", "breeds")}. Open breed collection.`}
                        className="rounded-sm active:opacity-60"
                      >
                        <Text className="font-medium text-primary-foreground underline">
                          {formatCount(stats.breeds, "breed", "breeds")}
                        </Text>
                      </Pressable>
                    </Link>
                  </View>
                  <View className="gap-2">
                    <View className="flex-row items-center justify-between gap-3">
                      <Text
                        variant="muted"
                        className="text-primary-foreground/80"
                      >
                        Next milestone:{" "}
                        {formatCount(
                          stats.nextMilestone.target,
                          "encounter",
                          "encounters",
                        )}
                      </Text>
                      <Text
                        variant="muted"
                        className="text-primary-foreground/80"
                      >
                        {stats.nextMilestone.remaining} to go
                      </Text>
                    </View>
                    <View className="h-3 overflow-hidden rounded-full bg-primary-foreground/25">
                      <View
                        className="h-full rounded-full bg-primary-foreground"
                        style={{ width: `${milestoneProgress * 100}%` }}
                      />
                    </View>
                  </View>
                </>
              ) : (
                <Text variant="muted" className="text-primary-foreground/80">
                  {statsLoading
                    ? "Loading your encounter stats..."
                    : "Encounter stats are unavailable."}
                </Text>
              )}

              {statsError ? (
                <View className="gap-2 rounded-2xl bg-primary-foreground/10 p-3">
                  <Text className="text-sm text-primary-foreground">
                    {statsError}
                  </Text>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="self-start rounded-full"
                    onPress={() => void refreshStats()}
                  >
                    <Text className="text-primary-foreground">
                      Retry stats
                    </Text>
                  </Button>
                </View>
              ) : null}
            </Card>

            {loading ? (
              <View className="flex-row items-center gap-3">
                <ActivityIndicator size="small" color={theme.link} />
                <Text variant="muted">Finding your furry friends...</Text>
              </View>
            ) : null}

            {error ? (
              <Card className="rounded-2xl border-0 bg-destructive/10 p-4 shadow-none">
                <Text className="text-destructive">{error}</Text>
              </Card>
            ) : null}

            <View className="flex-row items-center justify-between gap-3">
              <Text variant="h4">Your dogs</Text>
              <Link href="/dog/new" asChild>
                <Button size="sm" className="rounded-full px-4">
                  <Text>Add dog</Text>
                </Button>
              </Link>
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
        ItemSeparatorComponent={() => <View className="h-3" />}
        renderItem={({ item }) => (
          <Link
            href={{ pathname: "/dog/[id]", params: { id: item._id } }}
            asChild
          >
            <Pressable className="active:opacity-80" accessibilityRole="button">
              <Card className="flex-row items-start gap-3 rounded-3xl border-border bg-card p-4 shadow-none">
                <View className="h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent">
                  <Text className="text-xl font-semibold text-accent-foreground">
                    {item.name.trim().charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View className="min-w-0 flex-1 gap-2">
                  <View className="flex-row items-center justify-between gap-2">
                    <CardTitle
                      className="min-w-0 flex-1 text-base"
                      numberOfLines={1}
                    >
                      {item.name}
                    </CardTitle>
                    <Text
                      variant="muted"
                      className="shrink-0 text-xs"
                      numberOfLines={1}
                    >
                      Level {item.friendship.level}
                    </Text>
                  </View>
                  <CardDescription className="text-sm leading-5">
                    {formatBreeds(item.breeds)}
                  </CardDescription>
                  <View className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <View
                      className="h-full rounded-full bg-primary"
                      style={{
                        width: `${
                          item.friendship.nextLevelAt === null
                            ? 100
                            : (item.encounterCount /
                                item.friendship.nextLevelAt) *
                              100
                        }%`,
                      }}
                    />
                  </View>
                  <View className="flex-row items-center justify-between gap-2">
                    <Text
                      className="min-w-0 flex-1 text-xs font-medium text-foreground"
                      numberOfLines={1}
                    >
                      {item.friendship.nextLevelAt === null
                        ? `${item.friendship.title} · Max level!`
                        : `${item.friendship.title} · ${
                            item.friendship.nextLevelAt - item.encounterCount
                          } more to ${item.friendship.nextTitle}`}
                    </Text>
                    <Text
                      className="shrink-0 text-right text-xs text-muted-foreground"
                      numberOfLines={1}
                    >
                      {getMostRecentEncounterDate(item)}
                    </Text>
                  </View>
                </View>
              </Card>
            </Pressable>
          </Link>
        )}
      />
    </SafeAreaView>
  );
}
