import EventCardMain from "@/components/EventCardMain";
import { Event } from "@/services/EventService";
import { router } from "expo-router";
import React, { useCallback } from "react";
import { FlatList, Text, View } from "react-native";

interface UpcomingEventsSectionProps {
  events: Event[];
}

const UpcomingEventsSection: React.FC<UpcomingEventsSectionProps> = ({ events }) => {
  const handleEventPress = useCallback((event: Event) => {
    router.push({ pathname: "/(app)/event/[id]", params: { id: event.id } });
  }, []);

  return (
    <View
      style={{
        backgroundColor: "#FFFFFF",
        borderRadius: 16,
        paddingTop: 18,
        paddingBottom: 6,
        marginBottom: 18,
        shadowColor: "#000",
        shadowOpacity: 0.04,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
        overflow: "hidden",
      }}
    >
      <Text
        style={{
          fontSize: 16,
          fontWeight: "700",
          color: "#000000",
          marginBottom: 14,
          paddingHorizontal: 18,
        }}
      >
        Upcoming Events
      </Text>

      {events.length === 0 ? (
        <View style={{ paddingHorizontal: 18, paddingBottom: 18 }}>
          <Text style={{ fontSize: 13, color: "#969696", lineHeight: 18 }}>
            No upcoming events at this facility yet.
          </Text>
        </View>
      ) : (
        <FlatList
          data={events}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 16, gap: 10 }}
          renderItem={({ item, index }) => (
            <View style={{ width: 140 }}>
              <EventCardMain
                event={item}
                size="small"
                index={index}
                onPress={handleEventPress}
              />
            </View>
          )}
        />
      )}
    </View>
  );
};

export default UpcomingEventsSection;
