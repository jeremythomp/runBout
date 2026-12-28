import { BookingRequest } from "@/schemas/request";
import React, { useState } from "react";
import { ActivityIndicator, Alert, Text, TouchableOpacity, View } from "react-native";

interface BookingRequestCardProps {
  request: BookingRequest & { id: string };
  onStatusUpdate: (requestId: string, status: "approved" | "rejected") => Promise<void>;
  /** Highlights the card, e.g. when opened directly from a notification */
  highlighted?: boolean;
}

const BookingRequestCard: React.FC<BookingRequestCardProps> = ({
  request,
  onStatusUpdate,
  highlighted = false,
}) => {
  const [isUpdating, setIsUpdating] = useState(false);

  const handleApprove = async () => {
    Alert.alert(
      "Approve Request",
      "Are you sure you want to approve this booking request?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Approve",
          onPress: async () => {
            setIsUpdating(true);
            try {
              await onStatusUpdate(request.id, "approved");
            } catch {
              Alert.alert("Error", "Failed to approve request. Please try again.");
            } finally {
              setIsUpdating(false);
            }
          },
        },
      ]
    );
  };

  const handleReject = async () => {
    Alert.alert(
      "Reject Request",
      "Are you sure you want to reject this booking request?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reject",
          style: "destructive",
          onPress: async () => {
            setIsUpdating(true);
            try {
              await onStatusUpdate(request.id, "rejected");
            } catch {
              Alert.alert("Error", "Failed to reject request. Please try again.");
            } finally {
              setIsUpdating(false);
            }
          },
        },
      ]
    );
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  };

  const formatTime = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(date);
  };

  const getStatusColor = () => {
    switch (request.status) {
      case "approved":
        return "#3ADE53";
      case "rejected":
        return "#FF3B30";
      case "pending":
      default:
        return "#FFA500";
    }
  };

  const getStatusText = () => {
    switch (request.status) {
      case "approved":
        return "Approved";
      case "rejected":
        return "Rejected";
      case "pending":
      default:
        return "Pending";
    }
  };

  return (
    <View
      className={`mb-4 rounded-xl bg-white p-4 shadow-sm ${
        highlighted ? "border-2 border-[#00B0FF]" : ""
      }`}
    >
      {/* Header */}
      <View className="mb-3 flex-row items-start justify-between">
        <View className="flex-1">
          <Text className="text-lg font-bold text-black">{request.eventDetails.name}</Text>
          <Text className="mt-1 text-sm text-[#969696]">{request.eventDetails.type}</Text>
        </View>
        <View
          className="rounded-full px-3 py-1"
          style={{ backgroundColor: `${getStatusColor()}20` }}
        >
          <Text className="text-xs font-semibold" style={{ color: getStatusColor() }}>
            {getStatusText()}
          </Text>
        </View>
      </View>

      {/* Event Details */}
      <View className="mb-3 rounded-lg bg-[#EBEFF2] p-3">
        <View className="mb-2 flex-row items-center">
          <Text className="text-sm font-semibold text-black">Date: </Text>
          <Text className="text-sm text-[#626670]">{formatDate(request.requestedDate)}</Text>
        </View>
        <View className="mb-2 flex-row items-center">
          <Text className="text-sm font-semibold text-black">Time: </Text>
          <Text className="text-sm text-[#626670]">
            {formatTime(request.requestedStartTime)} - {formatTime(request.requestedEndTime)}
          </Text>
        </View>
        <View className="flex-row items-center">
          <Text className="text-sm font-semibold text-black">Max Participants: </Text>
          <Text className="text-sm text-[#626670]">
            {request.eventDetails.maxParticipants}
          </Text>
        </View>
        {request.fieldType ? (
          <View className="mt-2 flex-row items-center">
            <Text className="text-sm font-semibold text-black">Field: </Text>
            <Text className="text-sm text-[#626670]">{request.fieldType}</Text>
          </View>
        ) : null}
      </View>

      {/* Confirmation number */}
      {request.confirmationNumber ? (
        <View className="mb-3 rounded-lg bg-[#F0F7FF] px-3 py-2 flex-row items-center justify-between">
          <Text className="text-xs font-semibold text-[#00B0FF] uppercase tracking-widest">Ref</Text>
          <Text selectable className="text-sm font-bold text-[#00B0FF] tracking-widest font-mono">
            {request.confirmationNumber}
          </Text>
        </View>
      ) : null}

      {/* Message */}
      {request.message && (
        <View className="mb-3">
          <Text className="mb-1 text-sm font-semibold text-black">Message:</Text>
          <Text className="text-sm text-[#626670]">{request.message}</Text>
        </View>
      )}

      {/* Description */}
      {request.eventDetails.description && (
        <View className="mb-3">
          <Text className="mb-1 text-sm font-semibold text-black">Description:</Text>
          <Text className="text-sm text-[#626670]">{request.eventDetails.description}</Text>
        </View>
      )}

      {/* Action Buttons - Only show for pending requests */}
      {request.status === "pending" && (
        <View className="flex-row gap-3">
          <TouchableOpacity
            onPress={handleReject}
            disabled={isUpdating}
            className="flex-1 rounded-lg border border-[#FF3B30] py-2"
          >
            {isUpdating ? (
              <ActivityIndicator size="small" color="#FF3B30" />
            ) : (
              <Text className="text-center text-sm font-semibold text-[#FF3B30]">Reject</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleApprove}
            disabled={isUpdating}
            className="flex-1 rounded-lg bg-[#3ADE53] py-2"
          >
            {isUpdating ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text className="text-center text-sm font-semibold text-white">Approve</Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Request Date */}
      <Text className="mt-3 text-xs text-[#969696]">
        Requested on {formatDate(request.createdAt)}
      </Text>
    </View>
  );
};

export default BookingRequestCard;


