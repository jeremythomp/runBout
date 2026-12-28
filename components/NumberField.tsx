import React, { useState } from "react";
import { Text, View } from "react-native";
import { TextInput } from "react-native-gesture-handler";

interface NumberFieldProps {
  label: string;
  value: number | undefined;
  onChange: (value: number) => void;
  onBlur: () => void;
  min?: number;
  max?: number;
  placeholder?: string;
  testID?: string;
}

const NumberField: React.FC<NumberFieldProps> = ({
  label,
  value,
  onChange,
  onBlur,
  min = 2,
  max = 999,
  placeholder = "0",
  testID,
}) => {
  const [draft, setDraft] = useState<string | null>(null);

  const displayText = draft ?? (value != null ? String(value) : "");

  const handleFocus = () => {
    setDraft(value != null ? String(value) : "");
  };

  const handleChangeText = (text: string) => {
    const sanitized = text.replace(/[^0-9]/g, "").slice(0, String(max).length);
    setDraft(sanitized);

    if (sanitized === "") {
      return;
    }

    const numValue = parseInt(sanitized, 10);
    if (!Number.isNaN(numValue)) {
      onChange(numValue);
    }
  };

  const handleBlur = () => {
    if (draft === "") {
      onChange(min);
    } else if (draft !== null) {
      const numValue = parseInt(draft, 10);
      if (!Number.isNaN(numValue)) {
        onChange(Math.min(numValue, max));
      }
    }

    setDraft(null);
    onBlur();
  };

  return (
    <View className="flex-row items-center justify-between px-4 py-3">
      <Text className="font-medium text-[#969696]">{label}</Text>
      <TextInput
        testID={testID}
        placeholder={placeholder}
        value={displayText}
        onChangeText={handleChangeText}
        onFocus={handleFocus}
        onBlur={handleBlur}
        keyboardType="numeric"
        selectTextOnFocus
        maxLength={String(max).length}
        className="text-right text-gray-700"
        style={{
          minWidth: 60,
          textAlign: "right",
          paddingVertical: 4,
          paddingHorizontal: 8,
        }}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      />
    </View>
  );
};

export default NumberField;
