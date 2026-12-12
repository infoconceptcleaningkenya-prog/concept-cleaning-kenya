import { describe, expect, it } from "vitest";
import { parseWebsiteCatalogue } from "@/lib/website-service-intake";

describe("parseWebsiteCatalogue", () => {
  it("accepts service and bundle records with string or numeric IDs", () => {
    expect(parseWebsiteCatalogue({
      services: [{ id: "service-1", name: "Sofa cleaning" }, { id: 42, name: "Mattress cleaning" }],
      bundles: [{ id: "bundle-1", title: "Home refresh" }],
    })).toEqual({
      services: [{ id: "service-1", name: "Sofa cleaning" }, { id: 42, name: "Mattress cleaning" }],
      bundles: [{ id: "bundle-1", title: "Home refresh" }],
    });
  });

  it("treats an omitted bundle list as empty", () => {
    expect(parseWebsiteCatalogue({ services: [{ id: "service-1" }] })).toEqual({
      services: [{ id: "service-1" }],
      bundles: [],
    });
  });

  it("rejects missing or malformed catalogue records", () => {
    expect(() => parseWebsiteCatalogue({ bundles: [] })).toThrow("invalid response");
    expect(() => parseWebsiteCatalogue({ services: [{ name: "No ID" }], bundles: [] })).toThrow("invalid response");
    expect(() => parseWebsiteCatalogue({ services: [], bundles: "not-an-array" })).toThrow("invalid response");
  });
});
