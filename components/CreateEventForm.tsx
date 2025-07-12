import DateTimeRangePicker from "@/components/DateTimeRangePicker";
import LocationPicker from "@/components/LocationPicker";
import { CreateEventFormData, createEventSchema } from "@/schemas/event";
import { zodResolver } from "@hookform/resolvers/zod";
import React, { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  Alert,
  FlatList,
  Image,
  Modal,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { TextInput } from "react-native-gesture-handler";

const SPORT_ICONS = {
  basketball: require("@/assets/images/icons/sports/Runbout_Icons__Basketball.png"),
  cricket: require("@/assets/images/icons/sports/Runbout_Icons__Cricket.png"),
  football: require("@/assets/images/icons/sports/Runbout_Icons__Football.png"),
  hockey: require("@/assets/images/icons/sports/Runbout_Icons__hockey.png"),
  hiking: require("@/assets/images/icons/sports/Runbout_Icons__hiking.png"),
  "circuit-training": require("@/assets/images/icons/sports/Runbout_Icons__Circuit.png"),
  "road-tennis": require("@/assets/images/icons/sports/Runbout_Icons__Road Tennis.png"),
  pickleball: require("@/assets/images/icons/sports/Runbout_Icons__Pickleball.png"),
  running: require("@/assets/images/icons/sports/Runbout_Icons__Running.png"),
  skating: require("@/assets/images/icons/sports/Runbout_Icons__Skating.png"),
  tennis: require("@/assets/images/icons/sports/Runbout_Icons__Tennis.png"),
  volleyball: require("@/assets/images/icons/sports/Runbout_Icons__Volleyball.png"),
} as const;

const SPORTS_LIST = [
  { id: "basketball", name: "Basketball" },
  { id: "cricket", name: "Cricket" },
  { id: "football", name: "Football" },
  { id: "hockey", name: "Hockey" },
  { id: "hiking", name: "Hiking" },
  { id: "circuit-training", name: "Circuit Training" },
  { id: "road-tennis", name: "Road Tennis" },
  { id: "pickleball", name: "Pickleball" },
  { id: "running", name: "Running" },
  { id: "skating", name: "Skating" },
  { id: "tennis", name: "Tennis" },
  { id: "volleyball", name: "Volleyball" },
];

interface CreateEventFormProps {
  onSubmit?: (data: CreateEventFormData) => void;
}

const CreateEventForm: React.FC<CreateEventFormProps> = ({ onSubmit }) => {
  const [isDropdownVisible, setIsDropdownVisible] = useState(false);
  const [isVisibilityDropdownVisible, setIsVisibilityDropdownVisible] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<CreateEventFormData>({
    resolver: zodResolver(createEventSchema),
    defaultValues: {
      eventName: "",
      eventType: "",
      location: {
        latitude: 13.1939, // Default to Bridgetown, Barbados
        longitude: -59.5432,
        address: "",
      },
      startDateTime: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes from now
      endDateTime: new Date(Date.now() + 90 * 60 * 1000), // 1.5 hours from now
      description: "",
      maxParticipants: 2,
      visibility: "public",
    },
  });

  const selectedEventType = watch("eventType");
  const startDateTime = watch("startDateTime");
  const endDateTime = watch("endDateTime");
  const selectedVisibility = watch("visibility");
  const selectedSport = SPORTS_LIST.find(
    (sport) => sport.id === selectedEventType
  );

  const formatDateTime = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const handleFormSubmit = (data: CreateEventFormData) => {
    if (onSubmit) {
      onSubmit(data);
    } else {
      Alert.alert(
        "Success",
        `Event "${data.eventName}" (${
          selectedSport?.name
        }) created!\nLocation: ${
          data.location.address ||
          `${data.location.latitude.toFixed(
            4
          )}, ${data.location.longitude.toFixed(4)}`
        }\nStarts: ${formatDateTime(
          data.startDateTime
        )}\nEnds: ${formatDateTime(data.endDateTime)}\nMax Participants: ${data.maxParticipants}\nVisibility: ${data.visibility}`
      );
    }
  };

  const handleSportSelect = (sportId: string) => {
    setValue("eventType", sportId);
    setIsDropdownVisible(false);
  };

  const handleVisibilitySelect = (visibility: "public" | "private") => {
    setValue("visibility", visibility);
    setIsVisibilityDropdownVisible(false);
  };

  const renderSportItem = ({ item }: { item: (typeof SPORTS_LIST)[0] }) => (
    <TouchableOpacity
      onPress={() => handleSportSelect(item.id)}
      className="flex-row items-center border-b border-gray-100 px-4 py-3"
    >
      <Image
        source={SPORT_ICONS[item.id as keyof typeof SPORT_ICONS]}
        className="mr-3 h-6 w-6"
        resizeMode="contain"
      />
      <Text className="flex-1 font-medium text-[#969696]">{item.name}</Text>
    </TouchableOpacity>
  );

  return (
    <View className="w-full gap-y-3">
      <Controller
        control={control}
        name="eventName"
        render={({ field: { onChange, onBlur, value } }) => (
          <View>
            <View
              className="flex-row items-center rounded-xl border border-gray-200 bg-[#53E8F9] px-4"
              style={{ height: 56 }}
            >
              <Text className="mr-4 font-medium text-[#969696]">Event Name</Text>
              <TextInput
                placeholder=""
                className="flex-1 text-right"
                style={{
                  height: 40,
                  paddingVertical: Platform.OS === "android" ? 0 : 10,
                  textAlignVertical: "center",
                }}
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
              />
            </View>
            {errors.eventName && (
              <Text className="mt-1 text-sm text-red-500">
                {errors.eventName.message}
              </Text>
            )}
          </View>
        )}
      />

      <Controller
        control={control}
        name="eventType"
        render={() => (
          <View>
            <TouchableOpacity
              onPress={() => setIsDropdownVisible(true)}
              className="flex-row items-center rounded-xl border border-gray-200 bg-white px-4 py-3"
            >
              <Text className="mr-4 font-medium text-[#969696]">Event Type</Text>
              <View className="flex-1 flex-row items-center justify-end">
                {selectedSport && (
                  <>
                    <Text className="mr-2 text-gray-700">
                      {selectedSport.name}
                    </Text>
                    <Image
                      source={
                        SPORT_ICONS[
                          selectedSport.id as keyof typeof SPORT_ICONS
                        ]
                      }
                      className="h-6 w-6"
                      resizeMode="contain"
                    />
                  </>
                )}
                {!selectedSport && (
                  <Text className="text-gray-400">Select sport</Text>
                )}
              </View>
            </TouchableOpacity>
            {errors.eventType && (
              <Text className="mt-1 text-sm text-red-500">
                {errors.eventType.message}
              </Text>
            )}
          </View>
        )}
      />

      {/* Grouped Start and End DateTime Pickers */}
      <DateTimeRangePicker
        startValue={startDateTime}
        endValue={endDateTime}
        onStartChange={(date: Date) => setValue("startDateTime", date)}
        onEndChange={(date: Date) => setValue("endDateTime", date)}
        startError={errors.startDateTime?.message}
        endError={errors.endDateTime?.message}
      />

      {/* Location picker */}
      <Controller
        control={control}
        name="location"
        render={({ field: { onChange, value } }) => (
          <View>
            <LocationPicker
              value={value}
              onLocationSelect={onChange}
              placeholder="Select event location"
            />
            {errors.location && (
              <Text className="mt-1 text-sm text-red-500">
                {errors.location.message}
              </Text>
            )}
          </View>
        )}
      />

      {/* Description */}
      <Controller
        control={control}
        name="description"
        render={({ field: { onChange, onBlur, value } }) => (
          <View>
            <View
              className="rounded-xl border border-gray-200 bg-white px-4 py-3"
              style={{ height: 168 }} // 3 times taller than other inputs (56 * 3)
            >
              <Text className="mb-2 font-medium text-[#969696]">Description</Text>
              <TextInput
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                multiline
                className="flex-1"
                style={{
                  textAlignVertical: "top",
                  paddingVertical: 0,
                }}
              />
            </View>
            {errors.description && (
              <Text className="mt-1 text-sm text-red-500">
                {errors.description.message}
              </Text>
            )}
          </View>
        )}
      />

      {/* Grouped Three Inputs */}
      <View className="rounded-xl border border-gray-200 bg-white">
        <View className="flex-row items-center justify-between px-4 py-3">
          <Text className="font-medium text-[#969696]">Input 1</Text>
          <Text className="text-gray-700">Value 1</Text>
        </View>

        {/* Separator line */}
        <View className="mx-4 h-px bg-gray-200" />

        <Controller
          control={control}
          name="maxParticipants"
          render={({ field: { onChange, onBlur, value } }) => (
            <View className="flex-row items-center justify-between px-4 py-3">
              <Text className="font-medium text-[#969696]">Max # of Participants</Text>
              <TextInput
                placeholder="0"
                value={value ? value.toString() : ""}
                onChangeText={(text) => {
                  const numValue = parseInt(text) || 0;
                  onChange(numValue);
                }}
                onBlur={onBlur}
                keyboardType="numeric"
                className="text-right text-gray-700"
                style={{
                  minWidth: 60,
                  textAlign: "right",
                }}
              />
            </View>
          )}
        />

        {/* Separator line */}
        <View className="mx-4 h-px bg-gray-200" />

        <TouchableOpacity
          onPress={() => setIsVisibilityDropdownVisible(true)}
          className="flex-row items-center justify-between px-4 py-3"
        >
          <Text className="font-medium text-[#969696]">Event Visibility</Text>
          <Text className="capitalize text-gray-700">{selectedVisibility}</Text>
        </TouchableOpacity>
      </View>

      {/* Error messages for grouped inputs */}
      {errors.maxParticipants && (
        <Text className="mt-1 text-sm text-red-500">
          {errors.maxParticipants.message}
        </Text>
      )}
      {errors.visibility && (
        <Text className="mt-1 text-sm text-red-500">
          {errors.visibility.message}
        </Text>
      )}

      <Modal
        visible={isDropdownVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsDropdownVisible(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setIsDropdownVisible(false)}
          className="flex-1 items-center justify-center bg-black/50"
        >
          <View className="mx-8 max-h-96 w-80 rounded-xl bg-white">
            <View className="border-b border-gray-200 px-4 py-3">
              <Text className="text-lg font-semibold text-[#969696]">
                Select Sport
              </Text>
            </View>
            <FlatList
              data={SPORTS_LIST}
              renderItem={renderSportItem}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
            />
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={isVisibilityDropdownVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsVisibilityDropdownVisible(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setIsVisibilityDropdownVisible(false)}
          className="flex-1 items-center justify-center bg-black/50"
        >
          <View className="mx-8 w-80 rounded-xl bg-white">
            <View className="border-b border-gray-200 px-4 py-3">
              <Text className="text-lg font-semibold text-[#969696]">
                Select Visibility
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => handleVisibilitySelect("public")}
              className="flex-row items-center border-b border-gray-100 px-4 py-3"
            >
              <Text className="flex-1 font-medium text-[#969696]">Public</Text>
              <Text className="text-sm text-gray-500">Anyone can join</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleVisibilitySelect("private")}
              className="flex-row items-center px-4 py-3"
            >
              <Text className="flex-1 font-medium text-[#969696]">Private</Text>
              <Text className="text-sm text-gray-500">Invite only</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <TouchableOpacity
        onPress={handleSubmit(handleFormSubmit)}
        className="rounded-xl bg-black px-6 py-3"
      >
        <Text className="text-center text-lg font-bold text-white">
          Add Event
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default CreateEventForm;
