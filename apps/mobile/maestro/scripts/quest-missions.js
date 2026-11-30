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

// Missions are drawn per player and day, so the flow takes a new player whose draw holds
// one that a request can finish, and finishes it. (The day's reroll is a second chance.)
const claimBonus = (account) =>
  call("tokuly.wallet.v1.WalletService/ClaimDailyBonus", {}, account.token);
const postNote = (account) => {
  const rules = call("tokuly.notes.v1.NoteService/GetNoteRules", {}, account.token);
  call("tokuly.notes.v1.NoteService/AgreeToNoteRules", { version: rules.version }, account.token);
  call(
    "tokuly.notes.v1.NoteService/CreateNote",
    { text: "ミッションやるぞ〜！", visibility: "VISIBILITY_FRIENDS" },
    account.token,
  );
};
const addFriend = (account) => {
  const friend = signUp("fr");
  const sent = call(
    "tokuly.social.v1.FriendService/SendFriendRequest",
    { userId: account.id, source: "FRIEND_SOURCE_HANDLE" },
    friend.token,
  );
  call(
    "tokuly.social.v1.FriendService/RespondFriendRequest",
    { requestId: sent.request.id, accept: true },
    account.token,
  );
};
const RECIPES = {
  daily_bonus: claimBonus,
  note_1: postNote,
  add_friend: addFriend,
};

// A silent server offers only XP missions: a domain's missions appear once
// that domain has fed the quest rules. Wake the three domains this script can
// finish with a primer account, then draw the player the flow signs in as.
const primer = signUp("prime");
claimBonus(primer);
postNote(primer);
addFriend(primer);
const MISSIONS = "tokuly.quest.v1.MissionService";
const doable = (missions) => missions.daily.find((mission) => RECIPES[mission.key]);

// A reroll that finds nothing else that suits is refused as a precondition (the reason,
// NO_OTHER_MISSION, is only in the x-tokuly-error header, not in the body): the next new
// player draws again. The primer's events reach the quest rules through the worker, a
// moment later, so the players are tried for a while rather than all at once.
function reroll(missionId, token) {
  const response = http.post(`${SERVER}/api/${MISSIONS}/RerollMission`, {
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({ missionId }),
  });
  if (response.ok) return json(response.body).mission;
  if (response.status === 400 && json(response.body).code === "failed_precondition") {
    refused = response.body;
    return null;
  }
  throw new Error(`RerollMission: ${response.status} ${response.body}`);
}

let me;
let mission;
// The last refusal, for the failure below should no player draw a mission.
let refused = "";
const drawUntil = Date.now() + 60000;
while (!mission && Date.now() < drawUntil) {
  me = signUp("me");
  const drawn = call(`${MISSIONS}/ListMissions`, {}, me.token);
  mission = doable(drawn);
  if (!mission) {
    const swapped = reroll(drawn.daily[0].id, me.token);
    if (swapped && RECIPES[swapped.key]) mission = swapped;
  }
  // Maestro's scripts have no timers: a short pause before the next player.
  if (!mission) for (const until = Date.now() + 1000; Date.now() < until; );
}
if (!mission)
  throw new Error(`no new player drew a mission this script can finish (last refusal: ${refused})`);
RECIPES[mission.key](me);

// Progress is counted from the events the recipe caused, a moment later (later still on a
// slow machine): the flow starts once the server has the mission done.
const done = () =>
  call(`${MISSIONS}/ListMissions`, {}, me.token).daily.some(
    (drawn) => drawn.key === mission.key && drawn.state === "MISSION_STATE_COMPLETED",
  );
const deadline = Date.now() + 60000;
while (!done()) {
  if (Date.now() > deadline) throw new Error(`${mission.key} was not counted as done`);
  // Maestro's scripts have no timers: a short pause between asks.
  for (const until = Date.now() + 300; Date.now() < until; );
}
output.me = me.handle;
output.mission = mission.key;
