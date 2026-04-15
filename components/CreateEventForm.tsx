import DateTimeRangePicker from "@/components/DateTimeRangePicker";
import LocationPicker from "@/components/LocationPicker";
import { CreateEventFormData, createEventSchema } from "@/schemas/event";
import { Friend, FriendsService } from "@/services/FriendsService";
import { SPORTS_ICONS } from "@/utils/icons";
import { zodResolver } from "@hookform/resolvers/zod";
import React, { useEffect, useState } from "react";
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
  const [isParticipantsModalVisible, setIsParticipantsModalVisible] = useState(false);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [selectedParticipants, setSelectedParticipants] = useState<Friend[]>([]);

  const {
    control,
    handleSubmit,
    formState: { errors },
    setValue,
    watch
  } = useForm<CreateEventFormData>({
    resolver: zodResolver(createEventSchema),
    defaultValues: {
      name: "",
      type: "",
      location: {
        coordinates: [13.1939, -59.5432], // Default to Bridgetown, Barbados [latitude, longitude]
        name: "",
        address: undefined, // Will be set when user selects location
      },
      facilityId: undefined,
      startsAt: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes from now
      endsAt: new Date(Date.now() + 90 * 60 * 1000), // 1.5 hours from now
      description: "",
      maxParticipants: 2,
      visibility: "Public",
      participants: [],
    },
  });

  // Load friends when component mounts
  useEffect(() => {
    let cancelled = false;
    const loadFriends = async () => {
      try {
        const friendsService = new FriendsService();
        const friendsList = await friendsService.getFriends();
        if (!cancelled) setFriends(friendsList);
      } catch (error) {
        console.error("Error loading friends:", error);
      }
    };
    loadFriends();
    return () => { cancelled = true; };
  }, []);

  // Update form value when selectedParticipants changes
  useEffect(() => {
    const participantIds = selectedParticipants.map(p => p.id);
    setValue("participants", participantIds);
  }, [selectedParticipants, setValue]);

  const selectedEventType = watch("type");
  const startDateTime = watch("startsAt");
  const endDateTime = watch("endsAt");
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
      const participantsText = selectedParticipants.length > 0 
        ? `\nParticipants: ${selectedParticipants.map(p => p.displayName).join(', ')}`
        : '\nParticipants: None selected';
        
      Alert.alert(
        "Success",
        `Event "${data.name}" (${
          selectedSport?.name
        }) created!\nLocation: ${
          data.location.address ||
          `${data.location.coordinates[0].toFixed(
            4
          )}, ${data.location.coordinates[1].toFixed(4)}`
        }\nStarts: ${formatDateTime(
          data.startsAt
        )}\nEnds: ${formatDateTime(data.endsAt)}\nMax Participants: ${data.maxParticipants}\nVisibility: ${data.visibility}${participantsText}`
      );
    }
  };

  const handleSportSelect = (sportId: string) => {
    setValue("type", sportId);
    setIsDropdownVisible(false);
  };

  const handleVisibilitySelect = (visibility: "Public" | "Private") => {
    setValue("visibility", visibility);
    setIsVisibilityDropdownVisible(false);
  };

  const handleParticipantToggle = (friend: Friend) => {
    setSelectedParticipants(prev => {
      const isSelected = prev.some(p => p.id === friend.id);
      if (isSelected) {
        return prev.filter(p => p.id !== friend.id);
      } else {
        return [...prev, friend];
      }
    });
  };

  const renderParticipantAvatar = (participant: Friend, index: number) => {
    const colors = ['#32CD32', '#9370DB', '#87CEEB', '#FFB6C1'];
    const color = colors[index % colors.length];
    
    return (
      <View
        key={participant.id}
        className="mr-2 h-8 w-8 items-center justify-center rounded-full"
        style={{ backgroundColor: color }}
      >
        <Text className="text-xs font-bold text-white">
          {participant.initials}
        </Text>
      </View>
    );
  };

  const renderParticipantsRow = () => {
    const displayParticipants = selectedParticipants.slice(0, 3);
    const remainingCount = selectedParticipants.length - 3;

    return (
      <TouchableOpacity
        onPress={() => setIsParticipantsModalVisible(true)}
        className="flex-row items-center justify-between px-4 py-3"
      >
        <Text className="font-medium text-[#969696]">Participants</Text>
        <View className="flex-row items-center">
          {displayParticipants.map((participant, index) => 
            renderParticipantAvatar(participant, index)
          )}
          {remainingCount > 0 && (
            <View className="ml-2 h-8 w-8 items-center justify-center rounded-full border border-gray-300">
              <Text className="text-xs font-bold text-gray-700">
                +{remainingCount}
              </Text>
            </View>
          )}
          {selectedParticipants.length === 0 && (
            <Text className="text-sm text-gray-400">Select participants</Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderFriendItem = ({ item }: { item: Friend }) => {
    const isSelected = selectedParticipants.some(p => p.id === item.id);
    
    return (
      <TouchableOpacity
        onPress={() => handleParticipantToggle(item)}
        className="flex-row items-center justify-between border-b border-gray-100 px-4 py-3"
      >
        <View className="flex-1 flex-row items-center">
          {renderParticipantAvatar(item, 0)}
          <View className="ml-3 flex-1">
            <Text className="font-medium text-gray-700">{item.displayName}</Text>
            <Text className="text-sm text-gray-500">{item.email}</Text>
          </View>
        </View>
        <View className={`h-5 w-5 rounded-full border-2 items-center justify-center ${
          isSelected ? 'bg-blue-500 border-blue-500' : 'border-gray-300'
        }`}>
          {isSelected && (
            <Text className="text-xs text-white">✓</Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderSportItem = ({ item }: { item: (typeof SPORTS_LIST)[0] }) => (
    <TouchableOpacity
      onPress={() => handleSportSelect(item.id)}
      className="flex-row items-center border-b border-gray-100 px-4 py-3"
    >
      <Image
        source={SPORTS_ICONS[item.id as keyof typeof SPORTS_ICONS]}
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
        name="name"
        render={({ field: { onChange, onBlur, value } }) => (
          <View>
            <View
              className="flex-row items-center rounded-xl border border-gray-200 bg-[#53E8F9] px-4"
             
            >
              <Text className="mr-4 font-medium text-black">Event Name</Text>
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
            {errors.name && (
              <Text className="mt-1 text-sm text-red-500">
                {errors.name.message}
              </Text>
            )}
          </View>
        )}
      />

      <Controller
        control={control}
        name="type"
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
                        SPORTS_ICONS[
                          selectedSport.id as keyof typeof SPORTS_ICONS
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
            {errors.type && (
              <Text className="mt-1 text-sm text-red-500">
                {errors.type.message}
              </Text>
            )}
          </View>
        )}
      />

      {/* Grouped Start and End DateTime Pickers */}
      <DateTimeRangePicker
        startValue={startDateTime}
        endValue={endDateTime}
        onStartChange={(date: Date) => setValue("startsAt", date)}
        onEndChange={(date: Date) => setValue("endsAt", date)}
        startError={errors.startsAt?.message}
        endError={errors.endsAt?.message}
      />

      {/* Description */}
      <Controller
        control={control}
        name="description"
        render={({ field: { onChange, onBlur, value } }) => (
          <View>
            <View
              className="h-60 rounded-xl border border-gray-200 bg-white px-4 py-3"
              // style={{ height: 168 }} // 3 times taller than other inputs (56 * 3)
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
        {renderParticipantsRow()}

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

      {/* Location picker */}
      <Controller
        control={control}
        name="location"
        render={({ field: { onChange, value } }) => {
          // Convert from new Event interface to LocationPicker interface
          const locationForPicker = value ? {
            latitude: value.coordinates[0],
            longitude: value.coordinates[1],
            address: value.address
          } : undefined;

          // Convert from LocationPicker interface back to new Event interface
          const handleLocationSelect = (locationData: any) => {
            onChange({
              coordinates: [locationData.latitude, locationData.longitude],
              name: locationData.facilityName || locationData.address || '',
              address: locationData.address
            });
            // Also set facilityId if present
            if (locationData.facilityId) {
              setValue('facilityId', locationData.facilityId);
            }
          };

          return (
            <View>
              <LocationPicker
                value={locationForPicker}
                onLocationSelect={handleLocationSelect}
                placeholder="Location is required"
                required={true}
              />
              {errors.location && (
                <Text className="mt-1 text-sm text-red-500">
                  {errors.location.message}
                </Text>
              )}
            </View>
          );
        }}
      />

      {/* Participants Selection Modal */}
      <Modal
        visible={isParticipantsModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsParticipantsModalVisible(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setIsParticipantsModalVisible(false)}
          className="flex-1 items-center justify-center bg-black/50"
        >
          <View className="mx-8 max-h-96 w-80 rounded-xl bg-white">
            <View className="border-b border-gray-200 px-4 py-3">
              <Text className="text-lg font-semibold text-[#969696]">
                Select Participants
              </Text>
            </View>
            {friends.length > 0 ? (
              <FlatList
                data={friends}
                renderItem={renderFriendItem}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              />
            ) : (
              <View className="px-4 py-8">
                <Text className="text-center text-gray-500">
                  No friends found. Add friends to invite them to events.
                </Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
      </Modal>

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
              keyboardShouldPersistTaps="handled"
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
              onPress={() => handleVisibilitySelect("Public")}
              className="flex-row items-center border-b border-gray-100 px-4 py-3"
            >
              <Text className="flex-1 font-medium text-[#969696]">Public</Text>
              <Text className="text-sm text-gray-500">Anyone can join</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleVisibilitySelect("Private")}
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
