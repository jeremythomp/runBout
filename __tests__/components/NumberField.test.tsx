import NumberField from "@/components/NumberField";
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";

describe("NumberField", () => {
  it("renders the label and current value", () => {
    render(
      <NumberField
        label="Max # of Participants"
        value={2}
        onChange={jest.fn()}
        onBlur={jest.fn()}
        testID="number-field-input"
      />
    );

    expect(screen.getByText("Max # of Participants")).toBeTruthy();
    expect(screen.getByDisplayValue("2")).toBeTruthy();
  });

  it("typing replaces the value cleanly", () => {
    const onChange = jest.fn();
    render(
      <NumberField
        label="Max # of Participants"
        value={2}
        onChange={onChange}
        onBlur={jest.fn()}
        testID="number-field-input"
      />
    );

    const input = screen.getByTestId("number-field-input");
    fireEvent(input, "focus");
    fireEvent.changeText(input, "10");

    expect(onChange).toHaveBeenCalledWith(10);
    expect(screen.getByDisplayValue("10")).toBeTruthy();
  });

  it("strips non-digit characters", () => {
    const onChange = jest.fn();
    render(
      <NumberField
        label="Max # of Participants"
        value={2}
        onChange={onChange}
        onBlur={jest.fn()}
        testID="number-field-input"
      />
    );

    const input = screen.getByTestId("number-field-input");
    fireEvent(input, "focus");
    fireEvent.changeText(input, "12a3");

    expect(onChange).toHaveBeenLastCalledWith(123);
    expect(screen.getByDisplayValue("123")).toBeTruthy();
  });

  it("allows clearing while focused without snapping to 0", () => {
    const onChange = jest.fn();
    render(
      <NumberField
        label="Max # of Participants"
        value={2}
        onChange={onChange}
        onBlur={jest.fn()}
        testID="number-field-input"
      />
    );

    const input = screen.getByTestId("number-field-input");
    fireEvent(input, "focus");
    fireEvent.changeText(input, "");

    expect(onChange).not.toHaveBeenCalled();
    expect(input.props.value).toBe("");
  });

  it("commits minimum when blurred empty", () => {
    const onChange = jest.fn();
    const onBlur = jest.fn();
    render(
      <NumberField
        label="Max # of Participants"
        value={2}
        onChange={onChange}
        onBlur={onBlur}
        min={2}
        testID="number-field-input"
      />
    );

    const input = screen.getByTestId("number-field-input");
    fireEvent(input, "focus");
    fireEvent.changeText(input, "");
    fireEvent(input, "blur");

    expect(onChange).toHaveBeenCalledWith(2);
    expect(onBlur).toHaveBeenCalled();
  });

  it("has selectTextOnFocus enabled", () => {
    render(
      <NumberField
        label="Max # of Participants"
        value={2}
        onChange={jest.fn()}
        onBlur={jest.fn()}
        testID="number-field-input"
      />
    );

    expect(screen.getByTestId("number-field-input").props.selectTextOnFocus).toBe(
      true
    );
  });
});
