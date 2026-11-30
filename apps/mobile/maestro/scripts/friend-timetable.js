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

// `me` without a timetable, and a friend (あおい) who shares hers with friends: a few
// subjects first and second period every day of the week, so today shows classes too.
const me = signUp("me");
const friend = signUp("ao", "あおい");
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

const SCHOOL = "tokuly.school.v1";
const pad = (value) => String(value).padStart(2, "0");
const dateIn = (days) => {
  const at = new Date(Date.now() + 9 * 3_600_000 + days * 86_400_000); // Asia/Tokyo, the accounts' zone
  return `${at.getUTCFullYear()}-${pad(at.getUTCMonth() + 1)}-${pad(at.getUTCDate())}`;
};
const WEEK = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"].map(
  (day) => `WEEKDAY_${day}`,
);
const subjects = [
  ["数学", "#4fc3ff"],
  ["英語", "#ffd23f"],
  ["国語", "#ff7a59"],
  ["理科", "#3ddc97"],
].map(
  ([name, color]) =>
    call(`${SCHOOL}.TimetableService/CreateSubject`, { name, color }, friend.token).subject,
);
const term = call(
  `${SCHOOL}.TimetableService/CreateTerm`,
  {
    name: "2学期",
    startDate: dateIn(-30),
    endDate: dateIn(60),
    layout: { preset: "LAYOUT_PRESET_HIGH_SCHOOL_6", weekdays: WEEK },
    observePublicHolidays: false,
    audience: "TIMETABLE_AUDIENCE_FRIENDS",
    current: true,
  },
  friend.token,
);
call(
  `${SCHOOL}.TimetableService/PutTimetableEntries`,
  {
    termId: term.term.id,
    entries: WEEK.flatMap((weekday, day) =>
      [1, 2, 3].map((period) => ({
        weekday,
        period,
        subjectId: subjects[(day + period) % subjects.length].id,
      })),
    ),
  },
  friend.token,
);

output.me = me.handle;
output.friend = friend.handle;
