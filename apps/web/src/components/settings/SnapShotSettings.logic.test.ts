import { expect, it } from "vite-plus/test";
import { DEFAULT_CLIENT_SETTINGS, type DesktopSnapShotState } from "@t3tools/contracts";

import {
  snapShotShortcutStatus,
  snapShotStatus,
  snapShotSetupButtonLabel,
  snapShotSetupComplete,
} from "./SnapShotSettings.logic";

it("hides macOS setup only while permissions and the shortcut are all in place", () => {
  const ready: DesktopSnapShotState = {
    mode: "direct",
    shortcut: DEFAULT_CLIENT_SETTINGS.snapShotShortcut,
    shortcutRegistered: true,
    shortcutMessage: null,
    message: null,
    macPermissions: { screenRecording: true, accessibility: true },
  };
  expect(snapShotSetupComplete(ready, true)).toBe(true);
  expect(snapShotSetupComplete({ ...ready, macPermissions: undefined }, true)).toBe(false);
  expect(snapShotSetupComplete({ ...ready, shortcutRegistered: false }, true)).toBe(false);
  const revoked = {
    ...ready,
    macPermissions: { screenRecording: true, accessibility: false },
    message: "Allow Accessibility in System Settings, then restart T3 Code.",
  };
  expect(snapShotSetupComplete(revoked, true)).toBe(false);
  expect(snapShotStatus(revoked, true)).toBe("Capture needs attention");
  expect(snapShotSetupButtonLabel(revoked)).toBe("Continue setup");
  expect(snapShotSetupComplete({ ...revoked, message: null }, false)).toBe(true);
  expect(
    snapShotSetupComplete(
      { ...ready, windows: true, macPermissions: undefined, shortcutRegistered: false },
      true,
    ),
  ).toBe(true);
});

it("reports a saved direct shortcut as ready without repeating the saved status", () => {
  const windowsSaved: DesktopSnapShotState = {
    mode: "direct",
    windows: true,
    shortcut: DEFAULT_CLIENT_SETTINGS.snapShotShortcut,
    shortcutRegistered: true,
    shortcutMessage: null,
    message: null,
  };
  expect(snapShotStatus(windowsSaved, true)).toBe("Ready to capture");
  expect(snapShotShortcutStatus(windowsSaved)).toBe("Shortcut saved.");
  expect(
    [snapShotStatus(windowsSaved, true), snapShotShortcutStatus(windowsSaved)].filter((status) =>
      status?.startsWith("Shortcut saved"),
    ),
  ).toHaveLength(1);

  const macSaved = { ...windowsSaved, windows: undefined };
  expect(snapShotStatus(macSaved, true)).toBe("Ready to capture");
  expect(snapShotShortcutStatus(macSaved)).toBe("Shortcut saved.");

  expect(snapShotStatus(windowsSaved, false)).toBe("Turn this on to set up snapshots.");
});

it("keeps portal and setup shortcut statuses as the single source while pending", () => {
  const portalSaved: DesktopSnapShotState = {
    mode: "portal",
    linuxBackend: "screenshot-portal",
    shortcut: {
      key: "2",
      metaKey: false,
      ctrlKey: true,
      shiftKey: true,
      altKey: false,
      modKey: false,
    },
    shortcutRegistered: true,
    shortcutLabel: "Ctrl+Shift+2",
    shortcutMessage: null,
    message: null,
  };
  expect(snapShotStatus(portalSaved, true)).toBe("Ready to capture");
  expect(snapShotShortcutStatus(portalSaved)).toBeNull();

  const portalWithoutLabel: DesktopSnapShotState = {
    ...portalSaved,
    shortcutLabel: undefined,
  };
  expect(snapShotStatus(portalWithoutLabel, true)).toBe("Shortcut saved");
  expect(snapShotShortcutStatus(portalWithoutLabel)).toBeNull();

  const portalPending: DesktopSnapShotState = {
    ...portalSaved,
    shortcutRegistered: false,
    shortcutPending: true,
  };
  expect(snapShotStatus(portalPending, true)).toBe("Waiting for shortcut permission");
  expect(snapShotShortcutStatus(portalPending)).toBe(
    "Approve the shortcut permission prompt to continue.",
  );
});
