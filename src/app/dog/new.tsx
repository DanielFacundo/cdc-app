import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DogAvatar } from "@/components/DogAvatar";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { BreedPicker } from "@/components/BreedPicker";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { ScrollView, Switch, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useDogs } from "../../context/DogsContext";
import {
  parseEncounterDate,
} from "../../utils/dogForm";
import type { CreateDogInput, NewEncounter } from "../../lib/api";
import { THEME } from "../../lib/theme";
import {
  pickDogPhoto,
  uploadDogPhoto,
  type DogPhotoSource,
} from "../../lib/photos";
import { useColorScheme } from "nativewind";

export default function NewDogScreen() {
  const { addDog, setDogPhoto } = useDogs();
  const { colorScheme } = useColorScheme();
  const theme = THEME[colorScheme === "dark" ? "dark" : "light"];
  const [name, setName] = useState("");
  const [breedIds, setBreedIds] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [encounterDate, setEncounterDate] = useState("");
  const [location, setLocation] = useState("");
  const [encounterNotes, setEncounterNotes] = useState("");
  const [error, setError] = useState<string>();
  const [photoError, setPhotoError] = useState<string>();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [showPhotoSources, setShowPhotoSources] = useState(false);
  const [savePhase, setSavePhase] = useState<
    "idle" | "saving" | "uploading"
  >("idle");
  const savingRef = useRef(false);

  const handlePickPhoto = async (source: DogPhotoSource) => {
    setShowPhotoSources(false);
    setPhotoError(undefined);
    try {
      const selectedUri = await pickDogPhoto(source);
      if (selectedUri) {
        setPhotoUri(selectedUri);
      }
    } catch (pickError) {
      setPhotoError(
        pickError instanceof Error
          ? pickError.message
          : "Unable to choose a photo.",
      );
    }
  };

  const handleSave = async () => {
    if (savingRef.current) {
      return;
    }

    const trimmedName = name.trim();
    const trimmedDate = encounterDate.trim();
    const parsedDate = trimmedDate
      ? parseEncounterDate(trimmedDate)
      : undefined;

    if (!trimmedName) {
      setError("Enter a name for the dog.");
      return;
    }

    if (trimmedDate && !parsedDate) {
      setError("Enter a valid encounter date as YYYY-MM-DD.");
      return;
    }

    const trimmedLocation = location.trim();
    const trimmedEncounterNotes = encounterNotes.trim();
    const dog: CreateDogInput = {
      name: trimmedName,
      isPublic,
    };
    if (parsedDate || trimmedLocation || trimmedEncounterNotes) {
      const encounter: NewEncounter = {
        date: parsedDate ?? new Date().toISOString(),
      };
      if (trimmedLocation) {
        encounter.location = trimmedLocation;
      }
      if (trimmedEncounterNotes) {
        encounter.notes = trimmedEncounterNotes;
      }
      dog.encounters = [encounter];
    }

    const trimmedNotes = notes.trim();
    if (breedIds.length > 0) {
      dog.breedIds = breedIds;
    }
    if (trimmedNotes) {
      dog.notes = trimmedNotes;
    }

    setError(undefined);
    setPhotoError(undefined);
    setShowPhotoSources(false);
    savingRef.current = true;
    setSavePhase("saving");
    try {
      const savedDog = await addDog(dog);
      if (photoUri) {
        setSavePhase("uploading");
        try {
          const uploadedPhoto = await uploadDogPhoto(savedDog._id, photoUri);
          await setDogPhoto(savedDog._id, uploadedPhoto);
        } catch {
          router.replace({
            pathname: "/dog/[id]",
            params: {
              id: savedDog._id,
              photoUploadFailed: "true",
            },
          });
          return;
        }
      }
      router.back();
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Unable to save dog.",
      );
    } finally {
      savingRef.current = false;
      setSavePhase("idle");
    }
  };

  const saving = savePhase !== "idle";

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView
        className="flex-1 bg-background"
        contentContainerClassName="gap-5 px-5 pb-10 pt-6"
        keyboardShouldPersistTaps="handled"
      >
        <View className="gap-1">
          <Text variant="h3">New dog</Text>
          <Text variant="muted">
            Add a friend and optional details about your first encounter.
          </Text>
        </View>

        <Card className="items-center gap-4 rounded-3xl border-border bg-card p-5 shadow-none">
          <CardTitle className="self-start text-xl">Photo (optional)</CardTitle>
          <DogAvatar
            name={name || "Dog"}
            photo={null}
            previewUri={photoUri}
            size={144}
          />
          <View className="flex-row items-center justify-center gap-2">
            <Button
              accessibilityLabel={photoUri ? "Change dog photo" : "Add dog photo"}
              disabled={saving}
              onPress={() => setShowPhotoSources((visible) => !visible)}
              variant="outline"
              className="rounded-full"
            >
              <Text>{photoUri ? "Change" : "Add photo"}</Text>
            </Button>
            {photoUri ? (
              <Button
                accessibilityLabel="Remove selected dog photo"
                disabled={saving}
                onPress={() => {
                  setPhotoUri(null);
                  setPhotoError(undefined);
                  setShowPhotoSources(false);
                }}
                variant="outline"
                className="rounded-full"
              >
                <Text>Remove</Text>
              </Button>
            ) : null}
          </View>
          {showPhotoSources ? (
            <View className="w-full gap-2">
              <Button
                accessibilityLabel="Choose a dog photo from your library"
                onPress={() => void handlePickPhoto("library")}
                variant="outline"
              >
                <Text>Choose from library</Text>
              </Button>
              <Button
                accessibilityLabel="Take a photo of the dog"
                onPress={() => void handlePickPhoto("camera")}
                variant="outline"
              >
                <Text>Take a photo</Text>
              </Button>
              <Button
                onPress={() => setShowPhotoSources(false)}
                variant="ghost"
              >
                <Text>Cancel</Text>
              </Button>
            </View>
          ) : null}
          <Text variant="muted" className="text-center text-sm">
            Dog photos are also shown in Community when sharing is on.
          </Text>
          {photoError ? (
            <Text
              accessibilityRole="alert"
              className="text-center text-sm text-destructive"
            >
              {photoError}
            </Text>
          ) : null}
        </Card>

        <Card className="gap-5 rounded-3xl border-border bg-card p-5 shadow-none">
          <CardHeader className="gap-1 px-0">
            <CardTitle className="text-xl">Dog details</CardTitle>
            <CardDescription>Name your new friend.</CardDescription>
          </CardHeader>
          <CardContent className="gap-4 px-0">
            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Name</Text>
              <Input
                accessibilityLabel="Dog name"
                autoCapitalize="words"
                onChangeText={setName}
                placeholder="e.g. Bailey"
                returnKeyType="next"
                className="h-12 rounded-xl"
                value={name}
              />
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">
                Breed (optional)
              </Text>
              <BreedPicker value={breedIds} onChange={setBreedIds} />
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">Notes</Text>
              <Input
                accessibilityLabel="Dog notes"
                multiline
                onChangeText={setNotes}
                placeholder="Anything to remember about this dog"
                className="h-28 items-start rounded-xl py-3"
                textAlignVertical="top"
                value={notes}
              />
            </View>
            <View className="flex-row items-center justify-between gap-4 rounded-2xl bg-secondary/50 p-4">
              <View className="flex-1 gap-1">
                <Text className="font-medium text-foreground">
                  Share publicly
                </Text>
                <Text variant="muted" className="text-sm leading-5">
                  Shows this dog&apos;s name, breed and last-seen date on the
                  Community page. Dog photos are also shown when sharing is
                  on. Notes and locations stay private.
                </Text>
              </View>
              <Switch
                accessibilityLabel="Share publicly"
                ios_backgroundColor={theme.muted}
                thumbColor={
                  isPublic ? theme.primaryForeground : theme.foreground
                }
                trackColor={{ false: theme.muted, true: theme.primary }}
                value={isPublic}
                onValueChange={setIsPublic}
              />
            </View>
          </CardContent>
        </Card>

        <Card className="gap-5 rounded-3xl border-border bg-card p-5 shadow-none">
          <CardHeader className="gap-1 px-0">
            <CardTitle className="text-xl">
              First encounter details
            </CardTitle>
            <CardDescription>
              The first encounter is logged automatically. Add details if
              you&apos;d like.
            </CardDescription>
          </CardHeader>
          <CardContent className="gap-4 px-0">
            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">
                Date (optional)
              </Text>
              <Input
                accessibilityLabel="Encounter date"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="numbers-and-punctuation"
                onChangeText={setEncounterDate}
                placeholder="YYYY-MM-DD or leave blank"
                returnKeyType="next"
                className="h-12 rounded-xl"
                value={encounterDate}
              />
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">
                Location (optional)
              </Text>
              <Input
                accessibilityLabel="Encounter location"
                autoCapitalize="words"
                onChangeText={setLocation}
                placeholder="Where did you meet?"
                returnKeyType="next"
                className="h-12 rounded-xl"
                value={location}
              />
            </View>

            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">
                Encounter notes (optional)
              </Text>
              <Input
                accessibilityLabel="Encounter notes"
                multiline
                onChangeText={setEncounterNotes}
                placeholder="Add a few details"
                className="h-28 items-start rounded-xl py-3"
                textAlignVertical="top"
                value={encounterNotes}
              />
            </View>
          </CardContent>
        </Card>

        {error ? (
          <Card className="rounded-2xl border-0 bg-destructive/10 p-4 shadow-none">
            <Text className="text-sm text-destructive">{error}</Text>
          </Card>
        ) : null}

        <Button
          accessibilityState={{ busy: saving, disabled: saving }}
          disabled={saving}
          onPress={handleSave}
          className="h-12 rounded-xl"
        >
          <Text>
            {savePhase === "saving"
              ? "Saving..."
              : savePhase === "uploading"
                ? "Uploading photo..."
                : "Save dog"}
          </Text>
        </Button>
      </ScrollView>
    </SafeAreaView>
  );
}
