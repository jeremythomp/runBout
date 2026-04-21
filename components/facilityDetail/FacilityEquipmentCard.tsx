import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";

interface EquipmentItem {
  name: string;
  quantity?: number;
}

interface FacilityEquipmentCardProps {
  equipment?: EquipmentItem[];
}

const FacilityEquipmentCard: React.FC<FacilityEquipmentCardProps> = ({ equipment }) => {
  const [expanded, setExpanded] = useState(true);

  if (!equipment || equipment.length === 0) return null;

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
      <TouchableOpacity
        onPress={() => setExpanded((v) => !v)}
        activeOpacity={0.7}
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: expanded ? 12 : 0,
        }}
      >
        <Text style={{ fontSize: 16, fontWeight: "700", color: "#000000" }}>
          Equipment & Rentals
        </Text>
        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={18}
          color="#626670"
        />
      </TouchableOpacity>

      {expanded &&
        equipment.map((item, idx) => (
          <View
            key={idx}
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingVertical: 9,
              borderBottomWidth: idx === equipment.length - 1 ? 0 : 1,
              borderBottomColor: "#F0F0F0",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  backgroundColor: "rgba(0,176,255,0.08)",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons name="football-outline" size={15} color="#00B0FF" />
              </View>
              <Text style={{ fontSize: 13, fontWeight: "500", color: "#000000" }}>
                {item.name}
              </Text>
            </View>
            {typeof item.quantity === "number" && item.quantity > 0 && (
              <View
                style={{
                  backgroundColor: "#EBEFF2",
                  borderRadius: 999,
                  paddingHorizontal: 10,
                  paddingVertical: 3,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: "600", color: "#626670" }}>
                  {item.quantity} available
                </Text>
              </View>
            )}
          </View>
        ))}
    </View>
  );
};

export default FacilityEquipmentCard;
