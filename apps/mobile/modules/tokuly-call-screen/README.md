# tokuly-call-screen

The iOS call screen is CallKit. `TokulyCallScreenAppDelegateSubscriber` registers
PushKit when the app starts, reports each VoIP push to CallKit before JavaScript
or a network request runs, and publishes PushKit token changes to the app.
`TokulyCallScreenModule` exposes the current token and a native deadline so a
ring ends even after JavaScript is suspended. The JavaScript adapter is
`src/platform/call-screen.ios.ts`.
