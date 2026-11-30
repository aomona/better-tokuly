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

function signUp(prefix, name) {
  const handle = `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
  const response = call("tokuly.identity.v1.AuthService/SignUp", {
    email: `${handle}@e2e.tokuly.test`,
    password: PASSWORD,
    handle,
    displayName: name || `${prefix} ${handle.slice(-4)}`,
    birthdate: "2007-05-05",
    acceptTerms: true,
    client: { deviceId: `maestro-${handle}` },
  });
  return { handle, token: response.accessToken, id: response.me.user.id };
}

// `me` and four friends who are all friends with each other; each friend plays a round and
// picks `me` whenever `me` is shown (with four friends each, always), so `me` gets flames.
const me = signUp("me");
const friends = ["あおい", "ひなた", "そら", "りん"].map((name, index) =>
  signUp(`fl${index}`, name),
);
const everyone = [me, ...friends];
for (let a = 0; a < everyone.length; a++) {
  for (let b = a + 1; b < everyone.length; b++) {
    const sent = call(
      "tokuly.social.v1.FriendService/SendFriendRequest",
      { userId: everyone[b].id, source: "FRIEND_SOURCE_HANDLE" },
      everyone[a].token,
    );
    call(
      "tokuly.social.v1.FriendService/RespondFriendRequest",
      { requestId: sent.request.id, accept: true },
      everyone[b].token,
    );
  }
}

const POLLS = "tokuly.ask.v1.ComplimentService";
let flames = 0;
for (const friend of friends) {
  let round = call(`${POLLS}/GetRound`, {}, friend.token).round;
  for (let step = 0; step < 3 && round.state === "ROUND_STATE_ACTIVE" && round.poll; step++) {
    const shown = (round.poll.choices || []).some((user) => user.id === me.id);
    round = shown
      ? call(`${POLLS}/Vote`, { pollId: round.poll.id, userId: me.id }, friend.token).round
      : call(`${POLLS}/SkipPoll`, { pollId: round.poll.id }, friend.token).round;
    if (shown) flames++;
  }
}
if (flames === 0) throw new Error("nobody could pick me");

output.me = me.handle;
