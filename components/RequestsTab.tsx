import BookingRequestCard from "@/components/BookingRequestCard";
import ParticipationRequestCard from "@/components/ParticipationRequestCard";
import { BookingRequest, ParticipationRequest } from "@/schemas/request";
import {
  useApproveRequest,
  useBookingRequests,
  useIsLoadingRequests,
  useLoadAllRequestsForFacility,
  useParticipationRequests,
  useRejectRequest,
  useUpdateRequestStatus,
} from "@/stores/requestStore";
import { useCurrentUser } from "@/stores/userStore";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, Text, TouchableOpacity, View } from "react-native";

type FilterType = "all" | "booking" | "participation";

const RequestsTab: React.FC = () => {
  const currentUser = useCurrentUser();
  const [filter, setFilter] = useState<FilterType>("all");
  const [refreshing, setRefreshing] = useState(false);

  // Request data from store
  const bookingRequests = useBookingRequests();
  const participationRequests = useParticipationRequests();
  const isLoading = useIsLoadingRequests();
  const loadAllRequests = useLoadAllRequestsForFacility();
  const updateStatus = useUpdateRequestStatus();
  const approveRequest = useApproveRequest();
  const rejectRequest = useRejectRequest();

  // Load requests on mount
  useEffect(() => {
    if (currentUser?.id) {
      loadAllRequests(currentUser.id);
    }
  }, [currentUser?.id, loadAllRequests]);

  // Handle refresh
  const onRefresh = useCallback(async () => {
    if (!currentUser?.id) return;

    setRefreshing(true);
    try {
      await loadAllRequests(currentUser.id, true); // Force refresh
    } finally {
      setRefreshing(false);
    }
  }, [currentUser?.id, loadAllRequests]);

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


