let landingPagePromise;

export function preloadLandingPage() {
  if (!landingPagePromise) {
    landingPagePromise = import("@/pages/Landing");
  }
  return landingPagePromise;
}
