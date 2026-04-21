import React from "react";
import { Text, View } from "react-native";

interface EventAboutCardProps {
  description?: string;
  tags?: string[];
  title?: string;
}

const EventAboutCard: React.FC<EventAboutCardProps> = ({
  description,
  tags,
  title = "About this event",
}) => {
  if (!description && (!tags || tags.length === 0)) {
    return null;
  }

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
          marginBottom: 8,
        }}
      >
        {title}
      </Text>
      {description ? (
        <Text
          style={{
            fontSize: 13,
            color: "#333333",
            lineHeight: 20,
          }}
        >
          {description}
        </Text>
      ) : null}
      {tags && tags.length > 0 ? (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 8,
            marginTop: 14,
          }}
        >
          {tags.map((t) => (
            <View
              key={t}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: "#EBEFF2",
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "600",
                  color: "#626670",
                }}
              >
                #{t}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
};

export default EventAboutCard;
