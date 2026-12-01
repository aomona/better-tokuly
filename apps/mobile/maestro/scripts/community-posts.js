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

// `me`, a member of an owner's public community with one thread in its first channel, and
// with the store's first free stamp pack in the picker.
const me = signUp("me");
const owner = signUp("ow");
const suffix = `${Date.now().toString(36).slice(-5)}${Math.floor(Math.random() * 1000)}`;
const COMMUNITY = "tokuly.community.v1";
const created = call(
  `${COMMUNITY}.CommunityService/CreateCommunity`,
  {
    name: `写真部 ${suffix}`,
    handle: `e2e_${suffix}`,
    description: "Maestro のテスト用コミュニティ",
    category: "COMMUNITY_CATEGORY_CLUB",
    visibility: "COMMUNITY_VISIBILITY_PUBLIC",
  },
  owner.token,
);
const channels = call(
  `${COMMUNITY}.CommunityBoardService/ListChannels`,
  { communityId: created.community.id },
  owner.token,
);
const thread = call(
  `${COMMUNITY}.CommunityBoardService/CreateThread`,
  {
    channelId: channels.channels[0].id,
    title: `今日の一枚 ${suffix}`,
    body: "撮った写真を貼ってね！",
  },
  owner.token,
);
call(
  `${COMMUNITY}.CommunityService/JoinCommunity`,
  { communityId: created.community.id },
  me.token,
);

const home = call("tokuly.stamp.v1.StampStoreService/GetStoreHome", {}, me.token);
const free = home.featured.filter((pack) => !pack.price)[0];
if (!free) throw new Error("no free featured pack in the store");
call("tokuly.stamp.v1.StampLibraryService/InstallPack", { packId: free.id }, me.token);
const pack = call("tokuly.stamp.v1.StampStoreService/GetPack", { packId: free.id }, me.token).pack;

output.me = me.handle;
output.handle = created.community.handle;
output.thread = thread.thread.shortId;
output.packId = free.id;
output.stampId = pack.stamps[0].stampRef.id;
