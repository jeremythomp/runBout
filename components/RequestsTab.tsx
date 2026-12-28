import BookingRequestCard from "@/components/BookingRequestCard";
import ParticipationRequestCard from "@/components/ParticipationRequestCard";
import { BookingRequest, ParticipationRequest } from "@/schemas/request";
import {
  useApproveRequest,
  useBookingRequests,
  useClearRequestsFocus,
  useFocusedRequestId,
  useIsLoadingRequests,
  useLoadAllRequestsForFacility,
  useParticipationRequests,
  useRejectRequest,
  useRequestsFocusToken,
  useUpdateRequestStatus,
} from "@/stores/requestStore";
import { useFacilityStatus } from "@/stores/userStore";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, Text, TouchableOpacity, View } from "react-native";

type FilterType = "all" | "booking" | "participation";

interface RequestsTabProps {
  facilityId: string;
  /** When true, skip client-side facilityStatus gate (delegated admin view). */
  isDelegated?: boolean;
}

const RequestsTab: React.FC<RequestsTabProps> = ({
  facilityId,
  isDelegated = false,
}) => {
  const facilityStatus = useFacilityStatus();
  const [filter, setFilter] = useState<FilterType>("all");
  const [refreshing, setRefreshing] = useState(false);
  const [highlightedRequestId, setHighlightedRequestId] = useState<string | null>(null);

  // Request data from store
  const bookingRequests = useBookingRequests();
  const participationRequests = useParticipationRequests();
  const isLoading = useIsLoadingRequests();
  const loadAllRequests = useLoadAllRequestsForFacility();
  const updateStatus = useUpdateRequestStatus();
  const approveRequest = useApproveRequest();
  const rejectRequest = useRejectRequest();
  const focusedRequestId = useFocusedRequestId();
  const requestsFocusToken = useRequestsFocusToken();
  const clearRequestsFocus = useClearRequestsFocus();

  // Load requests on mount
  useEffect(() => {
    if (facilityId) {
      loadAllRequests(facilityId);
    }
  }, [facilityId, loadAllRequests]);

  // Consume a notification-driven focus request: default to the Booking
  // filter and, when a specific request id was provided, highlight it.
  useEffect(() => {
    if (requestsFocusToken === 0) return;
    setFilter("booking");
    if (focusedRequestId) {
      setHighlightedRequestId(focusedRequestId);
    }
    clearRequestsFocus();
  }, [requestsFocusToken, focusedRequestId, clearRequestsFocus]);

  // Fade the highlight after a few seconds so it doesn't linger indefinitely
  useEffect(() => {
    if (!highlightedRequestId) return;
    const timeout = setTimeout(() => setHighlightedRequestId(null), 4000);
    return () => clearTimeout(timeout);
  }, [highlightedRequestId]);

  // Handle refresh
  const onRefresh = useCallback(async () => {
    if (!facilityId) return;

    setRefreshing(true);
    try {
      await loadAllRequests(facilityId, true); // Force refresh
    } finally {
      setRefreshing(false);
    }
  }, [facilityId, loadAllRequests]);

  // Handle status update for participation requests (generic path)
  const handleParticipationStatusUpdate = useCallback(
    async (requestId: string, status: "approved" | "rejected") => {
      try {
        await updateStatus(requestId, status);
      } catch (error) {
        console.error("Error updating participation request status:", error);
        throw error;
      }
    },
    [updateStatus]
  );

  // Handle booking request approve/reject (triggers event creation on approval)
  const handleBookingStatusUpdate = useCallback(
    async (requestId: string, status: "approved" | "rejected") => {
      try {
        if (status === "approved") {
          await approveRequest(requestId);
        } else {
          await rejectRequest(requestId);
        }
      } catch (error) {
        console.error("Error updating booking request status:", error);
        throw error;
      }
    },
    [approveRequest, rejectRequest]
  );

  // Filter requests based on selected filter
  const filteredBookingRequests =
    filter === "all" || filter === "booking" ? bookingRequests : [];
  const filteredParticipationRequests =
    filter === "all" || filter === "participation" ? participationRequests : [];

  // Combine and sort all filtered requests
  const allFilteredRequests = [
    ...filteredBookingRequests.map((req) => ({ ...req, sortDate: req.createdAt })),
    ...filteredParticipationRequests.map((req) => ({ ...req, sortDate: req.createdAt })),
  ].sort((a, b) => b.sortDate.getTime() - a.sortDate.getTime());

  // Pin the notification-highlighted request to the top so it's visible
  // right where the parent screen scrolls to.
  if (highlightedRequestId) {
    const pinnedIndex = allFilteredRequests.findIndex((r) => r.id === highlightedRequestId);
    if (pinnedIndex > 0) {
      const [pinned] = allFilteredRequests.splice(pinnedIndex, 1);
      allFilteredRequests.unshift(pinned);
    }
  }

  // Filter Button Component
  const FilterButton = ({
    type,
    label,
    count,
  }: {
    type: FilterType;
    label: string;
    count: number;
  }) => {
    const isActive = filter === type;

    return (
      <TouchableOpacity
        onPress={() => setFilter(type)}
        className={`rounded-full px-4 py-2 ${
          isActive ? "bg-[#00B0FF]" : "bg-white border border-[#EBEFF2]"
        }`}
      >
        <Text
          className={`text-sm font-semibold ${isActive ? "text-white" : "text-[#626670]"}`}
        >
          {label} ({count})
        </Text>
      </TouchableOpacity>
    );
  };

  if (!isDelegated && facilityStatus && facilityStatus !== "approved") {
    const isPending = facilityStatus === "pending";
    return (
      <View className="flex-1 items-center justify-center px-8 py-16">
        <View
          style={{
            backgroundColor: isPending ? "#FFF8E1" : "#FFF0F0",
            borderRadius: 16,
            padding: 24,
            alignItems: "center",
            gap: 12,
          }}
        >
          <Text
            style={{
              fontSize: 16,
              fontWeight: "700",
              color: isPending ? "#F59E0B" : "#EF4444",
              textAlign: "center",
            }}
          >
            {isPending ? "Pending Approval" : "Account Not Approved"}
          </Text>
          <Text
            style={{
              fontSize: 13,
              color: "#626670",
              textAlign: "center",
              lineHeight: 20,
            }}
          >
            {isPending
              ? "Your facility account is pending review. Requests will be visible once your account has been approved by the platform."
              : "Your facility account application was not approved. Please contact support for assistance."}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1">
      {/* Filter Buttons */}
      <View className="mb-4 flex-row gap-2">
        <FilterButton
          type="all"
          label="All"
          count={bookingRequests.length + participationRequests.length}
        />
        <FilterButton type="booking" label="Booking" count={bookingRequests.length} />
        <FilterButton
          type="participation"
          label="Participation"
          count={participationRequests.length}
        />
      </View>

      {/* Requests List */}
      {isLoading ? (
        <View className="flex-1 items-center justify-center py-12">
          <ActivityIndicator size="large" color="#00B0FF" />
          <Text className="mt-4 text-sm text-[#969696]">Loading requests...</Text>
        </View>
      ) : allFilteredRequests.length > 0 ? (
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#00B0FF"
            />
          }
        >
          {allFilteredRequests.map((request) => {
            if (request.type === "booking") {
              return (
                <BookingRequestCard
                  key={request.id}
                  request={request as BookingRequest & { id: string }}
                  onStatusUpdate={handleBookingStatusUpdate}
                  highlighted={request.id === highlightedRequestId}
                />
              );
            } else {
              return (
                <ParticipationRequestCard
                  key={request.id}
                  request={request as ParticipationRequest & { id: string }}
                  onStatusUpdate={handleParticipationStatusUpdate}
                />
              );
            }
          })}
        </ScrollView>
      ) : (
        <View className="flex-1 items-center justify-center py-12">
          <Text className="text-center text-[#969696]">
            {filter === "all"
              ? "No requests yet."
              : filter === "booking"
              ? "No booking requests yet."
              : "No participation requests yet."}
          </Text>
          <Text className="mt-2 text-center text-sm text-[#969696]">
            Pull down to refresh
          </Text>
        </View>
      )}
    </View>
  );
};

export default RequestsTab;


