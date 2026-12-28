import React from "react";
import {
  Dimensions,
  Modal,
  ScrollView,
  Text,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Button from "@/components/Button";

interface TermsAndConditionsModalProps {
  visible: boolean;
  onClose: () => void;
}

const TermsAndConditionsModal: React.FC<TermsAndConditionsModalProps> = ({
  visible,
  onClose,
}) => {
  const { height: screenHeight } = Dimensions.get("window");
  const maxModalHeight = screenHeight * 0.85;
  // Approximate heights: header ~70px, footer ~80px, padding ~16px
  const scrollViewHeight = maxModalHeight - 166;
  const scale = useSharedValue(0.8);
  const opacity = useSharedValue(0);

  React.useEffect(() => {
    if (visible) {
      scale.value = withTiming(1, { duration: 150 });
      opacity.value = withTiming(1, { duration: 150 });
    } else {
      scale.value = withTiming(0.8, { duration: 150 });
      opacity.value = withTiming(0, { duration: 150 });
    }
  }, [visible, opacity, scale]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
      opacity: opacity.value,
    };
  });

  const backdropStyle = useAnimatedStyle(() => {
    return {
      opacity: opacity.value,
    };
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1">
        {/* Backdrop */}
        <Animated.View
          style={[backdropStyle]}
          className="absolute inset-0 bg-black/50"
        >
          <TouchableWithoutFeedback onPress={onClose}>
            <View className="flex-1" />
          </TouchableWithoutFeedback>
        </Animated.View>

        {/* Modal Content */}
        <View className="flex-1 items-center justify-center px-4 py-8">
          <Animated.View
            style={[
              animatedStyle,
              {
                maxHeight: maxModalHeight,
                maxWidth: 600,
                width: "100%",
              },
            ]}
            className="rounded-2xl bg-white shadow-2xl"
          >
            <View style={{ flexDirection: "column" }}>
              {/* Header */}
              <View className="border-b border-gray-200 px-6 py-4">
                <Text className="text-2xl font-bold text-gray-900">
                  Terms and Conditions
                </Text>
              </View>

              {/* Scrollable Content */}
              <ScrollView
                style={{ height: scrollViewHeight }}
                showsVerticalScrollIndicator={true}
                contentContainerStyle={{ padding: 24 }}
              >
              <Text className="mb-6 text-sm text-gray-600">
                Last updated: {new Date().toLocaleDateString()}
              </Text>

              {/* Section 1 */}
              <View className="mb-6">
                <Text className="mb-3 text-lg font-bold text-gray-900">
                  1. ACCEPTANCE OF TERMS
                </Text>
                <Text className="mb-2 text-base leading-6 text-gray-700">
                  By downloading, accessing, or using the Run Bout App (the &quot;App&quot;) on any
                  device, you agree to be bound by these Terms and Conditions (&quot;Terms&quot;), as
                  well as our Privacy Policy. If you do not agree with these Terms, please discontinue use
                  of the App immediately.
                </Text>
                <Text className="mb-2 text-base leading-6 text-gray-700">
                  The Run Bout App (&quot;Run Bout&quot;, &quot;we&quot;, &quot;our&quot;, or
                  &quot;us&quot;) facilitates the scheduling and participation in recreational sports and
                  pick-up games. We are not responsible for the accuracy of any user-submitted information
                  or the conduct of any user who interacts with the App or attends an event arranged through
                  it.
                </Text>
                <Text className="text-base leading-6 text-gray-700">
                  We reserve the right to modify these Terms at any time without prior notice. Continued use of the App constitutes acceptance of the updated Terms.
                </Text>
              </View>

              {/* Section 2 */}
              <View className="mb-6">
                <Text className="mb-3 text-lg font-bold text-gray-900">
                  2. USER ELIGIBILITY AND ACCOUNT RESPONSIBILITY
                </Text>
                <Text className="mb-2 text-base leading-6 text-gray-700">
                  You must be at least 18 years of age to use this App. If you are under the age of 18, you may only use the App with the consent of a parent or legal guardian. It is your responsibility to ensure that all information provided at signup is truthful and accurate. You agree not to impersonate any person or submit false information.
                </Text>
                <Text className="text-base leading-6 text-gray-700">
                  You are solely responsible for maintaining the confidentiality of your account credentials and for all activity under your account. We reserve the right to suspend or terminate your account if we believe you have breached these Terms or provided false information.
                </Text>
              </View>

              {/* Section 3 */}
              <View className="mb-6">
                <Text className="mb-3 text-lg font-bold text-gray-900">
                  3. USER CONDUCT AND MISREPRESENTATION DISCLAIMER
                </Text>
                <Text className="mb-2 text-base leading-6 text-gray-700">
                  By using Run Bout, you acknowledge that:
                </Text>
                <Text className="mb-1 text-base leading-6 text-gray-700">
                  • You may interact or meet in person with other users whom you do not know.
                </Text>
                <Text className="mb-1 text-base leading-6 text-gray-700">
                  • Users may provide false or misleading information during account registration or communication.
                </Text>
                <Text className="mb-2 text-base leading-6 text-gray-700">
                  • We do not verify the identity of users and are not responsible for false representations or behavior of users before, during, or after events.
                </Text>
                <Text className="text-base leading-6 text-gray-700">
                  You agree to exercise caution and personal judgment when interacting with others through the App. Run Bout is not liable for any damages, disputes, or consequences arising from interactions with other users.
                </Text>
              </View>

              {/* Section 4 */}
              <View className="mb-6">
                <Text className="mb-3 text-lg font-bold text-gray-900">
                  4. PARTICIPATION IN EVENTS AND WAIVER OF LIABILITY
                </Text>
                <Text className="mb-2 text-base leading-6 text-gray-700">
                  Participation in any physical activity, sports event, game, or gathering coordinated through Run Bout is voluntary and at your own risk.
                </Text>
                <Text className="mb-2 text-base leading-6 text-gray-700">
                  You agree that:
                </Text>
                <Text className="mb-1 text-base leading-6 text-gray-700">
                  • You are in suitable physical condition to participate.
                </Text>
                <Text className="mb-1 text-base leading-6 text-gray-700">
                  • You are solely responsible for your own safety and conduct during events.
                </Text>
                <Text className="mb-2 text-base leading-6 text-gray-700">
                  • Run Bout does not supervise or organize physical events and does not provide insurance or medical coverage.
                </Text>
                <Text className="text-base leading-6 text-gray-700">
                  By using the App, you release and discharge Run Bout App, its owners, affiliates, and team members from any and all liability, claims, demands, or causes of action arising out of or related to physical, mental, emotional, or material damages incurred in connection with any event.
                </Text>
              </View>

              {/* Section 5 */}
              <View className="mb-6">
                <Text className="mb-3 text-lg font-bold text-gray-900">
                  5. ASSUMPTION OF RISK
                </Text>
                <Text className="mb-2 text-base leading-6 text-gray-700">
                  You acknowledge that participation in sports carries inherent risks, including but not limited to: injury, property damage, psychological harm, permanent disability, and death.
                </Text>
                <Text className="text-base leading-6 text-gray-700">
                  You voluntarily assume all risks, known and unknown, associated with your participation in events through the App. You agree that Run Bout will not be held liable for any loss or damage resulting from your use of the platform or attendance at any match, training, or social event arranged through the App.
                </Text>
              </View>

              {/* Section 6 */}
              <View className="mb-6">
                <Text className="mb-3 text-lg font-bold text-gray-900">
                  6. LIMITATION OF LIABILITY
                </Text>
                <Text className="mb-2 text-base leading-6 text-gray-700">
                  To the maximum extent permitted by law:
                </Text>
                <Text className="mb-1 text-base leading-6 text-gray-700">
                  • Run Bout will not be held liable for any indirect, incidental, punitive, special, or consequential damages, or loss of data or profits arising out of your use of the App.
                </Text>
                <Text className="mb-2 text-base leading-6 text-gray-700">
                  • Run Bout&apos;s total liability under any circumstance will not exceed the amount you
                  paid (if any) to use the App within the past 12 months.
                </Text>
                <Text className="text-base leading-6 text-gray-700">
                  This limitation applies regardless of whether the claim is based on warranty, contract, tort, negligence, or any other legal theory.
                </Text>
              </View>

              {/* Section 7 */}
              <View className="mb-6">
                <Text className="mb-3 text-lg font-bold text-gray-900">
                  7. BARBADOS LAW & DISPUTE RESOLUTION
                </Text>
                <Text className="mb-2 text-base leading-6 text-gray-700">
                  These Terms shall be governed by and construed in accordance with the laws of Barbados.
                </Text>
                <Text className="mb-2 text-base leading-6 text-gray-700">
                  If a dispute arises, you agree to first contact Run Bout via runboutapp@gmail.com to attempt to resolve it informally. If unresolved, disputes will be subject to the jurisdiction of the courts of Barbados.
                </Text>
                <Text className="text-base leading-6 text-gray-700">
                  You agree to waive any right to a trial by jury in any dispute that arises out of or relates to the App or these Terms.
                </Text>
              </View>

              {/* Section 8 */}
              <View className="mb-6">
                <Text className="mb-3 text-lg font-bold text-gray-900">
                  8. MEDIA AND PROMOTIONAL RELEASE
                </Text>
                <Text className="mb-2 text-base leading-6 text-gray-700">
                  By attending any event organized through the App, you grant Run Bout permission to use photographs, videos, and recordings that may include your image or likeness for promotional, marketing, or documentation purposes, without compensation.
                </Text>
                <Text className="text-base leading-6 text-gray-700">
                  If you do not wish to be recorded or photographed, you must notify Run Bout in writing before the event.
                </Text>
              </View>

              {/* Section 9 */}
              <View className="mb-6">
                <Text className="mb-3 text-lg font-bold text-gray-900">
                  9. TERMINATION OF USE
                </Text>
                <Text className="mb-2 text-base leading-6 text-gray-700">
                  Run Bout reserves the right to suspend or terminate any user account without notice if we believe the user has violated these Terms, misused the platform, or posed a risk to the safety of others.
                </Text>
                <Text className="text-base leading-6 text-gray-700">
                  You may also delete your account at any time through the App.
                </Text>
              </View>

              {/* Section 10 */}
              <View className="mb-6">
                <Text className="mb-3 text-lg font-bold text-gray-900">
                  10. CONTACT
                </Text>
                <Text className="mb-2 text-base leading-6 text-gray-700">
                  If you have questions or concerns regarding these Terms, you may contact us at:
                </Text>
                <Text className="mb-1 text-base leading-6 text-gray-700">
                  Email: runboutapp@gmail.com
                </Text>
                <Text className="text-base leading-6 text-gray-700">
                  Mailing Address: Apple Hall, St. Philip, Barbados
                </Text>
              </View>
              </ScrollView>

              {/* Close Button */}
              <View className="border-t border-gray-200 px-6 py-4">
                <Button
                  title="Close"
                  onPress={onClose}
                  color="primary"
                  variant="solid"
                  size="lg"
                  fullWidth
                />
              </View>
            </View>
          </Animated.View>
        </View>
      </View>
    </Modal>
  );
};

export default TermsAndConditionsModal;

