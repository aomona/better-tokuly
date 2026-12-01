// Arranges state through the API (Connect RPC with JSON), the way the web's browser tests
// do. SERVER comes from the command line, PASSWORD from the flow. (Maestro scripts cannot
// import each other, so each one carries these two helpers.)
function call(method, body, token) {
  const headers = { "content-type": "application/json" };
  if (token) headers.authorization = `Bearer ${token}`;
  const response = http.post(`${SERVER}/api/${method}`, { headers, body: JSON.stringify(body) });
  if (!response.ok) throw new Error(`${method}: ${response.status} ${response.body}`);
  return json(response.body);
}

function signUp(prefix) {
  const handle = `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
  const response = call("tokuly.identity.v1.AuthService/SignUp", {
    email: `${handle}@e2e.tokuly.test`,
    password: PASSWORD,
    handle,
    displayName: `${prefix} ${handle.slice(-4)}`,
    birthdate: "2007-05-05",
    acceptTerms: true,
    client: { deviceId: `maestro-${handle}` },
  });
  return { handle, token: response.accessToken, id: response.me.user.id };
}

// `me` and a `friend` who planned karaoke for tomorrow evening at a place on the map, with `me`
// invited.
const me = signUp("me");
const friend = signUp("fr");
const sent = call(
  "tokuly.social.v1.FriendService/SendFriendRequest",
  { userId: me.id, source: "FRIEND_SOURCE_HANDLE" },
  friend.token,
);
call(
  "tokuly.social.v1.FriendService/RespondFriendRequest",
  { requestId: sent.request.id, accept: true },
  me.token,
);
const title = `e2e karaoke ${Date.now().toString(36)}`;
const tomorrow = new Date(Date.now() + 24 * 3600 * 1000);
tomorrow.setUTCHours(9, 0, 0, 0); // 18:00 in Tokyo
call(
  "tokuly.plans.v1.PlanService/CreatePlan",
  {
    title,
    emoji: "🎤",
    time: { startAt: tomorrow.toISOString(), timeZone: "Asia/Tokyo" },
    place: {
      name: "Shibuya station",
      address: "Shibuya, Tokyo",
      location: { lat: 35.658, lng: 139.7016 },
    },
    inviteeIds: [me.id],
  },
  friend.token,
);
// The friend is free right now (ひま), for their friends to see.
call(
  "tokuly.plans.v1.FreeService/SetFreeStatus",
  { window: "FREE_WINDOW_NOW", note: "カラオケ行きたい〜", audience: "FREE_AUDIENCE_FRIENDS" },
  friend.token,
);
// The friend asks which of three days next week suits (a date poll), and says ○ to the first.
const day = (ahead) =>
  new Date(Date.now() + 9 * 3600 * 1000 + ahead * 24 * 3600 * 1000).toISOString().slice(0, 10);
const pollTitle = `e2e poll ${Date.now().toString(36)}`;
const poll = call(
  "tokuly.plans.v1.PollService/CreatePoll",
  {
    title: pollTitle,
    description: "どの日がいい？",
    slots: [{ date: day(5) }, { date: day(6) }, { date: day(7) }],
    inviteeIds: [me.id],
    timeZone: "Asia/Tokyo",
  },
  friend.token,
).poll;
call(
  "tokuly.plans.v1.PollService/AnswerPoll",
  {
    pollId: poll.id,
    answers: poll.slots.map((slot, index) => ({
      slotId: slot.id,
      answer: ["POLL_ANSWER_YES", "POLL_ANSWER_MAYBE", "POLL_ANSWER_NO"][index],
    })),
    comment: "土曜がいいな",
  },
  friend.token,
);
output.me = me.handle;
output.pollTitle = pollTitle;
// Today on the account's clock: a candidate of the poll the flow makes, always on the calendar's first page.
output.today = day(0);
// The karaoke's day, and whether the calendar has to turn a page to show it.
output.planDay = day(1);
output.planNextPage = String(day(0).slice(0, 7) !== day(1).slice(0, 7));
output.friend = friend.handle;
output.title = title;
