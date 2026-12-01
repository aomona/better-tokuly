# GENERATED — do not edit by hand.
# Source: sdk/catalog/rpcs.json (descriptor sha256 42e2621cf38ffe1ee17df22abe130112efcfddefbd931aa94551f751dbf63f5d).
# Regenerate: python3 tools/generate.py (services=123 methods=1156).

# Thin wrappers: tokuly-<service-kebab>-<method-kebab> [--body JSON] [flags...].
# Unary wrappers call tokuly-rpc; server-streaming wrappers call tokuly-rpc-stream.
# Full Service/Method names are embedded so users never hand-write them.
function tokuly-admin-v1-announcement-service-create-announcement --description 'tokuly.admin.v1.AnnouncementService/CreateAnnouncement (unary)'
    tokuly-rpc tokuly.admin.v1.AnnouncementService CreateAnnouncement $argv
end
function tokuly-admin-v1-announcement-service-delete-announcement --description 'tokuly.admin.v1.AnnouncementService/DeleteAnnouncement (unary)'
    tokuly-rpc tokuly.admin.v1.AnnouncementService DeleteAnnouncement $argv
end
function tokuly-admin-v1-announcement-service-get-announcement --description 'tokuly.admin.v1.AnnouncementService/GetAnnouncement (unary)'
    tokuly-rpc tokuly.admin.v1.AnnouncementService GetAnnouncement $argv
end
function tokuly-admin-v1-announcement-service-get-managed-announcement --description 'tokuly.admin.v1.AnnouncementService/GetManagedAnnouncement (unary)'
    tokuly-rpc tokuly.admin.v1.AnnouncementService GetManagedAnnouncement $argv
end
function tokuly-admin-v1-announcement-service-list-announcements --description 'tokuly.admin.v1.AnnouncementService/ListAnnouncements (unary)'
    tokuly-rpc tokuly.admin.v1.AnnouncementService ListAnnouncements $argv
end
function tokuly-admin-v1-announcement-service-list-managed-announcements --description 'tokuly.admin.v1.AnnouncementService/ListManagedAnnouncements (unary)'
    tokuly-rpc tokuly.admin.v1.AnnouncementService ListManagedAnnouncements $argv
end
function tokuly-admin-v1-announcement-service-publish-announcement --description 'tokuly.admin.v1.AnnouncementService/PublishAnnouncement (unary)'
    tokuly-rpc tokuly.admin.v1.AnnouncementService PublishAnnouncement $argv
end
function tokuly-admin-v1-announcement-service-unpublish-announcement --description 'tokuly.admin.v1.AnnouncementService/UnpublishAnnouncement (unary)'
    tokuly-rpc tokuly.admin.v1.AnnouncementService UnpublishAnnouncement $argv
end
function tokuly-admin-v1-announcement-service-update-announcement --description 'tokuly.admin.v1.AnnouncementService/UpdateAnnouncement (unary)'
    tokuly-rpc tokuly.admin.v1.AnnouncementService UpdateAnnouncement $argv
end
function tokuly-admin-v1-feature-flag-service-create-flag --description 'tokuly.admin.v1.FeatureFlagService/CreateFlag (unary)'
    tokuly-rpc tokuly.admin.v1.FeatureFlagService CreateFlag $argv
end
function tokuly-admin-v1-feature-flag-service-delete-flag --description 'tokuly.admin.v1.FeatureFlagService/DeleteFlag (unary)'
    tokuly-rpc tokuly.admin.v1.FeatureFlagService DeleteFlag $argv
end
function tokuly-admin-v1-feature-flag-service-evaluate-flags --description 'tokuly.admin.v1.FeatureFlagService/EvaluateFlags (unary)'
    tokuly-rpc tokuly.admin.v1.FeatureFlagService EvaluateFlags $argv
end
function tokuly-admin-v1-feature-flag-service-list-flags --description 'tokuly.admin.v1.FeatureFlagService/ListFlags (unary)'
    tokuly-rpc tokuly.admin.v1.FeatureFlagService ListFlags $argv
end
function tokuly-admin-v1-feature-flag-service-update-flag --description 'tokuly.admin.v1.FeatureFlagService/UpdateFlag (unary)'
    tokuly-rpc tokuly.admin.v1.FeatureFlagService UpdateFlag $argv
end
function tokuly-admin-v1-moderation-service-add-case-note --description 'tokuly.admin.v1.ModerationService/AddCaseNote (unary)'
    tokuly-rpc tokuly.admin.v1.ModerationService AddCaseNote $argv
end
function tokuly-admin-v1-moderation-service-assign-case --description 'tokuly.admin.v1.ModerationService/AssignCase (unary)'
    tokuly-rpc tokuly.admin.v1.ModerationService AssignCase $argv
end
function tokuly-admin-v1-moderation-service-get-case --description 'tokuly.admin.v1.ModerationService/GetCase (unary)'
    tokuly-rpc tokuly.admin.v1.ModerationService GetCase $argv
end
function tokuly-admin-v1-moderation-service-get-reported-profile --description 'tokuly.admin.v1.ModerationService/GetReportedProfile (unary)'
    tokuly-rpc tokuly.admin.v1.ModerationService GetReportedProfile $argv
end
function tokuly-admin-v1-moderation-service-list-case-reports --description 'tokuly.admin.v1.ModerationService/ListCaseReports (unary)'
    tokuly-rpc tokuly.admin.v1.ModerationService ListCaseReports $argv
end
function tokuly-admin-v1-moderation-service-list-cases --description 'tokuly.admin.v1.ModerationService/ListCases (unary)'
    tokuly-rpc tokuly.admin.v1.ModerationService ListCases $argv
end
function tokuly-admin-v1-moderation-service-list-moderation-actions --description 'tokuly.admin.v1.ModerationService/ListModerationActions (unary)'
    tokuly-rpc tokuly.admin.v1.ModerationService ListModerationActions $argv
end
function tokuly-admin-v1-moderation-service-reopen-case --description 'tokuly.admin.v1.ModerationService/ReopenCase (unary)'
    tokuly-rpc tokuly.admin.v1.ModerationService ReopenCase $argv
end
function tokuly-admin-v1-moderation-service-resolve-case --description 'tokuly.admin.v1.ModerationService/ResolveCase (unary)'
    tokuly-rpc tokuly.admin.v1.ModerationService ResolveCase $argv
end
function tokuly-admin-v1-moderation-service-takedown-content --description 'tokuly.admin.v1.ModerationService/TakedownContent (unary)'
    tokuly-rpc tokuly.admin.v1.ModerationService TakedownContent $argv
end
function tokuly-admin-v1-server-settings-service-export-server-settings --description 'tokuly.admin.v1.ServerSettingsService/ExportServerSettings (unary)'
    tokuly-rpc tokuly.admin.v1.ServerSettingsService ExportServerSettings $argv
end
function tokuly-admin-v1-server-settings-service-list-server-setting-changes --description 'tokuly.admin.v1.ServerSettingsService/ListServerSettingChanges (unary)'
    tokuly-rpc tokuly.admin.v1.ServerSettingsService ListServerSettingChanges $argv
end
function tokuly-admin-v1-server-settings-service-list-server-settings --description 'tokuly.admin.v1.ServerSettingsService/ListServerSettings (unary)'
    tokuly-rpc tokuly.admin.v1.ServerSettingsService ListServerSettings $argv
end
function tokuly-admin-v1-server-settings-service-update-server-setting --description 'tokuly.admin.v1.ServerSettingsService/UpdateServerSetting (unary)'
    tokuly-rpc tokuly.admin.v1.ServerSettingsService UpdateServerSetting $argv
end
function tokuly-admin-v1-system-service-get-server-stats --description 'tokuly.admin.v1.SystemService/GetServerStats (unary)'
    tokuly-rpc tokuly.admin.v1.SystemService GetServerStats $argv
end
function tokuly-admin-v1-system-service-list-audit-log --description 'tokuly.admin.v1.SystemService/ListAuditLog (unary)'
    tokuly-rpc tokuly.admin.v1.SystemService ListAuditLog $argv
end
function tokuly-admin-v1-system-service-list-dead-letters --description 'tokuly.admin.v1.SystemService/ListDeadLetters (unary)'
    tokuly-rpc tokuly.admin.v1.SystemService ListDeadLetters $argv
end
function tokuly-admin-v1-system-service-redrive-dead-letters --description 'tokuly.admin.v1.SystemService/RedriveDeadLetters (unary)'
    tokuly-rpc tokuly.admin.v1.SystemService RedriveDeadLetters $argv
end
function tokuly-admin-v1-user-admin-service-get-user --description 'tokuly.admin.v1.UserAdminService/GetUser (unary)'
    tokuly-rpc tokuly.admin.v1.UserAdminService GetUser $argv
end
function tokuly-admin-v1-user-admin-service-revoke-user-sessions --description 'tokuly.admin.v1.UserAdminService/RevokeUserSessions (unary)'
    tokuly-rpc tokuly.admin.v1.UserAdminService RevokeUserSessions $argv
end
function tokuly-admin-v1-user-admin-service-search-users --description 'tokuly.admin.v1.UserAdminService/SearchUsers (unary)'
    tokuly-rpc tokuly.admin.v1.UserAdminService SearchUsers $argv
end
function tokuly-admin-v1-user-admin-service-set-user-roles --description 'tokuly.admin.v1.UserAdminService/SetUserRoles (unary)'
    tokuly-rpc tokuly.admin.v1.UserAdminService SetUserRoles $argv
end
function tokuly-admin-v1-user-admin-service-set-user-verified --description 'tokuly.admin.v1.UserAdminService/SetUserVerified (unary)'
    tokuly-rpc tokuly.admin.v1.UserAdminService SetUserVerified $argv
end
function tokuly-admin-v1-user-admin-service-suspend-user --description 'tokuly.admin.v1.UserAdminService/SuspendUser (unary)'
    tokuly-rpc tokuly.admin.v1.UserAdminService SuspendUser $argv
end
function tokuly-admin-v1-user-admin-service-unsuspend-user --description 'tokuly.admin.v1.UserAdminService/UnsuspendUser (unary)'
    tokuly-rpc tokuly.admin.v1.UserAdminService UnsuspendUser $argv
end
function tokuly-admin-v1-user-admin-service-warn-user --description 'tokuly.admin.v1.UserAdminService/WarnUser (unary)'
    tokuly-rpc tokuly.admin.v1.UserAdminService WarnUser $argv
end
function tokuly-ask-v1-ask-moderation-service-add-poll-question --description 'tokuly.ask.v1.AskModerationService/AddPollQuestion (unary)'
    tokuly-rpc tokuly.ask.v1.AskModerationService AddPollQuestion $argv
end
function tokuly-ask-v1-ask-moderation-service-inspect-flame --description 'tokuly.ask.v1.AskModerationService/InspectFlame (unary)'
    tokuly-rpc tokuly.ask.v1.AskModerationService InspectFlame $argv
end
function tokuly-ask-v1-ask-moderation-service-inspect-prompt-response --description 'tokuly.ask.v1.AskModerationService/InspectPromptResponse (unary)'
    tokuly-rpc tokuly.ask.v1.AskModerationService InspectPromptResponse $argv
end
function tokuly-ask-v1-ask-moderation-service-inspect-question --description 'tokuly.ask.v1.AskModerationService/InspectQuestion (unary)'
    tokuly-rpc tokuly.ask.v1.AskModerationService InspectQuestion $argv
end
function tokuly-ask-v1-ask-moderation-service-list-poll-questions --description 'tokuly.ask.v1.AskModerationService/ListPollQuestions (unary)'
    tokuly-rpc tokuly.ask.v1.AskModerationService ListPollQuestions $argv
end
function tokuly-ask-v1-ask-moderation-service-set-poll-question-enabled --description 'tokuly.ask.v1.AskModerationService/SetPollQuestionEnabled (unary)'
    tokuly-rpc tokuly.ask.v1.AskModerationService SetPollQuestionEnabled $argv
end
function tokuly-ask-v1-compliment-service-buy-hint --description 'tokuly.ask.v1.ComplimentService/BuyHint (unary)'
    tokuly-rpc tokuly.ask.v1.ComplimentService BuyHint $argv
end
function tokuly-ask-v1-compliment-service-get-flame-summary --description 'tokuly.ask.v1.ComplimentService/GetFlameSummary (unary)'
    tokuly-rpc tokuly.ask.v1.ComplimentService GetFlameSummary $argv
end
function tokuly-ask-v1-compliment-service-get-round --description 'tokuly.ask.v1.ComplimentService/GetRound (unary)'
    tokuly-rpc tokuly.ask.v1.ComplimentService GetRound $argv
end
function tokuly-ask-v1-compliment-service-get-top-flames --description 'tokuly.ask.v1.ComplimentService/GetTopFlames (unary)'
    tokuly-rpc tokuly.ask.v1.ComplimentService GetTopFlames $argv
end
function tokuly-ask-v1-compliment-service-list-flames --description 'tokuly.ask.v1.ComplimentService/ListFlames (unary)'
    tokuly-rpc tokuly.ask.v1.ComplimentService ListFlames $argv
end
function tokuly-ask-v1-compliment-service-mark-flames-seen --description 'tokuly.ask.v1.ComplimentService/MarkFlamesSeen (unary)'
    tokuly-rpc tokuly.ask.v1.ComplimentService MarkFlamesSeen $argv
end
function tokuly-ask-v1-compliment-service-shuffle-poll --description 'tokuly.ask.v1.ComplimentService/ShufflePoll (unary)'
    tokuly-rpc tokuly.ask.v1.ComplimentService ShufflePoll $argv
end
function tokuly-ask-v1-compliment-service-skip-poll --description 'tokuly.ask.v1.ComplimentService/SkipPoll (unary)'
    tokuly-rpc tokuly.ask.v1.ComplimentService SkipPoll $argv
end
function tokuly-ask-v1-compliment-service-vote --description 'tokuly.ask.v1.ComplimentService/Vote (unary)'
    tokuly-rpc tokuly.ask.v1.ComplimentService Vote $argv
end
function tokuly-ask-v1-prompt-service-close-prompt --description 'tokuly.ask.v1.PromptService/ClosePrompt (unary)'
    tokuly-rpc tokuly.ask.v1.PromptService ClosePrompt $argv
end
function tokuly-ask-v1-prompt-service-create-prompt --description 'tokuly.ask.v1.PromptService/CreatePrompt (unary)'
    tokuly-rpc tokuly.ask.v1.PromptService CreatePrompt $argv
end
function tokuly-ask-v1-prompt-service-delete-prompt --description 'tokuly.ask.v1.PromptService/DeletePrompt (unary)'
    tokuly-rpc tokuly.ask.v1.PromptService DeletePrompt $argv
end
function tokuly-ask-v1-prompt-service-delete-response --description 'tokuly.ask.v1.PromptService/DeleteResponse (unary)'
    tokuly-rpc tokuly.ask.v1.PromptService DeleteResponse $argv
end
function tokuly-ask-v1-prompt-service-get-prompt --description 'tokuly.ask.v1.PromptService/GetPrompt (unary)'
    tokuly-rpc tokuly.ask.v1.PromptService GetPrompt $argv
end
function tokuly-ask-v1-prompt-service-list-friend-prompts --description 'tokuly.ask.v1.PromptService/ListFriendPrompts (unary)'
    tokuly-rpc tokuly.ask.v1.PromptService ListFriendPrompts $argv
end
function tokuly-ask-v1-prompt-service-list-prompt-responses --description 'tokuly.ask.v1.PromptService/ListPromptResponses (unary)'
    tokuly-rpc tokuly.ask.v1.PromptService ListPromptResponses $argv
end
function tokuly-ask-v1-prompt-service-list-prompts --description 'tokuly.ask.v1.PromptService/ListPrompts (unary)'
    tokuly-rpc tokuly.ask.v1.PromptService ListPrompts $argv
end
function tokuly-ask-v1-prompt-service-list-published-responses --description 'tokuly.ask.v1.PromptService/ListPublishedResponses (unary)'
    tokuly-rpc tokuly.ask.v1.PromptService ListPublishedResponses $argv
end
function tokuly-ask-v1-prompt-service-release-response --description 'tokuly.ask.v1.PromptService/ReleaseResponse (unary)'
    tokuly-rpc tokuly.ask.v1.PromptService ReleaseResponse $argv
end
function tokuly-ask-v1-prompt-service-respond-to-prompt --description 'tokuly.ask.v1.PromptService/RespondToPrompt (unary)'
    tokuly-rpc tokuly.ask.v1.PromptService RespondToPrompt $argv
end
function tokuly-ask-v1-prompt-service-set-response-published --description 'tokuly.ask.v1.PromptService/SetResponsePublished (unary)'
    tokuly-rpc tokuly.ask.v1.PromptService SetResponsePublished $argv
end
function tokuly-ask-v1-question-box-service-answer-question --description 'tokuly.ask.v1.QuestionBoxService/AnswerQuestion (unary)'
    tokuly-rpc tokuly.ask.v1.QuestionBoxService AnswerQuestion $argv
end
function tokuly-ask-v1-question-box-service-ask-question --description 'tokuly.ask.v1.QuestionBoxService/AskQuestion (unary)'
    tokuly-rpc tokuly.ask.v1.QuestionBoxService AskQuestion $argv
end
function tokuly-ask-v1-question-box-service-block-sender --description 'tokuly.ask.v1.QuestionBoxService/BlockSender (unary)'
    tokuly-rpc tokuly.ask.v1.QuestionBoxService BlockSender $argv
end
function tokuly-ask-v1-question-box-service-delete-answer --description 'tokuly.ask.v1.QuestionBoxService/DeleteAnswer (unary)'
    tokuly-rpc tokuly.ask.v1.QuestionBoxService DeleteAnswer $argv
end
function tokuly-ask-v1-question-box-service-delete-question --description 'tokuly.ask.v1.QuestionBoxService/DeleteQuestion (unary)'
    tokuly-rpc tokuly.ask.v1.QuestionBoxService DeleteQuestion $argv
end
function tokuly-ask-v1-question-box-service-get-box --description 'tokuly.ask.v1.QuestionBoxService/GetBox (unary)'
    tokuly-rpc tokuly.ask.v1.QuestionBoxService GetBox $argv
end
function tokuly-ask-v1-question-box-service-get-inbox-counts --description 'tokuly.ask.v1.QuestionBoxService/GetInboxCounts (unary)'
    tokuly-rpc tokuly.ask.v1.QuestionBoxService GetInboxCounts $argv
end
function tokuly-ask-v1-question-box-service-get-question --description 'tokuly.ask.v1.QuestionBoxService/GetQuestion (unary)'
    tokuly-rpc tokuly.ask.v1.QuestionBoxService GetQuestion $argv
end
function tokuly-ask-v1-question-box-service-get-settings --description 'tokuly.ask.v1.QuestionBoxService/GetSettings (unary)'
    tokuly-rpc tokuly.ask.v1.QuestionBoxService GetSettings $argv
end
function tokuly-ask-v1-question-box-service-list-answers --description 'tokuly.ask.v1.QuestionBoxService/ListAnswers (unary)'
    tokuly-rpc tokuly.ask.v1.QuestionBoxService ListAnswers $argv
end
function tokuly-ask-v1-question-box-service-list-asked-questions --description 'tokuly.ask.v1.QuestionBoxService/ListAskedQuestions (unary)'
    tokuly-rpc tokuly.ask.v1.QuestionBoxService ListAskedQuestions $argv
end
function tokuly-ask-v1-question-box-service-list-inbox --description 'tokuly.ask.v1.QuestionBoxService/ListInbox (unary)'
    tokuly-rpc tokuly.ask.v1.QuestionBoxService ListInbox $argv
end
function tokuly-ask-v1-question-box-service-list-sender-blocks --description 'tokuly.ask.v1.QuestionBoxService/ListSenderBlocks (unary)'
    tokuly-rpc tokuly.ask.v1.QuestionBoxService ListSenderBlocks $argv
end
function tokuly-ask-v1-question-box-service-mark-questions-read --description 'tokuly.ask.v1.QuestionBoxService/MarkQuestionsRead (unary)'
    tokuly-rpc tokuly.ask.v1.QuestionBoxService MarkQuestionsRead $argv
end
function tokuly-ask-v1-question-box-service-move-question --description 'tokuly.ask.v1.QuestionBoxService/MoveQuestion (unary)'
    tokuly-rpc tokuly.ask.v1.QuestionBoxService MoveQuestion $argv
end
function tokuly-ask-v1-question-box-service-unblock-sender --description 'tokuly.ask.v1.QuestionBoxService/UnblockSender (unary)'
    tokuly-rpc tokuly.ask.v1.QuestionBoxService UnblockSender $argv
end
function tokuly-ask-v1-question-box-service-update-answer --description 'tokuly.ask.v1.QuestionBoxService/UpdateAnswer (unary)'
    tokuly-rpc tokuly.ask.v1.QuestionBoxService UpdateAnswer $argv
end
function tokuly-ask-v1-question-box-service-update-settings --description 'tokuly.ask.v1.QuestionBoxService/UpdateSettings (unary)'
    tokuly-rpc tokuly.ask.v1.QuestionBoxService UpdateSettings $argv
end
function tokuly-ask-v1-question-box-service-withdraw-question --description 'tokuly.ask.v1.QuestionBoxService/WithdrawQuestion (unary)'
    tokuly-rpc tokuly.ask.v1.QuestionBoxService WithdrawQuestion $argv
end
function tokuly-chat-v1-assist-admin-service-get-assist-instance --description 'tokuly.chat.v1.AssistAdminService/GetAssistInstance (unary)'
    tokuly-rpc tokuly.chat.v1.AssistAdminService GetAssistInstance $argv
end
function tokuly-chat-v1-assist-admin-service-set-default-assist-provider --description 'tokuly.chat.v1.AssistAdminService/SetDefaultAssistProvider (unary)'
    tokuly-rpc tokuly.chat.v1.AssistAdminService SetDefaultAssistProvider $argv
end
function tokuly-chat-v1-assist-admin-service-update-assist-provider --description 'tokuly.chat.v1.AssistAdminService/UpdateAssistProvider (unary)'
    tokuly-rpc tokuly.chat.v1.AssistAdminService UpdateAssistProvider $argv
end
function tokuly-chat-v1-assist-service-choose-assist-provider --description 'tokuly.chat.v1.AssistService/ChooseAssistProvider (unary)'
    tokuly-rpc tokuly.chat.v1.AssistService ChooseAssistProvider $argv
end
function tokuly-chat-v1-assist-service-get-assist-settings --description 'tokuly.chat.v1.AssistService/GetAssistSettings (unary)'
    tokuly-rpc tokuly.chat.v1.AssistService GetAssistSettings $argv
end
function tokuly-chat-v1-assist-service-open-bot-conversation --description 'tokuly.chat.v1.AssistService/OpenBotConversation (unary)'
    tokuly-rpc tokuly.chat.v1.AssistService OpenBotConversation $argv
end
function tokuly-chat-v1-assist-service-remove-own-api-key --description 'tokuly.chat.v1.AssistService/RemoveOwnApiKey (unary)'
    tokuly-rpc tokuly.chat.v1.AssistService RemoveOwnApiKey $argv
end
function tokuly-chat-v1-assist-service-rewrite-draft --description 'tokuly.chat.v1.AssistService/RewriteDraft (unary)'
    tokuly-rpc tokuly.chat.v1.AssistService RewriteDraft $argv
end
function tokuly-chat-v1-assist-service-set-ai-message-consent --description 'tokuly.chat.v1.AssistService/SetAiMessageConsent (unary)'
    tokuly-rpc tokuly.chat.v1.AssistService SetAiMessageConsent $argv
end
function tokuly-chat-v1-assist-service-set-bot-enabled --description 'tokuly.chat.v1.AssistService/SetBotEnabled (unary)'
    tokuly-rpc tokuly.chat.v1.AssistService SetBotEnabled $argv
end
function tokuly-chat-v1-assist-service-set-bot-tool-allowed --description 'tokuly.chat.v1.AssistService/SetBotToolAllowed (unary)'
    tokuly-rpc tokuly.chat.v1.AssistService SetBotToolAllowed $argv
end
function tokuly-chat-v1-assist-service-set-own-api-key --description 'tokuly.chat.v1.AssistService/SetOwnApiKey (unary)'
    tokuly-rpc tokuly.chat.v1.AssistService SetOwnApiKey $argv
end
function tokuly-chat-v1-assist-service-suggest-replies --description 'tokuly.chat.v1.AssistService/SuggestReplies (unary)'
    tokuly-rpc tokuly.chat.v1.AssistService SuggestReplies $argv
end
function tokuly-chat-v1-assist-service-translate-message --description 'tokuly.chat.v1.AssistService/TranslateMessage (unary)'
    tokuly-rpc tokuly.chat.v1.AssistService TranslateMessage $argv
end
function tokuly-chat-v1-call-service-decline-call --description 'tokuly.chat.v1.CallService/DeclineCall (unary)'
    tokuly-rpc tokuly.chat.v1.CallService DeclineCall $argv
end
function tokuly-chat-v1-call-service-get-call --description 'tokuly.chat.v1.CallService/GetCall (unary)'
    tokuly-rpc tokuly.chat.v1.CallService GetCall $argv
end
function tokuly-chat-v1-call-service-join-call --description 'tokuly.chat.v1.CallService/JoinCall (unary)'
    tokuly-rpc tokuly.chat.v1.CallService JoinCall $argv
end
function tokuly-chat-v1-call-service-leave-call --description 'tokuly.chat.v1.CallService/LeaveCall (unary)'
    tokuly-rpc tokuly.chat.v1.CallService LeaveCall $argv
end
function tokuly-chat-v1-call-service-list-calls --description 'tokuly.chat.v1.CallService/ListCalls (unary)'
    tokuly-rpc tokuly.chat.v1.CallService ListCalls $argv
end
function tokuly-chat-v1-call-service-start-call --description 'tokuly.chat.v1.CallService/StartCall (unary)'
    tokuly-rpc tokuly.chat.v1.CallService StartCall $argv
end
function tokuly-chat-v1-conversation-service-add-members --description 'tokuly.chat.v1.ConversationService/AddMembers (unary)'
    tokuly-rpc tokuly.chat.v1.ConversationService AddMembers $argv
end
function tokuly-chat-v1-conversation-service-create-group --description 'tokuly.chat.v1.ConversationService/CreateGroup (unary)'
    tokuly-rpc tokuly.chat.v1.ConversationService CreateGroup $argv
end
function tokuly-chat-v1-conversation-service-get-capabilities --description 'tokuly.chat.v1.ConversationService/GetCapabilities (unary)'
    tokuly-rpc tokuly.chat.v1.ConversationService GetCapabilities $argv
end
function tokuly-chat-v1-conversation-service-get-conversation --description 'tokuly.chat.v1.ConversationService/GetConversation (unary)'
    tokuly-rpc tokuly.chat.v1.ConversationService GetConversation $argv
end
function tokuly-chat-v1-conversation-service-get-unread-counts --description 'tokuly.chat.v1.ConversationService/GetUnreadCounts (unary)'
    tokuly-rpc tokuly.chat.v1.ConversationService GetUnreadCounts $argv
end
function tokuly-chat-v1-conversation-service-hide-conversation --description 'tokuly.chat.v1.ConversationService/HideConversation (unary)'
    tokuly-rpc tokuly.chat.v1.ConversationService HideConversation $argv
end
function tokuly-chat-v1-conversation-service-leave-conversation --description 'tokuly.chat.v1.ConversationService/LeaveConversation (unary)'
    tokuly-rpc tokuly.chat.v1.ConversationService LeaveConversation $argv
end
function tokuly-chat-v1-conversation-service-list-conversations --description 'tokuly.chat.v1.ConversationService/ListConversations (unary)'
    tokuly-rpc tokuly.chat.v1.ConversationService ListConversations $argv
end
function tokuly-chat-v1-conversation-service-list-members --description 'tokuly.chat.v1.ConversationService/ListMembers (unary)'
    tokuly-rpc tokuly.chat.v1.ConversationService ListMembers $argv
end
function tokuly-chat-v1-conversation-service-mark-read --description 'tokuly.chat.v1.ConversationService/MarkRead (unary)'
    tokuly-rpc tokuly.chat.v1.ConversationService MarkRead $argv
end
function tokuly-chat-v1-conversation-service-open-direct --description 'tokuly.chat.v1.ConversationService/OpenDirect (unary)'
    tokuly-rpc tokuly.chat.v1.ConversationService OpenDirect $argv
end
function tokuly-chat-v1-conversation-service-remove-member --description 'tokuly.chat.v1.ConversationService/RemoveMember (unary)'
    tokuly-rpc tokuly.chat.v1.ConversationService RemoveMember $argv
end
function tokuly-chat-v1-conversation-service-respond-to-request --description 'tokuly.chat.v1.ConversationService/RespondToRequest (unary)'
    tokuly-rpc tokuly.chat.v1.ConversationService RespondToRequest $argv
end
function tokuly-chat-v1-conversation-service-set-member-role --description 'tokuly.chat.v1.ConversationService/SetMemberRole (unary)'
    tokuly-rpc tokuly.chat.v1.ConversationService SetMemberRole $argv
end
function tokuly-chat-v1-conversation-service-update-group --description 'tokuly.chat.v1.ConversationService/UpdateGroup (unary)'
    tokuly-rpc tokuly.chat.v1.ConversationService UpdateGroup $argv
end
function tokuly-chat-v1-conversation-service-update-preferences --description 'tokuly.chat.v1.ConversationService/UpdatePreferences (unary)'
    tokuly-rpc tokuly.chat.v1.ConversationService UpdatePreferences $argv
end
function tokuly-chat-v1-message-service-add-reaction --description 'tokuly.chat.v1.MessageService/AddReaction (unary)'
    tokuly-rpc tokuly.chat.v1.MessageService AddReaction $argv
end
function tokuly-chat-v1-message-service-delete-message --description 'tokuly.chat.v1.MessageService/DeleteMessage (unary)'
    tokuly-rpc tokuly.chat.v1.MessageService DeleteMessage $argv
end
function tokuly-chat-v1-message-service-edit-message --description 'tokuly.chat.v1.MessageService/EditMessage (unary)'
    tokuly-rpc tokuly.chat.v1.MessageService EditMessage $argv
end
function tokuly-chat-v1-message-service-forward-messages --description 'tokuly.chat.v1.MessageService/ForwardMessages (unary)'
    tokuly-rpc tokuly.chat.v1.MessageService ForwardMessages $argv
end
function tokuly-chat-v1-message-service-get-message --description 'tokuly.chat.v1.MessageService/GetMessage (unary)'
    tokuly-rpc tokuly.chat.v1.MessageService GetMessage $argv
end
function tokuly-chat-v1-message-service-list-messages --description 'tokuly.chat.v1.MessageService/ListMessages (unary)'
    tokuly-rpc tokuly.chat.v1.MessageService ListMessages $argv
end
function tokuly-chat-v1-message-service-list-pinned-messages --description 'tokuly.chat.v1.MessageService/ListPinnedMessages (unary)'
    tokuly-rpc tokuly.chat.v1.MessageService ListPinnedMessages $argv
end
function tokuly-chat-v1-message-service-list-reactions --description 'tokuly.chat.v1.MessageService/ListReactions (unary)'
    tokuly-rpc tokuly.chat.v1.MessageService ListReactions $argv
end
function tokuly-chat-v1-message-service-list-read-receipts --description 'tokuly.chat.v1.MessageService/ListReadReceipts (unary)'
    tokuly-rpc tokuly.chat.v1.MessageService ListReadReceipts $argv
end
function tokuly-chat-v1-message-service-list-shared-media --description 'tokuly.chat.v1.MessageService/ListSharedMedia (unary)'
    tokuly-rpc tokuly.chat.v1.MessageService ListSharedMedia $argv
end
function tokuly-chat-v1-message-service-pin-message --description 'tokuly.chat.v1.MessageService/PinMessage (unary)'
    tokuly-rpc tokuly.chat.v1.MessageService PinMessage $argv
end
function tokuly-chat-v1-message-service-remove-reaction --description 'tokuly.chat.v1.MessageService/RemoveReaction (unary)'
    tokuly-rpc tokuly.chat.v1.MessageService RemoveReaction $argv
end
function tokuly-chat-v1-message-service-search-messages --description 'tokuly.chat.v1.MessageService/SearchMessages (unary)'
    tokuly-rpc tokuly.chat.v1.MessageService SearchMessages $argv
end
function tokuly-chat-v1-message-service-send-hello --description 'tokuly.chat.v1.MessageService/SendHello (unary)'
    tokuly-rpc tokuly.chat.v1.MessageService SendHello $argv
end
function tokuly-chat-v1-message-service-send-message --description 'tokuly.chat.v1.MessageService/SendMessage (unary)'
    tokuly-rpc tokuly.chat.v1.MessageService SendMessage $argv
end
function tokuly-chat-v1-message-service-unpin-message --description 'tokuly.chat.v1.MessageService/UnpinMessage (unary)'
    tokuly-rpc tokuly.chat.v1.MessageService UnpinMessage $argv
end
function tokuly-chat-v1-pov-service-answer-pov --description 'tokuly.chat.v1.PovService/AnswerPov (unary)'
    tokuly-rpc tokuly.chat.v1.PovService AnswerPov $argv
end
function tokuly-chat-v1-pov-service-cancel-pov --description 'tokuly.chat.v1.PovService/CancelPov (unary)'
    tokuly-rpc tokuly.chat.v1.PovService CancelPov $argv
end
function tokuly-chat-v1-pov-service-decline-pov --description 'tokuly.chat.v1.PovService/DeclinePov (unary)'
    tokuly-rpc tokuly.chat.v1.PovService DeclinePov $argv
end
function tokuly-chat-v1-pov-service-request-pov --description 'tokuly.chat.v1.PovService/RequestPov (unary)'
    tokuly-rpc tokuly.chat.v1.PovService RequestPov $argv
end
function tokuly-chat-v1-pov-service-save-pov --description 'tokuly.chat.v1.PovService/SavePov (unary)'
    tokuly-rpc tokuly.chat.v1.PovService SavePov $argv
end
function tokuly-community-v1-community-board-service-close-poll --description 'tokuly.community.v1.CommunityBoardService/ClosePoll (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService ClosePoll $argv
end
function tokuly-community-v1-community-board-service-create-channel --description 'tokuly.community.v1.CommunityBoardService/CreateChannel (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService CreateChannel $argv
end
function tokuly-community-v1-community-board-service-create-reply --description 'tokuly.community.v1.CommunityBoardService/CreateReply (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService CreateReply $argv
end
function tokuly-community-v1-community-board-service-create-thread --description 'tokuly.community.v1.CommunityBoardService/CreateThread (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService CreateThread $argv
end
function tokuly-community-v1-community-board-service-delete-channel --description 'tokuly.community.v1.CommunityBoardService/DeleteChannel (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService DeleteChannel $argv
end
function tokuly-community-v1-community-board-service-delete-reply --description 'tokuly.community.v1.CommunityBoardService/DeleteReply (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService DeleteReply $argv
end
function tokuly-community-v1-community-board-service-delete-thread --description 'tokuly.community.v1.CommunityBoardService/DeleteThread (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService DeleteThread $argv
end
function tokuly-community-v1-community-board-service-get-reply --description 'tokuly.community.v1.CommunityBoardService/GetReply (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService GetReply $argv
end
function tokuly-community-v1-community-board-service-get-thread --description 'tokuly.community.v1.CommunityBoardService/GetThread (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService GetThread $argv
end
function tokuly-community-v1-community-board-service-list-announcements --description 'tokuly.community.v1.CommunityBoardService/ListAnnouncements (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService ListAnnouncements $argv
end
function tokuly-community-v1-community-board-service-list-channels --description 'tokuly.community.v1.CommunityBoardService/ListChannels (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService ListChannels $argv
end
function tokuly-community-v1-community-board-service-list-followed-threads --description 'tokuly.community.v1.CommunityBoardService/ListFollowedThreads (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService ListFollowedThreads $argv
end
function tokuly-community-v1-community-board-service-list-replies --description 'tokuly.community.v1.CommunityBoardService/ListReplies (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService ListReplies $argv
end
function tokuly-community-v1-community-board-service-list-threads --description 'tokuly.community.v1.CommunityBoardService/ListThreads (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService ListThreads $argv
end
function tokuly-community-v1-community-board-service-lock-thread --description 'tokuly.community.v1.CommunityBoardService/LockThread (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService LockThread $argv
end
function tokuly-community-v1-community-board-service-mark-read --description 'tokuly.community.v1.CommunityBoardService/MarkRead (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService MarkRead $argv
end
function tokuly-community-v1-community-board-service-pin-thread --description 'tokuly.community.v1.CommunityBoardService/PinThread (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService PinThread $argv
end
function tokuly-community-v1-community-board-service-reorder-channels --description 'tokuly.community.v1.CommunityBoardService/ReorderChannels (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService ReorderChannels $argv
end
function tokuly-community-v1-community-board-service-set-announcement --description 'tokuly.community.v1.CommunityBoardService/SetAnnouncement (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService SetAnnouncement $argv
end
function tokuly-community-v1-community-board-service-set-thread-follow --description 'tokuly.community.v1.CommunityBoardService/SetThreadFollow (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService SetThreadFollow $argv
end
function tokuly-community-v1-community-board-service-update-channel --description 'tokuly.community.v1.CommunityBoardService/UpdateChannel (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService UpdateChannel $argv
end
function tokuly-community-v1-community-board-service-update-reply --description 'tokuly.community.v1.CommunityBoardService/UpdateReply (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService UpdateReply $argv
end
function tokuly-community-v1-community-board-service-update-thread --description 'tokuly.community.v1.CommunityBoardService/UpdateThread (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService UpdateThread $argv
end
function tokuly-community-v1-community-board-service-vote-poll --description 'tokuly.community.v1.CommunityBoardService/VotePoll (unary)'
    tokuly-rpc tokuly.community.v1.CommunityBoardService VotePoll $argv
end
function tokuly-community-v1-community-discovery-service-list-directory --description 'tokuly.community.v1.CommunityDiscoveryService/ListDirectory (unary)'
    tokuly-rpc tokuly.community.v1.CommunityDiscoveryService ListDirectory $argv
end
function tokuly-community-v1-community-discovery-service-list-friends-communities --description 'tokuly.community.v1.CommunityDiscoveryService/ListFriendsCommunities (unary)'
    tokuly-rpc tokuly.community.v1.CommunityDiscoveryService ListFriendsCommunities $argv
end
function tokuly-community-v1-community-discovery-service-list-popular-tags --description 'tokuly.community.v1.CommunityDiscoveryService/ListPopularTags (unary)'
    tokuly-rpc tokuly.community.v1.CommunityDiscoveryService ListPopularTags $argv
end
function tokuly-community-v1-community-discovery-service-list-school-communities --description 'tokuly.community.v1.CommunityDiscoveryService/ListSchoolCommunities (unary)'
    tokuly-rpc tokuly.community.v1.CommunityDiscoveryService ListSchoolCommunities $argv
end
function tokuly-community-v1-community-discovery-service-list-trending --description 'tokuly.community.v1.CommunityDiscoveryService/ListTrending (unary)'
    tokuly-rpc tokuly.community.v1.CommunityDiscoveryService ListTrending $argv
end
function tokuly-community-v1-community-event-service-cancel-event --description 'tokuly.community.v1.CommunityEventService/CancelEvent (unary)'
    tokuly-rpc tokuly.community.v1.CommunityEventService CancelEvent $argv
end
function tokuly-community-v1-community-event-service-check-in --description 'tokuly.community.v1.CommunityEventService/CheckIn (unary)'
    tokuly-rpc tokuly.community.v1.CommunityEventService CheckIn $argv
end
function tokuly-community-v1-community-event-service-check-in-attendee --description 'tokuly.community.v1.CommunityEventService/CheckInAttendee (unary)'
    tokuly-rpc tokuly.community.v1.CommunityEventService CheckInAttendee $argv
end
function tokuly-community-v1-community-event-service-create-event --description 'tokuly.community.v1.CommunityEventService/CreateEvent (unary)'
    tokuly-rpc tokuly.community.v1.CommunityEventService CreateEvent $argv
end
function tokuly-community-v1-community-event-service-delete-event --description 'tokuly.community.v1.CommunityEventService/DeleteEvent (unary)'
    tokuly-rpc tokuly.community.v1.CommunityEventService DeleteEvent $argv
end
function tokuly-community-v1-community-event-service-get-check-in-code --description 'tokuly.community.v1.CommunityEventService/GetCheckInCode (unary)'
    tokuly-rpc tokuly.community.v1.CommunityEventService GetCheckInCode $argv
end
function tokuly-community-v1-community-event-service-get-event --description 'tokuly.community.v1.CommunityEventService/GetEvent (unary)'
    tokuly-rpc tokuly.community.v1.CommunityEventService GetEvent $argv
end
function tokuly-community-v1-community-event-service-list-attendees --description 'tokuly.community.v1.CommunityEventService/ListAttendees (unary)'
    tokuly-rpc tokuly.community.v1.CommunityEventService ListAttendees $argv
end
function tokuly-community-v1-community-event-service-list-events --description 'tokuly.community.v1.CommunityEventService/ListEvents (unary)'
    tokuly-rpc tokuly.community.v1.CommunityEventService ListEvents $argv
end
function tokuly-community-v1-community-event-service-list-my-events --description 'tokuly.community.v1.CommunityEventService/ListMyEvents (unary)'
    tokuly-rpc tokuly.community.v1.CommunityEventService ListMyEvents $argv
end
function tokuly-community-v1-community-event-service-rsvp --description 'tokuly.community.v1.CommunityEventService/Rsvp (unary)'
    tokuly-rpc tokuly.community.v1.CommunityEventService Rsvp $argv
end
function tokuly-community-v1-community-event-service-update-event --description 'tokuly.community.v1.CommunityEventService/UpdateEvent (unary)'
    tokuly-rpc tokuly.community.v1.CommunityEventService UpdateEvent $argv
end
function tokuly-community-v1-community-moderation-service-ban-member --description 'tokuly.community.v1.CommunityModerationService/BanMember (unary)'
    tokuly-rpc tokuly.community.v1.CommunityModerationService BanMember $argv
end
function tokuly-community-v1-community-moderation-service-clear-timeout --description 'tokuly.community.v1.CommunityModerationService/ClearTimeout (unary)'
    tokuly-rpc tokuly.community.v1.CommunityModerationService ClearTimeout $argv
end
function tokuly-community-v1-community-moderation-service-get-content-history --description 'tokuly.community.v1.CommunityModerationService/GetContentHistory (unary)'
    tokuly-rpc tokuly.community.v1.CommunityModerationService GetContentHistory $argv
end
function tokuly-community-v1-community-moderation-service-get-safety-settings --description 'tokuly.community.v1.CommunityModerationService/GetSafetySettings (unary)'
    tokuly-rpc tokuly.community.v1.CommunityModerationService GetSafetySettings $argv
end
function tokuly-community-v1-community-moderation-service-list-bans --description 'tokuly.community.v1.CommunityModerationService/ListBans (unary)'
    tokuly-rpc tokuly.community.v1.CommunityModerationService ListBans $argv
end
function tokuly-community-v1-community-moderation-service-list-moderation-log --description 'tokuly.community.v1.CommunityModerationService/ListModerationLog (unary)'
    tokuly-rpc tokuly.community.v1.CommunityModerationService ListModerationLog $argv
end
function tokuly-community-v1-community-moderation-service-list-review-queue --description 'tokuly.community.v1.CommunityModerationService/ListReviewQueue (unary)'
    tokuly-rpc tokuly.community.v1.CommunityModerationService ListReviewQueue $argv
end
function tokuly-community-v1-community-moderation-service-remove-member --description 'tokuly.community.v1.CommunityModerationService/RemoveMember (unary)'
    tokuly-rpc tokuly.community.v1.CommunityModerationService RemoveMember $argv
end
function tokuly-community-v1-community-moderation-service-reveal-author --description 'tokuly.community.v1.CommunityModerationService/RevealAuthor (unary)'
    tokuly-rpc tokuly.community.v1.CommunityModerationService RevealAuthor $argv
end
function tokuly-community-v1-community-moderation-service-review-post --description 'tokuly.community.v1.CommunityModerationService/ReviewPost (unary)'
    tokuly-rpc tokuly.community.v1.CommunityModerationService ReviewPost $argv
end
function tokuly-community-v1-community-moderation-service-set-slow-mode --description 'tokuly.community.v1.CommunityModerationService/SetSlowMode (unary)'
    tokuly-rpc tokuly.community.v1.CommunityModerationService SetSlowMode $argv
end
function tokuly-community-v1-community-moderation-service-timeout-member --description 'tokuly.community.v1.CommunityModerationService/TimeoutMember (unary)'
    tokuly-rpc tokuly.community.v1.CommunityModerationService TimeoutMember $argv
end
function tokuly-community-v1-community-moderation-service-unban-member --description 'tokuly.community.v1.CommunityModerationService/UnbanMember (unary)'
    tokuly-rpc tokuly.community.v1.CommunityModerationService UnbanMember $argv
end
function tokuly-community-v1-community-moderation-service-update-safety-settings --description 'tokuly.community.v1.CommunityModerationService/UpdateSafetySettings (unary)'
    tokuly-rpc tokuly.community.v1.CommunityModerationService UpdateSafetySettings $argv
end
function tokuly-community-v1-community-service-cancel-join-request --description 'tokuly.community.v1.CommunityService/CancelJoinRequest (unary)'
    tokuly-rpc tokuly.community.v1.CommunityService CancelJoinRequest $argv
end
function tokuly-community-v1-community-service-check-handle --description 'tokuly.community.v1.CommunityService/CheckHandle (unary)'
    tokuly-rpc tokuly.community.v1.CommunityService CheckHandle $argv
end
function tokuly-community-v1-community-service-create-community --description 'tokuly.community.v1.CommunityService/CreateCommunity (unary)'
    tokuly-rpc tokuly.community.v1.CommunityService CreateCommunity $argv
end
function tokuly-community-v1-community-service-create-invite --description 'tokuly.community.v1.CommunityService/CreateInvite (unary)'
    tokuly-rpc tokuly.community.v1.CommunityService CreateInvite $argv
end
function tokuly-community-v1-community-service-delete-community --description 'tokuly.community.v1.CommunityService/DeleteCommunity (unary)'
    tokuly-rpc tokuly.community.v1.CommunityService DeleteCommunity $argv
end
function tokuly-community-v1-community-service-get-community --description 'tokuly.community.v1.CommunityService/GetCommunity (unary)'
    tokuly-rpc tokuly.community.v1.CommunityService GetCommunity $argv
end
function tokuly-community-v1-community-service-get-member --description 'tokuly.community.v1.CommunityService/GetMember (unary)'
    tokuly-rpc tokuly.community.v1.CommunityService GetMember $argv
end
function tokuly-community-v1-community-service-join-community --description 'tokuly.community.v1.CommunityService/JoinCommunity (unary)'
    tokuly-rpc tokuly.community.v1.CommunityService JoinCommunity $argv
end
function tokuly-community-v1-community-service-leave-community --description 'tokuly.community.v1.CommunityService/LeaveCommunity (unary)'
    tokuly-rpc tokuly.community.v1.CommunityService LeaveCommunity $argv
end
function tokuly-community-v1-community-service-list-invites --description 'tokuly.community.v1.CommunityService/ListInvites (unary)'
    tokuly-rpc tokuly.community.v1.CommunityService ListInvites $argv
end
function tokuly-community-v1-community-service-list-join-requests --description 'tokuly.community.v1.CommunityService/ListJoinRequests (unary)'
    tokuly-rpc tokuly.community.v1.CommunityService ListJoinRequests $argv
end
function tokuly-community-v1-community-service-list-members --description 'tokuly.community.v1.CommunityService/ListMembers (unary)'
    tokuly-rpc tokuly.community.v1.CommunityService ListMembers $argv
end
function tokuly-community-v1-community-service-list-my-communities --description 'tokuly.community.v1.CommunityService/ListMyCommunities (unary)'
    tokuly-rpc tokuly.community.v1.CommunityService ListMyCommunities $argv
end
function tokuly-community-v1-community-service-list-user-communities --description 'tokuly.community.v1.CommunityService/ListUserCommunities (unary)'
    tokuly-rpc tokuly.community.v1.CommunityService ListUserCommunities $argv
end
function tokuly-community-v1-community-service-preview-invite --description 'tokuly.community.v1.CommunityService/PreviewInvite (unary)'
    tokuly-rpc tokuly.community.v1.CommunityService PreviewInvite $argv
end
function tokuly-community-v1-community-service-respond-join-request --description 'tokuly.community.v1.CommunityService/RespondJoinRequest (unary)'
    tokuly-rpc tokuly.community.v1.CommunityService RespondJoinRequest $argv
end
function tokuly-community-v1-community-service-revoke-invite --description 'tokuly.community.v1.CommunityService/RevokeInvite (unary)'
    tokuly-rpc tokuly.community.v1.CommunityService RevokeInvite $argv
end
function tokuly-community-v1-community-service-set-member-role --description 'tokuly.community.v1.CommunityService/SetMemberRole (unary)'
    tokuly-rpc tokuly.community.v1.CommunityService SetMemberRole $argv
end
function tokuly-community-v1-community-service-transfer-ownership --description 'tokuly.community.v1.CommunityService/TransferOwnership (unary)'
    tokuly-rpc tokuly.community.v1.CommunityService TransferOwnership $argv
end
function tokuly-community-v1-community-service-update-community --description 'tokuly.community.v1.CommunityService/UpdateCommunity (unary)'
    tokuly-rpc tokuly.community.v1.CommunityService UpdateCommunity $argv
end
function tokuly-community-v1-community-service-update-membership --description 'tokuly.community.v1.CommunityService/UpdateMembership (unary)'
    tokuly-rpc tokuly.community.v1.CommunityService UpdateMembership $argv
end
function tokuly-dev-v1-app-service-create-app --description 'tokuly.dev.v1.AppService/CreateApp (unary)'
    tokuly-rpc tokuly.dev.v1.AppService CreateApp $argv
end
function tokuly-dev-v1-app-service-delete-app --description 'tokuly.dev.v1.AppService/DeleteApp (unary)'
    tokuly-rpc tokuly.dev.v1.AppService DeleteApp $argv
end
function tokuly-dev-v1-app-service-get-app --description 'tokuly.dev.v1.AppService/GetApp (unary)'
    tokuly-rpc tokuly.dev.v1.AppService GetApp $argv
end
function tokuly-dev-v1-app-service-list-app-users --description 'tokuly.dev.v1.AppService/ListAppUsers (unary)'
    tokuly-rpc tokuly.dev.v1.AppService ListAppUsers $argv
end
function tokuly-dev-v1-app-service-list-apps --description 'tokuly.dev.v1.AppService/ListApps (unary)'
    tokuly-rpc tokuly.dev.v1.AppService ListApps $argv
end
function tokuly-dev-v1-app-service-rotate-client-secret --description 'tokuly.dev.v1.AppService/RotateClientSecret (unary)'
    tokuly-rpc tokuly.dev.v1.AppService RotateClientSecret $argv
end
function tokuly-dev-v1-app-service-update-app --description 'tokuly.dev.v1.AppService/UpdateApp (unary)'
    tokuly-rpc tokuly.dev.v1.AppService UpdateApp $argv
end
function tokuly-dev-v1-authorization-service-approve-authorization --description 'tokuly.dev.v1.AuthorizationService/ApproveAuthorization (unary)'
    tokuly-rpc tokuly.dev.v1.AuthorizationService ApproveAuthorization $argv
end
function tokuly-dev-v1-authorization-service-approve-device --description 'tokuly.dev.v1.AuthorizationService/ApproveDevice (unary)'
    tokuly-rpc tokuly.dev.v1.AuthorizationService ApproveDevice $argv
end
function tokuly-dev-v1-authorization-service-deny-authorization --description 'tokuly.dev.v1.AuthorizationService/DenyAuthorization (unary)'
    tokuly-rpc tokuly.dev.v1.AuthorizationService DenyAuthorization $argv
end
function tokuly-dev-v1-authorization-service-deny-device --description 'tokuly.dev.v1.AuthorizationService/DenyDevice (unary)'
    tokuly-rpc tokuly.dev.v1.AuthorizationService DenyDevice $argv
end
function tokuly-dev-v1-authorization-service-get-consent --description 'tokuly.dev.v1.AuthorizationService/GetConsent (unary)'
    tokuly-rpc tokuly.dev.v1.AuthorizationService GetConsent $argv
end
function tokuly-dev-v1-authorization-service-get-device-consent --description 'tokuly.dev.v1.AuthorizationService/GetDeviceConsent (unary)'
    tokuly-rpc tokuly.dev.v1.AuthorizationService GetDeviceConsent $argv
end
function tokuly-dev-v1-authorization-service-get-public-app --description 'tokuly.dev.v1.AuthorizationService/GetPublicApp (unary)'
    tokuly-rpc tokuly.dev.v1.AuthorizationService GetPublicApp $argv
end
function tokuly-dev-v1-authorization-service-list-authorized-apps --description 'tokuly.dev.v1.AuthorizationService/ListAuthorizedApps (unary)'
    tokuly-rpc tokuly.dev.v1.AuthorizationService ListAuthorizedApps $argv
end
function tokuly-dev-v1-authorization-service-revoke-authorized-app --description 'tokuly.dev.v1.AuthorizationService/RevokeAuthorizedApp (unary)'
    tokuly-rpc tokuly.dev.v1.AuthorizationService RevokeAuthorizedApp $argv
end
function tokuly-dev-v1-bot-service-accept-bot-transfer --description 'tokuly.dev.v1.BotService/AcceptBotTransfer (unary)'
    tokuly-rpc tokuly.dev.v1.BotService AcceptBotTransfer $argv
end
function tokuly-dev-v1-bot-service-cancel-bot-transfer --description 'tokuly.dev.v1.BotService/CancelBotTransfer (unary)'
    tokuly-rpc tokuly.dev.v1.BotService CancelBotTransfer $argv
end
function tokuly-dev-v1-bot-service-create-bot --description 'tokuly.dev.v1.BotService/CreateBot (unary)'
    tokuly-rpc tokuly.dev.v1.BotService CreateBot $argv
end
function tokuly-dev-v1-bot-service-create-bot-token --description 'tokuly.dev.v1.BotService/CreateBotToken (unary)'
    tokuly-rpc tokuly.dev.v1.BotService CreateBotToken $argv
end
function tokuly-dev-v1-bot-service-delete-bot --description 'tokuly.dev.v1.BotService/DeleteBot (unary)'
    tokuly-rpc tokuly.dev.v1.BotService DeleteBot $argv
end
function tokuly-dev-v1-bot-service-get-bot --description 'tokuly.dev.v1.BotService/GetBot (unary)'
    tokuly-rpc tokuly.dev.v1.BotService GetBot $argv
end
function tokuly-dev-v1-bot-service-list-bot-tokens --description 'tokuly.dev.v1.BotService/ListBotTokens (unary)'
    tokuly-rpc tokuly.dev.v1.BotService ListBotTokens $argv
end
function tokuly-dev-v1-bot-service-list-bot-transfers --description 'tokuly.dev.v1.BotService/ListBotTransfers (unary)'
    tokuly-rpc tokuly.dev.v1.BotService ListBotTransfers $argv
end
function tokuly-dev-v1-bot-service-list-bots --description 'tokuly.dev.v1.BotService/ListBots (unary)'
    tokuly-rpc tokuly.dev.v1.BotService ListBots $argv
end
function tokuly-dev-v1-bot-service-offer-bot-transfer --description 'tokuly.dev.v1.BotService/OfferBotTransfer (unary)'
    tokuly-rpc tokuly.dev.v1.BotService OfferBotTransfer $argv
end
function tokuly-dev-v1-bot-service-revoke-bot-token --description 'tokuly.dev.v1.BotService/RevokeBotToken (unary)'
    tokuly-rpc tokuly.dev.v1.BotService RevokeBotToken $argv
end
function tokuly-dev-v1-bot-service-set-bot-disabled --description 'tokuly.dev.v1.BotService/SetBotDisabled (unary)'
    tokuly-rpc tokuly.dev.v1.BotService SetBotDisabled $argv
end
function tokuly-dev-v1-bot-service-update-bot --description 'tokuly.dev.v1.BotService/UpdateBot (unary)'
    tokuly-rpc tokuly.dev.v1.BotService UpdateBot $argv
end
function tokuly-dev-v1-mini-app-review-service-list-mini-app-reviews --description 'tokuly.dev.v1.MiniAppReviewService/ListMiniAppReviews (unary)'
    tokuly-rpc tokuly.dev.v1.MiniAppReviewService ListMiniAppReviews $argv
end
function tokuly-dev-v1-mini-app-review-service-review-mini-app --description 'tokuly.dev.v1.MiniAppReviewService/ReviewMiniApp (unary)'
    tokuly-rpc tokuly.dev.v1.MiniAppReviewService ReviewMiniApp $argv
end
function tokuly-dev-v1-mini-app-service-check-mini-app-friends --description 'tokuly.dev.v1.MiniAppService/CheckMiniAppFriends (unary)'
    tokuly-rpc tokuly.dev.v1.MiniAppService CheckMiniAppFriends $argv
end
function tokuly-dev-v1-mini-app-service-delete-mini-app --description 'tokuly.dev.v1.MiniAppService/DeleteMiniApp (unary)'
    tokuly-rpc tokuly.dev.v1.MiniAppService DeleteMiniApp $argv
end
function tokuly-dev-v1-mini-app-service-get-mini-app --description 'tokuly.dev.v1.MiniAppService/GetMiniApp (unary)'
    tokuly-rpc tokuly.dev.v1.MiniAppService GetMiniApp $argv
end
function tokuly-dev-v1-mini-app-service-get-mini-app-people --description 'tokuly.dev.v1.MiniAppService/GetMiniAppPeople (unary)'
    tokuly-rpc tokuly.dev.v1.MiniAppService GetMiniAppPeople $argv
end
function tokuly-dev-v1-mini-app-service-get-mini-app-review --description 'tokuly.dev.v1.MiniAppService/GetMiniAppReview (unary)'
    tokuly-rpc tokuly.dev.v1.MiniAppService GetMiniAppReview $argv
end
function tokuly-dev-v1-mini-app-service-grant-mini-app --description 'tokuly.dev.v1.MiniAppService/GrantMiniApp (unary)'
    tokuly-rpc tokuly.dev.v1.MiniAppService GrantMiniApp $argv
end
function tokuly-dev-v1-mini-app-service-list-mini-app-scopes --description 'tokuly.dev.v1.MiniAppService/ListMiniAppScopes (unary)'
    tokuly-rpc tokuly.dev.v1.MiniAppService ListMiniAppScopes $argv
end
function tokuly-dev-v1-mini-app-service-list-mini-apps --description 'tokuly.dev.v1.MiniAppService/ListMiniApps (unary)'
    tokuly-rpc tokuly.dev.v1.MiniAppService ListMiniApps $argv
end
function tokuly-dev-v1-mini-app-service-revoke-mini-app-grant --description 'tokuly.dev.v1.MiniAppService/RevokeMiniAppGrant (unary)'
    tokuly-rpc tokuly.dev.v1.MiniAppService RevokeMiniAppGrant $argv
end
function tokuly-dev-v1-mini-app-service-set-mini-app-manifest --description 'tokuly.dev.v1.MiniAppService/SetMiniAppManifest (unary)'
    tokuly-rpc tokuly.dev.v1.MiniAppService SetMiniAppManifest $argv
end
function tokuly-dev-v1-mini-app-service-start-mini-app-sign-in --description 'tokuly.dev.v1.MiniAppService/StartMiniAppSignIn (unary)'
    tokuly-rpc tokuly.dev.v1.MiniAppService StartMiniAppSignIn $argv
end
function tokuly-dev-v1-mini-app-service-submit-mini-app --description 'tokuly.dev.v1.MiniAppService/SubmitMiniApp (unary)'
    tokuly-rpc tokuly.dev.v1.MiniAppService SubmitMiniApp $argv
end
function tokuly-dev-v1-reference-service-get-method --description 'tokuly.dev.v1.ReferenceService/GetMethod (unary)'
    tokuly-rpc tokuly.dev.v1.ReferenceService GetMethod $argv
end
function tokuly-dev-v1-reference-service-list-services --description 'tokuly.dev.v1.ReferenceService/ListServices (unary)'
    tokuly-rpc tokuly.dev.v1.ReferenceService ListServices $argv
end
function tokuly-dev-v1-token-service-create-token --description 'tokuly.dev.v1.TokenService/CreateToken (unary)'
    tokuly-rpc tokuly.dev.v1.TokenService CreateToken $argv
end
function tokuly-dev-v1-token-service-get-current-token --description 'tokuly.dev.v1.TokenService/GetCurrentToken (unary)'
    tokuly-rpc tokuly.dev.v1.TokenService GetCurrentToken $argv
end
function tokuly-dev-v1-token-service-list-scopes --description 'tokuly.dev.v1.TokenService/ListScopes (unary)'
    tokuly-rpc tokuly.dev.v1.TokenService ListScopes $argv
end
function tokuly-dev-v1-token-service-list-tokens --description 'tokuly.dev.v1.TokenService/ListTokens (unary)'
    tokuly-rpc tokuly.dev.v1.TokenService ListTokens $argv
end
function tokuly-dev-v1-token-service-revoke-token --description 'tokuly.dev.v1.TokenService/RevokeToken (unary)'
    tokuly-rpc tokuly.dev.v1.TokenService RevokeToken $argv
end
function tokuly-dev-v1-usage-service-get-usage --description 'tokuly.dev.v1.UsageService/GetUsage (unary)'
    tokuly-rpc tokuly.dev.v1.UsageService GetUsage $argv
end
function tokuly-dev-v1-webhook-service-create-webhook --description 'tokuly.dev.v1.WebhookService/CreateWebhook (unary)'
    tokuly-rpc tokuly.dev.v1.WebhookService CreateWebhook $argv
end
function tokuly-dev-v1-webhook-service-delete-webhook --description 'tokuly.dev.v1.WebhookService/DeleteWebhook (unary)'
    tokuly-rpc tokuly.dev.v1.WebhookService DeleteWebhook $argv
end
function tokuly-dev-v1-webhook-service-get-delivery --description 'tokuly.dev.v1.WebhookService/GetDelivery (unary)'
    tokuly-rpc tokuly.dev.v1.WebhookService GetDelivery $argv
end
function tokuly-dev-v1-webhook-service-get-webhook --description 'tokuly.dev.v1.WebhookService/GetWebhook (unary)'
    tokuly-rpc tokuly.dev.v1.WebhookService GetWebhook $argv
end
function tokuly-dev-v1-webhook-service-list-deliveries --description 'tokuly.dev.v1.WebhookService/ListDeliveries (unary)'
    tokuly-rpc tokuly.dev.v1.WebhookService ListDeliveries $argv
end
function tokuly-dev-v1-webhook-service-list-event-types --description 'tokuly.dev.v1.WebhookService/ListEventTypes (unary)'
    tokuly-rpc tokuly.dev.v1.WebhookService ListEventTypes $argv
end
function tokuly-dev-v1-webhook-service-list-webhooks --description 'tokuly.dev.v1.WebhookService/ListWebhooks (unary)'
    tokuly-rpc tokuly.dev.v1.WebhookService ListWebhooks $argv
end
function tokuly-dev-v1-webhook-service-ping-webhook --description 'tokuly.dev.v1.WebhookService/PingWebhook (unary)'
    tokuly-rpc tokuly.dev.v1.WebhookService PingWebhook $argv
end
function tokuly-dev-v1-webhook-service-replay-delivery --description 'tokuly.dev.v1.WebhookService/ReplayDelivery (unary)'
    tokuly-rpc tokuly.dev.v1.WebhookService ReplayDelivery $argv
end
function tokuly-dev-v1-webhook-service-rotate-webhook-secret --description 'tokuly.dev.v1.WebhookService/RotateWebhookSecret (unary)'
    tokuly-rpc tokuly.dev.v1.WebhookService RotateWebhookSecret $argv
end
function tokuly-dev-v1-webhook-service-update-webhook --description 'tokuly.dev.v1.WebhookService/UpdateWebhook (unary)'
    tokuly-rpc tokuly.dev.v1.WebhookService UpdateWebhook $argv
end
function tokuly-emoji-v1-emoji-admin-service-add-emoji --description 'tokuly.emoji.v1.EmojiAdminService/AddEmoji (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService AddEmoji $argv
end
function tokuly-emoji-v1-emoji-admin-service-approve-emoji --description 'tokuly.emoji.v1.EmojiAdminService/ApproveEmoji (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService ApproveEmoji $argv
end
function tokuly-emoji-v1-emoji-admin-service-bulk-delete-emoji --description 'tokuly.emoji.v1.EmojiAdminService/BulkDeleteEmoji (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService BulkDeleteEmoji $argv
end
function tokuly-emoji-v1-emoji-admin-service-bulk-update-emoji --description 'tokuly.emoji.v1.EmojiAdminService/BulkUpdateEmoji (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService BulkUpdateEmoji $argv
end
function tokuly-emoji-v1-emoji-admin-service-create-category --description 'tokuly.emoji.v1.EmojiAdminService/CreateCategory (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService CreateCategory $argv
end
function tokuly-emoji-v1-emoji-admin-service-delete-category --description 'tokuly.emoji.v1.EmojiAdminService/DeleteCategory (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService DeleteCategory $argv
end
function tokuly-emoji-v1-emoji-admin-service-delete-emoji --description 'tokuly.emoji.v1.EmojiAdminService/DeleteEmoji (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService DeleteEmoji $argv
end
function tokuly-emoji-v1-emoji-admin-service-disable-emoji --description 'tokuly.emoji.v1.EmojiAdminService/DisableEmoji (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService DisableEmoji $argv
end
function tokuly-emoji-v1-emoji-admin-service-enable-emoji --description 'tokuly.emoji.v1.EmojiAdminService/EnableEmoji (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService EnableEmoji $argv
end
function tokuly-emoji-v1-emoji-admin-service-get-export --description 'tokuly.emoji.v1.EmojiAdminService/GetExport (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService GetExport $argv
end
function tokuly-emoji-v1-emoji-admin-service-get-import --description 'tokuly.emoji.v1.EmojiAdminService/GetImport (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService GetImport $argv
end
function tokuly-emoji-v1-emoji-admin-service-list-emoji --description 'tokuly.emoji.v1.EmojiAdminService/ListEmoji (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService ListEmoji $argv
end
function tokuly-emoji-v1-emoji-admin-service-list-exports --description 'tokuly.emoji.v1.EmojiAdminService/ListExports (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService ListExports $argv
end
function tokuly-emoji-v1-emoji-admin-service-list-imports --description 'tokuly.emoji.v1.EmojiAdminService/ListImports (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService ListImports $argv
end
function tokuly-emoji-v1-emoji-admin-service-list-review-queue --description 'tokuly.emoji.v1.EmojiAdminService/ListReviewQueue (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService ListReviewQueue $argv
end
function tokuly-emoji-v1-emoji-admin-service-list-trusted-submitters --description 'tokuly.emoji.v1.EmojiAdminService/ListTrustedSubmitters (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService ListTrustedSubmitters $argv
end
function tokuly-emoji-v1-emoji-admin-service-reject-emoji --description 'tokuly.emoji.v1.EmojiAdminService/RejectEmoji (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService RejectEmoji $argv
end
function tokuly-emoji-v1-emoji-admin-service-rename-category --description 'tokuly.emoji.v1.EmojiAdminService/RenameCategory (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService RenameCategory $argv
end
function tokuly-emoji-v1-emoji-admin-service-reorder-categories --description 'tokuly.emoji.v1.EmojiAdminService/ReorderCategories (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService ReorderCategories $argv
end
function tokuly-emoji-v1-emoji-admin-service-set-submitter-trusted --description 'tokuly.emoji.v1.EmojiAdminService/SetSubmitterTrusted (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService SetSubmitterTrusted $argv
end
function tokuly-emoji-v1-emoji-admin-service-start-export --description 'tokuly.emoji.v1.EmojiAdminService/StartExport (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService StartExport $argv
end
function tokuly-emoji-v1-emoji-admin-service-start-import --description 'tokuly.emoji.v1.EmojiAdminService/StartImport (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService StartImport $argv
end
function tokuly-emoji-v1-emoji-admin-service-update-emoji --description 'tokuly.emoji.v1.EmojiAdminService/UpdateEmoji (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiAdminService UpdateEmoji $argv
end
function tokuly-emoji-v1-emoji-service-clear-recent-emoji --description 'tokuly.emoji.v1.EmojiService/ClearRecentEmoji (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiService ClearRecentEmoji $argv
end
function tokuly-emoji-v1-emoji-service-get-catalog --description 'tokuly.emoji.v1.EmojiService/GetCatalog (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiService GetCatalog $argv
end
function tokuly-emoji-v1-emoji-service-get-catalog-changes --description 'tokuly.emoji.v1.EmojiService/GetCatalogChanges (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiService GetCatalogChanges $argv
end
function tokuly-emoji-v1-emoji-service-get-deck --description 'tokuly.emoji.v1.EmojiService/GetDeck (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiService GetDeck $argv
end
function tokuly-emoji-v1-emoji-service-get-emoji --description 'tokuly.emoji.v1.EmojiService/GetEmoji (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiService GetEmoji $argv
end
function tokuly-emoji-v1-emoji-service-list-author-emoji --description 'tokuly.emoji.v1.EmojiService/ListAuthorEmoji (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiService ListAuthorEmoji $argv
end
function tokuly-emoji-v1-emoji-service-list-categories --description 'tokuly.emoji.v1.EmojiService/ListCategories (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiService ListCategories $argv
end
function tokuly-emoji-v1-emoji-service-list-newest-emoji --description 'tokuly.emoji.v1.EmojiService/ListNewestEmoji (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiService ListNewestEmoji $argv
end
function tokuly-emoji-v1-emoji-service-list-popular-emoji --description 'tokuly.emoji.v1.EmojiService/ListPopularEmoji (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiService ListPopularEmoji $argv
end
function tokuly-emoji-v1-emoji-service-list-recent-emoji --description 'tokuly.emoji.v1.EmojiService/ListRecentEmoji (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiService ListRecentEmoji $argv
end
function tokuly-emoji-v1-emoji-service-record-use --description 'tokuly.emoji.v1.EmojiService/RecordUse (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiService RecordUse $argv
end
function tokuly-emoji-v1-emoji-service-reset-deck --description 'tokuly.emoji.v1.EmojiService/ResetDeck (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiService ResetDeck $argv
end
function tokuly-emoji-v1-emoji-service-search-emoji --description 'tokuly.emoji.v1.EmojiService/SearchEmoji (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiService SearchEmoji $argv
end
function tokuly-emoji-v1-emoji-service-set-deck --description 'tokuly.emoji.v1.EmojiService/SetDeck (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiService SetDeck $argv
end
function tokuly-emoji-v1-emoji-submission-service-check-name --description 'tokuly.emoji.v1.EmojiSubmissionService/CheckName (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiSubmissionService CheckName $argv
end
function tokuly-emoji-v1-emoji-submission-service-get-submitter-profile --description 'tokuly.emoji.v1.EmojiSubmissionService/GetSubmitterProfile (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiSubmissionService GetSubmitterProfile $argv
end
function tokuly-emoji-v1-emoji-submission-service-list-my-submissions --description 'tokuly.emoji.v1.EmojiSubmissionService/ListMySubmissions (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiSubmissionService ListMySubmissions $argv
end
function tokuly-emoji-v1-emoji-submission-service-submit-emoji --description 'tokuly.emoji.v1.EmojiSubmissionService/SubmitEmoji (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiSubmissionService SubmitEmoji $argv
end
function tokuly-emoji-v1-emoji-submission-service-update-submission --description 'tokuly.emoji.v1.EmojiSubmissionService/UpdateSubmission (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiSubmissionService UpdateSubmission $argv
end
function tokuly-emoji-v1-emoji-submission-service-withdraw-submission --description 'tokuly.emoji.v1.EmojiSubmissionService/WithdrawSubmission (unary)'
    tokuly-rpc tokuly.emoji.v1.EmojiSubmissionService WithdrawSubmission $argv
end
function tokuly-engagement-v1-bookmark-service-add-bookmark --description 'tokuly.engagement.v1.BookmarkService/AddBookmark (unary)'
    tokuly-rpc tokuly.engagement.v1.BookmarkService AddBookmark $argv
end
function tokuly-engagement-v1-bookmark-service-create-collection --description 'tokuly.engagement.v1.BookmarkService/CreateCollection (unary)'
    tokuly-rpc tokuly.engagement.v1.BookmarkService CreateCollection $argv
end
function tokuly-engagement-v1-bookmark-service-delete-collection --description 'tokuly.engagement.v1.BookmarkService/DeleteCollection (unary)'
    tokuly-rpc tokuly.engagement.v1.BookmarkService DeleteCollection $argv
end
function tokuly-engagement-v1-bookmark-service-list-bookmarks --description 'tokuly.engagement.v1.BookmarkService/ListBookmarks (unary)'
    tokuly-rpc tokuly.engagement.v1.BookmarkService ListBookmarks $argv
end
function tokuly-engagement-v1-bookmark-service-list-collections --description 'tokuly.engagement.v1.BookmarkService/ListCollections (unary)'
    tokuly-rpc tokuly.engagement.v1.BookmarkService ListCollections $argv
end
function tokuly-engagement-v1-bookmark-service-remove-bookmark --description 'tokuly.engagement.v1.BookmarkService/RemoveBookmark (unary)'
    tokuly-rpc tokuly.engagement.v1.BookmarkService RemoveBookmark $argv
end
function tokuly-engagement-v1-bookmark-service-update-collection --description 'tokuly.engagement.v1.BookmarkService/UpdateCollection (unary)'
    tokuly-rpc tokuly.engagement.v1.BookmarkService UpdateCollection $argv
end
function tokuly-engagement-v1-comment-moderation-service-approve-comment --description 'tokuly.engagement.v1.CommentModerationService/ApproveComment (unary)'
    tokuly-rpc tokuly.engagement.v1.CommentModerationService ApproveComment $argv
end
function tokuly-engagement-v1-comment-moderation-service-block-commenter --description 'tokuly.engagement.v1.CommentModerationService/BlockCommenter (unary)'
    tokuly-rpc tokuly.engagement.v1.CommentModerationService BlockCommenter $argv
end
function tokuly-engagement-v1-comment-moderation-service-get-moderation-settings --description 'tokuly.engagement.v1.CommentModerationService/GetModerationSettings (unary)'
    tokuly-rpc tokuly.engagement.v1.CommentModerationService GetModerationSettings $argv
end
function tokuly-engagement-v1-comment-moderation-service-hide-comment --description 'tokuly.engagement.v1.CommentModerationService/HideComment (unary)'
    tokuly-rpc tokuly.engagement.v1.CommentModerationService HideComment $argv
end
function tokuly-engagement-v1-comment-moderation-service-list-blocked-commenters --description 'tokuly.engagement.v1.CommentModerationService/ListBlockedCommenters (unary)'
    tokuly-rpc tokuly.engagement.v1.CommentModerationService ListBlockedCommenters $argv
end
function tokuly-engagement-v1-comment-moderation-service-list-received-comments --description 'tokuly.engagement.v1.CommentModerationService/ListReceivedComments (unary)'
    tokuly-rpc tokuly.engagement.v1.CommentModerationService ListReceivedComments $argv
end
function tokuly-engagement-v1-comment-moderation-service-unblock-commenter --description 'tokuly.engagement.v1.CommentModerationService/UnblockCommenter (unary)'
    tokuly-rpc tokuly.engagement.v1.CommentModerationService UnblockCommenter $argv
end
function tokuly-engagement-v1-comment-moderation-service-update-moderation-settings --description 'tokuly.engagement.v1.CommentModerationService/UpdateModerationSettings (unary)'
    tokuly-rpc tokuly.engagement.v1.CommentModerationService UpdateModerationSettings $argv
end
function tokuly-engagement-v1-comment-service-create-comment --description 'tokuly.engagement.v1.CommentService/CreateComment (unary)'
    tokuly-rpc tokuly.engagement.v1.CommentService CreateComment $argv
end
function tokuly-engagement-v1-comment-service-delete-comment --description 'tokuly.engagement.v1.CommentService/DeleteComment (unary)'
    tokuly-rpc tokuly.engagement.v1.CommentService DeleteComment $argv
end
function tokuly-engagement-v1-comment-service-get-comment --description 'tokuly.engagement.v1.CommentService/GetComment (unary)'
    tokuly-rpc tokuly.engagement.v1.CommentService GetComment $argv
end
function tokuly-engagement-v1-comment-service-list-comments --description 'tokuly.engagement.v1.CommentService/ListComments (unary)'
    tokuly-rpc tokuly.engagement.v1.CommentService ListComments $argv
end
function tokuly-engagement-v1-comment-service-list-my-comments --description 'tokuly.engagement.v1.CommentService/ListMyComments (unary)'
    tokuly-rpc tokuly.engagement.v1.CommentService ListMyComments $argv
end
function tokuly-engagement-v1-comment-service-list-replies --description 'tokuly.engagement.v1.CommentService/ListReplies (unary)'
    tokuly-rpc tokuly.engagement.v1.CommentService ListReplies $argv
end
function tokuly-engagement-v1-comment-service-pin-comment --description 'tokuly.engagement.v1.CommentService/PinComment (unary)'
    tokuly-rpc tokuly.engagement.v1.CommentService PinComment $argv
end
function tokuly-engagement-v1-comment-service-set-comment-heart --description 'tokuly.engagement.v1.CommentService/SetCommentHeart (unary)'
    tokuly-rpc tokuly.engagement.v1.CommentService SetCommentHeart $argv
end
function tokuly-engagement-v1-comment-service-unpin-comment --description 'tokuly.engagement.v1.CommentService/UnpinComment (unary)'
    tokuly-rpc tokuly.engagement.v1.CommentService UnpinComment $argv
end
function tokuly-engagement-v1-comment-service-update-comment --description 'tokuly.engagement.v1.CommentService/UpdateComment (unary)'
    tokuly-rpc tokuly.engagement.v1.CommentService UpdateComment $argv
end
function tokuly-engagement-v1-engagement-service-batch-get-engagement --description 'tokuly.engagement.v1.EngagementService/BatchGetEngagement (unary)'
    tokuly-rpc tokuly.engagement.v1.EngagementService BatchGetEngagement $argv
end
function tokuly-engagement-v1-engagement-service-get-engagement --description 'tokuly.engagement.v1.EngagementService/GetEngagement (unary)'
    tokuly-rpc tokuly.engagement.v1.EngagementService GetEngagement $argv
end
function tokuly-engagement-v1-engagement-service-get-share-stats --description 'tokuly.engagement.v1.EngagementService/GetShareStats (unary)'
    tokuly-rpc tokuly.engagement.v1.EngagementService GetShareStats $argv
end
function tokuly-engagement-v1-engagement-service-record-share --description 'tokuly.engagement.v1.EngagementService/RecordShare (unary)'
    tokuly-rpc tokuly.engagement.v1.EngagementService RecordShare $argv
end
function tokuly-engagement-v1-reaction-service-get-reaction-settings --description 'tokuly.engagement.v1.ReactionService/GetReactionSettings (unary)'
    tokuly-rpc tokuly.engagement.v1.ReactionService GetReactionSettings $argv
end
function tokuly-engagement-v1-reaction-service-list-my-reactions --description 'tokuly.engagement.v1.ReactionService/ListMyReactions (unary)'
    tokuly-rpc tokuly.engagement.v1.ReactionService ListMyReactions $argv
end
function tokuly-engagement-v1-reaction-service-list-reactions --description 'tokuly.engagement.v1.ReactionService/ListReactions (unary)'
    tokuly-rpc tokuly.engagement.v1.ReactionService ListReactions $argv
end
function tokuly-engagement-v1-reaction-service-remove-reaction --description 'tokuly.engagement.v1.ReactionService/RemoveReaction (unary)'
    tokuly-rpc tokuly.engagement.v1.ReactionService RemoveReaction $argv
end
function tokuly-engagement-v1-reaction-service-set-reaction --description 'tokuly.engagement.v1.ReactionService/SetReaction (unary)'
    tokuly-rpc tokuly.engagement.v1.ReactionService SetReaction $argv
end
function tokuly-engagement-v1-reaction-service-update-reaction-settings --description 'tokuly.engagement.v1.ReactionService/UpdateReactionSettings (unary)'
    tokuly-rpc tokuly.engagement.v1.ReactionService UpdateReactionSettings $argv
end
function tokuly-engagement-v1-report-service-create-report --description 'tokuly.engagement.v1.ReportService/CreateReport (unary)'
    tokuly-rpc tokuly.engagement.v1.ReportService CreateReport $argv
end
function tokuly-engagement-v1-report-service-list-my-reports --description 'tokuly.engagement.v1.ReportService/ListMyReports (unary)'
    tokuly-rpc tokuly.engagement.v1.ReportService ListMyReports $argv
end
function tokuly-federation-v1-federation-admin-service-list-instance-actions --description 'tokuly.federation.v1.FederationAdminService/ListInstanceActions (unary)'
    tokuly-rpc tokuly.federation.v1.FederationAdminService ListInstanceActions $argv
end
function tokuly-federation-v1-federation-admin-service-list-instances --description 'tokuly.federation.v1.FederationAdminService/ListInstances (unary)'
    tokuly-rpc tokuly.federation.v1.FederationAdminService ListInstances $argv
end
function tokuly-federation-v1-federation-admin-service-set-instance-policy --description 'tokuly.federation.v1.FederationAdminService/SetInstancePolicy (unary)'
    tokuly-rpc tokuly.federation.v1.FederationAdminService SetInstancePolicy $argv
end
function tokuly-federation-v1-federation-service-block-remote-account --description 'tokuly.federation.v1.FederationService/BlockRemoteAccount (unary)'
    tokuly-rpc tokuly.federation.v1.FederationService BlockRemoteAccount $argv
end
function tokuly-federation-v1-federation-service-follow-remote-account --description 'tokuly.federation.v1.FederationService/FollowRemoteAccount (unary)'
    tokuly-rpc tokuly.federation.v1.FederationService FollowRemoteAccount $argv
end
function tokuly-federation-v1-federation-service-get-federation-settings --description 'tokuly.federation.v1.FederationService/GetFederationSettings (unary)'
    tokuly-rpc tokuly.federation.v1.FederationService GetFederationSettings $argv
end
function tokuly-federation-v1-federation-service-hide-remote-server --description 'tokuly.federation.v1.FederationService/HideRemoteServer (unary)'
    tokuly-rpc tokuly.federation.v1.FederationService HideRemoteServer $argv
end
function tokuly-federation-v1-federation-service-list-hidden-remote-servers --description 'tokuly.federation.v1.FederationService/ListHiddenRemoteServers (unary)'
    tokuly-rpc tokuly.federation.v1.FederationService ListHiddenRemoteServers $argv
end
function tokuly-federation-v1-federation-service-list-remote-followers --description 'tokuly.federation.v1.FederationService/ListRemoteFollowers (unary)'
    tokuly-rpc tokuly.federation.v1.FederationService ListRemoteFollowers $argv
end
function tokuly-federation-v1-federation-service-list-remote-following --description 'tokuly.federation.v1.FederationService/ListRemoteFollowing (unary)'
    tokuly-rpc tokuly.federation.v1.FederationService ListRemoteFollowing $argv
end
function tokuly-federation-v1-federation-service-look-up-remote-account --description 'tokuly.federation.v1.FederationService/LookUpRemoteAccount (unary)'
    tokuly-rpc tokuly.federation.v1.FederationService LookUpRemoteAccount $argv
end
function tokuly-federation-v1-federation-service-remove-remote-follower --description 'tokuly.federation.v1.FederationService/RemoveRemoteFollower (unary)'
    tokuly-rpc tokuly.federation.v1.FederationService RemoveRemoteFollower $argv
end
function tokuly-federation-v1-federation-service-rotate-federation-key --description 'tokuly.federation.v1.FederationService/RotateFederationKey (unary)'
    tokuly-rpc tokuly.federation.v1.FederationService RotateFederationKey $argv
end
function tokuly-federation-v1-federation-service-unblock-remote-account --description 'tokuly.federation.v1.FederationService/UnblockRemoteAccount (unary)'
    tokuly-rpc tokuly.federation.v1.FederationService UnblockRemoteAccount $argv
end
function tokuly-federation-v1-federation-service-unfollow-remote-account --description 'tokuly.federation.v1.FederationService/UnfollowRemoteAccount (unary)'
    tokuly-rpc tokuly.federation.v1.FederationService UnfollowRemoteAccount $argv
end
function tokuly-federation-v1-federation-service-unhide-remote-server --description 'tokuly.federation.v1.FederationService/UnhideRemoteServer (unary)'
    tokuly-rpc tokuly.federation.v1.FederationService UnhideRemoteServer $argv
end
function tokuly-federation-v1-federation-service-update-federation-settings --description 'tokuly.federation.v1.FederationService/UpdateFederationSettings (unary)'
    tokuly-rpc tokuly.federation.v1.FederationService UpdateFederationSettings $argv
end
function tokuly-feed-v1-activity-service-clear-activity --description 'tokuly.feed.v1.ActivityService/ClearActivity (unary)'
    tokuly-rpc tokuly.feed.v1.ActivityService ClearActivity $argv
end
function tokuly-feed-v1-activity-service-delete-activity --description 'tokuly.feed.v1.ActivityService/DeleteActivity (unary)'
    tokuly-rpc tokuly.feed.v1.ActivityService DeleteActivity $argv
end
function tokuly-feed-v1-activity-service-get-activity-preferences --description 'tokuly.feed.v1.ActivityService/GetActivityPreferences (unary)'
    tokuly-rpc tokuly.feed.v1.ActivityService GetActivityPreferences $argv
end
function tokuly-feed-v1-activity-service-list-friends-activity --description 'tokuly.feed.v1.ActivityService/ListFriendsActivity (unary)'
    tokuly-rpc tokuly.feed.v1.ActivityService ListFriendsActivity $argv
end
function tokuly-feed-v1-activity-service-list-my-activity --description 'tokuly.feed.v1.ActivityService/ListMyActivity (unary)'
    tokuly-rpc tokuly.feed.v1.ActivityService ListMyActivity $argv
end
function tokuly-feed-v1-activity-service-list-user-activity --description 'tokuly.feed.v1.ActivityService/ListUserActivity (unary)'
    tokuly-rpc tokuly.feed.v1.ActivityService ListUserActivity $argv
end
function tokuly-feed-v1-activity-service-set-activity-kind-visibility --description 'tokuly.feed.v1.ActivityService/SetActivityKindVisibility (unary)'
    tokuly-rpc tokuly.feed.v1.ActivityService SetActivityKindVisibility $argv
end
function tokuly-feed-v1-home-feed-service-list-home-feed --description 'tokuly.feed.v1.HomeFeedService/ListHomeFeed (unary)'
    tokuly-rpc tokuly.feed.v1.HomeFeedService ListHomeFeed $argv
end
function tokuly-feed-v1-map-story-service-get-map-story-tray --description 'tokuly.feed.v1.MapStoryService/GetMapStoryTray (unary)'
    tokuly-rpc tokuly.feed.v1.MapStoryService GetMapStoryTray $argv
end
function tokuly-feed-v1-map-story-service-list-map-stories --description 'tokuly.feed.v1.MapStoryService/ListMapStories (unary)'
    tokuly-rpc tokuly.feed.v1.MapStoryService ListMapStories $argv
end
function tokuly-feed-v1-map-story-service-mark-map-story-seen --description 'tokuly.feed.v1.MapStoryService/MarkMapStorySeen (unary)'
    tokuly-rpc tokuly.feed.v1.MapStoryService MarkMapStorySeen $argv
end
function tokuly-feed-v1-news-admin-service-create-news-source --description 'tokuly.feed.v1.NewsAdminService/CreateNewsSource (unary)'
    tokuly-rpc tokuly.feed.v1.NewsAdminService CreateNewsSource $argv
end
function tokuly-feed-v1-news-admin-service-delete-news-source --description 'tokuly.feed.v1.NewsAdminService/DeleteNewsSource (unary)'
    tokuly-rpc tokuly.feed.v1.NewsAdminService DeleteNewsSource $argv
end
function tokuly-feed-v1-news-admin-service-list-managed-news-sources --description 'tokuly.feed.v1.NewsAdminService/ListManagedNewsSources (unary)'
    tokuly-rpc tokuly.feed.v1.NewsAdminService ListManagedNewsSources $argv
end
function tokuly-feed-v1-news-admin-service-refresh-news-sources --description 'tokuly.feed.v1.NewsAdminService/RefreshNewsSources (unary)'
    tokuly-rpc tokuly.feed.v1.NewsAdminService RefreshNewsSources $argv
end
function tokuly-feed-v1-news-admin-service-remove-news-article --description 'tokuly.feed.v1.NewsAdminService/RemoveNewsArticle (unary)'
    tokuly-rpc tokuly.feed.v1.NewsAdminService RemoveNewsArticle $argv
end
function tokuly-feed-v1-news-admin-service-update-news-source --description 'tokuly.feed.v1.NewsAdminService/UpdateNewsSource (unary)'
    tokuly-rpc tokuly.feed.v1.NewsAdminService UpdateNewsSource $argv
end
function tokuly-feed-v1-news-service-get-news-article --description 'tokuly.feed.v1.NewsService/GetNewsArticle (unary)'
    tokuly-rpc tokuly.feed.v1.NewsService GetNewsArticle $argv
end
function tokuly-feed-v1-news-service-get-news-training-consent --description 'tokuly.feed.v1.NewsService/GetNewsTrainingConsent (unary)'
    tokuly-rpc tokuly.feed.v1.NewsService GetNewsTrainingConsent $argv
end
function tokuly-feed-v1-news-service-list-news --description 'tokuly.feed.v1.NewsService/ListNews (unary)'
    tokuly-rpc tokuly.feed.v1.NewsService ListNews $argv
end
function tokuly-feed-v1-news-service-list-news-sources --description 'tokuly.feed.v1.NewsService/ListNewsSources (unary)'
    tokuly-rpc tokuly.feed.v1.NewsService ListNewsSources $argv
end
function tokuly-feed-v1-news-service-list-news-tags --description 'tokuly.feed.v1.NewsService/ListNewsTags (unary)'
    tokuly-rpc tokuly.feed.v1.NewsService ListNewsTags $argv
end
function tokuly-feed-v1-news-service-record-news-click --description 'tokuly.feed.v1.NewsService/RecordNewsClick (unary)'
    tokuly-rpc tokuly.feed.v1.NewsService RecordNewsClick $argv
end
function tokuly-feed-v1-news-service-reset-news-interests --description 'tokuly.feed.v1.NewsService/ResetNewsInterests (unary)'
    tokuly-rpc tokuly.feed.v1.NewsService ResetNewsInterests $argv
end
function tokuly-feed-v1-news-service-send-news-feedback --description 'tokuly.feed.v1.NewsService/SendNewsFeedback (unary)'
    tokuly-rpc tokuly.feed.v1.NewsService SendNewsFeedback $argv
end
function tokuly-feed-v1-news-service-set-news-training-consent --description 'tokuly.feed.v1.NewsService/SetNewsTrainingConsent (unary)'
    tokuly-rpc tokuly.feed.v1.NewsService SetNewsTrainingConsent $argv
end
function tokuly-feed-v1-recap-service-get-recap --description 'tokuly.feed.v1.RecapService/GetRecap (unary)'
    tokuly-rpc tokuly.feed.v1.RecapService GetRecap $argv
end
function tokuly-geo-v1-footprint-service-get-cells --description 'tokuly.geo.v1.FootprintService/GetCells (unary)'
    tokuly-rpc tokuly.geo.v1.FootprintService GetCells $argv
end
function tokuly-geo-v1-footprint-service-get-leaderboard --description 'tokuly.geo.v1.FootprintService/GetLeaderboard (unary)'
    tokuly-rpc tokuly.geo.v1.FootprintService GetLeaderboard $argv
end
function tokuly-geo-v1-footprint-service-get-recap --description 'tokuly.geo.v1.FootprintService/GetRecap (unary)'
    tokuly-rpc tokuly.geo.v1.FootprintService GetRecap $argv
end
function tokuly-geo-v1-footprint-service-get-stats --description 'tokuly.geo.v1.FootprintService/GetStats (unary)'
    tokuly-rpc tokuly.geo.v1.FootprintService GetStats $argv
end
function tokuly-geo-v1-history-service-delete-history --description 'tokuly.geo.v1.HistoryService/DeleteHistory (unary)'
    tokuly-rpc tokuly.geo.v1.HistoryService DeleteHistory $argv
end
function tokuly-geo-v1-history-service-get-day --description 'tokuly.geo.v1.HistoryService/GetDay (unary)'
    tokuly-rpc tokuly.geo.v1.HistoryService GetDay $argv
end
function tokuly-geo-v1-history-service-get-route --description 'tokuly.geo.v1.HistoryService/GetRoute (unary)'
    tokuly-rpc tokuly.geo.v1.HistoryService GetRoute $argv
end
function tokuly-geo-v1-history-service-get-stats --description 'tokuly.geo.v1.HistoryService/GetStats (unary)'
    tokuly-rpc tokuly.geo.v1.HistoryService GetStats $argv
end
function tokuly-geo-v1-history-service-list-active-days --description 'tokuly.geo.v1.HistoryService/ListActiveDays (unary)'
    tokuly-rpc tokuly.geo.v1.HistoryService ListActiveDays $argv
end
function tokuly-geo-v1-history-service-list-nights --description 'tokuly.geo.v1.HistoryService/ListNights (unary)'
    tokuly-rpc tokuly.geo.v1.HistoryService ListNights $argv
end
function tokuly-geo-v1-history-service-list-visits --description 'tokuly.geo.v1.HistoryService/ListVisits (unary)'
    tokuly-rpc tokuly.geo.v1.HistoryService ListVisits $argv
end
function tokuly-geo-v1-history-service-set-day-memo --description 'tokuly.geo.v1.HistoryService/SetDayMemo (unary)'
    tokuly-rpc tokuly.geo.v1.HistoryService SetDayMemo $argv
end
function tokuly-geo-v1-import-service-cancel-import --description 'tokuly.geo.v1.ImportService/CancelImport (unary)'
    tokuly-rpc tokuly.geo.v1.ImportService CancelImport $argv
end
function tokuly-geo-v1-import-service-get-import --description 'tokuly.geo.v1.ImportService/GetImport (unary)'
    tokuly-rpc tokuly.geo.v1.ImportService GetImport $argv
end
function tokuly-geo-v1-import-service-list-imports --description 'tokuly.geo.v1.ImportService/ListImports (unary)'
    tokuly-rpc tokuly.geo.v1.ImportService ListImports $argv
end
function tokuly-geo-v1-import-service-set-import-shared --description 'tokuly.geo.v1.ImportService/SetImportShared (unary)'
    tokuly-rpc tokuly.geo.v1.ImportService SetImportShared $argv
end
function tokuly-geo-v1-import-service-start-import --description 'tokuly.geo.v1.ImportService/StartImport (unary)'
    tokuly-rpc tokuly.geo.v1.ImportService StartImport $argv
end
function tokuly-geo-v1-import-service-undo-import --description 'tokuly.geo.v1.ImportService/UndoImport (unary)'
    tokuly-rpc tokuly.geo.v1.ImportService UndoImport $argv
end
function tokuly-geo-v1-location-service-create-live-share --description 'tokuly.geo.v1.LocationService/CreateLiveShare (unary)'
    tokuly-rpc tokuly.geo.v1.LocationService CreateLiveShare $argv
end
function tokuly-geo-v1-location-service-get-ghost-settings --description 'tokuly.geo.v1.LocationService/GetGhostSettings (unary)'
    tokuly-rpc tokuly.geo.v1.LocationService GetGhostSettings $argv
end
function tokuly-geo-v1-location-service-get-live-share --description 'tokuly.geo.v1.LocationService/GetLiveShare (unary)'
    tokuly-rpc tokuly.geo.v1.LocationService GetLiveShare $argv
end
function tokuly-geo-v1-location-service-get-my-location --description 'tokuly.geo.v1.LocationService/GetMyLocation (unary)'
    tokuly-rpc tokuly.geo.v1.LocationService GetMyLocation $argv
end
function tokuly-geo-v1-location-service-list-friend-locations --description 'tokuly.geo.v1.LocationService/ListFriendLocations (unary)'
    tokuly-rpc tokuly.geo.v1.LocationService ListFriendLocations $argv
end
function tokuly-geo-v1-location-service-list-gatherings --description 'tokuly.geo.v1.LocationService/ListGatherings (unary)'
    tokuly-rpc tokuly.geo.v1.LocationService ListGatherings $argv
end
function tokuly-geo-v1-location-service-list-live-shares --description 'tokuly.geo.v1.LocationService/ListLiveShares (unary)'
    tokuly-rpc tokuly.geo.v1.LocationService ListLiveShares $argv
end
function tokuly-geo-v1-location-service-report-locations --description 'tokuly.geo.v1.LocationService/ReportLocations (unary)'
    tokuly-rpc tokuly.geo.v1.LocationService ReportLocations $argv
end
function tokuly-geo-v1-location-service-revoke-live-share --description 'tokuly.geo.v1.LocationService/RevokeLiveShare (unary)'
    tokuly-rpc tokuly.geo.v1.LocationService RevokeLiveShare $argv
end
function tokuly-geo-v1-location-service-set-ghost-mode --description 'tokuly.geo.v1.LocationService/SetGhostMode (unary)'
    tokuly-rpc tokuly.geo.v1.LocationService SetGhostMode $argv
end
function tokuly-geo-v1-location-service-stop-sharing --description 'tokuly.geo.v1.LocationService/StopSharing (unary)'
    tokuly-rpc tokuly.geo.v1.LocationService StopSharing $argv
end
function tokuly-geo-v1-location-service-watch-friend-locations --description 'tokuly.geo.v1.LocationService/WatchFriendLocations (server_streaming)'
    tokuly-rpc-stream tokuly.geo.v1.LocationService WatchFriendLocations $argv
end
function tokuly-geo-v1-location-service-watch-live-share --description 'tokuly.geo.v1.LocationService/WatchLiveShare (server_streaming)'
    tokuly-rpc-stream tokuly.geo.v1.LocationService WatchLiveShare $argv
end
function tokuly-geo-v1-place-service-check-in --description 'tokuly.geo.v1.PlaceService/CheckIn (unary)'
    tokuly-rpc tokuly.geo.v1.PlaceService CheckIn $argv
end
function tokuly-geo-v1-place-service-create-place --description 'tokuly.geo.v1.PlaceService/CreatePlace (unary)'
    tokuly-rpc tokuly.geo.v1.PlaceService CreatePlace $argv
end
function tokuly-geo-v1-place-service-delete-place --description 'tokuly.geo.v1.PlaceService/DeletePlace (unary)'
    tokuly-rpc tokuly.geo.v1.PlaceService DeletePlace $argv
end
function tokuly-geo-v1-place-service-dismiss-place-suggestion --description 'tokuly.geo.v1.PlaceService/DismissPlaceSuggestion (unary)'
    tokuly-rpc tokuly.geo.v1.PlaceService DismissPlaceSuggestion $argv
end
function tokuly-geo-v1-place-service-get-place --description 'tokuly.geo.v1.PlaceService/GetPlace (unary)'
    tokuly-rpc tokuly.geo.v1.PlaceService GetPlace $argv
end
function tokuly-geo-v1-place-service-list-my-places --description 'tokuly.geo.v1.PlaceService/ListMyPlaces (unary)'
    tokuly-rpc tokuly.geo.v1.PlaceService ListMyPlaces $argv
end
function tokuly-geo-v1-place-service-list-place-suggestions --description 'tokuly.geo.v1.PlaceService/ListPlaceSuggestions (unary)'
    tokuly-rpc tokuly.geo.v1.PlaceService ListPlaceSuggestions $argv
end
function tokuly-geo-v1-place-service-list-saved-places --description 'tokuly.geo.v1.PlaceService/ListSavedPlaces (unary)'
    tokuly-rpc tokuly.geo.v1.PlaceService ListSavedPlaces $argv
end
function tokuly-geo-v1-place-service-reverse-geocode --description 'tokuly.geo.v1.PlaceService/ReverseGeocode (unary)'
    tokuly-rpc tokuly.geo.v1.PlaceService ReverseGeocode $argv
end
function tokuly-geo-v1-place-service-save-place --description 'tokuly.geo.v1.PlaceService/SavePlace (unary)'
    tokuly-rpc tokuly.geo.v1.PlaceService SavePlace $argv
end
function tokuly-geo-v1-place-service-search-places --description 'tokuly.geo.v1.PlaceService/SearchPlaces (unary)'
    tokuly-rpc tokuly.geo.v1.PlaceService SearchPlaces $argv
end
function tokuly-geo-v1-place-service-unsave-place --description 'tokuly.geo.v1.PlaceService/UnsavePlace (unary)'
    tokuly-rpc tokuly.geo.v1.PlaceService UnsavePlace $argv
end
function tokuly-geo-v1-place-service-update-place --description 'tokuly.geo.v1.PlaceService/UpdatePlace (unary)'
    tokuly-rpc tokuly.geo.v1.PlaceService UpdatePlace $argv
end
function tokuly-geo-v1-safety-service-create-place-alert --description 'tokuly.geo.v1.SafetyService/CreatePlaceAlert (unary)'
    tokuly-rpc tokuly.geo.v1.SafetyService CreatePlaceAlert $argv
end
function tokuly-geo-v1-safety-service-delete-place-alert --description 'tokuly.geo.v1.SafetyService/DeletePlaceAlert (unary)'
    tokuly-rpc tokuly.geo.v1.SafetyService DeletePlaceAlert $argv
end
function tokuly-geo-v1-safety-service-get-active-sos --description 'tokuly.geo.v1.SafetyService/GetActiveSos (unary)'
    tokuly-rpc tokuly.geo.v1.SafetyService GetActiveSos $argv
end
function tokuly-geo-v1-safety-service-list-place-alerts --description 'tokuly.geo.v1.SafetyService/ListPlaceAlerts (unary)'
    tokuly-rpc tokuly.geo.v1.SafetyService ListPlaceAlerts $argv
end
function tokuly-geo-v1-safety-service-resolve-sos --description 'tokuly.geo.v1.SafetyService/ResolveSos (unary)'
    tokuly-rpc tokuly.geo.v1.SafetyService ResolveSos $argv
end
function tokuly-geo-v1-safety-service-respond-place-alert --description 'tokuly.geo.v1.SafetyService/RespondPlaceAlert (unary)'
    tokuly-rpc tokuly.geo.v1.SafetyService RespondPlaceAlert $argv
end
function tokuly-geo-v1-safety-service-trigger-sos --description 'tokuly.geo.v1.SafetyService/TriggerSos (unary)'
    tokuly-rpc tokuly.geo.v1.SafetyService TriggerSos $argv
end
function tokuly-geo-v1-trip-service-end-trip --description 'tokuly.geo.v1.TripService/EndTrip (unary)'
    tokuly-rpc tokuly.geo.v1.TripService EndTrip $argv
end
function tokuly-geo-v1-trip-service-get-directions --description 'tokuly.geo.v1.TripService/GetDirections (unary)'
    tokuly-rpc tokuly.geo.v1.TripService GetDirections $argv
end
function tokuly-geo-v1-trip-service-get-trip --description 'tokuly.geo.v1.TripService/GetTrip (unary)'
    tokuly-rpc tokuly.geo.v1.TripService GetTrip $argv
end
function tokuly-geo-v1-trip-service-list-active-trips --description 'tokuly.geo.v1.TripService/ListActiveTrips (unary)'
    tokuly-rpc tokuly.geo.v1.TripService ListActiveTrips $argv
end
function tokuly-geo-v1-trip-service-start-trip --description 'tokuly.geo.v1.TripService/StartTrip (unary)'
    tokuly-rpc tokuly.geo.v1.TripService StartTrip $argv
end
function tokuly-identity-v1-account-service-begin-connection --description 'tokuly.identity.v1.AccountService/BeginConnection (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService BeginConnection $argv
end
function tokuly-identity-v1-account-service-begin-totp-setup --description 'tokuly.identity.v1.AccountService/BeginTotpSetup (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService BeginTotpSetup $argv
end
function tokuly-identity-v1-account-service-cancel-account-deletion --description 'tokuly.identity.v1.AccountService/CancelAccountDeletion (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService CancelAccountDeletion $argv
end
function tokuly-identity-v1-account-service-change-email --description 'tokuly.identity.v1.AccountService/ChangeEmail (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService ChangeEmail $argv
end
function tokuly-identity-v1-account-service-change-password --description 'tokuly.identity.v1.AccountService/ChangePassword (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService ChangePassword $argv
end
function tokuly-identity-v1-account-service-delete-connection --description 'tokuly.identity.v1.AccountService/DeleteConnection (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService DeleteConnection $argv
end
function tokuly-identity-v1-account-service-delete-passkey --description 'tokuly.identity.v1.AccountService/DeletePasskey (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService DeletePasskey $argv
end
function tokuly-identity-v1-account-service-disable-totp --description 'tokuly.identity.v1.AccountService/DisableTotp (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService DisableTotp $argv
end
function tokuly-identity-v1-account-service-enable-totp --description 'tokuly.identity.v1.AccountService/EnableTotp (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService EnableTotp $argv
end
function tokuly-identity-v1-account-service-finish-connection --description 'tokuly.identity.v1.AccountService/FinishConnection (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService FinishConnection $argv
end
function tokuly-identity-v1-account-service-get-me --description 'tokuly.identity.v1.AccountService/GetMe (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService GetMe $argv
end
function tokuly-identity-v1-account-service-get-settings --description 'tokuly.identity.v1.AccountService/GetSettings (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService GetSettings $argv
end
function tokuly-identity-v1-account-service-list-connections --description 'tokuly.identity.v1.AccountService/ListConnections (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService ListConnections $argv
end
function tokuly-identity-v1-account-service-list-data-exports --description 'tokuly.identity.v1.AccountService/ListDataExports (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService ListDataExports $argv
end
function tokuly-identity-v1-account-service-list-passkeys --description 'tokuly.identity.v1.AccountService/ListPasskeys (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService ListPasskeys $argv
end
function tokuly-identity-v1-account-service-list-security-events --description 'tokuly.identity.v1.AccountService/ListSecurityEvents (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService ListSecurityEvents $argv
end
function tokuly-identity-v1-account-service-list-sessions --description 'tokuly.identity.v1.AccountService/ListSessions (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService ListSessions $argv
end
function tokuly-identity-v1-account-service-pin-song --description 'tokuly.identity.v1.AccountService/PinSong (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService PinSong $argv
end
function tokuly-identity-v1-account-service-recheck-profile-links --description 'tokuly.identity.v1.AccountService/RecheckProfileLinks (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService RecheckProfileLinks $argv
end
function tokuly-identity-v1-account-service-request-account-deletion --description 'tokuly.identity.v1.AccountService/RequestAccountDeletion (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService RequestAccountDeletion $argv
end
function tokuly-identity-v1-account-service-request-data-export --description 'tokuly.identity.v1.AccountService/RequestDataExport (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService RequestDataExport $argv
end
function tokuly-identity-v1-account-service-revoke-session --description 'tokuly.identity.v1.AccountService/RevokeSession (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService RevokeSession $argv
end
function tokuly-identity-v1-account-service-set-birthdate --description 'tokuly.identity.v1.AccountService/SetBirthdate (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService SetBirthdate $argv
end
function tokuly-identity-v1-account-service-set-status --description 'tokuly.identity.v1.AccountService/SetStatus (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService SetStatus $argv
end
function tokuly-identity-v1-account-service-update-profile --description 'tokuly.identity.v1.AccountService/UpdateProfile (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService UpdateProfile $argv
end
function tokuly-identity-v1-account-service-update-profile-extras --description 'tokuly.identity.v1.AccountService/UpdateProfileExtras (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService UpdateProfileExtras $argv
end
function tokuly-identity-v1-account-service-update-settings --description 'tokuly.identity.v1.AccountService/UpdateSettings (unary)'
    tokuly-rpc tokuly.identity.v1.AccountService UpdateSettings $argv
end
function tokuly-identity-v1-auth-service-approve-device-login --description 'tokuly.identity.v1.AuthService/ApproveDeviceLogin (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService ApproveDeviceLogin $argv
end
function tokuly-identity-v1-auth-service-begin-passkey-registration --description 'tokuly.identity.v1.AuthService/BeginPasskeyRegistration (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService BeginPasskeyRegistration $argv
end
function tokuly-identity-v1-auth-service-begin-passkey-sign-in --description 'tokuly.identity.v1.AuthService/BeginPasskeySignIn (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService BeginPasskeySignIn $argv
end
function tokuly-identity-v1-auth-service-check-handle --description 'tokuly.identity.v1.AuthService/CheckHandle (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService CheckHandle $argv
end
function tokuly-identity-v1-auth-service-create-web-handoff --description 'tokuly.identity.v1.AuthService/CreateWebHandoff (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService CreateWebHandoff $argv
end
function tokuly-identity-v1-auth-service-finish-passkey-registration --description 'tokuly.identity.v1.AuthService/FinishPasskeyRegistration (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService FinishPasskeyRegistration $argv
end
function tokuly-identity-v1-auth-service-finish-passkey-sign-in --description 'tokuly.identity.v1.AuthService/FinishPasskeySignIn (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService FinishPasskeySignIn $argv
end
function tokuly-identity-v1-auth-service-get-auth-capabilities --description 'tokuly.identity.v1.AuthService/GetAuthCapabilities (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService GetAuthCapabilities $argv
end
function tokuly-identity-v1-auth-service-get-device-login --description 'tokuly.identity.v1.AuthService/GetDeviceLogin (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService GetDeviceLogin $argv
end
function tokuly-identity-v1-auth-service-list-device-accounts --description 'tokuly.identity.v1.AuthService/ListDeviceAccounts (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService ListDeviceAccounts $argv
end
function tokuly-identity-v1-auth-service-poll-device-login --description 'tokuly.identity.v1.AuthService/PollDeviceLogin (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService PollDeviceLogin $argv
end
function tokuly-identity-v1-auth-service-refresh-token --description 'tokuly.identity.v1.AuthService/RefreshToken (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService RefreshToken $argv
end
function tokuly-identity-v1-auth-service-remove-device-account --description 'tokuly.identity.v1.AuthService/RemoveDeviceAccount (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService RemoveDeviceAccount $argv
end
function tokuly-identity-v1-auth-service-request-email-verification --description 'tokuly.identity.v1.AuthService/RequestEmailVerification (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService RequestEmailVerification $argv
end
function tokuly-identity-v1-auth-service-request-password-reset --description 'tokuly.identity.v1.AuthService/RequestPasswordReset (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService RequestPasswordReset $argv
end
function tokuly-identity-v1-auth-service-reset-password --description 'tokuly.identity.v1.AuthService/ResetPassword (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService ResetPassword $argv
end
function tokuly-identity-v1-auth-service-sign-in --description 'tokuly.identity.v1.AuthService/SignIn (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService SignIn $argv
end
function tokuly-identity-v1-auth-service-sign-out --description 'tokuly.identity.v1.AuthService/SignOut (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService SignOut $argv
end
function tokuly-identity-v1-auth-service-sign-up --description 'tokuly.identity.v1.AuthService/SignUp (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService SignUp $argv
end
function tokuly-identity-v1-auth-service-start-device-login --description 'tokuly.identity.v1.AuthService/StartDeviceLogin (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService StartDeviceLogin $argv
end
function tokuly-identity-v1-auth-service-switch-account --description 'tokuly.identity.v1.AuthService/SwitchAccount (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService SwitchAccount $argv
end
function tokuly-identity-v1-auth-service-verify-email --description 'tokuly.identity.v1.AuthService/VerifyEmail (unary)'
    tokuly-rpc tokuly.identity.v1.AuthService VerifyEmail $argv
end
function tokuly-identity-v1-profile-service-batch-get-users --description 'tokuly.identity.v1.ProfileService/BatchGetUsers (unary)'
    tokuly-rpc tokuly.identity.v1.ProfileService BatchGetUsers $argv
end
function tokuly-identity-v1-profile-service-get-profile --description 'tokuly.identity.v1.ProfileService/GetProfile (unary)'
    tokuly-rpc tokuly.identity.v1.ProfileService GetProfile $argv
end
function tokuly-identity-v1-profile-service-get-profile-views --description 'tokuly.identity.v1.ProfileService/GetProfileViews (unary)'
    tokuly-rpc tokuly.identity.v1.ProfileService GetProfileViews $argv
end
function tokuly-identity-v1-profile-service-list-profile-prompts --description 'tokuly.identity.v1.ProfileService/ListProfilePrompts (unary)'
    tokuly-rpc tokuly.identity.v1.ProfileService ListProfilePrompts $argv
end
function tokuly-identity-v1-profile-service-record-profile-view --description 'tokuly.identity.v1.ProfileService/RecordProfileView (unary)'
    tokuly-rpc tokuly.identity.v1.ProfileService RecordProfileView $argv
end
function tokuly-identity-v1-profile-service-search-users --description 'tokuly.identity.v1.ProfileService/SearchUsers (unary)'
    tokuly-rpc tokuly.identity.v1.ProfileService SearchUsers $argv
end
function tokuly-identity-v1-profile-service-suggest-profile-tags --description 'tokuly.identity.v1.ProfileService/SuggestProfileTags (unary)'
    tokuly-rpc tokuly.identity.v1.ProfileService SuggestProfileTags $argv
end
function tokuly-live-v1-clip-service-create-clip --description 'tokuly.live.v1.ClipService/CreateClip (unary)'
    tokuly-rpc tokuly.live.v1.ClipService CreateClip $argv
end
function tokuly-live-v1-clip-service-delete-clip --description 'tokuly.live.v1.ClipService/DeleteClip (unary)'
    tokuly-rpc tokuly.live.v1.ClipService DeleteClip $argv
end
function tokuly-live-v1-clip-service-get-clip --description 'tokuly.live.v1.ClipService/GetClip (unary)'
    tokuly-rpc tokuly.live.v1.ClipService GetClip $argv
end
function tokuly-live-v1-clip-service-list-clips --description 'tokuly.live.v1.ClipService/ListClips (unary)'
    tokuly-rpc tokuly.live.v1.ClipService ListClips $argv
end
function tokuly-live-v1-clip-service-update-clip --description 'tokuly.live.v1.ClipService/UpdateClip (unary)'
    tokuly-rpc tokuly.live.v1.ClipService UpdateClip $argv
end
function tokuly-live-v1-live-analytics-service-get-realtime-stats --description 'tokuly.live.v1.LiveAnalyticsService/GetRealtimeStats (unary)'
    tokuly-rpc tokuly.live.v1.LiveAnalyticsService GetRealtimeStats $argv
end
function tokuly-live-v1-live-analytics-service-get-stream-analytics --description 'tokuly.live.v1.LiveAnalyticsService/GetStreamAnalytics (unary)'
    tokuly-rpc tokuly.live.v1.LiveAnalyticsService GetStreamAnalytics $argv
end
function tokuly-live-v1-live-analytics-service-list-stream-reports --description 'tokuly.live.v1.LiveAnalyticsService/ListStreamReports (unary)'
    tokuly-rpc tokuly.live.v1.LiveAnalyticsService ListStreamReports $argv
end
function tokuly-live-v1-live-chat-service-add-moderator --description 'tokuly.live.v1.LiveChatService/AddModerator (unary)'
    tokuly-rpc tokuly.live.v1.LiveChatService AddModerator $argv
end
function tokuly-live-v1-live-chat-service-delete-chat-message --description 'tokuly.live.v1.LiveChatService/DeleteChatMessage (unary)'
    tokuly-rpc tokuly.live.v1.LiveChatService DeleteChatMessage $argv
end
function tokuly-live-v1-live-chat-service-get-banned-words --description 'tokuly.live.v1.LiveChatService/GetBannedWords (unary)'
    tokuly-rpc tokuly.live.v1.LiveChatService GetBannedWords $argv
end
function tokuly-live-v1-live-chat-service-list-chat-messages --description 'tokuly.live.v1.LiveChatService/ListChatMessages (unary)'
    tokuly-rpc tokuly.live.v1.LiveChatService ListChatMessages $argv
end
function tokuly-live-v1-live-chat-service-list-chat-replay --description 'tokuly.live.v1.LiveChatService/ListChatReplay (unary)'
    tokuly-rpc tokuly.live.v1.LiveChatService ListChatReplay $argv
end
function tokuly-live-v1-live-chat-service-list-chat-restrictions --description 'tokuly.live.v1.LiveChatService/ListChatRestrictions (unary)'
    tokuly-rpc tokuly.live.v1.LiveChatService ListChatRestrictions $argv
end
function tokuly-live-v1-live-chat-service-list-moderators --description 'tokuly.live.v1.LiveChatService/ListModerators (unary)'
    tokuly-rpc tokuly.live.v1.LiveChatService ListModerators $argv
end
function tokuly-live-v1-live-chat-service-pin-chat-message --description 'tokuly.live.v1.LiveChatService/PinChatMessage (unary)'
    tokuly-rpc tokuly.live.v1.LiveChatService PinChatMessage $argv
end
function tokuly-live-v1-live-chat-service-remove-moderator --description 'tokuly.live.v1.LiveChatService/RemoveModerator (unary)'
    tokuly-rpc tokuly.live.v1.LiveChatService RemoveModerator $argv
end
function tokuly-live-v1-live-chat-service-restrict-chat-user --description 'tokuly.live.v1.LiveChatService/RestrictChatUser (unary)'
    tokuly-rpc tokuly.live.v1.LiveChatService RestrictChatUser $argv
end
function tokuly-live-v1-live-chat-service-send-chat-message --description 'tokuly.live.v1.LiveChatService/SendChatMessage (unary)'
    tokuly-rpc tokuly.live.v1.LiveChatService SendChatMessage $argv
end
function tokuly-live-v1-live-chat-service-set-banned-words --description 'tokuly.live.v1.LiveChatService/SetBannedWords (unary)'
    tokuly-rpc tokuly.live.v1.LiveChatService SetBannedWords $argv
end
function tokuly-live-v1-live-chat-service-unpin-chat-message --description 'tokuly.live.v1.LiveChatService/UnpinChatMessage (unary)'
    tokuly-rpc tokuly.live.v1.LiveChatService UnpinChatMessage $argv
end
function tokuly-live-v1-live-chat-service-unrestrict-chat-user --description 'tokuly.live.v1.LiveChatService/UnrestrictChatUser (unary)'
    tokuly-rpc tokuly.live.v1.LiveChatService UnrestrictChatUser $argv
end
function tokuly-live-v1-live-chat-service-update-chat-settings --description 'tokuly.live.v1.LiveChatService/UpdateChatSettings (unary)'
    tokuly-rpc tokuly.live.v1.LiveChatService UpdateChatSettings $argv
end
function tokuly-live-v1-live-gift-service-get-gift-tiers --description 'tokuly.live.v1.LiveGiftService/GetGiftTiers (unary)'
    tokuly-rpc tokuly.live.v1.LiveGiftService GetGiftTiers $argv
end
function tokuly-live-v1-live-gift-service-list-received-gifts --description 'tokuly.live.v1.LiveGiftService/ListReceivedGifts (unary)'
    tokuly-rpc tokuly.live.v1.LiveGiftService ListReceivedGifts $argv
end
function tokuly-live-v1-live-gift-service-list-sent-gifts --description 'tokuly.live.v1.LiveGiftService/ListSentGifts (unary)'
    tokuly-rpc tokuly.live.v1.LiveGiftService ListSentGifts $argv
end
function tokuly-live-v1-live-gift-service-list-top-supporters --description 'tokuly.live.v1.LiveGiftService/ListTopSupporters (unary)'
    tokuly-rpc tokuly.live.v1.LiveGiftService ListTopSupporters $argv
end
function tokuly-live-v1-live-gift-service-send-gift --description 'tokuly.live.v1.LiveGiftService/SendGift (unary)'
    tokuly-rpc tokuly.live.v1.LiveGiftService SendGift $argv
end
function tokuly-live-v1-live-poll-service-create-poll --description 'tokuly.live.v1.LivePollService/CreatePoll (unary)'
    tokuly-rpc tokuly.live.v1.LivePollService CreatePoll $argv
end
function tokuly-live-v1-live-poll-service-end-poll --description 'tokuly.live.v1.LivePollService/EndPoll (unary)'
    tokuly-rpc tokuly.live.v1.LivePollService EndPoll $argv
end
function tokuly-live-v1-live-poll-service-list-polls --description 'tokuly.live.v1.LivePollService/ListPolls (unary)'
    tokuly-rpc tokuly.live.v1.LivePollService ListPolls $argv
end
function tokuly-live-v1-live-poll-service-vote-poll --description 'tokuly.live.v1.LivePollService/VotePoll (unary)'
    tokuly-rpc tokuly.live.v1.LivePollService VotePoll $argv
end
function tokuly-live-v1-live-stream-service-create-stream --description 'tokuly.live.v1.LiveStreamService/CreateStream (unary)'
    tokuly-rpc tokuly.live.v1.LiveStreamService CreateStream $argv
end
function tokuly-live-v1-live-stream-service-delete-stream --description 'tokuly.live.v1.LiveStreamService/DeleteStream (unary)'
    tokuly-rpc tokuly.live.v1.LiveStreamService DeleteStream $argv
end
function tokuly-live-v1-live-stream-service-end-stream --description 'tokuly.live.v1.LiveStreamService/EndStream (unary)'
    tokuly-rpc tokuly.live.v1.LiveStreamService EndStream $argv
end
function tokuly-live-v1-live-stream-service-get-ingest-info --description 'tokuly.live.v1.LiveStreamService/GetIngestInfo (unary)'
    tokuly-rpc tokuly.live.v1.LiveStreamService GetIngestInfo $argv
end
function tokuly-live-v1-live-stream-service-get-raid-settings --description 'tokuly.live.v1.LiveStreamService/GetRaidSettings (unary)'
    tokuly-rpc tokuly.live.v1.LiveStreamService GetRaidSettings $argv
end
function tokuly-live-v1-live-stream-service-get-stream --description 'tokuly.live.v1.LiveStreamService/GetStream (unary)'
    tokuly-rpc tokuly.live.v1.LiveStreamService GetStream $argv
end
function tokuly-live-v1-live-stream-service-list-channel-streams --description 'tokuly.live.v1.LiveStreamService/ListChannelStreams (unary)'
    tokuly-rpc tokuly.live.v1.LiveStreamService ListChannelStreams $argv
end
function tokuly-live-v1-live-stream-service-list-friend-streams --description 'tokuly.live.v1.LiveStreamService/ListFriendStreams (unary)'
    tokuly-rpc tokuly.live.v1.LiveStreamService ListFriendStreams $argv
end
function tokuly-live-v1-live-stream-service-list-live-streams --description 'tokuly.live.v1.LiveStreamService/ListLiveStreams (unary)'
    tokuly-rpc tokuly.live.v1.LiveStreamService ListLiveStreams $argv
end
function tokuly-live-v1-live-stream-service-list-subscribed-streams --description 'tokuly.live.v1.LiveStreamService/ListSubscribedStreams (unary)'
    tokuly-rpc tokuly.live.v1.LiveStreamService ListSubscribedStreams $argv
end
function tokuly-live-v1-live-stream-service-list-upcoming-streams --description 'tokuly.live.v1.LiveStreamService/ListUpcomingStreams (unary)'
    tokuly-rpc tokuly.live.v1.LiveStreamService ListUpcomingStreams $argv
end
function tokuly-live-v1-live-stream-service-list-viewers --description 'tokuly.live.v1.LiveStreamService/ListViewers (unary)'
    tokuly-rpc tokuly.live.v1.LiveStreamService ListViewers $argv
end
function tokuly-live-v1-live-stream-service-raid-stream --description 'tokuly.live.v1.LiveStreamService/RaidStream (unary)'
    tokuly-rpc tokuly.live.v1.LiveStreamService RaidStream $argv
end
function tokuly-live-v1-live-stream-service-report-watching --description 'tokuly.live.v1.LiveStreamService/ReportWatching (unary)'
    tokuly-rpc tokuly.live.v1.LiveStreamService ReportWatching $argv
end
function tokuly-live-v1-live-stream-service-rotate-stream-key --description 'tokuly.live.v1.LiveStreamService/RotateStreamKey (unary)'
    tokuly-rpc tokuly.live.v1.LiveStreamService RotateStreamKey $argv
end
function tokuly-live-v1-live-stream-service-set-raid-settings --description 'tokuly.live.v1.LiveStreamService/SetRaidSettings (unary)'
    tokuly-rpc tokuly.live.v1.LiveStreamService SetRaidSettings $argv
end
function tokuly-live-v1-live-stream-service-set-reminder --description 'tokuly.live.v1.LiveStreamService/SetReminder (unary)'
    tokuly-rpc tokuly.live.v1.LiveStreamService SetReminder $argv
end
function tokuly-live-v1-live-stream-service-start-stream --description 'tokuly.live.v1.LiveStreamService/StartStream (unary)'
    tokuly-rpc tokuly.live.v1.LiveStreamService StartStream $argv
end
function tokuly-live-v1-live-stream-service-update-stream --description 'tokuly.live.v1.LiveStreamService/UpdateStream (unary)'
    tokuly-rpc tokuly.live.v1.LiveStreamService UpdateStream $argv
end
function tokuly-live-v1-overlay-service-create-overlay --description 'tokuly.live.v1.OverlayService/CreateOverlay (unary)'
    tokuly-rpc tokuly.live.v1.OverlayService CreateOverlay $argv
end
function tokuly-live-v1-overlay-service-delete-overlay --description 'tokuly.live.v1.OverlayService/DeleteOverlay (unary)'
    tokuly-rpc tokuly.live.v1.OverlayService DeleteOverlay $argv
end
function tokuly-live-v1-overlay-service-get-overlay --description 'tokuly.live.v1.OverlayService/GetOverlay (unary)'
    tokuly-rpc tokuly.live.v1.OverlayService GetOverlay $argv
end
function tokuly-live-v1-overlay-service-list-overlay-presets --description 'tokuly.live.v1.OverlayService/ListOverlayPresets (unary)'
    tokuly-rpc tokuly.live.v1.OverlayService ListOverlayPresets $argv
end
function tokuly-live-v1-overlay-service-list-overlays --description 'tokuly.live.v1.OverlayService/ListOverlays (unary)'
    tokuly-rpc tokuly.live.v1.OverlayService ListOverlays $argv
end
function tokuly-live-v1-overlay-service-rotate-overlay-token --description 'tokuly.live.v1.OverlayService/RotateOverlayToken (unary)'
    tokuly-rpc tokuly.live.v1.OverlayService RotateOverlayToken $argv
end
function tokuly-live-v1-overlay-service-send-test-alert --description 'tokuly.live.v1.OverlayService/SendTestAlert (unary)'
    tokuly-rpc tokuly.live.v1.OverlayService SendTestAlert $argv
end
function tokuly-live-v1-overlay-service-update-overlay --description 'tokuly.live.v1.OverlayService/UpdateOverlay (unary)'
    tokuly-rpc tokuly.live.v1.OverlayService UpdateOverlay $argv
end
function tokuly-media-v1-media-service-abort-upload --description 'tokuly.media.v1.MediaService/AbortUpload (unary)'
    tokuly-rpc tokuly.media.v1.MediaService AbortUpload $argv
end
function tokuly-media-v1-media-service-batch-get-assets --description 'tokuly.media.v1.MediaService/BatchGetAssets (unary)'
    tokuly-rpc tokuly.media.v1.MediaService BatchGetAssets $argv
end
function tokuly-media-v1-media-service-complete-upload --description 'tokuly.media.v1.MediaService/CompleteUpload (unary)'
    tokuly-rpc tokuly.media.v1.MediaService CompleteUpload $argv
end
function tokuly-media-v1-media-service-create-upload --description 'tokuly.media.v1.MediaService/CreateUpload (unary)'
    tokuly-rpc tokuly.media.v1.MediaService CreateUpload $argv
end
function tokuly-media-v1-media-service-delete-asset --description 'tokuly.media.v1.MediaService/DeleteAsset (unary)'
    tokuly-rpc tokuly.media.v1.MediaService DeleteAsset $argv
end
function tokuly-media-v1-media-service-get-asset --description 'tokuly.media.v1.MediaService/GetAsset (unary)'
    tokuly-rpc tokuly.media.v1.MediaService GetAsset $argv
end
function tokuly-media-v1-media-service-get-link-preview --description 'tokuly.media.v1.MediaService/GetLinkPreview (unary)'
    tokuly-rpc tokuly.media.v1.MediaService GetLinkPreview $argv
end
function tokuly-media-v1-media-service-get-upload-parts --description 'tokuly.media.v1.MediaService/GetUploadParts (unary)'
    tokuly-rpc tokuly.media.v1.MediaService GetUploadParts $argv
end
function tokuly-media-v1-media-service-watch-asset --description 'tokuly.media.v1.MediaService/WatchAsset (server_streaming)'
    tokuly-rpc-stream tokuly.media.v1.MediaService WatchAsset $argv
end
function tokuly-moments-v1-moment-admin-service-list-prompt-regions --description 'tokuly.moments.v1.MomentAdminService/ListPromptRegions (unary)'
    tokuly-rpc tokuly.moments.v1.MomentAdminService ListPromptRegions $argv
end
function tokuly-moments-v1-moment-admin-service-send-prompt-now --description 'tokuly.moments.v1.MomentAdminService/SendPromptNow (unary)'
    tokuly-rpc tokuly.moments.v1.MomentAdminService SendPromptNow $argv
end
function tokuly-moments-v1-moment-reaction-service-delete-realmoji --description 'tokuly.moments.v1.MomentReactionService/DeleteRealmoji (unary)'
    tokuly-rpc tokuly.moments.v1.MomentReactionService DeleteRealmoji $argv
end
function tokuly-moments-v1-moment-reaction-service-list-reactions --description 'tokuly.moments.v1.MomentReactionService/ListReactions (unary)'
    tokuly-rpc tokuly.moments.v1.MomentReactionService ListReactions $argv
end
function tokuly-moments-v1-moment-reaction-service-list-realmojis --description 'tokuly.moments.v1.MomentReactionService/ListRealmojis (unary)'
    tokuly-rpc tokuly.moments.v1.MomentReactionService ListRealmojis $argv
end
function tokuly-moments-v1-moment-reaction-service-react --description 'tokuly.moments.v1.MomentReactionService/React (unary)'
    tokuly-rpc tokuly.moments.v1.MomentReactionService React $argv
end
function tokuly-moments-v1-moment-reaction-service-remove-reaction --description 'tokuly.moments.v1.MomentReactionService/RemoveReaction (unary)'
    tokuly-rpc tokuly.moments.v1.MomentReactionService RemoveReaction $argv
end
function tokuly-moments-v1-moment-reaction-service-set-realmoji --description 'tokuly.moments.v1.MomentReactionService/SetRealmoji (unary)'
    tokuly-rpc tokuly.moments.v1.MomentReactionService SetRealmoji $argv
end
function tokuly-moments-v1-moment-service-delete-moment --description 'tokuly.moments.v1.MomentService/DeleteMoment (unary)'
    tokuly-rpc tokuly.moments.v1.MomentService DeleteMoment $argv
end
function tokuly-moments-v1-moment-service-get-calendar --description 'tokuly.moments.v1.MomentService/GetCalendar (unary)'
    tokuly-rpc tokuly.moments.v1.MomentService GetCalendar $argv
end
function tokuly-moments-v1-moment-service-get-moment --description 'tokuly.moments.v1.MomentService/GetMoment (unary)'
    tokuly-rpc tokuly.moments.v1.MomentService GetMoment $argv
end
function tokuly-moments-v1-moment-service-get-moment-settings --description 'tokuly.moments.v1.MomentService/GetMomentSettings (unary)'
    tokuly-rpc tokuly.moments.v1.MomentService GetMomentSettings $argv
end
function tokuly-moments-v1-moment-service-get-today --description 'tokuly.moments.v1.MomentService/GetToday (unary)'
    tokuly-rpc tokuly.moments.v1.MomentService GetToday $argv
end
function tokuly-moments-v1-moment-service-list-friend-moments --description 'tokuly.moments.v1.MomentService/ListFriendMoments (unary)'
    tokuly-rpc tokuly.moments.v1.MomentService ListFriendMoments $argv
end
function tokuly-moments-v1-moment-service-list-map-moments --description 'tokuly.moments.v1.MomentService/ListMapMoments (unary)'
    tokuly-rpc tokuly.moments.v1.MomentService ListMapMoments $argv
end
function tokuly-moments-v1-moment-service-post-moment --description 'tokuly.moments.v1.MomentService/PostMoment (unary)'
    tokuly-rpc tokuly.moments.v1.MomentService PostMoment $argv
end
function tokuly-moments-v1-moment-service-update-moment-settings --description 'tokuly.moments.v1.MomentService/UpdateMomentSettings (unary)'
    tokuly-rpc tokuly.moments.v1.MomentService UpdateMomentSettings $argv
end
function tokuly-notes-v1-antenna-service-create-antenna --description 'tokuly.notes.v1.AntennaService/CreateAntenna (unary)'
    tokuly-rpc tokuly.notes.v1.AntennaService CreateAntenna $argv
end
function tokuly-notes-v1-antenna-service-delete-antenna --description 'tokuly.notes.v1.AntennaService/DeleteAntenna (unary)'
    tokuly-rpc tokuly.notes.v1.AntennaService DeleteAntenna $argv
end
function tokuly-notes-v1-antenna-service-get-antenna --description 'tokuly.notes.v1.AntennaService/GetAntenna (unary)'
    tokuly-rpc tokuly.notes.v1.AntennaService GetAntenna $argv
end
function tokuly-notes-v1-antenna-service-get-antenna-timeline --description 'tokuly.notes.v1.AntennaService/GetAntennaTimeline (unary)'
    tokuly-rpc tokuly.notes.v1.AntennaService GetAntennaTimeline $argv
end
function tokuly-notes-v1-antenna-service-list-antennas --description 'tokuly.notes.v1.AntennaService/ListAntennas (unary)'
    tokuly-rpc tokuly.notes.v1.AntennaService ListAntennas $argv
end
function tokuly-notes-v1-antenna-service-update-antenna --description 'tokuly.notes.v1.AntennaService/UpdateAntenna (unary)'
    tokuly-rpc tokuly.notes.v1.AntennaService UpdateAntenna $argv
end
function tokuly-notes-v1-clip-service-add-note-to-clip --description 'tokuly.notes.v1.ClipService/AddNoteToClip (unary)'
    tokuly-rpc tokuly.notes.v1.ClipService AddNoteToClip $argv
end
function tokuly-notes-v1-clip-service-create-clip --description 'tokuly.notes.v1.ClipService/CreateClip (unary)'
    tokuly-rpc tokuly.notes.v1.ClipService CreateClip $argv
end
function tokuly-notes-v1-clip-service-delete-clip --description 'tokuly.notes.v1.ClipService/DeleteClip (unary)'
    tokuly-rpc tokuly.notes.v1.ClipService DeleteClip $argv
end
function tokuly-notes-v1-clip-service-get-clip --description 'tokuly.notes.v1.ClipService/GetClip (unary)'
    tokuly-rpc tokuly.notes.v1.ClipService GetClip $argv
end
function tokuly-notes-v1-clip-service-get-clip-notes --description 'tokuly.notes.v1.ClipService/GetClipNotes (unary)'
    tokuly-rpc tokuly.notes.v1.ClipService GetClipNotes $argv
end
function tokuly-notes-v1-clip-service-list-clips --description 'tokuly.notes.v1.ClipService/ListClips (unary)'
    tokuly-rpc tokuly.notes.v1.ClipService ListClips $argv
end
function tokuly-notes-v1-clip-service-list-note-clips --description 'tokuly.notes.v1.ClipService/ListNoteClips (unary)'
    tokuly-rpc tokuly.notes.v1.ClipService ListNoteClips $argv
end
function tokuly-notes-v1-clip-service-remove-note-from-clip --description 'tokuly.notes.v1.ClipService/RemoveNoteFromClip (unary)'
    tokuly-rpc tokuly.notes.v1.ClipService RemoveNoteFromClip $argv
end
function tokuly-notes-v1-clip-service-update-clip --description 'tokuly.notes.v1.ClipService/UpdateClip (unary)'
    tokuly-rpc tokuly.notes.v1.ClipService UpdateClip $argv
end
function tokuly-notes-v1-note-channel-service-add-channel-moderator --description 'tokuly.notes.v1.NoteChannelService/AddChannelModerator (unary)'
    tokuly-rpc tokuly.notes.v1.NoteChannelService AddChannelModerator $argv
end
function tokuly-notes-v1-note-channel-service-archive-channel --description 'tokuly.notes.v1.NoteChannelService/ArchiveChannel (unary)'
    tokuly-rpc tokuly.notes.v1.NoteChannelService ArchiveChannel $argv
end
function tokuly-notes-v1-note-channel-service-create-channel --description 'tokuly.notes.v1.NoteChannelService/CreateChannel (unary)'
    tokuly-rpc tokuly.notes.v1.NoteChannelService CreateChannel $argv
end
function tokuly-notes-v1-note-channel-service-follow-channel --description 'tokuly.notes.v1.NoteChannelService/FollowChannel (unary)'
    tokuly-rpc tokuly.notes.v1.NoteChannelService FollowChannel $argv
end
function tokuly-notes-v1-note-channel-service-get-channel --description 'tokuly.notes.v1.NoteChannelService/GetChannel (unary)'
    tokuly-rpc tokuly.notes.v1.NoteChannelService GetChannel $argv
end
function tokuly-notes-v1-note-channel-service-get-channel-timeline --description 'tokuly.notes.v1.NoteChannelService/GetChannelTimeline (unary)'
    tokuly-rpc tokuly.notes.v1.NoteChannelService GetChannelTimeline $argv
end
function tokuly-notes-v1-note-channel-service-list-channel-moderators --description 'tokuly.notes.v1.NoteChannelService/ListChannelModerators (unary)'
    tokuly-rpc tokuly.notes.v1.NoteChannelService ListChannelModerators $argv
end
function tokuly-notes-v1-note-channel-service-list-channels --description 'tokuly.notes.v1.NoteChannelService/ListChannels (unary)'
    tokuly-rpc tokuly.notes.v1.NoteChannelService ListChannels $argv
end
function tokuly-notes-v1-note-channel-service-pin-channel-note --description 'tokuly.notes.v1.NoteChannelService/PinChannelNote (unary)'
    tokuly-rpc tokuly.notes.v1.NoteChannelService PinChannelNote $argv
end
function tokuly-notes-v1-note-channel-service-remove-channel-moderator --description 'tokuly.notes.v1.NoteChannelService/RemoveChannelModerator (unary)'
    tokuly-rpc tokuly.notes.v1.NoteChannelService RemoveChannelModerator $argv
end
function tokuly-notes-v1-note-channel-service-remove-channel-note --description 'tokuly.notes.v1.NoteChannelService/RemoveChannelNote (unary)'
    tokuly-rpc tokuly.notes.v1.NoteChannelService RemoveChannelNote $argv
end
function tokuly-notes-v1-note-channel-service-unfollow-channel --description 'tokuly.notes.v1.NoteChannelService/UnfollowChannel (unary)'
    tokuly-rpc tokuly.notes.v1.NoteChannelService UnfollowChannel $argv
end
function tokuly-notes-v1-note-channel-service-unpin-channel-note --description 'tokuly.notes.v1.NoteChannelService/UnpinChannelNote (unary)'
    tokuly-rpc tokuly.notes.v1.NoteChannelService UnpinChannelNote $argv
end
function tokuly-notes-v1-note-channel-service-update-channel --description 'tokuly.notes.v1.NoteChannelService/UpdateChannel (unary)'
    tokuly-rpc tokuly.notes.v1.NoteChannelService UpdateChannel $argv
end
function tokuly-notes-v1-note-draft-service-delete-draft --description 'tokuly.notes.v1.NoteDraftService/DeleteDraft (unary)'
    tokuly-rpc tokuly.notes.v1.NoteDraftService DeleteDraft $argv
end
function tokuly-notes-v1-note-draft-service-get-draft --description 'tokuly.notes.v1.NoteDraftService/GetDraft (unary)'
    tokuly-rpc tokuly.notes.v1.NoteDraftService GetDraft $argv
end
function tokuly-notes-v1-note-draft-service-list-drafts --description 'tokuly.notes.v1.NoteDraftService/ListDrafts (unary)'
    tokuly-rpc tokuly.notes.v1.NoteDraftService ListDrafts $argv
end
function tokuly-notes-v1-note-draft-service-publish-draft --description 'tokuly.notes.v1.NoteDraftService/PublishDraft (unary)'
    tokuly-rpc tokuly.notes.v1.NoteDraftService PublishDraft $argv
end
function tokuly-notes-v1-note-draft-service-save-draft --description 'tokuly.notes.v1.NoteDraftService/SaveDraft (unary)'
    tokuly-rpc tokuly.notes.v1.NoteDraftService SaveDraft $argv
end
function tokuly-notes-v1-note-list-service-add-list-members --description 'tokuly.notes.v1.NoteListService/AddListMembers (unary)'
    tokuly-rpc tokuly.notes.v1.NoteListService AddListMembers $argv
end
function tokuly-notes-v1-note-list-service-create-list --description 'tokuly.notes.v1.NoteListService/CreateList (unary)'
    tokuly-rpc tokuly.notes.v1.NoteListService CreateList $argv
end
function tokuly-notes-v1-note-list-service-delete-list --description 'tokuly.notes.v1.NoteListService/DeleteList (unary)'
    tokuly-rpc tokuly.notes.v1.NoteListService DeleteList $argv
end
function tokuly-notes-v1-note-list-service-follow-list --description 'tokuly.notes.v1.NoteListService/FollowList (unary)'
    tokuly-rpc tokuly.notes.v1.NoteListService FollowList $argv
end
function tokuly-notes-v1-note-list-service-get-list --description 'tokuly.notes.v1.NoteListService/GetList (unary)'
    tokuly-rpc tokuly.notes.v1.NoteListService GetList $argv
end
function tokuly-notes-v1-note-list-service-get-list-timeline --description 'tokuly.notes.v1.NoteListService/GetListTimeline (unary)'
    tokuly-rpc tokuly.notes.v1.NoteListService GetListTimeline $argv
end
function tokuly-notes-v1-note-list-service-leave-list --description 'tokuly.notes.v1.NoteListService/LeaveList (unary)'
    tokuly-rpc tokuly.notes.v1.NoteListService LeaveList $argv
end
function tokuly-notes-v1-note-list-service-list-followed-lists --description 'tokuly.notes.v1.NoteListService/ListFollowedLists (unary)'
    tokuly-rpc tokuly.notes.v1.NoteListService ListFollowedLists $argv
end
function tokuly-notes-v1-note-list-service-list-list-members --description 'tokuly.notes.v1.NoteListService/ListListMembers (unary)'
    tokuly-rpc tokuly.notes.v1.NoteListService ListListMembers $argv
end
function tokuly-notes-v1-note-list-service-list-lists --description 'tokuly.notes.v1.NoteListService/ListLists (unary)'
    tokuly-rpc tokuly.notes.v1.NoteListService ListLists $argv
end
function tokuly-notes-v1-note-list-service-list-lists-containing-me --description 'tokuly.notes.v1.NoteListService/ListListsContainingMe (unary)'
    tokuly-rpc tokuly.notes.v1.NoteListService ListListsContainingMe $argv
end
function tokuly-notes-v1-note-list-service-remove-list-members --description 'tokuly.notes.v1.NoteListService/RemoveListMembers (unary)'
    tokuly-rpc tokuly.notes.v1.NoteListService RemoveListMembers $argv
end
function tokuly-notes-v1-note-list-service-unfollow-list --description 'tokuly.notes.v1.NoteListService/UnfollowList (unary)'
    tokuly-rpc tokuly.notes.v1.NoteListService UnfollowList $argv
end
function tokuly-notes-v1-note-list-service-update-list --description 'tokuly.notes.v1.NoteListService/UpdateList (unary)'
    tokuly-rpc tokuly.notes.v1.NoteListService UpdateList $argv
end
function tokuly-notes-v1-note-mute-service-get-mute-settings --description 'tokuly.notes.v1.NoteMuteService/GetMuteSettings (unary)'
    tokuly-rpc tokuly.notes.v1.NoteMuteService GetMuteSettings $argv
end
function tokuly-notes-v1-note-mute-service-hide-renotes-from --description 'tokuly.notes.v1.NoteMuteService/HideRenotesFrom (unary)'
    tokuly-rpc tokuly.notes.v1.NoteMuteService HideRenotesFrom $argv
end
function tokuly-notes-v1-note-mute-service-mute-thread --description 'tokuly.notes.v1.NoteMuteService/MuteThread (unary)'
    tokuly-rpc tokuly.notes.v1.NoteMuteService MuteThread $argv
end
function tokuly-notes-v1-note-mute-service-show-renotes-from --description 'tokuly.notes.v1.NoteMuteService/ShowRenotesFrom (unary)'
    tokuly-rpc tokuly.notes.v1.NoteMuteService ShowRenotesFrom $argv
end
function tokuly-notes-v1-note-mute-service-unmute-thread --description 'tokuly.notes.v1.NoteMuteService/UnmuteThread (unary)'
    tokuly-rpc tokuly.notes.v1.NoteMuteService UnmuteThread $argv
end
function tokuly-notes-v1-note-mute-service-update-muted-words --description 'tokuly.notes.v1.NoteMuteService/UpdateMutedWords (unary)'
    tokuly-rpc tokuly.notes.v1.NoteMuteService UpdateMutedWords $argv
end
function tokuly-notes-v1-note-service-agree-to-note-rules --description 'tokuly.notes.v1.NoteService/AgreeToNoteRules (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService AgreeToNoteRules $argv
end
function tokuly-notes-v1-note-service-batch-get-notes --description 'tokuly.notes.v1.NoteService/BatchGetNotes (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService BatchGetNotes $argv
end
function tokuly-notes-v1-note-service-create-note --description 'tokuly.notes.v1.NoteService/CreateNote (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService CreateNote $argv
end
function tokuly-notes-v1-note-service-delete-note --description 'tokuly.notes.v1.NoteService/DeleteNote (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService DeleteNote $argv
end
function tokuly-notes-v1-note-service-edit-note --description 'tokuly.notes.v1.NoteService/EditNote (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService EditNote $argv
end
function tokuly-notes-v1-note-service-get-following-timeline --description 'tokuly.notes.v1.NoteService/GetFollowingTimeline (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService GetFollowingTimeline $argv
end
function tokuly-notes-v1-note-service-get-global-timeline --description 'tokuly.notes.v1.NoteService/GetGlobalTimeline (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService GetGlobalTimeline $argv
end
function tokuly-notes-v1-note-service-get-hashtag-timeline --description 'tokuly.notes.v1.NoteService/GetHashtagTimeline (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService GetHashtagTimeline $argv
end
function tokuly-notes-v1-note-service-get-home-timeline --description 'tokuly.notes.v1.NoteService/GetHomeTimeline (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService GetHomeTimeline $argv
end
function tokuly-notes-v1-note-service-get-mentions-timeline --description 'tokuly.notes.v1.NoteService/GetMentionsTimeline (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService GetMentionsTimeline $argv
end
function tokuly-notes-v1-note-service-get-note --description 'tokuly.notes.v1.NoteService/GetNote (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService GetNote $argv
end
function tokuly-notes-v1-note-service-get-note-analytics --description 'tokuly.notes.v1.NoteService/GetNoteAnalytics (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService GetNoteAnalytics $argv
end
function tokuly-notes-v1-note-service-get-note-rules --description 'tokuly.notes.v1.NoteService/GetNoteRules (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService GetNoteRules $argv
end
function tokuly-notes-v1-note-service-get-note-thread --description 'tokuly.notes.v1.NoteService/GetNoteThread (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService GetNoteThread $argv
end
function tokuly-notes-v1-note-service-get-user-timeline --description 'tokuly.notes.v1.NoteService/GetUserTimeline (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService GetUserTimeline $argv
end
function tokuly-notes-v1-note-service-like-note --description 'tokuly.notes.v1.NoteService/LikeNote (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService LikeNote $argv
end
function tokuly-notes-v1-note-service-list-note-edits --description 'tokuly.notes.v1.NoteService/ListNoteEdits (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService ListNoteEdits $argv
end
function tokuly-notes-v1-note-service-list-note-likers --description 'tokuly.notes.v1.NoteService/ListNoteLikers (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService ListNoteLikers $argv
end
function tokuly-notes-v1-note-service-list-note-quotes --description 'tokuly.notes.v1.NoteService/ListNoteQuotes (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService ListNoteQuotes $argv
end
function tokuly-notes-v1-note-service-list-note-renoters --description 'tokuly.notes.v1.NoteService/ListNoteRenoters (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService ListNoteRenoters $argv
end
function tokuly-notes-v1-note-service-list-trending-hashtags --description 'tokuly.notes.v1.NoteService/ListTrendingHashtags (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService ListTrendingHashtags $argv
end
function tokuly-notes-v1-note-service-list-trending-notes --description 'tokuly.notes.v1.NoteService/ListTrendingNotes (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService ListTrendingNotes $argv
end
function tokuly-notes-v1-note-service-pin-note --description 'tokuly.notes.v1.NoteService/PinNote (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService PinNote $argv
end
function tokuly-notes-v1-note-service-record-note-views --description 'tokuly.notes.v1.NoteService/RecordNoteViews (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService RecordNoteViews $argv
end
function tokuly-notes-v1-note-service-redraft-note --description 'tokuly.notes.v1.NoteService/RedraftNote (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService RedraftNote $argv
end
function tokuly-notes-v1-note-service-renote-note --description 'tokuly.notes.v1.NoteService/RenoteNote (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService RenoteNote $argv
end
function tokuly-notes-v1-note-service-search-hashtags --description 'tokuly.notes.v1.NoteService/SearchHashtags (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService SearchHashtags $argv
end
function tokuly-notes-v1-note-service-set-note-visibility --description 'tokuly.notes.v1.NoteService/SetNoteVisibility (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService SetNoteVisibility $argv
end
function tokuly-notes-v1-note-service-undo-renote --description 'tokuly.notes.v1.NoteService/UndoRenote (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService UndoRenote $argv
end
function tokuly-notes-v1-note-service-unlike-note --description 'tokuly.notes.v1.NoteService/UnlikeNote (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService UnlikeNote $argv
end
function tokuly-notes-v1-note-service-unpin-note --description 'tokuly.notes.v1.NoteService/UnpinNote (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService UnpinNote $argv
end
function tokuly-notes-v1-note-service-vote-poll --description 'tokuly.notes.v1.NoteService/VotePoll (unary)'
    tokuly-rpc tokuly.notes.v1.NoteService VotePoll $argv
end
function tokuly-notes-v1-story-service-create-highlight --description 'tokuly.notes.v1.StoryService/CreateHighlight (unary)'
    tokuly-rpc tokuly.notes.v1.StoryService CreateHighlight $argv
end
function tokuly-notes-v1-story-service-create-story --description 'tokuly.notes.v1.StoryService/CreateStory (unary)'
    tokuly-rpc tokuly.notes.v1.StoryService CreateStory $argv
end
function tokuly-notes-v1-story-service-delete-highlight --description 'tokuly.notes.v1.StoryService/DeleteHighlight (unary)'
    tokuly-rpc tokuly.notes.v1.StoryService DeleteHighlight $argv
end
function tokuly-notes-v1-story-service-delete-story --description 'tokuly.notes.v1.StoryService/DeleteStory (unary)'
    tokuly-rpc tokuly.notes.v1.StoryService DeleteStory $argv
end
function tokuly-notes-v1-story-service-get-highlight --description 'tokuly.notes.v1.StoryService/GetHighlight (unary)'
    tokuly-rpc tokuly.notes.v1.StoryService GetHighlight $argv
end
function tokuly-notes-v1-story-service-get-story --description 'tokuly.notes.v1.StoryService/GetStory (unary)'
    tokuly-rpc tokuly.notes.v1.StoryService GetStory $argv
end
function tokuly-notes-v1-story-service-get-story-calendar --description 'tokuly.notes.v1.StoryService/GetStoryCalendar (unary)'
    tokuly-rpc tokuly.notes.v1.StoryService GetStoryCalendar $argv
end
function tokuly-notes-v1-story-service-get-story-tray --description 'tokuly.notes.v1.StoryService/GetStoryTray (unary)'
    tokuly-rpc tokuly.notes.v1.StoryService GetStoryTray $argv
end
function tokuly-notes-v1-story-service-list-archived-stories --description 'tokuly.notes.v1.StoryService/ListArchivedStories (unary)'
    tokuly-rpc tokuly.notes.v1.StoryService ListArchivedStories $argv
end
function tokuly-notes-v1-story-service-list-highlights --description 'tokuly.notes.v1.StoryService/ListHighlights (unary)'
    tokuly-rpc tokuly.notes.v1.StoryService ListHighlights $argv
end
function tokuly-notes-v1-story-service-list-story-viewers --description 'tokuly.notes.v1.StoryService/ListStoryViewers (unary)'
    tokuly-rpc tokuly.notes.v1.StoryService ListStoryViewers $argv
end
function tokuly-notes-v1-story-service-list-user-stories --description 'tokuly.notes.v1.StoryService/ListUserStories (unary)'
    tokuly-rpc tokuly.notes.v1.StoryService ListUserStories $argv
end
function tokuly-notes-v1-story-service-mark-story-viewed --description 'tokuly.notes.v1.StoryService/MarkStoryViewed (unary)'
    tokuly-rpc tokuly.notes.v1.StoryService MarkStoryViewed $argv
end
function tokuly-notes-v1-story-service-react-to-story --description 'tokuly.notes.v1.StoryService/ReactToStory (unary)'
    tokuly-rpc tokuly.notes.v1.StoryService ReactToStory $argv
end
function tokuly-notes-v1-story-service-remove-story-reaction --description 'tokuly.notes.v1.StoryService/RemoveStoryReaction (unary)'
    tokuly-rpc tokuly.notes.v1.StoryService RemoveStoryReaction $argv
end
function tokuly-notes-v1-story-service-reorder-highlights --description 'tokuly.notes.v1.StoryService/ReorderHighlights (unary)'
    tokuly-rpc tokuly.notes.v1.StoryService ReorderHighlights $argv
end
function tokuly-notes-v1-story-service-update-highlight --description 'tokuly.notes.v1.StoryService/UpdateHighlight (unary)'
    tokuly-rpc tokuly.notes.v1.StoryService UpdateHighlight $argv
end
function tokuly-notify-v1-inbox-service-clear-notifications --description 'tokuly.notify.v1.InboxService/ClearNotifications (unary)'
    tokuly-rpc tokuly.notify.v1.InboxService ClearNotifications $argv
end
function tokuly-notify-v1-inbox-service-delete-notifications --description 'tokuly.notify.v1.InboxService/DeleteNotifications (unary)'
    tokuly-rpc tokuly.notify.v1.InboxService DeleteNotifications $argv
end
function tokuly-notify-v1-inbox-service-get-unread-count --description 'tokuly.notify.v1.InboxService/GetUnreadCount (unary)'
    tokuly-rpc tokuly.notify.v1.InboxService GetUnreadCount $argv
end
function tokuly-notify-v1-inbox-service-list-notifications --description 'tokuly.notify.v1.InboxService/ListNotifications (unary)'
    tokuly-rpc tokuly.notify.v1.InboxService ListNotifications $argv
end
function tokuly-notify-v1-inbox-service-mark-read --description 'tokuly.notify.v1.InboxService/MarkRead (unary)'
    tokuly-rpc tokuly.notify.v1.InboxService MarkRead $argv
end
function tokuly-notify-v1-preferences-service-get-preferences --description 'tokuly.notify.v1.PreferencesService/GetPreferences (unary)'
    tokuly-rpc tokuly.notify.v1.PreferencesService GetPreferences $argv
end
function tokuly-notify-v1-preferences-service-list-muted-users --description 'tokuly.notify.v1.PreferencesService/ListMutedUsers (unary)'
    tokuly-rpc tokuly.notify.v1.PreferencesService ListMutedUsers $argv
end
function tokuly-notify-v1-preferences-service-mute-user --description 'tokuly.notify.v1.PreferencesService/MuteUser (unary)'
    tokuly-rpc tokuly.notify.v1.PreferencesService MuteUser $argv
end
function tokuly-notify-v1-preferences-service-pause-push --description 'tokuly.notify.v1.PreferencesService/PausePush (unary)'
    tokuly-rpc tokuly.notify.v1.PreferencesService PausePush $argv
end
function tokuly-notify-v1-preferences-service-resume-push --description 'tokuly.notify.v1.PreferencesService/ResumePush (unary)'
    tokuly-rpc tokuly.notify.v1.PreferencesService ResumePush $argv
end
function tokuly-notify-v1-preferences-service-unmute-user --description 'tokuly.notify.v1.PreferencesService/UnmuteUser (unary)'
    tokuly-rpc tokuly.notify.v1.PreferencesService UnmuteUser $argv
end
function tokuly-notify-v1-preferences-service-update-preferences --description 'tokuly.notify.v1.PreferencesService/UpdatePreferences (unary)'
    tokuly-rpc tokuly.notify.v1.PreferencesService UpdatePreferences $argv
end
function tokuly-notify-v1-push-service-get-push-config --description 'tokuly.notify.v1.PushService/GetPushConfig (unary)'
    tokuly-rpc tokuly.notify.v1.PushService GetPushConfig $argv
end
function tokuly-notify-v1-push-service-list-devices --description 'tokuly.notify.v1.PushService/ListDevices (unary)'
    tokuly-rpc tokuly.notify.v1.PushService ListDevices $argv
end
function tokuly-notify-v1-push-service-register-device --description 'tokuly.notify.v1.PushService/RegisterDevice (unary)'
    tokuly-rpc tokuly.notify.v1.PushService RegisterDevice $argv
end
function tokuly-notify-v1-push-service-send-test-push --description 'tokuly.notify.v1.PushService/SendTestPush (unary)'
    tokuly-rpc tokuly.notify.v1.PushService SendTestPush $argv
end
function tokuly-notify-v1-push-service-unregister-device --description 'tokuly.notify.v1.PushService/UnregisterDevice (unary)'
    tokuly-rpc tokuly.notify.v1.PushService UnregisterDevice $argv
end
function tokuly-plans-v1-anniversary-service-create-countdown --description 'tokuly.plans.v1.AnniversaryService/CreateCountdown (unary)'
    tokuly-rpc tokuly.plans.v1.AnniversaryService CreateCountdown $argv
end
function tokuly-plans-v1-anniversary-service-delete-countdown --description 'tokuly.plans.v1.AnniversaryService/DeleteCountdown (unary)'
    tokuly-rpc tokuly.plans.v1.AnniversaryService DeleteCountdown $argv
end
function tokuly-plans-v1-anniversary-service-end-anniversary --description 'tokuly.plans.v1.AnniversaryService/EndAnniversary (unary)'
    tokuly-rpc tokuly.plans.v1.AnniversaryService EndAnniversary $argv
end
function tokuly-plans-v1-anniversary-service-get-countdown --description 'tokuly.plans.v1.AnniversaryService/GetCountdown (unary)'
    tokuly-rpc tokuly.plans.v1.AnniversaryService GetCountdown $argv
end
function tokuly-plans-v1-anniversary-service-get-plans-settings --description 'tokuly.plans.v1.AnniversaryService/GetPlansSettings (unary)'
    tokuly-rpc tokuly.plans.v1.AnniversaryService GetPlansSettings $argv
end
function tokuly-plans-v1-anniversary-service-invite-couple --description 'tokuly.plans.v1.AnniversaryService/InviteCouple (unary)'
    tokuly-rpc tokuly.plans.v1.AnniversaryService InviteCouple $argv
end
function tokuly-plans-v1-anniversary-service-list-anniversaries --description 'tokuly.plans.v1.AnniversaryService/ListAnniversaries (unary)'
    tokuly-rpc tokuly.plans.v1.AnniversaryService ListAnniversaries $argv
end
function tokuly-plans-v1-anniversary-service-list-birthdays --description 'tokuly.plans.v1.AnniversaryService/ListBirthdays (unary)'
    tokuly-rpc tokuly.plans.v1.AnniversaryService ListBirthdays $argv
end
function tokuly-plans-v1-anniversary-service-list-countdowns --description 'tokuly.plans.v1.AnniversaryService/ListCountdowns (unary)'
    tokuly-rpc tokuly.plans.v1.AnniversaryService ListCountdowns $argv
end
function tokuly-plans-v1-anniversary-service-respond-couple-invite --description 'tokuly.plans.v1.AnniversaryService/RespondCoupleInvite (unary)'
    tokuly-rpc tokuly.plans.v1.AnniversaryService RespondCoupleInvite $argv
end
function tokuly-plans-v1-anniversary-service-start-friendship-counter --description 'tokuly.plans.v1.AnniversaryService/StartFriendshipCounter (unary)'
    tokuly-rpc tokuly.plans.v1.AnniversaryService StartFriendshipCounter $argv
end
function tokuly-plans-v1-anniversary-service-update-anniversary --description 'tokuly.plans.v1.AnniversaryService/UpdateAnniversary (unary)'
    tokuly-rpc tokuly.plans.v1.AnniversaryService UpdateAnniversary $argv
end
function tokuly-plans-v1-anniversary-service-update-countdown --description 'tokuly.plans.v1.AnniversaryService/UpdateCountdown (unary)'
    tokuly-rpc tokuly.plans.v1.AnniversaryService UpdateCountdown $argv
end
function tokuly-plans-v1-anniversary-service-update-plans-settings --description 'tokuly.plans.v1.AnniversaryService/UpdatePlansSettings (unary)'
    tokuly-rpc tokuly.plans.v1.AnniversaryService UpdatePlansSettings $argv
end
function tokuly-plans-v1-calendar-service-get-calendar --description 'tokuly.plans.v1.CalendarService/GetCalendar (unary)'
    tokuly-rpc tokuly.plans.v1.CalendarService GetCalendar $argv
end
function tokuly-plans-v1-free-service-answer-free-status --description 'tokuly.plans.v1.FreeService/AnswerFreeStatus (unary)'
    tokuly-rpc tokuly.plans.v1.FreeService AnswerFreeStatus $argv
end
function tokuly-plans-v1-free-service-clear-free-status --description 'tokuly.plans.v1.FreeService/ClearFreeStatus (unary)'
    tokuly-rpc tokuly.plans.v1.FreeService ClearFreeStatus $argv
end
function tokuly-plans-v1-free-service-get-free-status --description 'tokuly.plans.v1.FreeService/GetFreeStatus (unary)'
    tokuly-rpc tokuly.plans.v1.FreeService GetFreeStatus $argv
end
function tokuly-plans-v1-free-service-list-free-alerts --description 'tokuly.plans.v1.FreeService/ListFreeAlerts (unary)'
    tokuly-rpc tokuly.plans.v1.FreeService ListFreeAlerts $argv
end
function tokuly-plans-v1-free-service-list-free-answers --description 'tokuly.plans.v1.FreeService/ListFreeAnswers (unary)'
    tokuly-rpc tokuly.plans.v1.FreeService ListFreeAnswers $argv
end
function tokuly-plans-v1-free-service-list-free-friends --description 'tokuly.plans.v1.FreeService/ListFreeFriends (unary)'
    tokuly-rpc tokuly.plans.v1.FreeService ListFreeFriends $argv
end
function tokuly-plans-v1-free-service-set-free-alert --description 'tokuly.plans.v1.FreeService/SetFreeAlert (unary)'
    tokuly-rpc tokuly.plans.v1.FreeService SetFreeAlert $argv
end
function tokuly-plans-v1-free-service-set-free-status --description 'tokuly.plans.v1.FreeService/SetFreeStatus (unary)'
    tokuly-rpc tokuly.plans.v1.FreeService SetFreeStatus $argv
end
function tokuly-plans-v1-plan-service-add-checklist-item --description 'tokuly.plans.v1.PlanService/AddChecklistItem (unary)'
    tokuly-rpc tokuly.plans.v1.PlanService AddChecklistItem $argv
end
function tokuly-plans-v1-plan-service-add-expense --description 'tokuly.plans.v1.PlanService/AddExpense (unary)'
    tokuly-rpc tokuly.plans.v1.PlanService AddExpense $argv
end
function tokuly-plans-v1-plan-service-cancel-plan --description 'tokuly.plans.v1.PlanService/CancelPlan (unary)'
    tokuly-rpc tokuly.plans.v1.PlanService CancelPlan $argv
end
function tokuly-plans-v1-plan-service-create-plan --description 'tokuly.plans.v1.PlanService/CreatePlan (unary)'
    tokuly-rpc tokuly.plans.v1.PlanService CreatePlan $argv
end
function tokuly-plans-v1-plan-service-get-plan --description 'tokuly.plans.v1.PlanService/GetPlan (unary)'
    tokuly-rpc tokuly.plans.v1.PlanService GetPlan $argv
end
function tokuly-plans-v1-plan-service-get-split --description 'tokuly.plans.v1.PlanService/GetSplit (unary)'
    tokuly-rpc tokuly.plans.v1.PlanService GetSplit $argv
end
function tokuly-plans-v1-plan-service-invite-to-plan --description 'tokuly.plans.v1.PlanService/InviteToPlan (unary)'
    tokuly-rpc tokuly.plans.v1.PlanService InviteToPlan $argv
end
function tokuly-plans-v1-plan-service-leave-plan --description 'tokuly.plans.v1.PlanService/LeavePlan (unary)'
    tokuly-rpc tokuly.plans.v1.PlanService LeavePlan $argv
end
function tokuly-plans-v1-plan-service-list-expenses --description 'tokuly.plans.v1.PlanService/ListExpenses (unary)'
    tokuly-rpc tokuly.plans.v1.PlanService ListExpenses $argv
end
function tokuly-plans-v1-plan-service-list-plans --description 'tokuly.plans.v1.PlanService/ListPlans (unary)'
    tokuly-rpc tokuly.plans.v1.PlanService ListPlans $argv
end
function tokuly-plans-v1-plan-service-remove-checklist-item --description 'tokuly.plans.v1.PlanService/RemoveChecklistItem (unary)'
    tokuly-rpc tokuly.plans.v1.PlanService RemoveChecklistItem $argv
end
function tokuly-plans-v1-plan-service-remove-expense --description 'tokuly.plans.v1.PlanService/RemoveExpense (unary)'
    tokuly-rpc tokuly.plans.v1.PlanService RemoveExpense $argv
end
function tokuly-plans-v1-plan-service-remove-plan-participant --description 'tokuly.plans.v1.PlanService/RemovePlanParticipant (unary)'
    tokuly-rpc tokuly.plans.v1.PlanService RemovePlanParticipant $argv
end
function tokuly-plans-v1-plan-service-remove-settlement --description 'tokuly.plans.v1.PlanService/RemoveSettlement (unary)'
    tokuly-rpc tokuly.plans.v1.PlanService RemoveSettlement $argv
end
function tokuly-plans-v1-plan-service-respond-to-plan --description 'tokuly.plans.v1.PlanService/RespondToPlan (unary)'
    tokuly-rpc tokuly.plans.v1.PlanService RespondToPlan $argv
end
function tokuly-plans-v1-plan-service-set-plan-role --description 'tokuly.plans.v1.PlanService/SetPlanRole (unary)'
    tokuly-rpc tokuly.plans.v1.PlanService SetPlanRole $argv
end
function tokuly-plans-v1-plan-service-settle-transfer --description 'tokuly.plans.v1.PlanService/SettleTransfer (unary)'
    tokuly-rpc tokuly.plans.v1.PlanService SettleTransfer $argv
end
function tokuly-plans-v1-plan-service-update-checklist-item --description 'tokuly.plans.v1.PlanService/UpdateChecklistItem (unary)'
    tokuly-rpc tokuly.plans.v1.PlanService UpdateChecklistItem $argv
end
function tokuly-plans-v1-plan-service-update-expense --description 'tokuly.plans.v1.PlanService/UpdateExpense (unary)'
    tokuly-rpc tokuly.plans.v1.PlanService UpdateExpense $argv
end
function tokuly-plans-v1-plan-service-update-plan --description 'tokuly.plans.v1.PlanService/UpdatePlan (unary)'
    tokuly-rpc tokuly.plans.v1.PlanService UpdatePlan $argv
end
function tokuly-plans-v1-poll-service-answer-poll --description 'tokuly.plans.v1.PollService/AnswerPoll (unary)'
    tokuly-rpc tokuly.plans.v1.PollService AnswerPoll $argv
end
function tokuly-plans-v1-poll-service-close-poll --description 'tokuly.plans.v1.PollService/ClosePoll (unary)'
    tokuly-rpc tokuly.plans.v1.PollService ClosePoll $argv
end
function tokuly-plans-v1-poll-service-create-poll --description 'tokuly.plans.v1.PollService/CreatePoll (unary)'
    tokuly-rpc tokuly.plans.v1.PollService CreatePoll $argv
end
function tokuly-plans-v1-poll-service-delete-poll --description 'tokuly.plans.v1.PollService/DeletePoll (unary)'
    tokuly-rpc tokuly.plans.v1.PollService DeletePoll $argv
end
function tokuly-plans-v1-poll-service-finalize-poll --description 'tokuly.plans.v1.PollService/FinalizePoll (unary)'
    tokuly-rpc tokuly.plans.v1.PollService FinalizePoll $argv
end
function tokuly-plans-v1-poll-service-get-poll --description 'tokuly.plans.v1.PollService/GetPoll (unary)'
    tokuly-rpc tokuly.plans.v1.PollService GetPoll $argv
end
function tokuly-plans-v1-poll-service-invite-to-poll --description 'tokuly.plans.v1.PollService/InviteToPoll (unary)'
    tokuly-rpc tokuly.plans.v1.PollService InviteToPoll $argv
end
function tokuly-plans-v1-poll-service-leave-poll --description 'tokuly.plans.v1.PollService/LeavePoll (unary)'
    tokuly-rpc tokuly.plans.v1.PollService LeavePoll $argv
end
function tokuly-plans-v1-poll-service-list-polls --description 'tokuly.plans.v1.PollService/ListPolls (unary)'
    tokuly-rpc tokuly.plans.v1.PollService ListPolls $argv
end
function tokuly-plans-v1-poll-service-remind-poll-participants --description 'tokuly.plans.v1.PollService/RemindPollParticipants (unary)'
    tokuly-rpc tokuly.plans.v1.PollService RemindPollParticipants $argv
end
function tokuly-plans-v1-poll-service-remove-poll-participant --description 'tokuly.plans.v1.PollService/RemovePollParticipant (unary)'
    tokuly-rpc tokuly.plans.v1.PollService RemovePollParticipant $argv
end
function tokuly-plans-v1-poll-service-reopen-poll --description 'tokuly.plans.v1.PollService/ReopenPoll (unary)'
    tokuly-rpc tokuly.plans.v1.PollService ReopenPoll $argv
end
function tokuly-plans-v1-poll-service-update-poll --description 'tokuly.plans.v1.PollService/UpdatePoll (unary)'
    tokuly-rpc tokuly.plans.v1.PollService UpdatePoll $argv
end
function tokuly-quest-v1-badge-service-get-badge --description 'tokuly.quest.v1.BadgeService/GetBadge (unary)'
    tokuly-rpc tokuly.quest.v1.BadgeService GetBadge $argv
end
function tokuly-quest-v1-badge-service-list-badge-catalog --description 'tokuly.quest.v1.BadgeService/ListBadgeCatalog (unary)'
    tokuly-rpc tokuly.quest.v1.BadgeService ListBadgeCatalog $argv
end
function tokuly-quest-v1-badge-service-list-user-badges --description 'tokuly.quest.v1.BadgeService/ListUserBadges (unary)'
    tokuly-rpc tokuly.quest.v1.BadgeService ListUserBadges $argv
end
function tokuly-quest-v1-badge-service-set-showcase --description 'tokuly.quest.v1.BadgeService/SetShowcase (unary)'
    tokuly-rpc tokuly.quest.v1.BadgeService SetShowcase $argv
end
function tokuly-quest-v1-badge-service-set-title --description 'tokuly.quest.v1.BadgeService/SetTitle (unary)'
    tokuly-rpc tokuly.quest.v1.BadgeService SetTitle $argv
end
function tokuly-quest-v1-leaderboard-service-get-leaderboard --description 'tokuly.quest.v1.LeaderboardService/GetLeaderboard (unary)'
    tokuly-rpc tokuly.quest.v1.LeaderboardService GetLeaderboard $argv
end
function tokuly-quest-v1-leaderboard-service-get-season --description 'tokuly.quest.v1.LeaderboardService/GetSeason (unary)'
    tokuly-rpc tokuly.quest.v1.LeaderboardService GetSeason $argv
end
function tokuly-quest-v1-leaderboard-service-list-leaderboards --description 'tokuly.quest.v1.LeaderboardService/ListLeaderboards (unary)'
    tokuly-rpc tokuly.quest.v1.LeaderboardService ListLeaderboards $argv
end
function tokuly-quest-v1-leaderboard-service-list-season-results --description 'tokuly.quest.v1.LeaderboardService/ListSeasonResults (unary)'
    tokuly-rpc tokuly.quest.v1.LeaderboardService ListSeasonResults $argv
end
function tokuly-quest-v1-mission-service-claim-mission --description 'tokuly.quest.v1.MissionService/ClaimMission (unary)'
    tokuly-rpc tokuly.quest.v1.MissionService ClaimMission $argv
end
function tokuly-quest-v1-mission-service-list-missions --description 'tokuly.quest.v1.MissionService/ListMissions (unary)'
    tokuly-rpc tokuly.quest.v1.MissionService ListMissions $argv
end
function tokuly-quest-v1-mission-service-reroll-mission --description 'tokuly.quest.v1.MissionService/RerollMission (unary)'
    tokuly-rpc tokuly.quest.v1.MissionService RerollMission $argv
end
function tokuly-quest-v1-quest-admin-service-award-badge --description 'tokuly.quest.v1.QuestAdminService/AwardBadge (unary)'
    tokuly-rpc tokuly.quest.v1.QuestAdminService AwardBadge $argv
end
function tokuly-quest-v1-quest-admin-service-list-badge-actions --description 'tokuly.quest.v1.QuestAdminService/ListBadgeActions (unary)'
    tokuly-rpc tokuly.quest.v1.QuestAdminService ListBadgeActions $argv
end
function tokuly-quest-v1-quest-admin-service-revoke-badge --description 'tokuly.quest.v1.QuestAdminService/RevokeBadge (unary)'
    tokuly-rpc tokuly.quest.v1.QuestAdminService RevokeBadge $argv
end
function tokuly-quest-v1-quest-service-get-preferences --description 'tokuly.quest.v1.QuestService/GetPreferences (unary)'
    tokuly-rpc tokuly.quest.v1.QuestService GetPreferences $argv
end
function tokuly-quest-v1-quest-service-get-profile --description 'tokuly.quest.v1.QuestService/GetProfile (unary)'
    tokuly-rpc tokuly.quest.v1.QuestService GetProfile $argv
end
function tokuly-quest-v1-quest-service-get-progress --description 'tokuly.quest.v1.QuestService/GetProgress (unary)'
    tokuly-rpc tokuly.quest.v1.QuestService GetProgress $argv
end
function tokuly-quest-v1-quest-service-list-earning-rules --description 'tokuly.quest.v1.QuestService/ListEarningRules (unary)'
    tokuly-rpc tokuly.quest.v1.QuestService ListEarningRules $argv
end
function tokuly-quest-v1-quest-service-list-xp-history --description 'tokuly.quest.v1.QuestService/ListXpHistory (unary)'
    tokuly-rpc tokuly.quest.v1.QuestService ListXpHistory $argv
end
function tokuly-quest-v1-quest-service-update-preferences --description 'tokuly.quest.v1.QuestService/UpdatePreferences (unary)'
    tokuly-rpc tokuly.quest.v1.QuestService UpdatePreferences $argv
end
function tokuly-quest-v1-streak-service-get-streak --description 'tokuly.quest.v1.StreakService/GetStreak (unary)'
    tokuly-rpc tokuly.quest.v1.StreakService GetStreak $argv
end
function tokuly-quest-v1-streak-service-list-streaks --description 'tokuly.quest.v1.StreakService/ListStreaks (unary)'
    tokuly-rpc tokuly.quest.v1.StreakService ListStreaks $argv
end
function tokuly-quest-v1-streak-service-restore-streak --description 'tokuly.quest.v1.StreakService/RestoreStreak (unary)'
    tokuly-rpc tokuly.quest.v1.StreakService RestoreStreak $argv
end
function tokuly-realtime-v1-realtime-service-get-endpoints --description 'tokuly.realtime.v1.RealtimeService/GetEndpoints (unary)'
    tokuly-rpc tokuly.realtime.v1.RealtimeService GetEndpoints $argv
end
function tokuly-school-v1-assignment-service-create-assignment --description 'tokuly.school.v1.AssignmentService/CreateAssignment (unary)'
    tokuly-rpc tokuly.school.v1.AssignmentService CreateAssignment $argv
end
function tokuly-school-v1-assignment-service-delete-assignment --description 'tokuly.school.v1.AssignmentService/DeleteAssignment (unary)'
    tokuly-rpc tokuly.school.v1.AssignmentService DeleteAssignment $argv
end
function tokuly-school-v1-assignment-service-list-assignments --description 'tokuly.school.v1.AssignmentService/ListAssignments (unary)'
    tokuly-rpc tokuly.school.v1.AssignmentService ListAssignments $argv
end
function tokuly-school-v1-assignment-service-update-assignment --description 'tokuly.school.v1.AssignmentService/UpdateAssignment (unary)'
    tokuly-rpc tokuly.school.v1.AssignmentService UpdateAssignment $argv
end
function tokuly-school-v1-exam-service-create-exam --description 'tokuly.school.v1.ExamService/CreateExam (unary)'
    tokuly-rpc tokuly.school.v1.ExamService CreateExam $argv
end
function tokuly-school-v1-exam-service-delete-exam --description 'tokuly.school.v1.ExamService/DeleteExam (unary)'
    tokuly-rpc tokuly.school.v1.ExamService DeleteExam $argv
end
function tokuly-school-v1-exam-service-delete-exam-subject --description 'tokuly.school.v1.ExamService/DeleteExamSubject (unary)'
    tokuly-rpc tokuly.school.v1.ExamService DeleteExamSubject $argv
end
function tokuly-school-v1-exam-service-get-exam --description 'tokuly.school.v1.ExamService/GetExam (unary)'
    tokuly-rpc tokuly.school.v1.ExamService GetExam $argv
end
function tokuly-school-v1-exam-service-list-exams --description 'tokuly.school.v1.ExamService/ListExams (unary)'
    tokuly-rpc tokuly.school.v1.ExamService ListExams $argv
end
function tokuly-school-v1-exam-service-put-exam-subject --description 'tokuly.school.v1.ExamService/PutExamSubject (unary)'
    tokuly-rpc tokuly.school.v1.ExamService PutExamSubject $argv
end
function tokuly-school-v1-exam-service-set-exam-result --description 'tokuly.school.v1.ExamService/SetExamResult (unary)'
    tokuly-rpc tokuly.school.v1.ExamService SetExamResult $argv
end
function tokuly-school-v1-exam-service-update-exam --description 'tokuly.school.v1.ExamService/UpdateExam (unary)'
    tokuly-rpc tokuly.school.v1.ExamService UpdateExam $argv
end
function tokuly-school-v1-school-service-get-school-settings --description 'tokuly.school.v1.SchoolService/GetSchoolSettings (unary)'
    tokuly-rpc tokuly.school.v1.SchoolService GetSchoolSettings $argv
end
function tokuly-school-v1-school-service-update-school-settings --description 'tokuly.school.v1.SchoolService/UpdateSchoolSettings (unary)'
    tokuly-rpc tokuly.school.v1.SchoolService UpdateSchoolSettings $argv
end
function tokuly-school-v1-study-room-service-close-study-room --description 'tokuly.school.v1.StudyRoomService/CloseStudyRoom (unary)'
    tokuly-rpc tokuly.school.v1.StudyRoomService CloseStudyRoom $argv
end
function tokuly-school-v1-study-room-service-control-study-room-timer --description 'tokuly.school.v1.StudyRoomService/ControlStudyRoomTimer (unary)'
    tokuly-rpc tokuly.school.v1.StudyRoomService ControlStudyRoomTimer $argv
end
function tokuly-school-v1-study-room-service-create-study-room --description 'tokuly.school.v1.StudyRoomService/CreateStudyRoom (unary)'
    tokuly-rpc tokuly.school.v1.StudyRoomService CreateStudyRoom $argv
end
function tokuly-school-v1-study-room-service-get-study-room --description 'tokuly.school.v1.StudyRoomService/GetStudyRoom (unary)'
    tokuly-rpc tokuly.school.v1.StudyRoomService GetStudyRoom $argv
end
function tokuly-school-v1-study-room-service-invite-to-study-room --description 'tokuly.school.v1.StudyRoomService/InviteToStudyRoom (unary)'
    tokuly-rpc tokuly.school.v1.StudyRoomService InviteToStudyRoom $argv
end
function tokuly-school-v1-study-room-service-join-study-room --description 'tokuly.school.v1.StudyRoomService/JoinStudyRoom (unary)'
    tokuly-rpc tokuly.school.v1.StudyRoomService JoinStudyRoom $argv
end
function tokuly-school-v1-study-room-service-leave-study-room --description 'tokuly.school.v1.StudyRoomService/LeaveStudyRoom (unary)'
    tokuly-rpc tokuly.school.v1.StudyRoomService LeaveStudyRoom $argv
end
function tokuly-school-v1-study-room-service-list-study-rooms --description 'tokuly.school.v1.StudyRoomService/ListStudyRooms (unary)'
    tokuly-rpc tokuly.school.v1.StudyRoomService ListStudyRooms $argv
end
function tokuly-school-v1-study-room-service-remove-study-room-member --description 'tokuly.school.v1.StudyRoomService/RemoveStudyRoomMember (unary)'
    tokuly-rpc tokuly.school.v1.StudyRoomService RemoveStudyRoomMember $argv
end
function tokuly-school-v1-study-room-service-send-study-room-reaction --description 'tokuly.school.v1.StudyRoomService/SendStudyRoomReaction (unary)'
    tokuly-rpc tokuly.school.v1.StudyRoomService SendStudyRoomReaction $argv
end
function tokuly-school-v1-study-room-service-set-study-room-subject --description 'tokuly.school.v1.StudyRoomService/SetStudyRoomSubject (unary)'
    tokuly-rpc tokuly.school.v1.StudyRoomService SetStudyRoomSubject $argv
end
function tokuly-school-v1-study-room-service-uninvite-from-study-room --description 'tokuly.school.v1.StudyRoomService/UninviteFromStudyRoom (unary)'
    tokuly-rpc tokuly.school.v1.StudyRoomService UninviteFromStudyRoom $argv
end
function tokuly-school-v1-study-room-service-update-study-room --description 'tokuly.school.v1.StudyRoomService/UpdateStudyRoom (unary)'
    tokuly-rpc tokuly.school.v1.StudyRoomService UpdateStudyRoom $argv
end
function tokuly-school-v1-study-service-cheer-study --description 'tokuly.school.v1.StudyService/CheerStudy (unary)'
    tokuly-rpc tokuly.school.v1.StudyService CheerStudy $argv
end
function tokuly-school-v1-study-service-delete-study-session --description 'tokuly.school.v1.StudyService/DeleteStudySession (unary)'
    tokuly-rpc tokuly.school.v1.StudyService DeleteStudySession $argv
end
function tokuly-school-v1-study-service-get-current-study-session --description 'tokuly.school.v1.StudyService/GetCurrentStudySession (unary)'
    tokuly-rpc tokuly.school.v1.StudyService GetCurrentStudySession $argv
end
function tokuly-school-v1-study-service-get-study-heatmap --description 'tokuly.school.v1.StudyService/GetStudyHeatmap (unary)'
    tokuly-rpc tokuly.school.v1.StudyService GetStudyHeatmap $argv
end
function tokuly-school-v1-study-service-get-study-progress --description 'tokuly.school.v1.StudyService/GetStudyProgress (unary)'
    tokuly-rpc tokuly.school.v1.StudyService GetStudyProgress $argv
end
function tokuly-school-v1-study-service-get-study-ranking --description 'tokuly.school.v1.StudyService/GetStudyRanking (unary)'
    tokuly-rpc tokuly.school.v1.StudyService GetStudyRanking $argv
end
function tokuly-school-v1-study-service-get-study-summary --description 'tokuly.school.v1.StudyService/GetStudySummary (unary)'
    tokuly-rpc tokuly.school.v1.StudyService GetStudySummary $argv
end
function tokuly-school-v1-study-service-heartbeat-study-session --description 'tokuly.school.v1.StudyService/HeartbeatStudySession (unary)'
    tokuly-rpc tokuly.school.v1.StudyService HeartbeatStudySession $argv
end
function tokuly-school-v1-study-service-list-study-cheers --description 'tokuly.school.v1.StudyService/ListStudyCheers (unary)'
    tokuly-rpc tokuly.school.v1.StudyService ListStudyCheers $argv
end
function tokuly-school-v1-study-service-list-study-sessions --description 'tokuly.school.v1.StudyService/ListStudySessions (unary)'
    tokuly-rpc tokuly.school.v1.StudyService ListStudySessions $argv
end
function tokuly-school-v1-study-service-list-studying-friends --description 'tokuly.school.v1.StudyService/ListStudyingFriends (unary)'
    tokuly-rpc tokuly.school.v1.StudyService ListStudyingFriends $argv
end
function tokuly-school-v1-study-service-log-study-session --description 'tokuly.school.v1.StudyService/LogStudySession (unary)'
    tokuly-rpc tokuly.school.v1.StudyService LogStudySession $argv
end
function tokuly-school-v1-study-service-pause-study-session --description 'tokuly.school.v1.StudyService/PauseStudySession (unary)'
    tokuly-rpc tokuly.school.v1.StudyService PauseStudySession $argv
end
function tokuly-school-v1-study-service-resume-study-session --description 'tokuly.school.v1.StudyService/ResumeStudySession (unary)'
    tokuly-rpc tokuly.school.v1.StudyService ResumeStudySession $argv
end
function tokuly-school-v1-study-service-skip-study-phase --description 'tokuly.school.v1.StudyService/SkipStudyPhase (unary)'
    tokuly-rpc tokuly.school.v1.StudyService SkipStudyPhase $argv
end
function tokuly-school-v1-study-service-start-study-session --description 'tokuly.school.v1.StudyService/StartStudySession (unary)'
    tokuly-rpc tokuly.school.v1.StudyService StartStudySession $argv
end
function tokuly-school-v1-study-service-stop-study-session --description 'tokuly.school.v1.StudyService/StopStudySession (unary)'
    tokuly-rpc tokuly.school.v1.StudyService StopStudySession $argv
end
function tokuly-school-v1-study-service-update-study-session --description 'tokuly.school.v1.StudyService/UpdateStudySession (unary)'
    tokuly-rpc tokuly.school.v1.StudyService UpdateStudySession $argv
end
function tokuly-school-v1-timetable-service-copy-friend-timetable --description 'tokuly.school.v1.TimetableService/CopyFriendTimetable (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService CopyFriendTimetable $argv
end
function tokuly-school-v1-timetable-service-create-day-override --description 'tokuly.school.v1.TimetableService/CreateDayOverride (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService CreateDayOverride $argv
end
function tokuly-school-v1-timetable-service-create-subject --description 'tokuly.school.v1.TimetableService/CreateSubject (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService CreateSubject $argv
end
function tokuly-school-v1-timetable-service-create-term --description 'tokuly.school.v1.TimetableService/CreateTerm (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService CreateTerm $argv
end
function tokuly-school-v1-timetable-service-create-timetable-change --description 'tokuly.school.v1.TimetableService/CreateTimetableChange (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService CreateTimetableChange $argv
end
function tokuly-school-v1-timetable-service-delete-day-override --description 'tokuly.school.v1.TimetableService/DeleteDayOverride (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService DeleteDayOverride $argv
end
function tokuly-school-v1-timetable-service-delete-subject --description 'tokuly.school.v1.TimetableService/DeleteSubject (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService DeleteSubject $argv
end
function tokuly-school-v1-timetable-service-delete-term --description 'tokuly.school.v1.TimetableService/DeleteTerm (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService DeleteTerm $argv
end
function tokuly-school-v1-timetable-service-delete-timetable-change --description 'tokuly.school.v1.TimetableService/DeleteTimetableChange (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService DeleteTimetableChange $argv
end
function tokuly-school-v1-timetable-service-delete-timetable-entries --description 'tokuly.school.v1.TimetableService/DeleteTimetableEntries (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService DeleteTimetableEntries $argv
end
function tokuly-school-v1-timetable-service-find-common-free-periods --description 'tokuly.school.v1.TimetableService/FindCommonFreePeriods (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService FindCommonFreePeriods $argv
end
function tokuly-school-v1-timetable-service-get-day --description 'tokuly.school.v1.TimetableService/GetDay (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService GetDay $argv
end
function tokuly-school-v1-timetable-service-get-friend-timetable --description 'tokuly.school.v1.TimetableService/GetFriendTimetable (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService GetFriendTimetable $argv
end
function tokuly-school-v1-timetable-service-get-now --description 'tokuly.school.v1.TimetableService/GetNow (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService GetNow $argv
end
function tokuly-school-v1-timetable-service-get-term --description 'tokuly.school.v1.TimetableService/GetTerm (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService GetTerm $argv
end
function tokuly-school-v1-timetable-service-list-days --description 'tokuly.school.v1.TimetableService/ListDays (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService ListDays $argv
end
function tokuly-school-v1-timetable-service-list-friend-timetables --description 'tokuly.school.v1.TimetableService/ListFriendTimetables (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService ListFriendTimetables $argv
end
function tokuly-school-v1-timetable-service-list-layout-presets --description 'tokuly.school.v1.TimetableService/ListLayoutPresets (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService ListLayoutPresets $argv
end
function tokuly-school-v1-timetable-service-list-subjects --description 'tokuly.school.v1.TimetableService/ListSubjects (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService ListSubjects $argv
end
function tokuly-school-v1-timetable-service-list-terms --description 'tokuly.school.v1.TimetableService/ListTerms (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService ListTerms $argv
end
function tokuly-school-v1-timetable-service-put-timetable-entries --description 'tokuly.school.v1.TimetableService/PutTimetableEntries (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService PutTimetableEntries $argv
end
function tokuly-school-v1-timetable-service-update-subject --description 'tokuly.school.v1.TimetableService/UpdateSubject (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService UpdateSubject $argv
end
function tokuly-school-v1-timetable-service-update-term --description 'tokuly.school.v1.TimetableService/UpdateTerm (unary)'
    tokuly-rpc tokuly.school.v1.TimetableService UpdateTerm $argv
end
function tokuly-search-v1-search-admin-service-add-blocked-term --description 'tokuly.search.v1.SearchAdminService/AddBlockedTerm (unary)'
    tokuly-rpc tokuly.search.v1.SearchAdminService AddBlockedTerm $argv
end
function tokuly-search-v1-search-admin-service-delete-document --description 'tokuly.search.v1.SearchAdminService/DeleteDocument (unary)'
    tokuly-rpc tokuly.search.v1.SearchAdminService DeleteDocument $argv
end
function tokuly-search-v1-search-admin-service-delete-synonym-group --description 'tokuly.search.v1.SearchAdminService/DeleteSynonymGroup (unary)'
    tokuly-rpc tokuly.search.v1.SearchAdminService DeleteSynonymGroup $argv
end
function tokuly-search-v1-search-admin-service-get-index-stats --description 'tokuly.search.v1.SearchAdminService/GetIndexStats (unary)'
    tokuly-rpc tokuly.search.v1.SearchAdminService GetIndexStats $argv
end
function tokuly-search-v1-search-admin-service-list-blocked-terms --description 'tokuly.search.v1.SearchAdminService/ListBlockedTerms (unary)'
    tokuly-rpc tokuly.search.v1.SearchAdminService ListBlockedTerms $argv
end
function tokuly-search-v1-search-admin-service-list-synonym-groups --description 'tokuly.search.v1.SearchAdminService/ListSynonymGroups (unary)'
    tokuly-rpc tokuly.search.v1.SearchAdminService ListSynonymGroups $argv
end
function tokuly-search-v1-search-admin-service-reindex --description 'tokuly.search.v1.SearchAdminService/Reindex (unary)'
    tokuly-rpc tokuly.search.v1.SearchAdminService Reindex $argv
end
function tokuly-search-v1-search-admin-service-remove-blocked-term --description 'tokuly.search.v1.SearchAdminService/RemoveBlockedTerm (unary)'
    tokuly-rpc tokuly.search.v1.SearchAdminService RemoveBlockedTerm $argv
end
function tokuly-search-v1-search-admin-service-save-synonym-group --description 'tokuly.search.v1.SearchAdminService/SaveSynonymGroup (unary)'
    tokuly-rpc tokuly.search.v1.SearchAdminService SaveSynonymGroup $argv
end
function tokuly-search-v1-search-service-clear-recent-searches --description 'tokuly.search.v1.SearchService/ClearRecentSearches (unary)'
    tokuly-rpc tokuly.search.v1.SearchService ClearRecentSearches $argv
end
function tokuly-search-v1-search-service-delete-recent-search --description 'tokuly.search.v1.SearchService/DeleteRecentSearch (unary)'
    tokuly-rpc tokuly.search.v1.SearchService DeleteRecentSearch $argv
end
function tokuly-search-v1-search-service-get-trending --description 'tokuly.search.v1.SearchService/GetTrending (unary)'
    tokuly-rpc tokuly.search.v1.SearchService GetTrending $argv
end
function tokuly-search-v1-search-service-list-recent-searches --description 'tokuly.search.v1.SearchService/ListRecentSearches (unary)'
    tokuly-rpc tokuly.search.v1.SearchService ListRecentSearches $argv
end
function tokuly-search-v1-search-service-search --description 'tokuly.search.v1.SearchService/Search (unary)'
    tokuly-rpc tokuly.search.v1.SearchService Search $argv
end
function tokuly-search-v1-search-service-set-history-paused --description 'tokuly.search.v1.SearchService/SetHistoryPaused (unary)'
    tokuly-rpc tokuly.search.v1.SearchService SetHistoryPaused $argv
end
function tokuly-search-v1-search-service-suggest --description 'tokuly.search.v1.SearchService/Suggest (unary)'
    tokuly-rpc tokuly.search.v1.SearchService Suggest $argv
end
function tokuly-shorts-v1-short-analytics-service-get-channel-shorts-analytics --description 'tokuly.shorts.v1.ShortAnalyticsService/GetChannelShortsAnalytics (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortAnalyticsService GetChannelShortsAnalytics $argv
end
function tokuly-shorts-v1-short-analytics-service-get-short-analytics --description 'tokuly.shorts.v1.ShortAnalyticsService/GetShortAnalytics (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortAnalyticsService GetShortAnalytics $argv
end
function tokuly-shorts-v1-short-discovery-service-get-hashtag --description 'tokuly.shorts.v1.ShortDiscoveryService/GetHashtag (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortDiscoveryService GetHashtag $argv
end
function tokuly-shorts-v1-short-discovery-service-get-sound --description 'tokuly.shorts.v1.ShortDiscoveryService/GetSound (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortDiscoveryService GetSound $argv
end
function tokuly-shorts-v1-short-discovery-service-list-channel-shorts --description 'tokuly.shorts.v1.ShortDiscoveryService/ListChannelShorts (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortDiscoveryService ListChannelShorts $argv
end
function tokuly-shorts-v1-short-discovery-service-list-hashtag-shorts --description 'tokuly.shorts.v1.ShortDiscoveryService/ListHashtagShorts (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortDiscoveryService ListHashtagShorts $argv
end
function tokuly-shorts-v1-short-discovery-service-list-sound-shorts --description 'tokuly.shorts.v1.ShortDiscoveryService/ListSoundShorts (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortDiscoveryService ListSoundShorts $argv
end
function tokuly-shorts-v1-short-discovery-service-list-trending-hashtags --description 'tokuly.shorts.v1.ShortDiscoveryService/ListTrendingHashtags (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortDiscoveryService ListTrendingHashtags $argv
end
function tokuly-shorts-v1-short-discovery-service-list-user-shorts --description 'tokuly.shorts.v1.ShortDiscoveryService/ListUserShorts (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortDiscoveryService ListUserShorts $argv
end
function tokuly-shorts-v1-short-discovery-service-suggest-hashtags --description 'tokuly.shorts.v1.ShortDiscoveryService/SuggestHashtags (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortDiscoveryService SuggestHashtags $argv
end
function tokuly-shorts-v1-short-discovery-service-suggest-sounds --description 'tokuly.shorts.v1.ShortDiscoveryService/SuggestSounds (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortDiscoveryService SuggestSounds $argv
end
function tokuly-shorts-v1-short-feed-service-get-following-feed --description 'tokuly.shorts.v1.ShortFeedService/GetFollowingFeed (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortFeedService GetFollowingFeed $argv
end
function tokuly-shorts-v1-short-feed-service-get-for-you-feed --description 'tokuly.shorts.v1.ShortFeedService/GetForYouFeed (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortFeedService GetForYouFeed $argv
end
function tokuly-shorts-v1-short-feed-service-get-friends-feed --description 'tokuly.shorts.v1.ShortFeedService/GetFriendsFeed (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortFeedService GetFriendsFeed $argv
end
function tokuly-shorts-v1-short-feed-service-mark-not-interested --description 'tokuly.shorts.v1.ShortFeedService/MarkNotInterested (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortFeedService MarkNotInterested $argv
end
function tokuly-shorts-v1-short-feed-service-report-playback --description 'tokuly.shorts.v1.ShortFeedService/ReportPlayback (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortFeedService ReportPlayback $argv
end
function tokuly-shorts-v1-short-feed-service-undo-not-interested --description 'tokuly.shorts.v1.ShortFeedService/UndoNotInterested (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortFeedService UndoNotInterested $argv
end
function tokuly-shorts-v1-short-service-batch-get-shorts --description 'tokuly.shorts.v1.ShortService/BatchGetShorts (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortService BatchGetShorts $argv
end
function tokuly-shorts-v1-short-service-create-short --description 'tokuly.shorts.v1.ShortService/CreateShort (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortService CreateShort $argv
end
function tokuly-shorts-v1-short-service-delete-short --description 'tokuly.shorts.v1.ShortService/DeleteShort (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortService DeleteShort $argv
end
function tokuly-shorts-v1-short-service-get-short --description 'tokuly.shorts.v1.ShortService/GetShort (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortService GetShort $argv
end
function tokuly-shorts-v1-short-service-list-liked-shorts --description 'tokuly.shorts.v1.ShortService/ListLikedShorts (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortService ListLikedShorts $argv
end
function tokuly-shorts-v1-short-service-list-my-shorts --description 'tokuly.shorts.v1.ShortService/ListMyShorts (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortService ListMyShorts $argv
end
function tokuly-shorts-v1-short-service-list-remixes --description 'tokuly.shorts.v1.ShortService/ListRemixes (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortService ListRemixes $argv
end
function tokuly-shorts-v1-short-service-list-saved-shorts --description 'tokuly.shorts.v1.ShortService/ListSavedShorts (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortService ListSavedShorts $argv
end
function tokuly-shorts-v1-short-service-pin-short --description 'tokuly.shorts.v1.ShortService/PinShort (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortService PinShort $argv
end
function tokuly-shorts-v1-short-service-save-short --description 'tokuly.shorts.v1.ShortService/SaveShort (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortService SaveShort $argv
end
function tokuly-shorts-v1-short-service-share-short --description 'tokuly.shorts.v1.ShortService/ShareShort (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortService ShareShort $argv
end
function tokuly-shorts-v1-short-service-unpin-short --description 'tokuly.shorts.v1.ShortService/UnpinShort (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortService UnpinShort $argv
end
function tokuly-shorts-v1-short-service-unsave-short --description 'tokuly.shorts.v1.ShortService/UnsaveShort (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortService UnsaveShort $argv
end
function tokuly-shorts-v1-short-service-update-short --description 'tokuly.shorts.v1.ShortService/UpdateShort (unary)'
    tokuly-rpc tokuly.shorts.v1.ShortService UpdateShort $argv
end
function tokuly-social-v1-circle-service-add-circle-members --description 'tokuly.social.v1.CircleService/AddCircleMembers (unary)'
    tokuly-rpc tokuly.social.v1.CircleService AddCircleMembers $argv
end
function tokuly-social-v1-circle-service-create-circle --description 'tokuly.social.v1.CircleService/CreateCircle (unary)'
    tokuly-rpc tokuly.social.v1.CircleService CreateCircle $argv
end
function tokuly-social-v1-circle-service-delete-circle --description 'tokuly.social.v1.CircleService/DeleteCircle (unary)'
    tokuly-rpc tokuly.social.v1.CircleService DeleteCircle $argv
end
function tokuly-social-v1-circle-service-get-circle --description 'tokuly.social.v1.CircleService/GetCircle (unary)'
    tokuly-rpc tokuly.social.v1.CircleService GetCircle $argv
end
function tokuly-social-v1-circle-service-list-circle-candidates --description 'tokuly.social.v1.CircleService/ListCircleCandidates (unary)'
    tokuly-rpc tokuly.social.v1.CircleService ListCircleCandidates $argv
end
function tokuly-social-v1-circle-service-list-circle-members --description 'tokuly.social.v1.CircleService/ListCircleMembers (unary)'
    tokuly-rpc tokuly.social.v1.CircleService ListCircleMembers $argv
end
function tokuly-social-v1-circle-service-list-circles --description 'tokuly.social.v1.CircleService/ListCircles (unary)'
    tokuly-rpc tokuly.social.v1.CircleService ListCircles $argv
end
function tokuly-social-v1-circle-service-remove-circle-members --description 'tokuly.social.v1.CircleService/RemoveCircleMembers (unary)'
    tokuly-rpc tokuly.social.v1.CircleService RemoveCircleMembers $argv
end
function tokuly-social-v1-circle-service-reorder-circles --description 'tokuly.social.v1.CircleService/ReorderCircles (unary)'
    tokuly-rpc tokuly.social.v1.CircleService ReorderCircles $argv
end
function tokuly-social-v1-circle-service-update-circle --description 'tokuly.social.v1.CircleService/UpdateCircle (unary)'
    tokuly-rpc tokuly.social.v1.CircleService UpdateCircle $argv
end
function tokuly-social-v1-follow-service-cancel-follow-request --description 'tokuly.social.v1.FollowService/CancelFollowRequest (unary)'
    tokuly-rpc tokuly.social.v1.FollowService CancelFollowRequest $argv
end
function tokuly-social-v1-follow-service-dismiss-follow-suggestion --description 'tokuly.social.v1.FollowService/DismissFollowSuggestion (unary)'
    tokuly-rpc tokuly.social.v1.FollowService DismissFollowSuggestion $argv
end
function tokuly-social-v1-follow-service-follow --description 'tokuly.social.v1.FollowService/Follow (unary)'
    tokuly-rpc tokuly.social.v1.FollowService Follow $argv
end
function tokuly-social-v1-follow-service-get-follow-settings --description 'tokuly.social.v1.FollowService/GetFollowSettings (unary)'
    tokuly-rpc tokuly.social.v1.FollowService GetFollowSettings $argv
end
function tokuly-social-v1-follow-service-get-follow-summary --description 'tokuly.social.v1.FollowService/GetFollowSummary (unary)'
    tokuly-rpc tokuly.social.v1.FollowService GetFollowSummary $argv
end
function tokuly-social-v1-follow-service-list-follow-requests --description 'tokuly.social.v1.FollowService/ListFollowRequests (unary)'
    tokuly-rpc tokuly.social.v1.FollowService ListFollowRequests $argv
end
function tokuly-social-v1-follow-service-list-follow-suggestions --description 'tokuly.social.v1.FollowService/ListFollowSuggestions (unary)'
    tokuly-rpc tokuly.social.v1.FollowService ListFollowSuggestions $argv
end
function tokuly-social-v1-follow-service-list-follows --description 'tokuly.social.v1.FollowService/ListFollows (unary)'
    tokuly-rpc tokuly.social.v1.FollowService ListFollows $argv
end
function tokuly-social-v1-follow-service-remove-follower --description 'tokuly.social.v1.FollowService/RemoveFollower (unary)'
    tokuly-rpc tokuly.social.v1.FollowService RemoveFollower $argv
end
function tokuly-social-v1-follow-service-respond-follow-request --description 'tokuly.social.v1.FollowService/RespondFollowRequest (unary)'
    tokuly-rpc tokuly.social.v1.FollowService RespondFollowRequest $argv
end
function tokuly-social-v1-follow-service-unfollow --description 'tokuly.social.v1.FollowService/Unfollow (unary)'
    tokuly-rpc tokuly.social.v1.FollowService Unfollow $argv
end
function tokuly-social-v1-follow-service-update-follow-prefs --description 'tokuly.social.v1.FollowService/UpdateFollowPrefs (unary)'
    tokuly-rpc tokuly.social.v1.FollowService UpdateFollowPrefs $argv
end
function tokuly-social-v1-follow-service-update-follow-settings --description 'tokuly.social.v1.FollowService/UpdateFollowSettings (unary)'
    tokuly-rpc tokuly.social.v1.FollowService UpdateFollowSettings $argv
end
function tokuly-social-v1-friend-service-block-user --description 'tokuly.social.v1.FriendService/BlockUser (unary)'
    tokuly-rpc tokuly.social.v1.FriendService BlockUser $argv
end
function tokuly-social-v1-friend-service-cancel-friend-request --description 'tokuly.social.v1.FriendService/CancelFriendRequest (unary)'
    tokuly-rpc tokuly.social.v1.FriendService CancelFriendRequest $argv
end
function tokuly-social-v1-friend-service-discover-nearby --description 'tokuly.social.v1.FriendService/DiscoverNearby (server_streaming)'
    tokuly-rpc-stream tokuly.social.v1.FriendService DiscoverNearby $argv
end
function tokuly-social-v1-friend-service-dismiss-suggestion --description 'tokuly.social.v1.FriendService/DismissSuggestion (unary)'
    tokuly-rpc tokuly.social.v1.FriendService DismissSuggestion $argv
end
function tokuly-social-v1-friend-service-get-friendship --description 'tokuly.social.v1.FriendService/GetFriendship (unary)'
    tokuly-rpc tokuly.social.v1.FriendService GetFriendship $argv
end
function tokuly-social-v1-friend-service-get-my-invite --description 'tokuly.social.v1.FriendService/GetMyInvite (unary)'
    tokuly-rpc tokuly.social.v1.FriendService GetMyInvite $argv
end
function tokuly-social-v1-friend-service-list-best-friends --description 'tokuly.social.v1.FriendService/ListBestFriends (unary)'
    tokuly-rpc tokuly.social.v1.FriendService ListBestFriends $argv
end
function tokuly-social-v1-friend-service-list-blocked-users --description 'tokuly.social.v1.FriendService/ListBlockedUsers (unary)'
    tokuly-rpc tokuly.social.v1.FriendService ListBlockedUsers $argv
end
function tokuly-social-v1-friend-service-list-friend-requests --description 'tokuly.social.v1.FriendService/ListFriendRequests (unary)'
    tokuly-rpc tokuly.social.v1.FriendService ListFriendRequests $argv
end
function tokuly-social-v1-friend-service-list-friends --description 'tokuly.social.v1.FriendService/ListFriends (unary)'
    tokuly-rpc tokuly.social.v1.FriendService ListFriends $argv
end
function tokuly-social-v1-friend-service-list-intros --description 'tokuly.social.v1.FriendService/ListIntros (unary)'
    tokuly-rpc tokuly.social.v1.FriendService ListIntros $argv
end
function tokuly-social-v1-friend-service-list-suggestions --description 'tokuly.social.v1.FriendService/ListSuggestions (unary)'
    tokuly-rpc tokuly.social.v1.FriendService ListSuggestions $argv
end
function tokuly-social-v1-friend-service-match-contacts --description 'tokuly.social.v1.FriendService/MatchContacts (unary)'
    tokuly-rpc tokuly.social.v1.FriendService MatchContacts $argv
end
function tokuly-social-v1-friend-service-remove-friend --description 'tokuly.social.v1.FriendService/RemoveFriend (unary)'
    tokuly-rpc tokuly.social.v1.FriendService RemoveFriend $argv
end
function tokuly-social-v1-friend-service-reset-my-invite --description 'tokuly.social.v1.FriendService/ResetMyInvite (unary)'
    tokuly-rpc tokuly.social.v1.FriendService ResetMyInvite $argv
end
function tokuly-social-v1-friend-service-resolve-invite --description 'tokuly.social.v1.FriendService/ResolveInvite (unary)'
    tokuly-rpc tokuly.social.v1.FriendService ResolveInvite $argv
end
function tokuly-social-v1-friend-service-respond-friend-request --description 'tokuly.social.v1.FriendService/RespondFriendRequest (unary)'
    tokuly-rpc tokuly.social.v1.FriendService RespondFriendRequest $argv
end
function tokuly-social-v1-friend-service-send-friend-request --description 'tokuly.social.v1.FriendService/SendFriendRequest (unary)'
    tokuly-rpc tokuly.social.v1.FriendService SendFriendRequest $argv
end
function tokuly-social-v1-friend-service-unblock-user --description 'tokuly.social.v1.FriendService/UnblockUser (unary)'
    tokuly-rpc tokuly.social.v1.FriendService UnblockUser $argv
end
function tokuly-social-v1-friend-service-update-friend-prefs --description 'tokuly.social.v1.FriendService/UpdateFriendPrefs (unary)'
    tokuly-rpc tokuly.social.v1.FriendService UpdateFriendPrefs $argv
end
function tokuly-social-v1-interaction-service-ack-map-reactions --description 'tokuly.social.v1.InteractionService/AckMapReactions (unary)'
    tokuly-rpc tokuly.social.v1.InteractionService AckMapReactions $argv
end
function tokuly-social-v1-interaction-service-bump --description 'tokuly.social.v1.InteractionService/Bump (unary)'
    tokuly-rpc tokuly.social.v1.InteractionService Bump $argv
end
function tokuly-social-v1-interaction-service-buzz --description 'tokuly.social.v1.InteractionService/Buzz (unary)'
    tokuly-rpc tokuly.social.v1.InteractionService Buzz $argv
end
function tokuly-social-v1-interaction-service-get-map-views --description 'tokuly.social.v1.InteractionService/GetMapViews (unary)'
    tokuly-rpc tokuly.social.v1.InteractionService GetMapViews $argv
end
function tokuly-social-v1-interaction-service-knock --description 'tokuly.social.v1.InteractionService/Knock (unary)'
    tokuly-rpc tokuly.social.v1.InteractionService Knock $argv
end
function tokuly-social-v1-interaction-service-list-bumps --description 'tokuly.social.v1.InteractionService/ListBumps (unary)'
    tokuly-rpc tokuly.social.v1.InteractionService ListBumps $argv
end
function tokuly-social-v1-interaction-service-list-pending-map-reactions --description 'tokuly.social.v1.InteractionService/ListPendingMapReactions (unary)'
    tokuly-rpc tokuly.social.v1.InteractionService ListPendingMapReactions $argv
end
function tokuly-social-v1-interaction-service-record-map-view --description 'tokuly.social.v1.InteractionService/RecordMapView (unary)'
    tokuly-rpc tokuly.social.v1.InteractionService RecordMapView $argv
end
function tokuly-social-v1-interaction-service-send-map-reaction --description 'tokuly.social.v1.InteractionService/SendMapReaction (unary)'
    tokuly-rpc tokuly.social.v1.InteractionService SendMapReaction $argv
end
function tokuly-spaces-v1-hangout-service-create-hangout --description 'tokuly.spaces.v1.HangoutService/CreateHangout (unary)'
    tokuly-rpc tokuly.spaces.v1.HangoutService CreateHangout $argv
end
function tokuly-spaces-v1-hangout-service-delete-hangout --description 'tokuly.spaces.v1.HangoutService/DeleteHangout (unary)'
    tokuly-rpc tokuly.spaces.v1.HangoutService DeleteHangout $argv
end
function tokuly-spaces-v1-hangout-service-get-hangout --description 'tokuly.spaces.v1.HangoutService/GetHangout (unary)'
    tokuly-rpc tokuly.spaces.v1.HangoutService GetHangout $argv
end
function tokuly-spaces-v1-hangout-service-invite-to-hangout --description 'tokuly.spaces.v1.HangoutService/InviteToHangout (unary)'
    tokuly-rpc tokuly.spaces.v1.HangoutService InviteToHangout $argv
end
function tokuly-spaces-v1-hangout-service-join-hangout --description 'tokuly.spaces.v1.HangoutService/JoinHangout (unary)'
    tokuly-rpc tokuly.spaces.v1.HangoutService JoinHangout $argv
end
function tokuly-spaces-v1-hangout-service-leave-hangout --description 'tokuly.spaces.v1.HangoutService/LeaveHangout (unary)'
    tokuly-rpc tokuly.spaces.v1.HangoutService LeaveHangout $argv
end
function tokuly-spaces-v1-hangout-service-list-hangouts --description 'tokuly.spaces.v1.HangoutService/ListHangouts (unary)'
    tokuly-rpc tokuly.spaces.v1.HangoutService ListHangouts $argv
end
function tokuly-spaces-v1-hangout-service-quit-hangout --description 'tokuly.spaces.v1.HangoutService/QuitHangout (unary)'
    tokuly-rpc tokuly.spaces.v1.HangoutService QuitHangout $argv
end
function tokuly-spaces-v1-hangout-service-remove-hangout-member --description 'tokuly.spaces.v1.HangoutService/RemoveHangoutMember (unary)'
    tokuly-rpc tokuly.spaces.v1.HangoutService RemoveHangoutMember $argv
end
function tokuly-spaces-v1-hangout-service-respond-to-hangout-invite --description 'tokuly.spaces.v1.HangoutService/RespondToHangoutInvite (unary)'
    tokuly-rpc tokuly.spaces.v1.HangoutService RespondToHangoutInvite $argv
end
function tokuly-spaces-v1-hangout-service-set-hangout-muted --description 'tokuly.spaces.v1.HangoutService/SetHangoutMuted (unary)'
    tokuly-rpc tokuly.spaces.v1.HangoutService SetHangoutMuted $argv
end
function tokuly-spaces-v1-hangout-service-transfer-hangout --description 'tokuly.spaces.v1.HangoutService/TransferHangout (unary)'
    tokuly-rpc tokuly.spaces.v1.HangoutService TransferHangout $argv
end
function tokuly-spaces-v1-hangout-service-update-hangout --description 'tokuly.spaces.v1.HangoutService/UpdateHangout (unary)'
    tokuly-rpc tokuly.spaces.v1.HangoutService UpdateHangout $argv
end
function tokuly-spaces-v1-space-service-cancel-space --description 'tokuly.spaces.v1.SpaceService/CancelSpace (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService CancelSpace $argv
end
function tokuly-spaces-v1-space-service-create-space --description 'tokuly.spaces.v1.SpaceService/CreateSpace (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService CreateSpace $argv
end
function tokuly-spaces-v1-space-service-delete-space --description 'tokuly.spaces.v1.SpaceService/DeleteSpace (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService DeleteSpace $argv
end
function tokuly-spaces-v1-space-service-end-space --description 'tokuly.spaces.v1.SpaceService/EndSpace (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService EndSpace $argv
end
function tokuly-spaces-v1-space-service-get-space --description 'tokuly.spaces.v1.SpaceService/GetSpace (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService GetSpace $argv
end
function tokuly-spaces-v1-space-service-get-spaces-config --description 'tokuly.spaces.v1.SpaceService/GetSpacesConfig (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService GetSpacesConfig $argv
end
function tokuly-spaces-v1-space-service-invite-to-space --description 'tokuly.spaces.v1.SpaceService/InviteToSpace (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService InviteToSpace $argv
end
function tokuly-spaces-v1-space-service-invite-to-stage --description 'tokuly.spaces.v1.SpaceService/InviteToStage (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService InviteToStage $argv
end
function tokuly-spaces-v1-space-service-join-space --description 'tokuly.spaces.v1.SpaceService/JoinSpace (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService JoinSpace $argv
end
function tokuly-spaces-v1-space-service-leave-space --description 'tokuly.spaces.v1.SpaceService/LeaveSpace (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService LeaveSpace $argv
end
function tokuly-spaces-v1-space-service-list-bans --description 'tokuly.spaces.v1.SpaceService/ListBans (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService ListBans $argv
end
function tokuly-spaces-v1-space-service-list-friends-in-rooms --description 'tokuly.spaces.v1.SpaceService/ListFriendsInRooms (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService ListFriendsInRooms $argv
end
function tokuly-spaces-v1-space-service-list-live-spaces --description 'tokuly.spaces.v1.SpaceService/ListLiveSpaces (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService ListLiveSpaces $argv
end
function tokuly-spaces-v1-space-service-list-my-spaces --description 'tokuly.spaces.v1.SpaceService/ListMySpaces (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService ListMySpaces $argv
end
function tokuly-spaces-v1-space-service-list-participants --description 'tokuly.spaces.v1.SpaceService/ListParticipants (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService ListParticipants $argv
end
function tokuly-spaces-v1-space-service-list-popular-tags --description 'tokuly.spaces.v1.SpaceService/ListPopularTags (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService ListPopularTags $argv
end
function tokuly-spaces-v1-space-service-list-space-invites --description 'tokuly.spaces.v1.SpaceService/ListSpaceInvites (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService ListSpaceInvites $argv
end
function tokuly-spaces-v1-space-service-list-upcoming-spaces --description 'tokuly.spaces.v1.SpaceService/ListUpcomingSpaces (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService ListUpcomingSpaces $argv
end
function tokuly-spaces-v1-space-service-move-to-audience --description 'tokuly.spaces.v1.SpaceService/MoveToAudience (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService MoveToAudience $argv
end
function tokuly-spaces-v1-space-service-mute-speaker --description 'tokuly.spaces.v1.SpaceService/MuteSpeaker (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService MuteSpeaker $argv
end
function tokuly-spaces-v1-space-service-remove-participant --description 'tokuly.spaces.v1.SpaceService/RemoveParticipant (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService RemoveParticipant $argv
end
function tokuly-spaces-v1-space-service-respond-to-stage-invite --description 'tokuly.spaces.v1.SpaceService/RespondToStageInvite (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService RespondToStageInvite $argv
end
function tokuly-spaces-v1-space-service-revoke-space-invite --description 'tokuly.spaces.v1.SpaceService/RevokeSpaceInvite (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService RevokeSpaceInvite $argv
end
function tokuly-spaces-v1-space-service-send-reaction --description 'tokuly.spaces.v1.SpaceService/SendReaction (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService SendReaction $argv
end
function tokuly-spaces-v1-space-service-set-cohost --description 'tokuly.spaces.v1.SpaceService/SetCohost (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService SetCohost $argv
end
function tokuly-spaces-v1-space-service-set-hand-raised --description 'tokuly.spaces.v1.SpaceService/SetHandRaised (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService SetHandRaised $argv
end
function tokuly-spaces-v1-space-service-set-pin --description 'tokuly.spaces.v1.SpaceService/SetPin (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService SetPin $argv
end
function tokuly-spaces-v1-space-service-set-reminder --description 'tokuly.spaces.v1.SpaceService/SetReminder (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService SetReminder $argv
end
function tokuly-spaces-v1-space-service-start-space --description 'tokuly.spaces.v1.SpaceService/StartSpace (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService StartSpace $argv
end
function tokuly-spaces-v1-space-service-transfer-host --description 'tokuly.spaces.v1.SpaceService/TransferHost (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService TransferHost $argv
end
function tokuly-spaces-v1-space-service-unban-user --description 'tokuly.spaces.v1.SpaceService/UnbanUser (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService UnbanUser $argv
end
function tokuly-spaces-v1-space-service-update-space --description 'tokuly.spaces.v1.SpaceService/UpdateSpace (unary)'
    tokuly-rpc tokuly.spaces.v1.SpaceService UpdateSpace $argv
end
function tokuly-stamp-v1-stamp-library-service-clear-recent-stamps --description 'tokuly.stamp.v1.StampLibraryService/ClearRecentStamps (unary)'
    tokuly-rpc tokuly.stamp.v1.StampLibraryService ClearRecentStamps $argv
end
function tokuly-stamp-v1-stamp-library-service-create-personal-stamp --description 'tokuly.stamp.v1.StampLibraryService/CreatePersonalStamp (unary)'
    tokuly-rpc tokuly.stamp.v1.StampLibraryService CreatePersonalStamp $argv
end
function tokuly-stamp-v1-stamp-library-service-cut-out-subject --description 'tokuly.stamp.v1.StampLibraryService/CutOutSubject (unary)'
    tokuly-rpc tokuly.stamp.v1.StampLibraryService CutOutSubject $argv
end
function tokuly-stamp-v1-stamp-library-service-delete-personal-stamp --description 'tokuly.stamp.v1.StampLibraryService/DeletePersonalStamp (unary)'
    tokuly-rpc tokuly.stamp.v1.StampLibraryService DeletePersonalStamp $argv
end
function tokuly-stamp-v1-stamp-library-service-favorite-stamp --description 'tokuly.stamp.v1.StampLibraryService/FavoriteStamp (unary)'
    tokuly-rpc tokuly.stamp.v1.StampLibraryService FavoriteStamp $argv
end
function tokuly-stamp-v1-stamp-library-service-get-library --description 'tokuly.stamp.v1.StampLibraryService/GetLibrary (unary)'
    tokuly-rpc tokuly.stamp.v1.StampLibraryService GetLibrary $argv
end
function tokuly-stamp-v1-stamp-library-service-install-pack --description 'tokuly.stamp.v1.StampLibraryService/InstallPack (unary)'
    tokuly-rpc tokuly.stamp.v1.StampLibraryService InstallPack $argv
end
function tokuly-stamp-v1-stamp-library-service-list-favorite-stamps --description 'tokuly.stamp.v1.StampLibraryService/ListFavoriteStamps (unary)'
    tokuly-rpc tokuly.stamp.v1.StampLibraryService ListFavoriteStamps $argv
end
function tokuly-stamp-v1-stamp-library-service-list-installed-packs --description 'tokuly.stamp.v1.StampLibraryService/ListInstalledPacks (unary)'
    tokuly-rpc tokuly.stamp.v1.StampLibraryService ListInstalledPacks $argv
end
function tokuly-stamp-v1-stamp-library-service-list-personal-stamps --description 'tokuly.stamp.v1.StampLibraryService/ListPersonalStamps (unary)'
    tokuly-rpc tokuly.stamp.v1.StampLibraryService ListPersonalStamps $argv
end
function tokuly-stamp-v1-stamp-library-service-list-purchased-packs --description 'tokuly.stamp.v1.StampLibraryService/ListPurchasedPacks (unary)'
    tokuly-rpc tokuly.stamp.v1.StampLibraryService ListPurchasedPacks $argv
end
function tokuly-stamp-v1-stamp-library-service-list-recent-stamps --description 'tokuly.stamp.v1.StampLibraryService/ListRecentStamps (unary)'
    tokuly-rpc tokuly.stamp.v1.StampLibraryService ListRecentStamps $argv
end
function tokuly-stamp-v1-stamp-library-service-list-usage-log --description 'tokuly.stamp.v1.StampLibraryService/ListUsageLog (unary)'
    tokuly-rpc tokuly.stamp.v1.StampLibraryService ListUsageLog $argv
end
function tokuly-stamp-v1-stamp-library-service-purchase-pack --description 'tokuly.stamp.v1.StampLibraryService/PurchasePack (unary)'
    tokuly-rpc tokuly.stamp.v1.StampLibraryService PurchasePack $argv
end
function tokuly-stamp-v1-stamp-library-service-reorder-installed-packs --description 'tokuly.stamp.v1.StampLibraryService/ReorderInstalledPacks (unary)'
    tokuly-rpc tokuly.stamp.v1.StampLibraryService ReorderInstalledPacks $argv
end
function tokuly-stamp-v1-stamp-library-service-reorder-personal-stamps --description 'tokuly.stamp.v1.StampLibraryService/ReorderPersonalStamps (unary)'
    tokuly-rpc tokuly.stamp.v1.StampLibraryService ReorderPersonalStamps $argv
end
function tokuly-stamp-v1-stamp-library-service-save-stamp --description 'tokuly.stamp.v1.StampLibraryService/SaveStamp (unary)'
    tokuly-rpc tokuly.stamp.v1.StampLibraryService SaveStamp $argv
end
function tokuly-stamp-v1-stamp-library-service-search-library-stamps --description 'tokuly.stamp.v1.StampLibraryService/SearchLibraryStamps (unary)'
    tokuly-rpc tokuly.stamp.v1.StampLibraryService SearchLibraryStamps $argv
end
function tokuly-stamp-v1-stamp-library-service-unfavorite-stamp --description 'tokuly.stamp.v1.StampLibraryService/UnfavoriteStamp (unary)'
    tokuly-rpc tokuly.stamp.v1.StampLibraryService UnfavoriteStamp $argv
end
function tokuly-stamp-v1-stamp-library-service-uninstall-pack --description 'tokuly.stamp.v1.StampLibraryService/UninstallPack (unary)'
    tokuly-rpc tokuly.stamp.v1.StampLibraryService UninstallPack $argv
end
function tokuly-stamp-v1-stamp-library-service-update-personal-stamp --description 'tokuly.stamp.v1.StampLibraryService/UpdatePersonalStamp (unary)'
    tokuly-rpc tokuly.stamp.v1.StampLibraryService UpdatePersonalStamp $argv
end
function tokuly-stamp-v1-stamp-review-service-approve-pack --description 'tokuly.stamp.v1.StampReviewService/ApprovePack (unary)'
    tokuly-rpc tokuly.stamp.v1.StampReviewService ApprovePack $argv
end
function tokuly-stamp-v1-stamp-review-service-get-creator-trusted --description 'tokuly.stamp.v1.StampReviewService/GetCreatorTrusted (unary)'
    tokuly-rpc tokuly.stamp.v1.StampReviewService GetCreatorTrusted $argv
end
function tokuly-stamp-v1-stamp-review-service-list-review-queue --description 'tokuly.stamp.v1.StampReviewService/ListReviewQueue (unary)'
    tokuly-rpc tokuly.stamp.v1.StampReviewService ListReviewQueue $argv
end
function tokuly-stamp-v1-stamp-review-service-reject-pack --description 'tokuly.stamp.v1.StampReviewService/RejectPack (unary)'
    tokuly-rpc tokuly.stamp.v1.StampReviewService RejectPack $argv
end
function tokuly-stamp-v1-stamp-review-service-set-creator-trusted --description 'tokuly.stamp.v1.StampReviewService/SetCreatorTrusted (unary)'
    tokuly-rpc tokuly.stamp.v1.StampReviewService SetCreatorTrusted $argv
end
function tokuly-stamp-v1-stamp-review-service-set-pack-featured --description 'tokuly.stamp.v1.StampReviewService/SetPackFeatured (unary)'
    tokuly-rpc tokuly.stamp.v1.StampReviewService SetPackFeatured $argv
end
function tokuly-stamp-v1-stamp-store-service-get-pack --description 'tokuly.stamp.v1.StampStoreService/GetPack (unary)'
    tokuly-rpc tokuly.stamp.v1.StampStoreService GetPack $argv
end
function tokuly-stamp-v1-stamp-store-service-get-stamp --description 'tokuly.stamp.v1.StampStoreService/GetStamp (unary)'
    tokuly-rpc tokuly.stamp.v1.StampStoreService GetStamp $argv
end
function tokuly-stamp-v1-stamp-store-service-get-store-home --description 'tokuly.stamp.v1.StampStoreService/GetStoreHome (unary)'
    tokuly-rpc tokuly.stamp.v1.StampStoreService GetStoreHome $argv
end
function tokuly-stamp-v1-stamp-store-service-list-creator-packs --description 'tokuly.stamp.v1.StampStoreService/ListCreatorPacks (unary)'
    tokuly-rpc tokuly.stamp.v1.StampStoreService ListCreatorPacks $argv
end
function tokuly-stamp-v1-stamp-store-service-list-popular-tags --description 'tokuly.stamp.v1.StampStoreService/ListPopularTags (unary)'
    tokuly-rpc tokuly.stamp.v1.StampStoreService ListPopularTags $argv
end
function tokuly-stamp-v1-stamp-store-service-list-store-packs --description 'tokuly.stamp.v1.StampStoreService/ListStorePacks (unary)'
    tokuly-rpc tokuly.stamp.v1.StampStoreService ListStorePacks $argv
end
function tokuly-stamp-v1-stamp-store-service-search-packs --description 'tokuly.stamp.v1.StampStoreService/SearchPacks (unary)'
    tokuly-rpc tokuly.stamp.v1.StampStoreService SearchPacks $argv
end
function tokuly-stamp-v1-stamp-studio-service-add-stamps --description 'tokuly.stamp.v1.StampStudioService/AddStamps (unary)'
    tokuly-rpc tokuly.stamp.v1.StampStudioService AddStamps $argv
end
function tokuly-stamp-v1-stamp-studio-service-create-pack --description 'tokuly.stamp.v1.StampStudioService/CreatePack (unary)'
    tokuly-rpc tokuly.stamp.v1.StampStudioService CreatePack $argv
end
function tokuly-stamp-v1-stamp-studio-service-delete-pack --description 'tokuly.stamp.v1.StampStudioService/DeletePack (unary)'
    tokuly-rpc tokuly.stamp.v1.StampStudioService DeletePack $argv
end
function tokuly-stamp-v1-stamp-studio-service-get-creator-profile --description 'tokuly.stamp.v1.StampStudioService/GetCreatorProfile (unary)'
    tokuly-rpc tokuly.stamp.v1.StampStudioService GetCreatorProfile $argv
end
function tokuly-stamp-v1-stamp-studio-service-get-pack-stats --description 'tokuly.stamp.v1.StampStudioService/GetPackStats (unary)'
    tokuly-rpc tokuly.stamp.v1.StampStudioService GetPackStats $argv
end
function tokuly-stamp-v1-stamp-studio-service-list-my-packs --description 'tokuly.stamp.v1.StampStudioService/ListMyPacks (unary)'
    tokuly-rpc tokuly.stamp.v1.StampStudioService ListMyPacks $argv
end
function tokuly-stamp-v1-stamp-studio-service-remove-stamp --description 'tokuly.stamp.v1.StampStudioService/RemoveStamp (unary)'
    tokuly-rpc tokuly.stamp.v1.StampStudioService RemoveStamp $argv
end
function tokuly-stamp-v1-stamp-studio-service-reorder-stamps --description 'tokuly.stamp.v1.StampStudioService/ReorderStamps (unary)'
    tokuly-rpc tokuly.stamp.v1.StampStudioService ReorderStamps $argv
end
function tokuly-stamp-v1-stamp-studio-service-submit-pack --description 'tokuly.stamp.v1.StampStudioService/SubmitPack (unary)'
    tokuly-rpc tokuly.stamp.v1.StampStudioService SubmitPack $argv
end
function tokuly-stamp-v1-stamp-studio-service-unpublish-pack --description 'tokuly.stamp.v1.StampStudioService/UnpublishPack (unary)'
    tokuly-rpc tokuly.stamp.v1.StampStudioService UnpublishPack $argv
end
function tokuly-stamp-v1-stamp-studio-service-update-pack --description 'tokuly.stamp.v1.StampStudioService/UpdatePack (unary)'
    tokuly-rpc tokuly.stamp.v1.StampStudioService UpdatePack $argv
end
function tokuly-stamp-v1-stamp-studio-service-update-stamp --description 'tokuly.stamp.v1.StampStudioService/UpdateStamp (unary)'
    tokuly-rpc tokuly.stamp.v1.StampStudioService UpdateStamp $argv
end
function tokuly-video-v1-channel-service-check-channel-handle --description 'tokuly.video.v1.ChannelService/CheckChannelHandle (unary)'
    tokuly-rpc tokuly.video.v1.ChannelService CheckChannelHandle $argv
end
function tokuly-video-v1-channel-service-create-channel --description 'tokuly.video.v1.ChannelService/CreateChannel (unary)'
    tokuly-rpc tokuly.video.v1.ChannelService CreateChannel $argv
end
function tokuly-video-v1-channel-service-delete-channel --description 'tokuly.video.v1.ChannelService/DeleteChannel (unary)'
    tokuly-rpc tokuly.video.v1.ChannelService DeleteChannel $argv
end
function tokuly-video-v1-channel-service-get-channel --description 'tokuly.video.v1.ChannelService/GetChannel (unary)'
    tokuly-rpc tokuly.video.v1.ChannelService GetChannel $argv
end
function tokuly-video-v1-channel-service-get-channel-page --description 'tokuly.video.v1.ChannelService/GetChannelPage (unary)'
    tokuly-rpc tokuly.video.v1.ChannelService GetChannelPage $argv
end
function tokuly-video-v1-channel-service-list-channel-videos --description 'tokuly.video.v1.ChannelService/ListChannelVideos (unary)'
    tokuly-rpc tokuly.video.v1.ChannelService ListChannelVideos $argv
end
function tokuly-video-v1-channel-service-list-my-channels --description 'tokuly.video.v1.ChannelService/ListMyChannels (unary)'
    tokuly-rpc tokuly.video.v1.ChannelService ListMyChannels $argv
end
function tokuly-video-v1-channel-service-list-recommended-channels --description 'tokuly.video.v1.ChannelService/ListRecommendedChannels (unary)'
    tokuly-rpc tokuly.video.v1.ChannelService ListRecommendedChannels $argv
end
function tokuly-video-v1-channel-service-list-subscribers --description 'tokuly.video.v1.ChannelService/ListSubscribers (unary)'
    tokuly-rpc tokuly.video.v1.ChannelService ListSubscribers $argv
end
function tokuly-video-v1-channel-service-list-subscriptions --description 'tokuly.video.v1.ChannelService/ListSubscriptions (unary)'
    tokuly-rpc tokuly.video.v1.ChannelService ListSubscriptions $argv
end
function tokuly-video-v1-channel-service-set-default-channel --description 'tokuly.video.v1.ChannelService/SetDefaultChannel (unary)'
    tokuly-rpc tokuly.video.v1.ChannelService SetDefaultChannel $argv
end
function tokuly-video-v1-channel-service-subscribe --description 'tokuly.video.v1.ChannelService/Subscribe (unary)'
    tokuly-rpc tokuly.video.v1.ChannelService Subscribe $argv
end
function tokuly-video-v1-channel-service-unsubscribe --description 'tokuly.video.v1.ChannelService/Unsubscribe (unary)'
    tokuly-rpc tokuly.video.v1.ChannelService Unsubscribe $argv
end
function tokuly-video-v1-channel-service-update-channel --description 'tokuly.video.v1.ChannelService/UpdateChannel (unary)'
    tokuly-rpc tokuly.video.v1.ChannelService UpdateChannel $argv
end
function tokuly-video-v1-playback-service-clear-watch-history --description 'tokuly.video.v1.PlaybackService/ClearWatchHistory (unary)'
    tokuly-rpc tokuly.video.v1.PlaybackService ClearWatchHistory $argv
end
function tokuly-video-v1-playback-service-get-watch-history-settings --description 'tokuly.video.v1.PlaybackService/GetWatchHistorySettings (unary)'
    tokuly-rpc tokuly.video.v1.PlaybackService GetWatchHistorySettings $argv
end
function tokuly-video-v1-playback-service-list-watch-history --description 'tokuly.video.v1.PlaybackService/ListWatchHistory (unary)'
    tokuly-rpc tokuly.video.v1.PlaybackService ListWatchHistory $argv
end
function tokuly-video-v1-playback-service-remove-watch-history-item --description 'tokuly.video.v1.PlaybackService/RemoveWatchHistoryItem (unary)'
    tokuly-rpc tokuly.video.v1.PlaybackService RemoveWatchHistoryItem $argv
end
function tokuly-video-v1-playback-service-report-playback --description 'tokuly.video.v1.PlaybackService/ReportPlayback (unary)'
    tokuly-rpc tokuly.video.v1.PlaybackService ReportPlayback $argv
end
function tokuly-video-v1-playback-service-set-watch-history-paused --description 'tokuly.video.v1.PlaybackService/SetWatchHistoryPaused (unary)'
    tokuly-rpc tokuly.video.v1.PlaybackService SetWatchHistoryPaused $argv
end
function tokuly-video-v1-playback-service-start-playback --description 'tokuly.video.v1.PlaybackService/StartPlayback (unary)'
    tokuly-rpc tokuly.video.v1.PlaybackService StartPlayback $argv
end
function tokuly-video-v1-playlist-service-add-playlist-item --description 'tokuly.video.v1.PlaylistService/AddPlaylistItem (unary)'
    tokuly-rpc tokuly.video.v1.PlaylistService AddPlaylistItem $argv
end
function tokuly-video-v1-playlist-service-create-playlist --description 'tokuly.video.v1.PlaylistService/CreatePlaylist (unary)'
    tokuly-rpc tokuly.video.v1.PlaylistService CreatePlaylist $argv
end
function tokuly-video-v1-playlist-service-delete-playlist --description 'tokuly.video.v1.PlaylistService/DeletePlaylist (unary)'
    tokuly-rpc tokuly.video.v1.PlaylistService DeletePlaylist $argv
end
function tokuly-video-v1-playlist-service-get-playlist --description 'tokuly.video.v1.PlaylistService/GetPlaylist (unary)'
    tokuly-rpc tokuly.video.v1.PlaylistService GetPlaylist $argv
end
function tokuly-video-v1-playlist-service-list-channel-playlists --description 'tokuly.video.v1.PlaylistService/ListChannelPlaylists (unary)'
    tokuly-rpc tokuly.video.v1.PlaylistService ListChannelPlaylists $argv
end
function tokuly-video-v1-playlist-service-list-my-playlists --description 'tokuly.video.v1.PlaylistService/ListMyPlaylists (unary)'
    tokuly-rpc tokuly.video.v1.PlaylistService ListMyPlaylists $argv
end
function tokuly-video-v1-playlist-service-list-playlist-items --description 'tokuly.video.v1.PlaylistService/ListPlaylistItems (unary)'
    tokuly-rpc tokuly.video.v1.PlaylistService ListPlaylistItems $argv
end
function tokuly-video-v1-playlist-service-move-playlist-item --description 'tokuly.video.v1.PlaylistService/MovePlaylistItem (unary)'
    tokuly-rpc tokuly.video.v1.PlaylistService MovePlaylistItem $argv
end
function tokuly-video-v1-playlist-service-remove-playlist-item --description 'tokuly.video.v1.PlaylistService/RemovePlaylistItem (unary)'
    tokuly-rpc tokuly.video.v1.PlaylistService RemovePlaylistItem $argv
end
function tokuly-video-v1-playlist-service-update-playlist --description 'tokuly.video.v1.PlaylistService/UpdatePlaylist (unary)'
    tokuly-rpc tokuly.video.v1.PlaylistService UpdatePlaylist $argv
end
function tokuly-video-v1-studio-analytics-service-get-channel-analytics --description 'tokuly.video.v1.StudioAnalyticsService/GetChannelAnalytics (unary)'
    tokuly-rpc tokuly.video.v1.StudioAnalyticsService GetChannelAnalytics $argv
end
function tokuly-video-v1-studio-analytics-service-get-realtime-analytics --description 'tokuly.video.v1.StudioAnalyticsService/GetRealtimeAnalytics (unary)'
    tokuly-rpc tokuly.video.v1.StudioAnalyticsService GetRealtimeAnalytics $argv
end
function tokuly-video-v1-studio-analytics-service-get-video-analytics --description 'tokuly.video.v1.StudioAnalyticsService/GetVideoAnalytics (unary)'
    tokuly-rpc tokuly.video.v1.StudioAnalyticsService GetVideoAnalytics $argv
end
function tokuly-video-v1-video-feed-service-get-home-feed --description 'tokuly.video.v1.VideoFeedService/GetHomeFeed (unary)'
    tokuly-rpc tokuly.video.v1.VideoFeedService GetHomeFeed $argv
end
function tokuly-video-v1-video-feed-service-get-subscriptions-feed --description 'tokuly.video.v1.VideoFeedService/GetSubscriptionsFeed (unary)'
    tokuly-rpc tokuly.video.v1.VideoFeedService GetSubscriptionsFeed $argv
end
function tokuly-video-v1-video-feed-service-list-related-videos --description 'tokuly.video.v1.VideoFeedService/ListRelatedVideos (unary)'
    tokuly-rpc tokuly.video.v1.VideoFeedService ListRelatedVideos $argv
end
function tokuly-video-v1-video-feed-service-list-trending --description 'tokuly.video.v1.VideoFeedService/ListTrending (unary)'
    tokuly-rpc tokuly.video.v1.VideoFeedService ListTrending $argv
end
function tokuly-video-v1-video-feed-service-mark-not-interested --description 'tokuly.video.v1.VideoFeedService/MarkNotInterested (unary)'
    tokuly-rpc tokuly.video.v1.VideoFeedService MarkNotInterested $argv
end
function tokuly-video-v1-video-feed-service-undo-not-interested --description 'tokuly.video.v1.VideoFeedService/UndoNotInterested (unary)'
    tokuly-rpc tokuly.video.v1.VideoFeedService UndoNotInterested $argv
end
function tokuly-video-v1-video-service-add-subtitle --description 'tokuly.video.v1.VideoService/AddSubtitle (unary)'
    tokuly-rpc tokuly.video.v1.VideoService AddSubtitle $argv
end
function tokuly-video-v1-video-service-batch-get-videos --description 'tokuly.video.v1.VideoService/BatchGetVideos (unary)'
    tokuly-rpc tokuly.video.v1.VideoService BatchGetVideos $argv
end
function tokuly-video-v1-video-service-create-video --description 'tokuly.video.v1.VideoService/CreateVideo (unary)'
    tokuly-rpc tokuly.video.v1.VideoService CreateVideo $argv
end
function tokuly-video-v1-video-service-delete-subtitle --description 'tokuly.video.v1.VideoService/DeleteSubtitle (unary)'
    tokuly-rpc tokuly.video.v1.VideoService DeleteSubtitle $argv
end
function tokuly-video-v1-video-service-delete-video --description 'tokuly.video.v1.VideoService/DeleteVideo (unary)'
    tokuly-rpc tokuly.video.v1.VideoService DeleteVideo $argv
end
function tokuly-video-v1-video-service-get-video --description 'tokuly.video.v1.VideoService/GetVideo (unary)'
    tokuly-rpc tokuly.video.v1.VideoService GetVideo $argv
end
function tokuly-video-v1-video-service-list-studio-videos --description 'tokuly.video.v1.VideoService/ListStudioVideos (unary)'
    tokuly-rpc tokuly.video.v1.VideoService ListStudioVideos $argv
end
function tokuly-video-v1-video-service-list-subtitles --description 'tokuly.video.v1.VideoService/ListSubtitles (unary)'
    tokuly-rpc tokuly.video.v1.VideoService ListSubtitles $argv
end
function tokuly-video-v1-video-service-publish-video --description 'tokuly.video.v1.VideoService/PublishVideo (unary)'
    tokuly-rpc tokuly.video.v1.VideoService PublishVideo $argv
end
function tokuly-video-v1-video-service-rate-video --description 'tokuly.video.v1.VideoService/RateVideo (unary)'
    tokuly-rpc tokuly.video.v1.VideoService RateVideo $argv
end
function tokuly-video-v1-video-service-suggest-games --description 'tokuly.video.v1.VideoService/SuggestGames (unary)'
    tokuly-rpc tokuly.video.v1.VideoService SuggestGames $argv
end
function tokuly-video-v1-video-service-unpublish-video --description 'tokuly.video.v1.VideoService/UnpublishVideo (unary)'
    tokuly-rpc tokuly.video.v1.VideoService UnpublishVideo $argv
end
function tokuly-video-v1-video-service-update-subtitle --description 'tokuly.video.v1.VideoService/UpdateSubtitle (unary)'
    tokuly-rpc tokuly.video.v1.VideoService UpdateSubtitle $argv
end
function tokuly-video-v1-video-service-update-video --description 'tokuly.video.v1.VideoService/UpdateVideo (unary)'
    tokuly-rpc tokuly.video.v1.VideoService UpdateVideo $argv
end
function tokuly-video-v1-watch-party-service-create-party --description 'tokuly.video.v1.WatchPartyService/CreateParty (unary)'
    tokuly-rpc tokuly.video.v1.WatchPartyService CreateParty $argv
end
function tokuly-video-v1-watch-party-service-end-party --description 'tokuly.video.v1.WatchPartyService/EndParty (unary)'
    tokuly-rpc tokuly.video.v1.WatchPartyService EndParty $argv
end
function tokuly-video-v1-watch-party-service-get-party --description 'tokuly.video.v1.WatchPartyService/GetParty (unary)'
    tokuly-rpc tokuly.video.v1.WatchPartyService GetParty $argv
end
function tokuly-video-v1-watch-party-service-heartbeat-party --description 'tokuly.video.v1.WatchPartyService/HeartbeatParty (unary)'
    tokuly-rpc tokuly.video.v1.WatchPartyService HeartbeatParty $argv
end
function tokuly-video-v1-watch-party-service-invite-to-party --description 'tokuly.video.v1.WatchPartyService/InviteToParty (unary)'
    tokuly-rpc tokuly.video.v1.WatchPartyService InviteToParty $argv
end
function tokuly-video-v1-watch-party-service-join-party --description 'tokuly.video.v1.WatchPartyService/JoinParty (unary)'
    tokuly-rpc tokuly.video.v1.WatchPartyService JoinParty $argv
end
function tokuly-video-v1-watch-party-service-leave-party --description 'tokuly.video.v1.WatchPartyService/LeaveParty (unary)'
    tokuly-rpc tokuly.video.v1.WatchPartyService LeaveParty $argv
end
function tokuly-video-v1-watch-party-service-preview-party --description 'tokuly.video.v1.WatchPartyService/PreviewParty (unary)'
    tokuly-rpc tokuly.video.v1.WatchPartyService PreviewParty $argv
end
function tokuly-video-v1-watch-party-service-remove-party-member --description 'tokuly.video.v1.WatchPartyService/RemovePartyMember (unary)'
    tokuly-rpc tokuly.video.v1.WatchPartyService RemovePartyMember $argv
end
function tokuly-video-v1-watch-party-service-send-party-message --description 'tokuly.video.v1.WatchPartyService/SendPartyMessage (unary)'
    tokuly-rpc tokuly.video.v1.WatchPartyService SendPartyMessage $argv
end
function tokuly-video-v1-watch-party-service-set-party-member-role --description 'tokuly.video.v1.WatchPartyService/SetPartyMemberRole (unary)'
    tokuly-rpc tokuly.video.v1.WatchPartyService SetPartyMemberRole $argv
end
function tokuly-video-v1-watch-party-service-set-party-playback --description 'tokuly.video.v1.WatchPartyService/SetPartyPlayback (unary)'
    tokuly-rpc tokuly.video.v1.WatchPartyService SetPartyPlayback $argv
end
function tokuly-video-v1-watch-party-service-set-party-video --description 'tokuly.video.v1.WatchPartyService/SetPartyVideo (unary)'
    tokuly-rpc tokuly.video.v1.WatchPartyService SetPartyVideo $argv
end
function tokuly-video-v1-watch-party-service-update-party --description 'tokuly.video.v1.WatchPartyService/UpdateParty (unary)'
    tokuly-rpc tokuly.video.v1.WatchPartyService UpdateParty $argv
end
function tokuly-wallet-v1-earnings-service-cancel-payout-request --description 'tokuly.wallet.v1.EarningsService/CancelPayoutRequest (unary)'
    tokuly-rpc tokuly.wallet.v1.EarningsService CancelPayoutRequest $argv
end
function tokuly-wallet-v1-earnings-service-get-earnings-summary --description 'tokuly.wallet.v1.EarningsService/GetEarningsSummary (unary)'
    tokuly-rpc tokuly.wallet.v1.EarningsService GetEarningsSummary $argv
end
function tokuly-wallet-v1-earnings-service-list-payout-requests --description 'tokuly.wallet.v1.EarningsService/ListPayoutRequests (unary)'
    tokuly-rpc tokuly.wallet.v1.EarningsService ListPayoutRequests $argv
end
function tokuly-wallet-v1-earnings-service-request-payout --description 'tokuly.wallet.v1.EarningsService/RequestPayout (unary)'
    tokuly-rpc tokuly.wallet.v1.EarningsService RequestPayout $argv
end
function tokuly-wallet-v1-wallet-admin-service-adjust-balance --description 'tokuly.wallet.v1.WalletAdminService/AdjustBalance (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletAdminService AdjustBalance $argv
end
function tokuly-wallet-v1-wallet-admin-service-approve-payout --description 'tokuly.wallet.v1.WalletAdminService/ApprovePayout (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletAdminService ApprovePayout $argv
end
function tokuly-wallet-v1-wallet-admin-service-get-payout-request --description 'tokuly.wallet.v1.WalletAdminService/GetPayoutRequest (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletAdminService GetPayoutRequest $argv
end
function tokuly-wallet-v1-wallet-admin-service-get-user-wallet --description 'tokuly.wallet.v1.WalletAdminService/GetUserWallet (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletAdminService GetUserWallet $argv
end
function tokuly-wallet-v1-wallet-admin-service-list-adjustments --description 'tokuly.wallet.v1.WalletAdminService/ListAdjustments (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletAdminService ListAdjustments $argv
end
function tokuly-wallet-v1-wallet-admin-service-list-all-coin-packages --description 'tokuly.wallet.v1.WalletAdminService/ListAllCoinPackages (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletAdminService ListAllCoinPackages $argv
end
function tokuly-wallet-v1-wallet-admin-service-list-payout-queue --description 'tokuly.wallet.v1.WalletAdminService/ListPayoutQueue (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletAdminService ListPayoutQueue $argv
end
function tokuly-wallet-v1-wallet-admin-service-list-user-ledger-entries --description 'tokuly.wallet.v1.WalletAdminService/ListUserLedgerEntries (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletAdminService ListUserLedgerEntries $argv
end
function tokuly-wallet-v1-wallet-admin-service-mark-payout-paid --description 'tokuly.wallet.v1.WalletAdminService/MarkPayoutPaid (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletAdminService MarkPayoutPaid $argv
end
function tokuly-wallet-v1-wallet-admin-service-reject-payout --description 'tokuly.wallet.v1.WalletAdminService/RejectPayout (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletAdminService RejectPayout $argv
end
function tokuly-wallet-v1-wallet-admin-service-save-coin-package --description 'tokuly.wallet.v1.WalletAdminService/SaveCoinPackage (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletAdminService SaveCoinPackage $argv
end
function tokuly-wallet-v1-wallet-service-cancel-purchase --description 'tokuly.wallet.v1.WalletService/CancelPurchase (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletService CancelPurchase $argv
end
function tokuly-wallet-v1-wallet-service-claim-daily-bonus --description 'tokuly.wallet.v1.WalletService/ClaimDailyBonus (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletService ClaimDailyBonus $argv
end
function tokuly-wallet-v1-wallet-service-confirm-purchase --description 'tokuly.wallet.v1.WalletService/ConfirmPurchase (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletService ConfirmPurchase $argv
end
function tokuly-wallet-v1-wallet-service-get-balance --description 'tokuly.wallet.v1.WalletService/GetBalance (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletService GetBalance $argv
end
function tokuly-wallet-v1-wallet-service-get-daily-bonus --description 'tokuly.wallet.v1.WalletService/GetDailyBonus (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletService GetDailyBonus $argv
end
function tokuly-wallet-v1-wallet-service-get-purchase --description 'tokuly.wallet.v1.WalletService/GetPurchase (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletService GetPurchase $argv
end
function tokuly-wallet-v1-wallet-service-get-spending-limit --description 'tokuly.wallet.v1.WalletService/GetSpendingLimit (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletService GetSpendingLimit $argv
end
function tokuly-wallet-v1-wallet-service-list-coin-packages --description 'tokuly.wallet.v1.WalletService/ListCoinPackages (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletService ListCoinPackages $argv
end
function tokuly-wallet-v1-wallet-service-list-ledger-entries --description 'tokuly.wallet.v1.WalletService/ListLedgerEntries (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletService ListLedgerEntries $argv
end
function tokuly-wallet-v1-wallet-service-list-purchases --description 'tokuly.wallet.v1.WalletService/ListPurchases (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletService ListPurchases $argv
end
function tokuly-wallet-v1-wallet-service-set-spending-limit --description 'tokuly.wallet.v1.WalletService/SetSpendingLimit (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletService SetSpendingLimit $argv
end
function tokuly-wallet-v1-wallet-service-start-purchase --description 'tokuly.wallet.v1.WalletService/StartPurchase (unary)'
    tokuly-rpc tokuly.wallet.v1.WalletService StartPurchase $argv
end
