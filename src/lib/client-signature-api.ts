export type SignatureBookingData = {
  id: string;
  client_name: string;
  client_phone: string;
  price: number;
  service_date: string;
  line_items: unknown[];
  location: string;
};

export type SignatureLookupResult =
  | { completed: true; reviewOnly: false; booking: null }
  | { completed: false; reviewOnly: true; booking: null }
  | { completed: false; reviewOnly: false; booking: SignatureBookingData };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const parseSignatureLookupResponse = (value: unknown): SignatureLookupResult => {
  if (!isRecord(value)) {
    throw new Error("The signature service returned an invalid response. Please try again later.");
  }
  if (typeof value.error === "string" && value.error.trim()) {
    throw new Error(value.error);
  }
  if (value.completed === true) {
    return { completed: true, reviewOnly: false, booking: null };
  }
  if (value.review_only === true) {
    return { completed: false, reviewOnly: true, booking: null };
  }

  const booking = value.booking;
  if (!isRecord(booking) || typeof booking.id !== "string" || typeof booking.client_name !== "string") {
    throw new Error("We could not retrieve the booking details for this signature link. Please contact Concept Cleaning Services.");
  }

  return {
    completed: false,
    reviewOnly: false,
    booking: {
      id: booking.id,
      client_name: booking.client_name,
      client_phone: typeof booking.client_phone === "string" ? booking.client_phone : "",
      price: typeof booking.price === "number" ? booking.price : Number(booking.price) || 0,
      service_date: typeof booking.service_date === "string" ? booking.service_date : "",
      line_items: Array.isArray(booking.line_items) ? booking.line_items : [],
      location: typeof booking.location === "string" ? booking.location : "",
    },
  };
};

export const parseSignatureActionResponse = (value: unknown, fallbackMessage: string): void => {
  if (!isRecord(value)) {
    throw new Error(fallbackMessage);
  }
  if (typeof value.error === "string" && value.error.trim()) {
    throw new Error(value.error);
  }
  if (value.success !== true) {
    throw new Error(fallbackMessage);
  }
};

export const readSignatureJson = async (response: Response, fallbackMessage: string): Promise<unknown> => {
  try {
    return await response.json();
  } catch {
    throw new Error(fallbackMessage);
  }
};

export const signatureErrorMessage = (error: unknown, fallbackMessage: string): string =>
  error instanceof Error && error.message ? error.message : fallbackMessage;
