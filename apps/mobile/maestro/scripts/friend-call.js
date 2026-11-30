// The friend's side of a call, through the API (Connect RPC with JSON): ACTION "answer" joins
// the call ringing in the conversation, "ring" calls the app's account. The token and the
// conversation come from chat-friends.js. The friend never connects to LiveKit: the server's
// call is what the app follows.
function call(method, body) {
  const response = http.post(`${SERVER}/api/${method}`, {
    headers: { "content-type": "application/json", authorization: `Bearer ${output.friendToken}` },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${method}: ${response.status} ${response.body}`);
  return json(response.body);
}

if (ACTION === "answer") {
  const { conversation } = call("tokuly.chat.v1.ConversationService/GetConversation", {
    conversationId: output.conversation,
  });
  if (!conversation.activeCallId) throw new Error("no call is ringing in the conversation");
  call("tokuly.chat.v1.CallService/JoinCall", { callId: conversation.activeCallId });
} else if (ACTION === "ring") {
  call("tokuly.chat.v1.CallService/StartCall", {
    conversationId: output.conversation,
    video: false,
  });
} else {
  throw new Error(`unknown ACTION ${ACTION}`);
}
