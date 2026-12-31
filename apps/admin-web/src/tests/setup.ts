import "@testing-library/jest-dom/vitest";
import "@profile-hub/config/property";
import { vi } from "vitest";

// jsdom has no layout to scroll, and the router scrolls after every change of the screen.
vi.stubGlobal("scrollTo", () => undefined);
