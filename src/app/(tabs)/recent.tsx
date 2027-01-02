import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { DogAvatar } from "@/components/DogAvatar";
import { Text } from "@/components/ui/text";
import { getRecentDogs } from "@/lib/api";
import { THEME } from "@/lib/theme";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, FlatList, View } from "react-native";
import { useColorScheme } from "nativewind";
import { SafeAreaView } from "react-native-safe-area-context";
import type { RecentDog } from "../../types/dog";
import { formatBreeds } from "../../utils/breeds";

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unable to load Community dogs.";
}

function formatLastSeen(value: string) {
  const date = new Date(value);
  const elapsed = Date.now() - date.getTime();
  if (!Number.isFinite(date.getTime()) || elapsed < 0) {
    return "Just now";
  }

  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 1) {
    return "Just now";
  }
  if (minutes < 60) {
    return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  }

  const days = Math.floor(hours / 24);
  if (days < 7) {
    return `${days} day${days === 1 ? "" : "s"} ago`;
  }

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() === new Date().getFullYear()
      ? {}
      : { year: "numeric" as const }),
  });
}

export default function RecentDogsScreen() {
  const { colorScheme } = useColorScheme();
  const theme = THEME[colorScheme === "dark" ? "dark" : "light"];
  const [items, setItems] = useState<RecentDog[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestInFlight = useRef(false);
  const loadMorePaused = useRef(false);
  const requestId = useRef(0);
  const focused = useRef(false);

  const loadFirstPage = useCallback(async (refresh = false) => {
    if (requestInFlight.current) {
      return;
    }

    requestInFlight.current = true;
    const currentRequestId = ++requestId.current;
    loadMorePaused.current = false;
    if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const page = await getRecentDogs();
      if (focused.current && requestId.current === currentRequestId) {
        setItems(page.items);
        setNextCursor(page.nextCursor);
      }
    } catch (loadError) {
      if (focused.current && requestId.current === currentRequestId) {
        setError(getErrorMessage(loadError));
      }
    } finally {
      if (focused.current && requestId.current === currentRequestId) {
        requestInFlight.current = false;
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  const loadMore = useCallback(async () => {
    const cursor = nextCursor;
    if (!cursor || requestInFlight.current || loadMorePaused.current) {
      return;
    }

    requestInFlight.current = true;
    const currentRequestId = ++requestId.current;
    setLoadingMore(true);
    setError(null);
    try {
      const page = await getRecentDogs(cursor);
      if (focused.current && requestId.current === currentRequestId) {
      setItems((currentItems) => {
        const existingIds = new Set(currentItems.map((item) => item._id));
        return [
          ...currentItems,
          ...page.items.filter((item) => !existingIds.has(item._id)),
        ];
      });
      setNextCursor(page.nextCursor);
      }
    } catch (loadError) {
      if (focused.current && requestId.current === currentRequestId) {
      loadMorePaused.current = true;
      setError(getErrorMessage(loadError));
      }
    } finally {
      if (focused.current && requestId.current === currentRequestId) {
      requestInFlight.current = false;
      setLoadingMore(false);
      }
    }
  }, [nextCursor]);

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      setRefreshing(false);
      setLoadingMore(false);
      void loadFirstPage();
      return () => {
      focused.current = false;
      requestId.current += 1;
      requestInFlight.current = false;
      };
    }, [loadFirstPage]),
  );

  const emptyComponent = loading || refreshing ? (
    <View className="items-center gap-3 py-12">
      <ActivityIndicator color={theme.link} />
      <Text variant="muted">Loading Community...</Text>
    </View>
  ) : error ? (
    <Card className="items-center gap-4 rounded-3xl border-0 bg-destructive/10 p-6 shadow-none">
      <Text className="text-center text-destructive">{error}</Text>
      <Button
        variant="outline"
        size="sm"
        className="rounded-full"
        onPress={() => void loadFirstPage()}
      >
        <Text>Try again</Text>
      </Button>
    </Card>
  ) : (
    <Card className="items-center gap-3 rounded-3xl border-border bg-card p-8 shadow-none">
      <View className="h-12 w-12 items-center justify-center rounded-full bg-accent">
        <Text className="text-xl text-accent-foreground">🐾</Text>
      </View>
      <CardTitle className="text-center text-xl">
        No dogs in the Community yet
      </CardTitle>
      <Text variant="muted" className="text-center">
        Dogs others have shared will appear here.
      </Text>
    </Card>
  );

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      className="flex-1 bg-background"
    >
      <FlatList
        className="flex-1"
        data={items}
        keyExtractor={(item) => item._id}
        contentContainerClassName="grow bg-background px-5 pb-10 pt-6"
        refreshing={refreshing}
        onRefresh={() => void loadFirstPage(true)}
        onEndReached={() => void loadMore()}
        onEndReachedThreshold={0.5}
        ListHeaderComponent={
          <View className="gap-5 pb-6">
            <View className="gap-1">
              <Text variant="h3">Community</Text>
              <Text variant="muted">Dogs others have shared.</Text>
            </View>
            {error && items.length > 0 ? (
              <Card className="gap-4 rounded-2xl border-0 bg-destructive/10 p-4 shadow-none">
                <Text className="text-destructive">{error}</Text>
                <Button
                  variant="outline"
                  size="sm"
                  className="self-start rounded-full"
                  onPress={() => void loadFirstPage(true)}
                >
                  <Text>Try again</Text>
                </Button>
              </Card>
            ) : null}
          </View>
        }
        ListEmptyComponent={emptyComponent}
        ListFooterComponent={
          loadingMore ? (
            <View className="items-center py-6">
              <ActivityIndicator color={theme.link} />
            </View>
          ) : undefined
        }
        ItemSeparatorComponent={() => <View className="h-3" />}
        renderItem={({ item }) => (
          <Card className="gap-3 rounded-3xl border-border bg-card p-5 shadow-none">
            <View className="flex-row items-start gap-3">
              <DogAvatar
                accessibilityLabel={`Photo of ${item.name}`}
                name={item.name}
                photo={item.photo}
                size={48}
              />
              <View className="min-w-0 flex-1 gap-3">
                <View className="flex-row items-start justify-between gap-4">
                  <View className="min-w-0 flex-1 gap-1">
                    <CardTitle className="text-lg">{item.name}</CardTitle>
                    {item.breeds.length > 0 ? (
                      <Text variant="muted">{formatBreeds(item.breeds)}</Text>
                    ) : null}
                  </View>
                  <View className="shrink-0 rounded-full bg-accent px-3 py-1">
                    <Text className="text-xs font-medium text-accent-foreground">
                      {item.encounterCount} encounter
                      {item.encounterCount === 1 ? "" : "s"}
                    </Text>
                  </View>
                </View>
                <View className="flex-row items-center justify-between gap-3">
                  <Text variant="muted">Seen by {item.owner.firstName}</Text>
                  <Text variant="muted" className="text-right text-xs">
                    {formatLastSeen(item.lastSeenAt)}
                  </Text>
                </View>
              </View>
            </View>
          </Card>
        )}
      />
    </SafeAreaView>
  );
}
