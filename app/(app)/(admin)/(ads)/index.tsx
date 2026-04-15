import AnimatedTabBar from "@/components/AnimatedTabBar";
import Button from "@/components/Button";
import Header from "@/components/Header";
import { Ad, AdInput } from "@/services/AdminService";
import ImageUploadService from "@/services/ImageUploadService";
import { useAdminStore } from "@/stores/adminStore";
import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type StatusFilter = "active" | "scheduled" | "inactive";

const STATUS_TABS: { key: StatusFilter; label: string }[] = [
  { key: "active", label: "Active" },
  { key: "scheduled", label: "Scheduled" },
  { key: "inactive", label: "Inactive" },
];

const statusBadgeStyle: Record<StatusFilter, { bg: string; text: string }> = {
  active: { bg: "bg-[#3ADE53]/20", text: "text-[#3ADE53]" },
  scheduled: { bg: "bg-[#00B0FF]/20", text: "text-[#00B0FF]" },
  inactive: { bg: "bg-gray-200", text: "text-gray-600" },
};

// ---------------------------------------------------------------------------
// Ad Card
// ---------------------------------------------------------------------------

interface AdCardProps {
  ad: Ad;
  onEdit: (ad: Ad) => void;
  onDelete: (ad: Ad) => void;
}

const AdCard: React.FC<AdCardProps> = ({ ad, onEdit, onDelete }) => {
  const badge = statusBadgeStyle[ad.status];
  const dateRange = `${ad.startDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })} - ${ad.endDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;

  return (
    <View className="rounded-xl bg-white border border-gray-100 p-4 mb-3 flex-row">
      {ad.imageUrl ? (
        <Image
          source={{ uri: ad.imageUrl }}
          className="w-[60px] h-[60px] rounded-lg mr-4"
          resizeMode="cover"
        />
      ) : (
        <View className="w-[60px] h-[60px] rounded-lg mr-4 bg-gray-200 items-center justify-center">
          <Ionicons name="image-outline" size={24} color="#969696" />
        </View>
      )}
      <View className="flex-1">
        <Text className="text-base font-semibold text-gray-900" numberOfLines={1}>
          {ad.title}
        </Text>
        <View className="flex-row items-center gap-x-2 mt-1">
          <View className={`px-2 py-0.5 rounded-full ${badge.bg}`}>
            <Text className={`text-xs font-bold ${badge.text}`}>
              {ad.status.charAt(0).toUpperCase() + ad.status.slice(1)}
            </Text>
          </View>
          <Text className="text-xs text-gray-500">{dateRange}</Text>
        </View>
        <View className="flex-row gap-x-3 mt-3">
          <TouchableOpacity
            onPress={() => onEdit(ad)}
            className="flex-row items-center gap-x-1"
          >
            <Ionicons name="create-outline" size={16} color="#00B0FF" />
            <Text className="text-sm font-medium text-[#00B0FF]">Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => onDelete(ad)}
            className="flex-row items-center gap-x-1"
          >
            <Ionicons name="trash-outline" size={16} color="#EF4444" />
            <Text className="text-sm font-medium text-red-500">Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

// ---------------------------------------------------------------------------
// Create/Edit Modal
// ---------------------------------------------------------------------------

interface AdModalProps {
  visible: boolean;
  onClose: () => void;
  existingAd?: Ad | null;
}

const AdModal: React.FC<AdModalProps> = ({ visible, onClose, existingAd }) => {
  const { addAd, editAd } = useAdminStore();
  const [title, setTitle] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [link, setLink] = useState("");
  const [status, setStatus] = useState<Ad["status"]>("active");
  const [saving, setSaving] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);

  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(600)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(sheetTranslateY, {
          toValue: 0,
          useNativeDriver: true,
          bounciness: 0,
          speed: 20,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(sheetTranslateY, {
          toValue: 600,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, backdropOpacity, sheetTranslateY]);

  useEffect(() => {
    if (existingAd) {
      setTitle(existingAd.title);
      setImageUrl(existingAd.imageUrl);
      setLink(existingAd.link ?? "");
      setStatus(existingAd.status);
    } else {
      setTitle("");
      setImageUrl("");
      setLink("");
      setStatus("active");
    }
  }, [existingAd, visible]);

  const handlePickImage = async () => {
    try {
      setImageUploading(true);
      const result = await ImageUploadService.pickImage({ aspect: [16, 9] });
      if (result && !result.canceled && result.assets?.[0]) {
        const uri = result.assets[0].uri;
        const url = await ImageUploadService.uploadImage(uri, "ad-images");
        setImageUrl(url);
      }
    } catch (e: any) {
      Alert.alert("Upload failed", e.message ?? "Could not upload image.");
    } finally {
      setImageUploading(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert("Validation", "Title is required.");
      return;
    }
    setSaving(true);
    try {
      const input: AdInput = {
        title: title.trim(),
        imageUrl: imageUrl.trim(),
        link: link.trim() || undefined,
        status,
        startDate: existingAd?.startDate ?? new Date(),
        endDate: existingAd?.endDate ?? new Date(Date.now() + 30 * 86400000),
      };
      if (existingAd) {
        await editAd(existingAd.id, input);
      } else {
        await addAd(input);
      }
      onClose();
    } catch (e: any) {
      Alert.alert("Error", e.message ?? "Failed to save ad.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="none" transparent>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1 justify-end"
      >
        <Animated.View
          style={{ opacity: backdropOpacity }}
          className="absolute inset-0 bg-black/40"
        >
          <TouchableOpacity className="flex-1" activeOpacity={1} onPress={onClose} />
        </Animated.View>
        <Animated.View
          style={{ transform: [{ translateY: sheetTranslateY }] }}
          className="bg-white rounded-t-2xl px-6 pt-6 pb-10"
        >
          <Text className="text-xl font-bold text-gray-900 mb-4">
            {existingAd ? "Edit Ad" : "Create Ad"}
          </Text>

          <Text className="text-sm font-medium text-gray-600 mb-1">Title</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Ad title"
            className="rounded-xl bg-gray-100 px-4 py-3 text-base text-gray-900 mb-3"
          />

          <Text className="text-sm font-medium text-gray-600 mb-1">Image</Text>
          <TouchableOpacity
            onPress={handlePickImage}
            disabled={imageUploading}
            className="rounded-xl overflow-hidden mb-3"
            style={{ height: 140 }}
          >
            {imageUrl ? (
              <View className="flex-1">
                <Image
                  source={{ uri: imageUrl }}
                  className="flex-1 w-full"
                  resizeMode="cover"
                />
                <View className="absolute inset-0 bg-black/30 items-center justify-center">
                  {imageUploading ? (
                    <ActivityIndicator color="white" />
                  ) : (
                    <View className="flex-row items-center gap-x-1.5 bg-black/50 px-3 py-1.5 rounded-full">
                      <Ionicons name="camera-outline" size={16} color="white" />
                      <Text className="text-white text-sm font-medium">Change</Text>
                    </View>
                  )}
                </View>
              </View>
            ) : (
              <View className="flex-1 bg-gray-100 items-center justify-center gap-y-2">
                {imageUploading ? (
                  <ActivityIndicator color="#00B0FF" />
                ) : (
                  <>
                    <Ionicons name="cloud-upload-outline" size={32} color="#969696" />
                    <Text className="text-sm text-gray-400">Tap to upload image</Text>
                  </>
                )}
              </View>
            )}
          </TouchableOpacity>

          <Text className="text-sm font-medium text-gray-600 mb-1">Link (optional)</Text>
          <TextInput
            value={link}
            onChangeText={setLink}
            placeholder="https://..."
            className="rounded-xl bg-gray-100 px-4 py-3 text-base text-gray-900 mb-3"
            autoCapitalize="none"
            keyboardType="url"
          />

          <Text className="text-sm font-medium text-gray-600 mb-2">Status</Text>
          <View className="flex-row gap-x-2 mb-6">
            {(["active", "scheduled", "inactive"] as const).map((s) => (
              <TouchableOpacity
                key={s}
                onPress={() => setStatus(s)}
                className={`px-4 py-2 rounded-lg ${status === s ? "bg-[#00B0FF]" : "bg-gray-100"}`}
              >
                <Text
                  className={`text-sm font-medium ${status === s ? "text-white" : "text-gray-700"}`}
                >
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Button
            title={saving ? "Saving..." : "Save"}
            onPress={handleSave}
            color="primary"
            variant="solid"
            size="lg"
            fullWidth
            disabled={saving}
            loading={saving}
          />
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

// ---------------------------------------------------------------------------
// Main Screen
// ---------------------------------------------------------------------------

export default function AdsManagement() {
  const { ads, isLoadingAds, loadAds, removeAd } = useAdminStore();
  const [activeTab, setActiveTab] = useState<StatusFilter>("active");
  const [modalVisible, setModalVisible] = useState(false);
  const [editingAd, setEditingAd] = useState<Ad | null>(null);

  useEffect(() => {
    loadAds();
  }, [loadAds]);

  const filteredAds = useMemo(
    () => ads.filter((a) => a.status === activeTab),
    [ads, activeTab]
  );

  const handleDelete = useCallback(
    (ad: Ad) => {
      Alert.alert("Delete Ad", `Delete "${ad.title}"?`, [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => removeAd(ad.id),
        },
      ]);
    },
    [removeAd]
  );

  const handleEdit = useCallback((ad: Ad) => {
    setEditingAd(ad);
    setModalVisible(true);
  }, []);

  const handleCreate = useCallback(() => {
    setEditingAd(null);
    setModalVisible(true);
  }, []);

  return (
    <SafeAreaView className="flex-1 bg-[#EBEFF2]" edges={["top"]}>
      {/* Header */}
      <View className="px-6 py-4">
        <View className="flex-row items-center justify-between">
          <View className="flex-1" />
          <Header />
        </View>
      </View>

      {/* Title */}
      <View className="px-6 pt-6 pb-2">
        <Text className="text-3xl font-bold text-gray-900">Ads Management</Text>
      </View>

      {/* Create */}
      <View className="px-6 pb-2 items-end">
        <TouchableOpacity
          onPress={handleCreate}
          className="flex-row items-center bg-[#00B0FF] rounded-lg px-4 py-2.5 active:scale-95"
        >
          <Ionicons name="add" size={18} color="white" />
          <Text className="text-white font-semibold ml-1">Create Ad</Text>
        </TouchableOpacity>
      </View>

      {/* Status Tabs */}
      <AnimatedTabBar
        tabs={STATUS_TABS}
        activeTab={activeTab}
        onTabChange={(key) => setActiveTab(key as StatusFilter)}
      />

      {/* List */}
      <FlatList
        data={filteredAds}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 8, paddingBottom: 24 }}
        refreshControl={
          <RefreshControl refreshing={isLoadingAds} onRefresh={loadAds} tintColor="#00B0FF" />
        }
        renderItem={({ item }) => (
          <AdCard ad={item} onEdit={handleEdit} onDelete={handleDelete} />
        )}
        ListEmptyComponent={
          <View className="items-center py-12">
            {isLoadingAds ? (
              <ActivityIndicator color="#00B0FF" />
            ) : (
              <>
                <Ionicons name="megaphone-outline" size={48} color="#969696" />
                <Text className="text-gray-400 mt-3">No {activeTab} ads</Text>
              </>
            )}
          </View>
        }
      />

      {/* Modal */}
      <AdModal
        visible={modalVisible}
        onClose={() => {
          setModalVisible(false);
          setEditingAd(null);
        }}
        existingAd={editingAd}
      />
    </SafeAreaView>
  );
}
