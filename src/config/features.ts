import { API_MODE } from "@/data/api";

/** Portal features that only exist in the demo until their API part ships. */
export const FEATURES = {
  /** Sending and history move to Brevo in a later step. */
  notifications: API_MODE === "mock",
};
