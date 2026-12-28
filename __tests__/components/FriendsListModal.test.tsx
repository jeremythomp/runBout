import FriendsListModal from "@/components/FriendsListModal";
import { Friend } from "@/services/FriendsService";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Alert } from "react-native";

const baseFriends: Friend[] = [
  {
    id: "1",
    displayName: "Alice Adams",
    initials: "AA",
    email: "alice@test.com",
  },
  {
    id: "2",
    displayName: "Bob Brown",
    initials: "BB",
    email: "bob@test.com",
  },
];

describe("FriendsListModal", () => {
  it("renders friend names when visible", () => {
    render(
      <FriendsListModal
        visible
        onClose={jest.fn()}
        friends={baseFriends}
        removingFriendId={null}
        onConfirmRemoveFriend={jest.fn()}
      />
    );

    expect(screen.getByText("Alice Adams")).toBeTruthy();
    expect(screen.getByText("Bob Brown")).toBeTruthy();
  });

  it("filters the list when search text changes", () => {
    render(
      <FriendsListModal
        visible
        onClose={jest.fn()}
        friends={baseFriends}
        removingFriendId={null}
        onConfirmRemoveFriend={jest.fn()}
      />
    );

    const input = screen.getByTestId("friends-modal-search-input");
    fireEvent.changeText(input, "bob");

    expect(screen.queryByText("Alice Adams")).toBeNull();
    expect(screen.getByText("Bob Brown")).toBeTruthy();

    fireEvent.press(screen.getByTestId("friends-modal-clear-search"));

    expect(screen.getByText("Alice Adams")).toBeTruthy();
    expect(screen.getByText("Bob Brown")).toBeTruthy();
  });

  it("calls onConfirmRemoveFriend after confirming Remove in the alert", () => {
    const onConfirmRemoveFriend = jest.fn();
    const alertSpy = jest
      .spyOn(Alert, "alert")
      .mockImplementation((_title, _message, buttons) => {
        const remove = buttons?.find(
          (b) => "text" in b && b.text === "Remove"
        ) as { text?: string; onPress?: () => void } | undefined;
        remove?.onPress?.();
      });

    render(
      <FriendsListModal
        visible
        onClose={jest.fn()}
        friends={baseFriends}
        removingFriendId={null}
        onConfirmRemoveFriend={onConfirmRemoveFriend}
      />
    );

    fireEvent.press(screen.getByTestId("remove-friend-1"));

    expect(alertSpy).toHaveBeenCalled();
    expect(onConfirmRemoveFriend).toHaveBeenCalledWith("1");

    alertSpy.mockRestore();
  });

  it("does not show remove controls when onConfirmRemoveFriend is omitted", () => {
    render(
      <FriendsListModal
        visible
        onClose={jest.fn()}
        friends={baseFriends}
        removingFriendId={null}
      />
    );

    expect(screen.getByText("Alice Adams")).toBeTruthy();
    expect(screen.queryByTestId("remove-friend-1")).toBeNull();
    expect(screen.queryByTestId("remove-friend-2")).toBeNull();
  });
});
