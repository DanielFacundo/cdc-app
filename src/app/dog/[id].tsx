import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useDogs } from "../../context/DogsContext";
import {
  getLocalDateInputValue,
  parseEncounterDate,
} from "../../utils/dogForm";
import type { Encounter } from "../../types/dog";
import type { NewEncounter } from "../../lib/api";

export default function DogDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { dogs, addEncounter } = useDogs();
  const dog = dogs.find((item) => item._id === id);
  const [encounterDate, setEncounterDate] = useState(() =>
    getLocalDateInputValue(new Date()),
  );
  const [location, setLocation] = useState("");
  const [encounterNotes, setEncounterNotes] = useState("");
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  if (!dog) {
    return (
      <View style={styles.container}>
        <Text style={styles.details}>Dog not found.</Text>
      </View>
    );
  }

  const encounters = [...dog.encounters].sort(
    (first, second) => Date.parse(second.date) - Date.parse(first.date),
  );

  const handleAddEncounter = async () => {
    if (saving) {
      return;
    }

    const parsedDate = parseEncounterDate(encounterDate);
    if (!parsedDate) {
      setError("Enter a valid encounter date as YYYY-MM-DD.");
      return;
    }

    const encounter: NewEncounter = {
      date: parsedDate,
    };
    const trimmedLocation = location.trim();
    const trimmedNotes = encounterNotes.trim();
    if (trimmedLocation) {
      encounter.location = trimmedLocation;
    }
    if (trimmedNotes) {
      encounter.notes = trimmedNotes;
    }

    setError(undefined);
    setSaving(true);
    try {
      await addEncounter(dog._id, encounter);
      setEncounterDate(getLocalDateInputValue(new Date()));
      setLocation("");
      setEncounterNotes("");
      setError(undefined);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to add encounter.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <FlatList<Encounter>
      style={styles.list}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      data={encounters}
      keyExtractor={(encounter) => encounter._id}
      ListHeaderComponent={
        <View>
          <View style={styles.dogDetails}>
            <Text style={styles.title}>{dog.name}</Text>
            <Text style={styles.details}>
              {dog.breed ?? "Breed not specified"}
            </Text>
            {dog.notes ? <Text style={styles.notes}>{dog.notes}</Text> : null}
          </View>
          <View style={styles.addEncounterForm}>
            <Text style={styles.formTitle}>Add encounter</Text>
            <View style={styles.field}>
              <Text style={styles.label}>Date</Text>
              <TextInput
                accessibilityLabel="Encounter date"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="numbers-and-punctuation"
                onChangeText={setEncounterDate}
                placeholder="YYYY-MM-DD"
                style={styles.input}
                value={encounterDate}
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Location</Text>
              <TextInput
                accessibilityLabel="Encounter location"
                autoCapitalize="words"
                onChangeText={setLocation}
                placeholder="Where did you meet?"
                style={styles.input}
                value={location}
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Notes</Text>
              <TextInput
                accessibilityLabel="Encounter notes"
                multiline
                onChangeText={setEncounterNotes}
                placeholder="Add a few details"
                style={[styles.input, styles.multilineInput]}
                textAlignVertical="top"
                value={encounterNotes}
              />
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ busy: saving, disabled: saving }}
              disabled={saving}
              onPress={handleAddEncounter}
              style={({ pressed }) => [
                styles.addButton,
                pressed && !saving && styles.addButtonPressed,
                saving && styles.addButtonDisabled,
              ]}
            >
              <Text style={styles.addButtonText}>
                {saving ? "Saving..." : "Save encounter"}
              </Text>
            </Pressable>
          </View>
          <Text style={styles.sectionTitle}>
            Encounters ({encounters.length})
          </Text>
        </View>
      }
      ListEmptyComponent={
        <Text style={styles.emptyMessage}>No encounters yet.</Text>
      }
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      renderItem={({ item }) => (
        <View style={styles.encounter}>
          <Text style={styles.encounterDate}>
            {new Date(item.date).toLocaleString()}
          </Text>
          <Text style={styles.encounterLocation}>
            {item.location ?? "Location not specified"}
          </Text>
          {item.notes ? (
            <Text style={styles.encounterNotes}>{item.notes}</Text>
          ) : null}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  content: {
    flexGrow: 1,
    padding: 24,
    paddingBottom: 32,
  },
  container: {
    flex: 1,
    padding: 24,
    backgroundColor: "#f8fafc",
  },
  dogDetails: {
    marginBottom: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    backgroundColor: "#ffffff",
  },
  addEncounterForm: {
    marginBottom: 28,
    padding: 18,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    backgroundColor: "#ffffff",
  },
  title: {
    color: "#0f172a",
    fontSize: 28,
    fontWeight: "700",
  },
  details: {
    marginTop: 8,
    color: "#475569",
    fontSize: 16,
  },
  notes: {
    marginTop: 12,
    color: "#334155",
    fontSize: 15,
    lineHeight: 22,
  },
  sectionTitle: {
    marginBottom: 12,
    color: "#0f172a",
    fontSize: 20,
    fontWeight: "600",
  },
  formTitle: {
    marginBottom: 14,
    color: "#0f172a",
    fontSize: 18,
    fontWeight: "600",
  },
  field: {
    marginBottom: 12,
  },
  label: {
    marginBottom: 7,
    color: "#334155",
    fontSize: 14,
    fontWeight: "600",
  },
  input: {
    minHeight: 46,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    backgroundColor: "#ffffff",
    color: "#0f172a",
    fontSize: 16,
  },
  multilineInput: {
    minHeight: 88,
  },
  error: {
    marginBottom: 12,
    color: "#b91c1c",
    fontSize: 14,
  },
  addButton: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    borderRadius: 10,
    backgroundColor: "#2563eb",
  },
  addButtonPressed: {
    backgroundColor: "#1d4ed8",
  },
  addButtonDisabled: {
    opacity: 0.6,
  },
  addButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "600",
  },
  encounter: {
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    backgroundColor: "#ffffff",
  },
  encounterDate: {
    color: "#0f172a",
    fontSize: 15,
    fontWeight: "600",
  },
  encounterLocation: {
    marginTop: 6,
    color: "#475569",
    fontSize: 14,
  },
  encounterNotes: {
    marginTop: 8,
    color: "#64748b",
    fontSize: 14,
    lineHeight: 20,
  },
  separator: {
    height: 10,
  },
  emptyMessage: {
    color: "#64748b",
    fontSize: 15,
  },
});
