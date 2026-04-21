import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Text, View } from "react-native";

type InvitesTab = "new" | "declined";

const COPY: Record<
  InvitesTab,
  { title: string; body: string }
> = {
  new: {
    title: "You're all caught up",
    body: "No new invites right now. When friends create events and add you, they'll land here.",
  },
  declined: {
    title: "Nothing declined",
    body: "Changed your mind? You can still revisit past invites here.",
  },
};

interface InvitesEmptyStateProps {
  tab: InvitesTab;
}

const InvitesEmptyState: React.FC<InvitesEmptyStateProps> = ({ tab }) => {
  const { title, body } = COPY[tab];
  return (
    <View
      style={{
        marginHorizontal: 20,
        marginTop: 32,
        padding: 28,
        borderRadius: 20,
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        shadowColor: "#000",
        shadowOpacity: 0.06,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
      }}
    >
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          backgroundColor: "rgba(0,176,255,0.12)",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 16,
        }}
      >
        <Ionicons name="file-tray-outline" size={28} color="#00B0FF" />
      </View>
      <Text
        style={{
          fontSize: 16,
          fontWeight: "700",
          color: "#111827",
          marginBottom: 6,
          textAlign: "center",
        }}
      >
        {title}
      </Text>
      <Text
        style={{
          fontSize: 13,
          color: "#626670",
          lineHeight: 20,
          textAlign: "center",
        }}
      >
        {body}
      </Text>
    </View>
  );
};

export default InvitesEmptyState;
