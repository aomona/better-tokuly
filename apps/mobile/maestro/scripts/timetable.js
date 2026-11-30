// Arranges state through the API (Connect RPC with JSON). SERVER comes from the command line,
// PASSWORD from the flow. (Maestro scripts cannot import each other, so each one carries this.)
function call(method, body, token) {
  const headers = { "content-type": "application/json" };
  if (token) headers.authorization = `Bearer ${token}`;
  const response = http.post(`${SERVER}/api/${method}`, { headers, body: JSON.stringify(body) });
  if (!response.ok) throw new Error(`${method}: ${response.status} ${response.body}`);
  return json(response.body);
}

// A new account without a timetable: the flow makes one in the app.
const handle = `tt${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
call("tokuly.identity.v1.AuthService/SignUp", {
  email: `${handle}@e2e.tokuly.test`,
  password: PASSWORD,
  handle,
  displayName: `時間割 ${handle.slice(-4)}`,
  birthdate: "2009-05-05",
  acceptTerms: true,
  client: { deviceId: `maestro-${handle}` },
});
output.me = handle;
