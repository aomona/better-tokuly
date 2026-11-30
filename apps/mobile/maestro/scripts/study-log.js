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

// `me` with two subjects and study time logged on the days before today, one session a day.
const SCHOOL = "tokuly.school.v1";
const me = signUp("me");
const subject = (name, emoji, color) =>
  call(`${SCHOOL}.TimetableService/CreateSubject`, { name, emoji, color }, me.token).subject.id;
const math = subject("数学", "📐", "#4fc3ff");
const english = subject("英語", "🔤", "#ff8fb1");

const HOUR = 3600000;
const minutes = [90, 45, 0, 120, 30, 60, 75, 0, 50, 100];
for (let day = 1; day <= minutes.length; day++) {
  if (minutes[day - 1] === 0) continue;
  const end = Date.now() - day * 24 * HOUR;
  call(
    `${SCHOOL}.StudyService/LogStudySession`,
    {
      startedAt: new Date(end - minutes[day - 1] * 60000).toISOString(),
      endedAt: new Date(end).toISOString(),
      subjectId: day % 2 === 0 ? english : math,
      memo: day === 1 ? "ワーク p.30〜35" : "",
    },
    me.token,
  );
}

output.me = me.handle;
