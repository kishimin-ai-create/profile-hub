/** What this needs of Playwright's `devices`, which each application brings itself. */
type Devices<Device> = Record<
  | "Desktop Chrome"
  | "Desktop Edge"
  | "Desktop Firefox"
  | "Desktop Safari"
  | "Pixel 7"
  | "iPhone 15",
  Device
>;

/**
 * The six browsers profile-hub supports, the same as Zipnami's. Every Playwright configuration
 * takes them from here, so that a video cannot show a browser that no test ran in.
 */
export const supportedBrowsers = <Device extends object>(devices: Devices<Device>) => [
  { name: "Google Chrome", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
  { name: "Microsoft Edge", use: { ...devices["Desktop Edge"], channel: "msedge" } },
  { name: "Firefox", use: { ...devices["Desktop Firefox"] } },
  { name: "Safari (WebKit)", use: { ...devices["Desktop Safari"] } },
  { name: "Android (Chrome)", use: { ...devices["Pixel 7"] } },
  { name: "iPhone (Safari)", use: { ...devices["iPhone 15"] } },
];
