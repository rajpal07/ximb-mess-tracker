"use client";

import { HeroUIProvider } from "@heroui/react";
import posthog from "posthog-js";
import type { CaptureResult } from "posthog-js";
import { PostHogProvider } from "posthog-js/react";

// Browser extension content scripts throw this rejection when they lose the
// connection to their own background page. It is not our code: the value is a
// plain string with no stack frames. Drop it so it stays out of error tracking.
const EXTENSION_REJECTION = "Object Not Found Matching Id";

function dropExtensionNoise(event: CaptureResult | null): CaptureResult | null {
  if (event?.event !== "$exception") {
    return event;
  }

  const exceptions = event.properties?.$exception_list;
  const isExtensionNoise =
    Array.isArray(exceptions) &&
    exceptions.some(
      (exception) =>
        typeof exception?.value === "string" &&
        exception.value.includes(EXTENSION_REJECTION),
    );

  return isExtensionNoise ? null : event;
}

if (typeof window !== "undefined") {
  posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY!, {
    api_host: window.location.origin + "/ingest",
    ui_host: "https://us.posthog.com",
    person_profiles: "identified_only",
    capture_pageview: false, // Capture manually in App Router
    capture_pageleave: true,
    before_send: dropExtensionNoise,
  });
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PostHogProvider client={posthog}>
      <HeroUIProvider>{children}</HeroUIProvider>
    </PostHogProvider>
  );
}
