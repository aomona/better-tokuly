# tokuly-call-deadline

A local Expo module (autolinked from `apps/mobile/modules`, Android only) that
ends a call still ringing on the system's call screen when its ringing time is
up. The JS side is `src/platform/call-screen.android.ts`.

The ring has to end without the app's JavaScript, whose timers stop in the
background, and without the server, whose stop push may never arrive. The end
is posted on the process's main looper; Telecom keeps the process alive while
the call rings and ends the call itself if the process dies. It ends the call
the way CallKeep reports a missed one (`reportDisconnect(6)`), so the app does
not take it for a decline.
