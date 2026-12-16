import { Card } from "@/components/ui/card";
import { Link } from "expo-router";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native";
import { useDogs } from "../context/DogsContext";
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

  return (
    <FlatList
      data={dogs}
      keyExtractor={(dog) => dog._id}
      contentContainerClassName="grow bg-slate-50 px-5 pb-8 pt-6"
      ListHeaderComponent={
        <View>
          <View className="mb-5 flex-row items-center justify-between">
            <Text>Dogs</Text>
            <Link href="/dog/new" asChild>
              <Pressable
                className="rounded-[10px] bg-blue-600 px-4 py-[11px]"
                accessibilityRole="button"
              >
                <Text className="text-[15px] font-semibold text-white">
                  Add dog
                </Text>
              </Pressable>
            </Link>
          </View>
          {loading ? (
            <View className="mb-4 flex-row items-center">
              <ActivityIndicator size="small" color="#2563eb" />
              <Text className="ml-2.5 text-sm text-slate-600">
                Loading dogs...
              </Text>
            </View>
          ) : null}
          {error ? (
            <Text className="mb-4 rounded-[10px] bg-red-100 p-3 text-sm text-red-700">
              {error}
            </Text>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        loading || error ? undefined : (
          <Text className="text-center text-base text-slate-500">
            No dogs yet.
          </Text>
        )
      }
      ItemSeparatorComponent={() => <View className="h-3" />}
      renderItem={({ item }) => (
        <Link
          href={{ pathname: "/dog/[id]", params: { id: item._id } }}
          asChild
        >
          <Pressable
            className="rounded-xl bg-white active:bg-blue-50"
            accessibilityRole="button"
          >
            <Card className="flex-row items-center justify-between gap-0 rounded-xl border border-slate-200 bg-transparent p-4 shadow-none">
              <View className="flex-1">
                <Text className="text-lg font-semibold text-slate-900">
                  {item.name}
                </Text>
                <Text className="mt-1 text-sm text-slate-600">
                  {item.breed ?? "Breed not specified"}
                </Text>
                <Text className="mt-2 text-[13px] text-slate-500">
                  Last encounter: {getMostRecentEncounterDate(item)}
                </Text>
              </View>
              <Text
                className="ml-3 text-2xl text-slate-500"
                accessibilityElementsHidden
              >
                {">"}
              </Text>
            </Card>
          </Pressable>
        </Link>
      )}
    />
  );
}
