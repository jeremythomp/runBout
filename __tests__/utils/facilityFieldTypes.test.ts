import {
  AMENITY_FEATURE_KEYWORDS,
  deriveFieldTypesFromFeatures,
  resolveFieldTypes,
} from "@/utils/facilityFieldTypes";

describe("deriveFieldTypesFromFeatures", () => {
  it("keeps bookable playing space entries", () => {
    const result = deriveFieldTypesFromFeatures([
      { name: "Basketball", quantity: 2 },
      { name: "Netball", quantity: 1 },
    ]);

    expect(result).toEqual([
      { name: "Basketball", quantity: 2 },
      { name: "Netball", quantity: 1 },
    ]);
  });

  it("drops every entry that matches an amenity keyword", () => {
    const amenityFeatures = AMENITY_FEATURE_KEYWORDS.map((keyword) => ({
      name: `Some ${keyword} feature`,
      quantity: 1,
    }));

    const result = deriveFieldTypesFromFeatures(amenityFeatures);

    expect(result).toEqual([]);
  });

  it("is case-insensitive when matching amenity keywords", () => {
    const result = deriveFieldTypesFromFeatures([
      { name: "SPECTATOR SEATING", quantity: 5000 },
      { name: "Changing Rooms", quantity: 4 },
    ]);

    expect(result).toEqual([]);
  });

  it("strips a leading 'Court Surface:' prefix", () => {
    const result = deriveFieldTypesFromFeatures([
      { name: "Court Surface: Multi-purpose indoor court", quantity: 1 },
    ]);

    expect(result).toEqual([{ name: "Multi-purpose indoor court", quantity: 1 }]);
  });

  it("returns an empty array for missing or non-array input", () => {
    expect(deriveFieldTypesFromFeatures(undefined)).toEqual([]);
    expect(deriveFieldTypesFromFeatures(null)).toEqual([]);
  });

  it("filters out entries with blank names", () => {
    const result = deriveFieldTypesFromFeatures([
      { name: "   ", quantity: 1 },
      { name: "Volleyball", quantity: 2 },
    ]);

    expect(result).toEqual([{ name: "Volleyball", quantity: 2 }]);
  });
});

describe("resolveFieldTypes", () => {
  it("prefers the facility's dedicated fieldTypes list", () => {
    const result = resolveFieldTypes({
      fieldTypes: [{ name: "Basketball court", quantity: 1 }],
      facilityType: "Gymnasium",
    });

    expect(result).toEqual([{ name: "Basketball court", quantity: 1 }]);
  });

  it("falls back to facilityType when fieldTypes is empty", () => {
    const result = resolveFieldTypes({
      fieldTypes: [],
      facilityType: "Gymnasium",
    });

    expect(result).toEqual([{ name: "Gymnasium", quantity: 1 }]);
  });

  it("falls back to facilityType when fieldTypes is missing", () => {
    const result = resolveFieldTypes({ facilityType: "Gymnasium" });

    expect(result).toEqual([{ name: "Gymnasium", quantity: 1 }]);
  });

  it("returns an empty array when neither fieldTypes nor facilityType is set", () => {
    expect(resolveFieldTypes({})).toEqual([]);
    expect(resolveFieldTypes(null)).toEqual([]);
    expect(resolveFieldTypes(undefined)).toEqual([]);
  });

  it("never falls back to raw facilityFeatures", () => {
    const result = resolveFieldTypes({
      // @ts-expect-error facilityFeatures is intentionally not part of FacilityFieldTypeSource
      facilityFeatures: [{ name: "Spectator Seating", quantity: 5000 }],
      facilityType: "Gymnasium",
    });

    expect(result).toEqual([{ name: "Gymnasium", quantity: 1 }]);
  });
});
