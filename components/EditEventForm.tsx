import DateTimeRangePicker from "@/components/DateTimeRangePicker";
import LocationPicker from "@/components/LocationPicker";
import NumberField from "@/components/NumberField";
import {
  EditEventFormData,
  editEventSchema,
} from "@/schemas/event";
import { EVENT_EDIT_WINDOW_MS } from "@/services/EventService";
import { SPORTS_ICONS } from "@/utils/icons";
import { Ionicons } from "@expo/vector-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
} from "react";
import { Controller, useForm } from "react-hook-form";
import {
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

export interface EditEventFormHandle {
  submit: () => void;
}

interface EditEventFormProps {
  defaultValues: EditEventFormData;
  /** Facility-hosted events: location is fixed on the server */
  lockLocation?: boolean;
  onSubmit: (data: EditEventFormData) => void | Promise<void>;
  onFormStateChange?: (state: {
    isDirty: boolean;
    isValid: boolean;
  }) => void;
}

const EditEventForm = forwardRef<EditEventFormHandle, EditEventFormProps>(
  function EditEventForm(
    {
      defaultValues,
      lockLocation = false,
      onSubmit,
      onFormStateChange,
    },
    ref
  ) {
    const [isVisibilityDropdownVisible, setIsVisibilityDropdownVisible] =
      React.useState(false);

    const {
      control,
      handleSubmit,
      formState: { errors, isDirty, isValid },
      setValue,
      watch,
    } = useForm<EditEventFormData>({
      resolver: zodResolver(editEventSchema),
      defaultValues,
      mode: "onChange",
    });

    useEffect(() => {
      onFormStateChange?.({ isDirty, isValid });
    }, [isDirty, isValid, onFormStateChange]);

    useImperativeHandle(ref, () => ({
      submit: () => {
        void handleSubmit(onSubmit)();
      },
    }));

    const selectedEventType = watch("type");
    const startDateTime = watch("startsAt");
    const endDateTime = watch("endsAt");
    const selectedVisibility = watch("visibility");
    const locationValue = watch("location");

    const selectedSport = SPORTS_LIST.find(
      (sport) => sport.id === selectedEventType
    );

    const startTooSoon =
      startDateTime != null &&
      startDateTime.getTime() - Date.now() <= EVENT_EDIT_WINDOW_MS;

    const handleVisibilitySelect = (visibility: "Public" | "Private") => {
      setValue("visibility", visibility, { shouldDirty: true });
      setIsVisibilityDropdownVisible(false);
    };

    return (
      <View className="w-full gap-y-3 pb-6">
        <Controller
          control={control}
          name="name"
          render={({ field: { onChange, onBlur, value } }) => (
            <View>
              <View className="flex-row items-center rounded-xl border border-gray-200 bg-[#53E8F9] px-4">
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

        {/* Locked sport */}
        <View>
          <View
            className="flex-row items-center rounded-xl border border-gray-200 bg-white px-4 py-3 opacity-90"
            pointerEvents="none"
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
                  <Ionicons
                    name="lock-closed-outline"
                    size={16}
                    color="#969696"
                    style={{ marginLeft: 8 }}
                  />
                </>
              )}
            </View>
          </View>
          <Text className="mt-1 text-xs text-[#969696]">
            Sport can&apos;t be changed after creation.
          </Text>
        </View>

        <DateTimeRangePicker
          startValue={startDateTime}
          endValue={endDateTime}
          onStartChange={(date: Date) =>
            setValue("startsAt", date, { shouldDirty: true, shouldValidate: true })
          }
          onEndChange={(date: Date) =>
            setValue("endsAt", date, { shouldDirty: true, shouldValidate: true })
          }
          startError={errors.startsAt?.message}
          endError={errors.endsAt?.message}
        />
        {startTooSoon && (
          <View className="flex-row items-center gap-2 rounded-lg bg-red-50 px-3 py-2">
            <Ionicons name="alert-circle" size={18} color="#B91C1C" />
            <Text className="flex-1 text-sm text-red-700">
              Start time must be at least 24 hours from now.
            </Text>
          </View>
        )}

        <Controller
          control={control}
          name="description"
          render={({ field: { onChange, onBlur, value } }) => (
            <View>
              <View className="h-60 rounded-xl border border-gray-200 bg-white px-4 py-3">
                <Text className="mb-2 font-medium text-[#969696]">
                  Description
                </Text>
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

        <View className="rounded-xl border border-gray-200 bg-white">
          <Controller
            control={control}
            name="maxParticipants"
            render={({ field: { onChange, onBlur, value } }) => (
              <NumberField
                label="Max # of Participants"
                value={value}
                onChange={onChange}
                onBlur={onBlur}
                min={2}
                testID="max-participants-input"
              />
            )}
          />

          <View className="mx-4 h-px bg-gray-200" />

          <TouchableOpacity
            onPress={() => setIsVisibilityDropdownVisible(true)}
            className="flex-row items-center justify-between px-4 py-3"
          >
            <Text className="font-medium text-[#969696]">Event Visibility</Text>
            <Text className="capitalize text-gray-700">{selectedVisibility}</Text>
          </TouchableOpacity>
        </View>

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

        {lockLocation ? (
          <View className="rounded-xl border border-gray-200 bg-white px-4 py-3">
            <View className="mb-1 flex-row items-center justify-between">
              <Text className="font-medium text-[#969696]">Location</Text>
              <Ionicons name="lock-closed-outline" size={16} color="#969696" />
            </View>
            <Text className="text-base text-gray-800">{locationValue?.name}</Text>
            {locationValue?.address ? (
              <Text className="mt-1 text-sm text-gray-500">
                {locationValue.address}
              </Text>
            ) : null}
            <Text className="mt-2 text-xs text-[#969696]">
              Location is tied to this facility and can&apos;t be changed here.
            </Text>
          </View>
        ) : (
          <Controller
            control={control}
            name="location"
            render={({ field: { onChange, value } }) => {
              const locationForPicker = value
                ? {
                    latitude: value.coordinates[0],
                    longitude: value.coordinates[1],
                    address: value.address,
                  }
                : undefined;

              const handleLocationSelect = (locationData: {
                latitude: number;
                longitude: number;
                address?: string;
                facilityName?: string;
                facilityId?: string;
              }) => {
                onChange({
                  coordinates: [locationData.latitude, locationData.longitude],
                  name:
                    locationData.facilityName ||
                    locationData.address ||
                    "",
                  address: locationData.address,
                });
                setValue("facilityId", locationData.facilityId, {
                  shouldDirty: true,
                });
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
        )}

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
      </View>
    );
  }
);

EditEventForm.displayName = "EditEventForm";

export default EditEventForm;
