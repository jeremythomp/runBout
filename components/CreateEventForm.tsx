import { CreateEventFormData, createEventSchema } from "@/schemas/event";
import { zodResolver } from "@hookform/resolvers/zod";
import React, { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Alert, FlatList, Image, Modal, Platform, Text, TouchableOpacity, View } from "react-native";
import { TextInput } from "react-native-gesture-handler";
import LocationPicker, { LocationData } from "@/components/LocationPicker";

const SPORT_ICONS = {
  basketball: require("@/assets/images/icons/sports/Basketball.png"),
  cricket: require("@/assets/images/icons/sports/Cricket.png"),
  football: require("@/assets/images/icons/sports/Football.png"),
  hockey: require("@/assets/images/icons/sports/Hockey.png"),
  hiking: require("@/assets/images/icons/sports/Hiking.png"),
  "circuit-training": require("@/assets/images/icons/sports/CircuitTraining.png"),
  "road-tennis": require("@/assets/images/icons/sports/RoadTennis.png"),
  pickleball: require("@/assets/images/icons/sports/Pickleball.png"),
  running: require("@/assets/images/icons/sports/Running.png"),
  skating: require("@/assets/images/icons/sports/Skating.png"),
  tennis: require("@/assets/images/icons/sports/Tennis.png"),
  volleyball: require("@/assets/images/icons/sports/Volleyball.png"),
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
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);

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
    },
  });

  const selectedEventType = watch("eventType");
  const startDateTime = watch("startDateTime");
  const endDateTime = watch("endDateTime");
  const selectedSport = SPORTS_LIST.find(sport => sport.id === selectedEventType);

  const formatDateTime = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const handleFormSubmit = (data: CreateEventFormData) => {
    if (onSubmit) {
      onSubmit(data);
    } else {
      Alert.alert("Success", `Event "${data.eventName}" (${selectedSport?.name}) created!\nLocation: ${data.location.address || `${data.location.latitude.toFixed(4)}, ${data.location.longitude.toFixed(4)}`}\nStarts: ${formatDateTime(data.startDateTime)}\nEnds: ${formatDateTime(data.endDateTime)}`);
    }
  };

  const handleSportSelect = (sportId: string) => {
    setValue("eventType", sportId);
    setIsDropdownVisible(false);
  };

  const onStartDateChange = (event: any, selectedDate?: Date) => {
    // On iOS, we want to keep the picker open for continuous selection
    if (Platform.OS === 'ios') {
      if (selectedDate) {
        const currentTime = startDateTime;
        const newDateTime = new Date(selectedDate);
        newDateTime.setHours(currentTime.getHours());
        newDateTime.setMinutes(currentTime.getMinutes());
        setValue("startDateTime", newDateTime);
      }
      // Don't close the picker on iOS - let user manually close it
      return;
    }
    
    // Android behavior
    if (event.type === 'dismissed') {
      setShowStartDatePicker(false);
      return;
    }
    
    if (selectedDate) {
      const currentTime = startDateTime;
      const newDateTime = new Date(selectedDate);
      newDateTime.setHours(currentTime.getHours());
      newDateTime.setMinutes(currentTime.getMinutes());
      setValue("startDateTime", newDateTime);
      setShowStartDatePicker(false);
    }
  };

  const onStartTimeChange = (event: any, selectedTime?: Date) => {
    if (Platform.OS === 'ios') {
      if (selectedTime) {
        const currentDate = startDateTime;
        const newDateTime = new Date(currentDate);
        newDateTime.setHours(selectedTime.getHours());
        newDateTime.setMinutes(selectedTime.getMinutes());
        setValue("startDateTime", newDateTime);
      }
      return;
    }
    
    if (event.type === 'dismissed') {
      setShowStartTimePicker(false);
      return;
    }
    
    if (selectedTime) {
      const currentDate = startDateTime;
      const newDateTime = new Date(currentDate);
      newDateTime.setHours(selectedTime.getHours());
      newDateTime.setMinutes(selectedTime.getMinutes());
      setValue("startDateTime", newDateTime);
      setShowStartTimePicker(false);
    }
  };

  const onEndDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'ios') {
      if (selectedDate) {
        const currentTime = endDateTime;
        const newDateTime = new Date(selectedDate);
        newDateTime.setHours(currentTime.getHours());
        newDateTime.setMinutes(currentTime.getMinutes());
        setValue("endDateTime", newDateTime);
      }
      return;
    }
    
    if (event.type === 'dismissed') {
      setShowEndDatePicker(false);
      return;
    }
    
    if (selectedDate) {
      const currentTime = endDateTime;
      const newDateTime = new Date(selectedDate);
      newDateTime.setHours(currentTime.getHours());
      newDateTime.setMinutes(currentTime.getMinutes());
      setValue("endDateTime", newDateTime);
      setShowEndDatePicker(false);
    }
  };

  const onEndTimeChange = (event: any, selectedTime?: Date) => {
    if (Platform.OS === 'ios') {
      if (selectedTime) {
        const currentDate = endDateTime;
        const newDateTime = new Date(currentDate);
        newDateTime.setHours(selectedTime.getHours());
        newDateTime.setMinutes(selectedTime.getMinutes());
        setValue("endDateTime", newDateTime);
      }
      return;
    }
    
    if (event.type === 'dismissed') {
      setShowEndTimePicker(false);
      return;
    }
    
    if (selectedTime) {
      const currentDate = endDateTime;
      const newDateTime = new Date(currentDate);
      newDateTime.setHours(selectedTime.getHours());
      newDateTime.setMinutes(selectedTime.getMinutes());
      setValue("endDateTime", newDateTime);
      setShowEndTimePicker(false);
    }
  };

  const renderSportItem = ({ item }: { item: typeof SPORTS_LIST[0] }) => (
    <TouchableOpacity
      onPress={() => handleSportSelect(item.id)}
      className="flex-row items-center border-b border-gray-100 px-4 py-3"
    >
      <Image source={SPORT_ICONS[item.id as keyof typeof SPORT_ICONS]} className="mr-3 h-6 w-6" resizeMode="contain" />
      <Text className="flex-1 font-medium text-gray-700">{item.name}</Text>
    </TouchableOpacity>
  );

  return (
    <View className="w-full gap-y-3">
      <Controller
        control={control}
        name="eventName"
        render={({ field: { onChange, onBlur, value } }) => (
          <View>
            <View className="flex-row items-center rounded-lg border border-gray-200 bg-[#53E8F9] px-4 py-3">
              <Text className="mr-4 font-medium text-gray-700">Event Name</Text>
              <TextInput
                placeholder=""
                className="flex-1 text-right"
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
              className="flex-row items-center rounded-lg border border-gray-200 bg-white px-4 py-3"
            >
              <Text className="mr-4 font-medium text-gray-700">Event Type</Text>
              <View className="flex-1 flex-row items-center justify-end">
                {selectedSport && (
                  <>
                    <Text className="mr-2 text-gray-700">{selectedSport.name}</Text>
                    <Image 
                      source={SPORT_ICONS[selectedSport.id as keyof typeof SPORT_ICONS]}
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
          <View className="mx-8 max-h-96 w-80 rounded-lg bg-white">
            <View className="border-b border-gray-200 px-4 py-3">
              <Text className="text-lg font-semibold text-gray-800">Select Sport</Text>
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
      
      <TouchableOpacity
        onPress={handleSubmit(handleFormSubmit)}
        className="rounded-lg bg-blue-500 px-6 py-3"
      >
        <Text className="text-center font-semibold text-white">
          Create Event
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default CreateEventForm;