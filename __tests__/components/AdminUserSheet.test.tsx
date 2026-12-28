import AdminUserSheet from "@/components/admin/AdminUserSheet";
import { AdminUser } from "@/services/AdminService";
import { fireEvent, render, screen } from "@testing-library/react-native";

function makeUser(overrides: Partial<AdminUser> = {}): AdminUser {
  return {
    id: "user-1",
    name: "Jane Doe",
    email: "jane@example.com",
    initials: "JD",
    color: "#00B0FF",
    type: "individual",
    since: "Jan 2026",
    sports: [],
    events: 0,
    suspended: false,
    deactivated: false,
    isPlatformAdmin: false,
    ...overrides,
  };
}

describe("AdminUserSheet", () => {
  it("shows a confirm dialog before suspending, and calls onAction only after confirming", () => {
    const onAction = jest.fn();
    const user = makeUser();

    render(
      <AdminUserSheet
        user={user}
        visible
        onClose={jest.fn()}
        onAction={onAction}
      />
    );

    fireEvent.press(screen.getByText("Suspend account"));

    expect(onAction).not.toHaveBeenCalled();
    expect(screen.getByText("Suspend Jane Doe?")).toBeTruthy();

    fireEvent.press(screen.getByText("Suspend"));

    expect(onAction).toHaveBeenCalledWith(
      "user-1",
      { suspended: true },
      "Jane Doe suspended"
    );
    expect(screen.queryByText("Suspend Jane Doe?")).toBeNull();
  });

  it("dismisses the confirm dialog without calling onAction when cancelled", () => {
    const onAction = jest.fn();
    const user = makeUser();

    render(
      <AdminUserSheet
        user={user}
        visible
        onClose={jest.fn()}
        onAction={onAction}
      />
    );

    fireEvent.press(screen.getByText("Suspend account"));
    expect(screen.getByText("Suspend Jane Doe?")).toBeTruthy();

    fireEvent.press(screen.getByText("Cancel"));

    expect(onAction).not.toHaveBeenCalled();
    expect(screen.queryByText("Suspend Jane Doe?")).toBeNull();
  });

  it("unsuspends an already-suspended user immediately, with no confirm dialog", () => {
    const onAction = jest.fn();
    const user = makeUser({ suspended: true });

    render(
      <AdminUserSheet
        user={user}
        visible
        onClose={jest.fn()}
        onAction={onAction}
      />
    );

    fireEvent.press(screen.getByText("Unsuspend account"));

    expect(onAction).toHaveBeenCalledWith(
      "user-1",
      { suspended: false },
      "Jane Doe unsuspended"
    );
    expect(screen.queryByText(/Suspend Jane Doe\?/)).toBeNull();
  });
});
