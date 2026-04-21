import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Text, View } from "react-native";

interface MetaItem {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  value: string;
  accent?: string;
  iconColor?: string;
}

interface EventMetaGridProps {
  items: MetaItem[];
}

const Meta: React.FC<MetaItem> = ({
  icon,
  label,
  value,
  accent = "rgba(0,176,255,0.08)",
  iconColor = "#00B0FF",
}) => (
  <View
    style={{
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 14,
      paddingVertical: 14,
      flex: 1,
    }}
  >
    <View
      style={{
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: accent,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Ionicons name={icon} size={18} color={iconColor} />
    </View>
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text
        style={{
          fontSize: 11,
          fontWeight: "500",
          color: "#626670",
          letterSpacing: 0.4,
          textTransform: "uppercase",
          marginBottom: 3,
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          fontSize: 14,
          fontWeight: "600",
          color: "#000000",
          lineHeight: 18,
        }}
        numberOfLines={2}
      >
        {value}
      </Text>
    </View>
  </View>
);

const EventMetaGrid: React.FC<EventMetaGridProps> = ({ items }) => {
  const rows: MetaItem[][] = [];
  for (let i = 0; i < items.length; i += 2) {
    rows.push(items.slice(i, i + 2));
  }

  return (
    <View
      style={{
        backgroundColor: "#FFFFFF",
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 4,
        marginBottom: 18,
        shadowColor: "#000",
        shadowOpacity: 0.04,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
      }}
    >
      {rows.map((row, index) => (
        <View key={index} style={{ flexDirection: "row", gap: 12 }}>
          {row.map((item) => (
            <Meta key={item.label} {...item} />
          ))}
          {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
        </View>
      ))}
    </View>
  );
};

export default EventMetaGrid;
