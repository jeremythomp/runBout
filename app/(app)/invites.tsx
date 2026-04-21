import AnimatedTabBar from "@/components/AnimatedTabBar";
import CompactInviteRow from "@/components/invites/CompactInviteRow";
import InviteHeader from "@/components/invites/InviteHeader";
import InvitesEmptyState from "@/components/invites/InvitesEmptyState";
import NewInviteCard from "@/components/invites/NewInviteCard";
import {
  acceptEventInvite,
  declineEventInvite,
} from "@/services/EventService";
import {
  getUnreadEventInvitations,
  inviteFeedItemKey,
  markInviteRead,
  markInviteUnread,
  type InviteFeedItem,
} from "@/services/InviteService";
import { useInviteStore } from "@/stores/inviteStore";
import { useFocusEffect } from "@react-navigation/native";
import React, {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function InvitesScreen(): ReactElement {
  const [activeTab, setActiveTab] = useState<"new" | "declined">("new");
  const [invites, setInvites] = useState<InviteFeedItem[]>([]);
  const [declinedList, setDeclinedList] = useState<InviteFeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [acceptedLocal, setAcceptedLocal] = useState<Record<string, true>>({});
  /** Session-declined invite keys (see {@link inviteFeedItemKey}). */
  const declinedIdsRef = useRef<Set<string>>(new Set());

  const fetchUnreadInviteCount = useInviteStore((s) => s.fetchUnreadInviteCount);
  const decrementInviteCount = useInviteStore((s) => s.decrementInviteCount);
  const incrementInviteCount = useInviteStore((s) => s.incrementInviteCount);
  const unreadInviteCount = useInviteStore((s) => s.unreadInviteCount);

  const loadInvites = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getUnreadEventInvitations();
      const filtered = data.filter(
        (i) => !declinedIdsRef.current.has(inviteFeedItemKey(i))
      );
      setInvites(filtered);
      setAcceptedLocal({});
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadInvites();
      void fetchUnreadInviteCount();
      return () => {
        void fetchUnreadInviteCount();
      };
    }, [loadInvites, fetchUnreadInviteCount])
  );

  const handleRespond = useCallback(
    async (item: InviteFeedItem, next: "accepted" | "declined" | null) => {
      if (next === "accepted") {
        try {
          await acceptEventInvite(item.relatedEventId);
          if (item.notificationId) {
            await markInviteRead(item.notificationId);
          }
          if (!item.read) {
            decrementInviteCount();
          }
          setAcceptedLocal((prev) => ({
            ...prev,
            [inviteFeedItemKey(item)]: true,
          }));
        } catch (e) {
          console.error("acceptEventInvite", e);
          const msg =
            e instanceof Error ? e.message : "Could not accept this invite.";
          Alert.alert("Could not accept", msg);
        }
        return;
      }
      if (next === "declined") {
        try {
          await declineEventInvite(item.relatedEventId);
          if (item.notificationId) {
            await markInviteRead(item.notificationId);
          }
          if (!item.read) {
            decrementInviteCount();
          }
        } catch (e) {
          console.error("declineEventInvite", e);
          const msg =
            e instanceof Error ? e.message : "Could not decline this invite.";
          Alert.alert("Could not decline", msg);
          return;
        }
        declinedIdsRef.current.add(inviteFeedItemKey(item));
        const key = inviteFeedItemKey(item);
        setDeclinedList((d) => {
          const rest = d.filter((x) => inviteFeedItemKey(x) !== key);
          return [item, ...rest];
        });
        setInvites((list) =>
          list.filter((i) => inviteFeedItemKey(i) !== key)
        );
        return;
      }
      if (acceptedLocal[inviteFeedItemKey(item)]) {
        try {
          if (item.notificationId) {
            await markInviteUnread(item.notificationId);
          }
          incrementInviteCount();
          setAcceptedLocal((prev) => {
            const copy = { ...prev };
            delete copy[inviteFeedItemKey(item)];
            return copy;
          });
        } catch (e) {
          console.error("markInviteUnread", e);
        }
      }
    },
    [
      acceptedLocal,
      decrementInviteCount,
      incrementInviteCount,
    ]
  );

  const tabBarTabs = useMemo(() => {
    const declinedLabel =
      declinedList.length > 0
        ? `Declined (${declinedList.length})`
        : "Declined";
    return [
      { key: "new", label: "New" },
      { key: "declined", label: declinedLabel },
    ];
  }, [declinedList.length]);

  return (
    <SafeAreaView className="flex-1 bg-[#EBEFF2]" edges={["top", "left", "right"]}>
      <InviteHeader newCount={unreadInviteCount} />
      <AnimatedTabBar
        tabs={tabBarTabs}
        activeTab={activeTab}
        onTabChange={(key) => setActiveTab(key as "new" | "declined")}
        containerClassName="px-5 mt-2"
        tabRowClassName="flex-row items-center gap-8 pb-3"
        tabClassName=""
        activeTextClassName="text-base font-bold text-black"
        inactiveTextClassName="text-base font-bold text-[#969696]"
        separatorClassName="h-px bg-black/10"
      />

      <View className="flex-1">
        {activeTab === "new" ? (
          loading ? (
            <View className="flex-1 items-center justify-center py-16">
              <ActivityIndicator size="large" color="#00B0FF" />
            </View>
          ) : invites.length === 0 ? (
            <InvitesEmptyState tab="new" />
          ) : (
            <FlatList
              data={invites}
              keyExtractor={(item) => inviteFeedItemKey(item)}
              contentContainerStyle={{
                paddingHorizontal: 20,
                paddingTop: 16,
                paddingBottom: 32,
              }}
              renderItem={({ item }) => (
                <NewInviteCard
                  item={item}
                  status={
                    acceptedLocal[inviteFeedItemKey(item)]
                      ? "accepted"
                      : null
                  }
                  onRespond={(next) => {
                    void handleRespond(item, next);
                  }}
                />
              )}
            />
          )
        ) : declinedList.length === 0 ? (
          <InvitesEmptyState tab="declined" />
        ) : (
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: 16,
              paddingBottom: 32,
            }}
            showsVerticalScrollIndicator={false}
          >
            {declinedList.map((item) => (
              <CompactInviteRow
                key={inviteFeedItemKey(item)}
                item={item}
              />
            ))}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}
