import {
  formatFacilityShareMessage,
  formatOpeningHoursSummary,
} from "@/utils/facilityShare";
import type { OpeningHours } from "@/utils/openingHours";

const weekdayHours = {
  isOpen: true,
  openTime: "09:00",
  closeTime: "22:00",
};

const saturdayHours = {
  isOpen: true,
  openTime: "10:00",
  closeTime: "18:00",
};

describe("formatOpeningHoursSummary", () => {
  it("groups consecutive days with identical hours into a range", () => {
    const openingHours: OpeningHours = {
      Monday: weekdayHours,
      Tuesday: weekdayHours,
      Wednesday: weekdayHours,
      Thursday: weekdayHours,
      Friday: weekdayHours,
      Saturday: saturdayHours,
      Sunday: { isOpen: false, openTime: "", closeTime: "" },
    };

    expect(formatOpeningHoursSummary(openingHours)).toEqual([
      "Mon–Fri: 9:00 AM – 10:00 PM",
      "Sat: 10:00 AM – 6:00 PM",
      "Sun: Closed",
    ]);
  });

  it("renders a single day on its own when it does not share a range", () => {
    const openingHours: OpeningHours = {
      Monday: weekdayHours,
      Tuesday: saturdayHours,
    };

    expect(formatOpeningHoursSummary(openingHours)).toEqual([
      "Mon: 9:00 AM – 10:00 PM",
      "Tue: 10:00 AM – 6:00 PM",
      "Wed–Sun: Closed",
    ]);
  });

  it("returns an empty array when opening hours are missing", () => {
    expect(formatOpeningHoursSummary(undefined)).toEqual([]);
    expect(formatOpeningHoursSummary({})).toEqual([]);
  });
});

describe("formatFacilityShareMessage", () => {
  const baseParams = {
    name: "Jump 23",
    facilityType: "Basketball",
    description: "Outdoor community court with floodlights and covered seating.",
    address: "Errol Barrow Hwy, Bridgetown, Christ Church, Barbados",
    coordinates: [13.0781, -59.4938] as [number, number],
    phone: "+12468285041",
    openingHours: {
      Monday: weekdayHours,
      Tuesday: weekdayHours,
      Wednesday: weekdayHours,
      Thursday: weekdayHours,
      Friday: weekdayHours,
      Saturday: saturdayHours,
      Sunday: { isOpen: false, openTime: "", closeTime: "" },
    } satisfies OpeningHours,
  };

  it("includes description, location, grouped hours, and phone when available", () => {
    const message = formatFacilityShareMessage(baseParams);

    expect(message).toContain("Jump 23 (Basketball)");
    expect(message).toContain("Outdoor community court with floodlights and covered seating.");
    expect(message).toContain(
      "Location: Errol Barrow Hwy, Bridgetown, Christ Church, Barbados"
    );
    expect(message).toContain(
      "https://www.google.com/maps/search/?api=1&query=13.0781%2C-59.4938"
    );
    expect(message).toContain("Opening hours:");
    expect(message).toContain("Mon–Fri: 9:00 AM – 10:00 PM");
    expect(message).toContain("Sat: 10:00 AM – 6:00 PM");
    expect(message).toContain("Sun: Closed");
    expect(message).toContain("Phone: +12468285041");
    expect(message).toContain("Shared from Runbout");
  });

  it("omits optional sections when data is missing", () => {
    const message = formatFacilityShareMessage({
      name: "Jump 23",
      facilityType: "Basketball",
      address: "Errol Barrow Hwy, Bridgetown, Christ Church, Barbados",
      coordinates: [13.0781, -59.4938],
    });

    expect(message).toBe(
      [
        "Jump 23 (Basketball)",
        "",
        "Location: Errol Barrow Hwy, Bridgetown, Christ Church, Barbados",
        "https://www.google.com/maps/search/?api=1&query=13.0781%2C-59.4938",
        "",
        "Shared from Runbout",
      ].join("\n")
    );
  });

  it("falls back to a name and address maps query when coordinates are missing", () => {
    const message = formatFacilityShareMessage({
      name: "Jump 23",
      address: "Errol Barrow Hwy, Bridgetown, Christ Church, Barbados",
    });

    expect(message).toContain(
      "https://www.google.com/maps/search/?api=1&query=Jump%2023%2C%20Errol%20Barrow%20Hwy%2C%20Bridgetown%2C%20Christ%20Church%2C%20Barbados"
    );
  });

  it("truncates long descriptions to roughly 300 characters with an ellipsis", () => {
    const longDescription =
      "This is a very long facility description that goes on and on about all of the amenities, " +
      "the history of the venue, the types of sports offered, coaching programs, community events, " +
      "rental options, parking availability, accessibility features, and much more detail than anyone " +
      "would reasonably want in a single share message from a mobile app.";

    const message = formatFacilityShareMessage({
      name: "Jump 23",
      description: longDescription,
    });

    expect(message).toContain("...");
    expect(message).not.toContain(longDescription);
    const descriptionLine = message.split("\n")[2];
    expect(descriptionLine.length).toBeLessThanOrEqual(303);
  });
});
