import {
  resolveLocationWithNearestFacility,
  type FacilityWithDistance,
} from "@/utils/resolveLocationWithFacility";

const facilityFixture = (): FacilityWithDistance => ({
  id: "facility-1",
  facilityName: "Sir Garfield Sobers Gymnasium",
  facilityType: "Gym",
  address: "Wildey, Barbados",
  location: {
    latitude: 13.089,
    longitude: -59.571,
    address: "Wildey Gym Road",
  },
  phone: "+000",
  distance: 12,
});

describe("resolveLocationWithNearestFacility", () => {
  it("snaps latitude, longitude, address, and facility metadata when closest facility exists", async () => {
    const closest = facilityFixture();
    const findClosest = jest.fn().mockResolvedValue(closest);

    const { location, matched } = await resolveLocationWithNearestFacility(
      13.088,
      -59.57,
      "Work Hall, Saint Philip",
      { findClosestFacilityFn: findClosest }
    );

    expect(findClosest).toHaveBeenCalledWith(13.088, -59.57);
    expect(matched).toBe(closest);
    expect(location).toEqual({
      latitude: 13.089,
      longitude: -59.571,
      address: "Wildey, Barbados",
      facilityId: "facility-1",
      facilityName: "Sir Garfield Sobers Gymnasium",
    });
  });

  it("keeps pin coordinates and fallback address when no facility is within threshold", async () => {
    const findClosest = jest.fn().mockResolvedValue(null);

    const { location, matched } = await resolveLocationWithNearestFacility(
      13.2,
      -59.4,
      "Random pin address",
      { findClosestFacilityFn: findClosest }
    );

    expect(matched).toBeNull();
    expect(location).toEqual({
      latitude: 13.2,
      longitude: -59.4,
      address: "Random pin address",
    });
    expect(location).not.toHaveProperty("facilityId");
  });

  it("does not call findClosestFacility when detection is disabled", async () => {
    const findClosest = jest.fn().mockResolvedValue(facilityFixture());

    const { location, matched } = await resolveLocationWithNearestFacility(
      13.1,
      -59.5,
      "User query",
      {
        disableFacilityDetection: true,
        findClosestFacilityFn: findClosest,
      }
    );

    expect(findClosest).not.toHaveBeenCalled();
    expect(matched).toBeNull();
    expect(location).toEqual({
      latitude: 13.1,
      longitude: -59.5,
      address: "User query",
    });
  });

  it("returns raw pin on findClosestFacility error", async () => {
    const findClosest = jest.fn().mockRejectedValue(new Error("firestore/down"));
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});

    const { location, matched } = await resolveLocationWithNearestFacility(
      13.088,
      -59.57,
      "Work Hall",
      { findClosestFacilityFn: findClosest }
    );

    consoleSpy.mockRestore();

    expect(matched).toBeNull();
    expect(location).toEqual({
      latitude: 13.088,
      longitude: -59.57,
      address: "Work Hall",
    });
  });

  it("uses nested location.address when top-level facility address is missing", async () => {
    const closest: FacilityWithDistance = {
      ...facilityFixture(),
      address: "",
    };
    const findClosest = jest.fn().mockResolvedValue(closest);

    const { location } = await resolveLocationWithNearestFacility(13, -59.5, "Pin text", {
      findClosestFacilityFn: findClosest,
    });

    expect(location.address).toBe("Wildey Gym Road");
  });
});
