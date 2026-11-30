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

// The friend answers the prompt `me` just made in the app (its newest).
const mine = call(
  "tokuly.ask.v1.PromptService/ListPrompts",
  { user: output.meId, page: { limit: 1 } },
  output.friendToken,
).prompts[0];
call(
  "tokuly.ask.v1.PromptService/RespondToPrompt",
  // Signed: with one friend, nobody could stay anonymous among them.
  { promptId: mine.id, text: "Like a cat!", signed: true },
  output.friendToken,
);
