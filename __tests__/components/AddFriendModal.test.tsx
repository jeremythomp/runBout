import AddFriendModal from "@/components/AddFriendModal";
import { ToastProvider } from "@/context/useToast";
import type { User } from "@/stores/userStore";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import React from "react";

const mockAddFriend = jest.fn(() => Promise.resolve());
const mockRefreshFriends = jest.fn(() => Promise.resolve());

jest.mock("@/services/FriendsService", () => ({
  FriendsService: jest.fn().mockImplementation(() => ({
    addFriend: (...args: unknown[]) => mockAddFriend(...args),
  })),
}));

jest.mock("@react-native-firebase/auth", () => ({
  getAuth: jest.fn(() => ({
    currentUser: { uid: "current-user", email: "me@test.com" },
  })),
}));

/** Browse list: individual, facility, platform admin — only Sam should appear for adding. */
const mockAllUsersBrowse: User[] = [
  {
    id: "new-friend-id",
    displayName: "Sam Smith",
    initials: "SS",
    email: "sam@test.com",
    firstName: "Sam",
    lastName: "Smith",
    isFacility: false,
    accountType: "individual",
    isPlatformAdmin: false,
  },
  {
    id: "facility-1",
    displayName: "Gym Facility",
    initials: "GF",
    email: "gym@test.com",
    isFacility: true,
    accountType: "facility",
    isPlatformAdmin: false,
  },
  {
    id: "admin-1",
    displayName: "Platform Admin",
    initials: "PA",
    email: "pa@test.com",
    isFacility: false,
    accountType: "individual",
    isPlatformAdmin: true,
  },
];

const mockSearchUsersFn = jest.fn(() => Promise.resolve());
const mockLoadAllUsersFn = jest.fn(() => Promise.resolve());
const mockClearSearchResults = jest.fn();

jest.mock("@/stores/userStore", () => ({
  useSearchResults: jest.fn(() => []),
  useIsSearching: () => false,
  useSearchUsers: () => mockSearchUsersFn,
  useLoadAllUsers: () => mockLoadAllUsersFn,
  useClearSearchResults: () => mockClearSearchResults,
  useSearchError: () => null,
  useAllUsers: jest.fn(() => mockAllUsersBrowse),
  useIsLoadingAllUsers: () => false,
  useAllUsersError: () => null,
}));

const useSearchResultsMock =
  jest.requireMock("@/stores/userStore").useSearchResults as jest.Mock;

function renderModal(ui: React.ReactElement) {
  return render(<ToastProvider>{ui}</ToastProvider>);
}

describe("AddFriendModal", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    useSearchResultsMock.mockReturnValue([]);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("lists eligible individuals by default and hides facilities and platform admins", () => {
    renderModal(
      <AddFriendModal
        visible
        onClose={jest.fn()}
        onFriendAdded={jest.fn()}
        friends={[]}
        onRefreshFriends={mockRefreshFriends}
      />
    );

    expect(screen.getByText("Available users (1)")).toBeTruthy();
    expect(screen.getByText("Sam Smith")).toBeTruthy();
    expect(screen.queryByText("Gym Facility")).toBeNull();
    expect(screen.queryByText("Platform Admin")).toBeNull();
  });

  it("shows success toast then list stays visible without closing the modal", async () => {
    const onClose = jest.fn();
    const onFriendAdded = jest.fn();

    renderModal(
      <AddFriendModal
        visible
        onClose={onClose}
        onFriendAdded={onFriendAdded}
        friends={[]}
        onRefreshFriends={mockRefreshFriends}
      />
    );

    fireEvent.press(screen.getByText("Add"));

    await waitFor(() => {
      expect(onFriendAdded).toHaveBeenCalledWith("Sam Smith");
    });

    expect(screen.getByText("Sam Smith is now your friend")).toBeTruthy();
    expect(screen.getByText("Available users (1)")).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.press(screen.getByText("Cancel"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("when searching, shows only eligible matches from search results", async () => {
    useSearchResultsMock.mockImplementation(() => [
      {
        id: "new-friend-id",
        displayName: "Sam Smith",
        initials: "SS",
        email: "sam@test.com",
        isFacility: false,
        accountType: "individual",
        isPlatformAdmin: false,
      },
      {
        id: "facility-hidden",
        displayName: "Hidden Gym",
        initials: "HG",
        email: "hid@test.com",
        isFacility: true,
        accountType: "facility",
        isPlatformAdmin: false,
      },
    ]);

    renderModal(
      <AddFriendModal
        visible
        onClose={jest.fn()}
        onFriendAdded={jest.fn()}
        friends={[]}
        onRefreshFriends={mockRefreshFriends}
      />
    );

    fireEvent.changeText(screen.getByPlaceholderText("Enter name or email"), "sam");

    await waitFor(() => {
      expect(screen.getByText("Found 1 user")).toBeTruthy();
    });

    expect(screen.getByText("Sam Smith")).toBeTruthy();
    expect(screen.queryByText("Hidden Gym")).toBeNull();
  });
});
