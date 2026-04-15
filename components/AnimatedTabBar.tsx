import React, { useCallback, useEffect, useRef } from "react";
import { LayoutChangeEvent, Text, TouchableOpacity, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

interface Tab {
  key: string;
  label: string;
}

interface AnimatedTabBarProps {
  tabs: Tab[];
  activeTab: string;
  onTabChange: (key: string) => void;
  /** Outer wrapper className. Default: "px-6 mb-2" */
  containerClassName?: string;
  /** The flex-row that holds the tab buttons. Default: "flex-row border-b border-gray-200" */
  tabRowClassName?: string;
  /** Each tab TouchableOpacity className. Default: "mr-6 pb-3" */
  tabClassName?: string;
  /** Active tab label className. Default: "text-sm font-semibold text-gray-900" */
  activeTextClassName?: string;
  /** Inactive tab label className. Default: "text-sm font-semibold text-[#969696]" */
  inactiveTextClassName?: string;
  /**
   * When provided, a separate separator View is rendered below the tab row
   * using this className (e.g. "h-px bg-[#969696]"). The tab row border-b
   * should be omitted from tabRowClassName when using this.
   */
  separatorClassName?: string;
  /** Green indicator bar className. Default: "absolute bottom-0 h-1 rounded-full bg-[#3ADE53]" */
  indicatorClassName?: string;
  /** Vertical offset applied via translateY to the indicator. Default: 2 */
  indicatorTranslateY?: number;
}

export default function AnimatedTabBar({
  tabs,
  activeTab,
  onTabChange,
  containerClassName = "px-6 mb-2",
  tabRowClassName = "flex-row border-b border-gray-200",
  tabClassName = "mr-6 pb-3",
  activeTextClassName = "text-sm font-semibold text-gray-900",
  inactiveTextClassName = "text-sm font-semibold text-[#969696]",
  separatorClassName,
  indicatorClassName = "absolute bottom-0 h-1 rounded-full bg-[#3ADE53]",
  indicatorTranslateY = 2,
}: AnimatedTabBarProps) {
  const tabLayouts = useRef<Record<string, { x: number; width: number }>>({});
  const measuredCount = useRef(0);

  const indicatorLeft = useSharedValue(0);
  const indicatorWidth = useSharedValue(0);

  const animateTo = useCallback(
    (key: string) => {
      const layout = tabLayouts.current[key];
      if (!layout) return;
      indicatorLeft.value = withTiming(layout.x, {
        duration: 300,
        easing: Easing.out(Easing.cubic),
      });
      indicatorWidth.value = withTiming(layout.width, {
        duration: 300,
        easing: Easing.out(Easing.cubic),
      });
    },
    [indicatorLeft, indicatorWidth]
  );

  const handleLayout = useCallback(
    (key: string, e: LayoutChangeEvent) => {
      const { x, width } = e.nativeEvent.layout;
      tabLayouts.current[key] = { x, width };
      measuredCount.current += 1;
      if (measuredCount.current >= tabs.length) {
        // All tabs measured — snap to active without animation on first render
        const layout = tabLayouts.current[activeTab];
        if (layout) {
          indicatorLeft.value = layout.x;
          indicatorWidth.value = layout.width;
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tabs.length]
  );

  useEffect(() => {
    animateTo(activeTab);
  }, [activeTab, animateTo]);

  const animatedStyle = useAnimatedStyle(() => ({
    left: indicatorLeft.value,
    width: indicatorWidth.value,
  }));

  return (
    <View className={containerClassName}>
      <View className="relative">
        <View className={tabRowClassName}>
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              onPress={() => onTabChange(tab.key)}
              onLayout={(e) => handleLayout(tab.key, e)}
              className={tabClassName}
            >
              <Text
                className={
                  activeTab === tab.key ? activeTextClassName : inactiveTextClassName
                }
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {separatorClassName && <View className={separatorClassName} />}
        <Animated.View
          className={indicatorClassName}
          style={[
            animatedStyle,
            indicatorTranslateY !== 0
              ? { transform: [{ translateY: indicatorTranslateY }] }
              : undefined,
          ]}
        />
      </View>
    </View>
  );
}
