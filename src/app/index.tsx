import { Link } from "expo-router";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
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
      contentContainerStyle={styles.listContent}
      ListHeaderComponent={
        <View>
          <View style={styles.header}>
            <Text className="text-red-500 text-2xl">Dogs</Text>
            <Link href="/dog/new" asChild>
              <Pressable style={styles.addButton} accessibilityRole="button">
                <Text style={styles.addButtonText}>Add dog</Text>
              </Pressable>
            </Link>
          </View>
          {loading ? (
            <View style={styles.loadingState}>
              <ActivityIndicator size="small" color="#2563eb" />
              <Text style={styles.loadingText}>Loading dogs...</Text>
            </View>
          ) : null}
          {error ? <Text style={styles.errorMessage}>{error}</Text> : null}
        </View>
      }
      ListEmptyComponent={
        loading || error ? undefined : (
          <Text style={styles.emptyMessage}>No dogs yet.</Text>
        )
      }
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      renderItem={({ item }) => (
        <Link
          href={{ pathname: "/dog/[id]", params: { id: item._id } }}
          asChild
        >
          <Pressable
            style={({ pressed }) => [
              styles.dogRow,
              pressed && styles.dogRowPressed,
            ]}
            accessibilityRole="button"
          >
            <View style={styles.dogDetails}>
              <Text style={styles.dogName}>{item.name}</Text>
              <Text style={styles.breed}>
                {item.breed ?? "Breed not specified"}
              </Text>
              <Text style={styles.encounterDate}>
                Last encounter: {getMostRecentEncounterDate(item)}
              </Text>
            </View>
            <Text style={styles.chevron} accessibilityElementsHidden>
              {">"}
            </Text>
          </Pressable>
        </Link>
      )}
    />
  );
}

const styles = StyleSheet.create({
  listContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 32,
    backgroundColor: "#f8fafc",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  loadingState: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  loadingText: {
    marginLeft: 10,
    color: "#475569",
    fontSize: 14,
  },
  errorMessage: {
    marginBottom: 16,
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#fee2e2",
    color: "#b91c1c",
    fontSize: 14,
  },
  title: {
    color: "#0f172a",
    fontSize: 30,
    fontWeight: "700",
  },
  addButton: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: "#2563eb",
  },
  addButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "600",
  },
  dogRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    backgroundColor: "#ffffff",
  },
  dogRowPressed: {
    backgroundColor: "#eff6ff",
  },
  dogDetails: {
    flex: 1,
  },
  dogName: {
    color: "#0f172a",
    fontSize: 18,
    fontWeight: "600",
  },
  breed: {
    marginTop: 4,
    color: "#475569",
    fontSize: 14,
  },
  encounterDate: {
    marginTop: 8,
    color: "#64748b",
    fontSize: 13,
  },
  chevron: {
    marginLeft: 12,
    color: "#64748b",
    fontSize: 24,
  },
  separator: {
    height: 12,
  },
  emptyMessage: {
    color: "#64748b",
    fontSize: 16,
    textAlign: "center",
  },
});
