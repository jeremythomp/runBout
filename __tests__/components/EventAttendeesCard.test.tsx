import React from "react";
import { render, screen } from "@testing-library/react-native";
import EventAttendeesCard from "@/components/eventDetail/EventAttendeesCard";

const makeAttendees = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `attendee-${index + 1}`,
    initials: `A${index + 1}`,
    color: "#00B0FF",
  }));

const flattenText = (node: unknown): string => {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (!node || typeof node !== "object") {
    return "";
  }
  if (Array.isArray(node)) {
    return node.map(flattenText).join("");
  }
  const { children } = (node as { children?: unknown }).children
    ? (node as { children?: unknown })
    : ((node as { props?: { children?: unknown } }).props ?? {});
  return flattenText(children);
};

describe("EventAttendeesCard", () => {
  it("shows the great turnout message when at least half of capacity attended", () => {
    const { toJSON } = render(
      <EventAttendeesCard
        total={5}
        capacity={10}
        attendees={makeAttendees(5)}
        isPast
      />
    );

    expect(screen.getByText("Great turnout.")).toBeTruthy();
    expect(flattenText(toJSON())).toContain("Great turnout. 5 out of 10 attended.");
  });

  it("only shows the attendee count when less than half of capacity attended", () => {
    render(
      <EventAttendeesCard
        total={4}
        capacity={10}
        attendees={makeAttendees(4)}
        isPast
      />
    );

    expect(screen.queryByText("Great turnout.")).toBeNull();
    expect(screen.getByText("4 attendees")).toBeTruthy();
  });
});
