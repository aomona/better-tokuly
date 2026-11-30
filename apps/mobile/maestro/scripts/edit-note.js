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

// `me` with a note of their own, just posted: it can be edited for an hour.
const me = signUp("me");
const rules = call("tokuly.notes.v1.NoteService/GetNoteRules", {}, me.token);
call("tokuly.notes.v1.NoteService/AgreeToNoteRules", { version: rules.version }, me.token);
const text = `Going to the library ${me.handle.slice(-4)}`;
call("tokuly.notes.v1.NoteService/CreateNote", { text, visibility: "VISIBILITY_PUBLIC" }, me.token);

output.me = me.handle;
output.note = text;
