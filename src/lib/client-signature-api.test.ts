import { describe, expect, it } from "vitest";
import {
  parseSignatureActionResponse,
  parseSignatureLookupResponse,
} from "@/lib/client-signature-api";

describe("parseSignatureLookupResponse", () => {
  it("recognizes completed and review-only sessions", () => {
    expect(parseSignatureLookupResponse({ completed: true })).toEqual({
      completed: true,
      reviewOnly: false,
      booking: null,
    });
    expect(parseSignatureLookupResponse({ review_only: true })).toEqual({
      completed: false,
      reviewOnly: true,
      booking: null,
    });
  });

  it("normalizes booking fields from the signature endpoint", () => {
    expect(parseSignatureLookupResponse({
      booking: {
        id: "booking-1",
        client_name: "Customer",
        price: "2500",
        line_items: [{ name: "Sofa cleaning" }],
      },
    })).toEqual({
      completed: false,
      reviewOnly: false,
      booking: {
        id: "booking-1",
        client_name: "Customer",
        client_phone: "",
        price: 2500,
        service_date: "",
        line_items: [{ name: "Sofa cleaning" }],
        location: "",
      },
    });
  });

  it("rejects malformed and incomplete booking responses", () => {
    expect(() => parseSignatureLookupResponse(null)).toThrow("invalid response");
    expect(() => parseSignatureLookupResponse({ booking: { id: "booking-1" } })).toThrow("could not retrieve");
    expect(() => parseSignatureLookupResponse({ error: "Link expired" })).toThrow("Link expired");
  });
});

describe("parseSignatureActionResponse", () => {
  it("accepts only explicit success responses", () => {
    expect(() => parseSignatureActionResponse({ success: true }, "Request failed")).not.toThrow();
    expect(() => parseSignatureActionResponse({ success: false }, "Request failed")).toThrow("Request failed");
    expect(() => parseSignatureActionResponse({ error: "Already submitted" }, "Request failed")).toThrow("Already submitted");
  });
});
