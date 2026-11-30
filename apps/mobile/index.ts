// What the runtime lacks of the Intl API comes first: everything after may format with it.
import "#/lib/intl";
// The background location task is defined before anything else: the OS may start the
// app without a screen just to deliver fixes (Android headless JS, iOS relaunch).
import "#/features/map/background-report";
// So is the call push handler: a ringing call wakes a closed app the same way.
import "#/features/chat/calls/ring-in-background";
import "expo-router/entry";
