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
  ScrollView,
  View,
} from "react-native";
import { useColorScheme } from "nativewind";
import { SafeAreaView } from "react-native-safe-area-context";
import { useDogs } from "../context/DogsContext";
import { useAuth } from "../context/AuthContext";
import type { Dog, Encounter } from "../types/dog";

const QUICK_PICK_COUNT = 3;
const QUICK_PICK_SEED = Math.random();

function getRandomDogs(dogs: Dog[], count: number) {
  let seed = Math.floor(QUICK_PICK_SEED * 0x100000000);
  const nextRandom = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const shuffledDogs = [...dogs];

  for (let index = shuffledDogs.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(nextRandom() * (index + 1));
    [shuffledDogs[index], shuffledDogs[randomIndex]] = [
      shuffledDogs[randomIndex],
      shuffledDogs[index],
    ];
  }

  return shuffledDogs.slice(0, count);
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
  const { dogs, loading, error } = useDogs();
  const { signOut } = useAuth();
  const { colorScheme } = useColorScheme();
  const quickDogs = useMemo(
    () => getRandomDogs(dogs, QUICK_PICK_COUNT),
    [dogs],
  );
  const theme = THEME[colorScheme === "dark" ? "dark" : "light"];

  return (
    <SafeAreaView className="flex-1 bg-background">
      <FlatList
        className="flex-1"
        data={dogs}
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

            <View>
              <View className="mb-4">
                <Text variant="h4">Quick pals</Text>
                <Text variant="muted" className="mt-1">
                  A few friends to brighten your day
                </Text>
              </View>
              {quickDogs.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  className="-mx-5"
                  contentContainerClassName="gap-3 px-5"
                >
                  {quickDogs.map((dog) => {
                    return (
                      <Link
                        key={dog._id}
                        href={{
                          pathname: "/dog/[id]",
                          params: { id: dog._id },
                        }}
                        asChild
                      >
                        <Pressable
                          className="active:opacity-80"
                          accessibilityRole="button"
                        >
                          <Card className="h-48 w-52 gap-4 rounded-3xl border border-border bg-card p-4 shadow-none">
                            <View className="h-12 w-12 items-center justify-center rounded-full bg-primary">
                              <Text className="text-xl font-semibold text-primary-foreground">
                                {dog.name.slice(0, 1).toUpperCase()}
                              </Text>
                            </View>
                            <View>
                              <Text className="text-lg font-semibold text-card-foreground">
                                {dog.name}
                              </Text>
                              <Text className="mt-1 text-sm text-muted-foreground">
                                {dog.breed ?? "Breed not specified"}
                              </Text>
                            </View>
                          </Card>
                        </Pressable>
                      </Link>
                    );
                  })}
                </ScrollView>
              ) : !loading && !error ? (
                <Card className="rounded-3xl border-0 bg-secondary p-6 shadow-none">
                  <Text className="text-secondary-foreground">
                    Add a dog to see your quick picks here.
                  </Text>
                </Card>
              ) : null}
            </View>

            <View className="flex-row items-center justify-between">
              <View>
                <Text variant="h4">Your dogs</Text>
                <Text variant="muted" className="mt-1">
                  Your favorite faces, all in one place
                </Text>
              </View>
              <Link href="/dog/new" asChild>
                <Button size="sm" className="rounded-full px-5">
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
