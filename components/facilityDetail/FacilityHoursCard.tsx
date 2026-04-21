import {
  DaySchedule,
  formatTimeDisplay,
  ORDERED_WEEK,
  todayKey,
} from "@/utils/openingHours";
import React from "react";
import { Text, View } from "react-native";

interface FacilityHoursCardProps {
  openingHours?: Record<string, DaySchedule>;
}

const FacilityHoursCard: React.FC<FacilityHoursCardProps> = ({ openingHours }) => {
  if (!openingHours || Object.keys(openingHours).length === 0) return null;

  const today = todayKey();

  return (
    <View
      style={{
        backgroundColor: "#FFFFFF",
        borderRadius: 16,
        padding: 18,
        marginBottom: 18,
        shadowColor: "#000",
        shadowOpacity: 0.04,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
      }}
    >
      <Text
        style={{
          fontSize: 16,
          fontWeight: "700",
          color: "#000000",
          marginBottom: 12,
        }}
      >
        Opening Hours
      </Text>

      {ORDERED_WEEK.map((day) => {
        const schedule = openingHours[day];
        const isToday = day === today;

        const hoursText = schedule
          ? schedule.isOpen
            ? `${formatTimeDisplay(schedule.openTime)} – ${formatTimeDisplay(schedule.closeTime)}`
            : "Closed"
          : "—";

        const isClosed = !schedule || !schedule.isOpen;

        return (
          <View
            key={day}
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingVertical: 8,
              paddingHorizontal: isToday ? 10 : 0,
              marginHorizontal: isToday ? -10 : 0,
              borderRadius: isToday ? 10 : 0,
              backgroundColor: isToday ? "rgba(0,176,255,0.08)" : "transparent",
              borderBottomWidth: day === "Sunday" ? 0 : 1,
              borderBottomColor: "#F0F0F0",
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: isToday ? "700" : "500",
                color: isToday ? "#00B0FF" : "#000000",
                width: 90,
              }}
            >
              {day}
            </Text>
            <Text
              style={{
                fontSize: 13,
                fontWeight: isToday ? "600" : "400",
                color: isClosed
                  ? "#969696"
                  : isToday
                  ? "#00B0FF"
                  : "#333333",
              }}
            >
              {hoursText}
            </Text>
          </View>
        );
      })}
    </View>
  );
};

export default FacilityHoursCard;
