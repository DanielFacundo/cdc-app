import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { getCollection } from "@/lib/api";
import { THEME } from "@/lib/theme";
import { Link, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SectionList,
  View,
} from "react-native";
import { useColorScheme } from "nativewind";
import { SafeAreaView } from "react-native-safe-area-context";
import type { BreedCollection, CollectionItem } from "../types/breed";

type CollectionSection = {
  group: string;
  discovered: number;
  total: number;
  data: CollectionItem[][];
};

type CollectionFilter = "all" | "met";

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unable to load collection.";
}

function chunkItems(items: CollectionItem[]) {
  const rows: CollectionItem[][] = [];
  for (let index = 0; index < items.length; index += 2) {
    rows.push(items.slice(index, index + 2));
  }
  return rows;
}

function formatFirstMetDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Date unavailable";
}

export default function BreedCollectionScreen() {
  const { colorScheme } = useColorScheme();
  const theme = THEME[colorScheme === "dark" ? "dark" : "light"];
  const [collection, setCollection] = useState<BreedCollection | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<CollectionFilter>("all");
  const focused = useRef(false);
  const requestId = useRef(0);

  const loadCollection = useCallback(async (refresh = false) => {
    const currentRequestId = ++requestId.current;
    if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const loadedCollection = await getCollection();
      if (focused.current && requestId.current === currentRequestId) {
        setCollection(loadedCollection);
      }
    } catch (loadError) {
      if (focused.current && requestId.current === currentRequestId) {
        setError(getErrorMessage(loadError));
      }
    } finally {
      if (focused.current && requestId.current === currentRequestId) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      void loadCollection();
      return () => {
        focused.current = false;
        requestId.current += 1;
      };
    }, [loadCollection]),
  );

  const sections = useMemo<CollectionSection[]>(() => {
    if (!collection) {
      return [];
    }
    const grouped = new Map<string, CollectionItem[]>();
    for (const item of collection.items) {
      const groupItems = grouped.get(item.group) ?? [];
      groupItems.push(item);
      grouped.set(item.group, groupItems);
    }
    return [...grouped].flatMap(([group, items]) => {
      const discoveredItems = items.filter((item) => item.discovered);
      const filteredItems = filter === "met" ? discoveredItems : items;
      if (filteredItems.length === 0) {
        return [];
      }
      return [
        {
          group,
          discovered: discoveredItems.length,
          total: items.length,
          data: chunkItems(filteredItems),
        },
      ];
    });
  }, [collection, filter]);

  const emptyComponent = loading ? (
    <View className="items-center gap-3 py-12">
      <ActivityIndicator color={theme.primary} />
      <Text variant="muted">Loading breed collection...</Text>
    </View>
  ) : error ? (
    <Card className="items-center gap-4 rounded-3xl border-0 bg-destructive/10 p-6 shadow-none">
      <Text className="text-center text-destructive">{error}</Text>
      <Button
        className="rounded-full"
        onPress={() => void loadCollection()}
        variant="outline"
      >
        <Text>Try again</Text>
      </Button>
    </Card>
  ) : filter === "met" && collection?.discovered === 0 ? (
    <Card className="items-center rounded-3xl border-border bg-card p-6 shadow-none">
      <Text className="text-center text-muted-foreground">
        No breeds met yet. Add a dog with a breed to start your collection.
      </Text>
    </Card>
  ) : null;

  const progress =
    collection && collection.total > 0
      ? collection.discovered / collection.total
      : 0;

  return (
    <SafeAreaView className="flex-1 bg-background">
      <SectionList<CollectionItem[]>
        className="flex-1"
        contentContainerClassName="grow bg-background px-5 pb-10 pt-6"
        sections={sections}
        keyExtractor={(row) => row.map((item) => item.id).join("-")}
        refreshing={refreshing}
        onRefresh={() => void loadCollection(true)}
        ListHeaderComponent={
          <View className="gap-5 pb-6">
            <Link href="/" asChild>
              <Button variant="ghost" className="self-start px-2">
                <Text>Back to dogs</Text>
              </Button>
            </Link>
            <View className="gap-3">
              <View className="gap-1">
                <Text variant="h3">Breed collection</Text>
                <Text variant="muted">
                  {collection
                    ? `${collection.discovered} of ${collection.total} discovered`
                    : "Track the breeds you have met"}
                </Text>
              </View>
              <View
                accessibilityRole="progressbar"
                accessibilityLabel={`${collection?.discovered ?? 0} of ${collection?.total ?? 0} breeds discovered`}
                accessibilityValue={{
                  min: 0,
                  max: collection?.total ?? 0,
                  now: collection?.discovered ?? 0,
                }}
                className="h-3 overflow-hidden rounded-full bg-muted"
              >
                <View
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${progress * 100}%` }}
                />
              </View>
              {collection ? (
                <View
                  accessibilityRole="radiogroup"
                  accessibilityLabel="Filter breed collection"
                  className="flex-row rounded-2xl bg-secondary p-1"
                >
                  {(
                    [
                      ["all", `All (${collection.total})`],
                      ["met", `Met (${collection.discovered})`],
                    ] as const
                  ).map(([option, label]) => {
                    const selected = filter === option;
                    return (
                      <Pressable
                        key={option}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        onPress={() => setFilter(option)}
                        className="min-h-10 flex-1 items-center justify-center rounded-xl px-3 py-2"
                        style={{
                          backgroundColor: selected
                            ? theme.card
                            : "transparent",
                        }}
                      >
                        <Text
                          className="text-sm font-semibold"
                          style={{
                            color: selected
                              ? theme.foreground
                              : theme.mutedForeground,
                          }}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
            </View>
            {error && collection?.items.length ? (
              <Card className="gap-3 rounded-2xl border-0 bg-destructive/10 p-4 shadow-none">
                <Text className="text-destructive">{error}</Text>
                <Button
                  className="self-start rounded-full"
                  onPress={() => void loadCollection(true)}
                  size="sm"
                  variant="outline"
                >
                  <Text>Try again</Text>
                </Button>
              </Card>
            ) : null}
          </View>
        }
        ListEmptyComponent={emptyComponent ?? undefined}
        renderSectionHeader={({ section }) => (
          <View className="mb-3 mt-2 flex-row items-center justify-between bg-background py-2">
            <Text className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
              {section.group}
            </Text>
            <Text variant="muted" className="text-xs">
              {section.discovered} of {section.total}
            </Text>
          </View>
        )}
        renderItem={({ item: row }) => (
          <View className="mb-3 flex-row items-stretch gap-3">
            {row.map((item) => (
              <Card
                key={item.id}
                accessibilityLabel={`${item.name}: ${
                  item.discovered
                    ? `discovered, seen with ${item.dogCount} dog${item.dogCount === 1 ? "" : "s"}`
                    : "not met yet"
                }`}
                className={`flex-1 gap-2 rounded-2xl border p-4 shadow-none ${
                  item.discovered
                    ? "border-primary bg-card"
                    : "border-border bg-transparent"
                }`}
              >
                <View className="flex-row items-start gap-2">
                  {item.discovered ? (
                    <Text
                      accessibilityElementsHidden
                      className="font-bold text-primary"
                    >
                      ✓
                    </Text>
                  ) : null}
                  {item.discovered ? (
                    <CardTitle className="flex-1 text-base leading-5">
                      {item.name}
                    </CardTitle>
                  ) : (
                    <Text className="flex-1 text-base font-semibold leading-5 text-muted-foreground">
                      {item.name}
                    </Text>
                  )}
                </View>
                <View className="gap-1">
                  {item.discovered ? (
                    <Text className="text-sm font-medium text-foreground">
                      {item.dogCount} dog{item.dogCount === 1 ? "" : "s"}
                    </Text>
                  ) : (
                    <Text className="text-sm text-muted-foreground">
                      Not met yet
                    </Text>
                  )}
                  {item.discovered && item.firstMetAt ? (
                    <Text className="pt-1 text-xs text-foreground">
                      First met {formatFirstMetDate(item.firstMetAt)}
                    </Text>
                  ) : null}
                </View>
              </Card>
            ))}
            {row.length === 1 ? <View className="flex-1" /> : null}
          </View>
        )}
      />
    </SafeAreaView>
  );
}
