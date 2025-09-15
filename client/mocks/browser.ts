import { setupWorker } from "msw/browser";
import { handlers } from "./handlers";

export const worker = setupWorker(...handlers);

export async function startMockServer() {
  if (typeof window === "undefined") return;
  // Avoid starting twice
  if ((window as any).__MSW_STARTED__) return;
  (window as any).__MSW_STARTED__ = true;
  await worker.start({ onUnhandledRequest: "bypass" });
}
