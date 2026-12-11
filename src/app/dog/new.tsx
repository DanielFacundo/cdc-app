import { router } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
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
import type { CreateDogInput, NewEncounter } from "../../lib/api";

export default function NewDogScreen() {
  const { addDog } = useDogs();
  const [name, setName] = useState("");
  const [breed, setBreed] = useState("");
  const [notes, setNotes] = useState("");
  const [encounterDate, setEncounterDate] = useState(() =>
    getLocalDateInputValue(new Date()),
  );
  const [location, setLocation] = useState("");
  const [encounterNotes, setEncounterNotes] = useState("");
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (saving) {
      return;
    }

    const trimmedName = name.trim();
    const parsedDate = parseEncounterDate(encounterDate);

    if (!trimmedName) {
      setError("Enter a name for the dog.");
      return;
    }

    if (!parsedDate) {
      setError("Enter a valid encounter date as YYYY-MM-DD.");
      return;
    }

    const encounter: NewEncounter = {
      date: parsedDate,
    };
    const trimmedLocation = location.trim();
    const trimmedEncounterNotes = encounterNotes.trim();
    if (trimmedLocation) {
      encounter.location = trimmedLocation;
    }
    if (trimmedEncounterNotes) {
      encounter.notes = trimmedEncounterNotes;
    }

    const dog: CreateDogInput = {
      name: trimmedName,
      encounters: [encounter],
    };
    const trimmedBreed = breed.trim();
    const trimmedNotes = notes.trim();
    if (trimmedBreed) {
      dog.breed = trimmedBreed;
    }
    if (trimmedNotes) {
      dog.notes = trimmedNotes;
    }

    setError(undefined);
    setSaving(true);
    try {
      await addDog(dog);
      router.back();
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Unable to save dog.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>New dog</Text>

      <View style={styles.field}>
        <Text style={styles.label}>Name</Text>
        <TextInput
          accessibilityLabel="Dog name"
          autoCapitalize="words"
          onChangeText={setName}
          placeholder="e.g. Bailey"
          returnKeyType="next"
          style={styles.input}
          value={name}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Breed</Text>
        <TextInput
          accessibilityLabel="Breed"
          autoCapitalize="words"
          onChangeText={setBreed}
          placeholder="e.g. Labrador Retriever"
          returnKeyType="next"
          style={styles.input}
          value={breed}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Notes</Text>
        <TextInput
          accessibilityLabel="Dog notes"
          multiline
          onChangeText={setNotes}
          placeholder="Anything to remember about this dog"
          style={[styles.input, styles.multilineInput]}
          textAlignVertical="top"
          value={notes}
        />
      </View>

      <Text style={styles.sectionTitle}>First encounter</Text>

      <View style={styles.field}>
        <Text style={styles.label}>Date</Text>
        <TextInput
          accessibilityLabel="Encounter date"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="numbers-and-punctuation"
          onChangeText={setEncounterDate}
          placeholder="YYYY-MM-DD"
          returnKeyType="next"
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
          returnKeyType="next"
          style={styles.input}
          value={location}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Encounter notes</Text>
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
        onPress={handleSave}
        style={({ pressed }) => [
          styles.saveButton,
          pressed && !saving && styles.saveButtonPressed,
          saving && styles.saveButtonDisabled,
        ]}
      >
        <Text style={styles.saveButtonText}>
          {saving ? "Saving..." : "Save dog"}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  container: {
    padding: 24,
    paddingBottom: 40,
  },
  title: {
    marginBottom: 24,
    color: "#0f172a",
    fontSize: 28,
    fontWeight: "700",
  },
  sectionTitle: {
    marginTop: 8,
    marginBottom: 16,
    color: "#0f172a",
    fontSize: 20,
    fontWeight: "600",
  },
  field: {
    marginBottom: 16,
  },
  label: {
    marginBottom: 7,
    color: "#334155",
    fontSize: 14,
    fontWeight: "600",
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    backgroundColor: "#ffffff",
    color: "#0f172a",
    fontSize: 16,
  },
  multilineInput: {
    minHeight: 96,
  },
  error: {
    marginBottom: 12,
    color: "#b91c1c",
    fontSize: 14,
  },
  saveButton: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
    marginTop: 4,
    borderRadius: 10,
    backgroundColor: "#2563eb",
  },
  saveButtonPressed: {
    backgroundColor: "#1d4ed8",
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
});
