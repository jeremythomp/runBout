import { ToastProvider, useToast } from "@/context/useToast";
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";
import { Button, View } from "react-native";

function ToastTrigger({ label }: { label: string }) {
  const { show } = useToast();
  return (
    <Button
      title={label}
      onPress={() =>
        show({ message: "Saved successfully", variant: "success", duration: 3000 })
      }
    />
  );
}

describe("ToastProvider / useToast", () => {
  it("shows toast message after show()", () => {
    render(
      <ToastProvider>
        <View>
          <ToastTrigger label="trigger-toast" />
        </View>
      </ToastProvider>
    );

    expect(screen.queryByText("Saved successfully")).toBeNull();

    fireEvent.press(screen.getByText("trigger-toast"));

    expect(screen.getByText("Saved successfully")).toBeTruthy();
  });
});
