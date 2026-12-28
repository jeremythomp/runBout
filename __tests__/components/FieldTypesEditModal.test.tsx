import FieldTypesEditModal from "@/components/modals/FieldTypesEditModal";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { Alert } from "react-native";
import React from "react";

const mockLoadCurrentUser = jest.fn(() => Promise.resolve());

jest.mock("@/stores/userStore", () => ({
  useUserStore: (selector: (state: { loadCurrentUser: typeof mockLoadCurrentUser }) => unknown) =>
    selector({ loadCurrentUser: mockLoadCurrentUser }),
}));

jest.mock("@react-native-firebase/auth", () => ({
  getAuth: jest.fn(() => ({
    currentUser: { uid: "test-uid" },
  })),
}));

const mockUpdateDoc = jest.fn();

jest.mock("@react-native-firebase/firestore", () => ({
  getFirestore: jest.fn(() => ({})),
  doc: jest.fn((_db: unknown, ...path: string[]) => ({ __path: path })),
  updateDoc: (...args: unknown[]) => mockUpdateDoc(...args),
}));

describe("FieldTypesEditModal", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
  });

  it("renders existing field types with their quantities", () => {
    render(
      <FieldTypesEditModal
        visible
        onClose={jest.fn()}
        initialData={[
          { name: "Basketball court", quantity: 2 },
          { name: "5-a-side pitch", quantity: 1 },
        ]}
      />
    );

    expect(screen.getByText("Basketball court")).toBeTruthy();
    expect(screen.getByText("5-a-side pitch")).toBeTruthy();
    expect(screen.getByText("2")).toBeTruthy();
  });

  it("shows an empty state when there are no field types yet", () => {
    render(<FieldTypesEditModal visible onClose={jest.fn()} initialData={[]} />);

    expect(screen.getByText("No field types added yet")).toBeTruthy();
  });

  it("adds a new field type from the input", () => {
    render(<FieldTypesEditModal visible onClose={jest.fn()} initialData={[]} />);

    fireEvent.changeText(
      screen.getByPlaceholderText("Enter field type name"),
      "Tennis court"
    );
    fireEvent.press(screen.getByTestId("field-type-add-button"));

    expect(screen.getByText("Tennis court")).toBeTruthy();
  });

  it("removes a field type when the trash icon is pressed", () => {
    render(
      <FieldTypesEditModal
        visible
        onClose={jest.fn()}
        initialData={[{ name: "Basketball court", quantity: 1 }]}
      />
    );

    expect(screen.getByText("Basketball court")).toBeTruthy();
    fireEvent.press(screen.getByTestId("field-type-remove-0"));

    expect(screen.queryByText("Basketball court")).toBeNull();
  });

  it("increments and decrements quantity", () => {
    render(
      <FieldTypesEditModal
        visible
        onClose={jest.fn()}
        initialData={[{ name: "Basketball court", quantity: 1 }]}
      />
    );

    fireEvent.press(screen.getByTestId("field-type-increment-0"));
    expect(screen.getByText("2")).toBeTruthy();

    fireEvent.press(screen.getByTestId("field-type-decrement-0"));
    fireEvent.press(screen.getByTestId("field-type-decrement-0"));
    expect(screen.getByText("0")).toBeTruthy();
  });

  it("saves field types to Firestore and reloads the current user", async () => {
    const onClose = jest.fn();
    render(
      <FieldTypesEditModal
        visible
        onClose={onClose}
        initialData={[{ name: "Basketball court", quantity: 2 }]}
      />
    );

    fireEvent.press(screen.getByText("Save Changes"));

    await waitFor(() => {
      expect(mockUpdateDoc).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          fieldTypes: [{ name: "Basketball court", quantity: 2 }],
        })
      );
    });

    expect(mockLoadCurrentUser).toHaveBeenCalledWith(true);
    expect(onClose).toHaveBeenCalled();
  });
});
